import React, { useState } from 'react';
import { StockQuote } from '../types/market';
import { formatCurrency, formatPercent } from '../utils/formatters';
import { Layers, Flame, Cpu, Sparkles, TrendingUp, TrendingDown, Gauge } from 'lucide-react';

interface SubSpaceHeatmapProps {
  stocks: StockQuote[];
  targetCurrency: 'USD' | 'KRW';
  krwUsdRate: number;
  onSelectStock: (stock: StockQuote) => void;
}

export type HeatmapTimeframe = '1D' | '1W' | '1M';
export type HeatmapDisplayMode = 'change' | 'score';

export const SubSpaceHeatmap: React.FC<SubSpaceHeatmapProps> = ({
  stocks,
  targetCurrency,
  krwUsdRate,
  onSelectStock,
}) => {
  const [timeframe, setTimeframe] = useState<HeatmapTimeframe>('1D');
  const [displayMode, setDisplayMode] = useState<HeatmapDisplayMode>('change');

  // Groups
  const memoryHbm = stocks.filter(s => s.subSpace === 'Memory & HBM');
  const accelerators = stocks.filter(s => s.subSpace === 'AI Accelerators');
  const foundryTools = stocks.filter(s => s.subSpace === 'Foundry & Tools');
  const hyperscalers = stocks.filter(s => s.subSpace === 'Cloud Hyperscalers');

  const getChange = (s: StockQuote) => {
    if (timeframe === '1W') return s.change1WPercent ?? s.changePercent;
    if (timeframe === '1M') return s.change1MPercent ?? (s.changePercent * 2.5);
    return s.changePercent;
  };

  const getScoreColorClasses = (score: number = 0) => {
    if (score >= 4) return 'bg-emerald-600/35 border-emerald-400/70 text-emerald-200';
    if (score >= 1) return 'bg-emerald-950/35 border-emerald-600/50 text-emerald-300';
    if (score === 0) return 'bg-slate-900/60 border-slate-700/60 text-slate-300';
    if (score >= -3) return 'bg-rose-950/30 border-rose-700/50 text-rose-300';
    return 'bg-rose-600/35 border-rose-500/70 text-rose-200';
  };

  const getColorClasses = (pct: number, score: number = 0) => {
    if (displayMode === 'score') {
      return getScoreColorClasses(score);
    }
    if (pct >= 4.0) return 'bg-emerald-600/35 border-emerald-400/60 text-emerald-200 shadow-sm shadow-emerald-950/50';
    if (pct >= 0.5) return 'bg-emerald-900/30 border-emerald-600/40 text-emerald-300';
    if (pct >= -0.5) return 'bg-slate-900/60 border-slate-700/50 text-slate-300';
    if (pct > -4.0) return 'bg-rose-950/30 border-rose-800/40 text-rose-300';
    return 'bg-rose-600/35 border-rose-500/60 text-rose-200 shadow-sm shadow-rose-950/50';
  };

  const renderStockTile = (s: StockQuote) => {
    const chg = getChange(s);
    const isSKHynix = s.symbol === '000660.KS';
    const score = s.directionalScore ?? 0;
    const scoreSign = score > 0 ? `+${score}` : `${score}`;

    return (
      <button
        key={s.symbol}
        onClick={() => onSelectStock(s)}
        className={`relative flex flex-col justify-between p-1.5 rounded-lg border transition-all active:scale-95 text-left ${getColorClasses(chg, score)}`}
      >
        <div className="flex items-center justify-between w-full">
          <span className="font-mono font-bold text-[11px] tracking-tight leading-tight">
            {s.symbol === '000660.KS' ? 'SK Hynix' : s.symbol === '005930.KS' ? 'Samsung' : s.symbol}
          </span>
          <span className={`text-[8px] font-bold px-1 rounded leading-tight font-mono ${
            score >= 1 ? 'bg-emerald-500/30 text-emerald-200 border border-emerald-500/40' :
            score === 0 ? 'bg-slate-800 text-slate-300' :
            'bg-rose-500/30 text-rose-200 border border-rose-500/40'
          }`}>
            {scoreSign}
          </span>
        </div>

        <div className="flex flex-col w-full mt-1 gap-0.5">
          <span className="text-[9.5px] font-mono text-slate-200 tabular-nums whitespace-nowrap leading-tight">
            {formatCurrency(s.price, s.currency, targetCurrency, krwUsdRate)}
          </span>
          <span className="font-mono font-extrabold text-[10.5px] leading-tight tabular-nums">
            {displayMode === 'score' ? scoreSign : formatPercent(chg)}
          </span>
        </div>
      </button>
    );
  };

  return (
    <div className="bg-[#0b1120] border border-slate-800/90 rounded-2xl p-3 shadow-lg shadow-black/40">
      {/* Heatmap Header */}
      <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-slate-800/60">
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <h3 className="font-bold text-xs text-slate-200 uppercase tracking-wider flex items-center gap-1">
            <Layers className="w-3.5 h-3.5 text-indigo-400" />
            Sub-Space Heatmap
            <span className="text-[9px] px-1.5 py-0.2 rounded bg-indigo-500/20 text-indigo-300 font-mono">
              Live Quotes
            </span>
          </h3>
        </div>

        {/* Display Mode toggle & Timeframe pill toggle */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setDisplayMode(prev => prev === 'change' ? 'score' : 'change')}
            className={`px-1.5 py-0.5 text-[9px] font-mono font-bold rounded border transition-all ${
              displayMode === 'score'
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                : 'bg-slate-900 text-slate-400 border-slate-800'
            }`}
            title="Toggle between Price % Change and Score (-5 to +5)"
          >
            {displayMode === 'score' ? 'Score [-5..+5]' : '% Change'}
          </button>

          <div className="flex items-center bg-slate-900 p-0.5 rounded-lg border border-slate-800">
            {(['1D', '1W', '1M'] as HeatmapTimeframe[]).map((tf) => (
              <button
                key={tf}
                onClick={() => setTimeframe(tf)}
                className={`px-2 py-0.5 text-[10px] font-mono font-bold rounded-md transition-all ${
                  timeframe === tf
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Grid of Sub-Spaces without vertical overflow */}
      <div className="grid grid-cols-2 gap-2 text-xs">
        {/* Sub-Space 1: Memory & HBM */}
        <div className="space-y-1 bg-slate-950/40 p-2 rounded-xl border border-emerald-500/20">
          <div className="flex items-center justify-between text-[10px] font-bold text-emerald-400">
            <span className="flex items-center gap-1">
              <Cpu className="w-3 h-3 text-emerald-400" />
              Memory & HBM (KOSPI)
            </span>
            <span className="text-[9px] text-slate-400">Bottleneck</span>
          </div>
          <div className="grid grid-cols-3 gap-1">
            {memoryHbm.map(s => renderStockTile(s))}
          </div>
        </div>

        {/* Sub-Space 2: AI Accelerators */}
        <div className="space-y-1 bg-slate-950/40 p-2 rounded-xl border border-indigo-500/20">
          <div className="flex items-center justify-between text-[10px] font-bold text-indigo-300">
            <span className="flex items-center gap-1">
              <Flame className="w-3 h-3 text-amber-400" />
              AI Accelerators & ASIC
            </span>
            <span className="text-[9px] text-slate-400">Compute</span>
          </div>
          <div className="grid grid-cols-3 gap-1">
            {accelerators.map(s => renderStockTile(s))}
          </div>
        </div>

        {/* Sub-Space 3: Foundry & Tools */}
        <div className="space-y-1 bg-slate-950/40 p-2 rounded-xl border border-slate-800">
          <div className="flex items-center justify-between text-[10px] font-bold text-slate-300">
            <span>Foundry & EUV Tools</span>
            <span className="text-[9px] text-slate-400">Fabrication</span>
          </div>
          <div className="grid grid-cols-2 gap-1">
            {foundryTools.map(s => renderStockTile(s))}
          </div>
        </div>

        {/* Sub-Space 4: Cloud Hyperscalers (Mag 7) */}
        <div className="space-y-1 bg-slate-950/40 p-2 rounded-xl border border-slate-800">
          <div className="flex items-center justify-between text-[10px] font-bold text-slate-300">
            <span>Mag 7 Hyperscalers</span>
            <span className="text-[9px] text-slate-400">AI Buyers</span>
          </div>
          <div className="grid grid-cols-3 gap-1">
            {hyperscalers.slice(0, 6).map(s => renderStockTile(s))}
          </div>
        </div>
      </div>
    </div>
  );
};
