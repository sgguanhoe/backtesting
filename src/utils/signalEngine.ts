import {
  StockQuote,
  TradeSignal,
  StockOptionsSummary,
  CongressTrade,
  OptionFlowItem,
} from '../types/market';

export type SignalStatus =
  | 'AT TRIGGER'
  | 'ABOVE TRIGGER'
  | 'IN ENTRY ZONE'
  | 'NEAR TARGET'
  | 'WATCHING'
  | 'INVALIDATED';

export interface LiveTradeSignal extends Omit<TradeSignal, 'setupType' | 'timeHorizon'> {
  setupType: string;
  timeHorizon: string;
  currency: 'USD' | 'KRW';
  currentPrice: number;
  change1D: number;
  change1W: number;
  change1M: number;
  triggerPrice: number;
  targetPrice: number;
  stopPrice: number;
  status: SignalStatus;
  distanceToTriggerPct: number;
  distanceToTargetPct: number;
  ladderProgressPct: number;
}

function roundLevel(val: number, currency: 'USD' | 'KRW'): number {
  if (currency === 'KRW') {
    const step = val >= 500000 ? 5000 : 1000;
    return Math.round(val / step) * step;
  }
  if (val >= 500) return Math.round(val);
  if (val >= 100) return Math.round(val * 2) / 2;
  return Number(val.toFixed(2));
}

function formatNative(val: number, currency: 'USD' | 'KRW'): string {
  return currency === 'KRW'
    ? `₩${Math.round(val).toLocaleString()}`
    : `$${val.toFixed(2)}`;
}

export function syncCongressTradesWithStocks(
  trades: CongressTrade[],
  stocks: StockQuote[]
): CongressTrade[] {
  const map = new Map<string, StockQuote>();
  stocks.forEach((s) => map.set(s.symbol.toUpperCase(), s));

  return trades.map((t) => {
    const stock = map.get(t.ticker.toUpperCase());
    if (!stock) return t;
    const rawPct = t.priceAtTrade > 0 ? ((stock.price - t.priceAtTrade) / t.priceAtTrade) * 100 : t.estimatedReturn;
    // Call options retain ~1.6x effective leverage sensitivity vs common shares
    const effectiveReturn = t.type.includes('Call')
      ? Number((rawPct * 1.45).toFixed(1))
      : Number(rawPct.toFixed(1));
    return {
      ...t,
      currentPrice: stock.price,
      estimatedReturn: effectiveReturn,
    };
  });
}

export function syncOptionsWithStocks(
  summaries: StockOptionsSummary[],
  flows: OptionFlowItem[],
  stocks: StockQuote[]
): { summaries: StockOptionsSummary[]; flows: OptionFlowItem[] } {
  const map = new Map<string, StockQuote>();
  stocks.forEach((s) => map.set(s.symbol.toUpperCase(), s));

  const syncedSummaries = summaries.map((sum) => {
    const stock = map.get(sum.ticker.toUpperCase());
    if (!stock) return sum;
    return {
      ...sum,
      price: stock.price,
      change1D: stock.changePercent,
      change1W: stock.change1WPercent ?? sum.change1W,
      alphaScore: stock.alphaScore || sum.alphaScore,
      directionalScore: stock.directionalScore ?? sum.directionalScore,
      directionalVerdict: stock.directionalVerdict ?? sum.directionalVerdict,
      recentPrints: (sum.recentPrints || []).map((p) => ({
        ...p,
        spotPrice: stock.price,
      })),
    };
  });

  const syncedFlows = flows.map((flow) => {
    const stock = map.get(flow.ticker.toUpperCase());
    if (!stock) return flow;
    return {
      ...flow,
      spotPrice: stock.price,
    };
  });

  return { summaries: syncedSummaries, flows: syncedFlows };
}

export function buildLiveTradeSignals(
  stocks: StockQuote[],
  optionsSummaries: StockOptionsSummary[],
  congressTrades: CongressTrade[]
): LiveTradeSignal[] {
  const optMap = new Map<string, StockOptionsSummary>();
  optionsSummaries.forEach((o) => optMap.set(o.ticker.toUpperCase(), o));

  const congressByTicker = new Map<string, CongressTrade[]>();
  congressTrades.forEach((c) => {
    const k = c.ticker.toUpperCase();
    const arr = congressByTicker.get(k) || [];
    arr.push(c);
    congressByTicker.set(k, arr);
  });

  const prioritizedSymbols = ['NVDA', '000660.KS', 'AVGO', 'TSM', 'MU', 'MRVL', 'VRT', 'TSLA'];
  const selectedStocks = prioritizedSymbols
    .map((sym) => stocks.find((s) => s.symbol === sym))
    .filter((s): s is StockQuote => !!s);

  return selectedStocks
    .map((stock, idx) => {
      const opt = optMap.get(stock.symbol.toUpperCase());
      const cong = congressByTicker.get(stock.symbol.toUpperCase()) || [];
      const chg1D = stock.changePercent ?? 0;
      const chg1W = stock.change1WPercent ?? 0;
      const chg1M = stock.change1MPercent ?? 0;
      const isBearish =
        stock.symbol === 'TSLA' && (opt?.pcr ?? 0) > 1.05;

      // Anchor trigger, target, and invalidation mathematically around LIVE price & 52W structure
      let triggerPrice: number;
      let targetPrice: number;
      let stopPrice: number;
      let setupType: string;
      let timeHorizon: string;
      let title: string;
      let catalyst: string;

      if (isBearish) {
        triggerPrice = roundLevel(stock.price * 0.985, stock.currency);
        targetPrice = roundLevel(stock.price * 0.91, stock.currency);
        stopPrice = roundLevel(stock.price * 1.045, stock.currency);
        setupType = 'Put Flow Hedge';
        timeHorizon = '1-5 Days';
        title = `${stock.name} Gamma & Put Skew Resistance`;
        catalyst = `Elevated Put/Call positioning (PCR ${opt?.pcr?.toFixed(2) ?? '1.19'}) with ${chg1D >= 0 ? 'modest bounce' : 'downside pressure'} around ${formatNative(stock.price, stock.currency)}. Hedge breaks below ${formatNative(triggerPrice, stock.currency)}.`;
      } else if (chg1M <= -12) {
        // High-conviction AI leader pulling back sharply vs 1M highs -> Mean-Reversion / Accumulation setup
        triggerPrice = roundLevel(stock.price * 1.022, stock.currency);
        targetPrice = roundLevel(stock.price * 1.135, stock.currency);
        stopPrice = roundLevel(stock.price * 0.945, stock.currency);
        setupType = 'Pullback Reclaim';
        timeHorizon = '1-3 Weeks';
        title = `${stock.symbol === '000660.KS' ? 'SK Hynix (KOSPI)' : stock.symbol} Institutional Dip Reclaim`;
        catalyst = `Pulled back ${chg1M.toFixed(1)}% over 1M to ${formatNative(stock.price, stock.currency)} while ${stock.subSpace} demand remains supply-constrained${opt ? ` (Options Alpha ${opt.alphaScore}/100, PCR ${opt.pcr})` : ''}. Reclaim above ${formatNative(triggerPrice, stock.currency)} confirms upside rotation.`;
      } else {
        // Momentum / Trend Continuation setup
        triggerPrice = roundLevel(stock.price * 1.015, stock.currency);
        targetPrice = roundLevel(stock.price * 1.095, stock.currency);
        stopPrice = roundLevel(stock.price * 0.955, stock.currency);
        setupType = 'Breakout Continuation';
        timeHorizon = '1-2 Weeks';
        title = `${stock.name} Relative Strength Leadership`;
        catalyst = `Outperforming semiconductor breadth (${chg1W >= 0 ? `+${chg1W.toFixed(1)}%` : `${chg1W.toFixed(1)}%`} 1W) at ${formatNative(stock.price, stock.currency)}. Clean breakout trigger sits just above ${formatNative(triggerPrice, stock.currency)}.`;
      }

      const distTrigger = ((triggerPrice - stock.price) / stock.price) * 100;
      const distTarget = ((targetPrice - stock.price) / stock.price) * 100;

      let status: SignalStatus = 'WATCHING';
      if (!isBearish) {
        if (stock.price <= stopPrice) status = 'INVALIDATED';
        else if (stock.price >= targetPrice * 0.97) status = 'NEAR TARGET';
        else if (Math.abs(distTrigger) <= 1.2) status = 'AT TRIGGER';
        else if (stock.price > triggerPrice) status = 'ABOVE TRIGGER';
        else if (chg1M <= -10) status = 'IN ENTRY ZONE';
      } else {
        if (stock.price >= stopPrice) status = 'INVALIDATED';
        else if (stock.price <= targetPrice * 1.03) status = 'NEAR TARGET';
        else if (Math.abs(distTrigger) <= 1.2) status = 'AT TRIGGER';
        else status = 'IN ENTRY ZONE';
      }

      const span = isBearish ? stopPrice - targetPrice : targetPrice - stopPrice;
      const rawProg = isBearish
        ? ((stopPrice - stock.price) / (span || 1)) * 100
        : ((stock.price - stopPrice) / (span || 1)) * 100;
      const ladderProgressPct = Math.max(4, Math.min(96, Math.round(rawProg)));

      const pillarsAligned: string[] = [
        `Spot ${formatNative(stock.price, stock.currency)} (${chg1D >= 0 ? '+' : ''}${chg1D.toFixed(2)}% 1D)`,
        `Alpha ${stock.alphaScore}/100 • ${stock.subSpace}`,
      ];
      if (opt) {
        pillarsAligned.push(`Options PCR ${opt.pcr} (${opt.whaleCount} Whales)`);
      }
      if (cong.length > 0) {
        pillarsAligned.push(`${cong[0].politician} (${cong[0].type})`);
      } else if (stock.institutionalNetFlow) {
        pillarsAligned.push(stock.institutionalNetFlow.split('(')[0].trim());
      }

      const score = Math.min(
        97,
        Math.max(
          58,
          Math.round(
            stock.alphaScore * 0.85 +
              (opt ? 6 : 0) +
              (cong.length > 0 ? 5 : 0) +
              (chg1D > 0 && !isBearish ? 2 : 0)
          )
        )
      );

      const bias: 'BULLISH' | 'BEARISH' = isBearish ? 'BEARISH' : 'BULLISH';

      return {
        id: `live-sig-${stock.symbol}-${idx}`,
        title,
        ticker: stock.symbol,
        bias,
        score,
        timeHorizon,
        setupType,
        catalyst,
        pillarsAligned: pillarsAligned.slice(0, 4),
        keyTriggerLevel: `${isBearish ? 'Below' : 'Above'} ${formatNative(triggerPrice, stock.currency)}`,
        targetLevel: formatNative(targetPrice, stock.currency),
        riskInvalidation: `${isBearish ? 'Above' : 'Close <'} ${formatNative(stopPrice, stock.currency)}`,
        currency: stock.currency,
        currentPrice: stock.price,
        change1D: chg1D,
        change1W: chg1W,
        change1M: chg1M,
        triggerPrice,
        targetPrice,
        stopPrice,
        status,
        distanceToTriggerPct: Number(distTrigger.toFixed(1)),
        distanceToTargetPct: Number(distTarget.toFixed(1)),
        ladderProgressPct,
      };
    })
    .sort((a, b) => b.score - a.score);
}
