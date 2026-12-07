import React from 'react';
import { Sparkles, RefreshCw, Clock } from 'lucide-react';
import { RefreshInterval } from '../types/market';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  targetCurrency: 'USD' | 'KRW';
  onToggleCurrency: () => void;
  krwUsdRate: number;
  onRefresh: () => void;
  isRefreshing: boolean;
  refreshInterval: RefreshInterval;
  onIntervalChange: (interval: RefreshInterval) => void;
  secondsRemaining: number;
  lastUpdated?: string | null;
  dataSource?: 'live' | 'snapshot' | 'cache';
}

export const Header: React.FC<HeaderProps> = ({
  targetCurrency,
  onToggleCurrency,
  krwUsdRate,
  onRefresh,
  isRefreshing,
  refreshInterval,
  onIntervalChange,
  secondsRemaining,
  lastUpdated,
  dataSource = 'snapshot',
}) => {
  const formattedSyncTime = lastUpdated
    ? new Date(lastUpdated).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : null;

  const sourceBadge =
    dataSource === 'live'
      ? { label: formattedSyncTime ? `LIVE ${formattedSyncTime}` : 'LIVE FEED', cls: 'text-emerald-300' }
      : dataSource === 'cache'
      ? { label: formattedSyncTime ? `CACHED ${formattedSyncTime}` : 'CACHED', cls: 'text-amber-300' }
      : { label: formattedSyncTime ? `SYNC ${formattedSyncTime}` : 'SNAPSHOT', cls: 'text-indigo-300' };

  return (
    <header className="sticky top-0 z-40 bg-[#090d16]/95 backdrop-blur-md border-b border-slate-800/80 px-3.5 py-2.5 pt-safe">
      <div className="flex items-center justify-between gap-2">
        {/* Brand */}
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-emerald-500/20 shrink-0">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-base tracking-tight text-white font-sans">
                Alpha<span className="text-emerald-400">Pulse</span>
              </span>
              <span
                className={`w-2 h-2 rounded-full ${
                  dataSource === 'live' ? 'bg-emerald-400 animate-pulse' : 'bg-indigo-400'
                }`}
              />
            </div>
            <div className="text-[10px] text-slate-400 font-mono tracking-wider flex items-center gap-1 truncate">
              <span>MAG7</span>
              <span>•</span>
              <span className="text-emerald-400 font-bold">KOSPI SEMIS</span>
              <span>•</span>
              <span>SMART MONEY</span>
            </div>
          </div>
        </div>

        {/* Header Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <PWAInstallButton />

          {/* User-selectable Auto-Refresh Dropdown */}
          <div className="flex items-center gap-1 px-2 py-1.5 rounded-xl bg-[#0e1526] hover:bg-slate-800 border border-slate-700/80 text-xs font-mono font-bold text-slate-200 transition-all shadow-sm">
            <Clock className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            <select
              value={refreshInterval}
              onChange={(e) => onIntervalChange(e.target.value as RefreshInterval)}
              className="bg-transparent text-[11px] font-mono font-bold text-slate-200 focus:outline-none cursor-pointer pr-0.5"
              aria-label="Control automatic refresh interval"
              title="Select automatic refresh interval for market data"
            >
              <option value="30s" className="bg-[#0e1526] text-slate-200">30s</option>
              <option value="1m" className="bg-[#0e1526] text-slate-200">1m</option>
              <option value="5m" className="bg-[#0e1526] text-slate-200">5m</option>
              <option value="15m" className="bg-[#0e1526] text-slate-200">15m</option>
              <option value="off" className="bg-[#0e1526] text-slate-400">Off</option>
            </select>
          </div>

          {/* Currency Toggle */}
          <button
            onClick={onToggleCurrency}
            className="flex items-center gap-1 px-2 py-1.5 rounded-xl bg-[#0e1526] hover:bg-slate-800 border border-slate-700/80 text-xs font-mono font-bold text-emerald-400 transition-all active:scale-95 shadow-sm"
            title="Switch display between USD and KRW"
          >
            <span>{targetCurrency === 'USD' ? '$ USD' : '₩ KRW'}</span>
          </button>

          {/* Manual Refresh button */}
          <button
            onClick={onRefresh}
            disabled={isRefreshing}
            className="p-1.5 rounded-xl bg-[#0e1526] hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-slate-200 transition-all active:scale-90"
            title="Refresh live quotes and FX now"
            aria-label="Refresh live quotes now"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-emerald-400' : ''}`} />
          </button>
        </div>
      </div>

      {/* Mini Ticker Tape line with Live Auto-Refresh Status */}
      <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 mt-1 pt-1 border-t border-slate-800/40 gap-2">
        <span className="flex items-center gap-1.5 truncate">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse shrink-0" />
          <span className="text-slate-400">USD/KRW:</span>
          <span className="text-emerald-400 font-semibold">₩{krwUsdRate.toLocaleString()}</span>
        </span>

        <div className="flex items-center gap-1.5 shrink-0">
          {refreshInterval !== 'off' ? (
            <span className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-slate-400">
                Auto: <strong className="text-slate-200">{refreshInterval}</strong>
              </span>
              <span className="text-indigo-300 font-bold">({secondsRemaining}s)</span>
            </span>
          ) : (
            <span className="text-slate-500">Auto: Off</span>
          )}
          <span className="text-slate-600">•</span>
          <span className={`font-semibold truncate max-w-[130px] ${sourceBadge.cls}`}>
            {sourceBadge.label}
          </span>
        </div>
      </div>
    </header>
  );
};
