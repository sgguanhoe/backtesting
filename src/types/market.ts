export type MarketCategory = 'all' | 'mag7' | 'semi' | 'korea' | 'watchlist';

export interface PricePoint {
  time: string;
  price: number;
  volume?: number;
}

export interface StockQuote {
  symbol: string;
  name: string;
  exchange: string;
  country: 'US' | 'KR' | 'TW' | 'NL';
  price: number;
  change: number;
  changePercent: number;
  change1WPercent: number; // 1-week cumulative change
  change1MPercent: number; // 1-month cumulative change
  currency: 'USD' | 'KRW';
  previousClose: number;
  open: number;
  high: number;
  low: number;
  high52: number;
  low52: number;
  marketCap: number; // in USD billions
  peRatio: number;
  forwardPe: number;
  volume: number;
  avgVolume: number;
  category: 'mag7' | 'semi_us' | 'semi_korea';
  subSpace: 'Memory & HBM' | 'AI Accelerators' | 'Foundry & Tools' | 'Cloud Hyperscalers';
  isKoreaKospi?: boolean;
  history: {
    '1D': PricePoint[];
    '5D': PricePoint[];
    '1M': PricePoint[];
    '6M': PricePoint[];
    '1Y': PricePoint[];
    'YTD': PricePoint[];
  };
  catalysts: string[];
  hbmTier?: string; // For SK Hynix, Samsung, Micron
  aiRelevance: string;
  optionsSentiment: 'Bullish' | 'Neutral' | 'Bearish';
  institutionalNetFlow: string; // e.g. "+$380M (Net Buy)"
  alphaScore: number; // 0 - 100 Smart Money Conviction Score
  directionalScore?: number; // -5 (Extreme Bearish) to +5 (Extreme Bullish)
  directionalVerdict?: string; // e.g. "+2 Mild Bullish (Oversold Bounce)"
  directionalRationale?: string;
  sentimentBreakdown?: {
    institutional: number; // -5 to +5
    optionsFlow: number;   // -5 to +5
    retailSocial: number;  // -5 to +5
    newsCatalyst: number;  // -5 to +5
  };
  dataSource?: string; // 'Yahoo Finance Live'
}

export interface CongressTrade {
  id: string;
  politician: string;
  party: 'Democrat' | 'Republican' | 'Independent';
  chamber: 'House' | 'Senate';
  state: string;
  district?: string;
  committee?: string;
  ticker: string;
  companyName: string;
  type: 'Purchase' | 'Sale' | 'Call Option' | 'Put Option';
  amountRange: string;
  minAmount: number;
  maxAmount: number;
  transactionDate: string; // YYYY-MM-DD
  filingDate: string;      // YYYY-MM-DD
  daysLag: number;
  priceAtTrade: number;
  currentPrice: number;
  estimatedReturn: number; // percent
  notes: string;
  isPelosi: boolean;
}

export interface HedgeFundHolding {
  ticker: string;
  companyName: string;
  shares: string;
  valueUsdMillions: number;
  portfolioWeight: number; // percentage
  quarterChangePercent: number;
  action: 'NEW' | 'ADD' | 'TRIM' | 'HOLD';
  optionsExposure?: string;
}

export interface HedgeFund {
  id: string;
  fundName: string;
  manager: string;
  aumBillions: number;
  filingQuarter: string;
  filingDate: string;
  strategyBadge: string;
  topTechPicks: HedgeFundHolding[];
  keyMovesSummary: string[];
  netTechChange: string;
}

export interface OptionFlowItem {
  id: string;
  ticker: string;
  type: 'CALL' | 'PUT';
  strike: number;
  expiration: string;
  dte: number;
  sentiment: 'BULLISH' | 'BEARISH';
  orderType: 'SWEEP' | 'BLOCK' | 'SPLIT';
  premiumUsd: number;
  volume: number;
  openInterest: number;
  volOiRatio: number;
  spotPrice: number;
  impliedVol: number;
  timestamp: string;
  headline: string;
}

export interface StockOptionsSummary {
  ticker: string;
  name: string;
  country: 'US' | 'KR' | 'TW' | 'NL';
  price: number;
  change1D: number;
  change1W: number;
  callVolume1D: number;
  putVolume1D: number;
  netPremiumFlow1D: number; // in USD (positive = net bullish call money)
  cumulativeFlow1W: number; // in USD (positive = net 1-week accumulation)
  pcr: number; // Put/Call ratio
  whaleCount: number; // Sweeps > $1M
  alphaScore: number; // 0 - 100
  directionalScore?: number; // -5 to +5
  directionalVerdict?: string;
  directionalRationale?: string;
  verdict: 'STRONG CONVICTION BUY' | 'BULLISH ACCUMULATION' | 'NEUTRAL / HEDGED' | 'DISTRIBUTION / BEARISH';
  flowTrend: 'ACCELERATING' | 'STEADY' | 'DECLINING';
  recentPrints: OptionFlowItem[];
}

export interface TradeSignal {
  id: string;
  title: string;
  ticker: string;
  bias: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
  score: number; // 0-100
  timeHorizon: '1-3 Days (Intraday)' | '1-2 Weeks (Swing)' | '1-3 Months (Position)';
  setupType: 'Whale Convergence' | 'Pelosi Roll Follow-Through' | 'HBM Memory Squeeze' | 'Gamma Squeeze Breakout' | 'Put Squeeze Hedge';
  catalyst: string;
  pillarsAligned: string[]; // e.g. ['Whale Options Sweeps', 'Pelosi Disclosed Call', '13F Coatue Overweight', 'HBM3E Sold Out']
  keyTriggerLevel: string;
  targetLevel: string;
  riskInvalidation: string;
}

export interface MarketSentiment {
  fearGreedScore: number;
  fearGreedLabel: 'Extreme Fear' | 'Fear' | 'Neutral' | 'Greed' | 'Extreme Greed';
  bullishPercentage: number;
  bearishPercentage: number;
  putCallRatio: number;
  totalPcr: number; // Total Market CBOE Put/Call (e.g. 1.38)
  equityPcr: number; // Equity Only Put/Call (e.g. 1.14)
  indexPcr: number; // Index Put/Call (e.g. 1.62)
  sentimentBreakdown: {
    institutionalScore: number; // -5 to +5
    optionsFlowScore: number;   // -5 to +5
    retailSocialScore: number;  // -5 to +5
    newsCatalystScore: number;  // -5 to +5
  };
  topTrendingTags: string[];
  aiMarketTake: string;
  hbmSupplyDemandIndex: number;
  krwUsdRate: number;
  koreaSemiExportMomentum: string;
  newsHeadlines: {
    id: string;
    headline: string;
    source: string;
    timeAgo: string;
    sentiment: 'positive' | 'neutral' | 'negative';
    impact: 'High' | 'Medium' | 'Low';
    tickers: string[];
  }[];
}

export interface SupplyChainNode {
  id: string;
  category: 'Lithography & Tools' | 'Foundry' | 'Memory & HBM' | 'AI Accelerators' | 'Cloud Hyperscalers';
  tickers: { symbol: string; name: string; role: string; country: string }[];
  description: string;
  chokepointRisk: 'Low' | 'Medium' | 'High' | 'Critical';
}

export interface PriceAlert {
  id: string;
  symbol: string;
  stockName: string;
  targetPrice: number;
  condition: 'ABOVE' | 'BELOW';
  createdAt: string;
  currency: 'USD' | 'KRW';
  initialPrice: number;
  triggered: boolean;
  triggeredAt?: string;
  note?: string;
  active: boolean;
}

export interface SmartMoneyAlert {
  id: string;
  sourceType: 'CONGRESS' | 'HEDGE_FUND';
  sourceName: string;
  symbol: string;
  stockName: string;
  action: 'BUY' | 'SELL' | 'CALL_PURCHASE' | 'PUT_PURCHASE' | 'STAKE_INCREASE' | 'NEW_POSITION';
  tradeAmount: string;
  priceAtTrade?: number;
  currentPrice: number;
  significance: 'CRITICAL' | 'HIGH' | 'MEDIUM';
  rationale: string;
  reportedDate: string;
  triggeredAt: string;
  active: boolean;
}

export type RefreshInterval = '30s' | '1m' | '5m' | '15m' | 'off';

export const REFRESH_INTERVAL_SECONDS: Record<RefreshInterval, number> = {
  '30s': 30,
  '1m': 60,
  '5m': 300,
  '15m': 900,
  'off': 0,
};

// --- QUANTITATIVE BACKTESTING & STRATEGIES ---
export type StrategyType = 'momentum' | 'mean_reversion' | 'target_vol' | 'put_selling';

export interface BacktestConfig {
  strategy: StrategyType;
  initialCapital: number;
  maxPositions: number; // Max 10 tickers (Strict rule: No leverage)
  timeframe: '6M' | '1Y' | '3Y';
  rebalanceFrequency: 'Weekly' | 'Monthly';
  targetVolatility?: number; // Annualized target volatility % (e.g. 10 to 25)
  optionsDelta?: number; // 0.20, 0.25, 0.30
  optionsProfitTarget?: number; // 50%, 75%
  optionsExitPlan?: 'wheel_collar' | 'covered_call' | 'hard_stop';
}

export interface EquityCurvePoint {
  date: string;
  strategy: number;
  benchmark: number;
  cashWeight: number; // percentage in cash
}

export interface MonthlyReturn {
  month: string;
  year: number;
  returnPct: number;
}

export interface BacktestHolding {
  symbol: string;
  name: string;
  currency?: 'USD' | 'KRW';
  weight: number; // percentage
  shares: number;
  value: number;
  entryPrice: number;
  currentPrice: number;
  returnPct: number;
  rationale: string;
}

export interface BacktestTradeLog {
  id: string;
  date: string;
  timestamp?: string; // Market execution timestamp e.g. '2026-09-18 16:00:00 ET'
  symbol: string;
  currency?: 'USD' | 'KRW';
  action: 'BUY' | 'SELL' | 'SELL_PUT' | 'PUT_HARVEST' | 'ASSIGNED' | 'SELL_CALL_WHEEL' | 'CALLED_AWAY' | 'COLLAR_EXIT';
  optionType?: 'PUT' | 'CALL' | 'STOCK';
  strike?: number;
  expirationDate?: string;
  contracts?: number;
  spotPrice?: number;
  premiumPerShare?: number;
  netBasis?: number;
  price: number;
  returnPct?: number;
  pnlUsd?: number;
  reason: string;
}

export interface BacktestResult {
  strategy: StrategyType;
  strategyName: string;
  strategyBadge: string;
  strategyDescription: string;
  executionRules: string[];
  totalReturn: number; // percentage
  benchmarkReturn: number;
  alpha: number;
  cagr: number;
  sharpeRatio: number;
  sortinoRatio: number;
  maxDrawdown: number;
  benchmarkDrawdown: number;
  winRate: number;
  profitFactor: number;
  totalTrades: number;
  avgCashWeight: number; // percentage
  equityCurve: EquityCurvePoint[];
  monthlyReturns: MonthlyReturn[];
  currentHoldings: BacktestHolding[];
  cashBalance: number;
  portfolioValue: number;
  tradeLog: BacktestTradeLog[];
  fullTradeLog?: BacktestTradeLog[];
  optionsStats?: {
    annualizedYield: number;
    winRate: number;
    assignmentRate: number;
    wheelRecoveryRate: number;
    avgDaysInTrade: number;
    totalContractsTraded: number;
    rescueCollarTriggered: number;
    exitProtocolSteps: {
      step: number;
      name: string;
      trigger: string;
      action: string;
      outcome: string;
    }[];
  };
}

export interface PortfolioTradeItem {
  symbol: string;
  name: string;
  currency?: 'USD' | 'KRW';
  action: string;
  price: number;
  weight: number;
  shares?: number;
  realizedPnlPct?: number;
  reason: string;
  timestamp: string;
}

export interface DailyPortfolioAction {
  strategy: StrategyType;
  strategyName: string;
  strategyBadge: string;
  status: 'REBALANCED' | 'DIP_TRIGGERED' | 'VOL_DEFENSE' | 'WHEEL_ROLLED' | 'HOLDING_STEADY';
  statusLabel: string;
  statusTone: 'emerald' | 'amber' | 'blue' | 'purple';
  dailyChangePct: number;
  portfolioValue: number;
  totalReturnPct: number;
  holdingsCount: number;
  equityWeight: number; // percentage (e.g. 88.5%)
  cashWeight: number;   // percentage (e.g. 11.5%)
  cashBalance: number;
  added: PortfolioTradeItem[];
  removed: PortfolioTradeItem[];
  keyFocusNote: string;
}

export interface RebalanceDateOption {
  date: string;
  label: string;
  shortLabel: string;
  isLatest: boolean;
  regime: string;
  marketEvent: string;
}

export interface ExecutiveSummaryConfig {
  selectedDate?: string;
  maxPositions?: number;
  timeframe?: '6M' | '1Y' | '3Y';
  targetVolatility?: number;
  optionsDelta?: number;
  optionsProfitTarget?: number;
}

export interface ExecutiveDailySummary {
  asOfDate: string;
  formattedDate: string;
  marketRegime: string;
  headlineAction: string;
  totalAum: number;
  netDailyPnl: number;
  totalAddedCount: number;
  totalRemovedCount: number;
  aggregateCashPct: number;
  portfolios: DailyPortfolioAction[];
  isLatest: boolean;
}

// --- MONEYVEST MARKET BREADTH & FEAR/GREED INDEX ---
export interface BreadthIndicator {
  id: string;
  name: string;
  currentValue: number;
  unit: '%' | 'pts' | 'ratio' | 'bps';
  thresholdNormal: string;
  status: 'EXTREME_FEAR' | 'FEAR' | 'NEUTRAL' | 'GREED' | 'EXTREME_GREED';
  statusLabel: string;
  score: number; // 0 to 100
  weight: number; // percentage in composite index
  interpretation: string;
}

export interface MoneyvestIndexData {
  compositeScore: number; // 0-100
  compositeLabel: 'Extreme Fear' | 'Fear' | 'Neutral' | 'Greed' | 'Extreme Greed';
  historicalChange: {
    previousClose: number;
    oneWeekAgo: number;
    oneMonthAgo: number;
    oneYearAgo: number;
  };
  marketRegimeVerdict: string;
  contrarianSignal: 'STRONG_ACCUMULATE' | 'CAUTIOUS_DIP_BUY' | 'NEUTRAL_HOLD' | 'PROFIT_HARVEST' | 'EXTREME_OVERBOUGHT';
  vixComponent: {
    spotVix: number;
    vix50dSma: number;
    vixRatio: number;
    score: number;
    regime: string;
  };
  marketBreadth: {
    sp500Above20dSma: number; // percentage
    sp500Above50dSma: number; // percentage
    sp500Above200dSma: number; // percentage
    nasdaqAbove50dSma: number; // percentage
    nyseNetNewHighsLows: number;
    score: number;
    divergenceAlert: boolean;
    divergenceNote: string;
  };
  putCallComponent: {
    totalPcr: number;
    equityPcr: number;
    indexPcr: number;
    score: number;
    regime: string;
  };
  momentumComponent: {
    sp500Vs125SmaPct: number;
    qqqVs200SmaPct: number;
    score: number;
  };
  creditSpreadComponent: {
    hygSpreadBps: number;
    spreadTrend: string;
    score: number;
  };
  safeHavenDemandComponent: {
    stockVsBondSpread20D: number;
    regime: string;
    score: number;
  };
  indicators: BreadthIndicator[];
  historicalPrecedents: {
    date: string;
    event: string;
    indexLevel: number;
    vix: number;
    stocksAbove50Sma: number;
    subsequent1MFwdReturn: number;
    subsequent3MFwdReturn: number;
    outcome: string;
  }[];
}

export interface HistoricalClosePoint {
  date: string; // YYYY-MM-DD
  close: number;
  volume?: number;
}

export interface HistoricalPriceDataset {
  daily: Record<string, HistoricalClosePoint[]>;
  weekly: Record<string, HistoricalClosePoint[]>;
  source: 'Yahoo Finance Live' | 'Google Sheets Synced';
  updatedAt: string;
  spreadsheetId?: string;
  spreadsheetUrl?: string;
}

export interface GoogleSheetMeta {
  spreadsheetId: string;
  spreadsheetUrl: string;
  title: string;
  lastSyncedAt: string;
}

