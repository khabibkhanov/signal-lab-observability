import {
	BadRequestException,
	InternalServerErrorException,
} from "@nestjs/common";
import * as Sentry from "@sentry/node";

import { LoggingService } from "../observability/logging.service";
import { MetricsService } from "../observability/metrics.service";
import { PrismaService } from "../prisma/prisma.service";
import { ScenariosService } from "./scenarios.service";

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

describe("ScenariosService", () => {
	const create = jest.fn();
	const findMany = jest.fn();
	const prisma = {
		scenarioRun: { create, findMany },
	} as unknown as PrismaService;
	const metrics = {
		recordScenarioRun: jest.fn(),
	} as unknown as jest.Mocked<MetricsService>;
	const logging = {
		info: jest.fn(),
		warn: jest.fn(),
		error: jest.fn(),
	} as unknown as jest.Mocked<LoggingService>;

	let service: ScenariosService;

	beforeEach(() => {
		jest.clearAllMocks();
		create.mockResolvedValue({ id: "run-1" });
		service = new ScenariosService(prisma, metrics, logging);
	});

	it("persists, counts and logs a successful run", async () => {
		const result = await service.runScenario({
			type: "success",
			name: " nightly ",
		});

		expect(result.statusCode).toBe(200);
		expect(result.body).toMatchObject({ id: "run-1", status: "completed" });
		expect(create).toHaveBeenCalledWith({
			data: expect.objectContaining({
				type: "success",
				status: "completed",
				metadata: { name: "nightly" },
			}),
		});
		expect(metrics.recordScenarioRun).toHaveBeenCalledWith(
			"success",
			"completed",
			expect.any(Number),
		);
		expect(logging.info).toHaveBeenCalledWith(
			"Scenario run completed.",
			expect.objectContaining({
				scenarioType: "success",
				scenarioId: "run-1",
			}),
		);
	});

	it("rejects validation_error with 400 after recording signals", async () => {
		await expect(
			service.runScenario({ type: "validation_error" }),
		).rejects.toBeInstanceOf(BadRequestException);

		expect(metrics.recordScenarioRun).toHaveBeenCalledWith(
			"validation_error",
			"validation_error",
			expect.any(Number),
		);
		expect(logging.warn).toHaveBeenCalledTimes(1);
		expect(Sentry.addBreadcrumb).toHaveBeenCalledTimes(1);
		expect(Sentry.captureException).not.toHaveBeenCalled();
	});

	it("reports system_error to Sentry exactly once and fails with 500", async () => {
		await expect(
			service.runScenario({ type: "system_error" }),
		).rejects.toBeInstanceOf(InternalServerErrorException);

		expect(metrics.recordScenarioRun).toHaveBeenCalledWith(
			"system_error",
			"error",
			expect.any(Number),
		);
		expect(Sentry.captureException).toHaveBeenCalledTimes(1);
		expect(logging.error).toHaveBeenCalledWith(
			"System error scenario executed.",
			expect.objectContaining({
				scenarioId: "run-1",
				sentryEventId: "event-id",
			}),
		);
	});

	it("returns 418 for teapot and marks the run as an easter egg", async () => {
		const result = await service.runScenario({ type: "teapot" });

		expect(result).toEqual({
			statusCode: 418,
			body: { signal: 42, message: "I'm a teapot" },
		});
		expect(create).toHaveBeenCalledWith({
			data: expect.objectContaining({
				status: "teapot",
				metadata: { easter: true, signal: 42 },
			}),
		});
	});

	it("delays slow_request between 2 and 5 seconds before succeeding", async () => {
		const sleep = jest
			.spyOn(
				service as unknown as { sleep: (ms: number) => Promise<void> },
				"sleep",
			)
			.mockResolvedValue();

		const result = await service.runScenario({ type: "slow_request" });

		const delay = sleep.mock.calls[0][0];
		expect(delay).toBeGreaterThanOrEqual(2000);
		expect(delay).toBeLessThan(5000);
		expect(result.statusCode).toBe(200);
	});

	it.each([
		[0, 1],
		[7, 7],
		[500, 20],
		[Number.NaN, 20],
	])("clamps history limit %p to %p", async (input, expected) => {
		findMany.mockResolvedValue([]);

		await service.findLatest(input);

		expect(findMany).toHaveBeenCalledWith(
			expect.objectContaining({ take: expected }),
		);
	});
});
