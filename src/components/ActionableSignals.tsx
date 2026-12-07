import React, { useState } from 'react';
import { PriceAlert } from '../types/market';
import { LiveTradeSignal } from '../utils/signalEngine';
import { formatCurrency, formatPercent } from '../utils/formatters';
import {
  Sparkles,
  Target,
  ShieldAlert,
  TrendingUp,
  CheckCircle2,
  BellPlus,
  BellRing,
  ChevronRight,
} from 'lucide-react';

interface ActionableSignalsProps {
  signals: LiveTradeSignal[];
  alerts: PriceAlert[];
  targetCurrency: 'USD' | 'KRW';
  krwUsdRate: number;
  onSelectTicker: (symbol: string) => void;
  onArmAlert: (signal: LiveTradeSignal, mode: 'trigger' | 'stop') => void;
}

export const ActionableSignals: React.FC<ActionableSignalsProps> = ({
  signals,
  alerts,
  targetCurrency,
  krwUsdRate,
  onSelectTicker,
  onArmAlert,
}) => {
  const [filter, setFilter] = useState<'all' | 'bullish' | 'bearish' | 'near'>('all');

  const filtered = signals.filter((sig) => {
    if (filter === 'bullish') return sig.bias === 'BULLISH';
    if (filter === 'bearish') return sig.bias === 'BEARISH';
    if (filter === 'near') {
      return (
        sig.status === 'AT TRIGGER' ||
        sig.status === 'IN ENTRY ZONE' ||
        Math.abs(sig.distanceToTriggerPct) <= 3.0
      );
    }
    return true;
  });

  const getStatusStyle = (status: LiveTradeSignal['status']) => {
    switch (status) {
      case 'AT TRIGGER':
        return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50';
      case 'IN ENTRY ZONE':
        return 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40';
      case 'NEAR TARGET':
        return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
      case 'INVALIDATED':
        return 'bg-rose-500/20 text-rose-300 border-rose-500/40';
      default:
        return 'bg-slate-800 text-slate-300 border-slate-700';
    }
  };

  const isAlertArmed = (symbol: string, targetPrice: number) =>
    alerts.some(
      (a) =>
        a.symbol === symbol &&
        a.active &&
        !a.triggered &&
        Math.abs(a.targetPrice - targetPrice) / Math.max(1, targetPrice) < 0.005
    );

  return (
    <div className="space-y-3">
      {/* Header Explainer */}
      <div className="bg-[#0e1526] border border-slate-800 rounded-2xl p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-indigo-500/20 text-indigo-400">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-xs text-slate-100 uppercase tracking-wider">
                Live Signal &amp; Alert Engine
              </h3>
              <p className="text-[11px] text-slate-400">
                Real-time trade levels computed from live spot, options PCR &amp; Congress flow — tap any level to arm a live push alert.
              </p>
            </div>
          </div>
          <span className="shrink-0 text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold">
            {signals.length} Active
          </span>
        </div>

        {/* Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
          {[
            { id: 'all', label: `All (${signals.length})` },
            { id: 'near', label: 'Actionable Zone' },
            { id: 'bullish', label: 'Bullish Reclaim' },
            { id: 'bearish', label: 'Hedge / Bearish' },
          ].map((btn) => (
            <button
              key={btn.id}
              onClick={() => setFilter(btn.id as typeof filter)}
              className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                filter === btn.id
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* Signal Cards */}
      <div className="space-y-2.5">
        {filtered.map((sig) => {
          const isBull = sig.bias === 'BULLISH';
          const triggerArmed = isAlertArmed(sig.ticker, sig.triggerPrice);
          const stopArmed = isAlertArmed(sig.ticker, sig.stopPrice);

          return (
            <div
              key={sig.id}
              className="bg-[#0e1526] border border-slate-800 hover:border-slate-700 rounded-2xl p-3.5 transition-all shadow-sm shadow-black/40 space-y-2.5"
            >
              {/* Top Row */}
              <div
                onClick={() => onSelectTicker(sig.ticker)}
                className="flex items-start justify-between gap-2 cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-mono font-bold text-sm text-slate-100 flex items-center gap-0.5">
                      {sig.ticker}
                      <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                        isBull
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                          : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                      }`}
                    >
                      {sig.bias} • {sig.setupType}
                    </span>
                    <span
                      className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border ${getStatusStyle(
                        sig.status
                      )}`}
                    >
                      {sig.status}
                    </span>
                  </div>
                  <h4 className="font-bold text-xs text-slate-200 mt-1 leading-snug">
                    {sig.title}
                  </h4>
                </div>

                {/* Live Price + Score */}
                <div className="text-right shrink-0">
                  <div className="font-mono font-extrabold text-sm text-slate-100">
                    {formatCurrency(sig.currentPrice, sig.currency, targetCurrency, krwUsdRate)}
                  </div>
                  <div className="flex items-center justify-end gap-1.5 text-[10px] font-mono mt-0.5">
                    <span className={sig.change1D >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                      {formatPercent(sig.change1D)}
                    </span>
                    <span className="text-slate-600">•</span>
                    <span className="text-indigo-300 font-bold">{sig.score}/100</span>
                  </div>
                </div>
              </div>

              {/* Price Ladder Bar (Invalidation -> Spot -> Trigger -> Target) */}
              <div className="bg-slate-950/60 p-2 rounded-xl border border-slate-800/80 space-y-1.5">
                <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                  <span>
                    Risk:{' '}
                    <strong className="text-rose-300">
                      {formatCurrency(sig.stopPrice, sig.currency, targetCurrency, krwUsdRate)}
                    </strong>
                  </span>
                  <span>
                    Trigger ({sig.distanceToTriggerPct >= 0 ? `+${sig.distanceToTriggerPct}%` : `${sig.distanceToTriggerPct}%`}):{' '}
                    <strong className="text-indigo-300">
                      {formatCurrency(sig.triggerPrice, sig.currency, targetCurrency, krwUsdRate)}
                    </strong>
                  </span>
                  <span>
                    Target:{' '}
                    <strong className="text-emerald-300">
                      {formatCurrency(sig.targetPrice, sig.currency, targetCurrency, krwUsdRate)}
                    </strong>
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden relative">
                  <div
                    className={`h-full rounded-full transition-all ${
                      isBull
                        ? 'bg-gradient-to-r from-rose-500 via-indigo-400 to-emerald-400'
                        : 'bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500'
                    }`}
                    style={{ width: `${sig.ladderProgressPct}%` }}
                  />
                </div>
              </div>

              {/* Catalyst */}
              <p className="text-[11px] text-slate-300 leading-relaxed">
                {sig.catalyst}
              </p>

              {/* Aligned Pillars */}
              <div className="flex flex-wrap gap-1">
                {sig.pillarsAligned.map((pillar, i) => (
                  <span
                    key={i}
                    className="text-[10px] px-2 py-0.5 rounded-md bg-slate-900 text-slate-300 border border-slate-800 flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-2.5 h-2.5 text-emerald-400 shrink-0" />
                    <span>{pillar}</span>
                  </span>
                ))}
              </div>

              {/* 1-Tap Signal -> Alert Action Row */}
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/70">
                <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
                  <Target className="w-3 h-3 text-indigo-400" />
                  <span>{sig.timeHorizon}</span>
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => onArmAlert(sig, 'stop')}
                    disabled={stopArmed}
                    className={`px-2 py-1 rounded-lg text-[10px] font-mono font-bold border flex items-center gap-1 transition-all ${
                      stopArmed
                        ? 'bg-emerald-950/40 text-emerald-300 border-emerald-700/50 cursor-default'
                        : 'bg-rose-950/30 hover:bg-rose-950/60 text-rose-300 border-rose-700/50 active:scale-95'
                    }`}
                  >
                    <ShieldAlert className="w-3 h-3" />
                    <span>{stopArmed ? 'Stop Armed' : 'Arm Stop'}</span>
                  </button>

                  <button
                    onClick={() => onArmAlert(sig, 'trigger')}
                    disabled={triggerArmed}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold border flex items-center gap-1 transition-all ${
                      triggerArmed
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 cursor-default'
                        : 'bg-indigo-600 hover:bg-indigo-500 text-white border-indigo-500 active:scale-95'
                    }`}
                  >
                    {triggerArmed ? (
                      <>
                        <BellRing className="w-3 h-3" />
                        <span>Trigger Armed</span>
                      </>
                    ) : (
                      <>
                        <BellPlus className="w-3 h-3" />
                        <span>Arm Trigger</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
