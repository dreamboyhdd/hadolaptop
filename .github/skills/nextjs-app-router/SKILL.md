---
name: nextjs-app-router
description: Maintain this Next.js storefront using App Router, Server Components, route handlers, and existing project conventions.
---

# Next.js App Router

## Project rules

- Use Next.js App Router under `src/app`.
- Prefer Server Components for data loading and keep client interactivity in components with `"use client"`.
- Place API endpoints under `src/app/api/<feature>/route.ts`.
- Use existing helpers in `src/lib` before adding duplicate utilities.
- Keep storefront pages SEO-friendly through metadata, canonical URLs, sitemap, robots, and structured data.
- Preserve existing Vietnamese labels and route structure.

## Common commands

- Development: `npm run dev`
- Production build: `npm run build`
- Start build: `npm start`
- Database push: `npm run db:push`

## Implementation checks

- Verify every route from a browser or HTTP request.
- Avoid dynamic rendering unless it is required by request state or authentication.
- Use `notFound()` for missing resources when appropriate.
- Handle loading and error states for interactive flows.
