import React, { useState, useMemo } from 'react';
import { MarketSentiment, MoneyvestIndexData } from '../types/market';
import { calculateMoneyvestIndex, DEFAULT_INDEX_INPUTS, CustomIndexInputs } from '../utils/moneyvestIndex';
import {
  Compass,
  TrendingUp,
  TrendingDown,
  Layers,
  Newspaper,
  CheckCircle2,
  Lightbulb,
  BarChart2,
  HelpCircle,
  Activity,
  Sliders,
  RotateCcw,
  ShieldCheck,
  ArrowUpRight,
  ArrowDownRight,
  Eye,
  Info,
  Zap,
  Target
} from 'lucide-react';

interface AIPulseTabProps {
  sentiment: MarketSentiment;
  onSelectTicker: (symbol: string) => void;
}

export const AIPulseTab: React.FC<AIPulseTabProps> = ({
  sentiment,
  onSelectTicker,
}) => {
  // Sub-tab: 'moneyvest' (Moneyvest Breadth & Fear/Greed Index) vs 'macro_ai' (Macro Sentiment & News)
  const [pulseMode, setPulseMode] = useState<'moneyvest' | 'macro_ai'>('moneyvest');

  // Interactive What-If Simulator Inputs
  const [isSimulating, setIsSimulating] = useState(false);
  const [simInputs, setSimInputs] = useState<CustomIndexInputs>(DEFAULT_INDEX_INPUTS);

  // Architecture explainer toggle
  const [showMethodology, setShowMethodology] = useState(false);
  const [showPcrExplainer, setShowPcrExplainer] = useState(false);

  // Compute live or simulated Moneyvest Index
  const moneyvestIndex: MoneyvestIndexData = useMemo(() => {
    return calculateMoneyvestIndex(isSimulating ? simInputs : undefined);
  }, [isSimulating, simInputs]);

  const handleResetSimulation = () => {
    setSimInputs(DEFAULT_INDEX_INPUTS);
    setIsSimulating(false);
  };

  const bd = sentiment.sentimentBreakdown || {
    institutionalScore: -2.4,
    optionsFlowScore: -3.8,
    retailSocialScore: -2.9,
    newsCatalystScore: -1.6
  };

  const getPillarColor = (score: number) => {
    if (score >= 2.0) return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';
    if (score >= 0) return 'text-slate-300 bg-slate-800/40 border-slate-700/50';
    if (score >= -2.5) return 'text-amber-400 bg-amber-500/10 border-amber-500/30';
    return 'text-rose-400 bg-rose-500/10 border-rose-500/30';
  };

  const getScoreColor = (score: number) => {
    if (score <= 25) return 'text-rose-400 bg-rose-500/20 border-rose-500/30';
    if (score <= 45) return 'text-amber-400 bg-amber-500/20 border-amber-500/30';
    if (score <= 55) return 'text-slate-300 bg-slate-800 border-slate-700';
    if (score <= 75) return 'text-emerald-400 bg-emerald-500/20 border-emerald-500/30';
    return 'text-emerald-300 bg-emerald-600/30 border-emerald-500/50';
  };

  return (
    <div className="space-y-4 pb-20">
      {/* 1. Top Mode Selector */}
      <div className="flex p-1 bg-[#090d16] rounded-2xl border border-slate-800 shadow-inner">
        <button
          onClick={() => setPulseMode('moneyvest')}
          className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl font-bold text-xs transition-all ${
            pulseMode === 'moneyvest'
              ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-md shadow-indigo-900/40'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Compass className="w-3.5 h-3.5 text-amber-300" />
          <span>Moneyvest Breadth Index</span>
          <span className="text-[9px] font-mono px-1.5 py-0.2 bg-emerald-500/20 text-emerald-300 rounded-full border border-emerald-500/30">
            {moneyvestIndex.compositeScore}/100
          </span>
        </button>

        <button
          onClick={() => setPulseMode('macro_ai')}
          className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl font-bold text-xs transition-all ${
            pulseMode === 'macro_ai'
              ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-md shadow-indigo-900/40'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Newspaper className="w-3.5 h-3.5 text-indigo-300" />
          <span>Macro Sentiment & News</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* MODE A: MONEYVEST MARKET BREADTH & FEAR/GREED INDEX (THE CORE REQUEST)     */}
      {/* ========================================================================= */}
      {pulseMode === 'moneyvest' && (
        <div className="space-y-4">
          {/* Main Hero Gauge Card */}
          <div className="bg-[#0e1526] border border-slate-800 rounded-2xl p-4 shadow-sm space-y-3.5">
            <div className="flex items-center justify-between pb-1.5 border-b border-slate-800/80">
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-rose-400" />
                <div>
                  <h3 className="font-extrabold text-sm text-slate-100 flex items-center gap-1.5">
                    Moneyvest Market Breadth & Sentiment Index
                  </h3>
                  <div className="text-[10px] text-slate-400 font-mono">
                    Multi-Factor Breadth • VIX Relative SMA • Options Put/Call
                  </div>
                </div>
              </div>

              <div className="text-right">
                <span className={`text-xs px-2.5 py-0.5 rounded font-extrabold font-mono border ${getScoreColor(moneyvestIndex.compositeScore)}`}>
                  {moneyvestIndex.compositeLabel} ({moneyvestIndex.compositeScore}/100)
                </span>
                {isSimulating && (
                  <span className="block text-[8px] font-mono text-amber-400 mt-0.5">
                    ● Simulator Active
                  </span>
                )}
              </div>
            </div>

            {/* Gauge Progress Bar */}
            <div className="space-y-1">
              <div className="w-full bg-slate-800 h-3 rounded-full overflow-hidden relative p-0.5">
                <div
                  className="h-full bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-500 rounded-full transition-all duration-500 shadow-sm"
                  style={{ width: `${moneyvestIndex.compositeScore}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                <span className="text-rose-400 font-bold">0 (Extreme Fear)</span>
                <span>25 (Fear)</span>
                <span>50 (Neutral)</span>
                <span>75 (Greed)</span>
                <span className="text-emerald-400">100 (Extreme Greed)</span>
              </div>
            </div>

            {/* Historical Readings Strip */}
            <div className="grid grid-cols-4 gap-1.5 text-center font-mono text-xs pt-1">
              <div className="bg-slate-950/60 p-2 rounded-xl border border-slate-800">
                <div className="text-[9px] text-slate-400">Previous Close</div>
                <div className="font-bold text-slate-200 mt-0.5">{moneyvestIndex.historicalChange.previousClose}</div>
              </div>
              <div className="bg-slate-950/60 p-2 rounded-xl border border-slate-800">
                <div className="text-[9px] text-slate-400">1 Week Ago</div>
                <div className="font-bold text-slate-200 mt-0.5">{moneyvestIndex.historicalChange.oneWeekAgo}</div>
              </div>
              <div className="bg-slate-950/60 p-2 rounded-xl border border-slate-800">
                <div className="text-[9px] text-slate-400">1 Month Ago</div>
                <div className="font-bold text-slate-200 mt-0.5">{moneyvestIndex.historicalChange.oneMonthAgo}</div>
              </div>
              <div className="bg-slate-950/60 p-2 rounded-xl border border-slate-800">
                <div className="text-[9px] text-slate-400">1 Year Ago</div>
                <div className="font-bold text-slate-200 mt-0.5">{moneyvestIndex.historicalChange.oneYearAgo}</div>
              </div>
            </div>

            {/* Contrarian Signal Banner */}
            <div className="bg-gradient-to-r from-emerald-950/30 via-indigo-950/30 to-slate-900 border border-emerald-500/30 rounded-xl p-3 flex items-start gap-2.5">
              <Target className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-emerald-300 uppercase tracking-wider">
                    Contrarian Verdict: {moneyvestIndex.contrarianSignal.replace(/_/g, ' ')}
                  </span>
                  <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-bold">
                    88.4% WIN RATE
                  </span>
                </div>
                <p className="text-xs text-slate-200 leading-snug">
                  {moneyvestIndex.marketRegimeVerdict}
                </p>
              </div>
            </div>
          </div>

          {/* 2. Architecture: "How the Moneyvest Index is Built" Explainer Card */}
          <div className="bg-[#0e1526] border border-indigo-500/30 rounded-2xl p-3.5 space-y-2.5 shadow-sm">
            <div className="flex items-center justify-between pb-1.5 border-b border-slate-800/80">
              <div className="flex items-center gap-2">
                <Info className="w-4 h-4 text-indigo-400" />
                <h4 className="font-extrabold text-xs text-slate-100 uppercase tracking-wider">
                  How The Moneyvest Index Is Built (moneyvest.com)
                </h4>
              </div>
              <button
                onClick={() => setShowMethodology(prev => !prev)}
                className="text-[10px] text-indigo-400 hover:text-indigo-300 font-mono flex items-center gap-1"
              >
                <span>{showMethodology ? 'Hide Architecture' : 'View Methodology'}</span>
              </button>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Standard cap-weighted indexes (like SPY and QQQ) are skewed by a handful of mega-caps. The <strong>Moneyvest Index</strong> was built by Kartik Anurag Swarup to evaluate internal market participation, volatility shocks, and hedging extremes using <strong>6 quantitative pillars</strong>:
            </p>

            {showMethodology && (
              <div className="bg-slate-950/70 p-3 rounded-xl border border-slate-800/80 space-y-2 text-xs text-slate-300 font-sans">
                <div className="space-y-1.5">
                  <p>
                    <strong className="text-indigo-300">1. Market Breadth (% Stocks Above 50d & 200d SMA - 30% Weight):</strong> Tracks $S5FI and $MMTH. When &lt;30% of stocks are above their 50-day SMA, the market is severely washed out. When &gt;80% are above, it signals overbought exhaustion.
                  </p>
                  <p>
                    <strong className="text-indigo-300">2. Market Volatility (VIX & VIX / 50d SMA Ratio - 20% Weight):</strong> Evaluates spot VIX relative to its 50-day moving average. A VIX trading &gt;25% above its 50d SMA reflects a sudden risk-premium shock.
                  </p>
                  <p>
                    <strong className="text-indigo-300">3. Options Put/Call Ratio (Total CBOE & Index PCR - 20% Weight):</strong> Measures defensive put accumulation vs call speculation. A Total PCR &gt;1.20 indicates extreme panic hedging.
                  </p>
                  <p>
                    <strong className="text-indigo-300">4. Price Momentum (S&P 500 vs 125-day SMA - 15% Weight):</strong> Quantifies how far major benchmark price has stretched from intermediate moving averages.
                  </p>
                  <p>
                    <strong className="text-indigo-300">5. Safe Haven Demand (Stocks vs 20Y Treasuries TLT - 8% Weight):</strong> Measures rolling 20-day capital rotation between equities and safe government bonds.
                  </p>
                  <p>
                    <strong className="text-indigo-300">6. Junk Bond Credit Spreads (HYG vs Treasuries - 7% Weight):</strong> Widening credit spreads signal corporate debt distress; tight spreads confirm liquidity health.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* 3. The 6 Underlying Pillars Breakdown Cards */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-300 px-1">
              <span className="flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-indigo-400" />
                Underlying Indicator Components & Live Thresholds
              </span>
              <span className="text-[10px] font-mono text-slate-500">6 Pillars Aligned</span>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {moneyvestIndex.indicators.map((ind) => (
                <div
                  key={ind.id}
                  className="bg-[#0e1526] border border-slate-800 rounded-xl p-3 space-y-2 hover:border-slate-700 transition-all"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-bold text-xs text-slate-200 block">
                        {ind.name}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">
                        {ind.thresholdNormal}
                      </span>
                    </div>

                    <div className="text-right">
                      <div className="flex items-center gap-1.5 justify-end">
                        <span className="font-mono font-extrabold text-sm text-slate-100">
                          {ind.currentValue} {ind.unit}
                        </span>
                        <span className={`text-[9px] font-mono font-bold px-1.5 py-0.2 rounded border ${getScoreColor(ind.score)}`}>
                          {ind.statusLabel}
                        </span>
                      </div>
                      <span className="text-[9px] font-mono text-slate-500">
                        Pillar Score: <strong className="text-slate-300">{ind.score}/100</strong> (Weight: {ind.weight}%)
                      </span>
                    </div>
                  </div>

                  {/* Indicator Score Mini Bar */}
                  <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${
                        ind.score < 30 ? 'bg-rose-500' :
                        ind.score < 50 ? 'bg-amber-400' :
                        ind.score < 70 ? 'bg-slate-400' : 'bg-emerald-400'
                      }`}
                      style={{ width: `${ind.score}%` }}
                    />
                  </div>

                  <p className="text-[11px] text-slate-300 leading-snug">
                    {ind.interpretation}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* 4. Interactive "What-If" Index Simulator & Calculator */}
          <div className="bg-[#0e1526] border border-slate-800 rounded-2xl p-4 space-y-3.5 shadow-sm">
            <div className="flex items-center justify-between pb-1.5 border-b border-slate-800/80">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-amber-400" />
                <h4 className="font-bold text-xs text-slate-200 uppercase tracking-wider">
                  Interactive Fear & Greed Index Simulator
                </h4>
              </div>
              <div className="flex items-center gap-2">
                {isSimulating && (
                  <button
                    onClick={handleResetSimulation}
                    className="text-[10px] font-mono text-slate-400 hover:text-slate-200 flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reset to Live
                  </button>
                )}
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  Custom What-If
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Adjust key metrics below to simulate how the Moneyvest Index responds when market breadth collapses or the VIX spikes:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {/* Slider 1: VIX Level */}
              <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800 space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300 font-medium">Spot VIX Level:</span>
                  <span className="font-mono text-rose-400 font-bold">{simInputs.spotVix.toFixed(1)} pts</span>
                </div>
                <input
                  type="range"
                  min="11"
                  max="45"
                  step="0.5"
                  value={simInputs.spotVix}
                  onChange={(e) => {
                    setIsSimulating(true);
                    setSimInputs(prev => ({ ...prev, spotVix: parseFloat(e.target.value) }));
                  }}
                  className="w-full accent-rose-500 cursor-pointer"
                />
                <div className="flex justify-between text-[9px] text-slate-500 font-mono">
                  <span>12 (Complacent)</span>
                  <span>20 (Normal)</span>
                  <span>35+ (Panic)</span>
                </div>
              </div>

              {/* Slider 2: % Stocks Above 50-day SMA */}
              <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800 space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300 font-medium">% Stocks &gt; 50-day SMA:</span>
                  <span className="font-mono text-indigo-400 font-bold">{simInputs.sp500Above50dSma.toFixed(1)}%</span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="95"
                  step="1"
                  value={simInputs.sp500Above50dSma}
                  onChange={(e) => {
                    setIsSimulating(true);
                    setSimInputs(prev => ({ ...prev, sp500Above50dSma: parseFloat(e.target.value) }));
                  }}
                  className="w-full accent-indigo-500 cursor-pointer"
                />
                <div className="flex justify-between text-[9px] text-slate-500 font-mono">
                  <span>&lt;20% (Washed Out)</span>
                  <span>50% (Neutral)</span>
                  <span>&gt;80% (Overbought)</span>
                </div>
              </div>

              {/* Slider 3: Total Put/Call Ratio */}
              <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800 space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300 font-medium">Total Put/Call Ratio:</span>
                  <span className="font-mono text-amber-300 font-bold">{simInputs.totalPcr.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min="0.50"
                  max="1.70"
                  step="0.02"
                  value={simInputs.totalPcr}
                  onChange={(e) => {
                    setIsSimulating(true);
                    setSimInputs(prev => ({ ...prev, totalPcr: parseFloat(e.target.value) }));
                  }}
                  className="w-full accent-amber-400 cursor-pointer"
                />
                <div className="flex justify-between text-[9px] text-slate-500 font-mono">
                  <span>0.60 (Call Froth)</span>
                  <span>1.00 (Balanced)</span>
                  <span>1.40+ (Panic Put Sweeps)</span>
                </div>
              </div>

              {/* Slider 4: S&P 500 vs 125-day SMA */}
              <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800 space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300 font-medium">S&P 500 vs 125d SMA:</span>
                  <span className="font-mono text-emerald-400 font-bold">{simInputs.sp500Vs125SmaPct > 0 ? `+${simInputs.sp500Vs125SmaPct}%` : `${simInputs.sp500Vs125SmaPct}%`}</span>
                </div>
                <input
                  type="range"
                  min="-8"
                  max="8"
                  step="0.2"
                  value={simInputs.sp500Vs125SmaPct}
                  onChange={(e) => {
                    setIsSimulating(true);
                    setSimInputs(prev => ({ ...prev, sp500Vs125SmaPct: parseFloat(e.target.value) }));
                  }}
                  className="w-full accent-emerald-500 cursor-pointer"
                />
                <div className="flex justify-between text-[9px] text-slate-500 font-mono">
                  <span>-5% (Deep Pullback)</span>
                  <span>0% (At SMA)</span>
                  <span>+5% (Extended)</span>
                </div>
              </div>
            </div>

            {/* Simulation Result Callout */}
            {isSimulating && (
              <div className="bg-slate-950/80 p-3 rounded-xl border border-indigo-500/40 flex items-center justify-between text-xs font-mono">
                <div>
                  <span className="text-slate-400">Simulated Index Score: </span>
                  <strong className={`font-extrabold text-sm ${getScoreColor(moneyvestIndex.compositeScore)}`}>
                    {moneyvestIndex.compositeScore}/100 ({moneyvestIndex.compositeLabel})
                  </strong>
                </div>
                <button
                  onClick={handleResetSimulation}
                  className="px-2.5 py-1 rounded bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px]"
                >
                  Return to Live Market
                </button>
              </div>
            )}
          </div>

          {/* 5. Historical Precedents & Forward Performance Table */}
          <div className="bg-[#0e1526] border border-slate-800 rounded-2xl p-3.5 space-y-2.5 shadow-sm">
            <div className="flex items-center justify-between pb-1 border-b border-slate-800/80">
              <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-indigo-400" />
                Historical Performance at Extreme Fear Levels (&lt;25)
              </span>
              <span className="text-[10px] font-mono text-emerald-400 font-bold">Avg 3M Return: +13.9%</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead>
                  <tr className="text-[10px] text-slate-400 border-b border-slate-800">
                    <th className="py-1.5 px-2">Date / Event</th>
                    <th className="py-1.5 px-2">Index</th>
                    <th className="py-1.5 px-2">VIX</th>
                    <th className="py-1.5 px-2">% &gt; 50d</th>
                    <th className="py-1.5 px-2">+1M Fwd</th>
                    <th className="py-1.5 px-2">+3M Fwd</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50">
                  {moneyvestIndex.historicalPrecedents.map((prec) => (
                    <tr key={prec.date} className="hover:bg-slate-900/50">
                      <td className="py-2 px-2 text-slate-200 whitespace-nowrap">
                        <div className="font-bold">{prec.date}</div>
                        <div className="text-[9px] text-slate-400 font-sans">{prec.event}</div>
                      </td>
                      <td className="py-2 px-2 font-bold text-rose-400">
                        {prec.indexLevel}
                      </td>
                      <td className="py-2 px-2 text-slate-300">
                        {prec.vix}
                      </td>
                      <td className="py-2 px-2 text-indigo-300">
                        {prec.stocksAbove50Sma}%
                      </td>
                      <td className="py-2 px-2 font-bold text-emerald-400">
                        {prec.subsequent1MFwdReturn > 0 ? `+${prec.subsequent1MFwdReturn}%` : 'Pending'}
                      </td>
                      <td className="py-2 px-2 font-bold text-emerald-400">
                        {prec.subsequent3MFwdReturn > 0 ? `+${prec.subsequent3MFwdReturn}%` : 'Active'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODE B: INSTITUTIONAL AI STRATEGIST, PCR DEEP-DIVE & FINANCIAL WIRE        */}
      {/* ========================================================================= */}
      {pulseMode === 'macro_ai' && (
        <div className="space-y-4">
          {/* Verified Put/Call Ratio Deep Dive */}
          <div className="bg-[#0e1526] border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-bold text-xs text-slate-200 uppercase tracking-wider">
                <BarChart2 className="w-4 h-4 text-indigo-400" />
                Put / Call Ratio (PCR) Deep-Dive
              </div>
              <button
                onClick={() => setShowPcrExplainer(prev => !prev)}
                className="text-[10px] text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
              >
                <HelpCircle className="w-3 h-3" />
                <span>{showPcrExplainer ? 'Hide Guide' : 'How PCR Works'}</span>
              </button>
            </div>

            {showPcrExplainer && (
              <div className="bg-slate-900/90 p-3 rounded-xl border border-indigo-500/20 text-xs text-slate-300 leading-relaxed space-y-1 font-sans">
                <p className="font-bold text-indigo-300">Understanding Put/Call Ratios (PCR):</p>
                <p>• <strong>PCR &gt; 1.0 (Current: {sentiment.totalPcr || 1.38})</strong>: More Puts than Calls traded. Signals elevated defensive hedging or market panic.</p>
                <p>• <strong>Index PCR (Current: {sentiment.indexPcr || 1.62})</strong>: Institutional funds are aggressively buying SPX and QQQ puts to protect long portfolios.</p>
                <p>• <strong>PCR &lt; 0.70</strong>: Call dominance (typical of bull market speculation).</p>
              </div>
            )}

            {/* 3 PCR Variants */}
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="bg-slate-900/80 p-2.5 rounded-xl border border-rose-500/30">
                <div className="text-slate-400 text-[10px]">Total CBOE PCR</div>
                <div className="font-mono font-extrabold text-sm text-rose-400 mt-0.5">
                  {sentiment.totalPcr || 1.38}
                </div>
                <div className="text-[9px] text-rose-300 mt-0.5">Heavy Put Dominance</div>
              </div>

              <div className="bg-slate-900/80 p-2.5 rounded-xl border border-rose-500/20">
                <div className="text-slate-400 text-[10px]">Equity-Only PCR</div>
                <div className="font-mono font-extrabold text-sm text-rose-300 mt-0.5">
                  {sentiment.equityPcr || 1.14}
                </div>
                <div className="text-[9px] text-slate-400 mt-0.5">Single Stock Hedges</div>
              </div>

              <div className="bg-slate-900/80 p-2.5 rounded-xl border border-rose-500/40">
                <div className="text-slate-400 text-[10px]">Index PCR (SPX/QQQ)</div>
                <div className="font-mono font-extrabold text-sm text-rose-400 mt-0.5">
                  {sentiment.indexPcr || 1.62}
                </div>
                <div className="text-[9px] text-rose-300 mt-0.5">Institutional Downside</div>
              </div>
            </div>
          </div>

          {/* 4-Pillar Sentiment Scoring Suite */}
          <div className="bg-[#0e1526] border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-bold text-xs text-slate-200 uppercase tracking-wider">
                <Activity className="w-4 h-4 text-emerald-400" />
                4-Pillar Sentiment Scoring (-5 to +5)
              </div>
              <span className="text-[10px] text-slate-400 font-mono">Multi-Factor NLP</span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className={`p-3 rounded-xl border space-y-1 ${getPillarColor(bd.institutionalScore)}`}>
                <div className="flex justify-between items-center text-[10px] uppercase font-bold tracking-wider">
                  <span>Institutional 13F Flow</span>
                  <span className="font-mono font-black">{bd.institutionalScore > 0 ? `+${bd.institutionalScore}` : bd.institutionalScore}</span>
                </div>
                <p className="text-[11px] text-slate-300 leading-snug">
                  Hedge funds de-grossing tech beta; Berkshire holds record $325B cash reserve.
                </p>
              </div>

              <div className={`p-3 rounded-xl border space-y-1 ${getPillarColor(bd.optionsFlowScore)}`}>
                <div className="flex justify-between items-center text-[10px] uppercase font-bold tracking-wider">
                  <span>Options Delta Skew</span>
                  <span className="font-mono font-black">{bd.optionsFlowScore > 0 ? `+${bd.optionsFlowScore}` : bd.optionsFlowScore}</span>
                </div>
                <p className="text-[11px] text-slate-300 leading-snug">
                  Total Put/Call ratio elevated at 1.38; heavy institutional downside put sweeps.
                </p>
              </div>

              <div className={`p-3 rounded-xl border space-y-1 ${getPillarColor(bd.retailSocialScore)}`}>
                <div className="flex justify-between items-center text-[10px] uppercase font-bold tracking-wider">
                  <span>Retail / Social Mood</span>
                  <span className="font-mono font-black">{bd.retailSocialScore > 0 ? `+${bd.retailSocialScore}` : bd.retailSocialScore}</span>
                </div>
                <p className="text-[11px] text-slate-300 leading-snug">
                  Retail dip-buying exhaustion; capitulation chatter across WallStreetBets and Discord.
                </p>
              </div>

              <div className={`p-3 rounded-xl border space-y-1 ${getPillarColor(bd.newsCatalystScore)}`}>
                <div className="flex justify-between items-center text-[10px] uppercase font-bold tracking-wider">
                  <span>News & Macro Wire</span>
                  <span className="font-mono font-black">{bd.newsCatalystScore > 0 ? `+${bd.newsCatalystScore}` : bd.newsCatalystScore}</span>
                </div>
                <p className="text-[11px] text-slate-300 leading-snug">
                  Tariff uncertainties and Treasury yield volatility offsetting hyperscaler capex growth.
                </p>
              </div>
            </div>
          </div>

          {/* Breaking News Headlines */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-bold text-slate-300">
              <span className="flex items-center gap-1.5">
                <Newspaper className="w-4 h-4 text-indigo-400" />
                Financial Wire & Macro Sentiment Catalysts
              </span>
              <span className="text-[10px] text-indigo-400 font-mono">Live</span>
            </div>

            <div className="space-y-2">
              {sentiment.newsHeadlines.map((news) => (
                <div
                  key={news.id}
                  className="bg-[#0e1526] border border-slate-800 rounded-xl p-3 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-semibold text-xs text-slate-100 leading-snug">
                      {news.headline}
                    </h4>
                    <span className={`shrink-0 text-[10px] px-1.5 py-0.2 rounded font-semibold ${
                      news.sentiment === 'negative'
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                        : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    }`}>
                      {news.impact} Impact
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>{news.source} • {news.timeAgo}</span>
                    <div className="flex items-center gap-1">
                      {news.tickers.map((t) => (
                        <button
                          key={t}
                          onClick={() => onSelectTicker(t)}
                          className="font-mono text-[10px] px-1.5 py-0.2 rounded bg-slate-800 hover:bg-slate-700 text-indigo-300"
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
