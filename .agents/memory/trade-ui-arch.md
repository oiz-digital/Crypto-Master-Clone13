---
name: Trade UI Architecture
description: How the enterprise spot trading terminal is structured in artifacts/zebvix — patterns reused by futures terminal
---

## Spot Terminal (`src/pages/trade/index.tsx`)

**State:** `src/hooks/useTradeStore.ts` — Zustand + persist. Stores favorites, recently viewed, price alerts, timeframe, chart type, order book precision, active tabs.

**WebSocket:** `src/hooks/useTradeWebSocket.ts` — connects to `/ws`, subscribes to `ticker:{symbol}`, `orderbook:{symbol}`, `trades:{symbol}` channels per symbol, auto-reconnects, heartbeat every 25s. Falls back to REST polling gracefully. Returns `{ ticker, orderBook, recentTrades, connected }`.

**Components in `src/components/trade/`:**
- `MarketSelector.tsx` — left sidebar, category tabs (All/Fav/Recent/Hot/Vol/New), search, favorites toggle
- `DepthChart.tsx` — SVG depth chart with ResizeObserver, zoom levels, hover tooltips. Accepts `{ bids, asks, currentPrice }`.
- `PriceAlerts.tsx` — dialog to create/delete price alerts, stored in Zustand

**Layout (desktop):** 4 columns — market selector (220px) | chart + bottom panel | order book (240px) | order form (280px).

**Layout (mobile):** Bottom nav (Chart/Book/Orders) + floating Buy/Sell buttons + fullscreen order form overlay.

**Why:** WS data overrides REST data when connected (merged at render time). Separate store from server state keeps UI preferences persistent across reloads without affecting API cache.

**How to apply:** When adding new trading features, add state to useTradeStore, add WS subscription channels to useTradeWebSocket, add new tabs to the right panel or bottom panel.

---

## Futures Terminal (`src/pages/futures.tsx`)

Mirrors the spot terminal pattern but adds perpetuals-specific features:

**State:** `src/hooks/useFuturesStore.ts` — Zustand + persist. Per-symbol `{ leverage, marginMode }` map, positionMode (one_way/hedge), favorites, recently viewed, price alerts, active bottom tab, active right tab, showMarketSelector flag.

**API pattern:** Futures routes are NOT in `openapi.yaml` — use `apiClient` directly:
- `GET /api/v1/futures/history` → `{ positions: FuturesPosition[] }`
- `POST /api/v1/futures/positions` → open position
- `PATCH /api/v1/futures/positions/:id/close` → close position
- `GET /api/v1/futures/funding-rates` → `{ rates: FundingRate[] }`

**Live PnL:** Computed client-side from `useGetTicker(symbol, refetchInterval: 2000)` mark price. Formula: long = (mark - entry) * size; short = (entry - mark) * size.

**Liquidation price estimate:** `entry * (1 - 0.9/leverage)` for long; `entry * (1 + 0.9/leverage)` for short. Shown on chart as amber dashed line.

**Funding countdown:** `nextFundingTime()` calculates next UTC 00:00, 08:00, or 16:00 boundary. `setInterval(tick, 1000)` updates HH:MM:SS display.

**Layout (desktop):** 4 columns — futures market selector (220px) | chart (FuturesChart SVG) + bottom panel 56px | order book/trades/depth (240px) | order form (300px).

**Layout (mobile):** Chart/Book/Orders bottom nav + fixed Long/Short buttons + fullscreen order form overlay.

**Key rule:** Leverage and margin mode are stored only in Zustand (not persisted server-side). They are sent as fields when POSTing to open a position.
