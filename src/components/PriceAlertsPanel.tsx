import React, { useState } from 'react';
import { StockQuote, PriceAlert } from '../types/market';
import { formatCurrency, formatPercent } from '../utils/formatters';
import {
  Bell,
  BellRing,
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  Sparkles,
  Zap,
  Sliders,
  ChevronRight,
  X,
  Volume2,
  Landmark,
  Briefcase
} from 'lucide-react';

interface PriceAlertsPanelProps {
  alerts: PriceAlert[];
  watchlist: string[];
  stocks: StockQuote[];
  targetCurrency: 'USD' | 'KRW';
  krwUsdRate: number;
  onAddAlert: (newAlert: Omit<PriceAlert, 'id' | 'createdAt' | 'triggered'>) => void;
  onDeleteAlert: (id: string) => void;
  onToggleActive: (id: string) => void;
  onResetAlert: (id: string) => void;
  onSelectStock: (stock: StockQuote) => void;
  onTestPushNotification: () => void;
  onTriggerSmartMoneyAlert?: (customAlert?: any) => void;
  onNavigateTab?: (tab: 'markets' | 'smart_money' | 'options' | 'ai_pulse') => void;
  preselectedSymbol?: string | null;
  onClearPreselected?: () => void;
}

export const PriceAlertsPanel: React.FC<PriceAlertsPanelProps> = ({
  alerts,
  watchlist,
  stocks,
  targetCurrency,
  krwUsdRate,
  onAddAlert,
  onDeleteAlert,
  onToggleActive,
  onResetAlert,
  onSelectStock,
  onTestPushNotification,
  onTriggerSmartMoneyAlert,
  onNavigateTab,
  preselectedSymbol,
  onClearPreselected,
}) => {
  const [isCreating, setIsCreating] = useState(false);

  // Watchlisted stock items
  const watchlistedStocks = stocks.filter(s => watchlist.includes(s.symbol));
  // Default to first watchlisted stock or NVDA
  const defaultSymbol = watchlistedStocks.length > 0 ? watchlistedStocks[0].symbol : (stocks[0]?.symbol || 'NVDA');

  const [selectedSymbol, setSelectedSymbol] = useState(preselectedSymbol || defaultSymbol);
  const currentStock = stocks.find(s => s.symbol === selectedSymbol) || stocks[0];

  const [condition, setCondition] = useState<'ABOVE' | 'BELOW'>('ABOVE');
  const [targetPriceInput, setTargetPriceInput] = useState<string>(
    currentStock ? (currentStock.price * 1.03).toFixed(currentStock.currency === 'KRW' ? 0 : 2) : '100'
  );
  const [alertNote, setAlertNote] = useState('');

  React.useEffect(() => {
    if (!preselectedSymbol) return;
    const target = stocks.find(s => s.symbol === preselectedSymbol);
    if (target) {
      setSelectedSymbol(preselectedSymbol);
      setCondition('ABOVE');
      setTargetPriceInput((target.price * 1.03).toFixed(target.currency === 'KRW' ? 0 : 2));
      setIsCreating(true);
    }
    onClearPreselected?.();
  }, [preselectedSymbol, stocks, onClearPreselected]);

  // When selected symbol changes, pre-fill with a reasonable target (+3%)
  const handleSymbolChange = (sym: string) => {
    setSelectedSymbol(sym);
    const target = stocks.find(s => s.symbol === sym);
    if (target) {
      const suggested = condition === 'ABOVE' ? target.price * 1.03 : target.price * 0.97;
      setTargetPriceInput(suggested.toFixed(target.currency === 'KRW' ? 0 : 2));
    }
  };

  // Quick delta helpers (+2%, +5%, -2%, -5%)
  const applyQuickDelta = (deltaPercent: number) => {
    if (!currentStock) return;
    const newPrice = currentStock.price * (1 + deltaPercent / 100);
    setCondition(deltaPercent >= 0 ? 'ABOVE' : 'BELOW');
    setTargetPriceInput(newPrice.toFixed(currentStock.currency === 'KRW' ? 0 : 2));
  };

  const handleSaveAlert = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(targetPriceInput);
    if (isNaN(num) || num <= 0 || !currentStock) return;

    onAddAlert({
      symbol: currentStock.symbol,
      stockName: currentStock.name,
      targetPrice: num,
      condition,
      currency: currentStock.currency,
      initialPrice: currentStock.price,
      note: alertNote.trim() || (condition === 'ABOVE' ? 'Take-Profit / Breakout Level' : 'Dip-Buy Floor Level'),
      active: true,
    });

    setIsCreating(false);
    setAlertNote('');
  };

  const triggeredAlerts = alerts.filter(a => a.triggered);
  const activeAlerts = alerts.filter(a => a.active && !a.triggered);
  const pausedAlerts = alerts.filter(a => !a.active && !a.triggered);

  return (
    <div className="space-y-3.5">
      {/* 1. Push-Notification System Header Card */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-indigo-500/30 rounded-2xl p-3.5 shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 w-36 h-36 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />
        
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600/30 border border-indigo-500/50 flex items-center justify-center text-indigo-400">
              <BellRing className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm text-slate-100 flex items-center gap-1.5">
                  Watchlist Price Triggers
                </h3>
                <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  PUSH LIVE
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Real-time price thresholds monitored against live market quotes
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={onTestPushNotification}
              className="px-2.5 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 active:scale-95 border border-indigo-500/40 text-[10px] font-bold text-indigo-300 flex items-center gap-1 transition-all"
              title="Test Price Trigger Push"
            >
              <Volume2 className="w-3 h-3" />
              <span>Test Price</span>
            </button>
            {onTriggerSmartMoneyAlert && (
              <button
                onClick={() => onTriggerSmartMoneyAlert()}
                className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 active:scale-95 border border-amber-500/40 text-[10px] font-bold text-amber-300 flex items-center gap-1 transition-all shadow-sm"
                title="Test Smart Money Watchlist Push Notification"
              >
                <Landmark className="w-3 h-3 text-amber-400" />
                <span>Test Smart Money</span>
              </button>
            )}
            <button
              onClick={() => setIsCreating(prev => !prev)}
              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-xs font-bold text-white shadow-md shadow-indigo-900/40 flex items-center gap-1 transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Trigger</span>
            </button>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-slate-800/80 text-center">
          <div className="bg-slate-950/50 p-2 rounded-xl border border-slate-800/70">
            <div className="text-[10px] text-slate-400 font-medium">Active Triggers</div>
            <div className="text-base font-mono font-extrabold text-indigo-300 mt-0.5">
              {activeAlerts.length}
            </div>
          </div>
          <div className="bg-slate-950/50 p-2 rounded-xl border border-slate-800/70">
            <div className="text-[10px] text-slate-400 font-medium">Triggered Fired</div>
            <div className={`text-base font-mono font-extrabold mt-0.5 ${triggeredAlerts.length > 0 ? 'text-rose-400' : 'text-slate-400'}`}>
              {triggeredAlerts.length}
            </div>
          </div>
          <div className="bg-slate-950/50 p-2 rounded-xl border border-slate-800/70">
            <div className="text-[10px] text-slate-400 font-medium">In Watchlist</div>
            <div className="text-base font-mono font-extrabold text-amber-300 mt-0.5">
              {watchlist.length} Tickers
            </div>
          </div>
        </div>
      </div>

      {/* 1b. SMART MONEY WATCHLIST ALERT RADAR */}
      <div className="bg-gradient-to-r from-amber-950/30 via-[#0e1628] to-slate-900 border border-amber-500/40 rounded-2xl p-3.5 space-y-2.5 shadow-md">
        <div className="flex items-center justify-between pb-1.5 border-b border-slate-800/80">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-300">
              <Landmark className="w-3.5 h-3.5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-xs text-slate-100 tracking-tight">
                  Smart Money Watchlist Radar
                </span>
                <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold">
                  AUTOPUSH ON
                </span>
              </div>
              <p className="text-[10px] text-slate-400 font-mono">
                Congressional disclosures & 13F whale trades on your watchlist
              </p>
            </div>
          </div>

          {onNavigateTab && (
            <button
              onClick={() => onNavigateTab('smart_money')}
              className="text-[10px] text-amber-300 hover:text-amber-200 font-bold flex items-center gap-0.5 transition-colors font-mono"
            >
              <span>Big Money Tab</span>
              <ChevronRight className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Monitored Watchlist Tickers Pills */}
        <div className="flex items-center gap-1.5 flex-wrap text-xs">
          <span className="text-[10px] text-slate-400 font-mono">Monitored:</span>
          {watchlist.map(sym => (
            <span
              key={sym}
              className="px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-700 text-amber-300 font-mono text-[10px] font-bold"
            >
              {sym}
            </span>
          ))}
        </div>

        {/* Smart Money Recent Matches & Quick Push Simulators */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-0.5">
          <div className="bg-slate-950/70 p-2.5 rounded-xl border border-slate-800 flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-amber-300 text-[11px]">Nancy Pelosi (Disclosed)</span>
                <span className="text-[9px] font-mono px-1 rounded bg-amber-500/20 text-amber-300">NVDA</span>
              </div>
              <p className="text-[10px] text-slate-300 mt-0.5">
                $1M - $5M Call Options ($120 Strike LEAPS Dec-2026).
              </p>
            </div>
            {onTriggerSmartMoneyAlert && (
              <button
                onClick={() => onTriggerSmartMoneyAlert({
                  sourceType: 'CONGRESS',
                  sourceName: 'Nancy Pelosi (Speaker Emerita)',
                  symbol: 'NVDA',
                  stockName: 'NVIDIA Corporation',
                  action: 'CALL_PURCHASE',
                  tradeAmount: '$1,000,000 - $5,000,000',
                  rationale: 'Disclosed purchase of 50 Call Options ($120 Strike LEAPS Dec-2026). Major high-beta accumulation on your watchlist stock.'
                })}
                className="shrink-0 text-[10px] font-mono px-2 py-1 rounded bg-amber-600/30 hover:bg-amber-600/50 text-amber-200 border border-amber-500/40 transition-colors font-bold"
              >
                Simulate Push
              </button>
            )}
          </div>

          <div className="bg-slate-950/70 p-2.5 rounded-xl border border-slate-800 flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-indigo-300 text-[11px]">Coatue Management (13F)</span>
                <span className="text-[9px] font-mono px-1 rounded bg-indigo-500/20 text-indigo-300">TSM</span>
              </div>
              <p className="text-[10px] text-slate-300 mt-0.5">
                Increased stake by +34% (+$850M position addition).
              </p>
            </div>
            {onTriggerSmartMoneyAlert && (
              <button
                onClick={() => onTriggerSmartMoneyAlert({
                  sourceType: 'HEDGE_FUND',
                  sourceName: 'Coatue Management (Philippe Laffont)',
                  symbol: 'TSM',
                  stockName: 'Taiwan Semiconductor Manufacturing',
                  action: 'STAKE_INCREASE',
                  tradeAmount: '+$850,000,000 (+$850M)',
                  rationale: '13F filing shows 34% increase in TSMC ADRs. Pure-play AI hardware monopoly conviction on your watchlist.'
                })}
                className="shrink-0 text-[10px] font-mono px-2 py-1 rounded bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-200 border border-indigo-500/40 transition-colors font-bold"
              >
                Simulate Push
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 2. New Trigger Creator Form (Collapsible) */}
      {isCreating && (
        <form
          onSubmit={handleSaveAlert}
          className="bg-[#0e1628] border border-indigo-500/40 rounded-2xl p-4 shadow-xl space-y-3.5 animate-in fade-in slide-in-from-top-2 duration-200"
        >
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              Configure Price Point Trigger
            </span>
            <button
              type="button"
              onClick={() => setIsCreating(false)}
              className="text-slate-400 hover:text-slate-200 p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Select Stock */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">
              Select Watchlist Stock:
            </label>
            <select
              value={selectedSymbol}
              onChange={(e) => handleSymbolChange(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 font-mono focus:border-indigo-500 focus:outline-none"
            >
              {watchlistedStocks.length > 0 ? (
                <optgroup label="Your Watchlist">
                  {watchlistedStocks.map(s => (
                    <option key={s.symbol} value={s.symbol}>
                      {s.symbol} — {s.name} ({formatCurrency(s.price, s.currency, s.currency, krwUsdRate)})
                    </option>
                  ))}
                </optgroup>
              ) : null}
              <optgroup label="All Tracked Tickers">
                {stocks.map(s => (
                  <option key={s.symbol} value={s.symbol}>
                    {s.symbol} — {s.name} ({formatCurrency(s.price, s.currency, s.currency, krwUsdRate)})
                  </option>
                ))}
              </optgroup>
            </select>
            {watchlistedStocks.length === 0 && (
              <p className="text-[10px] text-amber-400/90 mt-1">
                Tip: Star stocks in the list to easily filter your key watchlist items.
              </p>
            )}
          </div>

          {/* Current Price Reference */}
          {currentStock && (
            <div className="flex items-center justify-between bg-slate-950/60 px-3 py-2 rounded-xl border border-slate-800 text-xs">
              <span className="text-slate-400">Current Market Price:</span>
              <span className="font-mono font-bold text-slate-100">
                {formatCurrency(currentStock.price, currentStock.currency, currentStock.currency, krwUsdRate)}
                <span className={`ml-2 text-[10px] ${currentStock.changePercent >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  ({formatPercent(currentStock.changePercent)})
                </span>
              </span>
            </div>
          )}

          {/* Condition: Above vs Below */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">
              Alert Trigger Condition:
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setCondition('ABOVE');
                  if (currentStock) {
                    setTargetPriceInput((currentStock.price * 1.03).toFixed(currentStock.currency === 'KRW' ? 0 : 2));
                  }
                }}
                className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                  condition === 'ABOVE'
                    ? 'bg-emerald-600/30 border-emerald-500 text-emerald-200'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <ArrowUpRight className="w-4 h-4 text-emerald-400" />
                <span>Rises Above (≥)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setCondition('BELOW');
                  if (currentStock) {
                    setTargetPriceInput((currentStock.price * 0.97).toFixed(currentStock.currency === 'KRW' ? 0 : 2));
                  }
                }}
                className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                  condition === 'BELOW'
                    ? 'bg-rose-600/30 border-rose-500 text-rose-200'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <ArrowDownRight className="w-4 h-4 text-rose-400" />
                <span>Drops Below (≤)</span>
              </button>
            </div>
          </div>

          {/* Target Price Input & Quick Delta Buttons */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[11px] font-semibold text-slate-300">
                Target Price Threshold ({currentStock?.currency}):
              </label>
              <div className="flex items-center gap-1">
                {[
                  { label: '-5%', delta: -5 },
                  { label: '-2%', delta: -2 },
                  { label: '+2%', delta: 2 },
                  { label: '+5%', delta: 5 },
                ].map(item => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => applyQuickDelta(item.delta)}
                    className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-mono text-slate-300"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative">
              <input
                type="number"
                step={currentStock?.currency === 'KRW' ? '100' : '0.01'}
                value={targetPriceInput}
                onChange={(e) => setTargetPriceInput(e.target.value)}
                placeholder="Target Price"
                required
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100 font-mono font-bold focus:border-indigo-500 focus:outline-none"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-400">
                {currentStock?.currency}
              </span>
            </div>
          </div>

          {/* Strategy Note */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">
              Alert Label / Tactical Plan (Optional):
            </label>
            <input
              type="text"
              value={alertNote}
              onChange={(e) => setAlertNote(e.target.value)}
              placeholder="e.g. Blackwell Oversold Rebound, Take Profit, Pelosi Follow-Through"
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setIsCreating(false)}
              className="flex-1 py-2 rounded-xl bg-slate-800 text-xs font-semibold text-slate-300 hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white shadow-md shadow-indigo-900/50 flex items-center justify-center gap-1"
            >
              <BellRing className="w-3.5 h-3.5" />
              <span>Arm Price Trigger</span>
            </button>
          </div>
        </form>
      )}

      {/* 3. TRIGGERED ALERTS (Fired Push Notifications) */}
      {triggeredAlerts.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold text-rose-400 flex items-center gap-1.5 uppercase tracking-wide">
              <AlertTriangle className="w-3.5 h-3.5" />
              Triggered Hits ({triggeredAlerts.length})
            </span>
            <span className="text-[10px] text-slate-400">Push notification activated</span>
          </div>

          {triggeredAlerts.map(alert => {
            const stock = stocks.find(s => s.symbol === alert.symbol);
            const currentPrice = stock?.price || alert.initialPrice;
            const diff = currentPrice - alert.targetPrice;
            const pctDiff = ((diff / alert.targetPrice) * 100).toFixed(2);

            return (
              <div
                key={alert.id}
                className="bg-gradient-to-r from-rose-950/40 via-[#181124] to-slate-900 border border-rose-500/50 rounded-2xl p-3.5 shadow-lg relative flex flex-col gap-2.5 animate-pulse-subtle"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                    <button
                      onClick={() => stock && onSelectStock(stock)}
                      className="font-mono font-extrabold text-sm text-slate-100 hover:text-indigo-400 flex items-center gap-1"
                    >
                      {alert.symbol}
                      <ChevronRight className="w-3 h-3 text-slate-500" />
                    </button>
                    <span className="text-xs text-slate-300 truncate max-w-[140px]">
                      {alert.stockName}
                    </span>
                  </div>

                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40">
                    TRIGGERED
                  </span>
                </div>

                <div className="flex items-baseline justify-between bg-slate-950/60 p-2 rounded-xl border border-rose-900/30 font-mono text-xs">
                  <div>
                    <span className="text-slate-400 text-[10px]">Target Rule: </span>
                    <span className="font-bold text-rose-300">
                      {alert.condition === 'ABOVE' ? '≥' : '≤'} {formatCurrency(alert.targetPrice, alert.currency, alert.currency, krwUsdRate)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px]">Live Market: </span>
                    <span className="font-bold text-slate-100">
                      {formatCurrency(currentPrice, alert.currency, alert.currency, krwUsdRate)}
                    </span>
                    <span className="text-[10px] text-rose-400 ml-1">
                      ({diff >= 0 ? `+${pctDiff}%` : `${pctDiff}%`})
                    </span>
                  </div>
                </div>

                {alert.note && (
                  <p className="text-[11px] text-slate-300 italic px-1">
                    "{alert.note}"
                  </p>
                )}

                <div className="flex items-center justify-between pt-1 border-t border-slate-800/60 text-[10px]">
                  <span className="text-slate-500">
                    Fired {alert.triggeredAt || 'Just now'}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onResetAlert(alert.id)}
                      className="text-indigo-400 hover:text-indigo-300 font-bold px-2 py-0.5 rounded bg-indigo-950/40 border border-indigo-800/50"
                    >
                      Re-Arm Alert
                    </button>
                    <button
                      onClick={() => onDeleteAlert(alert.id)}
                      className="text-slate-500 hover:text-rose-400 p-1"
                      title="Delete Alert"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 4. ACTIVE PENDING ALERTS */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5 uppercase tracking-wide">
            <Bell className="w-3.5 h-3.5 text-indigo-400" />
            Live Active Triggers ({activeAlerts.length})
          </span>
          <span className="text-[10px] text-slate-400 font-mono">
            {activeAlerts.length} Monitoring
          </span>
        </div>

        {activeAlerts.length === 0 ? (
          <div className="bg-[#0e1628] border border-slate-800/80 rounded-2xl p-6 text-center space-y-2">
            <div className="w-10 h-10 rounded-full bg-slate-800/80 flex items-center justify-center mx-auto text-slate-400">
              <Bell className="w-5 h-5" />
            </div>
            <p className="text-xs font-medium text-slate-300">
              No active price triggers armed.
            </p>
            <p className="text-[11px] text-slate-500 max-w-xs mx-auto">
              Set custom price thresholds for NVDA, SK Hynix, or any stock in your watchlist to receive instant notifications.
            </p>
            <button
              onClick={() => setIsCreating(true)}
              className="mt-2 px-3 py-1.5 rounded-lg bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-300 border border-indigo-500/40 text-xs font-bold inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Set First Price Trigger</span>
            </button>
          </div>
        ) : (
          activeAlerts.map(alert => {
            const stock = stocks.find(s => s.symbol === alert.symbol);
            const currentPrice = stock?.price || alert.initialPrice;
            const distance = alert.targetPrice - currentPrice;
            const distancePct = ((distance / currentPrice) * 100);
            const distanceSign = distancePct > 0 ? `+${distancePct.toFixed(1)}%` : `${distancePct.toFixed(1)}%`;
            const isNear = Math.abs(distancePct) <= 2.5;

            return (
              <div
                key={alert.id}
                className={`bg-[#0e1628] border transition-all rounded-2xl p-3.5 shadow-md flex flex-col gap-2.5 ${
                  isNear ? 'border-amber-500/50 bg-gradient-to-r from-amber-950/20 via-[#0e1628] to-slate-900' : 'border-slate-800/80'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => stock && onSelectStock(stock)}
                      className="font-mono font-extrabold text-sm text-slate-100 hover:text-indigo-400 flex items-center gap-1"
                    >
                      {alert.symbol}
                      <ChevronRight className="w-3 h-3 text-slate-500" />
                    </button>
                    <span className="text-xs text-slate-400 truncate max-w-[130px]">
                      {alert.stockName}
                    </span>
                    <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-slate-800 text-slate-300">
                      {alert.currency}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {isNear && (
                      <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 animate-pulse">
                        NEAR TRIGGER
                      </span>
                    )}
                    <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border ${
                      alert.condition === 'ABOVE'
                        ? 'bg-emerald-950/40 text-emerald-300 border-emerald-600/40'
                        : 'bg-rose-950/40 text-rose-300 border-rose-600/40'
                    }`}>
                      {alert.condition === 'ABOVE' ? '≥ ABOVE' : '≤ BELOW'}
                    </span>
                  </div>
                </div>

                {/* Price Metrics Grid */}
                <div className="grid grid-cols-3 gap-2 bg-slate-950/50 p-2.5 rounded-xl border border-slate-800/70 font-mono text-center">
                  <div>
                    <div className="text-[9px] text-slate-500 uppercase">Live Price</div>
                    <div className="text-xs font-bold text-slate-200 mt-0.5">
                      {formatCurrency(currentPrice, alert.currency, alert.currency, krwUsdRate)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] text-indigo-400 uppercase font-bold">Target Threshold</div>
                    <div className="text-xs font-extrabold text-indigo-300 mt-0.5">
                      {formatCurrency(alert.targetPrice, alert.currency, alert.currency, krwUsdRate)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] text-slate-500 uppercase">Distance</div>
                    <div className={`text-xs font-bold mt-0.5 ${Math.abs(distancePct) <= 2 ? 'text-amber-300 font-extrabold' : 'text-slate-300'}`}>
                      {distanceSign}
                    </div>
                  </div>
                </div>

                {/* Strategy Note */}
                {alert.note && (
                  <p className="text-[11px] text-slate-400 italic px-1">
                    "{alert.note}"
                  </p>
                )}

                {/* Footer Controls */}
                <div className="flex items-center justify-between pt-1 border-t border-slate-800/60 text-[10px]">
                  <span className="text-slate-500">
                    Created {alert.createdAt}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onToggleActive(alert.id)}
                      className="text-slate-400 hover:text-slate-200 px-2 py-0.5 rounded bg-slate-800/70"
                    >
                      Pause
                    </button>
                    <button
                      onClick={() => onDeleteAlert(alert.id)}
                      className="text-slate-500 hover:text-rose-400 p-1"
                      title="Delete Alert"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* 5. PAUSED ALERTS (If any) */}
      {pausedAlerts.length > 0 && (
        <div className="space-y-1.5 opacity-60">
          <div className="text-[11px] font-semibold text-slate-400 px-1">
            Paused Alerts ({pausedAlerts.length})
          </div>
          {pausedAlerts.map(alert => (
            <div
              key={alert.id}
              className="bg-slate-900/50 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between text-xs"
            >
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-slate-300">{alert.symbol}</span>
                <span className="text-slate-400">
                  Target: {formatCurrency(alert.targetPrice, alert.currency, alert.currency, krwUsdRate)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onToggleActive(alert.id)}
                  className="text-[10px] text-indigo-400 font-bold px-2 py-0.5 rounded bg-indigo-950/30 border border-indigo-800/40"
                >
                  Resume
                </button>
                <button
                  onClick={() => onDeleteAlert(alert.id)}
                  className="text-slate-500 hover:text-rose-400 p-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
