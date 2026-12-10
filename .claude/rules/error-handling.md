---
paths:
  - "apps/backend/src/**/*.ts"
  - "apps/frontend/lib/**"
  - "apps/frontend/app/**"
---

# Error handling

## Backend

- Throw typed NestJS exceptions (`BadRequestException`, `InternalServerErrorException`, ...) for expected failures.
- Keep `HttpExceptionFilter` global; it shapes every error response as `{ statusCode, message, path, timestamp }`.
- Persist and count a run before throwing, so failed scenarios still appear in history and metrics.
- DTOs validate input; `ValidationPipe` runs with `whitelist` and `forbidNonWhitelisted`.

## Frontend

- Surface the backend `message` in the error toast.
- A failed mutation must not clear run history; invalidate it so the failed run shows up.
