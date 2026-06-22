# Zebvix Exchange

A full-stack institutional-grade crypto exchange platform — spot trading, futures, margin, P2P, OTC, staking, earn, copy trading, AI trading, launchpad, and a complete admin panel.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/zebvix run dev` — run the React frontend (port 19809)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/scripts run seed` — seed the database with demo data
- Required env: `DATABASE_URL` — Postgres connection string

## Seed Accounts

- Admin: `admin@zebvix.com` / `Admin@123456`
- Demo user: `demo@zebvix.com` / `Demo@123456`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5 + WebSocket (ws)
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- Frontend: React 19 + Vite 7 + Tailwind CSS 4 + Wouter + TanStack Query
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/api-server/src/routes/` — 70+ route files (auth, market, order, wallet, admin, blockchain, etc.)
- `artifacts/api-server/src/engine/` — matching engine, order book, market engine, risk engine
- `artifacts/api-server/src/blockchain/` — Bitcoin, EVM, Solana adapters
- `artifacts/api-server/src/ws/` — WebSocket gateway and session management
- `artifacts/api-server/src/queue/` — job queue and workers
- `artifacts/api-server/src/scheduler/` — cron-style scheduler
- `artifacts/zebvix/src/pages/` — all React pages (user + admin)
- `lib/db/src/schema/` — Drizzle schema files (users, markets, wallets, trading, finance, risk, blockchain, enterprise, etc.)
- `lib/api-spec/openapi.yaml` — OpenAPI contract (source of truth)
- `scripts/src/seed.ts` — database seed script

## Architecture decisions

- Contract-first API: OpenAPI spec → Orval codegen → React Query hooks
- Matching engine runs in-process (no separate service) with in-memory order book loaded from DB on startup
- WebSocket gateway attaches to Express HTTP server on `/ws`
- Queue system is in-memory (no Redis required for dev)
- Rate limiting uses `express-rate-limit` with `ipKeyGenerator` for IPv6 compatibility

## Product

Full crypto exchange with: spot trading, futures, margin, P2P, OTC, staking, earn products, copy trading, AI trading signals, launchpad, leaderboard, portfolio analytics, VIP tiers, KYC, institutional accounts, address book, and a complete admin panel (CRM, BI, compliance, surveillance, marketing, loyalty, referral engine, treasury, infrastructure monitoring).

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Always run `pnpm --filter @workspace/db run push` before seeding when schema changes
- Rate limiters must use `ipKeyGenerator(req)` from `express-rate-limit` (not `req.ip` directly) to avoid ERR_ERL_KEY_GEN_IPV6 validation errors
- The trading engine loads markets and open orders from DB on startup — seed must run first

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
