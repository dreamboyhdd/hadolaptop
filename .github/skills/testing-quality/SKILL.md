---
name: testing-quality
description: Verify storefront changes with the smallest relevant build, typecheck, and HTTP checks.
---

# Testing and quality

## Workflow

1. Identify the directly affected route, component, or data operation.
2. Run the smallest relevant typecheck or build.
3. Exercise API routes and storefront pages at `http://localhost:3000`.
4. Verify mobile and desktop behavior for UI changes.
5. Report exact commands and failures instead of hiding errors.

## Checks

- `npx tsc --noEmit`
- `npm run build`
- `curl.exe -I http://localhost:3000`
- Database changes: `npm run db:push`

Do not add broad test scaffolding without a project test framework already in place.
