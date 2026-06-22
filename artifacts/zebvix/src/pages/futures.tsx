import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useToast } from "@/hooks/use-toast";
import { apiClient } from "@/lib/api";
import {
  TrendingUp, TrendingDown, Zap, AlertTriangle, BarChart3,
  RefreshCw, Plus, X, ChevronUp, ChevronDown, Activity
} from "lucide-react";

type Position = {
  id: string; symbol: string; side: string; leverage: number;
  size: string; entryPrice: string; markPrice: string;
  liquidationPrice: string; margin: string; unrealizedPnl: string;
  realizedPnl: string; status: string; marginType: string;
};

const SYMBOLS = ["BTCUSDT", "ETHUSDT", "SOLUSDT", "BNBUSDT", "XRPUSDT"];
const LEVERAGES = [1, 2, 3, 5, 10, 20, 50, 100, 125];

const MOCK_PRICES: Record<string, number> = {
  BTCUSDT: 67842, ETHUSDT: 3521, SOLUSDT: 178.32, BNBUSDT: 412.50, XRPUSDT: 0.6123,
};

export default function FuturesPage() {
  const { toast } = useToast();
  const [positions, setPositions] = useState<Position[]>([]);
  const [loading, setLoading] = useState(true);
  const [symbol, setSymbol] = useState("BTCUSDT");
  const [side, setSide] = useState<"long" | "short">("long");
  const [leverage, setLeverage] = useState(10);
  const [marginType, setMarginType] = useState<"cross" | "isolated">("cross");
  const [size, setSize] = useState("");
  const [margin, setMargin] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const currentPrice = MOCK_PRICES[symbol] ?? 0;
  const liqEstimate = side === "long"
    ? (currentPrice * (1 - 1 / leverage * 0.8)).toFixed(2)
    : (currentPrice * (1 + 1 / leverage * 0.8)).toFixed(2);

  useEffect(() => { load(); }, []);
  async function load() {
    setLoading(true);
    try {
      const { data } = await apiClient.get("/api/v1/futures/positions");
      setPositions(data.positions ?? []);
    } catch { } finally { setLoading(false); }
  }

  async function openPosition() {
    if (!size || !margin) { toast({ title: "Fill in size and margin", variant: "destructive" }); return; }
    setSubmitting(true);
    try {
      await apiClient.post("/api/v1/futures/positions", {
        symbol, side, marginType, leverage,
        size, entryPrice: currentPrice.toFixed(8), margin,
      });
      toast({ title: "Position opened" });
      setSize(""); setMargin("");
      load();
    } catch (e: any) {
      toast({ title: "Failed", description: e.message, variant: "destructive" });
    } finally { setSubmitting(false); }
  }

  async function closePosition(id: string) {
    const [pos] = positions.filter(p => p.id === id);
    const closePrice = MOCK_PRICES[pos.symbol] ?? parseFloat(pos.entryPrice);
    try {
      await apiClient.patch(`/api/v1/futures/positions/${id}/close`, { closePrice: closePrice.toString() });
      toast({ title: "Position closed" });
      load();
    } catch (e: any) {
      toast({ title: "Failed", description: e.message, variant: "destructive" });
    }
  }

  const totalUnrealizedPnl = positions.reduce((sum, p) => sum + parseFloat(p.unrealizedPnl ?? "0"), 0);

  return (
    <DashboardLayout>
      <div className="space-y-6 pb-10">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Futures Trading</h1>
            <p className="text-sm text-white/50 mt-1">USDT Perpetual • Cross/Isolated Margin • Up to 125x Leverage</p>
          </div>
          <div className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold ${totalUnrealizedPnl >= 0 ? "bg-emerald-500/10 text-emerald-400" : "bg-red-500/10 text-red-400"}`}>
            <Activity className="w-4 h-4" />
            Unrealized PnL: {totalUnrealizedPnl >= 0 ? "+" : ""}{totalUnrealizedPnl.toFixed(2)} USDT
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Order Panel */}
          <div className="glass-card p-6 space-y-5">
            <h2 className="text-white font-semibold">Open Position</h2>

            {/* Symbol */}
            <div>
              <label className="text-xs text-white/50 mb-1 block">Contract</label>
              <select value={symbol} onChange={e => setSymbol(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500">
                {SYMBOLS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>

            {/* Mark Price */}
            <div className="bg-blue-500/10 rounded-xl p-3 flex justify-between">
              <span className="text-white/50 text-sm">Mark Price</span>
              <span className="text-white font-mono font-semibold">${currentPrice.toLocaleString()}</span>
            </div>

            {/* Side */}
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => setSide("long")}
                className={`py-2.5 rounded-xl text-sm font-semibold transition-all ${side === "long" ? "bg-emerald-500 text-white" : "bg-white/5 text-white/50 hover:bg-emerald-500/20"}`}>
                <ChevronUp className="w-4 h-4 inline mr-1" />Long
              </button>
              <button onClick={() => setSide("short")}
                className={`py-2.5 rounded-xl text-sm font-semibold transition-all ${side === "short" ? "bg-red-500 text-white" : "bg-white/5 text-white/50 hover:bg-red-500/20"}`}>
                <ChevronDown className="w-4 h-4 inline mr-1" />Short
              </button>
            </div>

            {/* Margin Type */}
            <div className="grid grid-cols-2 gap-2">
              {(["cross", "isolated"] as const).map(t => (
                <button key={t} onClick={() => setMarginType(t)}
                  className={`py-2 rounded-xl text-xs font-medium transition-all capitalize ${marginType === t ? "bg-blue-500/20 text-blue-400 border border-blue-500/40" : "bg-white/5 text-white/40"}`}>
                  {t} Margin
                </button>
              ))}
            </div>

            {/* Leverage */}
            <div>
              <label className="text-xs text-white/50 mb-2 block">Leverage: <span className="text-white font-bold">{leverage}x</span></label>
              <div className="flex flex-wrap gap-1">
                {LEVERAGES.map(l => (
                  <button key={l} onClick={() => setLeverage(l)}
                    className={`px-2 py-1 rounded-lg text-xs font-medium transition-all ${leverage === l ? "bg-blue-500 text-white" : "bg-white/5 text-white/40 hover:bg-white/10"}`}>
                    {l}x
                  </button>
                ))}
              </div>
            </div>

            {/* Size & Margin */}
            <div className="space-y-3">
              <div>
                <label className="text-xs text-white/50 mb-1 block">Size (Contracts)</label>
                <input value={size} onChange={e => setSize(e.target.value)} placeholder="0.001"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500" />
              </div>
              <div>
                <label className="text-xs text-white/50 mb-1 block">Margin (USDT)</label>
                <input value={margin} onChange={e => setMargin(e.target.value)} placeholder="100"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500" />
              </div>
            </div>

            {/* Est. Liquidation */}
            <div className="bg-red-500/5 border border-red-500/20 rounded-xl p-3 flex justify-between">
              <span className="text-red-400/70 text-xs flex items-center gap-1"><AlertTriangle className="w-3 h-3" />Est. Liq. Price</span>
              <span className="text-red-400 text-xs font-mono">${parseFloat(liqEstimate).toLocaleString()}</span>
            </div>

            <button onClick={openPosition} disabled={submitting}
              className={`w-full py-3 rounded-xl font-semibold text-sm transition-all ${side === "long" ? "bg-emerald-500 hover:bg-emerald-400 text-white" : "bg-red-500 hover:bg-red-400 text-white"} disabled:opacity-50`}>
              {submitting ? "Opening..." : `Open ${side === "long" ? "Long" : "Short"} Position`}
            </button>

            {/* Info */}
            <div className="text-xs text-white/30 space-y-1 border-t border-white/5 pt-3">
              <p>• Funding Rate: 0.01% / 8h</p>
              <p>• Initial Margin Rate: {(100 / leverage).toFixed(1)}%</p>
              <p>• Maintenance Margin Rate: {(100 / leverage * 0.5).toFixed(1)}%</p>
            </div>
          </div>

          {/* Open Positions */}
          <div className="xl:col-span-2 glass-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-white font-semibold">Open Positions</h2>
              <button onClick={load} className="text-white/40 hover:text-white transition-colors">
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>

            {loading ? (
              <div className="flex items-center justify-center h-32"><RefreshCw className="w-5 h-5 text-blue-400 animate-spin" /></div>
            ) : positions.length === 0 ? (
              <div className="text-center py-12 text-white/30">
                <BarChart3 className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p>No open positions</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-white/40 text-xs border-b border-white/5">
                      <th className="text-left pb-3">Contract</th>
                      <th className="text-left pb-3">Side</th>
                      <th className="text-right pb-3">Size</th>
                      <th className="text-right pb-3">Entry</th>
                      <th className="text-right pb-3">Liq. Price</th>
                      <th className="text-right pb-3">Margin</th>
                      <th className="text-right pb-3">PnL</th>
                      <th className="text-right pb-3"></th>
                    </tr>
                  </thead>
                  <tbody className="space-y-1">
                    {positions.map(p => {
                      const pnl = parseFloat(p.unrealizedPnl ?? "0");
                      return (
                        <tr key={p.id} className="border-b border-white/5 hover:bg-white/2">
                          <td className="py-3 text-white font-medium">{p.symbol}</td>
                          <td className="py-3">
                            <span className={`px-2 py-0.5 rounded text-xs font-semibold ${p.side === "long" ? "bg-emerald-500/15 text-emerald-400" : "bg-red-500/15 text-red-400"}`}>
                              {p.side === "long" ? "↑" : "↓"} {p.side.toUpperCase()} {p.leverage}x
                            </span>
                          </td>
                          <td className="py-3 text-right text-white/80 font-mono">{parseFloat(p.size).toFixed(4)}</td>
                          <td className="py-3 text-right text-white/80 font-mono">${parseFloat(p.entryPrice).toLocaleString()}</td>
                          <td className="py-3 text-right text-red-400 font-mono">${parseFloat(p.liquidationPrice ?? "0").toLocaleString()}</td>
                          <td className="py-3 text-right text-white/60 font-mono">{parseFloat(p.margin).toFixed(2)} USDT</td>
                          <td className={`py-3 text-right font-mono font-semibold ${pnl >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                            {pnl >= 0 ? "+" : ""}{pnl.toFixed(2)}
                          </td>
                          <td className="py-3 text-right">
                            <button onClick={() => closePosition(p.id)} className="text-white/30 hover:text-red-400 transition-colors">
                              <X className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Info Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "Funding Rate", value: "0.0100%", sub: "Next: 4h 32m", color: "text-blue-400" },
            { label: "Insurance Fund", value: "$12.4M USDT", sub: "Exchange backed", color: "text-emerald-400" },
            { label: "Max Leverage", value: "125x", sub: "USDT Perpetual", color: "text-purple-400" },
            { label: "Position Mode", value: "One-Way", sub: "Hedge mode available", color: "text-orange-400" },
          ].map(c => (
            <div key={c.label} className="glass-card p-4">
              <p className="text-white/40 text-xs">{c.label}</p>
              <p className={`text-lg font-bold mt-1 ${c.color}`}>{c.value}</p>
              <p className="text-white/30 text-xs mt-0.5">{c.sub}</p>
            </div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
