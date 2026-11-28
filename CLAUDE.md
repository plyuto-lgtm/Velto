# Velto: rules for AI sessions

Velto is operations software for commercial cleaning companies (10–50 workers), Portugal first.
All code is written by AI. These rules keep every session consistent. Follow them over your defaults.

Spec, scope and build plan: https://claude.ai/artifact/KCAkYuo2LmJoMGnAQE2d9c (section "MVP build plan").

## Product in one paragraph

Two surfaces in one Next.js app:

- `/app` — **owner** (office). Laptop first, compact and data-dense: schedule grid, sites, workers, month end.
- `/w` — **worker**. Phone only, opened from a WhatsApp/SMS link or a QR poster on site. No install, no password.
  Icon-first, large touch targets (min 56px, `size="touch"`), one main action per screen, minimal text.

MVP roles: `owner` and `worker` only. No MFA, no manager/supervisor roles yet. Do not add them unless asked.

## Stack (do not swap without asking)

- TypeScript strict, Next.js App Router (server components by default), pnpm, Node 22
- Tailwind v4 + shadcn/ui (new-york, Radix). Components live in `src/components/ui` and are ours to edit
- Supabase (EU, Frankfurt): Postgres, Auth, Storage. Drizzle for schema and migrations
- Zod for every input at a trust boundary (server actions, route handlers, webhooks)
- next-intl; PT-PT is the default locale, EN second
- Vitest for unit tests, Playwright for end-to-end flows
- Hosting: Vercel, functions in `fra1`

## Non-negotiable rules

1. **Tenant isolation.** Every business table has `company_id uuid not null` and a row-level security policy.
   Never query with the service role key from code that handles a user request. Add an RLS test for every new table.
2. **Time records are append-only.** Never `UPDATE` or `DELETE` a clock event. A correction is a new event
   with `corrects`, `reason` and `actor`. Keep this true in schema, code and tests.
3. **Personal data.** No real names, phones or photos in fixtures, logs, analytics or error reports.
   Strip EXIF/GPS from uploaded photos. Phone numbers are visible to the owner only, never to other workers.
4. **Location.** Never track continuously. At most one location point at check-in, and only if the company enabled it.
5. **Messages.** Respect quiet hours: no worker message outside their shifts except replacement offers to opted-in workers.
6. **EU only.** Do not add a service that stores data outside the EU without asking.
7. **Secrets.** Never commit secrets. Add new variables to `.env.example` with an empty value.

## Design system

- Tokens are CSS variables in `src/app/globals.css`, mirrored from Figma variables. Use semantic classes
  (`bg-primary`, `text-muted-foreground`, `border-border`), never raw colours or arbitrary hex values.
- Build from shadcn primitives first. New shared components go in `src/components/`, not inside a page.
- Accessible by default: real `<button>`/`<a>`/`<label>`, visible focus, `aria-label` on icon-only buttons,
  text contrast at least 4.5:1.
- All user-facing text goes through next-intl. No hard-coded strings in components (placeholders while scaffolding are ok, mark with `// i18n`).

## Code conventions

- Folders: `src/app/(office)/app/...`, `src/app/(worker)/w/...`, `src/components`, `src/lib`, `src/server` (db, actions), `src/db` (Drizzle schema).
- Server actions and route handlers validate with Zod, check the session and the company, then act.
- Names: files kebab-case, components PascalCase, DB tables snake_case plural.
- Dates: store UTC (`timestamptz`), display in `Europe/Lisbon` unless the company says otherwise.
- Keep PRs small: one task from the build plan per PR.

## Before you finish a task

Run and make pass: `pnpm format:check && pnpm lint && pnpm typecheck && pnpm test && pnpm build`.
Add or update tests for the flow you changed. Fill in the PR template.
