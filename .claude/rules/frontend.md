---
paths:
  - "apps/frontend/**"
---

# Frontend conventions

- Mark components `"use client"` only when they need state, effects or browser APIs.
- Network calls live in `lib/api.ts`; components use them through TanStack Query (`useQuery` / `useMutation`).
- Forms: React Hook Form with a zod schema via `zodResolver`; field names match the backend DTO.
- UI primitives come from `components/ui`; style with Tailwind tokens, not inline styles (animation delays are the exception).
- Every mutation has a pending state (disabled button), success and error toasts, and invalidates the queries it affects.
- Expected non-2xx outcomes (the 418 teapot scenario) are handled in `lib/api.ts`, not treated as failures.
