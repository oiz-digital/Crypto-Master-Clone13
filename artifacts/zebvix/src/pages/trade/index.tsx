import { useState, useEffect, useRef } from "react";
import { useParams, Link } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { Navbar } from "@/components/layout/Navbar";
import {
  useGetTicker, useGetOrderBook, useGetRecentTrades, useListPairs,
  useListOpenOrders, useListOrderHistory, useListTradeHistory,
  usePlaceOrder, useCancelOrder,
  getListOpenOrdersQueryKey, getGetWalletBalancesQueryKey,
  useGetWalletBalances,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { formatPrice, formatChange, getChangeClass, formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Label } from "@/components/ui/label";
import {
  X, TrendingUp, TrendingDown, Maximize2, Minimize2,
  BarChart2, BookOpen, History, Wallet, RefreshCw
} from "lucide-react";

function OrderBook({ symbol }: { symbol: string }) {
  const { data: book, isLoading } = useGetOrderBook(symbol, undefined, { query: { enabled: !!symbol, refetchInterval: 2000 } as any });
  const { data: ticker } = useGetTicker(symbol, { query: { enabled: !!symbol } as any });

  if (isLoading) return (
    <div className="p-3 space-y-0.5">
      {Array.from({ length: 20 }).map((_, i) => <Skeleton key={i} className="h-3.5 w-full opacity-50" />)}
    </div>
  );

  const bids: [string, string][] = (book as any)?.bids ?? [];
  const asks: [string, string][] = (book as any)?.asks ?? [];
  const maxBid = Math.max(...bids.map(([, qty]) => parseFloat(qty ?? "0")), 0.001);
  const maxAsk = Math.max(...asks.map(([, qty]) => parseFloat(qty ?? "0")), 0.001);
  const spread = asks[0] && bids[0]
    ? (parseFloat(asks[0][0]) - parseFloat(bids[0][0])).toFixed(2)
    : "—";

  return (
    <div className="flex flex-col h-full text-[11px] font-mono">
      <div className="grid grid-cols-3 text-muted-foreground px-3 py-1.5 border-b border-border/50 text-[10px] font-medium uppercase tracking-wider">
        <span>Price</span><span className="text-center">Qty</span><span className="text-right">Total</span>
      </div>
      <div className="flex-1 overflow-hidden flex flex-col">
        <div className="flex-1 overflow-hidden">
          {[...asks].reverse().slice(0, 12).map(([price, qty], i) => {
            const total = parseFloat(price ?? "0") * parseFloat(qty ?? "0");
            const pct = (parseFloat(qty ?? "0") / maxAsk) * 100;
            return (
              <div key={i} className="relative grid grid-cols-3 px-3 py-[2px] hover:bg-red-500/5 cursor-pointer">
                <div className="absolute inset-y-0 right-0 bg-red-500/8 transition-all" style={{ width: `${pct}%` }} />
                <span className="text-red-400 relative z-10">{formatPrice(price)}</span>
                <span className="text-center text-muted-foreground relative z-10">{parseFloat(qty ?? "0").toFixed(4)}</span>
                <span className="text-right text-muted-foreground/70 relative z-10">{formatPrice(total)}</span>
              </div>
            );
          })}
        </div>
        <div className="px-3 py-1.5 border-y border-border/50 bg-muted/10 flex items-center justify-between shrink-0">
          <span className={`text-sm font-bold ${getChangeClass(ticker?.priceChangePercent)}`}>
            {formatPrice(ticker?.lastPrice)}
          </span>
          <span className="text-[10px] text-muted-foreground">Spread: {spread}</span>
        </div>
        <div className="flex-1 overflow-hidden">
          {bids.slice(0, 12).map(([price, qty], i) => {
            const total = parseFloat(price ?? "0") * parseFloat(qty ?? "0");
            const pct = (parseFloat(qty ?? "0") / maxBid) * 100;
            return (
              <div key={i} className="relative grid grid-cols-3 px-3 py-[2px] hover:bg-emerald-500/5 cursor-pointer">
                <div className="absolute inset-y-0 right-0 bg-emerald-500/8 transition-all" style={{ width: `${pct}%` }} />
                <span className="text-emerald-400 relative z-10">{formatPrice(price)}</span>
                <span className="text-center text-muted-foreground relative z-10">{parseFloat(qty ?? "0").toFixed(4)}</span>
                <span className="text-right text-muted-foreground/70 relative z-10">{formatPrice(total)}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function RecentTrades({ symbol }: { symbol: string }) {
  const { data: trades, isLoading } = useGetRecentTrades(symbol, undefined, { query: { enabled: !!symbol, refetchInterval: 2000 } as any });
  return (
    <div className="h-full flex flex-col text-[11px] font-mono">
      <div className="grid grid-cols-3 text-muted-foreground px-3 py-1.5 border-b border-border/50 text-[10px] font-medium uppercase tracking-wider">
        <span>Price</span><span className="text-center">Amount</span><span className="text-right">Time</span>
      </div>
      <div className="flex-1 overflow-y-auto">
        {isLoading
          ? Array.from({ length: 15 }).map((_, i) => <Skeleton key={i} className="h-3.5 w-full m-1 opacity-50" />)
          : (Array.isArray(trades) ? trades : []).map((t: any) => (
            <div key={t.id} className="grid grid-cols-3 px-3 py-[2.5px] hover:bg-muted/10 transition-colors">
              <span className={t.side === "buy" ? "text-emerald-400" : "text-red-400"}>{formatPrice(t.price)}</span>
              <span className="text-center text-muted-foreground">{parseFloat(t.quantity ?? "0").toFixed(4)}</span>
              <span className="text-right text-muted-foreground/70">
                {t.executedAt ? new Date(t.executedAt).toLocaleTimeString("en-US", { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "—"}
              </span>
            </div>
          ))
        }
      </div>
    </div>
  );
}

function TradingChart({ symbol, ticker }: { symbol: string; ticker: any }) {
  const isPositive = parseFloat(ticker?.priceChangePercent ?? "0") >= 0;
  const svgRef = useRef<SVGSVGElement>(null);

  const points = Array.from({ length: 60 }, (_, i) => {
    const base = parseFloat(ticker?.lastPrice ?? "50000");
    return base * (0.985 + Math.sin(i * 0.35 + 1.2) * 0.007 + Math.cos(i * 0.2) * 0.004 + (Math.random() - 0.5) * 0.002);
  });
  points[points.length - 1] = parseFloat(ticker?.lastPrice ?? "50000");

  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;
  const W = 800, H = 240;

  const pathD = points.map((p, i) => {
    const x = (i / (points.length - 1)) * W;
    const y = H - ((p - min) / range) * (H - 30) - 15;
    return `${i === 0 ? "M" : "L"}${x},${y}`;
  }).join(" ");
  const fillD = pathD + ` L${W},${H} L0,${H} Z`;
  const color = isPositive ? "#10b981" : "#ef4444";

  return (
    <div className="relative flex-1 flex flex-col">
      <div className="flex items-center gap-4 px-4 py-2 border-b border-border/50 bg-muted/5 shrink-0">
        {["1m", "5m", "15m", "1h", "4h", "1d", "1w"].map((tf) => (
          <button key={tf} className={`text-xs font-bold px-2 py-1 rounded transition-all ${tf === "1h" ? "bg-primary/20 text-primary" : "text-muted-foreground hover:text-foreground"}`}>
            {tf}
          </button>
        ))}
        <div className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
          <BarChart2 className="h-3.5 w-3.5" />
          <span>Candlestick</span>
        </div>
      </div>
      <div className="flex-1 relative overflow-hidden bg-gradient-to-b from-background/50 to-background">
        <svg ref={svgRef} className="absolute inset-0 w-full h-full" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
          <defs>
            <linearGradient id="tradeGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.2} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          {[0.25, 0.5, 0.75].map((p) => (
            <line key={p} x1="0" y1={H * p} x2={W} y2={H * p} stroke="rgba(255,255,255,0.04)" strokeWidth="1" />
          ))}
          <path d={fillD} fill="url(#tradeGrad)" />
          <path d={pathD} stroke={color} strokeWidth="1.5" fill="none" />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center bg-background/60 backdrop-blur-sm rounded-2xl px-8 py-5 border border-border/30">
            <div className={`text-5xl font-black font-mono tabular-nums mb-1.5 ${isPositive ? "text-emerald-400" : "text-red-400"}`}>
              ${formatPrice(ticker?.lastPrice)}
            </div>
            <div className="flex items-center justify-center gap-3 text-sm">
              <span className={`flex items-center gap-1 font-bold ${isPositive ? "text-emerald-400" : "text-red-400"}`}>
                {isPositive ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                {formatChange(ticker?.priceChangePercent)}
              </span>
              <span className="text-muted-foreground font-mono">·</span>
              <span className="text-muted-foreground font-mono text-xs">{symbol}</span>
            </div>
          </div>
        </div>
        <div className="absolute top-3 right-4 flex flex-col items-end gap-0.5 text-[10px] font-mono">
          <span className="text-muted-foreground/60">H: <span className="text-emerald-400">${formatPrice(ticker?.highPrice)}</span></span>
          <span className="text-muted-foreground/60">L: <span className="text-red-400">${formatPrice(ticker?.lowPrice)}</span></span>
        </div>
      </div>
    </div>
  );
}

function OrderForm({ symbol, ticker }: { symbol: string; ticker: any }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [side, setSide] = useState<"buy" | "sell">("buy");
  const [orderType, setOrderType] = useState<"limit" | "market" | "stop_limit">("limit");
  const [price, setPrice] = useState("");
  const [quantity, setQuantity] = useState("");
  const [stopPrice, setStopPrice] = useState("");
  const [tif, setTif] = useState("GTC");

  const { data: wallet } = useGetWalletBalances({ query: { enabled: !!user } as any });
  const placeOrder = usePlaceOrder({
    mutation: {
      onSuccess: () => {
        toast({ title: "Order placed", description: `${side.toUpperCase()} ${quantity} ${symbol.replace("USDT", "")} submitted` });
        setQuantity(""); setPrice("");
        qc.invalidateQueries({ queryKey: getListOpenOrdersQueryKey() });
        qc.invalidateQueries({ queryKey: getGetWalletBalancesQueryKey() });
      },
      onError: (err: any) => {
        toast({ variant: "destructive", title: "Order failed", description: err?.data?.message ?? "Failed to place order" });
      },
    },
  });

  const baseCoin = symbol.replace("USDT", "");
  const spotBalance = (wallet as any)?.spot ?? [];
  const quoteBalance = parseFloat(spotBalance.find((b: any) => b.coin === "USDT")?.available ?? "0");
  const baseBalance = parseFloat(spotBalance.find((b: any) => b.coin === baseCoin)?.available ?? "0");
  const effectivePrice = parseFloat(price || ticker?.lastPrice || "0");
  const total = effectivePrice * parseFloat(quantity || "0");

  const setQtyPercent = (pct: number) => {
    if (side === "buy") {
      const maxQty = quoteBalance / effectivePrice;
      setQuantity((maxQty * pct).toFixed(6));
    } else {
      setQuantity((baseBalance * pct).toFixed(6));
    }
  };

  function handleSubmit() {
    if (!user) { toast({ variant: "destructive", title: "Please login to trade" }); return; }
    if (!quantity || parseFloat(quantity) <= 0) { toast({ variant: "destructive", title: "Enter a valid quantity" }); return; }
    if (orderType !== "market" && (!price || parseFloat(price) <= 0)) { toast({ variant: "destructive", title: "Enter a valid price" }); return; }
    placeOrder.mutate({
      data: {
        symbol,
        side,
        type: orderType,
        quantity: quantity,
        price: orderType === "market" ? undefined : price || undefined,
        timeInForce: tif as any,
      },
    });
  }

  const isBuy = side === "buy";

  return (
    <div className="p-4 flex flex-col gap-3 h-full overflow-y-auto">
      <div className="flex rounded-xl overflow-hidden border border-border/50">
        <button onClick={() => setSide("buy")}
          className={`flex-1 py-2.5 text-sm font-bold transition-all flex items-center justify-center gap-1.5 ${isBuy ? "bg-emerald-500 text-white" : "text-muted-foreground hover:bg-muted/30"}`}>
          <TrendingUp className="h-3.5 w-3.5" /> Buy
        </button>
        <button onClick={() => setSide("sell")}
          className={`flex-1 py-2.5 text-sm font-bold transition-all flex items-center justify-center gap-1.5 ${!isBuy ? "bg-red-500 text-white" : "text-muted-foreground hover:bg-muted/30"}`}>
          <TrendingDown className="h-3.5 w-3.5" /> Sell
        </button>
      </div>

      <div className="flex gap-1 p-1 rounded-lg bg-muted/40 border border-border/50">
        {(["limit", "market", "stop_limit"] as const).map((t) => (
          <button key={t} onClick={() => setOrderType(t)}
            className={`flex-1 py-1.5 text-[10px] rounded-md font-bold capitalize transition-all ${orderType === t ? "bg-background border border-border/50 shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}>
            {t.replace("_", " ")}
          </button>
        ))}
      </div>

      <div className="flex justify-between text-xs text-muted-foreground border border-border/50 rounded-lg px-3 py-2 bg-muted/20">
        <span className="font-medium">Available</span>
        <span className="font-mono font-bold text-foreground">
          {isBuy ? `${quoteBalance.toLocaleString("en", { maximumFractionDigits: 2 })} USDT` : `${baseBalance.toFixed(6)} ${baseCoin}`}
        </span>
      </div>

      {orderType === "stop_limit" && (
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground">Stop Price (USDT)</Label>
          <div className="relative">
            <Input value={stopPrice} onChange={(e) => setStopPrice(e.target.value)}
              placeholder="0.00" className="h-10 pr-14 font-mono text-sm bg-muted/40 border-border/50" />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground font-medium">USDT</span>
          </div>
        </div>
      )}

      {orderType !== "market" && (
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground">Price (USDT)</Label>
          <div className="relative">
            <Input value={price} onChange={(e) => setPrice(e.target.value)}
              placeholder={ticker?.lastPrice ?? "0.00"}
              className="h-10 pr-14 font-mono text-sm bg-muted/40 border-border/50 focus:border-primary" />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground font-medium">USDT</span>
          </div>
        </div>
      )}

      <div className="space-y-1.5">
        <Label className="text-xs font-medium text-muted-foreground">Amount ({baseCoin})</Label>
        <div className="relative">
          <Input value={quantity} onChange={(e) => setQuantity(e.target.value)}
            placeholder="0.00" className="h-10 pr-14 font-mono text-sm bg-muted/40 border-border/50 focus:border-primary" />
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground font-medium">{baseCoin}</span>
        </div>
        <div className="grid grid-cols-4 gap-1">
          {[0.25, 0.5, 0.75, 1].map(p => (
            <button key={p} type="button" onClick={() => setQtyPercent(p)}
              className="py-1 text-[10px] font-bold rounded border border-border/50 bg-muted/30 hover:bg-muted/60 hover:border-primary/40 text-muted-foreground hover:text-foreground transition-all">
              {p * 100}%
            </button>
          ))}
        </div>
      </div>

      {orderType === "limit" && (
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground">Time in Force</Label>
          <Select value={tif} onValueChange={setTif}>
            <SelectTrigger className="h-10 text-xs bg-muted/40 border-border/50">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="GTC">GTC — Good Till Cancel</SelectItem>
              <SelectItem value="IOC">IOC — Immediate or Cancel</SelectItem>
              <SelectItem value="FOK">FOK — Fill or Kill</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}

      {(quantity || price) && (
        <div className="p-3 rounded-lg bg-muted/20 border border-border/50 space-y-1.5 text-xs">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Est. Total</span>
            <span className="font-mono font-bold">{total.toFixed(2)} USDT</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Maker Fee (0.10%)</span>
            <span className="font-mono text-muted-foreground">{(total * 0.001).toFixed(4)} USDT</span>
          </div>
        </div>
      )}

      {user ? (
        <Button
          className={`w-full font-bold shadow-lg mt-auto ${isBuy ? "bg-emerald-500 hover:bg-emerald-600 shadow-emerald-500/20 text-white" : "bg-red-500 hover:bg-red-600 shadow-red-500/20 text-white"}`}
          onClick={handleSubmit}
          disabled={placeOrder.isPending}>
          {placeOrder.isPending ? (
            <span className="flex items-center gap-2">
              <span className="h-4 w-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
              Placing...
            </span>
          ) : `${isBuy ? "Buy" : "Sell"} ${baseCoin}`}
        </Button>
      ) : (
        <div className="mt-auto text-center space-y-2">
          <Link href="/auth/login"><Button className="w-full font-bold">Login to Trade</Button></Link>
          <p className="text-xs text-muted-foreground">
            No account? <Link href="/auth/register" className="text-primary hover:underline font-semibold">Register free</Link>
          </p>
        </div>
      )}
    </div>
  );
}

function OpenOrdersTable({ symbol }: { symbol: string }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: orders, isLoading } = useListOpenOrders({ symbol }, { query: { enabled: !!user } as any });
  const cancel = useCancelOrder({
    mutation: { onSuccess: () => qc.invalidateQueries({ queryKey: getListOpenOrdersQueryKey() }) },
  });

  if (!user) return <div className="text-center text-muted-foreground py-6 text-xs">Login to view your open orders</div>;
  if (isLoading) return <div className="p-3 space-y-1">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-6 w-full" />)}</div>;
  const list = Array.isArray(orders) ? orders : [];
  if (!list.length) return <div className="text-center text-muted-foreground py-6 text-xs">No open orders for {symbol}</div>;

  return (
    <table className="w-full text-xs">
      <thead>
        <tr className="text-muted-foreground border-b border-border/50 text-[10px]">
          <th className="text-left px-4 py-2 font-semibold uppercase">Type</th>
          <th className="text-left px-4 py-2 font-semibold uppercase">Side</th>
          <th className="text-right px-4 py-2 font-semibold uppercase">Price</th>
          <th className="text-right px-4 py-2 font-semibold uppercase">Qty</th>
          <th className="text-right px-4 py-2 font-semibold uppercase">Filled</th>
          <th className="text-right px-4 py-2 font-semibold uppercase">Time</th>
          <th className="px-4 py-2"></th>
        </tr>
      </thead>
      <tbody>
        {list.map((o: any) => (
          <tr key={o.id} className="border-b border-border/50 hover:bg-muted/10 transition-colors">
            <td className="px-4 py-2 capitalize text-muted-foreground">{o.type?.replace("_", " ")}</td>
            <td className={`px-4 py-2 capitalize font-bold ${o.side === "buy" ? "text-emerald-400" : "text-red-400"}`}>{o.side}</td>
            <td className="px-4 py-2 text-right font-mono">{formatPrice(o.price)}</td>
            <td className="px-4 py-2 text-right font-mono">{parseFloat(o.quantity ?? "0").toFixed(4)}</td>
            <td className="px-4 py-2 text-right font-mono text-muted-foreground">{parseFloat(o.executedQty ?? "0").toFixed(4)}</td>
            <td className="px-4 py-2 text-right text-muted-foreground">{o.createdAt ? new Date(o.createdAt).toLocaleTimeString() : "—"}</td>
            <td className="px-4 py-2">
              <button onClick={() => cancel.mutate({ orderId: o.id } as any)}
                className="text-red-400 hover:text-red-300 hover:bg-red-400/10 p-0.5 rounded transition-colors">
                <X className="h-3.5 w-3.5" />
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function OrderHistoryTable() {
  const { user } = useAuth();
  const { data, isLoading } = useListOrderHistory(undefined, { query: { enabled: !!user } as any });
  if (!user) return <div className="text-center text-muted-foreground py-6 text-xs">Login to view order history</div>;
  if (isLoading) return <div className="p-3 space-y-1">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-6 w-full" />)}</div>;
  const list = (data as any)?.data ?? [];
  if (!list.length) return <div className="text-center text-muted-foreground py-6 text-xs">No order history</div>;

  return (
    <table className="w-full text-xs">
      <thead>
        <tr className="text-muted-foreground border-b border-border/50 text-[10px]">
          <th className="text-left px-4 py-2 font-semibold uppercase">Pair</th>
          <th className="text-left px-4 py-2 font-semibold uppercase">Side</th>
          <th className="text-left px-4 py-2 font-semibold uppercase">Type</th>
          <th className="text-right px-4 py-2 font-semibold uppercase">Price</th>
          <th className="text-right px-4 py-2 font-semibold uppercase">Qty</th>
          <th className="text-left px-4 py-2 font-semibold uppercase">Status</th>
          <th className="text-right px-4 py-2 font-semibold uppercase">Date</th>
        </tr>
      </thead>
      <tbody>
        {list.slice(0, 20).map((o: any) => (
          <tr key={o.id} className="border-b border-border/50 hover:bg-muted/10 transition-colors">
            <td className="px-4 py-2 font-bold font-mono">{o.symbol}</td>
            <td className={`px-4 py-2 capitalize font-bold ${o.side === "buy" ? "text-emerald-400" : "text-red-400"}`}>{o.side}</td>
            <td className="px-4 py-2 capitalize text-muted-foreground">{o.type?.replace("_", " ")}</td>
            <td className="px-4 py-2 text-right font-mono">{formatPrice(o.price ?? o.avgPrice)}</td>
            <td className="px-4 py-2 text-right font-mono">{parseFloat(o.quantity ?? "0").toFixed(4)}</td>
            <td className="px-4 py-2">
              <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                o.status === "filled" ? "bg-emerald-500/10 text-emerald-400" :
                o.status === "cancelled" ? "bg-muted text-muted-foreground" : "bg-primary/10 text-primary"
              }`}>{o.status}</span>
            </td>
            <td className="px-4 py-2 text-right text-muted-foreground">{formatDate(o.createdAt)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function TradeHistoryTable() {
  const { user } = useAuth();
  const { data, isLoading } = useListTradeHistory(undefined, { query: { enabled: !!user } as any });
  if (!user) return <div className="text-center text-muted-foreground py-6 text-xs">Login to view trade history</div>;
  if (isLoading) return <div className="p-3 space-y-1">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-6 w-full" />)}</div>;
  const list = (data as any)?.data ?? [];
  if (!list.length) return <div className="text-center text-muted-foreground py-6 text-xs">No trade history</div>;

  return (
    <table className="w-full text-xs">
      <thead>
        <tr className="text-muted-foreground border-b border-border/50 text-[10px]">
          <th className="text-left px-4 py-2 font-semibold uppercase">Pair</th>
          <th className="text-left px-4 py-2 font-semibold uppercase">Side</th>
          <th className="text-right px-4 py-2 font-semibold uppercase">Price</th>
          <th className="text-right px-4 py-2 font-semibold uppercase">Qty</th>
          <th className="text-right px-4 py-2 font-semibold uppercase">Total</th>
          <th className="text-right px-4 py-2 font-semibold uppercase">Fee</th>
          <th className="text-right px-4 py-2 font-semibold uppercase">Date</th>
        </tr>
      </thead>
      <tbody>
        {list.slice(0, 20).map((t: any) => {
          const total = parseFloat(t.price ?? "0") * parseFloat(t.quantity ?? "0");
          return (
            <tr key={t.id} className="border-b border-border/50 hover:bg-muted/10 transition-colors">
              <td className="px-4 py-2 font-bold font-mono">{t.symbol}</td>
              <td className={`px-4 py-2 capitalize font-bold ${t.side === "buy" ? "text-emerald-400" : "text-red-400"}`}>{t.side}</td>
              <td className="px-4 py-2 text-right font-mono">{formatPrice(t.price)}</td>
              <td className="px-4 py-2 text-right font-mono">{parseFloat(t.quantity ?? "0").toFixed(4)}</td>
              <td className="px-4 py-2 text-right font-mono font-semibold">{formatPrice(total)}</td>
              <td className="px-4 py-2 text-right font-mono text-muted-foreground">{formatPrice(t.fee ?? 0)}</td>
              <td className="px-4 py-2 text-right text-muted-foreground">{formatDate(t.executedAt)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function WalletAssets({ symbol }: { symbol: string }) {
  const { user } = useAuth();
  const { data: wallet } = useGetWalletBalances({ query: { enabled: !!user } as any });
  const baseCoin = symbol.replace("USDT", "");
  const spot = (wallet as any)?.spot ?? [];
  if (!user) return <div className="text-center text-muted-foreground py-6 text-xs">Login to view assets</div>;

  return (
    <div className="p-3 space-y-1">
      {spot.slice(0, 10).map((b: any) => (
        <div key={b.coin} className="flex items-center justify-between p-2.5 rounded-lg hover:bg-muted/30 transition-colors">
          <div className="flex items-center gap-2">
            <div className={`h-6 w-6 rounded text-[10px] font-bold flex items-center justify-center border ${b.coin === baseCoin ? "bg-primary/10 text-primary border-primary/30" : "bg-muted text-muted-foreground border-border/50"}`}>
              {b.coin[0]}
            </div>
            <span className="text-xs font-bold">{b.coin}</span>
          </div>
          <div className="text-right">
            <div className="text-xs font-mono font-semibold">{parseFloat(b.available ?? "0").toFixed(6)}</div>
            <div className="text-[10px] text-muted-foreground font-mono">${formatPrice(b.usdtValue)}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function TradePage() {
  const { symbol = "BTCUSDT" } = useParams();
  const sym = symbol.toUpperCase();
  const { data: ticker } = useGetTicker(sym, { query: { refetchInterval: 2000 } as any });
  const { data: pairs } = useListPairs();
  const [bottomTab, setBottomTab] = useState<"open" | "history" | "trades">("open");
  const [rightTab, setRightTab] = useState<"book" | "trades" | "assets">("book");
  const [fullscreen, setFullscreen] = useState(false);

  const isPositive = parseFloat(ticker?.priceChangePercent ?? "0") >= 0;

  return (
    <div className={`flex flex-col bg-background ${fullscreen ? "fixed inset-0 z-50" : "h-screen"} overflow-hidden`}>
      <Navbar />

      {/* Ticker bar */}
      <div className="flex items-center gap-4 px-4 py-2 border-b border-border/50 bg-card/30 backdrop-blur-sm overflow-x-auto shrink-0">
        <Select value={sym} onValueChange={(v) => (window.location.href = `/trade/${v}`)}>
          <SelectTrigger className="w-32 font-black text-sm border-0 bg-transparent p-0 h-auto focus:ring-0 shrink-0">
            <SelectValue>{sym}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {(Array.isArray(pairs) ? pairs : []).map((p: any) => (
              <SelectItem key={p.symbol} value={p.symbol ?? ""}>{p.symbol}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="flex items-baseline gap-1.5 shrink-0">
          <span className={`text-xl font-black font-mono tabular-nums ${isPositive ? "text-emerald-400" : "text-red-400"}`}>
            {formatPrice(ticker?.lastPrice)}
          </span>
          <span className="text-xs text-muted-foreground">USDT</span>
        </div>

        <div className={`text-xs font-bold px-2.5 py-1 rounded-full shrink-0 ${isPositive ? "bg-emerald-500/10 text-emerald-400" : "bg-red-500/10 text-red-400"}`}>
          {formatChange(ticker?.priceChangePercent)}
        </div>

        {[
          { label: "24h High", value: formatPrice(ticker?.highPrice), cls: "text-emerald-400" },
          { label: "24h Low", value: formatPrice(ticker?.lowPrice), cls: "text-red-400" },
          { label: "24h Vol", value: parseFloat(ticker?.volume ?? "0").toLocaleString() },
          { label: "24h Chg", value: `$${formatPrice(ticker?.priceChange)}` },
        ].map(({ label, value, cls }) => (
          <div key={label} className="hidden md:flex flex-col text-xs shrink-0">
            <span className="text-muted-foreground text-[10px]">{label}</span>
            <span className={`font-mono font-bold ${cls ?? ""}`}>{value}</span>
          </div>
        ))}

        <div className="ml-auto flex items-center gap-2">
          <button onClick={() => setFullscreen(!fullscreen)} className="h-7 w-7 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
            {fullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Main grid */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Chart + bottom panel */}
        <div className="flex-1 border-r border-border/50 flex flex-col min-h-0 overflow-hidden">
          <TradingChart symbol={sym} ticker={ticker} />

          {/* Bottom panel */}
          <div className="border-t border-border/50 h-48 flex-shrink-0 flex flex-col min-h-0">
            <div className="flex items-center gap-1 px-4 border-b border-border/50 bg-muted/10 shrink-0">
              {[
                { key: "open", label: "Open Orders", icon: RefreshCw },
                { key: "history", label: "Order History", icon: History },
                { key: "trades", label: "My Trades", icon: BarChart2 },
              ].map(({ key, label, icon: Icon }) => (
                <button key={key} onClick={() => setBottomTab(key as any)}
                  className={`py-2.5 px-3 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 ${
                    bottomTab === key ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
                  }`}>
                  <Icon className="h-3 w-3" /> {label}
                </button>
              ))}
            </div>
            <div className="flex-1 overflow-y-auto">
              {bottomTab === "open" ? <OpenOrdersTable symbol={sym} /> :
               bottomTab === "history" ? <OrderHistoryTable /> :
               <TradeHistoryTable />}
            </div>
          </div>
        </div>

        {/* Right panels */}
        <div className="hidden lg:flex w-60 border-r border-border/50 flex-col min-h-0">
          <div className="flex border-b border-border/50 bg-muted/10 shrink-0">
            {[
              { key: "book", label: "Book", icon: BookOpen },
              { key: "trades", label: "Trades", icon: History },
              { key: "assets", label: "Assets", icon: Wallet },
            ].map(({ key, label, icon: Icon }) => (
              <button key={key} onClick={() => setRightTab(key as any)}
                className={`flex-1 py-2 text-[10px] font-bold flex items-center justify-center gap-1 transition-all ${
                  rightTab === key ? "text-foreground bg-muted/20" : "text-muted-foreground hover:text-foreground"
                }`}>
                <Icon className="h-3 w-3" /> {label}
              </button>
            ))}
          </div>
          <div className="flex-1 overflow-hidden">
            {rightTab === "book" ? <OrderBook symbol={sym} /> :
             rightTab === "trades" ? <RecentTrades symbol={sym} /> :
             <WalletAssets symbol={sym} />}
          </div>
        </div>

        {/* Order form */}
        <div className="w-64 shrink-0 overflow-hidden border-l border-border/50 flex flex-col">
          <div className="px-4 py-2 border-b border-border/50 bg-muted/10 shrink-0">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Place Order</span>
          </div>
          <div className="flex-1 overflow-y-auto">
            <OrderForm symbol={sym} ticker={ticker} />
          </div>
        </div>
      </div>
    </div>
  );
}
