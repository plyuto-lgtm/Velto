# Velto

Operations for commercial cleaning companies: schedule, replacements, QR check-in, hours for the accountant.

- Spec and build plan: https://claude.ai/artifact/KCAkYuo2LmJoMGnAQE2d9c
- Rules for AI sessions: [CLAUDE.md](CLAUDE.md)

## Run locally

```sh
corepack enable
pnpm install
cp .env.example .env.local
pnpm dev
```

- Owner surface: http://localhost:3000/app
- Worker surface: http://localhost:3000/w

## Checks (same as CI)

```sh
pnpm format:check && pnpm lint && pnpm typecheck && pnpm test && pnpm build
```
