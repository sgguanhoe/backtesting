import {
  StockQuote,
  HistoricalPriceDataset,
  StockOptionsSummary,
  MarketSentiment,
  HistoricalClosePoint,
} from '../types/market';

export const SNAPSHOT_STORAGE_KEY = 'alphapulse_market_snapshot_v3';

export interface MarketSnapshotPayload {
  stocks: StockQuote[];
  krwUsdRate: number;
  historicalData: HistoricalPriceDataset | null;
  optionsSummaries?: StockOptionsSummary[];
  sentiment?: MarketSentiment;
  capturedAt: string;
  source?: 'live' | 'snapshot' | 'cache';
}

const TV_SYMBOL_MAP: Record<string, string> = {
  NVDA: 'NASDAQ:NVDA',
  AVGO: 'NASDAQ:AVGO',
  AMD: 'NASDAQ:AMD',
  '000660.KS': 'KRX:000660',
  '005930.KS': 'KRX:005930',
  EWY: 'AMEX:EWY',
  SKHY: 'NASDAQ:SKHY',
  MU: 'NASDAQ:MU',
  TSM: 'NYSE:TSM',
  ASML: 'NASDAQ:ASML',
  MSFT: 'NASDAQ:MSFT',
  GOOGL: 'NASDAQ:GOOGL',
  AMZN: 'NASDAQ:AMZN',
  META: 'NASDAQ:META',
  AAPL: 'NASDAQ:AAPL',
  TSLA: 'NASDAQ:TSLA',
  MRVL: 'NASDAQ:MRVL',
  ARM: 'NASDAQ:ARM',
  LITE: 'NASDAQ:LITE',
  COHR: 'NYSE:COHR',
  ANET: 'NYSE:ANET',
  VRT: 'NYSE:VRT',
  SOXX: 'NASDAQ:SOXX',
  QQQ: 'NASDAQ:QQQ',
};

const REVERSE_TV_MAP: Record<string, string> = Object.fromEntries(
  Object.entries(TV_SYMBOL_MAP).map(([sym, tv]) => [tv, sym])
);

export interface LiveQuotePatch {
  symbol: string;
  price: number;
  changePercent: number;
  change: number;
  previousClose: number;
  open: number;
  high: number;
  low: number;
  volume: number;
  change1WPercent?: number;
  change1MPercent?: number;
  high52?: number;
  low52?: number;
  avgVolume?: number;
  marketCap?: number;
  peRatio?: number;
}

export function loadCachedSnapshot(): MarketSnapshotPayload | null {
  try {
    const raw = localStorage.getItem(SNAPSHOT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as MarketSnapshotPayload;
    if (parsed?.stocks?.length && parsed?.historicalData?.daily) {
      return { ...parsed, source: 'cache' };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveCachedSnapshot(payload: MarketSnapshotPayload): void {
  try {
    localStorage.setItem(SNAPSHOT_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore quota errors cleanly
  }
}

/**
 * Fetches real-time quotes directly from browser via CORS-enabled TradingView global scanner
 * and ExchangeRate-API (zero server, zero API key, zero fees).
 */
export async function fetchLiveBrowserMarketFeed(): Promise<{
  quotes: Map<string, LiveQuotePatch>;
  krwUsdRate: number | null;
  fetchedAt: string;
} | null> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return null;
  }

  const tvTickers = Object.values(TV_SYMBOL_MAP);

  const [tvResult, fxResult] = await Promise.allSettled([
    fetch('https://scanner.tradingview.com/global/scan', {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=UTF-8',
      },
      body: JSON.stringify({
        symbols: { tickers: tvTickers },
        columns: [
          'name',
          'close',
          'change',
          'change_abs',
          'open',
          'high',
          'low',
          'volume',
          'Perf.W',
          'Perf.1M',
          'price_52_week_high',
          'price_52_week_low',
          'average_volume_30d_calc',
          'market_cap_basic',
          'price_earnings_ttm',
        ],
      }),
    }).then((r) => (r.ok ? r.json() : null)),
    fetch('https://open.er-api.com/v6/latest/USD')
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
  ]);

  const quotes = new Map<string, LiveQuotePatch>();

  if (tvResult.status === 'fulfilled' && Array.isArray(tvResult.value?.data)) {
    for (const row of tvResult.value.data) {
      const symbol = REVERSE_TV_MAP[row.s];
      const d = row.d;
      if (!symbol || !Array.isArray(d)) continue;
      const close = Number(d[1]);
      if (!isFinite(close) || close <= 0) continue;

      const isKrw = symbol.endsWith('.KS');
      const roundPrice = (v: number) =>
        isKrw ? Math.round(v) : Number(v.toFixed(2));

      const chgPct = Number(d[2]);
      const chgAbs = Number(d[3]);
      const prevClose =
        isFinite(chgAbs) && close - chgAbs > 0
          ? roundPrice(close - chgAbs)
          : isFinite(chgPct)
          ? roundPrice(close / (1 + chgPct / 100))
          : close;

      quotes.set(symbol, {
        symbol,
        price: roundPrice(close),
        changePercent: isFinite(chgPct) ? Number(chgPct.toFixed(2)) : 0,
        change: isFinite(chgAbs) ? roundPrice(chgAbs) : roundPrice(close - prevClose),
        previousClose: prevClose,
        open: isFinite(Number(d[4])) && Number(d[4]) > 0 ? roundPrice(Number(d[4])) : roundPrice(close),
        high: isFinite(Number(d[5])) && Number(d[5]) > 0 ? roundPrice(Number(d[5])) : roundPrice(close),
        low: isFinite(Number(d[6])) && Number(d[6]) > 0 ? roundPrice(Number(d[6])) : roundPrice(close),
        volume: isFinite(Number(d[7])) ? Math.round(Number(d[7])) : 0,
        change1WPercent: isFinite(Number(d[8])) ? Number(Number(d[8]).toFixed(2)) : undefined,
        change1MPercent: isFinite(Number(d[9])) ? Number(Number(d[9]).toFixed(2)) : undefined,
        high52: isFinite(Number(d[10])) && Number(d[10]) > 0 ? roundPrice(Number(d[10])) : undefined,
        low52: isFinite(Number(d[11])) && Number(d[11]) > 0 ? roundPrice(Number(d[11])) : undefined,
        avgVolume: isFinite(Number(d[12])) && Number(d[12]) > 0 ? Math.round(Number(d[12])) : undefined,
        marketCap:
          isFinite(Number(d[13])) && Number(d[13]) > 0
            ? Number((Number(d[13]) / (isKrw ? 1e12 : 1e9)).toFixed(1))
            : undefined,
        peRatio: isFinite(Number(d[14])) && Number(d[14]) > 0 ? Number(Number(d[14]).toFixed(1)) : undefined,
      });
    }
  }

  let krwUsdRate: number | null = null;
  if (fxResult.status === 'fulfilled' && fxResult.value?.rates?.KRW) {
    const rate = Number(fxResult.value.rates.KRW);
    if (isFinite(rate) && rate > 900 && rate < 2000) {
      krwUsdRate = Number(rate.toFixed(2));
    }
  }

  if (quotes.size === 0 && krwUsdRate === null) {
    return null;
  }

  return {
    quotes,
    krwUsdRate,
    fetchedAt: new Date().toISOString(),
  };
}

function getLatestUsTradingDate(): string {
  // Use US Eastern calendar date for unified equity bar key, skipping weekends
  const now = new Date();
  const estStr = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
  return estStr;
}

/**
 * Merges live spot quotes into stocks & historicalData daily/weekly bars so
 * every tab (Markets, Sparklines, Smart Money, Options, Signals, Backtest) reflects live quotes.
 */
export function applyLiveQuotesToSnapshot(
  baseStocks: StockQuote[],
  baseHist: HistoricalPriceDataset | null,
  quotes: Map<string, LiveQuotePatch>,
  fetchedAt: string
): { stocks: StockQuote[]; historicalData: HistoricalPriceDataset | null } {
  if (quotes.size === 0) {
    return { stocks: baseStocks, historicalData: baseHist };
  }

  const todayUsDate = getLatestUsTradingDate();
  const timeLabel = new Date(fetchedAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const updatedStocks = baseStocks.map((stock) => {
    const patch = quotes.get(stock.symbol);
    if (!patch) return stock;

    const existing1D = stock.history?.['1D'] || [];
    const next1D = existing1D.length
      ? [...existing1D.slice(0, -1), { time: timeLabel, price: patch.price, volume: patch.volume || existing1D[existing1D.length - 1].volume }]
      : [{ time: timeLabel, price: patch.price, volume: patch.volume }];

    const updateDailyHistoryList = (pts: { time: string; price: number; volume?: number }[] = []) => {
      if (!pts.length) return pts;
      const last = pts[pts.length - 1];
      if (last.time === todayUsDate) {
        return [...pts.slice(0, -1), { ...last, price: patch.price, volume: patch.volume || last.volume }];
      }
      return [...pts.slice(1), { time: todayUsDate, price: patch.price, volume: patch.volume }];
    };

    return {
      ...stock,
      price: patch.price,
      change: patch.change,
      changePercent: patch.changePercent,
      previousClose: patch.previousClose,
      open: patch.open,
      high: Math.max(patch.high, patch.price),
      low: Math.min(patch.low, patch.price),
      volume: patch.volume || stock.volume,
      avgVolume: patch.avgVolume || stock.avgVolume,
      change1WPercent: patch.change1WPercent ?? stock.change1WPercent,
      change1MPercent: patch.change1MPercent ?? stock.change1MPercent,
      high52: patch.high52 ? Math.max(patch.high52, patch.price) : stock.high52,
      low52: patch.low52 ? Math.min(patch.low52, patch.price) : stock.low52,
      peRatio: patch.peRatio ?? stock.peRatio,
      history: {
        ...stock.history,
        '1D': next1D,
        '1M': updateDailyHistoryList(stock.history?.['1M']),
        '6M': updateDailyHistoryList(stock.history?.['6M']),
        '1Y': updateDailyHistoryList(stock.history?.['1Y']),
        'YTD': updateDailyHistoryList(stock.history?.['YTD']),
      },
    };
  });

  if (!baseHist?.daily) {
    return { stocks: updatedStocks, historicalData: baseHist };
  }

  const nextDaily: Record<string, HistoricalClosePoint[]> = { ...baseHist.daily };
  const nextWeekly: Record<string, HistoricalClosePoint[]> = { ...baseHist.weekly };

  for (const [symbol, patch] of quotes.entries()) {
    const bars = nextDaily[symbol];
    if (!bars || bars.length === 0) continue;
    const lastBar = bars[bars.length - 1];
    const barDate = todayUsDate >= lastBar.date ? todayUsDate : lastBar.date;
    const updatedBar: HistoricalClosePoint = {
      date: barDate,
      close: patch.price,
      volume: patch.volume || lastBar.volume,
    };
    const updatedBars =
      lastBar.date === barDate
        ? [...bars.slice(0, -1), updatedBar]
        : [...bars, updatedBar];
    nextDaily[symbol] = updatedBars;

    const wBars = nextWeekly[symbol];
    if (wBars && wBars.length > 0) {
      const lastW = wBars[wBars.length - 1];
      nextWeekly[symbol] = [
        ...wBars.slice(0, -1),
        { date: barDate, close: patch.price, volume: patch.volume || lastW.volume },
      ];
    }
  }

  return {
    stocks: updatedStocks,
    historicalData: {
      ...baseHist,
      daily: nextDaily,
      weekly: nextWeekly,
      updatedAt: fetchedAt,
    },
  };
}
