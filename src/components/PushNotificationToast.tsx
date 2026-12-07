import React, { useEffect } from 'react';
import {
  BellRing,
  ChevronRight,
  X,
  Landmark,
  Briefcase,
  TrendingUp,
  TrendingDown,
  Sparkles,
  Volume2
} from 'lucide-react';
import { PriceAlert, SmartMoneyAlert } from '../types/market';
import { formatCurrency } from '../utils/formatters';

export type PushNotificationData =
  | {
      type: 'PRICE_TRIGGER';
      alert: PriceAlert;
      currentPrice: number;
    }
  | {
      type: 'SMART_MONEY';
      smartAlert: SmartMoneyAlert;
    };

interface PushNotificationToastProps {
  notification: PushNotificationData | null;
  onClose: () => void;
  onSelectStock: (symbol: string) => void;
  onNavigateTab?: (tab: 'markets' | 'smart_money' | 'options' | 'ai_pulse') => void;
  krwUsdRate: number;
}

export const PushNotificationToast: React.FC<PushNotificationToastProps> = ({
  notification,
  onClose,
  onSelectStock,
  onNavigateTab,
  krwUsdRate,
}) => {
  useEffect(() => {
    if (!notification) return;
    const timer = setTimeout(() => {
      onClose();
    }, 9000);
    return () => clearTimeout(timer);
  }, [notification, onClose]);

  if (!notification) return null;

  const isSmartMoney = notification.type === 'SMART_MONEY';

  return (
    <div className="fixed top-3 inset-x-3 sm:inset-x-auto sm:right-4 sm:w-[420px] z-[999] animate-in slide-in-from-top-4 duration-300 pointer-events-auto">
      <div className={`backdrop-blur-md rounded-2xl p-3.5 shadow-2xl text-slate-100 flex flex-col gap-2 relative border-2 ${
        isSmartMoney
          ? 'bg-[#0a1024]/95 border-amber-500/80 shadow-amber-950/80'
          : 'bg-[#0b101d]/95 border-indigo-500/80 shadow-indigo-950/80'
      }`}>
        {/* Top Push Header */}
        <div className="flex items-center justify-between text-[11px] text-slate-400 border-b border-slate-800/80 pb-2">
          <div className="flex items-center gap-1.5 font-bold">
            {isSmartMoney ? (
              <>
                <div className="w-5 h-5 rounded-md bg-amber-500 flex items-center justify-center text-slate-950 shadow-sm">
                  {notification.smartAlert.sourceType === 'CONGRESS' ? (
                    <Landmark className="w-3.5 h-3.5" />
                  ) : (
                    <Briefcase className="w-3.5 h-3.5" />
                  )}
                </div>
                <span className="tracking-wide text-amber-400 uppercase font-mono">
                  Smart Money Watchlist Alert
                </span>
                <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-mono">
                  {notification.smartAlert.sourceType === 'CONGRESS' ? 'Capitol Disclosure' : '13F Whale Move'}
                </span>
              </>
            ) : (
              <>
                <div className="w-5 h-5 rounded-md bg-indigo-600 flex items-center justify-center text-white shadow-sm">
                  <BellRing className="w-3 h-3 animate-bounce" />
                </div>
                <span className="tracking-wide text-indigo-400 uppercase font-mono">
                  AlphaPulse Price Trigger
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[10px] text-slate-500 font-mono">Just Now</span>
            <button
              onClick={onClose}
              className="p-1 text-slate-400 hover:text-slate-100 rounded-lg hover:bg-slate-800 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Push Content */}
        {isSmartMoney ? (
          <div className="flex items-start gap-3 pt-0.5">
            <div className="flex-1 space-y-1.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-extrabold text-xs text-amber-300 bg-amber-950/60 px-1.5 py-0.5 rounded border border-amber-500/40">
                    {notification.smartAlert.symbol}
                  </span>
                  <span className="text-xs font-bold text-slate-200 truncate">
                    {notification.smartAlert.stockName}
                  </span>
                </div>
                <span className="font-mono text-xs font-extrabold text-emerald-400 bg-emerald-950/40 px-1.5 py-0.5 rounded border border-emerald-500/30">
                  {notification.smartAlert.tradeAmount}
                </span>
              </div>

              <div className="text-xs text-slate-200 font-semibold leading-snug">
                <span className="text-amber-300 font-bold">{notification.smartAlert.sourceName}</span>: {notification.smartAlert.action.replace(/_/g, ' ')}
              </div>

              <p className="text-[11px] text-slate-300 leading-snug">
                {notification.smartAlert.rationale}
              </p>

              <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono pt-0.5">
                <span>Significance: <strong className="text-amber-300">{notification.smartAlert.significance}</strong></span>
                <span>Reported: {notification.smartAlert.reportedDate}</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-start gap-3 pt-0.5">
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="font-mono font-extrabold text-sm text-slate-100 bg-slate-800/90 px-1.5 py-0.5 rounded border border-slate-700">
                  {notification.alert.symbol}
                </span>
                <span className="text-xs font-bold text-slate-200 truncate">
                  {notification.alert.stockName}
                </span>
              </div>

              <p className="text-xs text-slate-300 mt-1 font-medium leading-snug">
                Threshold reached: Price is now{' '}
                <strong className="text-emerald-400 font-mono">
                  {formatCurrency(notification.currentPrice, notification.alert.currency, notification.alert.currency, krwUsdRate)}
                </strong>{' '}
                (Target was {notification.alert.condition === 'ABOVE' ? '≥' : '≤'}{' '}
                <span className="font-mono text-indigo-300">
                  {formatCurrency(notification.alert.targetPrice, notification.alert.currency, notification.alert.currency, krwUsdRate)}
                </span>).
              </p>

              {notification.alert.note && (
                <p className="text-[10px] text-slate-400 italic mt-0.5">
                  Strategy note: &quot;{notification.alert.note}&quot;
                </p>
              )}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800/60">
          <button
            onClick={onClose}
            className="px-2.5 py-1 text-xs text-slate-400 hover:text-slate-200"
          >
            Dismiss
          </button>

          <div className="flex items-center gap-1.5">
            {isSmartMoney && onNavigateTab && (
              <button
                onClick={() => {
                  onNavigateTab('smart_money');
                  onClose();
                }}
                className="px-2.5 py-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-bold rounded-lg shadow-sm flex items-center gap-1 transition-all"
              >
                <Landmark className="w-3 h-3" />
                <span>Smart Money Tab</span>
              </button>
            )}

            <button
              onClick={() => {
                const sym = isSmartMoney ? notification.smartAlert.symbol : notification.alert.symbol;
                onSelectStock(sym);
                onClose();
              }}
              className="px-3 py-1 bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-xs font-bold text-white rounded-lg shadow-sm flex items-center gap-1 transition-all"
            >
              <span>Ticker Details</span>
              <ChevronRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
