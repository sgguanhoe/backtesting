import React from 'react';
import { StockQuote, OptionFlowItem, CongressTrade } from '../types/market';
import { InteractiveChart } from './InteractiveChart';
import { formatCurrency, formatPercent, formatLargeNumber, formatVolume } from '../utils/formatters';
import {
  X,
  Star,
  TrendingUp,
  TrendingDown,
  Cpu,
  Layers,
  ArrowUpRight,
  Shield,
  Activity,
  CheckCircle2,
  Gauge
} from 'lucide-react';

interface StockDetailModalProps {
  stock: StockQuote | null;
  isOpen: boolean;
  onClose: () => void;
  targetCurrency: 'USD' | 'KRW';
  onToggleCurrency: () => void;
  krwUsdRate: number;
  isWatchlisted: boolean;
  onToggleWatchlist: (symbol: string) => void;
  relatedOptions?: OptionFlowItem[];
  relatedCongress?: CongressTrade[];
}

export const StockDetailModal: React.FC<StockDetailModalProps> = ({
  stock,
  isOpen,
  onClose,
  targetCurrency,
  onToggleCurrency,
  krwUsdRate,
  isWatchlisted,
  onToggleWatchlist,
  relatedOptions = [],
  relatedCongress = []
}) => {
  if (!isOpen || !stock) return null;

  const isPos = stock.change >= 0;
  const score = stock.directionalScore ?? 0;
  const scoreSign = score > 0 ? `+${score}` : `${score}`;

  // 52-week position
  const range52 = stock.high52 - stock.low52 || 1;
  const pos52 = Math.min(100, Math.max(0, ((stock.price - stock.low52) / range52) * 100));

  // Scale -5 to +5 to percentage 0 to 100 for gauge meter
  const meterPct = ((score + 5) / 10) * 100;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm transition-opacity">
      <div
        className="w-full max-w-lg max-h-[92vh] overflow-y-auto no-scrollbar bg-[#0b101d] border-t sm:border border-slate-800 rounded-t-3xl sm:rounded-2xl p-4 sm:p-6 shadow-2xl flex flex-col gap-4 text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800/80 sticky top-0 bg-[#0b101d] z-10">
          <div className="flex items-center gap-2">
            <div className="bg-slate-800/80 border border-slate-700 px-2 py-0.5 rounded text-xs font-mono font-bold text-slate-200">
              {stock.symbol}
            </div>
            <div className="text-sm font-semibold text-slate-300 truncate max-w-[170px]">
              {stock.name}
            </div>
            <span className="text-[9px] px-1.5 py-0.2 rounded bg-indigo-500/20 text-indigo-300 font-mono">
              Yahoo Live
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Currency toggle inside sheet */}
            <button
              onClick={onToggleCurrency}
              className="px-2 py-1 text-xs font-mono font-semibold rounded bg-slate-800 hover:bg-slate-700 text-emerald-400 border border-slate-700"
              title="Toggle USD / KRW"
            >
              {targetCurrency === 'USD' ? '$ USD' : '₩ KRW'}
            </button>

            <button
              onClick={() => onToggleWatchlist(stock.symbol)}
              className="p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-amber-400"
            >
              <Star className={`w-4 h-4 ${isWatchlisted ? 'fill-amber-400 text-amber-400' : ''}`} />
            </button>

            <button
              onClick={onClose}
              className="p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Price & Change Banner */}
        <div className="flex items-baseline justify-between">
          <div>
            <div className="text-3xl font-extrabold font-mono text-slate-100 tracking-tight">
              {formatCurrency(stock.price, stock.currency, targetCurrency, krwUsdRate)}
            </div>
            <div className="flex items-center gap-2 mt-1">
              <span
                className={`flex items-center font-semibold text-xs px-2 py-0.5 rounded font-mono ${
                  isPos
                    ? 'text-emerald-400 bg-emerald-500/10'
                    : 'text-rose-400 bg-rose-500/10'
                }`}
              >
                {isPos ? <TrendingUp className="w-3.5 h-3.5 mr-1" /> : <TrendingDown className="w-3.5 h-3.5 mr-1" />}
                {formatPercent(stock.changePercent)} ({formatCurrency(stock.change, stock.currency, targetCurrency, krwUsdRate)})
              </span>
              <span className="text-xs text-slate-400">1D Yahoo Price</span>
            </div>
          </div>

          <div className="text-right text-xs">
            <div className="text-slate-400">Market Cap</div>
            <div className="font-mono font-bold text-slate-200">
              {formatLargeNumber(stock.marketCap, targetCurrency, krwUsdRate)}
            </div>
          </div>
        </div>

        {/* --- DIRECTIONAL SCORE (-5 BEARISH TO +5 BULLISH) CARD --- */}
        <div className="bg-[#0e1526] border border-slate-800 rounded-2xl p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 font-bold text-xs text-slate-200 uppercase tracking-wider">
              <Gauge className="w-4 h-4 text-indigo-400" />
              Directional Conviction Score (-5 to +5)
            </div>
            <span className={`font-mono font-black text-sm px-2.5 py-0.5 rounded-lg border ${
              score >= 3 ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' :
              score >= 1 ? 'bg-emerald-950/40 text-emerald-300 border-emerald-700/40' :
              score === 0 ? 'bg-slate-800 text-slate-300 border-slate-700' :
              score >= -3 ? 'bg-rose-950/40 text-rose-300 border-rose-700/40' :
              'bg-rose-600/25 text-rose-200 border-rose-500/50'
            }`}>
              {scoreSign} {stock.directionalVerdict?.replace(/^[+-]?\d+\s*/, '') || ''}
            </span>
          </div>

          {/* Visual 11-step segmented bar */}
          <div className="space-y-1">
            <div className="w-full bg-slate-900 h-2.5 rounded-full overflow-hidden relative border border-slate-800">
              <div
                className="h-full bg-gradient-to-r from-rose-500 via-slate-600 to-emerald-400 transition-all duration-300"
                style={{ width: `${meterPct}%` }}
              />
            </div>
            <div className="flex justify-between text-[9px] font-mono text-slate-500 px-0.5">
              <span className="text-rose-400">-5 Extreme Bearish</span>
              <span className="text-slate-400">0 Neutral</span>
              <span className="text-emerald-400">+5 Extreme Bullish</span>
            </div>
          </div>

          {/* 4-Pillar Sentiment Sub-Scores */}
          {stock.sentimentBreakdown && (
            <div className="grid grid-cols-2 gap-1.5 pt-1 text-[11px] font-mono">
              <div className="bg-slate-950/60 p-2 rounded-lg border border-slate-800 flex justify-between items-center">
                <span className="text-slate-400">Institutional 13F:</span>
                <span className={`font-bold ${stock.sentimentBreakdown.institutional >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {stock.sentimentBreakdown.institutional > 0 ? `+${stock.sentimentBreakdown.institutional}` : stock.sentimentBreakdown.institutional}
                </span>
              </div>

              <div className="bg-slate-950/60 p-2 rounded-lg border border-slate-800 flex justify-between items-center">
                <span className="text-slate-400">Options Flow:</span>
                <span className={`font-bold ${stock.sentimentBreakdown.optionsFlow >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {stock.sentimentBreakdown.optionsFlow > 0 ? `+${stock.sentimentBreakdown.optionsFlow}` : stock.sentimentBreakdown.optionsFlow}
                </span>
              </div>

              <div className="bg-slate-950/60 p-2 rounded-lg border border-slate-800 flex justify-between items-center">
                <span className="text-slate-400">Retail / Social:</span>
                <span className={`font-bold ${stock.sentimentBreakdown.retailSocial >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {stock.sentimentBreakdown.retailSocial > 0 ? `+${stock.sentimentBreakdown.retailSocial}` : stock.sentimentBreakdown.retailSocial}
                </span>
              </div>

              <div className="bg-slate-950/60 p-2 rounded-lg border border-slate-800 flex justify-between items-center">
                <span className="text-slate-400">News Catalyst:</span>
                <span className={`font-bold ${stock.sentimentBreakdown.newsCatalyst >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {stock.sentimentBreakdown.newsCatalyst > 0 ? `+${stock.sentimentBreakdown.newsCatalyst}` : stock.sentimentBreakdown.newsCatalyst}
                </span>
              </div>
            </div>
          )}

          {/* Sell-Off Stance Rationale */}
          {stock.directionalRationale && (
            <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/50 p-2.5 rounded-xl border border-slate-800/80">
              <strong className="text-slate-100">Sell-Off Rationale: </strong>
              {stock.directionalRationale}
            </p>
          )}
        </div>

        {/* Interactive Chart */}
        <div className="bg-[#0e1526] border border-slate-800/80 rounded-xl p-3">
          <InteractiveChart
            history={stock.history}
            currency={stock.currency}
            targetCurrency={targetCurrency}
            krwUsdRate={krwUsdRate}
            height={190}
            showTimeframes={true}
          />
        </div>

        {/* 52-Week Range Bar */}
        <div className="bg-[#0e1526] border border-slate-800/80 rounded-xl p-3">
          <div className="flex justify-between text-xs text-slate-400 mb-1.5 font-mono">
            <span>52W L: {formatCurrency(stock.low52, stock.currency, targetCurrency, krwUsdRate)}</span>
            <span className="text-slate-300 font-semibold">{pos52.toFixed(0)}% of 52W Range</span>
            <span>52W H: {formatCurrency(stock.high52, stock.currency, targetCurrency, krwUsdRate)}</span>
          </div>
          <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden relative">
            <div
              className="bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-500 h-full rounded-full transition-all duration-300"
              style={{ width: `${pos52}%` }}
            />
          </div>
        </div>

        {/* Key Metrics Grid */}
        <div className="grid grid-cols-3 gap-2 text-center text-xs">
          <div className="bg-[#0e1526] border border-slate-800/80 p-2.5 rounded-lg">
            <div className="text-slate-400 text-[10px]">P/E (TTM)</div>
            <div className="font-mono font-bold text-slate-200 mt-0.5">{stock.peRatio || '—'}</div>
          </div>
          <div className="bg-[#0e1526] border border-slate-800/80 p-2.5 rounded-lg">
            <div className="text-slate-400 text-[10px]">1W Change</div>
            <div className={`font-mono font-bold mt-0.5 ${stock.change1WPercent >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {formatPercent(stock.change1WPercent)}
            </div>
          </div>
          <div className="bg-[#0e1526] border border-slate-800/80 p-2.5 rounded-lg">
            <div className="text-slate-400 text-[10px]">Volume</div>
            <div className="font-mono font-bold text-slate-200 mt-0.5">{formatVolume(stock.volume)}</div>
          </div>
        </div>

        {/* HBM & AI Supply Chain Tag (Special for SK Hynix / Samsung / Semis) */}
        {stock.hbmTier && (
          <div className="bg-emerald-950/30 border border-emerald-500/30 rounded-xl p-3 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-emerald-300 mb-1">
              <Cpu className="w-4 h-4 text-emerald-400" />
              High-Bandwidth Memory (HBM) Positioning
            </div>
            <p className="text-slate-300 leading-relaxed">
              {stock.hbmTier}
            </p>
          </div>
        )}

        {/* Catalysts */}
        <div className="bg-[#0e1526] border border-slate-800/80 rounded-xl p-3">
          <div className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-indigo-400" />
            Key Catalysts & Drivers
          </div>
          <ul className="space-y-1.5">
            {stock.catalysts.map((cat, i) => (
              <li key={i} className="text-xs text-slate-300 flex items-start gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span>{cat}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Smart Money Flow Summary */}
        <div className="bg-[#0e1526] border border-slate-800/80 rounded-xl p-3 text-xs">
          <div className="flex items-center justify-between mb-1.5">
            <span className="font-bold text-slate-300 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-amber-400" />
              Smart Money / Institutional Net Flow
            </span>
            <span className="font-mono text-emerald-400 font-semibold">{stock.institutionalNetFlow}</span>
          </div>
          <div className="text-slate-400">
            Options Flow Bias: <span className="text-slate-200 font-medium">{stock.optionsSentiment}</span>
          </div>
        </div>

        {/* Related Congress Disclosures if any */}
        {relatedCongress.length > 0 && (
          <div className="bg-amber-950/20 border border-amber-500/30 rounded-xl p-3 text-xs">
            <div className="font-bold text-amber-300 mb-1.5 flex items-center gap-1.5">
              <span className="text-base">🏛️</span>
              Capitol Hill Trades for {stock.symbol}
            </div>
            <div className="space-y-2">
              {relatedCongress.map((trade) => (
                <div key={trade.id} className="bg-slate-900/60 p-2 rounded border border-amber-500/20">
                  <div className="flex items-center justify-between font-semibold">
                    <span className="text-slate-200">{trade.politician} ({trade.party[0]}-{trade.state})</span>
                    <span className="text-emerald-400 font-mono">+{trade.estimatedReturn.toFixed(1)}% est.</span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {trade.type} • {trade.amountRange} • Traded {trade.transactionDate}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
