import { z } from "zod";

export const quoteSchema = z.object({
  symbol: z.string(),
  shortName: z.string().optional(),
  longName: z.string().optional(),
  price: z.number(),
  change: z.number(),
  changePercent: z.number(),
  dayHigh: z.number().optional(),
  dayLow: z.number().optional(),
  previousClose: z.number().optional(),
  volume: z.number().optional(),
  avgVolume: z.number().optional(),
  marketCap: z.number().optional(),
  pe: z.number().optional(),
  eps: z.number().optional(),
  fiftyTwoWeekHigh: z.number().optional(),
  fiftyTwoWeekLow: z.number().optional(),
  exchange: z.string().optional(),
});

export type Quote = z.infer<typeof quoteSchema>;

export const chartPointSchema = z.object({
  date: z.string(),
  open: z.number(),
  high: z.number(),
  low: z.number(),
  close: z.number(),
  volume: z.number(),
});

export type ChartPoint = z.infer<typeof chartPointSchema>;

export const financialsSchema = z.object({
  revenue: z.number().optional(),
  netIncome: z.number().optional(),
  freeCashFlow: z.number().optional(),
  operatingMargin: z.number().optional(),
  profitMargin: z.number().optional(),
  returnOnEquity: z.number().optional(),
  debtToEquity: z.number().optional(),
  currentRatio: z.number().optional(),
  revenueGrowth: z.number().optional(),
  earningsGrowth: z.number().optional(),
  targetMeanPrice: z.number().optional(),
  recommendationMean: z.number().optional(),
  numberOfAnalysts: z.number().optional(),
  recommendationKey: z.string().optional(),
});

export type Financials = z.infer<typeof financialsSchema>;

export const indexQuoteSchema = z.object({
  symbol: z.string(),
  shortName: z.string(),
  price: z.number(),
  change: z.number(),
  changePercent: z.number(),
});

export type IndexQuote = z.infer<typeof indexQuoteSchema>;
