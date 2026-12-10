import {
	BadRequestException,
	Injectable,
	InternalServerErrorException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import * as Sentry from "@sentry/node";

import { LoggingService } from "../observability/logging.service";
import { MetricsService } from "../observability/metrics.service";
import { PrismaService } from "../prisma/prisma.service";
import { RunScenarioDto } from "./dto/run-scenario.dto";

type ScenarioResponse = {
	statusCode: number;
	body: Record<string, unknown>;
};

export type ScenarioStatus =
	| "completed"
	| "validation_error"
	| "error"
	| "teapot";

type PersistOptions = {
	error?: string;
	metadata?: Prisma.InputJsonObject;
};

const VALIDATION_ERROR_MESSAGE = "Validation failed: demo scenario triggered.";
const SYSTEM_ERROR_MESSAGE = "Simulated system failure.";
const SLOW_REQUEST_MIN_MS = 2000;
const SLOW_REQUEST_JITTER_MS = 3000;
const MAX_HISTORY_LIMIT = 20;

@Injectable()
export class ScenariosService {
	constructor(
		private readonly prisma: PrismaService,
		private readonly metricsService: MetricsService,
		private readonly loggingService: LoggingService,
	) {}

	async runScenario(dto: RunScenarioDto): Promise<ScenarioResponse> {
		const startedAt = Date.now();
		const name = dto.name?.trim() || null;

		if (dto.type === "validation_error") {
			const { run, duration } = await this.persistRun(
				dto.type,
				"validation_error",
				startedAt,
				{
					error: VALIDATION_ERROR_MESSAGE,
					metadata: this.nameMetadata(name),
				},
			);

			Sentry.addBreadcrumb({
				category: "validation",
				message: "Validation error scenario executed",
				level: "warning",
				data: { scenarioId: run.id, scenarioType: dto.type },
			});
			this.loggingService.warn("Validation error scenario executed.", {
				scenarioType: dto.type,
				scenarioId: run.id,
				duration,
				error: VALIDATION_ERROR_MESSAGE,
			});

			throw new BadRequestException(VALIDATION_ERROR_MESSAGE);
		}

		if (dto.type === "system_error") {
			const { run, duration } = await this.persistRun(
				dto.type,
				"error",
				startedAt,
				{
					error: SYSTEM_ERROR_MESSAGE,
					metadata: this.nameMetadata(name),
				},
			);

			const correlationId = `system-error-${run.id}-${Date.now()}`;
			const scenarioError = new Error(
				`Simulated system error from ScenarioService. correlationId=${correlationId}`,
			);
			const sentryEventId = Sentry.withScope((scope) => {
				scope.setTag("scenario.type", dto.type);
				scope.setTag("scenario.status", "error");
				scope.setTag("scenario.id", run.id);
				scope.setTag("scenario.correlation_id", correlationId);
				scope.setContext("scenario", {
					scenarioId: run.id,
					scenarioType: dto.type,
					duration,
					name,
					correlationId,
				});

				const isDevelopment =
					(process.env.NODE_ENV ?? "development") === "development";
				if (isDevelopment) {
					// In dev, keep each UI-triggered system_error independently visible in Sentry.
					scope.setFingerprint([
						"signal-lab",
						"system-error",
						correlationId,
					]);
				} else {
					scope.setFingerprint(["signal-lab", "system-error"]);
				}

				return Sentry.captureException(scenarioError);
			});
			const sentryFlushed = await Sentry.flush(1_500);
			this.loggingService.error("System error scenario executed.", {
				scenarioType: dto.type,
				scenarioId: run.id,
				duration,
				error: scenarioError.message,
				sentryEventId,
				sentryCorrelationId: correlationId,
				sentryFlushed,
			});

			throw new InternalServerErrorException(
				"Scenario execution failed.",
			);
		}

		if (dto.type === "slow_request") {
			await this.sleep(
				SLOW_REQUEST_MIN_MS +
					Math.floor(Math.random() * SLOW_REQUEST_JITTER_MS),
			);
			return this.completeSuccessfulRun(dto.type, startedAt, name);
		}

		if (dto.type === "teapot") {
			const { run, duration } = await this.persistRun(
				dto.type,
				"teapot",
				startedAt,
				{
					metadata: {
						easter: true,
						signal: 42,
						...(name ? { name } : {}),
					},
				},
			);

			this.loggingService.warn("Teapot scenario executed.", {
				scenarioType: dto.type,
				scenarioId: run.id,
				duration,
			});

			return {
				statusCode: 418,
				body: {
					signal: 42,
					message: "I'm a teapot",
				},
			};
		}

		return this.completeSuccessfulRun(dto.type, startedAt, name);
	}

	async findLatest(limit = MAX_HISTORY_LIMIT) {
		const normalizedLimit = Number.isFinite(limit)
			? Math.min(Math.max(Math.trunc(limit), 1), MAX_HISTORY_LIMIT)
			: MAX_HISTORY_LIMIT;
		return this.prisma.scenarioRun.findMany({
			orderBy: { createdAt: "desc" },
			take: normalizedLimit,
		});
	}

	async runSentryDemo(name?: string): Promise<ScenarioResponse> {
		const sentryReady =
			process.env.SENTRY_ENABLED !== "false" &&
			Boolean(process.env.SENTRY_DSN);
		if (!sentryReady) {
			this.loggingService.warn(
				"Sentry demo requested while Sentry is disabled.",
			);
			return {
				statusCode: 503,
				body: {
					ok: false,
					message:
						"Sentry is not enabled. Set SENTRY_DSN and SENTRY_ENABLED=true.",
				},
			};
		}

		const demoName = name?.trim() || "sentry-demo";
		const correlationId = `sentry-demo-${Date.now()}`;
		const demoError = new Error(
			`Sentry demo error: ${demoName} (${correlationId})`,
		);

		const eventId = Sentry.withScope((scope) => {
			scope.setTag("scenario.type", "sentry_demo");
			scope.setTag("scenario.status", "error");
			scope.setContext("sentry_demo", {
				demoName,
				correlationId,
				environment: process.env.SENTRY_ENVIRONMENT ?? "development",
			});
			// Unique fingerprint prevents grouping confusion during verification.
			scope.setFingerprint(["signal-lab", "sentry-demo", correlationId]);
			return Sentry.captureException(demoError);
		});

		const flushed = await Sentry.flush(2_000);
		this.loggingService.error("Sentry demo event emitted.", {
			demoName,
			correlationId,
			eventId,
			flushed,
		});

		return {
			statusCode: 202,
			body: {
				ok: true,
				eventId,
				correlationId,
				flushed,
				message:
					"Sentry demo event emitted. Search by eventId or correlationId in Sentry.",
			},
		};
	}

	private async completeSuccessfulRun(
		type: string,
		startedAt: number,
		name: string | null,
	): Promise<ScenarioResponse> {
		const { run, duration } = await this.persistRun(
			type,
			"completed",
			startedAt,
			{ metadata: this.nameMetadata(name) },
		);

		this.loggingService.info("Scenario run completed.", {
			scenarioType: type,
			scenarioId: run.id,
			duration,
			error: null,
		});

		return {
			statusCode: 200,
			body: {
				id: run.id,
				type,
				status: "completed",
				duration,
			},
		};
	}

	/**
	 * Single write path for a finished run: every scenario is persisted and counted
	 * in Prometheus here, so no branch can forget either signal.
	 */
	private async persistRun(
		type: string,
		status: ScenarioStatus,
		startedAt: number,
		options: PersistOptions = {},
	) {
		const duration = Date.now() - startedAt;
		const run = await this.prisma.scenarioRun.create({
			data: {
				type,
				status,
				duration,
				error: options.error,
				metadata: options.metadata,
			},
		});

		this.metricsService.recordScenarioRun(type, status, duration);
		return { run, duration };
	}

	private nameMetadata(name: string | null): Prisma.InputJsonObject | undefined {
		return name ? { name } : undefined;
	}

	private async sleep(ms: number): Promise<void> {
		await new Promise((resolve) => setTimeout(resolve, ms));
	}
}
