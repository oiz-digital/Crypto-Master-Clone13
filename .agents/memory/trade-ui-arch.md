---
name: Trade UI Architecture
description: How the enterprise spot trading terminal is structured in artifacts/zebvix
---

**State:** `src/hooks/useTradeStore.ts` — Zustand + persist. Stores favorites, recently viewed, price alerts, timeframe, chart type, order book precision, active tabs.

**WebSocket:** `src/hooks/useTradeWebSocket.ts` — connects to `/ws`, subscribes to ticker/orderbook/trades per symbol, auto-reconnects, heartbeat every 25s. Falls back to REST polling gracefully.

**Components in `src/components/trade/`:**
- `MarketSelector.tsx` — left sidebar with category tabs (All/Fav/Recent/Hot/Vol/New), search, favorites toggle
- `DepthChart.tsx` — SVG depth chart with ResizeObserver, zoom levels, hover tooltips
- `PriceAlerts.tsx` — dialog to create/delete price alerts, stored in Zustand

**Layout (desktop):** 4 columns — market selector (220px) | chart+bottom panel | order book (240px) | order form (280px).

**Layout (mobile):** Bottom nav (Chart/Book/Orders) + floating Buy/Sell buttons + fullscreen order form overlay.

**Why:** WS data overrides REST data when connected (merged at render time). Separate store from server state keeps UI preferences persistent across reloads without affecting API cache.

**How to apply:** When adding new trading features, add state to useTradeStore, add WebSocket subscription channels to useTradeWebSocket, add new tabs to the right panel or bottom panel.
