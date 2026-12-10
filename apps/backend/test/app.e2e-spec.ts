import { INestApplication, ValidationPipe } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import * as Sentry from "@sentry/node";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import request from "supertest";

import { AppModule } from "../src/app.module";
import { HttpExceptionFilter } from "../src/common/filters/http-exception.filter";
import { createHttpMetricsMiddleware } from "../src/observability/http-metrics.middleware";
import { LoggingService } from "../src/observability/logging.service";
import { MetricsService } from "../src/observability/metrics.service";
import { PrismaService } from "../src/prisma/prisma.service";

jest.mock("@sentry/node", () => ({
	addBreadcrumb: jest.fn(),
	captureException: jest.fn(() => "event-id"),
	flush: jest.fn(async () => true),
	withScope: jest.fn((callback: (scope: unknown) => unknown) =>
		callback({
			setTag: jest.fn(),
			setContext: jest.fn(),
			setFingerprint: jest.fn(),
		}),
	),
}));

describe("Signal Lab API (e2e, database mocked)", () => {
	let app: INestApplication;

	beforeAll(async () => {
		// LoggingService mirrors every JSON line to the console; keep test output readable.
		for (const level of ["log", "warn", "error"] as const) {
			jest.spyOn(console, level).mockImplementation(() => undefined);
		}
		process.env.LOG_FILE_PATH = join(
			mkdtempSync(join(tmpdir(), "signal-lab-")),
			"backend.log",
		);

		let sequence = 0;
		const prismaMock = {
			scenarioRun: {
				create: jest.fn(async ({ data }) => ({
					id: `run-${++sequence}`,
					...data,
				})),
				findMany: jest.fn(async () => []),
			},
		};

		const moduleRef = await Test.createTestingModule({
			imports: [AppModule],
		})
			.overrideProvider(PrismaService)
			.useValue(prismaMock)
			.compile();

		app = moduleRef.createNestApplication();
		// Mirrors the bootstrap in main.ts.
		app.setGlobalPrefix("api", { exclude: ["metrics"] });
		app.useGlobalPipes(
			new ValidationPipe({
				transform: true,
				whitelist: true,
				forbidNonWhitelisted: true,
			}),
		);
		app.use(createHttpMetricsMiddleware(app.get(MetricsService)));
		app.useGlobalFilters(new HttpExceptionFilter(app.get(LoggingService)));
		await app.init();
	});

	afterAll(async () => {
		await app.close();
	});

	beforeEach(() => {
		jest.clearAllMocks();
	});

	it("serves health", async () => {
		await request(app.getHttpServer())
			.get("/api/health")
			.expect(200)
			.expect(({ body }) => expect(body.status).toBe("ok"));
	});

	it.each([
		["success", 200],
		["validation_error", 400],
		["system_error", 500],
		["teapot", 418],
	])("maps scenario %s to HTTP %i", async (type, status) => {
		await request(app.getHttpServer())
			.post("/api/scenarios/run")
			.send({ type })
			.expect(status);
	});

	it("rejects unknown scenario types and extra fields", async () => {
		await request(app.getHttpServer())
			.post("/api/scenarios/run")
			.send({ type: "nope" })
			.expect(400);
		await request(app.getHttpServer())
			.post("/api/scenarios/run")
			.send({ type: "success", admin: true })
			.expect(400);
	});

	it("sends one Sentry event per system_error, not one per layer", async () => {
		await request(app.getHttpServer())
			.post("/api/scenarios/run")
			.send({ type: "system_error" })
			.expect(500);

		expect(Sentry.captureException).toHaveBeenCalledTimes(1);
	});

	it("labels HTTP metrics by route template, not raw URL", async () => {
		await request(app.getHttpServer()).get("/api/scenarios/runs?limit=3");
		await request(app.getHttpServer()).get("/does-not-exist/123");

		const { text } = await request(app.getHttpServer())
			.get("/metrics")
			.expect(200);

		expect(text).toMatch(
			/http_requests_total\{method="GET",path="\/api\/scenarios\/runs",status_code="200"\}/,
		);
		expect(text).toMatch(
			/http_requests_total\{method="GET",path="unmatched",status_code="404"\}/,
		);
		expect(text).not.toContain("does-not-exist");
		expect(text).toContain("http_request_duration_seconds_bucket");
		expect(text).toMatch(
			/scenario_runs_total\{type="system_error",status="error"\}/,
		);
	});
});
