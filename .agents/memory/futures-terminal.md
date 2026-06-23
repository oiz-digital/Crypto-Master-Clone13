---
name: Futures Terminal Architecture
description: Enterprise perpetuals trading terminal — key decisions, data flows, and patterns for futures.tsx and useFuturesStore.ts
---

## Files

- `artifacts/zebvix/src/pages/futures.tsx` — main terminal page (~850 lines)
- `artifacts/zebvix/src/hooks/useFuturesStore.ts` — Zustand store
- `artifacts/api-server/src/routes/futures.ts` — API route handlers
- `lib/db/src/schema/advanced-trading.ts` — DB schema (`futuresPositionsTable`, `fundingRatesTable`)

## DB Schema (`futuresPositionsTable`)

Columns: `id`, `userId`, `symbol`, `side` (long|short), `marginType` (cross|isolated), `positionMode` (one_way|hedge), `leverage`, `size`, `entryPrice`, `markPrice`, `liquidationPrice`, `margin`, `initialMargin`, `maintenanceMargin`, `unrealizedPnl`, `realizedPnl`, `fundingFee`, `status` (open|closed|liquidated), `closedAt`, `createdAt`, `updatedAt`.

## API Endpoints (NOT in OpenAPI spec — use `apiClient` directly)

| Method | Path | Body / Response |
|---|---|---|
| GET | `/api/v1/futures/history` | `→ { positions: FuturesPosition[] }` (all statuses for user) |
| POST | `/api/v1/futures/positions` | `{ symbol, side, marginType, positionMode, leverage, size, entryPrice, margin }` |
| PATCH | `/api/v1/futures/positions/:id/close` | `{ closePrice: number }` |
| GET | `/api/v1/futures/funding-rates` | `→ { rates: FundingRate[] }` |

## Futures Symbols Supported

`["BTCUSDT","ETHUSDT","SOLUSDT","BNBUSDT","XRPUSDT","DOGEUSDT","AVAXUSDT","LINKUSDT","DOTUSDT","ADAUSDT"]`

## Key Calculations

- **Liquidation price (long):** `entry * (1 - 0.9 / leverage)`
- **Liquidation price (short):** `entry * (1 + 0.9 / leverage)`
- **Unrealized PnL (long):** `(markPrice - entryPrice) * size`
- **Unrealized PnL (short):** `(entryPrice - markPrice) * size`
- **ROI:** `pnl / initialMargin * 100`
- **Margin required:** `positionValue / leverage` where `positionValue = price * size`
- **Estimated fee:** `positionValue * 0.0006` (taker), `* 0.0002` (maker/post-only)
- **Funding time:** Next UTC 00:00, 08:00, or 16:00 boundary

## Store Design (`useFuturesStore`)

Per-symbol preferences stored as `symbolPrefs: Record<string, { leverage: number; marginMode: "cross"|"isolated" }>`. Default leverage = 10×, default margin mode = "cross". Uses zustand/middleware `persist` with key `"zebvix-futures-store"`.

**Why:** Leverage and margin mode must survive page reloads but are UI-only preferences — not synced to server between sessions. Per-symbol storage prevents ETHUSDT leverage from polluting BTCUSDT settings.

## Routing

Two routes in `App.tsx`:
```
/futures/:symbol  → FuturesPage (reads useParams<{ symbol? }>)
/futures          → FuturesPage (symbol defaults to "BTCUSDT")
```

## Reusable from Spot Terminal

- `useTradeWebSocket(symbol)` — same WS hook, returns `{ ticker, orderBook, recentTrades, connected }`
- `DepthChart` from `src/components/trade/DepthChart.tsx` — accepts `{ bids, asks, currentPrice }`
- `useGetTicker`, `useGetOrderBook`, `useGetRecentTrades`, `useListTickers`, `useGetWalletBalances` from `@workspace/api-client-react`
- `formatPrice`, `formatChange`, `formatVolume`, `formatDate`, `getChangeClass` from `src/lib/format.ts`
