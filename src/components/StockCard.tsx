import React, { useState } from 'react';
import { StockQuote } from '../types/market';
import { formatCurrency, formatPercent } from '../utils/formatters';
import { Star, TrendingUp, TrendingDown, Cpu, Sparkles, Gauge, Bell } from 'lucide-react';

interface StockCardProps {
  stock: StockQuote;
  targetCurrency: 'USD' | 'KRW';
  krwUsdRate: number;
  isWatchlisted: boolean;
  hasActiveAlert?: boolean;
  onToggleWatchlist: (symbol: string) => void;
  onQuickSetAlert?: (stock: StockQuote) => void;
  onSelect: (stock: StockQuote) => void;
}

export const StockCard: React.FC<StockCardProps> = ({
  stock,
  targetCurrency,
  krwUsdRate,
  isWatchlisted,
  hasActiveAlert,
  onToggleWatchlist,
  onQuickSetAlert,
  onSelect,
}) => {
  const isPos = stock.change >= 0;
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  // 24-Hour price series
  const sparkPoints = stock.history['1D'] || [];
  const prices = sparkPoints.map(p => p.price);
  const minP = prices.length > 0 ? Math.min(...prices) : stock.low || stock.price;
  const maxP = prices.length > 0 ? Math.max(...prices) : stock.high || stock.price;
  const range = (maxP - minP) || 1;

  // SVG dimensions for 24h sparkline
  const svgWidth = 240;
  const svgHeight = 44;
  const paddingY = 4;

  const points = sparkPoints.map((pt, i) => {
    const x = (i / (sparkPoints.length - 1 || 1)) * svgWidth;
    const y = svgHeight - paddingY - ((pt.price - minP) / range) * (svgHeight - paddingY * 2);
    return { x, y, price: pt.price, time: pt.time };
  });

  const linePath = points.map((p, i) => (i === 0 ? `M ${p.x.toFixed(1)},${p.y.toFixed(1)}` : `L ${p.x.toFixed(1)},${p.y.toFixed(1)}`)).join(' ');
  const areaPath = points.length > 0
    ? `${linePath} L ${svgWidth},${svgHeight} L 0,${svgHeight} Z`
    : '';

  // Baseline y-coordinate (previous close reference line)
  const prevCloseY = stock.previousClose
    ? svgHeight - paddingY - ((stock.previousClose - minP) / range) * (svgHeight - paddingY * 2)
    : null;

  const strokeColor = isPos ? '#10b981' : '#f43f5e';
  const gradientId = `spark-grad-${stock.symbol.replace(/[^a-zA-Z0-9]/g, '_')}`;

  // Badges & metadata
  const isSKHynix = stock.symbol === '000660.KS' || stock.symbol === 'SKHY';
  const isSamsung = stock.symbol === '005930.KS';
  const isNvidia = stock.symbol === 'NVDA';
  const countryFlag = stock.country === 'KR' ? '🇰🇷' : stock.country === 'TW' ? '🇹🇼' : stock.country === 'NL' ? '🇳🇱' : '🇺🇸';

  const score = stock.directionalScore ?? 0;
  const scoreSign = score > 0 ? `+${score}` : `${score}`;

  const getScoreBadge = () => {
    if (score >= 4) return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
    if (score >= 1) return 'bg-emerald-950/40 text-emerald-300 border-emerald-600/30';
    if (score === 0) return 'bg-slate-800 text-slate-300 border-slate-700';
    if (score >= -3) return 'bg-rose-950/30 text-rose-300 border-rose-700/30';
    return 'bg-rose-600/25 text-rose-200 border-rose-500/50';
  };

  // Hover point inspection
  const activePt = hoverIndex !== null && points[hoverIndex] ? points[hoverIndex] : null;

  // 24-hour range position percentage
  const rangePct = Math.min(100, Math.max(0, ((stock.price - minP) / range) * 100));

  return (
    <div
      onClick={() => onSelect(stock)}
      className="group relative bg-[#0e1424] hover:bg-[#131b30] border border-slate-800/80 hover:border-slate-700/80 rounded-2xl p-3.5 transition-all duration-150 active:scale-[0.99] cursor-pointer shadow-sm shadow-black/40"
    >
      {/* 1. Header Row: Symbol, Badges, Score & Actions */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-bold font-mono text-base text-slate-100 tracking-tight">
              {stock.symbol}
            </span>
            <span className="text-xs text-slate-400">{countryFlag}</span>
            {stock.category === 'mag7' && (
              <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                Mag7
              </span>
            )}
            {isSKHynix && (
              <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                <Cpu className="w-2.5 h-2.5" />
                HBM3E
              </span>
            )}
            {isSamsung && (
              <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-blue-500/15 text-blue-300 border border-blue-500/30">
                KOSPI
              </span>
            )}
            {isNvidia && (
              <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 flex items-center gap-0.5">
                <Sparkles className="w-2.5 h-2.5" /> AI King
              </span>
            )}
          </div>
          <div className="text-xs text-slate-400 truncate mt-0.5">
            {stock.name}
          </div>
        </div>

        {/* Right Controls: Score Badge + Quick Bell + Watchlist Star */}
        <div className="flex items-center gap-1.5">
          <div className={`px-2 py-0.5 rounded-lg border text-xs font-mono font-bold flex items-center gap-1 ${getScoreBadge()}`}>
            <Gauge className="w-3 h-3 shrink-0" />
            <span>Score {scoreSign}</span>
          </div>

          {onQuickSetAlert && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onQuickSetAlert(stock);
              }}
              className={`p-1 rounded-full transition-all active:scale-90 ${
                hasActiveAlert
                  ? 'text-indigo-400 hover:text-indigo-300'
                  : 'text-slate-500 hover:text-indigo-400'
              }`}
              title={hasActiveAlert ? 'Active price trigger set' : 'Set price trigger alert'}
              aria-label="Set price trigger alert"
            >
              <Bell className={`w-4 h-4 ${hasActiveAlert ? 'fill-indigo-400 text-indigo-400' : ''}`} />
            </button>
          )}

          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleWatchlist(stock.symbol);
            }}
            className="p-1 rounded-full text-slate-500 hover:text-amber-400 active:scale-90 transition-all"
            aria-label="Add to watchlist"
          >
            <Star
              className={`w-4 h-4 ${isWatchlisted ? 'fill-amber-400 text-amber-400' : ''}`}
            />
          </button>
        </div>
      </div>

      {/* 2. Middle Row: Live Price & 1D Change Highlight */}
      <div className="flex items-baseline justify-between mt-2.5 pt-2 border-t border-slate-800/60">
        <div>
          <span className="text-[10px] font-mono uppercase text-slate-500 tracking-wider">
            Live Spot
          </span>
          <div className="font-mono font-extrabold text-base text-slate-100 leading-none mt-0.5">
            {formatCurrency(stock.price, stock.currency, targetCurrency, krwUsdRate)}
          </div>
        </div>

        <div className="text-right">
          <span
            className={`inline-flex items-center font-mono font-bold text-xs px-2 py-0.5 rounded-md ${
              isPos
                ? 'text-emerald-300 bg-emerald-500/15 border border-emerald-500/30'
                : 'text-rose-300 bg-rose-500/15 border border-rose-500/30'
            }`}
          >
            {isPos ? (
              <TrendingUp className="w-3 h-3 mr-1" />
            ) : (
              <TrendingDown className="w-3 h-3 mr-1" />
            )}
            {formatPercent(stock.changePercent)}
          </span>
          <div className="text-[10px] font-mono text-slate-400 mt-0.5">
            {isPos ? '+' : ''}{formatCurrency(stock.change, stock.currency, targetCurrency, krwUsdRate)} (1D)
          </div>
        </div>
      </div>

      {/* 3. PROMINENT 24-HOUR SPARKLINE VISUALIZATION */}
      <div className="mt-2.5 pt-2 pb-1 border-t border-slate-800/50">
        <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 mb-1">
          <span className="flex items-center gap-1 text-slate-400">
            <span className={`w-1.5 h-1.5 rounded-full ${isPos ? 'bg-emerald-400' : 'bg-rose-400'} animate-pulse`} />
            24h Intraday Trend
          </span>
          {activePt ? (
            <span className="text-indigo-300 font-bold bg-indigo-950/60 px-1.5 py-0.2 rounded border border-indigo-800/40">
              {activePt.time}: {formatCurrency(activePt.price, stock.currency, targetCurrency, krwUsdRate)}
            </span>
          ) : (
            <span className="text-slate-500">
              Low: {formatCurrency(minP, stock.currency, targetCurrency, krwUsdRate)} • High: {formatCurrency(maxP, stock.currency, targetCurrency, krwUsdRate)}
            </span>
          )}
        </div>

        {/* Sparkline Canvas with Area Gradient and Baseline */}
        <div
          className="relative w-full h-11 bg-slate-950/40 rounded-lg p-0.5 border border-slate-800/40 overflow-hidden"
          onMouseLeave={() => setHoverIndex(null)}
          onTouchEnd={() => setHoverIndex(null)}
        >
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            preserveAspectRatio="none"
            className="w-full h-full overflow-visible"
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
              const idx = Math.round(ratio * (points.length - 1));
              setHoverIndex(idx);
            }}
            onTouchMove={(e) => {
              if (e.touches[0]) {
                const rect = e.currentTarget.getBoundingClientRect();
                const ratio = Math.max(0, Math.min(1, (e.touches[0].clientX - rect.left) / rect.width));
                const idx = Math.round(ratio * (points.length - 1));
                setHoverIndex(idx);
              }
            }}
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={strokeColor} stopOpacity={0.35} />
                <stop offset="100%" stopColor={strokeColor} stopOpacity={0.0} />
              </linearGradient>
            </defs>

            {/* Previous Close Reference Baseline */}
            {prevCloseY !== null && prevCloseY >= 0 && prevCloseY <= svgHeight && (
              <line
                x1="0"
                y1={prevCloseY}
                x2={svgWidth}
                y2={prevCloseY}
                stroke="#64748b"
                strokeWidth="1"
                strokeDasharray="3 3"
                opacity="0.45"
              />
            )}

            {/* Gradient Area Fill */}
            {areaPath && (
              <path
                d={areaPath}
                fill={`url(#${gradientId})`}
              />
            )}

            {/* Line Trend Stroke */}
            {linePath && (
              <path
                d={linePath}
                fill="none"
                stroke={strokeColor}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Endpoint Active Spot Dot */}
            {points.length > 0 && (
              <circle
                cx={points[points.length - 1].x}
                cy={points[points.length - 1].y}
                r="3"
                fill={strokeColor}
                className="animate-pulse"
              />
            )}

            {/* Hover Scrub Point Indicator */}
            {activePt && (
              <>
                <line
                  x1={activePt.x}
                  y1="0"
                  x2={activePt.x}
                  y2={svgHeight}
                  stroke="#a5b4fc"
                  strokeWidth="1"
                  strokeDasharray="2 2"
                  opacity="0.8"
                />
                <circle
                  cx={activePt.x}
                  cy={activePt.y}
                  r="3.5"
                  fill="#ffffff"
                  stroke={strokeColor}
                  strokeWidth="2"
                />
              </>
            )}
          </svg>
        </div>

        {/* 24h Range Bar Indicator */}
        <div className="flex items-center justify-between text-[9px] font-mono text-slate-500 mt-1 px-0.5">
          <span>{formatCurrency(minP, stock.currency, targetCurrency, krwUsdRate)}</span>
          <div className="flex-1 mx-2 h-1 bg-slate-800 rounded-full relative overflow-hidden">
            <div
              className={`h-full rounded-full ${isPos ? 'bg-emerald-500/70' : 'bg-rose-500/70'}`}
              style={{ width: `${rangePct}%` }}
            />
          </div>
          <span>{formatCurrency(maxP, stock.currency, targetCurrency, krwUsdRate)}</span>
        </div>
      </div>

      {/* 4. Bottom Row: Directional Rationale & Sub-Space Tag */}
      <div className="mt-2 pt-2 border-t border-slate-800/50 flex items-center justify-between text-[11px] text-slate-400">
        <span className="truncate max-w-[210px] text-slate-300">
          {stock.directionalVerdict || stock.hbmTier || stock.aiRelevance}
        </span>
        <span className="text-[9px] px-1.5 py-0.2 rounded bg-slate-800/80 text-indigo-300 font-mono">
          {stock.subSpace}
        </span>
      </div>
    </div>
  );
};
