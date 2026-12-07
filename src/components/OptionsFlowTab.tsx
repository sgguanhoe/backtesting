import React, { useState } from 'react';
import { OptionFlowItem, StockOptionsSummary } from '../types/market';
import { formatCurrency, formatPercent } from '../utils/formatters';
import {
  Zap,
  TrendingUp,
  TrendingDown,
  Layers,
  Flame,
  Clock,
  ChevronDown,
  ChevronUp,
  Award,
  Sparkles,
  ShieldAlert,
  SlidersHorizontal,
  Activity
} from 'lucide-react';

interface OptionsFlowTabProps {
  flows: OptionFlowItem[];
  summaries: StockOptionsSummary[];
  targetCurrency: 'USD' | 'KRW';
  krwUsdRate: number;
  onSelectTicker: (symbol: string) => void;
}

export const OptionsFlowTab: React.FC<OptionsFlowTabProps> = ({
  flows,
  summaries,
  targetCurrency,
  krwUsdRate,
  onSelectTicker,
}) => {
  const [viewMode, setViewMode] = useState<'grouped' | 'prints'>('grouped');
  const [filterScore, setFilterScore] = useState<'all' | 'high_alpha' | 'bullish' | 'bearish'>('all');
  const [expandedTicker, setExpandedTicker] = useState<string | null>(null);

  const filteredSummaries = summaries.filter((s) => {
    if (filterScore === 'high_alpha') return s.alphaScore >= 85;
    if (filterScore === 'bullish') return s.verdict.includes('BUY') || s.verdict.includes('BULLISH');
    if (filterScore === 'bearish') return s.verdict.includes('BEARISH') || s.verdict.includes('HEDGED');
    return true;
  });

  const totalPremium = flows.reduce((sum, f) => sum + f.premiumUsd, 0);
  const callPremium = flows.filter(f => f.type === 'CALL').reduce((sum, f) => sum + f.premiumUsd, 0);
  const callDominance = Math.round((callPremium / totalPremium) * 100);

  const toggleExpand = (ticker: string) => {
    setExpandedTicker(prev => prev === ticker ? null : ticker);
  };

  const getVerdictBadge = (verdict: StockOptionsSummary['verdict']) => {
    if (verdict === 'STRONG CONVICTION BUY') {
      return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
    }
    if (verdict === 'BULLISH ACCUMULATION') {
      return 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40';
    }
    if (verdict === 'NEUTRAL / HEDGED') {
      return 'bg-slate-800 text-slate-300 border-slate-700';
    }
    return 'bg-rose-500/20 text-rose-300 border-rose-500/40';
  };

  return (
    <div className="space-y-3.5 pb-20">
      {/* Top Options Barometer */}
      <div className="grid grid-cols-3 gap-2">
        <div className="bg-[#0e1526] border border-slate-800 p-2.5 rounded-xl">
          <div className="text-[10px] text-slate-400 font-medium">1D Net Premium</div>
          <div className="font-mono font-bold text-sm text-slate-100 mt-0.5">
            ${(totalPremium / 1000000).toFixed(1)}M
          </div>
        </div>

        <div className="bg-[#0e1526] border border-slate-800 p-2.5 rounded-xl">
          <div className="text-[10px] text-slate-400 font-medium">Call Dominance</div>
          <div className="font-mono font-bold text-sm text-emerald-400 mt-0.5 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" />
            {callDominance}% Calls
          </div>
        </div>

        <div className="bg-[#0e1526] border border-slate-800 p-2.5 rounded-xl">
          <div className="text-[10px] text-slate-400 font-medium">Top Alpha Score</div>
          <div className="font-mono font-bold text-sm text-emerald-400 mt-0.5">
            NVDA 94 / SKH 92
          </div>
        </div>
      </div>

      {/* View Mode Toggle: Smart Grouped vs Individual Prints */}
      <div className="flex bg-[#0e1526] p-1 rounded-xl border border-slate-800">
        <button
          onClick={() => setViewMode('grouped')}
          className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
            viewMode === 'grouped'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Smart Grouped (1D & 1W + Scores)
        </button>

        <button
          onClick={() => setViewMode('prints')}
          className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
            viewMode === 'prints'
              ? 'bg-slate-800 text-slate-100 shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Live Whale Prints ({flows.length})
        </button>
      </div>

      {/* --- MODE 1: SMART GROUPED VIEW (1D & 1W + PROPRIETARY SCORING) --- */}
      {viewMode === 'grouped' && (
        <div className="space-y-3">
          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {[
              { id: 'all', label: 'All Tracked Stocks' },
              { id: 'high_alpha', label: '⭐ High Alpha Score (>85)' },
              { id: 'bullish', label: 'Bullish Flow' },
              { id: 'bearish', label: 'Bearish / Hedged' },
            ].map((btn) => (
              <button
                key={btn.id}
                onClick={() => setFilterScore(btn.id as any)}
                className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  filterScore === btn.id
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-[#0e1526] text-slate-400 hover:text-slate-200 border border-slate-800'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          {/* Grouped Stock Summaries */}
          <div className="space-y-3">
            {filteredSummaries.map((item) => {
              const isExpanded = expandedTicker === item.ticker;
              const isSKHynix = item.ticker === '000660.KS';
              const totalCallsPuts = (item.callVolume1D + item.putVolume1D) || 1;
              const callRatioPct = Math.round((item.callVolume1D / totalCallsPuts) * 100);

              return (
                <div
                  key={item.ticker}
                  className="bg-[#0e1526] border border-slate-800/90 rounded-2xl p-3.5 shadow-sm space-y-3 transition-all"
                >
                  {/* Top Bar: Symbol, Price, Alpha Score */}
                  <div className="flex items-start justify-between gap-2">
                    <div
                      onClick={() => onSelectTicker(item.ticker)}
                      className="cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-base text-slate-100 tracking-tight">
                          {item.ticker}
                        </span>
                        {isSKHynix && (
                          <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                            KOSPI HBM
                          </span>
                        )}
                        <span className="text-xs text-slate-400">
                          {item.name}
                        </span>
                      </div>
                      <div className="flex items-baseline gap-2 mt-1 font-mono text-xs">
                        <span className="font-bold text-slate-200">
                          {item.ticker === '000660.KS' || item.ticker === '005930.KS'
                            ? `₩${item.price.toLocaleString()}`
                            : `$${item.price.toFixed(2)}`}
                        </span>
                        <span className={item.change1D >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                          {formatPercent(item.change1D)} (1D)
                        </span>
                        <span className="text-slate-400">
                          • {formatPercent(item.change1W)} (1W)
                        </span>
                      </div>
                    </div>

                    {/* Scores */}
                    <div className="text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {item.directionalScore !== undefined && (
                          <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border ${
                            item.directionalScore >= 3 ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' :
                            item.directionalScore >= 1 ? 'bg-emerald-950/40 text-emerald-300 border-emerald-700/40' :
                            item.directionalScore === 0 ? 'bg-slate-800 text-slate-300 border-slate-700' :
                            item.directionalScore >= -3 ? 'bg-rose-950/40 text-rose-300 border-rose-700/40' :
                            'bg-rose-600/25 text-rose-200 border-rose-500/50'
                          }`}>
                            {item.directionalScore > 0 ? `+${item.directionalScore}` : item.directionalScore}
                          </span>
                        )}
                        <span className="font-mono font-black text-sm text-slate-100">
                          {item.alphaScore}<span className="text-[10px] text-slate-400">/100</span>
                        </span>
                      </div>
                      <div className="text-[9px] text-slate-400 uppercase font-semibold">
                        Rating & Alpha
                      </div>
                    </div>
                  </div>

                  {/* Verdict & Trend banner */}
                  <div className="flex items-center justify-between">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${getVerdictBadge(item.verdict)}`}>
                      {item.directionalVerdict || item.verdict}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">
                      Flow Trend: <strong className="text-indigo-300">{item.flowTrend}</strong>
                    </span>
                  </div>

                  {/* 1D vs 1W Grid Metrics */}
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {/* 1D Full Data */}
                    <div className="bg-slate-900/80 p-2.5 rounded-xl border border-slate-800/80 space-y-1.5">
                      <div className="flex justify-between items-center text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                        <span>1D Options Flow</span>
                        <span className="font-mono text-emerald-400">{callRatioPct}% Calls</span>
                      </div>
                      {/* Mini bar */}
                      <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden flex">
                        <div className="bg-emerald-400 h-full" style={{ width: `${callRatioPct}%` }} />
                        <div className="bg-rose-400 h-full" style={{ width: `${100 - callRatioPct}%` }} />
                      </div>
                      <div className="flex justify-between font-mono text-[11px] pt-0.5">
                        <span className="text-slate-400">Net Premium:</span>
                        <span className={`font-bold ${item.netPremiumFlow1D >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {item.netPremiumFlow1D >= 0 ? '+' : ''}${(item.netPremiumFlow1D / 1000000).toFixed(1)}M
                        </span>
                      </div>
                      <div className="flex justify-between font-mono text-[10px] text-slate-400">
                        <span>P/C Ratio: {item.pcr}</span>
                        <span>{item.whaleCount} Whales</span>
                      </div>
                    </div>

                    {/* 1W Cumulative Movement & Flow */}
                    <div className="bg-slate-900/80 p-2.5 rounded-xl border border-slate-800/80 space-y-1.5">
                      <div className="flex justify-between items-center text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                        <span>1W Cumulative</span>
                        <span className={`font-mono font-bold ${item.change1W >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {formatPercent(item.change1W)}
                        </span>
                      </div>
                      <div className="flex justify-between font-mono text-[11px] pt-1">
                        <span className="text-slate-400">1W Net Flow:</span>
                        <span className={`font-bold ${item.cumulativeFlow1W >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {item.cumulativeFlow1W >= 0 ? '+' : ''}${(item.cumulativeFlow1W / 1000000).toFixed(1)}M
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono leading-tight">
                        {item.cumulativeFlow1W >= 0 ? 'Institutional accumulation' : 'Hedge fund put protection'}
                      </div>
                    </div>
                  </div>

                  {/* Expand / Collapse Whale Prints */}
                  {item.recentPrints.length > 0 && (
                    <div>
                      <button
                        onClick={() => toggleExpand(item.ticker)}
                        className="w-full flex items-center justify-between text-[11px] font-semibold text-slate-400 hover:text-slate-200 py-1 pt-1.5 border-t border-slate-800/60"
                      >
                        <span className="flex items-center gap-1 text-indigo-400">
                          <Zap className="w-3 h-3 text-indigo-400" />
                          View {item.recentPrints.length} Recent Whale Orders
                        </span>
                        {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>

                      {isExpanded && (
                        <div className="space-y-1.5 pt-2">
                          {item.recentPrints.map((p) => (
                            <div key={p.id} className="bg-slate-950/60 p-2 rounded-lg border border-slate-800 text-[11px]">
                              <div className="flex justify-between font-mono font-bold">
                                <span className={p.type === 'CALL' ? 'text-emerald-400' : 'text-rose-400'}>
                                  ${p.strike} {p.type} ({p.dte} DTE)
                                </span>
                                <span className="text-slate-200">
                                  ${(p.premiumUsd / 1000000).toFixed(2)}M • {p.volOiRatio}x OI
                                </span>
                              </div>
                              <p className="text-[10px] text-slate-400 mt-1">{p.headline}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* --- MODE 2: LIVE WHALE PRINTS STREAM --- */}
      {viewMode === 'prints' && (
        <div className="space-y-2.5">
          {flows.map((flow) => {
            const isCall = flow.type === 'CALL';
            const isWhale = flow.premiumUsd >= 2000000;

            return (
              <div
                key={flow.id}
                onClick={() => onSelectTicker(flow.ticker)}
                className="bg-[#0e1526] hover:bg-[#121a30] border border-slate-800 hover:border-slate-700 rounded-xl p-3.5 transition-all cursor-pointer shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-base text-slate-100">
                      {flow.ticker}
                    </span>
                    <span
                      className={`font-mono text-xs font-bold px-2 py-0.5 rounded ${
                        isCall
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                      }`}
                    >
                      ${flow.strike} {flow.type}
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
                      {flow.orderType}
                    </span>
                    {isWhale && (
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold flex items-center gap-0.5">
                        <Flame className="w-2.5 h-2.5" /> WHALE
                      </span>
                    )}
                  </div>

                  <div className="text-right">
                    <div className="font-mono font-bold text-sm text-slate-100">
                      ${(flow.premiumUsd / 1000000).toFixed(2)}M
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono">
                      {flow.timestamp}
                    </div>
                  </div>
                </div>

                <div className="mt-2.5 grid grid-cols-4 gap-1.5 bg-slate-900/60 p-2 rounded-lg border border-slate-800/80 text-center text-xs">
                  <div>
                    <div className="text-[10px] text-slate-500">Exp Date</div>
                    <div className="font-mono text-[11px] font-semibold text-slate-300 mt-0.5">
                      {flow.expiration}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500">DTE</div>
                    <div className="font-mono text-[11px] font-semibold text-slate-300 mt-0.5">
                      {flow.dte}d
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500">Vol / OI</div>
                    <div className="font-mono text-[11px] font-bold text-amber-400 mt-0.5">
                      {flow.volOiRatio}x
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500">Implied Vol</div>
                    <div className="font-mono text-[11px] font-semibold text-indigo-300 mt-0.5">
                      {flow.impliedVol}%
                    </div>
                  </div>
                </div>

                <p className="mt-2 text-xs text-slate-300 leading-relaxed">
                  {flow.headline}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
