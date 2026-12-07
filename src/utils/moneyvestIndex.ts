import { BreadthIndicator, MoneyvestIndexData } from '../types/market.ts';

export interface CustomIndexInputs {
  spotVix: number;
  vix50dSma: number;
  sp500Above50dSma: number;
  sp500Above200dSma: number;
  totalPcr: number;
  sp500Vs125SmaPct: number;
  hygSpreadBps: number;
  stockVsBondSpread20D: number;
}

export const DEFAULT_INDEX_INPUTS: CustomIndexInputs = {
  spotVix: 21.84,
  vix50dSma: 16.20,
  sp500Above50dSma: 28.4,
  sp500Above200dSma: 51.8,
  totalPcr: 1.38,
  sp500Vs125SmaPct: -2.6,
  hygSpreadBps: 382,
  stockVsBondSpread20D: -3.8,
};

/**
 * Calculates normalized (0-100) sub-scores and composite Moneyvest Market Breadth & Sentiment Index
 * Scale:
 * 0 - 25: Extreme Fear (Contrarian Accumulation Zone)
 * 25 - 45: Fear (De-grossing & Volatility Expansion)
 * 45 - 55: Neutral
 * 55 - 75: Greed (Bullish Participation)
 * 75 - 100: Extreme Greed (Breadth Exhaustion & Overbought)
 */
export function calculateMoneyvestIndex(custom?: Partial<CustomIndexInputs>): MoneyvestIndexData {
  const inputs: CustomIndexInputs = {
    ...DEFAULT_INDEX_INPUTS,
    ...custom,
  };

  // 1. Breadth Component (% Stocks above 50-day SMA) - Weight: 18%
  // <20%: Extreme Fear (0-20), 20-40%: Fear (20-40), 40-60%: Neutral, 60-80%: Greed, >80%: Extreme Greed
  const breadth50Score = Math.max(0, Math.min(100, Math.round(inputs.sp500Above50dSma * 1.05)));
  
  // 2. Breadth Component (% Stocks above 200-day SMA) - Weight: 12%
  const breadth200Score = Math.max(0, Math.min(100, Math.round(inputs.sp500Above200dSma * 0.95)));

  // Blended Breadth Score
  const blendedBreadthScore = Math.round(breadth50Score * 0.6 + breadth200Score * 0.4);

  // 3. Volatility / VIX Component - Weight: 20%
  // VIX > 28 -> Extreme Fear (<25), VIX 20-28 -> Fear (25-45), VIX 14-20 -> Neutral/Greed, VIX < 13 -> Extreme Greed (>75)
  // Also adjust for VIX ratio (spot / 50d SMA)
  const vixRatio = Number((inputs.spotVix / (inputs.vix50dSma || 16.0)).toFixed(2));
  let vixScore = 50;
  if (inputs.spotVix >= 32) {
    vixScore = 10;
  } else if (inputs.spotVix >= 25) {
    vixScore = 22;
  } else if (inputs.spotVix >= 20) {
    vixScore = 32;
  } else if (inputs.spotVix >= 16) {
    vixScore = 50;
  } else if (inputs.spotVix >= 13) {
    vixScore = 70;
  } else {
    vixScore = 88;
  }
  // If VIX is spiking above its 50d SMA by >20%, subtract 8 points for sudden volatility shock
  if (vixRatio > 1.25) {
    vixScore = Math.max(5, vixScore - 10);
  } else if (vixRatio < 0.85) {
    vixScore = Math.min(95, vixScore + 8);
  }

  // 4. Options Put/Call Ratio (PCR) - Weight: 20%
  // PCR > 1.30 -> Extreme Fear (0-25), PCR 1.05-1.30 -> Fear (25-45), 0.80-1.05 -> Neutral, <0.70 -> Greed (>65)
  let pcrScore = 50;
  if (inputs.totalPcr >= 1.35) {
    pcrScore = 15;
  } else if (inputs.totalPcr >= 1.15) {
    pcrScore = 28;
  } else if (inputs.totalPcr >= 0.95) {
    pcrScore = 48;
  } else if (inputs.totalPcr >= 0.75) {
    pcrScore = 68;
  } else {
    pcrScore = 88;
  }

  // 5. Stock Price Momentum (S&P 500 vs 125-day SMA) - Weight: 15%
  // 0% difference = 50. Each +1% adds +5 points, each -1% subtracts -5 points
  const momentumScore = Math.max(5, Math.min(95, Math.round(50 + inputs.sp500Vs125SmaPct * 5.5)));

  // 6. Safe Haven Demand (Stocks vs 20-Year Treasuries TLT) - Weight: 8%
  const safeHavenScore = Math.max(5, Math.min(95, Math.round(50 + inputs.stockVsBondSpread20D * 4.5)));

  // 7. High-Yield Junk Bond Credit Spread - Weight: 7%
  // Spread normal is ~320 bps. >400 bps is Fear, <280 bps is Greed
  let creditScore = 50;
  if (inputs.hygSpreadBps >= 450) {
    creditScore = 12;
  } else if (inputs.hygSpreadBps >= 380) {
    creditScore = 26;
  } else if (inputs.hygSpreadBps >= 320) {
    creditScore = 52;
  } else if (inputs.hygSpreadBps >= 260) {
    creditScore = 72;
  } else {
    creditScore = 88;
  }

  // Weighted Composite Score Calculation
  const compositeScore = Math.round(
    blendedBreadthScore * 0.30 +
    vixScore * 0.20 +
    pcrScore * 0.20 +
    momentumScore * 0.15 +
    safeHavenScore * 0.08 +
    creditScore * 0.07
  );

  // Determine Label
  let compositeLabel: 'Extreme Fear' | 'Fear' | 'Neutral' | 'Greed' | 'Extreme Greed' = 'Neutral';
  let contrarianSignal: MoneyvestIndexData['contrarianSignal'] = 'NEUTRAL_HOLD';

  if (compositeScore < 25) {
    compositeLabel = 'Extreme Fear';
    contrarianSignal = 'STRONG_ACCUMULATE';
  } else if (compositeScore < 45) {
    compositeLabel = 'Fear';
    contrarianSignal = 'CAUTIOUS_DIP_BUY';
  } else if (compositeScore <= 55) {
    compositeLabel = 'Neutral';
    contrarianSignal = 'NEUTRAL_HOLD';
  } else if (compositeScore <= 75) {
    compositeLabel = 'Greed';
    contrarianSignal = 'PROFIT_HARVEST';
  } else {
    compositeLabel = 'Extreme Greed';
    contrarianSignal = 'EXTREME_OVERBOUGHT';
  }

  const divergenceAlert = inputs.sp500Vs125SmaPct > 0 && inputs.sp500Above50dSma < 35;

  const indicators: BreadthIndicator[] = [
    {
      id: 'breadth-50',
      name: 'Market Breadth: S&P 500 > 50-day SMA ($S5FI)',
      currentValue: inputs.sp500Above50dSma,
      unit: '%',
      thresholdNormal: 'Normal: 40% - 65% • Oversold: <30%',
      status: inputs.sp500Above50dSma < 30 ? 'EXTREME_FEAR' : inputs.sp500Above50dSma < 45 ? 'FEAR' : inputs.sp500Above50dSma < 65 ? 'NEUTRAL' : 'GREED',
      statusLabel: inputs.sp500Above50dSma < 30 ? 'Severely Washed Out' : 'Selective Participation',
      score: breadth50Score,
      weight: 18,
      interpretation: inputs.sp500Above50dSma < 30
        ? 'Only 28% of equities remain in short-term bull trends. Historically, readings <30% mark high-probability accumulation bottoms.'
        : 'Broad equity participation is intact across small and large cap tranches.',
    },
    {
      id: 'breadth-200',
      name: 'Market Breadth: S&P 500 > 200-day SMA ($MMTH)',
      currentValue: inputs.sp500Above200dSma,
      unit: '%',
      thresholdNormal: 'Bull Floor: >50% • Structural Bear: <40%',
      status: inputs.sp500Above200dSma < 40 ? 'EXTREME_FEAR' : inputs.sp500Above200dSma < 55 ? 'FEAR' : 'NEUTRAL',
      statusLabel: inputs.sp500Above200dSma >= 50 ? 'Holding Secular Floor' : 'Breaching Bull Floor',
      score: breadth200Score,
      weight: 12,
      interpretation: '51.8% of the broad market holds above their 200-day moving average, preserving secular bull market structure despite tech correction.',
    },
    {
      id: 'vix-level',
      name: 'Market Volatility: CBOE VIX & 50-day SMA Ratio',
      currentValue: inputs.spotVix,
      unit: 'pts',
      thresholdNormal: 'Complacent: <14 • Stress: >20 • Shock: >28',
      status: inputs.spotVix >= 25 ? 'EXTREME_FEAR' : inputs.spotVix >= 20 ? 'FEAR' : inputs.spotVix >= 15 ? 'NEUTRAL' : 'GREED',
      statusLabel: vixRatio > 1.25 ? `Vol Spike (${vixRatio}x 50d SMA)` : 'Elevated Volatility',
      score: vixScore,
      weight: 20,
      interpretation: `VIX at ${inputs.spotVix} is trading ${Math.round((vixRatio - 1) * 100)}% above its 50-day moving average (${inputs.vix50dSma}), indicating an active institutional hedging surge.`,
    },
    {
      id: 'put-call-ratio',
      name: 'Options Sentiment: CBOE Total Put/Call Ratio (PCR)',
      currentValue: inputs.totalPcr,
      unit: 'ratio',
      thresholdNormal: 'Normal: 0.80 - 1.05 • Panic Hedging: >1.25',
      status: inputs.totalPcr >= 1.30 ? 'EXTREME_FEAR' : inputs.totalPcr >= 1.10 ? 'FEAR' : 'NEUTRAL',
      statusLabel: 'Extreme Defensive Hedging',
      score: pcrScore,
      weight: 20,
      interpretation: `Total PCR of ${inputs.totalPcr} and Index PCR of 1.62 demonstrate aggressive buying of downside puts to protect against tech drawdowns.`,
    },
    {
      id: 'price-momentum',
      name: 'Stock Price Momentum: S&P 500 vs 125-day SMA',
      currentValue: inputs.sp500Vs125SmaPct,
      unit: '%',
      thresholdNormal: 'Overextended: >+5% • Oversold: <-3%',
      status: inputs.sp500Vs125SmaPct <= -3.0 ? 'EXTREME_FEAR' : inputs.sp500Vs125SmaPct < 0 ? 'FEAR' : 'NEUTRAL',
      statusLabel: inputs.sp500Vs125SmaPct < 0 ? 'Trading Below 125d SMA' : 'Positive Momentum',
      score: momentumScore,
      weight: 15,
      interpretation: `S&P 500 has pulled back ${Math.abs(inputs.sp500Vs125SmaPct)}% below its 125-day moving average, relieving previous overbought extremes.`,
    },
    {
      id: 'credit-spreads',
      name: 'Credit Risk: High-Yield Junk Bond Spread (HYG/Treasuries)',
      currentValue: inputs.hygSpreadBps,
      unit: 'bps',
      thresholdNormal: 'Normal: 300 - 360 bps • Credit Stress: >420 bps',
      status: inputs.hygSpreadBps >= 420 ? 'EXTREME_FEAR' : inputs.hygSpreadBps >= 370 ? 'FEAR' : 'NEUTRAL',
      statusLabel: 'Moderate Widening (382 bps)',
      score: creditScore,
      weight: 8,
      interpretation: 'Credit spreads have ticked up modestly to 382 bps, signaling liquidity tightening without systemic credit insolvency risk.',
    },
    {
      id: 'safe-haven',
      name: 'Safe-Haven Demand: Rolling 20-Day Stocks vs TLT Spread',
      currentValue: inputs.stockVsBondSpread20D,
      unit: '%',
      thresholdNormal: 'Flight to Safety: <-3% • Risk-On: >+3%',
      status: inputs.stockVsBondSpread20D <= -3.0 ? 'FEAR' : 'NEUTRAL',
      statusLabel: 'Treasuries Outperforming (Defensive)',
      score: safeHavenScore,
      weight: 7,
      interpretation: 'Long-term government bonds have outpaced equities by 3.8% over the past 20 trading sessions as capital seeks treasury safety.',
    }
  ];

  return {
    compositeScore,
    compositeLabel,
    historicalChange: {
      previousClose: 31,
      oneWeekAgo: 42,
      oneMonthAgo: 68,
      oneYearAgo: 38,
    },
    marketRegimeVerdict: 'Extreme Fear & Washed-Out Breadth: Multi-factor sentiment index confirms institutional de-grossing and high defensive hedging. Breadth (<30% above 50 SMA) signals historical contrarian accumulation territory.',
    contrarianSignal,
    vixComponent: {
      spotVix: inputs.spotVix,
      vix50dSma: inputs.vix50dSma,
      vixRatio,
      score: vixScore,
      regime: vixRatio > 1.25 ? 'Volatility Shock (Fear)' : 'Elevated Volatility',
    },
    marketBreadth: {
      sp500Above20dSma: 34.2,
      sp500Above50dSma: inputs.sp500Above50dSma,
      sp500Above200dSma: inputs.sp500Above200dSma,
      nasdaqAbove50dSma: 31.0,
      nyseNetNewHighsLows: -142,
      score: blendedBreadthScore,
      divergenceAlert,
      divergenceNote: divergenceAlert
        ? 'Bearish Breadth Divergence: Large-cap index is elevated while internal market breadth (<30% above 50d SMA) has collapsed.'
        : 'Market participation and price momentum are in equilibrium.',
    },
    putCallComponent: {
      totalPcr: inputs.totalPcr,
      equityPcr: 1.14,
      indexPcr: 1.62,
      score: pcrScore,
      regime: 'Heavy Defensive Hedging (Panic)',
    },
    momentumComponent: {
      sp500Vs125SmaPct: inputs.sp500Vs125SmaPct,
      qqqVs200SmaPct: 1.8,
      score: momentumScore,
    },
    creditSpreadComponent: {
      hygSpreadBps: inputs.hygSpreadBps,
      spreadTrend: 'Widening (Stress)',
      score: creditScore,
    },
    safeHavenDemandComponent: {
      stockVsBondSpread20D: inputs.stockVsBondSpread20D,
      regime: 'Flight to Safety',
      score: safeHavenScore,
    },
    indicators,
    historicalPrecedents: [
      {
        date: 'Oct 2023',
        event: '10-Year Yield 5.0% Spike & Tech De-Rating',
        indexLevel: 21,
        vix: 23.1,
        stocksAbove50Sma: 16.4,
        subsequent1MFwdReturn: +9.2,
        subsequent3MFwdReturn: +16.4,
        outcome: 'Marked exact multi-quarter bottom before massive AI rally launched.'
      },
      {
        date: 'Aug 2024',
        event: 'Yen Carry Trade Unwind & Global Vol Spike',
        indexLevel: 18,
        vix: 38.6,
        stocksAbove50Sma: 24.2,
        subsequent1MFwdReturn: +4.8,
        subsequent3MFwdReturn: +11.5,
        outcome: 'V-shaped recovery after single-day panic capitulation.'
      },
      {
        date: 'Oct 2024',
        event: 'Pre-Election Hedging & Semiconductor Pullback',
        indexLevel: 27,
        vix: 22.4,
        stocksAbove50Sma: 32.0,
        subsequent1MFwdReturn: +6.1,
        subsequent3MFwdReturn: +13.8,
        outcome: 'Post-election breadth expansion delivered strong year-end rally.'
      },
      {
        date: 'Nov 2026 (Current)',
        event: 'Post-Election Capex Scrutiny & HBM Memory Supply Pause',
        indexLevel: compositeScore,
        vix: inputs.spotVix,
        stocksAbove50Sma: inputs.sp500Above50dSma,
        subsequent1MFwdReturn: 0.0,
        subsequent3MFwdReturn: 0.0,
        outcome: 'Active accumulation window: High Put/Call (1.38) and low breadth (28%) indicate exhaustion.'
      }
    ]
  };
}
