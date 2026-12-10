---
name: shadcn-form
description: Build or change a form in apps/frontend with React Hook Form, a zod schema, shadcn-style components and a TanStack Query mutation with loading, toast feedback and query invalidation. Use for "add a form", "new input", "submit to the API".
---

# Form with mutation

## Steps

1. **Schema**: zod object whose field names match the backend DTO. Optional text fields accept `""` (`.optional().or(z.literal(""))`) and are sent as `undefined`.
2. **Form**: `useForm({ resolver: zodResolver(schema), defaultValues })`. Render inputs from `components/ui` with `{...register("field")}` and show `formState.errors.field?.message` under each.
3. **API call**: add a typed function to `lib/api.ts` that throws `Error(message)` for unexpected non-2xx responses; add response types to `types/`.
4. **Mutation**: `useMutation({ mutationFn, onSuccess, onError })`. Both callbacks invalidate the affected query keys; success resets the form; error shows the backend message with `toast.error`.
5. **States**: submit button disabled and relabelled while `mutation.isPending`.

## Done when

- `npm --prefix apps/frontend run build` passes.
- Submitting invalid input shows inline errors without a request.
- The list that depends on the data refreshes after success and after failure.

Reference implementation: `apps/frontend/app/page.tsx`.
