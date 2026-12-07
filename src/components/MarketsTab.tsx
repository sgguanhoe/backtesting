import React, { useState, useMemo, useCallback } from 'react';
import { StockQuote, MarketCategory, PriceAlert } from '../types/market';
import { StockCard } from './StockCard';
import { SubSpaceHeatmap } from './SubSpaceHeatmap';
import { ActionableSignals } from './ActionableSignals';
import { PriceAlertsPanel } from './PriceAlertsPanel';
import { LiveTradeSignal } from '../utils/signalEngine';
import { formatCurrency, formatPercent } from '../utils/formatters';
import { calculateMoneyvestIndex } from '../utils/moneyvestIndex';
import { Search, Flame, Cpu, Globe, Star, SlidersHorizontal, Zap, Bell, BellRing, Compass, ChevronRight, BellPlus } from 'lucide-react';

interface MarketsTabProps {
  stocks: StockQuote[];
  signals: LiveTradeSignal[];
  targetCurrency: 'USD' | 'KRW';
  krwUsdRate: number;
  watchlist: string[];
  alerts: PriceAlert[];
  onAddAlert: (newAlert: Omit<PriceAlert, 'id' | 'createdAt' | 'triggered'>) => void;
  onDeleteAlert: (id: string) => void;
  onToggleActive: (id: string) => void;
  onResetAlert: (id: string) => void;
  onArmSignalAlert: (signal: LiveTradeSignal, mode: 'trigger' | 'stop') => void;
  onTestPushNotification: () => void;
  onTriggerSmartMoneyAlert?: () => void;
  onNavigateTab?: (tab: 'markets' | 'smart_money' | 'options' | 'ai_pulse' | 'backtest' | 'supply_chain') => void;
  onToggleWatchlist: (symbol: string) => void;
  onSelectStock: (stock: StockQuote) => void;
  onToggleCurrency: () => void;
}

export const MarketsTab: React.FC<MarketsTabProps> = ({
  stocks,
  signals,
  targetCurrency,
  krwUsdRate,
  watchlist,
  alerts,
  onAddAlert,
  onDeleteAlert,
  onToggleActive,
  onResetAlert,
  onArmSignalAlert,
  onTestPushNotification,
  onTriggerSmartMoneyAlert,
  onNavigateTab,
  onToggleWatchlist,
  onSelectStock,
  onToggleCurrency,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<MarketCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'default' | 'score' | 'gainers' | 'marketCap' | 'alpha'>('default');
  const [preselectedAlertSymbol, setPreselectedAlertSymbol] = useState<string | null>(null);

  const moneyvestIndex = useMemo(() => calculateMoneyvestIndex(), []);
  const [viewSection, setViewSection] = useState<'all' | 'signals' | 'alerts'>('all');
  const clearPreselected = useCallback(() => setPreselectedAlertSymbol(null), []);

  const topSignal = signals[0] || null;
  const activeAlertsList = useMemo(
    () => alerts.filter((a) => a.active && !a.triggered),
    [alerts]
  );
  const nearestAlert = useMemo(() => {
    if (activeAlertsList.length === 0) return null;
    let best: { alert: PriceAlert; distPct: number } | null = null;
    for (const a of activeAlertsList) {
      const s = stocks.find((st) => st.symbol === a.symbol);
      const px = s?.price || a.initialPrice;
      const distPct = ((a.targetPrice - px) / (px || 1)) * 100;
      if (!best || Math.abs(distPct) < Math.abs(best.distPct)) {
        best = { alert: a, distPct };
      }
    }
    return best;
  }, [activeAlertsList, stocks]);
  const topSignalArmed = topSignal
    ? alerts.some(
        (a) =>
          a.symbol === topSignal.ticker &&
          a.active &&
          !a.triggered &&
          Math.abs(a.targetPrice - topSignal.triggerPrice) / Math.max(1, topSignal.triggerPrice) < 0.005
      )
    : false;

  // Filter stocks
  const filteredStocks = useMemo(() => {
    let list = [...stocks];

    if (selectedCategory === 'mag7') {
      list = list.filter(s => s.category === 'mag7');
    } else if (selectedCategory === 'semi') {
      list = list.filter(s => s.category === 'semi_us' || s.category === 'semi_korea');
    } else if (selectedCategory === 'korea') {
      list = list.filter(s => s.isKoreaKospi);
    } else if (selectedCategory === 'watchlist') {
      list = list.filter(s => watchlist.includes(s.symbol));
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(s =>
        s.symbol.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q)
      );
    }

    if (sortBy === 'score') {
      list.sort((a, b) => (b.directionalScore ?? 0) - (a.directionalScore ?? 0));
    } else if (sortBy === 'gainers') {
      list.sort((a, b) => b.changePercent - a.changePercent);
    } else if (sortBy === 'marketCap') {
      list.sort((a, b) => b.marketCap - a.marketCap);
    } else if (sortBy === 'alpha') {
      list.sort((a, b) => b.alphaScore - a.alphaScore);
    }

    return list;
  }, [stocks, selectedCategory, searchQuery, sortBy, watchlist]);

  const handleSelectBySymbol = (symbol: string) => {
    const s = stocks.find(item => item.symbol.toUpperCase() === symbol.toUpperCase());
    if (s) onSelectStock(s);
  };

  return (
    <div className="space-y-3.5 pb-20">
      {/* 1. ZERO-SCROLL SUB-SPACE HEATMAP AT TOP */}
      <SubSpaceHeatmap
        stocks={stocks}
        targetCurrency={targetCurrency}
        krwUsdRate={krwUsdRate}
        onSelectStock={onSelectStock}
      />

      {/* 2. MONEYVEST MARKET BREADTH & SENTIMENT INDEX DASHBOARD CARD */}
      <div className="bg-gradient-to-r from-slate-900 via-[#0e1628] to-slate-900 border border-indigo-500/30 rounded-2xl p-3.5 space-y-2.5 shadow-md">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-indigo-600/30 border border-indigo-500/40 flex items-center justify-center text-indigo-300">
              <Compass className="w-4 h-4 text-rose-400" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-xs text-slate-100 tracking-tight">
                  Moneyvest Fear & Greed Index
                </span>
                <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  Dashboard
                </span>
              </div>
              <div className="text-[10px] text-slate-400 font-mono">
                Market Breadth & Sentiment (moneyvest.com model)
              </div>
            </div>
          </div>

          <div className="text-right">
            <span className="text-xs px-2.5 py-0.5 rounded bg-rose-500/20 text-rose-300 font-extrabold font-mono border border-rose-500/30">
              {moneyvestIndex.compositeLabel} ({moneyvestIndex.compositeScore}/100)
            </span>
          </div>
        </div>

        {/* Gauge bar */}
        <div className="space-y-1">
          <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden relative">
            <div
              className="h-full bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-500 rounded-full transition-all duration-500"
              style={{ width: `${moneyvestIndex.compositeScore}%` }}
            />
          </div>
          <div className="flex justify-between text-[9px] text-slate-500 font-mono">
            <span className="text-rose-400 font-bold">0 (Extreme Fear)</span>
            <span>50 (Neutral)</span>
            <span className="text-emerald-400">100 (Extreme Greed)</span>
          </div>
        </div>

        {/* Key Indicators Mini Strip */}
        <div className="grid grid-cols-3 gap-1.5 text-center font-mono text-[10px] pt-0.5">
          <div className="bg-slate-950/60 p-1.5 rounded-xl border border-slate-800">
            <div className="text-[9px] text-slate-400 font-sans">Spot VIX Vol</div>
            <div className="font-bold text-rose-400 mt-0.5">{moneyvestIndex.vixComponent.spotVix} pts ({moneyvestIndex.vixComponent.vixRatio}x)</div>
          </div>
          <div className="bg-slate-950/60 p-1.5 rounded-xl border border-slate-800">
            <div className="text-[9px] text-slate-400 font-sans">Stocks &gt; 50d SMA</div>
            <div className="font-bold text-indigo-300 mt-0.5">{moneyvestIndex.marketBreadth.sp500Above50dSma}% (Washed Out)</div>
          </div>
          <div className="bg-slate-950/60 p-1.5 rounded-xl border border-slate-800">
            <div className="text-[9px] text-slate-400 font-sans">Put/Call Ratio</div>
            <div className="font-bold text-amber-300 mt-0.5">{moneyvestIndex.putCallComponent.totalPcr} (Hedging)</div>
          </div>
        </div>

        {/* Action button to jump directly into the full model in AI Pulse tab */}
        <div className="flex items-center justify-between pt-1 border-t border-slate-800/60">
          <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1 font-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Contrarian Accumulation Floor
          </span>
          {onNavigateTab && (
            <button
              onClick={() => onNavigateTab('ai_pulse')}
              className="text-[10px] text-indigo-300 hover:text-indigo-200 font-bold flex items-center gap-1 transition-colors group font-mono"
            >
              <span>Explore Model under Pulse Tab</span>
              <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
            </button>
          )}
        </div>
      </div>

      {/* 2b. COMPACT SIGNAL & ALERT COMMAND RADAR (Right on Tab 1) */}
      <div className="grid grid-cols-2 gap-2">
        {/* Live Top Signal Card */}
        <div
          onClick={() => setViewSection('signals')}
          className="bg-[#0e1526] hover:bg-[#121b31] border border-indigo-500/30 rounded-2xl p-2.5 cursor-pointer transition-all flex flex-col justify-between gap-1.5"
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] font-bold text-indigo-300 uppercase tracking-wider flex items-center gap-1">
              <Zap className="w-3 h-3 text-amber-300" />
              Top Signal
            </span>
            {topSignal && (
              <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-bold">
                {topSignal.score}/100
              </span>
            )}
          </div>
          {topSignal ? (
            <>
              <div className="flex items-baseline justify-between gap-1">
                <span className="font-mono font-extrabold text-xs text-slate-100 truncate">
                  {topSignal.ticker}
                </span>
                <span className="font-mono text-[10px] text-slate-300">
                  {formatCurrency(topSignal.currentPrice, topSignal.currency, targetCurrency, krwUsdRate)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-1 pt-0.5">
                <span className="text-[10px] text-slate-400 truncate">
                  Trig {formatCurrency(topSignal.triggerPrice, topSignal.currency, targetCurrency, krwUsdRate)}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!topSignalArmed) onArmSignalAlert(topSignal, 'trigger');
                    else setViewSection('alerts');
                  }}
                  className={`shrink-0 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold border flex items-center gap-0.5 ${
                    topSignalArmed
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      : 'bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-200 border-indigo-500/40'
                  }`}
                >
                  <BellPlus className="w-2.5 h-2.5" />
                  <span>{topSignalArmed ? 'Armed' : 'Arm'}</span>
                </button>
              </div>
            </>
          ) : (
            <div className="text-[10px] text-slate-400">Open live trade setups</div>
          )}
        </div>

        {/* Live Alert Watch Card */}
        <div
          onClick={() => setViewSection('alerts')}
          className="bg-[#0e1526] hover:bg-[#121b31] border border-slate-800 hover:border-indigo-500/40 rounded-2xl p-2.5 cursor-pointer transition-all flex flex-col justify-between gap-1.5"
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1">
              <Bell className="w-3 h-3 text-indigo-400" />
              Alert Radar
            </span>
            <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-slate-800 text-slate-300 border border-slate-700">
              {activeAlertsList.length} Armed
            </span>
          </div>
          {nearestAlert ? (
            <>
              <div className="flex items-baseline justify-between gap-1">
                <span className="font-mono font-extrabold text-xs text-slate-100 truncate">
                  {nearestAlert.alert.symbol} {nearestAlert.alert.condition === 'ABOVE' ? '≥' : '≤'}{' '}
                  {formatCurrency(nearestAlert.alert.targetPrice, nearestAlert.alert.currency, nearestAlert.alert.currency, krwUsdRate)}
                </span>
              </div>
              <div className="flex items-center justify-between text-[10px] font-mono pt-0.5">
                <span className="text-amber-300 font-semibold">
                  {nearestAlert.distPct >= 0 ? `+${nearestAlert.distPct.toFixed(1)}%` : `${nearestAlert.distPct.toFixed(1)}%`} away
                </span>
                <span className="text-indigo-300 flex items-center gap-0.5">
                  Manage <ChevronRight className="w-2.5 h-2.5" />
                </span>
              </div>
            </>
          ) : (
            <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1">
              <span>Tap bell on any stock</span>
              <ChevronRight className="w-3 h-3 text-indigo-400" />
            </div>
          )}
        </div>
      </div>

      {/* Mode Switcher: Tickers vs Signals vs Price Alerts */}
      <div className="flex bg-[#0e1526] p-1 rounded-xl border border-slate-800 gap-1">
        <button
          onClick={() => setViewSection('all')}
          className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
            viewSection === 'all'
              ? 'bg-slate-800 text-slate-100 shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Tickers ({stocks.length})
        </button>
        <button
          onClick={() => setViewSection('signals')}
          className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
            viewSection === 'signals'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Zap className="w-3.5 h-3.5 text-amber-300" />
          <span>Signals ({signals.length})</span>
        </button>
        <button
          onClick={() => setViewSection('alerts')}
          className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-bold transition-all relative ${
            viewSection === 'alerts'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Bell className="w-3.5 h-3.5 text-indigo-300" />
          <span>Alerts ({alerts.filter(a => a.active && !a.triggered).length})</span>
          {alerts.some(a => a.triggered) && (
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping absolute top-1 right-1" />
          )}
        </button>
      </div>

      {/* Triggered Alert Quick Banner if viewing tickers */}
      {viewSection !== 'alerts' && alerts.some(a => a.triggered) && (
        <div
          onClick={() => setViewSection('alerts')}
          className="bg-gradient-to-r from-rose-950/50 to-slate-900 border border-rose-500/60 p-2.5 rounded-xl flex items-center justify-between text-xs cursor-pointer hover:border-rose-400 transition-all shadow-md animate-pulse-subtle"
        >
          <div className="flex items-center gap-2">
            <BellRing className="w-4 h-4 text-rose-400 animate-bounce" />
            <span className="text-slate-200">
              <strong className="text-rose-300">
                {alerts.filter(a => a.triggered).length} Price Alert Trigger Hit!
              </strong>{' '}
              Tap to view triggered push notifications.
            </span>
          </div>
          <span className="text-[10px] font-bold text-rose-300 px-2 py-0.5 rounded bg-rose-500/20 border border-rose-500/40 shrink-0">
            View Alerts
          </span>
        </div>
      )}

      {viewSection === 'alerts' ? (
        <PriceAlertsPanel
          alerts={alerts}
          watchlist={watchlist}
          stocks={stocks}
          targetCurrency={targetCurrency}
          krwUsdRate={krwUsdRate}
          onAddAlert={onAddAlert}
          onDeleteAlert={onDeleteAlert}
          onToggleActive={onToggleActive}
          onResetAlert={onResetAlert}
          onSelectStock={onSelectStock}
          onTestPushNotification={onTestPushNotification}
          onTriggerSmartMoneyAlert={onTriggerSmartMoneyAlert}
          onNavigateTab={onNavigateTab}
          preselectedSymbol={preselectedAlertSymbol}
          onClearPreselected={clearPreselected}
        />
      ) : viewSection === 'signals' ? (
        <ActionableSignals
          signals={signals}
          alerts={alerts}
          targetCurrency={targetCurrency}
          krwUsdRate={krwUsdRate}
          onSelectTicker={handleSelectBySymbol}
          onArmAlert={onArmSignalAlert}
        />
      ) : (
        <>
          {/* Search Bar & Sort Toggle */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Mag7, NVDA, SK Hynix, TSM..."
                className="w-full pl-9 pr-3 py-2 bg-[#0e1526] border border-slate-800 focus:border-indigo-500 text-xs text-slate-100 rounded-xl focus:outline-none placeholder:text-slate-500"
              />
            </div>

            <button
              onClick={() => {
                setSortBy(prev =>
                  prev === 'default' ? 'score' : prev === 'score' ? 'gainers' : prev === 'gainers' ? 'marketCap' : 'default'
                );
              }}
              className={`px-2.5 py-2 rounded-xl border text-xs flex items-center gap-1 ${
                sortBy !== 'default'
                  ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300'
                  : 'bg-[#0e1526] border-slate-800 text-slate-400'
              }`}
              title="Toggle Sort"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span className="text-[10px] font-mono">
                {sortBy === 'score' ? 'Score [+5..-5]' : sortBy === 'gainers' ? '% Gain' : sortBy === 'marketCap' ? 'Cap' : 'Sort'}
              </span>
            </button>
          </div>

          {/* Filter Category Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {[
              { id: 'all', label: 'All', icon: Globe },
              { id: 'mag7', label: 'Mag 7', icon: Flame },
              { id: 'semi', label: 'Semis', icon: Cpu },
              { id: 'korea', label: 'KOSPI / SK Hynix', icon: Globe },
              { id: 'watchlist', label: `Starred (${watchlist.length})`, icon: Star },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = selectedCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setSelectedCategory(tab.id as MarketCategory)}
                  className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-[#0e1526] text-slate-400 hover:text-slate-200 border border-slate-800/80'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Stock Cards List */}
          <div className="space-y-2.5">
            {filteredStocks.length === 0 ? (
              <div className="py-12 text-center text-slate-500 text-xs bg-[#0e1526] rounded-xl border border-slate-800/60 p-6">
                {selectedCategory === 'watchlist'
                  ? 'No starred stocks yet. Tap the star icon on any ticker to add it to your watchlist!'
                  : 'No matching stocks found for your search query.'}
              </div>
            ) : (
              filteredStocks.map((stock) => (
                <StockCard
                  key={stock.symbol}
                  stock={stock}
                  targetCurrency={targetCurrency}
                  krwUsdRate={krwUsdRate}
                  isWatchlisted={watchlist.includes(stock.symbol)}
                  hasActiveAlert={alerts.some(a => a.symbol === stock.symbol && a.active && !a.triggered)}
                  onToggleWatchlist={onToggleWatchlist}
                  onQuickSetAlert={(st) => {
                    setPreselectedAlertSymbol(st.symbol);
                    setViewSection('alerts');
                  }}
                  onSelect={onSelectStock}
                />
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
};
