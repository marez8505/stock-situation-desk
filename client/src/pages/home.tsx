import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Skeleton } from "@/components/ui/skeleton";
import {
  LineChart, Line, AreaChart, Area, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, ReferenceLine
} from "recharts";
import {
  Search, TrendingUp, TrendingDown, BarChart3, Activity,
  DollarSign, Target, Users, AlertTriangle, ChevronUp, ChevronDown
} from "lucide-react";
import type { Quote, ChartPoint, Financials, IndexQuote } from "@shared/schema";

// ——— Utility Functions ———

function formatNumber(n: number | null | undefined, decimals = 2): string {
  if (n === null || n === undefined || isNaN(n)) return "—";
  return n.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

function formatLargeNumber(n: number | null | undefined): string {
  if (n === null || n === undefined || isNaN(n)) return "—";
  if (Math.abs(n) >= 1e12) return (n / 1e12).toFixed(2) + "T";
  if (Math.abs(n) >= 1e9) return (n / 1e9).toFixed(2) + "B";
  if (Math.abs(n) >= 1e6) return (n / 1e6).toFixed(2) + "M";
  if (Math.abs(n) >= 1e3) return (n / 1e3).toFixed(1) + "K";
  return n.toFixed(2);
}

function formatPercent(n: number | null | undefined): string {
  if (n === null || n === undefined || isNaN(n)) return "—";
  return (n * 100).toFixed(2) + "%";
}

function colorForChange(val: number | null | undefined): string {
  if (val === null || val === undefined) return "text-[hsl(0,0%,55%)]";
  return val >= 0 ? "text-[#00cc66]" : "text-[#e04040]";
}

// ——— TickerBar (scrolling index quotes at top) ———

function TickerBar() {
  const { data: indices } = useQuery<IndexQuote[]>({
    queryKey: ["/api/indices"],
    refetchInterval: 60000,
    staleTime: 30000,
  });

  if (!indices || indices.length === 0) {
    return (
      <div className="fixed top-0 left-0 right-0 z-50 h-7 bg-[#050505] border-b border-[hsl(0,0%,13%)] flex items-center overflow-hidden">
        <div className="flex gap-8 px-4">
          {[1,2,3,4].map(i => <Skeleton key={i} className="h-4 w-32 bg-[hsl(0,0%,10%)]" />)}
        </div>
      </div>
    );
  }

  const items = [...indices, ...indices]; // duplicate for seamless scroll

  return (
    <div data-testid="ticker-bar" className="fixed top-0 left-0 right-0 z-50 h-7 bg-[#050505] border-b border-[hsl(0,0%,13%)] flex items-center overflow-hidden">
      <div className="ticker-scroll flex whitespace-nowrap">
        {items.map((idx, i) => (
          <span key={`${idx.symbol}-${i}`} className="inline-flex items-center gap-2 px-5 text-xs">
            <span className="text-[#ffb700] font-bold">{idx.shortName}</span>
            <span className="text-[hsl(0,0%,75%)]">{formatNumber(idx.price)}</span>
            <span className={colorForChange(idx.change)}>
              {idx.change >= 0 ? "+" : ""}{formatNumber(idx.change)} ({idx.change >= 0 ? "+" : ""}{formatNumber(idx.changePercent)}%)
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}

// ——— SearchBar ———

function SearchBar({ ticker, onSearch }: { ticker: string; onSearch: (t: string) => void }) {
  const [input, setInput] = useState(ticker);

  useEffect(() => { setInput(ticker); }, [ticker]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = input.trim().toUpperCase();
    if (val) onSearch(val);
  };

  return (
    <form onSubmit={handleSubmit} className="flex items-center justify-center gap-3 px-4 pt-10 pb-4">
      <div className="relative w-full max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#ffb700] opacity-60" />
        <input
          data-testid="search-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value.toUpperCase())}
          placeholder="Enter ticker symbol (e.g., DAL, AAPL, NVDA)"
          className="w-full pl-10 pr-4 py-2.5 bg-[#0d0d0d] border border-[#ffb700]/40 rounded text-[#ffb700] text-sm font-mono placeholder:text-[hsl(0,0%,35%)] focus:outline-none focus:border-[#ffb700] focus:ring-1 focus:ring-[#ffb700]/30 transition-colors"
        />
      </div>
      <button
        data-testid="search-button"
        type="submit"
        className="px-5 py-2.5 bg-[#ffb700] text-black font-bold text-sm rounded hover:bg-[#e6a500] transition-colors"
      >
        GO
      </button>
    </form>
  );
}

// ——— Panel Wrapper ———

function Panel({ title, icon, children, className = "" }: { title: string; icon?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-[#0d0d0d] border border-[hsl(0,0%,13%)] rounded overflow-hidden ${className}`}>
      <div className="flex items-center gap-2 px-3 py-1.5 bg-[hsl(0,0%,7%)] border-b border-[hsl(0,0%,13%)]">
        {icon}
        <span className="text-[10px] font-bold uppercase tracking-widest text-[#ffb700]">{title}</span>
      </div>
      <div className="p-3">
        {children}
      </div>
    </div>
  );
}

// ——— Stat Row ———

function StatRow({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="flex justify-between items-center py-0.5">
      <span className="text-[10px] text-[hsl(0,0%,45%)] uppercase tracking-wide">{label}</span>
      <span className={`text-xs font-medium ${color || "text-[hsl(0,0%,85%)]"}`}>{value}</span>
    </div>
  );
}

// ——— Price Action Panel ———

function PriceActionPanel({ quote, chartData, isLoading }: { quote?: Quote; chartData?: ChartPoint[]; isLoading: boolean }) {
  if (isLoading || !quote) {
    return (
      <Panel title="Price Action" icon={<Activity className="w-3 h-3 text-[#ffb700]" />}>
        <div className="space-y-3">
          <Skeleton className="h-12 w-48 bg-[hsl(0,0%,10%)]" />
          <Skeleton className="h-24 w-full bg-[hsl(0,0%,10%)]" />
          <div className="space-y-1.5">
            {[1,2,3,4,5].map(i => <Skeleton key={i} className="h-4 w-full bg-[hsl(0,0%,10%)]" />)}
          </div>
        </div>
      </Panel>
    );
  }

  const isUp = quote.change >= 0;

  // 52-week range bar
  const low52 = quote.fiftyTwoWeekLow ?? 0;
  const high52 = quote.fiftyTwoWeekHigh ?? 100;
  const range = high52 - low52;
  const pricePct = range > 0 ? ((quote.price - low52) / range) * 100 : 50;

  // Last 30 data points for intraday mini chart
  const miniData = chartData?.slice(-30) || [];

  return (
    <Panel title="Price Action" icon={<Activity className="w-3 h-3 text-[#ffb700]" />}>
      {/* Ticker and Price */}
      <div className="mb-3">
        <div className="flex items-baseline gap-2 mb-0.5">
          <span data-testid="text-ticker-symbol" className="text-lg font-bold text-[#ffb700]">{quote.symbol}</span>
          <span className="text-[10px] text-[hsl(0,0%,45%)]">{quote.exchange}</span>
        </div>
        <div className="text-[10px] text-[hsl(0,0%,55%)] mb-1">{quote.longName || quote.shortName}</div>
        <div className="flex items-baseline gap-3">
          <span data-testid="text-price" className="text-3xl font-bold text-[hsl(0,0%,95%)]">{formatNumber(quote.price)}</span>
          <span className={`text-sm font-bold flex items-center gap-0.5 ${isUp ? "text-[#00cc66]" : "text-[#e04040]"}`}>
            {isUp ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            {isUp ? "+" : ""}{formatNumber(quote.change)} ({isUp ? "+" : ""}{formatNumber(quote.changePercent)}%)
          </span>
        </div>
      </div>

      {/* Mini line chart */}
      {miniData.length > 0 && (
        <div className="h-20 mb-3 -mx-1">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={miniData}>
              <Line
                type="monotone"
                dataKey="close"
                stroke={isUp ? "#00cc66" : "#e04040"}
                strokeWidth={1.5}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Key stats */}
      <div className="space-y-0.5">
        <StatRow label="Prev Close" value={formatNumber(quote.previousClose)} />
        <StatRow label="Day Range" value={`${formatNumber(quote.dayLow)} — ${formatNumber(quote.dayHigh)}`} />
        <StatRow label="Volume" value={formatLargeNumber(quote.volume)} />
        <StatRow label="Avg Volume" value={formatLargeNumber(quote.avgVolume)} />
      </div>

      {/* 52-week range bar */}
      <div className="mt-3">
        <div className="text-[10px] text-[hsl(0,0%,45%)] uppercase tracking-wide mb-1">52-Week Range</div>
        <div className="flex items-center gap-2 text-[10px]">
          <span className="text-[hsl(0,0%,60%)]">{formatNumber(low52)}</span>
          <div className="flex-1 h-1.5 bg-[hsl(0,0%,12%)] rounded-full relative">
            <div
              className="absolute top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-[#ffb700]"
              style={{ left: `${Math.max(0, Math.min(100, pricePct))}%` }}
            />
          </div>
          <span className="text-[hsl(0,0%,60%)]">{formatNumber(high52)}</span>
        </div>
      </div>
    </Panel>
  );
}

// ——— Key Financials Panel ———

function FinancialsPanel({ quote, financials, isLoading }: { quote?: Quote; financials?: Financials; isLoading: boolean }) {
  if (isLoading || !financials) {
    return (
      <Panel title="Key Financials" icon={<DollarSign className="w-3 h-3 text-[#ffb700]" />}>
        <div className="space-y-1.5">
          {[1,2,3,4,5,6,7,8].map(i => <Skeleton key={i} className="h-4 w-full bg-[hsl(0,0%,10%)]" />)}
        </div>
      </Panel>
    );
  }

  return (
    <Panel title="Key Financials" icon={<DollarSign className="w-3 h-3 text-[#ffb700]" />}>
      <div className="space-y-0.5">
        <StatRow label="Market Cap" value={formatLargeNumber(quote?.marketCap)} />
        <StatRow label="P/E Ratio" value={formatNumber(quote?.pe)} />
        <StatRow label="EPS" value={formatNumber(quote?.eps)} />
        <div className="border-t border-[hsl(0,0%,10%)] my-1.5" />
        <StatRow label="Revenue" value={formatLargeNumber(financials.revenue)} />
        <StatRow label="Net Income" value={formatLargeNumber(financials.netIncome)} />
        <StatRow label="Free Cash Flow" value={formatLargeNumber(financials.freeCashFlow)} />
        <div className="border-t border-[hsl(0,0%,10%)] my-1.5" />
        <StatRow label="Operating Margin" value={formatPercent(financials.operatingMargin)} />
        <StatRow label="Profit Margin" value={formatPercent(financials.profitMargin)} />
        <StatRow label="ROE" value={formatPercent(financials.returnOnEquity)} />
        <div className="border-t border-[hsl(0,0%,10%)] my-1.5" />
        <StatRow label="Debt/Equity" value={formatNumber(financials.debtToEquity)} />
        <StatRow label="Current Ratio" value={formatNumber(financials.currentRatio)} />
        <StatRow label="Revenue Growth" value={formatPercent(financials.revenueGrowth)} />
        <StatRow label="Earnings Growth" value={formatPercent(financials.earningsGrowth)} />
      </div>
    </Panel>
  );
}

// ——— Trading Signals Panel ———

function getSignal(label: string, condition: boolean | null, bullText: string, bearText: string): { label: string; signal: string; isBull: boolean | null } {
  if (condition === null) return { label, signal: "N/A", isBull: null };
  return { label, signal: condition ? bullText : bearText, isBull: condition };
}

function TradingSignalsPanel({ quote, financials, isLoading }: { quote?: Quote; financials?: Financials; isLoading: boolean }) {
  if (isLoading || !quote || !financials) {
    return (
      <Panel title="Trading Signals" icon={<Target className="w-3 h-3 text-[#ffb700]" />}>
        <div className="space-y-1.5">
          {[1,2,3,4,5].map(i => <Skeleton key={i} className="h-5 w-full bg-[hsl(0,0%,10%)]" />)}
        </div>
      </Panel>
    );
  }

  const signals = [
    getSignal(
      "Valuation",
      quote.pe != null ? quote.pe < 25 : null,
      "UNDERVALUED",
      "PREMIUM"
    ),
    getSignal(
      "Margins",
      financials.profitMargin != null ? financials.profitMargin > 0.1 : null,
      "HEALTHY",
      "WATCH"
    ),
    getSignal(
      "Growth",
      financials.revenueGrowth != null ? financials.revenueGrowth > 0 : null,
      "GROWING",
      "DECLINING"
    ),
    getSignal(
      "Debt Health",
      financials.debtToEquity != null ? financials.debtToEquity < 100 : null,
      "LOW RISK",
      "HIGH DEBT"
    ),
    getSignal(
      "Analyst View",
      financials.recommendationMean != null ? financials.recommendationMean <= 2.5 : null,
      "BUY",
      financials.recommendationMean != null && financials.recommendationMean <= 3.5 ? "HOLD" : "SELL"
    ),
  ];

  // Overall score
  const bullCount = signals.filter(s => s.isBull === true).length;
  const totalValid = signals.filter(s => s.isBull !== null).length;
  const overallBull = totalValid > 0 ? bullCount / totalValid > 0.5 : null;

  return (
    <Panel title="Trading Signals" icon={<Target className="w-3 h-3 text-[#ffb700]" />}>
      <div className="space-y-1.5">
        {signals.map((s) => (
          <div key={s.label} className="flex justify-between items-center">
            <span className="text-[10px] text-[hsl(0,0%,45%)] uppercase tracking-wide">{s.label}</span>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
              s.isBull === null ? "bg-[hsl(0,0%,15%)] text-[hsl(0,0%,45%)]" :
              s.isBull ? "bg-[#00cc66]/15 text-[#00cc66]" : "bg-[#e04040]/15 text-[#e04040]"
            }`}>
              {s.signal}
            </span>
          </div>
        ))}
      </div>

      {/* Overall rating */}
      <div className="mt-3 pt-2 border-t border-[hsl(0,0%,10%)]">
        <div className="flex justify-between items-center">
          <span className="text-[10px] text-[hsl(0,0%,45%)] uppercase tracking-wide font-bold">Overall</span>
          <span className={`text-xs font-bold px-3 py-1 rounded ${
            overallBull === null ? "bg-[hsl(0,0%,15%)] text-[hsl(0,0%,45%)]" :
            overallBull ? "bg-[#00cc66]/20 text-[#00cc66]" : "bg-[#e04040]/20 text-[#e04040]"
          }`}>
            {overallBull === null ? "N/A" : overallBull ? `BULLISH (${bullCount}/${totalValid})` : `BEARISH (${bullCount}/${totalValid})`}
          </span>
        </div>
      </div>
    </Panel>
  );
}

// ——— Price Chart Panel (1Y area chart) ———

function PriceChartPanel({ chartData, isLoading, ticker }: { chartData?: ChartPoint[]; isLoading: boolean; ticker: string }) {
  if (isLoading || !chartData) {
    return (
      <Panel title={`${ticker} — 1 Year`} icon={<BarChart3 className="w-3 h-3 text-[#ffb700]" />} className="col-span-2">
        <Skeleton className="h-48 w-full bg-[hsl(0,0%,10%)]" />
      </Panel>
    );
  }

  const isUp = chartData.length > 1 ? chartData[chartData.length - 1].close >= chartData[0].close : true;
  const strokeColor = isUp ? "#00cc66" : "#e04040";
  const fillColor = isUp ? "rgba(0,204,102,0.08)" : "rgba(224,64,64,0.08)";

  // Show every ~60th label so X axis is not too dense
  const step = Math.max(1, Math.floor(chartData.length / 6));

  return (
    <Panel title={`${ticker} — 1 Year`} icon={<BarChart3 className="w-3 h-3 text-[#ffb700]" />} className="col-span-2">
      <div className="h-52">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={strokeColor} stopOpacity={0.15} />
                <stop offset="100%" stopColor={strokeColor} stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="rgba(255,255,255,0.04)" strokeDasharray="3 3" />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 9, fill: "hsl(0,0%,40%)" }}
              tickLine={false}
              axisLine={false}
              interval={step}
              tickFormatter={(v: string) => {
                const d = new Date(v);
                return d.toLocaleDateString("en-US", { month: "short" });
              }}
            />
            <YAxis
              tick={{ fontSize: 9, fill: "hsl(0,0%,40%)" }}
              tickLine={false}
              axisLine={false}
              domain={["auto", "auto"]}
              tickFormatter={(v: number) => v.toFixed(0)}
              width={45}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#0d0d0d",
                border: "1px solid rgba(255,183,0,0.3)",
                borderRadius: 4,
                fontSize: 11,
                fontFamily: "'JetBrains Mono', monospace",
                color: "#e5e5e5",
              }}
              labelStyle={{ color: "#ffb700", fontWeight: "bold" }}
              formatter={(value: number) => [formatNumber(value), "Close"]}
            />
            <Area
              type="monotone"
              dataKey="close"
              stroke={strokeColor}
              strokeWidth={1.5}
              fill="url(#chartGrad)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  );
}

// ——— Analyst Consensus Panel ———

function AnalystPanel({ financials, quote, isLoading }: { financials?: Financials; quote?: Quote; isLoading: boolean }) {
  if (isLoading || !financials) {
    return (
      <Panel title="Analyst Consensus" icon={<Users className="w-3 h-3 text-[#ffb700]" />}>
        <div className="space-y-1.5">
          {[1,2,3,4].map(i => <Skeleton key={i} className="h-5 w-full bg-[hsl(0,0%,10%)]" />)}
        </div>
      </Panel>
    );
  }

  const recKey = financials.recommendationKey?.toUpperCase() || "N/A";
  const recColor = recKey === "BUY" || recKey === "STRONG_BUY" ? "text-[#00cc66]" :
    recKey === "HOLD" ? "text-[#ffb700]" : recKey.includes("SELL") ? "text-[#e04040]" : "text-[hsl(0,0%,55%)]";

  // Upside/downside from target
  const target = financials.targetMeanPrice;
  const price = quote?.price;
  let upside: number | null = null;
  if (target && price && price > 0) {
    upside = ((target - price) / price) * 100;
  }

  // Recommendation bar (1=strong buy, 5=strong sell)
  const recMean = financials.recommendationMean;
  const recPct = recMean ? ((5 - recMean) / 4) * 100 : 50;

  return (
    <Panel title="Analyst Consensus" icon={<Users className="w-3 h-3 text-[#ffb700]" />}>
      {/* Big recommendation */}
      <div className="text-center mb-3">
        <div data-testid="text-recommendation" className={`text-xl font-bold ${recColor}`}>{recKey.replace("_", " ")}</div>
        <div className="text-[10px] text-[hsl(0,0%,45%)]">{financials.numberOfAnalysts ?? "?"} analysts</div>
      </div>

      {/* Consensus scale bar */}
      {recMean && (
        <div className="mb-3">
          <div className="flex justify-between text-[9px] text-[hsl(0,0%,40%)] mb-1">
            <span>Strong Buy</span>
            <span>Hold</span>
            <span>Strong Sell</span>
          </div>
          <div className="h-2 bg-gradient-to-r from-[#00cc66] via-[#ffb700] to-[#e04040] rounded-full relative">
            <div
              className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-white rounded-full border-2 border-[#0d0d0d]"
              style={{ left: `${Math.max(4, Math.min(96, recPct))}%`, transform: "translate(-50%, -50%)" }}
            />
          </div>
          <div className="text-center text-[10px] text-[hsl(0,0%,50%)] mt-1">Score: {formatNumber(recMean, 1)} / 5.0</div>
        </div>
      )}

      {/* Target price */}
      <div className="space-y-0.5">
        <StatRow label="Price Target" value={target ? `$${formatNumber(target)}` : "—"} />
        {upside !== null && (
          <StatRow
            label="Upside/Downside"
            value={`${upside >= 0 ? "+" : ""}${formatNumber(upside)}%`}
            color={upside >= 0 ? "text-[#00cc66]" : "text-[#e04040]"}
          />
        )}
      </div>
    </Panel>
  );
}

// ——— Volume Panel ———

function VolumePanel({ chartData, isLoading }: { chartData?: ChartPoint[]; isLoading: boolean }) {
  if (isLoading || !chartData) {
    return (
      <Panel title="Volume (30d)" icon={<BarChart3 className="w-3 h-3 text-[#ffb700]" />}>
        <Skeleton className="h-24 w-full bg-[hsl(0,0%,10%)]" />
      </Panel>
    );
  }

  const volData = chartData.slice(-30).map((d, i, arr) => ({
    date: d.date,
    volume: d.volume,
    isUp: i > 0 ? d.close >= arr[i - 1].close : true,
  }));

  return (
    <Panel title="Volume (30d)" icon={<BarChart3 className="w-3 h-3 text-[#ffb700]" />}>
      <div className="h-24">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={volData}>
            <Area
              type="stepAfter"
              dataKey="volume"
              stroke="#ffb700"
              strokeWidth={1}
              fill="rgba(255,183,0,0.1)"
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#0d0d0d",
                border: "1px solid rgba(255,183,0,0.3)",
                borderRadius: 4,
                fontSize: 10,
                fontFamily: "'JetBrains Mono', monospace",
                color: "#e5e5e5",
              }}
              formatter={(value: number) => [formatLargeNumber(value), "Volume"]}
              labelFormatter={(v: string) => v}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  );
}

// ——— Footer Bar ———

function FooterBar({ ticker }: { ticker: string }) {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const interval = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const marketOpen = time.getUTCHours() >= 13.5 && time.getUTCHours() < 20; // rough EST market hours in UTC

  return (
    <div data-testid="footer-bar" className="fixed bottom-0 left-0 right-0 z-50 h-6 bg-[#050505] border-t border-[hsl(0,0%,13%)] flex items-center justify-between px-4 text-[10px]">
      <div className="flex items-center gap-4">
        <span className="text-[#ffb700] font-bold">STOCK DESK</span>
        <span className="text-[hsl(0,0%,45%)]">|</span>
        <span className="text-[hsl(0,0%,55%)]">Active: <span className="text-[hsl(0,0%,80%)]">{ticker}</span></span>
      </div>
      <div className="flex items-center gap-4">
        <span className="flex items-center gap-1">
          <span className={`w-1.5 h-1.5 rounded-full ${marketOpen ? "bg-[#00cc66]" : "bg-[#e04040]"}`} />
          <span className="text-[hsl(0,0%,55%)]">{marketOpen ? "MARKET OPEN" : "MARKET CLOSED"}</span>
        </span>
        <span className="text-[hsl(0,0%,45%)]">|</span>
        <span className="text-[hsl(0,0%,55%)]">{time.toLocaleTimeString("en-US", { hour12: false })}</span>
      </div>
    </div>
  );
}

// ——— Error Display ———

function ErrorDisplay({ message }: { message: string }) {
  return (
    <div data-testid="error-display" className="flex items-center gap-2 justify-center p-4 my-4 mx-auto max-w-md bg-[#e04040]/10 border border-[#e04040]/30 rounded">
      <AlertTriangle className="w-4 h-4 text-[#e04040]" />
      <span className="text-sm text-[#e04040]">{message}</span>
    </div>
  );
}

// ——— Main Home Page ———

export default function Home() {
  const [ticker, setTicker] = useState("DAL");

  const quoteQuery = useQuery<Quote>({
    queryKey: ["/api/quote", ticker],
    staleTime: 30000,
    retry: 1,
  });

  const chartQuery = useQuery<ChartPoint[]>({
    queryKey: ["/api/chart", ticker],
    staleTime: 60000,
    retry: 1,
  });

  const financialsQuery = useQuery<Financials>({
    queryKey: ["/api/financials", ticker],
    staleTime: 60000,
    retry: 1,
  });

  const hasError = quoteQuery.isError;
  const isLoading = quoteQuery.isLoading || chartQuery.isLoading || financialsQuery.isLoading;

  return (
    <div className="min-h-screen bg-[#050505] text-[hsl(0,0%,85%)] font-mono pb-8 pt-7">
      <TickerBar />

      <SearchBar ticker={ticker} onSearch={setTicker} />

      {hasError ? (
        <ErrorDisplay message="Ticker not found. Try a valid NYSE or NASDAQ symbol." />
      ) : (
        <div className="px-3 pb-10 max-w-[1400px] mx-auto">
          {/* Desktop grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2">
            {/* Row 1 */}
            <PriceActionPanel quote={quoteQuery.data} chartData={chartQuery.data} isLoading={quoteQuery.isLoading} />
            <FinancialsPanel quote={quoteQuery.data} financials={financialsQuery.data} isLoading={financialsQuery.isLoading} />
            <TradingSignalsPanel quote={quoteQuery.data} financials={financialsQuery.data} isLoading={quoteQuery.isLoading || financialsQuery.isLoading} />
            <AnalystPanel financials={financialsQuery.data} quote={quoteQuery.data} isLoading={financialsQuery.isLoading} />

            {/* Row 2: Price Chart (2 cols) + Volume (2 cols) */}
            <PriceChartPanel chartData={chartQuery.data} isLoading={chartQuery.isLoading} ticker={ticker} />
            <VolumePanel chartData={chartQuery.data} isLoading={chartQuery.isLoading} />
            {/* Performance summary panel */}
            <PerformancePanel chartData={chartQuery.data} quote={quoteQuery.data} isLoading={chartQuery.isLoading} />
          </div>
        </div>
      )}

      <FooterBar ticker={ticker} />
    </div>
  );
}

// ——— Performance Panel ———

function PerformancePanel({ chartData, quote, isLoading }: { chartData?: ChartPoint[]; quote?: Quote; isLoading: boolean }) {
  if (isLoading || !chartData || chartData.length < 2 || !quote) {
    return (
      <Panel title="Performance" icon={<TrendingUp className="w-3 h-3 text-[#ffb700]" />}>
        <div className="space-y-1.5">
          {[1,2,3,4].map(i => <Skeleton key={i} className="h-4 w-full bg-[hsl(0,0%,10%)]" />)}
        </div>
      </Panel>
    );
  }

  const currentPrice = quote.price;
  const getReturn = (daysBack: number) => {
    const idx = Math.max(0, chartData.length - daysBack);
    const pastPrice = chartData[idx]?.close;
    if (!pastPrice) return null;
    return ((currentPrice - pastPrice) / pastPrice) * 100;
  };

  const periods = [
    { label: "1 Week", val: getReturn(5) },
    { label: "1 Month", val: getReturn(21) },
    { label: "3 Months", val: getReturn(63) },
    { label: "6 Months", val: getReturn(126) },
    { label: "1 Year", val: getReturn(252) },
  ];

  return (
    <Panel title="Performance" icon={<TrendingUp className="w-3 h-3 text-[#ffb700]" />}>
      <div className="space-y-1">
        {periods.map((p) => (
          <div key={p.label} className="flex justify-between items-center py-0.5">
            <span className="text-[10px] text-[hsl(0,0%,45%)] uppercase tracking-wide">{p.label}</span>
            <div className="flex items-center gap-1">
              {p.val !== null && (
                p.val >= 0 ?
                  <TrendingUp className="w-3 h-3 text-[#00cc66]" /> :
                  <TrendingDown className="w-3 h-3 text-[#e04040]" />
              )}
              <span className={`text-xs font-medium ${p.val === null ? "text-[hsl(0,0%,45%)]" : p.val >= 0 ? "text-[#00cc66]" : "text-[#e04040]"}`}>
                {p.val !== null ? `${p.val >= 0 ? "+" : ""}${formatNumber(p.val)}%` : "—"}
              </span>
            </div>
          </div>
        ))}
      </div>
    </Panel>
  );
}
