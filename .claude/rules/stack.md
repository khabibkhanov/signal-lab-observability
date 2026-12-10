# Stack constraints

Applies to the whole repository.

## Fixed stack

- Frontend: Next.js App Router, shadcn-style primitives in `apps/frontend/components/ui`, Tailwind, TanStack Query for server state, React Hook Form + zod for forms.
- Backend: NestJS with Prisma on PostgreSQL.
- Observability: Prometheus, Grafana, Loki (via Promtail), Sentry.
- Runtime: Docker Compose starts every service with one command.

## Not allowed

- Redux, MobX, SWR or ad-hoc `fetch` state in components.
- Another ORM, a second database client, or SQLite.
- Bypassing `docker-compose.yml` for core services.

## Before adding a dependency

1. Can an existing package or pattern do it?
2. Is it used in more than one place, or does it remove real complexity?
3. Note the reason in the commit message.
