import { useEffect, useRef, useCallback, useState } from "react";

interface WsTicker {
  symbol: string;
  lastPrice: string;
  priceChangePercent: string;
  priceChange: string;
  highPrice: string;
  lowPrice: string;
  volume: string;
  quoteVolume: string;
  openPrice: string;
}

interface WsOrderBookEntry {
  price: string;
  quantity: string;
}

interface WsOrderBook {
  symbol: string;
  bids: [string, string][];
  asks: [string, string][];
  lastUpdateId: number;
}

interface WsTrade {
  id: string;
  symbol: string;
  price: string;
  quantity: string;
  side: "buy" | "sell";
  executedAt: string;
}

export interface TradeWsData {
  ticker: WsTicker | null;
  orderBook: WsOrderBook | null;
  recentTrades: WsTrade[];
  connected: boolean;
  connecting: boolean;
}

export function useTradeWebSocket(symbol: string): TradeWsData {
  const ws = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const heartbeatTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const [ticker, setTicker] = useState<WsTicker | null>(null);
  const [orderBook, setOrderBook] = useState<WsOrderBook | null>(null);
  const [recentTrades, setRecentTrades] = useState<WsTrade[]>([]);
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const symbolRef = useRef(symbol);
  symbolRef.current = symbol;

  const connect = useCallback(() => {
    if (ws.current?.readyState === WebSocket.CONNECTING || ws.current?.readyState === WebSocket.OPEN) return;

    setConnecting(true);
    const token = localStorage.getItem("accessToken");
    const protocol = window.location.protocol === "https:" ? "wss" : "ws";
    const host = window.location.host;
    const url = `${protocol}://${host}/ws${token ? `?token=${token}` : ""}`;

    try {
      const socket = new WebSocket(url);
      ws.current = socket;

      socket.onopen = () => {
        setConnected(true);
        setConnecting(false);
        const sym = symbolRef.current;
        socket.send(JSON.stringify({ type: "subscribe", channels: ["ticker", "orderbook", "trades"], symbol: sym }));
        heartbeatTimer.current = setInterval(() => {
          if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: "ping" }));
        }, 25000);
      };

      socket.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === "ticker" && msg.data) setTicker(msg.data);
          else if (msg.type === "orderbook" && msg.data) setOrderBook(msg.data);
          else if (msg.type === "trade" && msg.data) {
            setRecentTrades((prev) => [msg.data, ...prev].slice(0, 50));
          } else if (msg.type === "trades" && Array.isArray(msg.data)) {
            setRecentTrades(msg.data.slice(0, 50));
          }
        } catch {}
      };

      socket.onerror = () => { setConnected(false); setConnecting(false); };

      socket.onclose = () => {
        setConnected(false);
        setConnecting(false);
        if (heartbeatTimer.current) clearInterval(heartbeatTimer.current);
        reconnectTimer.current = setTimeout(connect, 3000);
      };
    } catch {
      setConnecting(false);
      reconnectTimer.current = setTimeout(connect, 3000);
    }
  }, []);

  useEffect(() => {
    connect();
    return () => {
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      if (heartbeatTimer.current) clearInterval(heartbeatTimer.current);
      ws.current?.close();
    };
  }, [connect]);

  useEffect(() => {
    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({ type: "unsubscribe", channels: ["ticker", "orderbook", "trades"] }));
      ws.current.send(JSON.stringify({ type: "subscribe", channels: ["ticker", "orderbook", "trades"], symbol }));
    }
    setTicker(null);
    setOrderBook(null);
    setRecentTrades([]);
  }, [symbol]);

  return { ticker, orderBook, recentTrades, connected, connecting };
}
