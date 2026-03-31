import type { Express } from "express";
import { createServer, type Server } from "http";
import YahooFinanceModule from "yahoo-finance2";

// v3 requires instantiation — handle both ESM and CJS bundled forms
const YFClass = (YahooFinanceModule as any).default || YahooFinanceModule;
const yahooFinance = typeof YFClass === 'function' ? new YFClass() : YFClass;

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // GET /api/quote/:ticker — real-time quote data
  app.get("/api/quote/:ticker", async (req, res) => {
    try {
      const ticker = req.params.ticker.toUpperCase();
      const result = await yahooFinance.quote(ticker);
      if (!result || !result.regularMarketPrice) {
        return res.status(404).json({ error: `Ticker ${ticker} not found` });
      }
      res.json({
        symbol: result.symbol,
        shortName: result.shortName || result.symbol,
        longName: result.longName || result.shortName || result.symbol,
        price: result.regularMarketPrice ?? 0,
        change: result.regularMarketChange ?? 0,
        changePercent: result.regularMarketChangePercent ?? 0,
        dayHigh: result.regularMarketDayHigh ?? null,
        dayLow: result.regularMarketDayLow ?? null,
        previousClose: result.regularMarketPreviousClose ?? null,
        volume: result.regularMarketVolume ?? null,
        avgVolume: result.averageDailyVolume3Month ?? null,
        marketCap: result.marketCap ?? null,
        pe: result.trailingPE ?? null,
        eps: result.epsTrailingTwelveMonths ?? null,
        fiftyTwoWeekHigh: result.fiftyTwoWeekHigh ?? null,
        fiftyTwoWeekLow: result.fiftyTwoWeekLow ?? null,
        exchange: result.fullExchangeName || result.exchange || null,
      });
    } catch (err: any) {
      console.error("Quote error:", err.message);
      res.status(500).json({ error: `Failed to fetch quote: ${err.message}` });
    }
  });

  // GET /api/chart/:ticker?range=1y&interval=1d
  app.get("/api/chart/:ticker", async (req, res) => {
    try {
      const ticker = req.params.ticker.toUpperCase();
      const range = (req.query.range as string) || "1y";
      const interval = (req.query.interval as string) || "1d";

      // Calculate period1 based on range
      const now = new Date();
      let period1 = new Date();
      switch (range) {
        case "1d": period1.setDate(now.getDate() - 2); break;
        case "5d": period1.setDate(now.getDate() - 7); break;
        case "1mo": period1.setMonth(now.getMonth() - 1); break;
        case "3mo": period1.setMonth(now.getMonth() - 3); break;
        case "6mo": period1.setMonth(now.getMonth() - 6); break;
        case "1y": period1.setFullYear(now.getFullYear() - 1); break;
        case "5y": period1.setFullYear(now.getFullYear() - 5); break;
        default: period1.setFullYear(now.getFullYear() - 1);
      }

      const result = await yahooFinance.chart(ticker, {
        period1: period1.toISOString().split("T")[0],
        period2: now.toISOString().split("T")[0],
        interval: interval as any,
      });

      const quotes = result.quotes || [];
      const data = quotes
        .filter((q: any) => q.close !== null && q.close !== undefined)
        .map((q: any) => ({
          date: new Date(q.date).toISOString().split("T")[0],
          open: q.open ?? 0,
          high: q.high ?? 0,
          low: q.low ?? 0,
          close: q.close ?? 0,
          volume: q.volume ?? 0,
        }));

      res.json(data);
    } catch (err: any) {
      console.error("Chart error:", err.message);
      res.status(500).json({ error: `Failed to fetch chart data: ${err.message}` });
    }
  });

  // GET /api/financials/:ticker
  app.get("/api/financials/:ticker", async (req, res) => {
    try {
      const ticker = req.params.ticker.toUpperCase();
      const result = await yahooFinance.quoteSummary(ticker, {
        modules: ["financialData", "defaultKeyStatistics", "incomeStatementHistory"],
      });

      const fd = result.financialData || {} as any;
      const ks = result.defaultKeyStatistics || {} as any;
      const is_hist = result.incomeStatementHistory?.incomeStatementHistory;
      const is_latest = is_hist && is_hist.length > 0 ? is_hist[0] : {} as any;

      res.json({
        revenue: is_latest.totalRevenue ?? fd.totalRevenue ?? null,
        netIncome: is_latest.netIncome ?? null,
        freeCashFlow: fd.freeCashflow ?? null,
        operatingMargin: fd.operatingMargins ?? null,
        profitMargin: fd.profitMargins ?? null,
        returnOnEquity: fd.returnOnEquity ?? null,
        debtToEquity: fd.debtToEquity ?? null,
        currentRatio: fd.currentRatio ?? null,
        revenueGrowth: fd.revenueGrowth ?? null,
        earningsGrowth: fd.earningsGrowth ?? null,
        targetMeanPrice: fd.targetMeanPrice ?? null,
        recommendationMean: fd.recommendationMean ?? null,
        numberOfAnalysts: fd.numberOfAnalystOpinions ?? null,
        recommendationKey: fd.recommendationKey ?? null,
      });
    } catch (err: any) {
      console.error("Financials error:", err.message);
      res.status(500).json({ error: `Failed to fetch financials: ${err.message}` });
    }
  });

  // GET /api/indices — major market indices
  app.get("/api/indices", async (_req, res) => {
    try {
      const symbols = ["^GSPC", "^DJI", "^IXIC", "^VIX"];
      const results = await Promise.allSettled(
        symbols.map((s) => yahooFinance.quote(s))
      );

      const indices = results
        .map((r, i) => {
          if (r.status === "fulfilled" && r.value) {
            const q = r.value;
            return {
              symbol: symbols[i],
              shortName: q.shortName || symbols[i],
              price: q.regularMarketPrice ?? 0,
              change: q.regularMarketChange ?? 0,
              changePercent: q.regularMarketChangePercent ?? 0,
            };
          }
          return {
            symbol: symbols[i],
            shortName: symbols[i],
            price: 0,
            change: 0,
            changePercent: 0,
          };
        });

      res.json(indices);
    } catch (err: any) {
      console.error("Indices error:", err.message);
      res.status(500).json({ error: `Failed to fetch indices: ${err.message}` });
    }
  });

  return httpServer;
}
