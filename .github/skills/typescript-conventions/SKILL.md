---
name: typescript-conventions
description: Apply type-safe TypeScript conventions across this Next.js and Prisma project.
---

# TypeScript conventions

## Rules

- Prefer explicit domain types and narrow unions over `as any`.
- Use `unknown` and type guards for untrusted API or JSON data.
- Keep shared types in nearby modules or `src/lib`.
- Do not add casts merely to silence the compiler.
- Preserve server/client module boundaries and do not import server-only secrets into client components.
- Use `async` route handlers and services consistently with existing API patterns.

## Validation

- Run `npx tsc --noEmit` for focused type verification.
- Run `npm run build` before completing route or cross-module changes.
- Verify that JSON fields remain strings only where SQLite/Prisma schemas require serialization.
