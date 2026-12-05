---
name: prisma-storefront
description: Work safely with the SQLite Prisma schema and storefront database data.
---

# Prisma storefront

## Schema rules

- Main schema: `prisma/schema.prisma`
- Development database: `prisma/dev.db`
- Use `npm run db:push` after schema changes.
- Use `npm run db:seed` only when intentionally rebuilding seeded demo data.
- Use `src/lib/prisma.ts` for the shared Prisma client.
- Preserve JSON-string fields unless migrating to a supported native JSON type.

## Data rules

- Respect cascading delete relations and optional foreign keys.
- Protect unique fields such as slugs, order codes, and emails.
- Validate money values and quantities on the server.
- Keep status values consistent with the unions documented in the schema.
- Add indexes for frequently filtered fields and inspect SQLite migration impact.
