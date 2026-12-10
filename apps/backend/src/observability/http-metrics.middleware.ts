import { NextFunction, Request, RequestHandler, Response } from "express";

import { MetricsService } from "./metrics.service";

export const UNMATCHED_ROUTE = "unmatched";

/**
 * Records count and latency for every HTTP request.
 * The `path` label is the Express route template, so `/api/runs/abc` and `/api/runs/def`
 * share one series and unknown URLs collapse into `unmatched`.
 */
export function createHttpMetricsMiddleware(
	metricsService: MetricsService,
): RequestHandler {
	return (req: Request, res: Response, next: NextFunction) => {
		const start = process.hrtime.bigint();
		res.on("finish", () => {
			const durationMs =
				Number(process.hrtime.bigint() - start) / 1_000_000;
			// Express sets req.route only for matched routes; use the template to keep label cardinality bounded.
			const routePath: string | undefined = req.route?.path;
			metricsService.recordHttpRequest(
				req.method,
				routePath ? `${req.baseUrl}${routePath}` : UNMATCHED_ROUTE,
				String(res.statusCode),
				durationMs,
			);
		});
		next();
	};
}
