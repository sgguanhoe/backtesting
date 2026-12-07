import React, { useState, useMemo } from 'react';
import { CongressTrade, HedgeFund } from '../types/market';
import { formatCurrency, formatPercent } from '../utils/formatters';
import {
  Landmark,
  Briefcase,
  TrendingUp,
  Clock,
  Sparkles,
  ChevronRight,
  Award,
  Calendar,
  AlertCircle,
  BellRing,
  Volume2
} from 'lucide-react';

interface SmartMoneyTabProps {
  congressTrades: CongressTrade[];
  hedgeFunds: HedgeFund[];
  targetCurrency: 'USD' | 'KRW';
  krwUsdRate: number;
  onSelectTicker: (symbol: string) => void;
  watchlist?: string[];
  onTriggerSmartMoneyAlert?: (customAlert?: any) => void;
}

export const SmartMoneyTab: React.FC<SmartMoneyTabProps> = ({
  congressTrades,
  hedgeFunds,
  targetCurrency,
  krwUsdRate,
  onSelectTicker,
  watchlist = ['NVDA', '000660.KS', 'TSM', 'AAPL'],
  onTriggerSmartMoneyAlert,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'congress' | 'hedge_funds'>('congress');
  const [congressFilter, setCongressFilter] = useState<'all' | 'pelosi' | 'calls' | 'recent'>('recent');
  const [selectedFundId, setSelectedFundId] = useState<string>('hf-coatue');

  // Sorted by latest transaction date descending
  const sortedTrades = useMemo(() => {
    return [...congressTrades].sort((a, b) => new Date(b.transactionDate).getTime() - new Date(a.transactionDate).getTime());
  }, [congressTrades]);

  const filteredCongress = useMemo(() => {
    return sortedTrades.filter((t) => {
      if (congressFilter === 'pelosi') return t.isPelosi;
      if (congressFilter === 'calls') return t.type.includes('Call');
      if (congressFilter === 'recent') {
        // Only 2026 transactions
        return t.transactionDate.startsWith('2026');
      }
      return true;
    });
  }, [sortedTrades, congressFilter]);

  const selectedFund = hedgeFunds.find(f => f.id === selectedFundId) || hedgeFunds[0];

  // Matched Watchlist trades
  const matchedCongress = useMemo(() => {
    return congressTrades.filter(t => watchlist.some(w => w.toUpperCase() === t.ticker.toUpperCase()));
  }, [congressTrades, watchlist]);

  return (
    <div className="space-y-3.5 pb-20">
      {/* 0. WATCHLIST SMART MONEY RADAR BANNER */}
      <div className="bg-gradient-to-r from-amber-950/40 via-[#0e1628] to-slate-900 border border-amber-500/40 rounded-2xl p-3.5 space-y-2 shadow-md">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-300">
              <Landmark className="w-4 h-4 text-amber-400" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-xs text-slate-100">
                  Smart Money Watchlist Radar
                </span>
                <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold">
                  {matchedCongress.length} MATCHED
                </span>
              </div>
              <p className="text-[10px] text-slate-400 font-mono">
                Real-time tracking of institutional trades on your watchlist
              </p>
            </div>
          </div>

          {onTriggerSmartMoneyAlert && (
            <button
              onClick={() => onTriggerSmartMoneyAlert()}
              className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 active:scale-95 border border-amber-500/40 text-[10px] font-bold text-amber-300 flex items-center gap-1 transition-all shadow-sm font-mono shrink-0"
              title="Test Watchlist Push Notification"
            >
              <Volume2 className="w-3 h-3 text-amber-400" />
              <span>Test Push</span>
            </button>
          )}
        </div>

        {/* Matched Tickers Pills */}
        <div className="flex items-center gap-1.5 flex-wrap text-xs pt-1 border-t border-slate-800/80">
          <span className="text-[10px] text-slate-400 font-mono">Watchlist Matches:</span>
          {watchlist.map(sym => {
            const hasTrade = matchedCongress.some(m => m.ticker.toUpperCase() === sym.toUpperCase());
            return (
              <span
                key={sym}
                onClick={() => onSelectTicker(sym)}
                className={`px-2 py-0.5 rounded-lg font-mono text-[10px] font-bold cursor-pointer transition-all ${
                  hasTrade
                    ? 'bg-amber-950/60 border border-amber-500/50 text-amber-300 shadow-sm hover:border-amber-400'
                    : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {hasTrade ? `⚡ ${sym}` : sym}
              </span>
            );
          })}
        </div>
      </div>

      {/* Sub-tab Switcher */}
      <div className="flex bg-[#0e1526] p-1 rounded-xl border border-slate-800">
        <button
          onClick={() => setActiveSubTab('congress')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-all ${
            activeSubTab === 'congress'
              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Landmark className="w-4 h-4 text-amber-400" />
          <span>Nancy Pelosi & Congress</span>
        </button>

        <button
          onClick={() => setActiveSubTab('hedge_funds')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-all ${
            activeSubTab === 'hedge_funds'
              ? 'bg-indigo-600/30 text-indigo-200 border border-indigo-500/40 shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Briefcase className="w-4 h-4 text-indigo-400" />
          <span>13F Hedge Funds</span>
        </button>
      </div>

      {/* --- SUB-TAB 1: CAPITOL HILL & PELOSI TRADES --- */}
      {activeSubTab === 'congress' && (
        <div className="space-y-3">
          {/* Pelosi Alpha Stat Card */}
          <div className="bg-gradient-to-br from-amber-950/40 via-[#0e1526] to-[#0b101d] border border-amber-500/30 rounded-2xl p-4 shadow-lg shadow-black/40">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-xs font-black text-amber-300">
                  NP
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-100 flex items-center gap-1.5">
                    Nancy Pelosi Portfolio Tracker
                    <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold">
                      2026 ACTIVE
                    </span>
                  </h3>
                  <p className="text-[11px] text-slate-400">Verified periodic STOCK Act disclosures</p>
                </div>
              </div>
            </div>

            {/* Quick stats grid */}
            <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-slate-800/80 text-center">
              <div>
                <div className="text-[10px] text-slate-400">Pelosi Win Rate</div>
                <div className="font-mono font-bold text-sm text-emerald-400 mt-0.5">88.5%</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">Latest Disclosed</div>
                <div className="font-mono font-bold text-xs text-amber-300 mt-0.5">NVDA Jan 2027 C</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">Average Delay</div>
                <div className="font-mono font-bold text-sm text-slate-200 mt-0.5">8 - 14 Days</div>
              </div>
            </div>
          </div>

          {/* Filter Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {[
              { id: 'recent', label: '🔥 Latest 2026 Transactions' },
              { id: 'pelosi', label: 'Nancy Pelosi Only' },
              { id: 'calls', label: 'Call Option LEAPs' },
              { id: 'all', label: 'All History' },
            ].map(f => (
              <button
                key={f.id}
                onClick={() => setCongressFilter(f.id as any)}
                className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  congressFilter === f.id
                    ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                    : 'bg-[#0e1526] text-slate-400 hover:text-slate-200 border border-slate-800'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Latest Transactions Stream (Sorted latest first) */}
          <div className="space-y-2.5">
            {filteredCongress.map((trade) => {
              const isPelosi = trade.isPelosi;
              const isRecent = trade.transactionDate.startsWith('2026');

              return (
                <div
                  key={trade.id}
                  onClick={() => onSelectTicker(trade.ticker)}
                  className="bg-[#0e1526] hover:bg-[#121a30] border border-slate-800/80 hover:border-slate-700 rounded-2xl p-3.5 transition-all cursor-pointer shadow-sm"
                >
                  {/* Top Bar: Politician & Return */}
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-xs text-slate-100">
                          {trade.politician}
                        </span>
                        <span className={`text-[10px] px-1.5 py-0.2 rounded font-semibold ${
                          trade.party === 'Democrat'
                            ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                            : 'bg-red-500/20 text-red-300 border border-red-500/30'
                        }`}>
                          {trade.party[0]}-{trade.state}
                        </span>
                        {isPelosi && (
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold">
                            Pelosi Trade
                          </span>
                        )}
                        {isRecent && (
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 font-mono">
                            2026
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {trade.committee || trade.district || 'US Congress'}
                      </div>
                    </div>

                    {/* Return */}
                    <div className="text-right shrink-0">
                      <div className="font-mono font-black text-sm text-emerald-400">
                        {formatPercent(trade.estimatedReturn)}
                      </div>
                      <div className="text-[9px] text-slate-400 uppercase">Est. Gain</div>
                    </div>
                  </div>

                  {/* Transaction Pill Box */}
                  <div className="mt-2.5 p-2 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-extrabold text-sm text-indigo-300">
                        {trade.ticker}
                      </span>
                      <span className="text-xs text-slate-300 truncate max-w-[170px]">
                        {trade.companyName}
                      </span>
                    </div>

                    <span className={`text-xs font-bold px-2 py-0.5 rounded ${
                      trade.type.includes('Call')
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                    }`}>
                      {trade.type}
                    </span>
                  </div>

                  {/* Dates & Amount */}
                  <div className="mt-2.5 grid grid-cols-3 gap-1.5 text-center text-[10px] font-mono bg-slate-950/40 p-1.5 rounded-lg border border-slate-800/60">
                    <div>
                      <div className="text-slate-400">Trade Date</div>
                      <div className="font-bold text-slate-200 mt-0.5">{trade.transactionDate}</div>
                    </div>
                    <div>
                      <div className="text-slate-400">Filed Date</div>
                      <div className="font-bold text-slate-200 mt-0.5">{trade.filingDate}</div>
                    </div>
                    <div>
                      <div className="text-slate-400">Delay</div>
                      <div className="font-bold text-amber-400 mt-0.5">{trade.daysLag} Days</div>
                    </div>
                  </div>

                  <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="font-semibold text-slate-300">
                      Amount: {trade.amountRange}
                    </span>
                    <span className="text-slate-400 font-mono">
                      Entry ~${trade.priceAtTrade.toFixed(2)} → Now ${trade.currentPrice.toFixed(2)}
                    </span>
                  </div>

                  {/* Notes */}
                  <p className="mt-2 text-xs text-slate-300 leading-relaxed border-t border-slate-800/60 pt-2 font-sans">
                    {trade.notes}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* --- SUB-TAB 2: 13F HEDGE FUNDS & INSTITUTIONS --- */}
      {activeSubTab === 'hedge_funds' && (
        <div className="space-y-3">
          {/* Fund Selector Carousel */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {hedgeFunds.map((fund) => {
              const isSelected = selectedFundId === fund.id;
              return (
                <button
                  key={fund.id}
                  onClick={() => setSelectedFundId(fund.id)}
                  className={`shrink-0 p-3 rounded-xl border text-left transition-all min-w-[170px] ${
                    isSelected
                      ? 'bg-indigo-600/20 border-indigo-500 text-white shadow-md'
                      : 'bg-[#0e1526] border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="font-bold text-xs truncate text-slate-100">
                    {fund.fundName}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate mt-0.5">
                    {fund.manager}
                  </div>
                  <div className="font-mono text-xs font-bold text-emerald-400 mt-2">
                    ${fund.aumBillions}B AUM
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Fund Overview Banner */}
          {selectedFund && (
            <div className="bg-[#0e1526] border border-slate-800 rounded-2xl p-4 space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-sm text-slate-100">
                    {selectedFund.fundName}
                  </h3>
                  <div className="text-xs text-indigo-400 font-medium mt-0.5">
                    {selectedFund.strategyBadge}
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-[10px] text-slate-400">Quarterly Tech Stance</div>
                  <div className="text-xs font-mono font-bold text-emerald-400">
                    {selectedFund.netTechChange}
                  </div>
                </div>
              </div>

              {/* Fund Moves Highlights */}
              <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 text-xs space-y-1.5">
                <div className="font-bold text-slate-300 uppercase tracking-wider text-[10px] mb-1">
                  13F Portfolio Key Action:
                </div>
                {selectedFund.keyMovesSummary.map((m, i) => (
                  <div key={i} className="text-slate-300 flex items-start gap-1.5">
                    <span className="text-indigo-400 mt-0.5">•</span>
                    <span>{m}</span>
                  </div>
                ))}
              </div>

              {/* Top Tech Holdings Table */}
              <div>
                <div className="text-xs font-bold text-slate-300 mb-2 flex items-center justify-between">
                  <span>Top Conviction Tech & Semi Holdings</span>
                  <span className="text-[10px] text-slate-400">Tap ticker to inspect</span>
                </div>

                <div className="space-y-2">
                  {selectedFund.topTechPicks.map((pick) => (
                    <div
                      key={pick.ticker}
                      onClick={() => onSelectTicker(pick.ticker)}
                      className="bg-slate-900/60 hover:bg-slate-800/80 border border-slate-800 p-2.5 rounded-xl flex items-center justify-between transition-all cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-sm text-slate-100">
                          {pick.ticker}
                        </span>
                        <div>
                          <div className="text-xs text-slate-300 font-medium">
                            {pick.companyName}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono">
                            {pick.shares} shares • ${pick.valueUsdMillions}M
                          </div>
                        </div>
                      </div>

                      <div className="text-right flex items-center gap-2">
                        <div>
                          <div className="font-mono text-xs font-bold text-slate-200">
                            {pick.portfolioWeight}%
                          </div>
                          <span className={`text-[10px] font-mono font-semibold px-1.5 py-0.2 rounded ${
                            pick.action === 'ADD'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : pick.action === 'NEW'
                              ? 'bg-indigo-500/20 text-indigo-300'
                              : 'bg-rose-500/20 text-rose-300'
                          }`}>
                            {pick.action} {pick.quarterChangePercent > 0 ? `+${pick.quarterChangePercent}%` : `${pick.quarterChangePercent}%`}
                          </span>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-500" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
