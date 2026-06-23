# Zebvix Exchange

A full-stack institutional-grade crypto exchange platform — spot trading, futures perpetuals, margin, P2P, OTC, staking, earn, copy trading, AI trading signals, launchpad, leaderboard, portfolio analytics, VIP tiers, KYC, institutional accounts, address book, and a complete admin panel.

---

## Run & Operate

| Command | Purpose |
|---|---|
| `pnpm --filter @workspace/api-server run dev` | API server on port 8080 |
| `pnpm --filter @workspace/zebvix run dev` | React frontend on port 19809 |
| `pnpm run typecheck` | Full typecheck across all packages |
| `pnpm run build` | Typecheck + build all packages |
| `pnpm --filter @workspace/api-spec run codegen` | Regenerate API hooks + Zod schemas from OpenAPI spec |
| `pnpm --filter @workspace/db run push` | Push DB schema changes (dev only) |
| `pnpm --filter @workspace/scripts run seed` | Seed the database with demo data |

Required env: `DATABASE_URL` — Postgres connection string, `SESSION_SECRET` — session signing key.

---

## Seed Accounts

| Role | Email | Password |
|---|---|---|
| Admin | `admin@zebvix.com` | `Admin@123456` |
| Demo user | `demo@zebvix.com` | `Demo@123456` |

---

## Tech Stack

- **Monorepo:** pnpm workspaces, Node.js 24, TypeScript 5.9
- **API:** Express 5 + WebSocket (`ws`)
- **DB:** PostgreSQL + Drizzle ORM + `drizzle-zod`
- **Validation:** Zod (`zod/v4`)
- **Frontend:** React 19 + Vite 7 + Tailwind CSS 4 + Wouter + TanStack Query + Zustand
- **API codegen:** Orval (from OpenAPI spec → React Query hooks + Zod schemas)
- **Build:** esbuild (CJS bundle for API)

---

## Where Things Live

### API Server (`artifacts/api-server/src/`)

| Path | What's here |
|---|---|
| `routes/` | 70+ route files — auth, market, order, wallet, admin, blockchain, futures, margin, staking, earn, p2p, otc, copy-trading, ai-trading, launchpad, etc. |
| `engine/` | Matching engine, order book, market engine, risk engine |
| `blockchain/` | Bitcoin, EVM (Ethereum/BSC/Polygon/Arbitrum/Optimism), Solana adapters |
| `ws/` | WebSocket gateway + session management, subscribes to ticker/orderbook/trades per symbol |
| `queue/` | In-memory job queue + workers |
| `scheduler/` | Cron-style scheduler (market registry refresh, funding rates, etc.) |

### Frontend (`artifacts/zebvix/src/`)

| Path | What's here |
|---|---|
| `pages/` | All React pages — user-facing + admin |
| `pages/trade/index.tsx` | **Enterprise Spot Trading Terminal** — full-screen 4-column layout |
| `pages/futures.tsx` | **Enterprise Futures Trading Terminal** — perpetuals with leverage, TP/SL, live PnL |
| `pages/admin/` | Admin panel — CRM, BI, compliance, surveillance, marketing, loyalty, referral, treasury, infra |
| `hooks/useTradeStore.ts` | Zustand store for spot terminal (favorites, tabs, chart prefs) |
| `hooks/useTradeWebSocket.ts` | Shared WS hook — ticker, order book, recent trades per symbol |
| `hooks/useFuturesStore.ts` | Zustand store for futures terminal (leverage/margin mode per symbol, position mode, favorites) |
| `components/trade/` | Reusable trading components: `MarketSelector`, `DepthChart`, `PriceAlerts` |
| `lib/api.ts` | `apiClient` — axios instance with auth interceptor |
| `lib/format.ts` | `formatPrice`, `formatChange`, `formatVolume`, `formatDate`, `getChangeClass` |

### Shared Libraries (`lib/`)

| Package | What's here |
|---|---|
| `lib/db/src/schema/` | Drizzle schema files: users, markets, wallets, trading, finance, risk, blockchain, enterprise, advanced-trading |
| `lib/api-spec/openapi.yaml` | OpenAPI contract — source of truth for codegen |
| `lib/api-client-react/` | Generated React Query hooks (from Orval) |

### Scripts (`scripts/src/`)

| File | What's here |
|---|---|
| `seed.ts` | Seeds DB with markets, users, wallets, sample orders, futures positions, funding rates |

---

## Architecture Decisions

- **Contract-first API:** OpenAPI spec → Orval codegen → React Query hooks. Always update `openapi.yaml` first, then run codegen.
- **Matching engine:** Runs in-process (no separate service). In-memory order book loaded from DB on startup — seed must run first.
- **WebSocket gateway:** Attaches to Express HTTP server on `/ws`. Clients subscribe to `ticker:{symbol}`, `orderbook:{symbol}`, `trades:{symbol}` channels.
- **Queue system:** In-memory (no Redis required for dev). Workers handle async jobs like blockchain confirmations, email, etc.
- **Rate limiting:** Uses `express-rate-limit` with `ipKeyGenerator(req)` — never `req.ip` directly (IPv6 compatibility).
- **Futures data:** Futures positions use `futuresPositionsTable` in `lib/db/src/schema/advanced-trading.ts`. Funding rates stored in `fundingRatesTable`. API routes at `/api/v1/futures/`.
- **Trading terminal state:** WS data overrides REST polling at render time (merged). Zustand persists UI preferences across reloads independently of server state.
- **Futures leverage/margin:** Stored per-symbol in Zustand (`useFuturesStore`), applied when opening a position. Not persisted server-side between sessions.

---

## Routes (Frontend)

| Path | Page |
|---|---|
| `/` | Landing page |
| `/markets` | Markets overview |
| `/trade/:symbol` | Enterprise Spot Trading Terminal |
| `/futures/:symbol?` | Enterprise Futures Trading Terminal (defaults to BTCUSDT) |
| `/margin` | Margin trading |
| `/earn` | Earn products |
| `/staking` | Staking |
| `/copy-trading` | Copy trading |
| `/ai-trading` | AI trading signals |
| `/launchpad` | Token launchpad |
| `/p2p` | P2P trading |
| `/otc` | OTC desk |
| `/dashboard` | User dashboard |
| `/wallet` | Wallet overview |
| `/deposit` | Deposit |
| `/withdraw` | Withdrawal |
| `/portfolio` | Portfolio analytics |
| `/orders` | Orders history |
| `/kyc` | KYC verification |
| `/settings` | Account settings |
| `/admin/*` | Admin panel (CRM, BI, compliance, surveillance, etc.) |

---

## Futures Terminal Features

The futures terminal (`/futures/:symbol`) is a full-screen institutional-grade perpetuals trading interface:

- **4-column desktop layout:** Market selector (220px) | Chart + bottom panel | Order book/trades/depth (240px) | Order form (300px)
- **Chart:** SVG candlestick + line chart, 8 timeframes (1m→1w), hover OHLCV, mark price line, liquidation price overlay, fullscreen toggle
- **Funding countdown:** Live HH:MM:SS to next 8-hour UTC funding window + current rate
- **Leverage modal:** 1×–125× slider with preset buttons + risk label (Low/Medium/High/Very High)
- **Margin mode:** Cross (whole wallet as margin) / Isolated (fixed margin amount)
- **Position mode:** One-Way / Hedge
- **Order types:** Limit, Market, Stop Market, Stop Limit
- **TP/SL:** Take profit + stop loss with risk/reward ratio display
- **Order modifiers:** Reduce Only, Post Only
- **Order summary:** Position value, margin required, estimated fee, estimated liquidation price
- **Risk bar:** Live margin ratio with color-coded risk level (green → red)
- **Positions table:** Live PnL + ROI from real-time mark price, liquidation warning when within 10%
- **Bottom tabs:** Open Positions, Open Orders, History, Funding rates
- **Mobile:** Full-screen order form overlay, position cards with live PnL

---

## Admin Panel

Full admin panel at `/admin/*` covering:
- CRM (users, KYC queue, VIP tiers, institutional accounts)
- BI / Analytics (revenue, volume, trading activity)
- Compliance & AML (transaction monitoring, risk flags, reports)
- Market Surveillance (wash trading detection, circuit breakers, order book audit)
- Marketing (campaigns, banners, announcements)
- Loyalty & Referral engine
- Treasury (hot/cold wallet management, reserve tracking)
- Infrastructure monitoring (latency, queue depth, WS connections)

---

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

---

## Gotchas

- Always run `pnpm --filter @workspace/db run push` before seeding when schema changes
- Rate limiters must use `ipKeyGenerator(req)` from `express-rate-limit` (not `req.ip` directly) — avoids ERR_ERL_KEY_GEN_IPV6 validation errors
- The trading engine loads markets and open orders from DB on startup — seed must run first
- Futures routes are **not** in `openapi.yaml` — they use `apiClient` directly (not generated hooks)
- Do not run `pnpm dev` at workspace root — use `restart_workflow` or individual package `--filter` commands
- `pnpm --filter @workspace/zebvix run typecheck` shows pre-existing errors in some pages due to openapi.yaml not fully covering all endpoints yet — futures.tsx itself is clean

---

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
- Futures DB schema: `lib/db/src/schema/advanced-trading.ts` — `futuresPositionsTable`, `fundingRatesTable`
- Futures API routes: `artifacts/api-server/src/routes/futures.ts`
- Spot terminal reference: `artifacts/zebvix/src/pages/trade/index.tsx`
- Futures terminal: `artifacts/zebvix/src/pages/futures.tsx`
