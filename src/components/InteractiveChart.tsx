import React, { useState, useMemo, useRef } from 'react';
import { PricePoint } from '../types/market';
import { formatCurrency, formatPercent } from '../utils/formatters';

interface InteractiveChartProps {
  history: {
    '1D': PricePoint[];
    '5D': PricePoint[];
    '1M': PricePoint[];
    '6M': PricePoint[];
    '1Y': PricePoint[];
    'YTD': PricePoint[];
  };
  currency: 'USD' | 'KRW';
  targetCurrency: 'USD' | 'KRW';
  krwUsdRate: number;
  height?: number;
  showTimeframes?: boolean;
}

export type Timeframe = '1D' | '5D' | '1M' | '6M' | '1Y' | 'YTD';

export const InteractiveChart: React.FC<InteractiveChartProps> = ({
  history,
  currency,
  targetCurrency,
  krwUsdRate,
  height = 180,
  showTimeframes = true,
}) => {
  const [selectedTf, setSelectedTf] = useState<Timeframe>('1D');
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const points = history[selectedTf] || history['1D'] || [];

  const convertedPoints = useMemo(() => {
    return points.map(pt => {
      let p = pt.price;
      if (currency === 'KRW' && targetCurrency === 'USD') {
        p = p / krwUsdRate;
      } else if (currency === 'USD' && targetCurrency === 'KRW') {
        p = p * krwUsdRate;
      }
      return {
        ...pt,
        price: p,
      };
    });
  }, [points, currency, targetCurrency, krwUsdRate]);

  const { minPrice, maxPrice, startPrice, endPrice, isPositive, pathData, areaData, maxVolume } = useMemo(() => {
    if (convertedPoints.length === 0) {
      return { minPrice: 0, maxPrice: 1, startPrice: 0, endPrice: 0, isPositive: true, pathData: '', areaData: '', maxVolume: 1 };
    }

    const prices = convertedPoints.map(p => p.price);
    const minP = Math.min(...prices);
    const maxP = Math.max(...prices);
    const startP = prices[0];
    const endP = prices[prices.length - 1];
    const isPos = endP >= startP;

    const range = (maxP - minP) || 1;
    const paddingY = 12;
    const chartHeight = height - 32;

    const coords = convertedPoints.map((pt, i) => {
      const x = (i / (convertedPoints.length - 1 || 1)) * 100;
      const y = chartHeight - ((pt.price - minP) / range) * (chartHeight - paddingY * 2) - paddingY;
      return { x, y };
    });

    const path = coords.reduce((acc, curr, i) => {
      return i === 0 ? `M ${curr.x} ${curr.y}` : `${acc} L ${curr.x} ${curr.y}`;
    }, '');

    const area = `${path} L 100 ${chartHeight} L 0 ${chartHeight} Z`;

    const volumes = convertedPoints.map(p => p.volume || 1000);
    const maxVol = Math.max(...volumes);

    return {
      minPrice: minP,
      maxPrice: maxP,
      startPrice: startP,
      endPrice: endP,
      isPositive: isPos,
      pathData: path,
      areaData: area,
      maxVolume: maxVol,
    };
  }, [convertedPoints, height]);

  const activePoint = hoverIndex !== null && convertedPoints[hoverIndex]
    ? convertedPoints[hoverIndex]
    : convertedPoints[convertedPoints.length - 1];

  const diffFromStart = activePoint
    ? activePoint.price - startPrice
    : endPrice - startPrice;
  const pctFromStart = startPrice > 0 ? (diffFromStart / startPrice) * 100 : 0;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!containerRef.current || convertedPoints.length === 0) return;
    const rect = containerRef.current.getBoundingClientRect();
    const clientX = e.clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, clientX / rect.width));
    const index = Math.round(ratio * (convertedPoints.length - 1));
    setHoverIndex(index);
  };

  const handlePointerLeave = () => {
    setHoverIndex(null);
  };

  const strokeColor = isPositive ? '#10b981' : '#f43f5e';
  const fillColor = isPositive ? 'url(#greenGradient)' : 'url(#redGradient)';

  return (
    <div className="w-full select-none">
      {/* Top Header stats for scrubbed price */}
      <div className="flex items-baseline justify-between mb-2 px-1">
        <div>
          <div className="text-xl font-bold font-mono text-slate-100 tracking-tight">
            {activePoint ? formatCurrency(activePoint.price, targetCurrency, targetCurrency, krwUsdRate) : '—'}
          </div>
          <div className="flex items-center gap-1.5 text-xs font-mono">
            <span className={pctFromStart >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
              {formatPercent(pctFromStart)}
            </span>
            <span className="text-slate-400">
              ({activePoint?.time || selectedTf})
            </span>
          </div>
        </div>

        {/* High / Low pills for current timeframe */}
        <div className="text-right text-[11px] font-mono text-slate-400">
          <div>H: <span className="text-slate-200">{formatCurrency(maxPrice, targetCurrency, targetCurrency, krwUsdRate)}</span></div>
          <div>L: <span className="text-slate-200">{formatCurrency(minPrice, targetCurrency, targetCurrency, krwUsdRate)}</span></div>
        </div>
      </div>

      {/* SVG Interactive Chart */}
      <div
        ref={containerRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="relative w-full cursor-crosshair touch-none"
        style={{ height: `${height}px` }}
      >
        <svg
          viewBox={`0 0 100 ${height - 30}`}
          preserveAspectRatio="none"
          className="w-full h-full overflow-visible"
        >
          <defs>
            <linearGradient id="greenGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
            </linearGradient>
            <linearGradient id="redGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#f43f5e" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Volume bars in background */}
          {convertedPoints.map((pt, i) => {
            const x = (i / (convertedPoints.length - 1 || 1)) * 100;
            const barHeight = ((pt.volume || 1000) / maxVolume) * 20;
            return (
              <rect
                key={i}
                x={x - 0.4}
                y={height - 30 - barHeight}
                width="0.8"
                height={barHeight}
                fill="#334155"
                opacity="0.3"
              />
            );
          })}

          {/* Area under curve */}
          <path d={areaData} fill={fillColor} />

          {/* Main Price Line */}
          <path
            d={pathData}
            fill="none"
            stroke={strokeColor}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />

          {/* Crosshair indicator when scrubbing */}
          {hoverIndex !== null && convertedPoints[hoverIndex] && (
            <>
              {(() => {
                const x = (hoverIndex / (convertedPoints.length - 1 || 1)) * 100;
                const range = (maxPrice - minPrice) || 1;
                const paddingY = 12;
                const chartH = height - 32;
                const y = chartH - ((convertedPoints[hoverIndex].price - minPrice) / range) * (chartH - paddingY * 2) - paddingY;
                return (
                  <g>
                    <line
                      x1={x}
                      y1="0"
                      x2={x}
                      y2={height - 30}
                      stroke="#94a3b8"
                      strokeWidth="1"
                      strokeDasharray="2,2"
                      opacity="0.6"
                      vectorEffect="non-scaling-stroke"
                    />
                    <circle
                      cx={x}
                      cy={y}
                      r="4"
                      fill={strokeColor}
                      stroke="#090d16"
                      strokeWidth="2"
                      vectorEffect="non-scaling-stroke"
                    />
                  </g>
                );
              })()}
            </>
          )}
        </svg>
      </div>

      {/* Timeframe selector pill buttons */}
      {showTimeframes && (
        <div className="flex items-center justify-between gap-1 pt-2 border-t border-slate-800/80">
          {(['1D', '5D', '1M', '6M', '1Y', 'YTD'] as Timeframe[]).map((tf) => {
            const isActive = selectedTf === tf;
            return (
              <button
                key={tf}
                onClick={() => {
                  setSelectedTf(tf);
                  setHoverIndex(null);
                }}
                className={`flex-1 py-1 text-xs font-semibold rounded-md transition-all ${
                  isActive
                    ? 'bg-slate-800 text-emerald-400 shadow-sm border border-slate-700'
                    : 'text-slate-400 hover:text-slate-200 active:bg-slate-900'
                }`}
              >
                {tf}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
