---
name: nest-endpoint
description: Scaffold or refactor a NestJS endpoint in apps/backend following Signal Lab conventions - DTO validation, service logic, PrismaService persistence, metrics and logs, Swagger docs and an e2e test. Use for "add an endpoint", "new route", "new controller".
---

# NestJS endpoint

## Steps

1. **DTO** in `apps/backend/src/<domain>/dto/` with `class-validator` decorators. Unknown fields are rejected globally, so declare every accepted field. Use `@IsIn` with a `const` array for enums (see `run-scenario.dto.ts`).
2. **Service** method holds the logic. Data access only through `PrismaService`. Return an explicit shape; throw typed `HttpException`s for expected failures.
3. **Signals**: follow the `observability` skill. Request count and latency are already recorded by `http-metrics.middleware.ts`; add domain metrics only if the endpoint has business outcomes.
4. **Controller** stays thin: parse input, call the service, set status. Add `@ApiTags` and `@ApiOperation`.
5. **Module wiring**: new domain gets its own module imported in `app.module.ts`. `PrismaModule` and `ObservabilityModule` are global, no need to import them.
6. **Test**: add cases to `apps/backend/test/app.e2e-spec.ts` (status codes, validation, metric label) and a unit test next to the service for branching logic.

## Checks

```bash
npm --prefix apps/backend run typecheck
npm --prefix apps/backend test
```

The route appears in Swagger at `http://localhost:3001/api/docs`.

## Avoid

- Logic in controllers, raw SQL, `console.*`, swallowing errors.
- Path parameters in metric labels (the middleware already uses the route template).
