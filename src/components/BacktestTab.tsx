import React, { useState, useMemo, useEffect } from 'react';
import {
  StockQuote,
  StrategyType,
  BacktestConfig,
  DailyPortfolioAction,
  HistoricalPriceDataset,
} from '../types/market';
import {
  runBacktest,
  generateExecutiveDailySummary,
  getAvailableRebalanceDates,
  calculateStrategyHorizonReturns,
  calculateDeskAverageHorizonReturns,
  computeTickerHorizonMetrics,
} from '../utils/backtestEngine';
import { formatCurrency } from '../utils/formatters';
import {
  TrendingUp,
  Sliders,
  DollarSign,
  PieChart,
  Calendar,
  CheckCircle2,
  RotateCcw,
  Sparkles,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  CalendarDays,
  History,
  ShieldCheck,
  Zap,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  Layers,
  Activity,
  FileSpreadsheet,
  Download,
  X,
  ListOrdered,
} from 'lucide-react';

interface BacktestTabProps {
  stocks: StockQuote[];
  historicalData: HistoricalPriceDataset | null;
  targetCurrency: 'USD' | 'KRW';
  krwUsdRate: number;
  onSelectTicker: (symbol: string) => void;
}

type IndustrySegment = StockQuote['subSpace'] | 'Other';

const SEGMENT_STYLE: Record<
  IndustrySegment,
  {
    label: string;
    short: string;
    bar: string;
    dot: string;
    text: string;
    order: number;
  }
> = {
  'AI Accelerators': {
    label: 'AI Accelerators',
    short: 'AI Accel',
    bar: 'bg-indigo-500/85',
    dot: 'bg-indigo-400',
    text: 'text-indigo-300',
    order: 0,
  },
  'Memory & HBM': {
    label: 'Memory & HBM',
    short: 'Memory',
    bar: 'bg-teal-500/85',
    dot: 'bg-teal-400',
    text: 'text-teal-300',
    order: 1,
  },
  'Foundry & Tools': {
    label: 'Foundry & Tools',
    short: 'Foundry',
    bar: 'bg-sky-500/80',
    dot: 'bg-sky-400',
    text: 'text-sky-300',
    order: 2,
  },
  'Cloud Hyperscalers': {
    label: 'Cloud Hyperscalers',
    short: 'Cloud',
    bar: 'bg-slate-400/85',
    dot: 'bg-slate-400',
    text: 'text-slate-300',
    order: 3,
  },
  Other: {
    label: 'Other',
    short: 'Other',
    bar: 'bg-slate-600',
    dot: 'bg-slate-500',
    text: 'text-slate-400',
    order: 4,
  },
};

const ORDERED_SEGMENTS: StockQuote['subSpace'][] = [
  'AI Accelerators',
  'Memory & HBM',
  'Foundry & Tools',
  'Cloud Hyperscalers',
];

export const BacktestTab: React.FC<BacktestTabProps> = ({
  stocks,
  historicalData,
  targetCurrency,
  krwUsdRate,
  onSelectTicker,
}) => {
  // Top-level View Mode: 'summary' (Executive Briefing) vs 'holdings' (Compact Holdings Infomax) vs 'workbench' (Deep Dive)
  const [viewMode, setViewMode] = useState<'summary' | 'holdings' | 'workbench'>('summary');
  const [summaryFilter, setSummaryFilter] = useState<'all' | 'added' | 'removed'>('all');
  const [showPriceAudit, setShowPriceAudit] = useState<boolean>(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [auditModalOpen, setAuditModalOpen] = useState<boolean>(false);
  const [auditFilter, setAuditFilter] = useState<'all' | 'sold' | 'exercised' | 'closed'>('all');
  const [auditTickerFilter, setAuditTickerFilter] = useState<string>('ALL');

  useEffect(() => {
    if (!auditModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAuditModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [auditModalOpen]);

  const [selectedStrategy, setSelectedStrategy] = useState<StrategyType>('momentum');
  const [returnsScope, setReturnsScope] = useState<'desk' | StrategyType>('desk');
  const [timeframe, setTimeframe] = useState<'6M' | '1Y' | '3Y'>('1Y');
  const [initialCapital, setInitialCapital] = useState<number>(100000);
  const [maxPositions, setMaxPositions] = useState<number>(8); // Max 10 tickers
  const [targetVolatility, setTargetVolatility] = useState<number>(15);
  const [optionsDelta, setOptionsDelta] = useState<number>(0.25);
  const [optionsProfitTarget, setOptionsProfitTarget] = useState<number>(50);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const latestTradingDate = useMemo(() => {
    const ref = historicalData?.daily?.['SOXX'] || historicalData?.daily?.['NVDA'] || [];
    return ref.length > 0 ? ref[ref.length - 1].date : undefined;
  }, [historicalData]);

  const availableDates = useMemo(() => {
    return getAvailableRebalanceDates(timeframe, latestTradingDate);
  }, [timeframe, latestTradingDate]);

  const [selectedDate, setSelectedDate] = useState<string>(() => availableDates[0]?.date || new Date().toISOString().slice(0, 10));

  // If selectedDate is not present in availableDates when timeframe shifts, fallback to latest
  useEffect(() => {
    if (!availableDates.some(d => d.date === selectedDate)) {
      setSelectedDate(availableDates[0]?.date || new Date().toISOString().slice(0, 10));
    }
  }, [availableDates, selectedDate]);

  // Executive Daily Multi-Strategy Summary dynamically recalculates with date, real historical series, & parameter changes
  const executiveSummary = useMemo(() => {
    return generateExecutiveDailySummary(
      stocks,
      initialCapital,
      {
        selectedDate,
        maxPositions,
        timeframe,
        targetVolatility,
        optionsDelta,
        optionsProfitTarget,
      },
      historicalData,
      krwUsdRate
    );
  }, [stocks, initialCapital, selectedDate, maxPositions, timeframe, targetVolatility, optionsDelta, optionsProfitTarget, historicalData, krwUsdRate]);

  const currentIdx = availableDates.findIndex(d => d.date === selectedDate);
  const hasPrevDate = currentIdx >= 0 && currentIdx < availableDates.length - 1;
  const hasNextDate = currentIdx > 0;

  const handlePrevDate = () => {
    if (hasPrevDate) {
      setSelectedDate(availableDates[currentIdx + 1].date);
    }
  };

  const handleNextDate = () => {
    if (hasNextDate) {
      setSelectedDate(availableDates[currentIdx - 1].date);
    }
  };

  const handleJumpToToday = () => {
    setSelectedDate(availableDates[0]?.date || new Date().toISOString().slice(0, 10));
  };

  // Deep-dive backtest calculation engine powered by authentic Yahoo / Google Sheets series
  const config: BacktestConfig = useMemo(() => ({
    strategy: selectedStrategy,
    initialCapital,
    maxPositions,
    timeframe,
    rebalanceFrequency: 'Monthly',
    targetVolatility,
    optionsDelta,
    optionsProfitTarget,
    optionsExitPlan: 'wheel_collar'
  }), [selectedStrategy, initialCapital, maxPositions, timeframe, targetVolatility, optionsDelta, optionsProfitTarget]);

  const result = useMemo(() => {
    return runBacktest(config, stocks, historicalData, krwUsdRate);
  }, [config, stocks, historicalData, krwUsdRate]);

  // Multi-horizon Portfolio Returns (DTD, MTD, YTD, 6M, 1Y, 3Y)
  const portfolioHorizonReturns = useMemo(() => {
    const extra = { targetVolatility, optionsDelta, optionsProfitTarget };
    if (returnsScope === 'desk') {
      return calculateDeskAverageHorizonReturns(
        initialCapital,
        maxPositions,
        extra,
        stocks,
        historicalData,
        krwUsdRate
      );
    }
    return calculateStrategyHorizonReturns(
      returnsScope,
      initialCapital,
      maxPositions,
      extra,
      stocks,
      historicalData,
      krwUsdRate
    );
  }, [returnsScope, initialCapital, maxPositions, targetVolatility, optionsDelta, optionsProfitTarget, stocks, historicalData, krwUsdRate]);

  const tickerAuditRows = useMemo(() => {
    return stocks.map((s) => ({
      stock: s,
      metrics: computeTickerHorizonMetrics(s, historicalData),
    }));
  }, [stocks, historicalData]);

  const stockSegmentMap = useMemo(() => {
    const map = new Map<string, IndustrySegment>();
    for (const s of stocks) {
      map.set(s.symbol, s.subSpace || 'Other');
    }
    return map;
  }, [stocks]);

  // All 4 Strategies Live Holdings & Cash % Matrix (Infomax tab)
  const allStrategySnapshots = useMemo(() => {
    const strategies: { id: StrategyType; shortLabel: string; accent: string }[] = [
      { id: 'momentum', shortLabel: 'Momentum', accent: 'emerald' },
      { id: 'mean_reversion', shortLabel: 'Mean Rev', accent: 'sky' },
      { id: 'target_vol', shortLabel: `Vol ${targetVolatility}%`, accent: 'amber' },
      { id: 'put_selling', shortLabel: 'Wheel', accent: 'purple' },
    ];
    return strategies.map((meta) => {
      const sim = runBacktest(
        {
          strategy: meta.id,
          initialCapital,
          maxPositions,
          timeframe,
          rebalanceFrequency: 'Monthly',
          targetVolatility,
          optionsDelta,
          optionsProfitTarget,
          optionsExitPlan: 'wheel_collar',
        },
        stocks,
        historicalData,
        krwUsdRate
      );
      const cashPct = sim.portfolioValue > 0
        ? Number(((sim.cashBalance / sim.portfolioValue) * 100).toFixed(1))
        : sim.avgCashWeight;
      const investedPct = Number(Math.max(0, 100 - cashPct).toFixed(1));
      return {
        ...meta,
        result: sim,
        cashPct,
        investedPct,
      };
    });
  }, [stocks, historicalData, krwUsdRate, initialCapital, maxPositions, timeframe, targetVolatility, optionsDelta, optionsProfitTarget]);

  // Helper to jump from Executive Summary to Deep Dive
  const handleInspectStrategy = (strategy: StrategyType) => {
    setSelectedStrategy(strategy);
    setReturnsScope(strategy);
    setViewMode('workbench');
  };

  // Equity Curve SVG calculation for Deep Dive
  const curve = result.equityCurve;
  const values = curve.map(c => Math.max(c.strategy, c.benchmark));
  const minVal = Math.min(...curve.map(c => Math.min(c.strategy, c.benchmark))) * 0.96;
  const maxVal = Math.max(...values) * 1.04;
  const valRange = maxVal - minVal || 1;

  const svgW = 320;
  const svgH = 140;
  const padY = 12;

  const stratPoints = curve.map((c, i) => {
    const x = (i / (curve.length - 1 || 1)) * svgW;
    const y = svgH - padY - ((c.strategy - minVal) / valRange) * (svgH - padY * 2);
    return { x, y, ...c };
  });

  const benchPoints = curve.map((c, i) => {
    const x = (i / (curve.length - 1 || 1)) * svgW;
    const y = svgH - padY - ((c.benchmark - minVal) / valRange) * (svgH - padY * 2);
    return { x, y, ...c };
  });

  const stratLine = stratPoints.map((p, i) => (i === 0 ? `M ${p.x.toFixed(1)},${p.y.toFixed(1)}` : `L ${p.x.toFixed(1)},${p.y.toFixed(1)}`)).join(' ');
  const stratArea = stratPoints.length > 0
    ? `${stratLine} L ${svgW},${svgH} L 0,${svgH} Z`
    : '';

  const benchLine = benchPoints.map((p, i) => (i === 0 ? `M ${p.x.toFixed(1)},${p.y.toFixed(1)}` : `L ${p.x.toFixed(1)},${p.y.toFixed(1)}`)).join(' ');

  const activePoint = hoverIdx !== null && stratPoints[hoverIdx] ? stratPoints[hoverIdx] : stratPoints[stratPoints.length - 1];
  const activeBench = hoverIdx !== null && benchPoints[hoverIdx] ? benchPoints[hoverIdx] : benchPoints[benchPoints.length - 1];

  return (
    <div className="space-y-4 pb-20">
      {/* 1. Portfolio Returns Strip (DTD, MTD, YTD, 6M, 1Y, 3Y) */}
      <div className="bg-[#0e1526] border border-indigo-500/30 rounded-2xl p-3.5 space-y-3 shadow-lg">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
          <div className="flex items-center gap-2 min-w-0">
            <TrendingUp className="w-4 h-4 text-emerald-400 shrink-0" />
            <h2 className="font-extrabold text-sm sm:text-base text-slate-100 tracking-tight truncate">
              Portfolio Returns
            </h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[10px] font-mono text-slate-400 hidden sm:inline">
              As of {portfolioHorizonReturns.dtd.endDate}
            </span>
            <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded border bg-indigo-500/20 text-indigo-300 border-indigo-500/40">
              VERIFIED DATA
            </span>
          </div>
        </div>

        {/* Scope Selector: Desk Average vs Individual Strategy */}
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
          {[
            { id: 'desk', label: 'All 4 Avg' },
            { id: 'momentum', label: 'Momentum' },
            { id: 'mean_reversion', label: 'Mean Rev' },
            { id: 'target_vol', label: `Vol ${targetVolatility}%` },
            { id: 'put_selling', label: 'Wheel' },
          ].map((opt) => (
            <button
              type="button"
              key={opt.id}
              onClick={() => setReturnsScope(opt.id as 'desk' | StrategyType)}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold whitespace-nowrap transition-all cursor-pointer ${
                returnsScope === opt.id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* 6 Timeframe Return Cards: DTD, MTD, YTD, 6M, 1Y, 3Y */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 font-mono">
          {[
            portfolioHorizonReturns.dtd,
            portfolioHorizonReturns.mtd,
            portfolioHorizonReturns.ytd,
            portfolioHorizonReturns.m6,
            portfolioHorizonReturns.y1,
            portfolioHorizonReturns.y3,
          ].map((entry) => {
            const isPos = entry.portfolioPct >= 0;
            const isSelectableSpan = entry.horizon === '6M' || entry.horizon === '1Y' || entry.horizon === '3Y';
            const isActiveSpan = isSelectableSpan && timeframe === entry.horizon;
            return (
              <div
                key={entry.horizon}
                onClick={() => {
                  if (isSelectableSpan) {
                    setTimeframe(entry.horizon as '6M' | '1Y' | '3Y');
                  }
                }}
                title={
                  entry.startDate
                    ? `${entry.label}: ${entry.startDate} to ${entry.endDate}`
                    : entry.label
                }
                className={`rounded-xl p-2 border transition-all flex flex-col justify-between ${
                  isSelectableSpan ? 'cursor-pointer hover:border-indigo-400/60' : ''
                } ${
                  isActiveSpan
                    ? 'bg-indigo-950/40 border-indigo-500/60 ring-1 ring-indigo-500/30'
                    : 'bg-slate-950/60 border-slate-800/90'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-bold text-slate-300">{entry.horizon}</span>
                  <span className={`text-[9px] font-bold ${entry.alphaPct >= 0 ? 'text-emerald-400/80' : 'text-rose-400/80'}`}>
                    {entry.alphaPct >= 0 ? '+' : ''}{entry.alphaPct}% α
                  </span>
                </div>

                <div className={`text-sm font-extrabold mt-1 tabular-nums ${isPos ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {isPos ? '+' : ''}{entry.portfolioPct}%
                </div>

                <div className="text-[9px] text-slate-300 tabular-nums mt-0.5 truncate">
                  {entry.dollarPnl >= 0 ? '+' : '-'}
                  {formatCurrency(Math.abs(entry.dollarPnl), 'USD', targetCurrency, krwUsdRate)}
                </div>

                <div className="text-[8px] text-slate-500 mt-0.5 truncate">
                  SOXX {entry.benchmarkPct >= 0 ? '+' : ''}{entry.benchmarkPct}%
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 1b. Local CSV Price Export & Audit Card (100% Client-Side, No Cloud Link) */}
      <div className="bg-[#0e1526] border border-emerald-500/30 rounded-2xl p-3.5 space-y-2.5 shadow-sm">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
          <div className="flex items-center gap-2 min-w-0">
            <FileSpreadsheet className="w-4 h-4 text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs font-extrabold text-slate-100">
                  Price Audit &amp; Local CSV Export
                </span>
                {historicalData && (
                  <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-700">
                    {historicalData.daily['SOXX']?.length || historicalData.daily['NVDA']?.length || 0}D / {historicalData.weekly['SOXX']?.length || 0}W
                  </span>
                )}
              </div>
              <p className="text-[10px] text-slate-400 truncate">
                Download verified multi-horizon quotes or historical 1Y daily &amp; 3Y weekly closes locally.
              </p>
            </div>
          </div>
        </div>

        {exportNotice && (
          <div className="bg-emerald-950/30 border border-emerald-500/40 rounded-xl px-2.5 py-1.5 text-[11px] text-emerald-300 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
            <span>{exportNotice}</span>
          </div>
        )}

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => {
              const header = ['Ticker', 'Name', 'Currency', 'Price', '1D%', 'MTD%', 'YTD%', '6M%', '1Y%', '3Y%'];
              const rows = tickerAuditRows.map(({ stock: s, metrics: m }) => [
                s.symbol,
                `"${s.name.replace(/"/g, '""')}"`,
                s.currency,
                s.price,
                m.d1 ?? '',
                m.mtd ?? '',
                m.ytd ?? '',
                m.m6 ?? '',
                m.y1 ?? '',
                m.y3 ?? '',
              ]);
              const csv = [header.join(','), ...rows.map(r => r.join(','))].join('\n');
              const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = 'alphapulse-trends-summary.csv';
              a.click();
              URL.revokeObjectURL(url);
              setExportNotice('Downloaded alphapulse-trends-summary.csv');
            }}
            className="flex-1 min-w-[130px] py-1.5 px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export Trends CSV
          </button>

          {historicalData && (
            <button
              type="button"
              onClick={() => {
                const symbols = Object.keys(historicalData.weekly);
                const dateSet = new Set<string>();
                const mapBySym: Record<string, Map<string, number>> = {};
                for (const sym of symbols) {
                  const m = new Map<string, number>();
                  for (const pt of historicalData.weekly[sym] || []) {
                    dateSet.add(pt.date);
                    m.set(pt.date, pt.close);
                  }
                  mapBySym[sym] = m;
                }
                const dates = Array.from(dateSet).sort();
                const header = ['Date', ...symbols];
                const rows = dates.map((d) => [d, ...symbols.map((s) => mapBySym[s].get(d) ?? '')]);
                const csv = [header.join(','), ...rows.map(r => r.join(','))].join('\n');
                const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'alphapulse-3y-weekly.csv';
                a.click();
                URL.revokeObjectURL(url);
                setExportNotice('Downloaded alphapulse-3y-weekly.csv');
              }}
              className="py-1.5 px-2.5 rounded-xl bg-indigo-600/25 hover:bg-indigo-600/40 border border-indigo-500/40 text-indigo-200 font-bold text-[11px] flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              3Y Weekly CSV
            </button>
          )}
        </div>

        {/* Collapsible Verified Price Audit Table so every backtest ticker price & multi-horizon trend can be verified directly */}
        <div className="pt-1 border-t border-slate-800/80">
          <button
            type="button"
            onClick={() => setShowPriceAudit(v => !v)}
            className="w-full flex items-center justify-between text-[11px] font-bold text-slate-300 hover:text-white py-1 cursor-pointer"
          >
            <span className="flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
              <span>Audit All Backtest Ticker Prices &amp; Multi-Horizon Trends ({stocks.length} Assets)</span>
            </span>
            {showPriceAudit ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {showPriceAudit && (
            <div className="mt-2 max-h-72 overflow-x-auto overflow-y-auto rounded-xl border border-slate-800 bg-slate-950/70">
              <table className="w-full text-left text-[10px] font-mono whitespace-nowrap">
                <thead className="sticky top-0 bg-slate-900 border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="py-1.5 px-2">Ticker</th>
                    <th className="py-1.5 px-2 text-right">Price</th>
                    <th className="py-1.5 px-2 text-right">1D%</th>
                    <th className="py-1.5 px-2 text-right">MTD%</th>
                    <th className="py-1.5 px-2 text-right">YTD%</th>
                    <th className="py-1.5 px-2 text-right">6M%</th>
                    <th className="py-1.5 px-2 text-right">1Y%</th>
                    <th className="py-1.5 px-2 text-right">3Y%</th>
                    <th className="py-1.5 px-2 text-right">Src</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {tickerAuditRows.map(({ stock: s, metrics: m }) => {
                    const fmtPct = (v: number | null) =>
                      v === null ? <span className="text-slate-600">—</span> : (
                        <span className={v >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                          {v >= 0 ? '+' : ''}{v}%
                        </span>
                      );
                    return (
                      <tr
                        key={s.symbol}
                        onClick={() => onSelectTicker(s.symbol)}
                        className="hover:bg-slate-900/70 cursor-pointer"
                      >
                        <td className="py-1.5 px-2 font-bold text-slate-200">{s.symbol}</td>
                        <td className="py-1.5 px-2 text-right text-slate-100">
                          {formatCurrency(s.price, s.currency, targetCurrency, krwUsdRate)}
                        </td>
                        <td className="py-1.5 px-2 text-right">{fmtPct(m.d1)}</td>
                        <td className="py-1.5 px-2 text-right">{fmtPct(m.mtd)}</td>
                        <td className="py-1.5 px-2 text-right">{fmtPct(m.ytd)}</td>
                        <td className="py-1.5 px-2 text-right">{fmtPct(m.m6)}</td>
                        <td className="py-1.5 px-2 text-right">{fmtPct(m.y1)}</td>
                        <td className="py-1.5 px-2 text-right">{fmtPct(m.y3)}</td>
                        <td className="py-1.5 px-2 text-right text-slate-400">{m.source}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* 2. Top-Level Mode Selector: Executive Briefing vs Holdings Infomax vs Deep-Dive Workbench */}
      <div className="grid grid-cols-3 gap-1 p-1 bg-[#090d16] rounded-2xl border border-slate-800 shadow-inner">
        <button
          type="button"
          onClick={() => setViewMode('summary')}
          className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl font-bold text-[11px] sm:text-xs transition-all cursor-pointer ${
            viewMode === 'summary'
              ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-md shadow-indigo-900/40'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span className="truncate">Action Briefing</span>
        </button>

        <button
          type="button"
          onClick={() => setViewMode('holdings')}
          className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl font-bold text-[11px] sm:text-xs transition-all cursor-pointer ${
            viewMode === 'holdings'
              ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-md shadow-indigo-900/40'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <PieChart className="w-3.5 h-3.5 text-indigo-200 shrink-0" />
          <span className="truncate">Holdings &amp; Cash</span>
        </button>

        <button
          type="button"
          onClick={() => setViewMode('workbench')}
          className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl font-bold text-[11px] sm:text-xs transition-all cursor-pointer ${
            viewMode === 'workbench'
              ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-md shadow-indigo-900/40'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Sliders className="w-3.5 h-3.5 text-indigo-300 shrink-0" />
          <span className="truncate">Deep Dive</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* VIEW MODE A: DAILY EXECUTIVE ACTION BRIEFING (ALL PORTFOLIOS AT A GLANCE) */}
      {/* ========================================================================= */}
      {viewMode === 'summary' && (
        <div className="space-y-4">
          {/* Executive Daily Overview Card with Date Scrubber */}
          <div className="bg-[#0e1526] border border-slate-800 rounded-2xl p-4 space-y-3 shadow-sm">
            {/* Top row: Date navigation & status */}
            <div className="flex items-center justify-between pb-2 border-b border-slate-800/80 gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <CalendarDays className="w-4 h-4 text-indigo-400 shrink-0" />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h3 className="font-extrabold text-sm text-slate-100">
                      Rebalance Digest
                    </h3>
                    {executiveSummary.isLatest ? (
                      <span className="flex items-center gap-1 text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        <span className="relative flex h-1.5 w-1.5">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                        </span>
                        LIVE TODAY
                      </span>
                    ) : (
                      <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border bg-amber-500/20 text-amber-300 border-amber-500/30">
                        Archive
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] font-mono text-slate-400 mt-0.5 truncate">
                    <span>{executiveSummary.formattedDate}</span> · <span className="text-emerald-400 font-bold">{executiveSummary.marketRegime}</span>
                  </div>
                </div>
              </div>

              {/* Net Daily P&L */}
              <div className="text-right shrink-0 font-mono">
                <span className="text-[9px] text-slate-400 block">Desk Daily P&L</span>
                <span className={`font-extrabold text-sm ${executiveSummary.netDailyPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {executiveSummary.netDailyPnl >= 0 ? '+' : ''}{executiveSummary.netDailyPnl}%
                </span>
              </div>
            </div>

            {/* Compact Responsive Date Scrubber & Quick Parameter Controls */}
            <div className="bg-slate-950/70 border border-slate-800/90 rounded-xl p-2 space-y-2 overflow-hidden">
              {/* Row 1: Date Stepper & Compact Selector */}
              <div className="flex items-center gap-1.5 w-full">
                <span className="text-[10px] text-slate-400 font-medium whitespace-nowrap shrink-0 flex items-center gap-1">
                  <History className="w-3 h-3 text-indigo-400 shrink-0" />
                  Date:
                </span>

                <button
                  onClick={handlePrevDate}
                  disabled={!hasPrevDate}
                  className="p-1.5 rounded-lg border border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800 disabled:opacity-25 disabled:cursor-not-allowed transition-all cursor-pointer shrink-0"
                  title="Previous Rebalance Day"
                  aria-label="Previous Rebalance Day"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>

                <select
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="flex-1 min-w-0 max-w-full bg-slate-900 border border-slate-700/80 rounded-lg px-2 py-1 text-xs font-mono text-slate-100 focus:outline-none focus:border-indigo-500 cursor-pointer truncate"
                >
                  {availableDates.map(d => (
                    <option key={d.date} value={d.date}>
                      {d.shortLabel}
                    </option>
                  ))}
                </select>

                <button
                  onClick={handleNextDate}
                  disabled={!hasNextDate}
                  className="p-1.5 rounded-lg border border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800 disabled:opacity-25 disabled:cursor-not-allowed transition-all cursor-pointer shrink-0"
                  title="Next Rebalance Day"
                  aria-label="Next Rebalance Day"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>

                {!executiveSummary.isLatest && (
                  <button
                    onClick={handleJumpToToday}
                    className="flex items-center gap-1 text-[10px] font-bold font-mono px-2 py-1 rounded-lg bg-indigo-600/30 text-indigo-300 hover:bg-indigo-600/50 border border-indigo-500/30 transition-all cursor-pointer shrink-0"
                    title="Jump to Today's Session"
                  >
                    <RotateCcw className="w-2.5 h-2.5" />
                    Today
                  </button>
                )}
              </div>

              {/* Row 2: Holdings & Timeframe Sub-Controls */}
              <div className="flex items-center justify-between gap-1 pt-1.5 border-t border-slate-800/60 text-[10px]">
                <div className="flex items-center gap-1 shrink-0">
                  <span className="text-slate-400">Holdings:</span>
                  {[5, 8, 10].map(n => (
                    <button
                      key={n}
                      onClick={() => setMaxPositions(n)}
                      className={`font-mono font-bold px-1.5 py-0.5 rounded transition-all cursor-pointer ${
                        maxPositions === n
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <span className="text-slate-400">Span:</span>
                  {(['6M', '1Y', '3Y'] as const).map(tf => (
                    <button
                      type="button"
                      key={tf}
                      onClick={() => setTimeframe(tf)}
                      className={`font-mono font-bold px-1.5 py-0.5 rounded transition-all cursor-pointer ${
                        timeframe === tf
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                      }`}
                    >
                      {tf}
                    </button>
                  ))}
                </div>
              </div>

              {/* Row 3: Strategy-Specific Controls (Target Vol & Option Wheel) */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-800/60 text-[10px]">
                <div className="flex items-center gap-1 shrink-0">
                  <span className="text-slate-400">Target Vol:</span>
                  {[10, 15, 20, 25].map(v => (
                    <button
                      type="button"
                      key={v}
                      onClick={() => setTargetVolatility(v)}
                      className={`font-mono font-bold px-1.5 py-0.5 rounded transition-all cursor-pointer ${
                        targetVolatility === v
                          ? 'bg-amber-600 text-white shadow-sm'
                          : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                      }`}
                    >
                      {v}%
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-slate-400">Sell Put:</span>
                  {[0.20, 0.25, 0.30].map(d => (
                    <button
                      type="button"
                      key={d}
                      onClick={() => setOptionsDelta(d)}
                      className={`font-mono font-bold px-1.5 py-0.5 rounded transition-all cursor-pointer ${
                        Math.abs(optionsDelta - d) < 0.001
                          ? 'bg-purple-600 text-white shadow-sm'
                          : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                      }`}
                    >
                      {Math.round(d * 100)}D
                    </button>
                  ))}
                  <span className="text-slate-600">|</span>
                  {[50, 75].map(pt => (
                    <button
                      type="button"
                      key={pt}
                      onClick={() => setOptionsProfitTarget(pt)}
                      className={`font-mono font-bold px-1.5 py-0.5 rounded transition-all cursor-pointer ${
                        optionsProfitTarget === pt
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                      }`}
                    >
                      {pt}%
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Headline Action Banner */}
            <div className="bg-indigo-950/30 border border-indigo-500/30 rounded-xl p-2.5 flex items-start gap-2">
              <Activity className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
              <div className="text-xs text-slate-200 leading-relaxed">
                <strong className="text-indigo-300">Desk Focus ({executiveSummary.formattedDate}): </strong>
                {executiveSummary.headlineAction}
              </div>
            </div>

            {/* Key Activity Stats */}
            <div className="grid grid-cols-3 gap-2 font-mono text-center">
              <div className="bg-slate-950/60 p-2 rounded-xl border border-slate-800">
                <div className="text-[9px] text-slate-400 uppercase font-sans">
                  Added on {executiveSummary.isLatest ? 'Today' : executiveSummary.asOfDate}
                </div>
                <div className="font-extrabold text-xs text-emerald-400 mt-0.5 flex items-center justify-center gap-1">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  +{executiveSummary.totalAddedCount} Positions
                </div>
                <div className="text-[8px] text-slate-500">Across 4 Portfolios</div>
              </div>

              <div className="bg-slate-950/60 p-2 rounded-xl border border-slate-800">
                <div className="text-[9px] text-slate-400 uppercase font-sans">
                  Removed / Trimmed
                </div>
                <div className="font-extrabold text-xs text-rose-400 mt-0.5 flex items-center justify-center gap-1">
                  <ArrowDownRight className="w-3.5 h-3.5" />
                  -{executiveSummary.totalRemovedCount} Positions
                </div>
                <div className="text-[8px] text-slate-500">Profits Taken & Rotated</div>
              </div>

              <div className="bg-slate-950/60 p-2 rounded-xl border border-slate-800">
                <div className="text-[9px] text-slate-400 uppercase font-sans">Desk Cash Buffer</div>
                <div className="font-extrabold text-xs text-amber-300 mt-0.5 flex items-center justify-center gap-1">
                  <DollarSign className="w-3.5 h-3.5" />
                  {executiveSummary.aggregateCashPct}% Avg Cash
                </div>
                <div className="text-[8px] text-slate-500">Yielding 5.0% • 0% Margin</div>
              </div>
            </div>

            {/* Filter Pills */}
            <div className="flex items-center gap-1.5 pt-1">
              <span className="text-[10px] text-slate-400 font-medium">Filter View:</span>
              {[
                { id: 'all', label: 'All Portfolio Actions' },
                { id: 'added', label: '🟢 Additions Only' },
                { id: 'removed', label: '🔴 Removals Only' },
              ].map(f => (
                <button
                  key={f.id}
                  onClick={() => setSummaryFilter(f.id as 'all' | 'added' | 'removed')}
                  className={`text-[10px] font-bold px-2.5 py-1 rounded-lg transition-all ${
                    summaryFilter === f.id
                      ? 'bg-slate-700 text-white shadow-sm'
                      : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* TOP: Multi-Strategy Daily Comparison Matrix */}
          <div className="bg-[#0e1526] border border-indigo-500/30 rounded-2xl p-3.5 space-y-2.5 shadow-md">
            <div className="flex items-center justify-between pb-1.5 border-b border-slate-800/80">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-indigo-400" />
                <span className="text-xs font-extrabold text-slate-100 tracking-tight">
                  Multi-Strategy Daily Comparison Matrix
                </span>
                <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  {executiveSummary.isLatest ? 'Today' : executiveSummary.asOfDate}
                </span>
              </div>
              <span className="text-[10px] font-mono text-slate-400">Max {maxPositions} Assets · 0% Leverage</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead>
                  <tr className="text-[10px] text-slate-400 border-b border-slate-800">
                    <th className="py-1.5 px-2">Strategy</th>
                    <th className="py-1.5 px-2">Added ({executiveSummary.isLatest ? 'Today' : executiveSummary.asOfDate})</th>
                    <th className="py-1.5 px-2">Removed / Trimmed</th>
                    <th className="py-1.5 px-2">Cash Buffer</th>
                    <th className="py-1.5 px-2">1D P&L</th>
                    <th className="py-1.5 px-2">1Y Return</th>
                    <th className="py-1.5 px-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50">
                  {executiveSummary.portfolios.map(p => (
                    <tr key={p.strategy} className="hover:bg-slate-900/50 transition-colors">
                      <td className="py-2.5 px-2 font-bold text-slate-200 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className={`w-1.5 h-1.5 rounded-full ${
                            p.statusTone === 'emerald' ? 'bg-emerald-400' :
                            p.statusTone === 'blue' ? 'bg-blue-400' :
                            p.statusTone === 'amber' ? 'bg-amber-400' : 'bg-purple-400'
                          }`} />
                          <span>{p.strategyName.split(' ')[0]}</span>
                        </div>
                        <div className="text-[9px] text-slate-500 font-normal">
                          {p.strategyBadge}
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-emerald-400 font-bold whitespace-nowrap">
                        {p.added.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {p.added.map(a => (
                              <span
                                key={a.symbol}
                                onClick={() => onSelectTicker(a.symbol.replace(/[^a-zA-Z0-9.]/g, ''))}
                                className="px-1.5 py-0.5 rounded bg-emerald-950/40 border border-emerald-500/30 text-[10px] text-emerald-300 cursor-pointer hover:bg-emerald-900/50"
                              >
                                +{a.symbol}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-slate-600 font-normal">None</span>
                        )}
                      </td>
                      <td className="py-2.5 px-2 text-rose-400 font-bold whitespace-nowrap">
                        {p.removed.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {p.removed.map(r => (
                              <span
                                key={r.symbol}
                                onClick={() => onSelectTicker(r.symbol.replace(/[^a-zA-Z0-9.]/g, ''))}
                                className="px-1.5 py-0.5 rounded bg-rose-950/40 border border-rose-500/30 text-[10px] text-rose-300 cursor-pointer hover:bg-rose-900/50"
                              >
                                -{r.symbol}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-slate-600 font-normal">None</span>
                        )}
                      </td>
                      <td className="py-2.5 px-2 text-amber-300 font-bold whitespace-nowrap">
                        {p.cashWeight}%
                        <div className="text-[9px] text-slate-500 font-normal">
                          {formatCurrency(p.cashBalance, 'USD', targetCurrency, krwUsdRate)}
                        </div>
                      </td>
                      <td className={`py-2.5 px-2 font-bold whitespace-nowrap ${p.dailyChangePct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {p.dailyChangePct >= 0 ? '+' : ''}{p.dailyChangePct}%
                      </td>
                      <td className={`py-2.5 px-2 font-bold whitespace-nowrap ${p.totalReturnPct >= 0 ? 'text-slate-200' : 'text-rose-300'}`}>
                        {p.totalReturnPct >= 0 ? '+' : ''}{p.totalReturnPct}%
                      </td>
                      <td className="py-2.5 px-2 text-right whitespace-nowrap">
                        <button
                          onClick={() => handleInspectStrategy(p.strategy)}
                          className="text-[10px] px-2.5 py-1 rounded-lg bg-indigo-600/30 text-indigo-300 hover:bg-indigo-600/50 border border-indigo-500/40 font-bold transition-all"
                        >
                          Deep Dive →
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 4 Strategy Executive Action Cards */}
          <div className="space-y-3.5">
            {executiveSummary.portfolios.map((portfolio: DailyPortfolioAction) => {
              const showAdded = summaryFilter === 'all' || summaryFilter === 'added';
              const showRemoved = summaryFilter === 'all' || summaryFilter === 'removed';

              const toneBorder =
                portfolio.statusTone === 'emerald' ? 'border-emerald-500/30' :
                portfolio.statusTone === 'blue' ? 'border-blue-500/30' :
                portfolio.statusTone === 'amber' ? 'border-amber-500/30' : 'border-purple-500/30';

              const toneBadge =
                portfolio.statusTone === 'emerald' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' :
                portfolio.statusTone === 'blue' ? 'bg-blue-500/20 text-blue-300 border-blue-500/40' :
                portfolio.statusTone === 'amber' ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' :
                'bg-purple-500/20 text-purple-300 border-purple-500/40';

              return (
                <div
                  key={portfolio.strategy}
                  className={`bg-[#0e1526] border ${toneBorder} rounded-2xl p-3.5 space-y-3 shadow-md`}
                >
                  {/* Strategy Header Row */}
                  <div className="flex items-center justify-between pb-2 border-b border-slate-800/80">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-sm text-slate-100">
                          {portfolio.strategyName}
                        </span>
                        <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded-full border ${toneBadge}`}>
                          {portfolio.statusLabel}
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {portfolio.strategyBadge} • {portfolio.holdingsCount} Tickers (Max 10 Limit)
                      </span>
                    </div>

                    <div className="text-right">
                      <div className={`flex items-center gap-1 font-mono font-extrabold text-xs justify-end ${portfolio.dailyChangePct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                        Today: {portfolio.dailyChangePct >= 0 ? '+' : ''}{portfolio.dailyChangePct}%
                      </div>
                      <div className="text-[9px] font-mono text-slate-400">
                        {timeframe} Return: <strong className={portfolio.totalReturnPct >= 0 ? 'text-slate-200' : 'text-rose-300'}>{portfolio.totalReturnPct >= 0 ? '+' : ''}{portfolio.totalReturnPct}%</strong>
                      </div>
                    </div>
                  </div>

                  {/* Portfolio Exposure Bar */}
                  <div className="bg-slate-950/60 p-2 rounded-xl border border-slate-800/70 space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-mono">
                      <span className="text-slate-300">
                        Equity: <strong className="text-indigo-400">{portfolio.equityWeight}%</strong> ({portfolio.holdingsCount} Stocks)
                      </span>
                      <span className="text-slate-300">
                        Cash Buffer: <strong className="text-amber-400">{portfolio.cashWeight}%</strong> ({formatCurrency(portfolio.cashBalance, 'USD', targetCurrency, krwUsdRate)})
                      </span>
                    </div>
                    {/* Visual Segmented Bar */}
                    <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden flex">
                      <div
                        style={{ width: `${portfolio.equityWeight}%` }}
                        className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500"
                      />
                      <div
                        style={{ width: `${portfolio.cashWeight}%` }}
                        className="h-full bg-amber-400"
                      />
                    </div>
                  </div>

                  {/* 🟢 ADDED TODAY / DATE */}
                  {showAdded && portfolio.added.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[10px] font-bold font-mono text-emerald-400 flex items-center gap-1 uppercase tracking-wider">
                        <ArrowUpRight className="w-3 h-3 text-emerald-400" />
                        What Was Added on {executiveSummary.isLatest ? 'Today' : executiveSummary.asOfDate} (+{portfolio.added.length})
                      </div>
                      <div className="space-y-1.5">
                        {portfolio.added.map((item) => (
                          <div
                            key={item.symbol}
                            onClick={() => onSelectTicker(item.symbol.replace(/[^a-zA-Z0-9.]/g, ''))}
                            className="bg-emerald-950/20 hover:bg-emerald-950/30 border border-emerald-500/30 rounded-xl p-2.5 transition-all cursor-pointer flex flex-col gap-1"
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <span className="font-mono font-bold text-xs text-emerald-300 bg-emerald-900/40 px-1.5 py-0.5 rounded border border-emerald-500/40">
                                  +{item.symbol}
                                </span>
                                <span className="text-xs font-medium text-slate-200 truncate max-w-[170px]">
                                  {item.name}
                                </span>
                              </div>
                              <div className="text-right font-mono text-xs">
                                <span className="text-emerald-400 font-bold">
                                  {item.action}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                              <span>Price: <strong className="text-slate-200">{formatCurrency(item.price, item.currency || 'USD', targetCurrency, krwUsdRate)}</strong> • Weight: <strong className="text-indigo-300">{item.weight}%</strong></span>
                              <span className="flex items-center gap-1 text-slate-400">
                                <Clock className="w-2.5 h-2.5" />
                                {item.timestamp}
                              </span>
                            </div>

                            <p className="text-[10px] text-slate-300 leading-snug">
                              <span className="text-slate-400 font-mono">Rationale: </span>{item.reason}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 🔴 REMOVED / TRIMMED */}
                  {showRemoved && portfolio.removed.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[10px] font-bold font-mono text-rose-400 flex items-center gap-1 uppercase tracking-wider">
                        <ArrowDownRight className="w-3 h-3 text-rose-400" />
                        What Was Removed / Trimmed on {executiveSummary.isLatest ? 'Today' : executiveSummary.asOfDate} (-{portfolio.removed.length})
                      </div>
                      <div className="space-y-1.5">
                        {portfolio.removed.map((item) => (
                          <div
                            key={item.symbol}
                            onClick={() => onSelectTicker(item.symbol.replace(/[^a-zA-Z0-9.]/g, ''))}
                            className="bg-rose-950/20 hover:bg-rose-950/30 border border-rose-500/30 rounded-xl p-2.5 transition-all cursor-pointer flex flex-col gap-1"
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <span className="font-mono font-bold text-xs text-rose-300 bg-rose-900/40 px-1.5 py-0.5 rounded border border-rose-500/40">
                                  -{item.symbol}
                                </span>
                                <span className="text-xs font-medium text-slate-200 truncate max-w-[170px]">
                                  {item.name}
                                </span>
                              </div>
                              <div className="text-right font-mono text-xs">
                                <span className="text-rose-400 font-bold">
                                  {item.action}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                              <span>Exit: <strong className="text-slate-200">{formatCurrency(item.price, item.currency || 'USD', targetCurrency, krwUsdRate)}</strong> {item.realizedPnlPct !== undefined && (
                                <span className={item.realizedPnlPct >= 0 ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                                  (P&L: {item.realizedPnlPct >= 0 ? '+' : ''}{item.realizedPnlPct}%)
                                </span>
                              )}</span>
                              <span className="flex items-center gap-1 text-slate-400">
                                <Clock className="w-2.5 h-2.5" />
                                {item.timestamp}
                              </span>
                            </div>

                            <p className="text-[10px] text-slate-300 leading-snug">
                              <span className="text-slate-400 font-mono">Rationale: </span>{item.reason}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Portfolio Daily Key Focus Note */}
                  <div className="bg-slate-950/40 p-2 rounded-xl border border-slate-800/60 text-[11px] text-slate-300 italic">
                    💡 {portfolio.keyFocusNote}
                  </div>

                  {/* Action Button: Jump Directly to Deep Dive for this strategy */}
                  <div className="pt-1">
                    <button
                      onClick={() => handleInspectStrategy(portfolio.strategy)}
                      className="w-full py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800/80 border border-slate-800 text-indigo-300 font-bold text-xs flex items-center justify-center gap-1.5 transition-all group"
                    >
                      <span>Inspect {portfolio.strategyName} Deep Dive</span>
                      <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* VIEW MODE C: HOLDINGS & CASH INFOMAX (ALL 4 STRATEGIES AT A GLANCE)       */}
      {/* ========================================================================= */}
      {viewMode === 'holdings' && (() => {
        const avgCashPct = Number(
          (
            allStrategySnapshots.reduce((sum, s) => sum + s.cashPct, 0) /
            (allStrategySnapshots.length || 1)
          ).toFixed(1)
        );
        const avgInvestedPct = Number((100 - avgCashPct).toFixed(1));

        const getSegMeta = (symbol: string) => {
          const clean = symbol.replace(/[^a-zA-Z0-9.]/g, '');
          const seg = stockSegmentMap.get(clean) || 'Other';
          return { seg, ...SEGMENT_STYLE[seg] };
        };

        // Build unified cross-strategy consensus matrix rows
        const symbolAgg = new Map<string, {
          symbol: string;
          segment: IndustrySegment;
          weights: Record<StrategyType, number | null>;
          count: number;
          avgWeight: number;
        }>();

        for (const snap of allStrategySnapshots) {
          for (const h of snap.result.currentHoldings) {
            const cleanSym = h.symbol.replace(/[^a-zA-Z0-9.]/g, '');
            const row = symbolAgg.get(cleanSym) || {
              symbol: cleanSym,
              segment: stockSegmentMap.get(cleanSym) || 'Other',
              weights: {
                momentum: null,
                mean_reversion: null,
                target_vol: null,
                put_selling: null,
              },
              count: 0,
              avgWeight: 0,
            };
            row.weights[snap.id] = h.weight;
            symbolAgg.set(cleanSym, row);
          }
        }

        const matrixRows = Array.from(symbolAgg.values())
          .map((row) => {
            const vals = Object.values(row.weights).filter((v): v is number => v !== null);
            const count = vals.length;
            const avgWeight = vals.reduce((a, b) => a + b, 0) / 4;
            return { ...row, count, avgWeight };
          })
          .sort(
            (a, b) =>
              SEGMENT_STYLE[a.segment].order - SEGMENT_STYLE[b.segment].order ||
              b.count - a.count ||
              b.avgWeight - a.avgWeight
          );

        return (
          <div className="space-y-3.5">
            {/* Compact Infomax Header + Quick Parameter Strip */}
            <div className="bg-[#0e1526] border border-slate-800 rounded-2xl p-3.5 space-y-2.5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-slate-300 shrink-0" />
                  <div>
                    <h3 className="font-extrabold text-sm text-slate-100">
                      All-Strategy Holdings &amp; Cash Infomax
                    </h3>
                    <p className="text-[10px] font-mono text-slate-400">
                      {timeframe} Horizon · Max {maxPositions} Positions · Desk Avg: {avgInvestedPct}% Invested / <strong className="text-amber-300">{avgCashPct}% Cash</strong>
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const hdr = ['Strategy', 'Segment', 'Symbol', 'Name', 'WeightPct', 'CashPct', 'Shares', 'ValueUSD', 'ReturnPct'];
                    const rows: (string | number)[][] = [];
                    for (const snap of allStrategySnapshots) {
                      for (const h of snap.result.currentHoldings) {
                        const segMeta = getSegMeta(h.symbol);
                        rows.push([
                          snap.shortLabel,
                          `"${segMeta.label}"`,
                          h.symbol,
                          `"${h.name.replace(/"/g, '""')}"`,
                          h.weight,
                          snap.cashPct,
                          h.shares,
                          h.value,
                          h.returnPct,
                        ]);
                      }
                      rows.push([
                        snap.shortLabel,
                        '"Cash Reserve"',
                        'CASH',
                        '"Uninvested Cash Reserve (5.0% Yield)"',
                        snap.cashPct,
                        snap.cashPct,
                        0,
                        snap.result.cashBalance,
                        5.0,
                      ]);
                    }
                    const csv = [hdr.join(','), ...rows.map(r => r.join(','))].join('\n');
                    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `alphapulse-all-holdings-${timeframe}.csv`;
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-[10px] font-mono font-bold flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Download className="w-3 h-3 text-slate-400" />
                  Export Holdings CSV
                </button>
              </div>

              {/* Quick Parameter Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
                <div className="flex items-center gap-1">
                  <span className="text-slate-400">Span:</span>
                  {(['6M', '1Y', '3Y'] as const).map((tf) => (
                    <button
                      type="button"
                      key={tf}
                      onClick={() => setTimeframe(tf)}
                      className={`px-1.5 py-0.5 rounded font-bold cursor-pointer ${
                        timeframe === tf
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-slate-200'
                      }`}
                    >
                      {tf}
                    </button>
                  ))}
                  <span className="text-slate-600 mx-0.5">|</span>
                  <span className="text-slate-400">Max:</span>
                  {[5, 8, 10].map((n) => (
                    <button
                      type="button"
                      key={n}
                      onClick={() => setMaxPositions(n)}
                      className={`px-1.5 py-0.5 rounded font-bold cursor-pointer ${
                        maxPositions === n
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-slate-200'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1 flex-wrap">
                  <span className="text-slate-400">Vol:</span>
                  {[10, 15, 20, 25].map((v) => (
                    <button
                      type="button"
                      key={v}
                      onClick={() => setTargetVolatility(v)}
                      className={`px-1.5 py-0.5 rounded font-bold cursor-pointer ${
                        targetVolatility === v
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-slate-200'
                      }`}
                    >
                      {v}%
                    </button>
                  ))}
                  <span className="text-slate-600 mx-0.5">|</span>
                  <span className="text-slate-400">Wheel:</span>
                  {[0.20, 0.25, 0.30].map((d) => (
                    <button
                      type="button"
                      key={d}
                      onClick={() => setOptionsDelta(d)}
                      className={`px-1.5 py-0.5 rounded font-bold cursor-pointer ${
                        Math.abs(optionsDelta - d) < 0.001
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-slate-200'
                      }`}
                    >
                      {Math.round(d * 100)}D
                    </button>
                  ))}
                </div>
              </div>

              {/* Unified Industry Segment Color Key */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 border-t border-slate-800/70 text-[10px] font-mono text-slate-300">
                <span className="text-slate-500">Industry Key:</span>
                {ORDERED_SEGMENTS.map((seg) => (
                  <span key={seg} className="inline-flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-xs ${SEGMENT_STYLE[seg].bar}`} />
                    <span>{SEGMENT_STYLE[seg].label}</span>
                  </span>
                ))}
                <span className="inline-flex items-center gap-1.5 text-amber-300">
                  <span className="w-2 h-2 rounded-xs bg-amber-500/80" />
                  <span>Cash</span>
                </span>
              </div>

              {/* Compact 4-Strategy Cash vs Invested Summary Bar */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-0.5">
                {allStrategySnapshots.map((snap) => (
                  <button
                    type="button"
                    key={snap.id}
                    onClick={() => handleInspectStrategy(snap.id)}
                    className="text-left bg-slate-950/70 hover:bg-slate-900 border border-slate-800/90 hover:border-slate-700 rounded-xl p-2 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono">
                      <span className="font-bold text-slate-200">{snap.shortLabel}</span>
                      <span className={`tabular-nums font-bold ${snap.result.totalReturn >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {snap.result.totalReturn >= 0 ? '+' : ''}{snap.result.totalReturn}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden flex mt-1.5">
                      <div
                        className="bg-indigo-500/80 h-full"
                        style={{ width: `${snap.investedPct}%` }}
                      />
                      <div
                        className="bg-amber-500/80 h-full"
                        style={{ width: `${snap.cashPct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[9px] font-mono mt-1 tabular-nums">
                      <span className="text-slate-300">{snap.investedPct}% Inv ({snap.result.currentHoldings.length})</span>
                      <span className="text-amber-300 font-bold">{snap.cashPct}% Cash</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* 4 Compact Infomax Strategy Allocation Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {allStrategySnapshots.map((snap) => {
                const { result: sim, cashPct, investedPct } = snap;
                const sortedHoldings = [...sim.currentHoldings].sort((a, b) => {
                  const sa = getSegMeta(a.symbol).order;
                  const sb = getSegMeta(b.symbol).order;
                  return sa - sb || b.weight - a.weight;
                });

                return (
                  <div
                    key={snap.id}
                    className="bg-[#0e1526] border border-slate-800 rounded-2xl p-3 space-y-2.5 flex flex-col justify-between shadow-sm"
                  >
                    <div className="space-y-2">
                      {/* Card Title */}
                      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-800/80">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-extrabold text-xs text-slate-100 truncate">
                              {snap.shortLabel}
                            </span>
                            <span className="text-[9px] font-mono text-slate-400">
                              · {sim.strategyBadge}
                            </span>
                          </div>
                          <div className="text-[9px] font-mono text-slate-400 mt-0.5 truncate tabular-nums">
                            {sim.currentHoldings.length} Holdings · {formatCurrency(sim.portfolioValue, 'USD', targetCurrency, krwUsdRate)}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleInspectStrategy(snap.id)}
                          className="text-[10px] font-mono font-bold text-slate-300 hover:text-white flex items-center gap-0.5 shrink-0 cursor-pointer"
                        >
                          <span>Deep Dive</span>
                          <ChevronRight className="w-3 h-3" />
                        </button>
                      </div>

                      {/* Industry-Grouped Segmented Allocation Bar (Holdings + Cash) */}
                      <div className="space-y-1">
                        <div className="h-2 w-full rounded-full bg-slate-900 overflow-hidden flex gap-px">
                          {sortedHoldings.map((h) => {
                            const segMeta = getSegMeta(h.symbol);
                            return (
                              <div
                                key={h.symbol}
                                title={`${h.symbol} (${segMeta.label}): ${h.weight}%`}
                                className={`${segMeta.bar} h-full`}
                                style={{ width: `${Math.max(1, h.weight)}%` }}
                              />
                            );
                          })}
                          {cashPct > 0 && (
                            <div
                              title={`Cash Reserve: ${cashPct}%`}
                              className="bg-amber-500/80 h-full"
                              style={{ width: `${cashPct}%` }}
                            />
                          )}
                        </div>
                        <div className="flex items-center justify-between text-[9px] font-mono text-slate-400 tabular-nums">
                          <span>Invested: <strong className="text-slate-200">{investedPct}%</strong></span>
                          <span>Cash: <strong className="text-amber-300">{cashPct}%</strong></span>
                        </div>
                      </div>

                      {/* Compact Infomax Holdings Table */}
                      <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 overflow-hidden">
                        <table className="w-full text-[10px] font-mono">
                          <thead className="bg-slate-900/90 text-slate-400 border-b border-slate-800/80">
                            <tr>
                              <th className="py-1 px-2 text-left">Asset</th>
                              <th className="py-1 px-1.5 text-right">Wt %</th>
                              <th className="py-1 px-1.5 text-right">Value</th>
                              <th className="py-1 px-2 text-right">Ret %</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/50">
                            {sortedHoldings.map((h) => {
                              const cleanSym = h.symbol.replace(/[^a-zA-Z0-9.]/g, '');
                              const segMeta = getSegMeta(h.symbol);
                              const isWheelCall = snap.id === 'put_selling' && h.name.includes('Wheel:');
                              return (
                                <tr
                                  key={h.symbol}
                                  onClick={() => onSelectTicker(cleanSym)}
                                  className="hover:bg-slate-900/80 cursor-pointer"
                                >
                                  <td className="py-1 px-2">
                                    <div className="flex items-center gap-1.5 min-w-0">
                                      <span className={`w-1.5 h-1.5 rounded-xs shrink-0 ${segMeta.bar}`} />
                                      <span className="font-bold text-slate-100">{h.symbol}</span>
                                      <span className={`text-[8px] truncate ${segMeta.text} opacity-80`}>
                                        {segMeta.short}
                                      </span>
                                      {snap.id === 'put_selling' && (
                                        <span className="text-[8px] text-slate-400 font-semibold">
                                          · {isWheelCall ? 'CC' : 'CSP'}
                                        </span>
                                      )}
                                    </div>
                                  </td>
                                  <td className="py-1 px-1.5 text-right text-slate-200 font-bold tabular-nums">
                                    {h.weight}%
                                  </td>
                                  <td className="py-1 px-1.5 text-right text-slate-300 tabular-nums">
                                    {formatCurrency(h.value, 'USD', targetCurrency, krwUsdRate)}
                                  </td>
                                  <td className={`py-1 px-2 text-right font-bold tabular-nums ${
                                    h.returnPct >= 0 ? 'text-emerald-400' : 'text-rose-400'
                                  }`}>
                                    {h.returnPct >= 0 ? '+' : ''}{h.returnPct}%
                                  </td>
                                </tr>
                              );
                            })}

                            {/* Explicit Cash Row */}
                            <tr className="bg-amber-950/15 border-t border-amber-500/25">
                              <td className="py-1.5 px-2">
                                <div className="flex items-center gap-1.5">
                                  <span className="w-1.5 h-1.5 rounded-xs bg-amber-500/80 shrink-0" />
                                  <span className="font-extrabold text-amber-300">CASH</span>
                                  <span className="text-[8px] text-amber-400/75">5.0% RF</span>
                                </div>
                              </td>
                              <td className="py-1.5 px-1.5 text-right font-extrabold text-amber-300 tabular-nums">
                                {cashPct}%
                              </td>
                              <td className="py-1.5 px-1.5 text-right text-amber-200/90 tabular-nums">
                                {formatCurrency(sim.cashBalance, 'USD', targetCurrency, krwUsdRate)}
                              </td>
                              <td className="py-1.5 px-2 text-right text-emerald-400 font-bold tabular-nums">
                                +5.0%
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Cross-Strategy Consensus Matrix Table (Holdings + Cash % side by side) */}
            <div className="bg-[#0e1526] border border-slate-800 rounded-2xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between pb-1.5 border-b border-slate-800/80">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
                  <PieChart className="w-4 h-4 text-slate-400" />
                  Cross-Strategy Allocation Matrix
                </div>
                <span className="text-[10px] font-mono text-slate-400">
                  {matrixRows.length} Unique Tickers · Grouped by Segment
                </span>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/70">
                <table className="w-full text-[10px] font-mono whitespace-nowrap">
                  <thead className="bg-slate-900 border-b border-slate-800 text-slate-400">
                    <tr>
                      <th className="py-1.5 px-2.5 text-left">Ticker</th>
                      <th className="py-1.5 px-2 text-left">Segment</th>
                      <th className="py-1.5 px-2 text-center">Overlap</th>
                      <th className="py-1.5 px-2 text-right">Mom</th>
                      <th className="py-1.5 px-2 text-right">MeanRev</th>
                      <th className="py-1.5 px-2 text-right">Vol {targetVolatility}%</th>
                      <th className="py-1.5 px-2 text-right">Wheel</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {matrixRows.map((row) => {
                      const segMeta = SEGMENT_STYLE[row.segment];
                      const fmtW = (v: number | null) =>
                        v === null ? (
                          <span className="text-slate-700">—</span>
                        ) : (
                          <span className="text-slate-100 font-bold tabular-nums">{v}%</span>
                        );
                      return (
                        <tr
                          key={row.symbol}
                          onClick={() => onSelectTicker(row.symbol)}
                          className="hover:bg-slate-900/70 cursor-pointer"
                        >
                          <td className="py-1.5 px-2.5 font-extrabold text-slate-100">
                            <span className="inline-flex items-center gap-1.5">
                              <span className={`w-1.5 h-1.5 rounded-xs ${segMeta.bar}`} />
                              {row.symbol}
                            </span>
                          </td>
                          <td className={`py-1.5 px-2 ${segMeta.text}`}>
                            {segMeta.short}
                          </td>
                          <td className="py-1.5 px-2 text-center tabular-nums">
                            <span className={row.count >= 3 ? 'text-slate-100 font-bold' : 'text-slate-400'}>
                              {row.count}/4
                            </span>
                          </td>
                          <td className="py-1.5 px-2 text-right">{fmtW(row.weights.momentum)}</td>
                          <td className="py-1.5 px-2 text-right">{fmtW(row.weights.mean_reversion)}</td>
                          <td className="py-1.5 px-2 text-right">{fmtW(row.weights.target_vol)}</td>
                          <td className="py-1.5 px-2 text-right">{fmtW(row.weights.put_selling)}</td>
                        </tr>
                      );
                    })}

                    {/* Pinned Cash % Summary Row */}
                    <tr className="bg-amber-950/20 border-t-2 border-amber-500/35 font-extrabold tabular-nums">
                      <td className="py-2 px-2.5 text-amber-300">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-xs bg-amber-500/80" />
                          CASH %
                        </span>
                      </td>
                      <td className="py-2 px-2 text-amber-400/75 font-normal">Reserve</td>
                      <td className="py-2 px-2 text-center text-[9px] text-amber-300/80">
                        Avg {avgCashPct}%
                      </td>
                      {allStrategySnapshots.map((snap) => (
                        <td key={snap.id} className="py-2 px-2 text-right text-amber-300">
                          {snap.cashPct}%
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
      })()}
      {/* ========================================================================= */}
      {/* VIEW MODE B: DEEP-DIVE STRATEGY WORKBENCH (FULL ANALYTICAL CONTROLS & LOG) */}
      {/* ========================================================================= */}
      {viewMode === 'workbench' && (
        <div className="space-y-4">
          {/* Back to Executive Briefing Shortcut */}
          <button
            onClick={() => setViewMode('summary')}
            className="w-full py-1.5 px-3 rounded-xl bg-indigo-950/30 hover:bg-indigo-950/50 border border-indigo-500/30 text-indigo-300 text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>← Back to Daily Executive Action Briefing (All 4 Portfolios)</span>
          </button>

          {/* Strategy Selector Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-[#0e1526] p-1.5 rounded-2xl border border-slate-800">
            {[
              { id: 'momentum', label: 'Momentum', badge: 'Relative Strength' },
              { id: 'mean_reversion', label: 'Mean Revert', badge: 'RSI / Bollinger' },
              { id: 'target_vol', label: 'Target Vol', badge: `${targetVolatility}% Risk Parity` },
              { id: 'put_selling', label: 'Option Wheel', badge: `${Math.round(optionsDelta * 100)}D • ${optionsProfitTarget}% Target` },
            ].map(tab => {
              const isActive = selectedStrategy === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setSelectedStrategy(tab.id as StrategyType)}
                  className={`py-2 px-2.5 rounded-xl text-left transition-all relative ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-900/40'
                      : 'bg-slate-900/60 hover:bg-slate-800/80 text-slate-400 hover:text-slate-200 border border-slate-800/60'
                  }`}
                >
                  <div className="text-xs font-bold leading-tight truncate">
                    {tab.label}
                  </div>
                  <div className={`text-[9px] font-mono mt-0.5 truncate ${isActive ? 'text-indigo-200' : 'text-slate-500'}`}>
                    {tab.badge}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Strategy Overview & Execution Rules Box */}
          <div className="bg-[#0e1526] border border-slate-800 rounded-2xl p-3.5 space-y-2.5 shadow-sm">
            <div className="flex items-center justify-between pb-1.5 border-b border-slate-800/80">
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-slate-100">
                  {result.strategyName}
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  {result.strategyBadge}
                </span>
              </div>
              <span className="text-[10px] text-slate-400 font-mono">
                Max {maxPositions} Stocks • Cash Buffer
              </span>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              {result.strategyDescription}
            </p>

            {/* Execution Rules Checklist */}
            <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/80 space-y-1.5">
              <div className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                Core Execution Rules & Constraints:
              </div>
              <ul className="space-y-1">
                {result.executionRules.map((rule, idx) => (
                  <li key={idx} className="text-[11px] text-slate-300 flex items-start gap-1.5">
                    <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Interactive Configuration Controls */}
          <div className="bg-[#0e1526] border border-slate-800 rounded-2xl p-3.5 space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-slate-200">
              <span className="flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-indigo-400" />
                Simulation Parameters
              </span>
              <span className="text-[10px] text-slate-500 font-mono">No Margin / 0% Leverage</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
              {/* Timeframe */}
              <div>
                <label className="text-[10px] text-slate-400 block mb-1">Time Horizon:</label>
                <div className="flex bg-slate-900 p-0.5 rounded-xl border border-slate-800">
                  {(['6M', '1Y', '3Y'] as ('6M' | '1Y' | '3Y')[]).map(tf => (
                    <button
                      key={tf}
                      onClick={() => setTimeframe(tf)}
                      className={`flex-1 py-1 text-[11px] font-mono font-bold rounded-lg transition-all ${
                        timeframe === tf ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {tf}
                    </button>
                  ))}
                </div>
              </div>

              {/* Max Positions (Constrained strictly 1 to 10) */}
              <div>
                <div className="flex justify-between text-[10px] text-slate-400 mb-1">
                  <span>Max Positions:</span>
                  <span className="font-mono text-emerald-400 font-bold">{maxPositions} Tickers (Max 10)</span>
                </div>
                <input
                  type="range"
                  min="3"
                  max="10"
                  step="1"
                  value={maxPositions}
                  onChange={(e) => setMaxPositions(parseInt(e.target.value))}
                  className="w-full accent-indigo-500 cursor-pointer"
                />
              </div>

              {/* Capital */}
              <div>
                <label className="text-[10px] text-slate-400 block mb-1">Starting Capital ($):</label>
                <select
                  value={initialCapital}
                  onChange={(e) => setInitialCapital(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-800 text-slate-200 rounded-xl px-2.5 py-1.5 font-mono text-xs focus:outline-none focus:border-indigo-500"
                >
                  <option value="50000">$50,000 USD</option>
                  <option value="100000">$100,000 USD</option>
                  <option value="250000">$250,000 USD</option>
                  <option value="1000000">$1,000,000 USD</option>
                </select>
              </div>
            </div>

            {/* Target Volatility Configuration Controls */}
            {selectedStrategy === 'target_vol' && (
              <div className="pt-2.5 border-t border-slate-800/60 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10px] text-slate-400">
                    Annualized Volatility Ceiling:
                    <strong className="ml-1.5 font-mono text-amber-300">{targetVolatility}% Vol Target</strong>
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">
                    Cash Buffer: <strong className="text-emerald-400">{result.avgCashWeight}% avg</strong>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-center">
                  <div className="flex bg-slate-900 p-0.5 rounded-xl border border-slate-800 gap-0.5">
                    {[10, 12, 15, 18, 20, 25].map(vol => (
                      <button
                        type="button"
                        key={vol}
                        onClick={() => setTargetVolatility(vol)}
                        className={`flex-1 py-1 text-[10px] font-mono font-bold rounded-lg transition-all cursor-pointer ${
                          targetVolatility === vol
                            ? 'bg-indigo-600 text-white shadow'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {vol}%
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-slate-500">10%</span>
                    <input
                      type="range"
                      min="10"
                      max="25"
                      step="1"
                      value={targetVolatility}
                      onChange={(e) => setTargetVolatility(parseInt(e.target.value, 10))}
                      className="flex-1 accent-amber-500 cursor-pointer"
                      aria-label="Target Volatility Percentage"
                    />
                    <span className="text-[10px] font-mono text-slate-500">25%</span>
                  </div>
                </div>
              </div>
            )}

            {/* Option-Specific Configuration Controls */}
            {selectedStrategy === 'put_selling' && (
              <div className="space-y-2 pt-2 border-t border-slate-800/60 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <div className="flex justify-between text-[10px] text-slate-400 mb-1">
                      <span>Sell Put Strike Delta:</span>
                      <span className="font-mono text-indigo-400 font-bold">
                        {Math.round(optionsDelta * 100)}D ({optionsDelta.toFixed(2)}Δ • ~{((0.24 - optionsDelta * 0.55) * 100).toFixed(1)}% OTM)
                      </span>
                    </div>
                    <div className="flex bg-slate-900 p-0.5 rounded-xl border border-slate-800 gap-0.5">
                      {[0.20, 0.25, 0.30].map(d => {
                        const isSelected = Math.abs(optionsDelta - d) < 0.001;
                        return (
                          <button
                            type="button"
                            key={d}
                            onClick={() => setOptionsDelta(d)}
                            className={`flex-1 py-1 text-[10px] font-mono font-bold rounded-lg transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-indigo-600 text-white shadow'
                                : 'text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            {Math.round(d * 100)}D ({d.toFixed(2)}Δ)
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-[10px] text-slate-400 mb-1">
                      <span>Profit Harvest Target:</span>
                      <span className="font-mono text-emerald-400 font-bold">
                        {optionsProfitTarget}% Max Profit {result.optionsStats ? `(~${result.optionsStats.avgDaysInTrade}d hold)` : ''}
                      </span>
                    </div>
                    <div className="flex bg-slate-900 p-0.5 rounded-xl border border-slate-800 gap-0.5">
                      {[50, 75].map(pt => {
                        const isSelected = optionsProfitTarget === pt;
                        return (
                          <button
                            type="button"
                            key={pt}
                            onClick={() => setOptionsProfitTarget(pt)}
                            className={`flex-1 py-1 text-[10px] font-mono font-bold rounded-lg transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-emerald-600 text-white shadow'
                                : 'text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            {pt}% Harvest
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Key Performance Metrics Dashboard */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
            <div className="bg-[#0e1526] p-2.5 rounded-2xl border border-emerald-500/30">
              <div className="text-[10px] font-medium text-slate-400 uppercase">Total Return</div>
              <div className={`text-lg font-mono font-extrabold mt-0.5 ${result.totalReturn >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {result.totalReturn >= 0 ? '+' : ''}{result.totalReturn}%
              </div>
              <div className="text-[9px] font-mono text-slate-500">
                vs SOXX {result.benchmarkReturn >= 0 ? '+' : ''}{result.benchmarkReturn}% (Alpha {result.alpha >= 0 ? '+' : ''}{result.alpha}%)
              </div>
            </div>

            <div className="bg-[#0e1526] p-2.5 rounded-2xl border border-slate-800">
              <div className="text-[10px] font-medium text-slate-400 uppercase">Sharpe / Sortino</div>
              <div className="text-lg font-mono font-extrabold text-indigo-300 mt-0.5">
                {result.sharpeRatio} <span className="text-xs text-slate-500 font-normal">/ {result.sortinoRatio}</span>
              </div>
              <div className="text-[9px] font-mono text-slate-500">
                CAGR: {result.cagr >= 0 ? '+' : ''}{result.cagr}%
              </div>
            </div>

            <div className="bg-[#0e1526] p-2.5 rounded-2xl border border-slate-800">
              <div className="text-[10px] font-medium text-slate-400 uppercase">Max Drawdown</div>
              <div className="text-lg font-mono font-extrabold text-rose-400 mt-0.5">
                {result.maxDrawdown}%
              </div>
              <div className="text-[9px] font-mono text-slate-500">
                Benchmark DD: {result.benchmarkDrawdown}%
              </div>
            </div>

            <div className="bg-[#0e1526] p-2.5 rounded-2xl border border-slate-800">
              <div className="text-[10px] font-medium text-slate-400 uppercase">Win Rate / PF</div>
              <div className="text-lg font-mono font-extrabold text-amber-300 mt-0.5">
                {result.winRate}% <span className="text-xs text-slate-500 font-normal">/ {result.profitFactor}x</span>
              </div>
              <div className="text-[9px] font-mono text-slate-500">
                {result.totalTrades} Closed Trades
              </div>
            </div>
          </div>

          {/* Interactive Equity Curve Visualization */}
          <div className="bg-[#0e1526] border border-slate-800 rounded-2xl p-3.5 space-y-2">
            <div className="flex items-center justify-between pb-1 border-b border-slate-800/60">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-200">
                  Equity Growth Curve
                </span>
                <div className="flex items-center gap-2 text-[10px] font-mono">
                  <span className="flex items-center gap-1 text-emerald-400">
                    <span className="w-2 h-0.5 bg-emerald-400 inline-block" /> Strategy
                  </span>
                  <span className="flex items-center gap-1 text-slate-400">
                    <span className="w-2 h-0.5 bg-slate-500 border-dashed inline-block" /> SOXX Benchmark
                  </span>
                </div>
              </div>

              <div className="text-right text-[10px] font-mono">
                <span className="text-slate-400">Portfolio: </span>
                <strong className="text-emerald-400">
                  {formatCurrency(activePoint.strategy, 'USD', targetCurrency, krwUsdRate)}
                </strong>
              </div>
            </div>

            {/* SVG Equity Chart */}
            <div
              className="relative w-full h-36 bg-slate-950/50 rounded-xl p-1 border border-slate-800/60 overflow-hidden"
              onMouseLeave={() => setHoverIdx(null)}
              onTouchEnd={() => setHoverIdx(null)}
            >
              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                preserveAspectRatio="none"
                className="w-full h-full overflow-visible"
                onMouseMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                  setHoverIdx(Math.round(ratio * (stratPoints.length - 1)));
                }}
                onTouchMove={(e) => {
                  if (e.touches[0]) {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const ratio = Math.max(0, Math.min(1, (e.touches[0].clientX - rect.left) / rect.width));
                    setHoverIdx(Math.round(ratio * (stratPoints.length - 1)));
                  }
                }}
              >
                <defs>
                  <linearGradient id="eq-grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
                  </linearGradient>
                </defs>

                {/* Benchmark Line */}
                {benchLine && (
                  <path
                    d={benchLine}
                    fill="none"
                    stroke="#64748b"
                    strokeWidth="1.5"
                    strokeDasharray="3 3"
                    opacity="0.75"
                  />
                )}

                {/* Strategy Area */}
                {stratArea && (
                  <path d={stratArea} fill="url(#eq-grad)" />
                )}

                {/* Strategy Line */}
                {stratLine && (
                  <path
                    d={stratLine}
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {/* Hover Cursor Vertical Line */}
                {activePoint && (
                  <>
                    <line
                      x1={activePoint.x}
                      y1="0"
                      x2={activePoint.x}
                      y2={svgH}
                      stroke="#a5b4fc"
                      strokeWidth="1"
                      strokeDasharray="2 2"
                      opacity="0.8"
                    />
                    <circle
                      cx={activePoint.x}
                      cy={activePoint.y}
                      r="3.5"
                      fill="#10b981"
                      stroke="#ffffff"
                      strokeWidth="2"
                    />
                  </>
                )}
              </svg>
            </div>

            {/* Scrub inspection bar */}
            <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 px-1">
              <span>Date: {activePoint.date}</span>
              <span>Cash Buffer: <strong className="text-amber-400">{activePoint.cashWeight}%</strong></span>
              <span>Benchmark: {formatCurrency(activeBench.benchmark, 'USD', targetCurrency, krwUsdRate)}</span>
            </div>
          </div>

          {/* SPECIAL SECTION FOR OPTIONS: PUT SELLING & EXERCISE EXIT LIFECYCLE ROADMAP */}
          {selectedStrategy === 'put_selling' && result.optionsStats && (
            <div className="bg-gradient-to-br from-indigo-950/30 via-[#0e1628] to-slate-900 border border-indigo-500/40 rounded-2xl p-4 space-y-3.5 shadow-md">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-indigo-900/40">
                <div className="flex items-center gap-2">
                  <RotateCcw className="w-4 h-4 text-indigo-400" />
                  <h3 className="font-bold text-sm text-slate-100">
                    The Wheel & Rescue Collar Exit Protocol
                  </h3>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                    {result.optionsStats.wheelRecoveryRate}% RECOVERY RATE
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setAuditFilter('all');
                      setAuditTickerFilter('ALL');
                      setAuditModalOpen(true);
                    }}
                    className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white border border-indigo-400/50 flex items-center gap-1 transition-colors cursor-pointer shadow-sm"
                  >
                    <ListOrdered className="w-3 h-3" />
                    <span>Audit Trail ({(result.fullTradeLog || result.tradeLog).length})</span>
                  </button>
                </div>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">
                When selling cash-secured puts, assignment risk is inevitable during market corrections. This 4-step institutional playbook guarantees a systematic, mathematically defined exit plan to prevent bag-holding:
              </p>

              {/* 4 Steps Roadmap */}
              <div className="space-y-2">
                {result.optionsStats.exitProtocolSteps.map((step) => (
                  <div
                    key={step.step}
                    className="bg-slate-950/60 border border-slate-800 rounded-xl p-3 flex items-start gap-3"
                  >
                    <div className="w-6 h-6 rounded-lg bg-indigo-600/30 border border-indigo-500/50 flex items-center justify-center font-mono font-bold text-xs text-indigo-300 shrink-0 mt-0.5">
                      {step.step}
                    </div>
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs text-slate-200">
                          {step.name}
                        </span>
                        <span className="text-[9px] font-mono text-slate-400 italic">
                          Trigger: {step.trigger}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300">
                        <strong className="text-amber-300">Action: </strong>{step.action}
                      </p>
                      <p className="text-[10px] text-emerald-400/90 font-mono">
                        ✓ Outcome: {step.outcome}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Option Analytics Grid */}
              <div className="grid grid-cols-3 gap-2 pt-1 font-mono text-center text-xs">
                <div className="bg-slate-950/40 p-2 rounded-xl border border-slate-800">
                  <div className="text-[9px] text-slate-400">Put Assignment Rate</div>
                  <div className="font-bold text-slate-200 mt-0.5">{result.optionsStats.assignmentRate}%</div>
                  <div className="text-[8px] text-slate-500">{result.optionsStats.totalContractsTraded} contracts • {result.optionsStats.avgDaysInTrade}d avg</div>
                </div>
                <div className="bg-slate-950/40 p-2 rounded-xl border border-slate-800">
                  <div className="text-[9px] text-slate-400">Wheel Recovery Win</div>
                  <div className="font-bold text-emerald-400 mt-0.5">{result.optionsStats.wheelRecoveryRate}%</div>
                  <div className="text-[8px] text-slate-500">{result.optionsStats.rescueCollarTriggered} collar rescues</div>
                </div>
                <div className="bg-slate-950/40 p-2 rounded-xl border border-slate-800">
                  <div className="text-[9px] text-slate-400">Annualized Premium Yield</div>
                  <div className="font-bold text-indigo-300 mt-0.5">+{result.optionsStats.annualizedYield}%</div>
                  <div className="text-[8px] text-slate-500">{result.optionsStats.winRate}% option win rate</div>
                </div>
              </div>
            </div>
          )}

          {/* Current Portfolio Holdings & Cash Allocation (Max 10 tickers + Cash) */}
          <div className="bg-[#0e1526] border border-slate-800 rounded-2xl p-3.5 space-y-3">
            <div className="flex items-center justify-between pb-1.5 border-b border-slate-800/80">
              <div className="flex items-center gap-2">
                <PieChart className="w-4 h-4 text-emerald-400" />
                <h3 className="font-bold text-xs text-slate-200 uppercase tracking-wider">
                  Current Simulated Portfolio Holdings
                </h3>
              </div>
              <span className="text-[10px] font-mono text-slate-400">
                {result.currentHoldings.length} Assets / Max {maxPositions} Limit
              </span>
            </div>

            <div className="space-y-2">
              {result.currentHoldings.map((h) => (
                <div
                  key={h.symbol}
                  onClick={() => onSelectTicker(h.symbol.replace(/[^a-zA-Z0-9.]/g, ''))}
                  className="bg-slate-950/60 border border-slate-800/80 hover:border-indigo-500/50 rounded-xl p-2.5 transition-all cursor-pointer flex flex-col gap-1.5"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-extrabold text-xs text-slate-100 bg-slate-800 px-1.5 py-0.5 rounded">
                        {h.symbol}
                      </span>
                      <span className="text-xs text-slate-300 truncate max-w-[170px]">
                        {h.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-slate-200 font-bold">
                        {formatCurrency(h.value, 'USD', targetCurrency, krwUsdRate)}
                      </span>
                      <span className={`text-[10px] font-mono font-bold px-1.5 py-0.2 rounded ${
                        h.returnPct >= 0 ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                      }`}>
                        {h.returnPct >= 0 ? '+' : ''}{h.returnPct}%
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                    <span>Weight: <strong className="text-slate-200">{h.weight}%</strong> • {h.shares} Shares</span>
                    <span>Entry: {formatCurrency(h.entryPrice, h.currency || 'USD', targetCurrency, krwUsdRate)} • Current: {formatCurrency(h.currentPrice, h.currency || 'USD', targetCurrency, krwUsdRate)}</span>
                  </div>

                  <p className="text-[10px] text-slate-400 italic">
                    {h.rationale}
                  </p>
                </div>
              ))}

              {/* Cash Balance Row */}
              <div className="bg-emerald-950/20 border border-emerald-500/30 rounded-xl p-2.5 flex items-center justify-between font-mono text-xs">
                <div className="flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-emerald-400" />
                  <span className="font-bold text-slate-200">Uninvested Cash Balance (Yielding 5.0%)</span>
                </div>
                <div className="text-right">
                  <div className="font-extrabold text-emerald-300">
                    {formatCurrency(result.cashBalance, 'USD', targetCurrency, krwUsdRate)}
                  </div>
                  <div className="text-[9px] text-slate-400">
                    {((result.cashBalance / result.portfolioValue) * 100).toFixed(1)}% Cash Buffer (Strictly No Leverage)
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Monthly Return Performance Heatmap */}
          <div className="bg-[#0e1526] border border-slate-800 rounded-2xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between pb-1 border-b border-slate-800/80">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
                <Calendar className="w-4 h-4 text-indigo-400" />
                Monthly Returns Breakdown
              </div>
              <span className="text-[10px] font-mono text-slate-400">
                Avg: {result.cagr / 12 >= 0 ? '+' : ''}{(result.cagr / 12).toFixed(1)}% / mo
              </span>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5 text-center font-mono">
              {result.monthlyReturns.map((m) => (
                <div
                  key={`${m.year}-${m.month}`}
                  className={`p-2 rounded-xl border text-xs flex flex-col justify-between ${
                    m.returnPct >= 4 ? 'bg-emerald-600/25 border-emerald-500/50 text-emerald-200' :
                    m.returnPct > 0 ? 'bg-emerald-950/30 border-emerald-600/30 text-emerald-300' :
                    m.returnPct === 0 ? 'bg-slate-900 border-slate-800 text-slate-400' :
                    'bg-rose-950/30 border-rose-700/40 text-rose-300'
                  }`}
                >
                  <span className="text-[10px] text-slate-400">{m.month} &apos;{String(m.year).slice(-2)}</span>
                  <span className="font-extrabold text-xs mt-0.5">
                    {m.returnPct >= 0 ? '+' : ''}{m.returnPct}%
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Audit Trade Execution Log */}
          <div className="bg-[#0e1526] border border-slate-800 rounded-2xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between pb-1.5 border-b border-slate-800/80 gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
                <Zap className="w-4 h-4 text-amber-400" />
                Recent Strategy Trade Executions
              </div>
              <button
                type="button"
                onClick={() => {
                  setAuditFilter('all');
                  setAuditTickerFilter('ALL');
                  setAuditModalOpen(true);
                }}
                className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-lg bg-indigo-600/25 hover:bg-indigo-600/40 border border-indigo-500/40 text-indigo-200 flex items-center gap-1 transition-colors cursor-pointer"
              >
                <ListOrdered className="w-3 h-3" />
                <span>Full Audit Trail ({(result.fullTradeLog || result.tradeLog).length})</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>

            <div className="space-y-1.5">
              {result.tradeLog.map((tr) => {
                const actionLabel =
                  tr.action === 'SELL_PUT' ? 'PUT SOLD' :
                  tr.action === 'PUT_HARVEST' ? 'PUT HARVEST' :
                  tr.action === 'ASSIGNED' ? 'EXERCISED' :
                  tr.action === 'SELL_CALL_WHEEL' ? 'WHEEL CALL' :
                  tr.action === 'CALLED_AWAY' ? 'CALLED AWAY' :
                  tr.action === 'COLLAR_EXIT' ? 'COLLAR EXIT' :
                  tr.action;
                return (
                  <button
                    type="button"
                    key={tr.id}
                    onClick={() => {
                      setAuditFilter('all');
                      setAuditTickerFilter(tr.symbol);
                      setAuditModalOpen(true);
                    }}
                    className="w-full text-left bg-slate-950/50 hover:bg-slate-900/80 p-2 rounded-xl border border-slate-800/70 hover:border-indigo-500/40 flex items-center justify-between text-xs gap-2 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded shrink-0 ${
                        tr.action === 'BUY' || tr.action === 'PUT_HARVEST' || tr.action === 'CALLED_AWAY'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : tr.action === 'SELL'
                          ? 'bg-blue-500/20 text-blue-300'
                          : tr.action === 'SELL_PUT'
                          ? 'bg-amber-500/20 text-amber-300'
                          : tr.action === 'ASSIGNED'
                          ? 'bg-rose-500/20 text-rose-300'
                          : 'bg-indigo-500/20 text-indigo-300'
                      }`}>
                        {actionLabel}
                      </span>
                      <span className="font-mono font-bold text-slate-200 shrink-0">{tr.symbol}</span>
                      <span className="text-[9px] font-mono text-slate-400 shrink-0">
                        {tr.timestamp || tr.date}
                      </span>
                      <span className="text-[10px] text-slate-400 hidden sm:inline truncate">{tr.reason}</span>
                    </div>

                    <div className="flex items-center gap-2 font-mono text-right shrink-0">
                      <span className="text-slate-300">
                        {tr.strike ? `$${tr.strike}` : formatCurrency(tr.price, tr.currency || 'USD', targetCurrency, krwUsdRate)}
                      </span>
                      {tr.pnlUsd !== undefined && (
                        <span className={`text-[10px] font-bold ${tr.pnlUsd >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {tr.pnlUsd >= 0 ? '+' : '-'}${Math.abs(tr.pnlUsd).toLocaleString()}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Detailed Transaction Audit Trail Modal (Timestamps, Strikes, Option Sales & Exercises) */}
      {auditModalOpen && (() => {
        const allLogs = result.fullTradeLog || result.tradeLog;
        const soldCount = allLogs.filter(t => t.action === 'SELL_PUT' || t.action === 'SELL_CALL_WHEEL').length;
        const exercisedCount = allLogs.filter(t => t.action === 'ASSIGNED' || t.action === 'CALLED_AWAY').length;
        const closedCount = allLogs.filter(t => t.action === 'PUT_HARVEST' || t.action === 'CALLED_AWAY' || t.action === 'COLLAR_EXIT' || t.action === 'SELL').length;
        const uniqueTickers = Array.from(new Set(allLogs.map(t => t.symbol))).sort();

        const filteredLogs = allLogs.filter((tr) => {
          if (auditTickerFilter !== 'ALL' && tr.symbol !== auditTickerFilter) return false;
          if (auditFilter === 'sold') return tr.action === 'SELL_PUT' || tr.action === 'SELL_CALL_WHEEL' || tr.action === 'BUY';
          if (auditFilter === 'exercised') return tr.action === 'ASSIGNED' || tr.action === 'CALLED_AWAY';
          if (auditFilter === 'closed') return tr.action === 'PUT_HARVEST' || tr.action === 'CALLED_AWAY' || tr.action === 'COLLAR_EXIT' || tr.action === 'SELL';
          return true;
        });

        const getActionMeta = (action: string) => {
          switch (action) {
            case 'SELL_PUT':
              return { label: 'PUT SOLD', cls: 'bg-amber-500/20 text-amber-300 border-amber-500/40' };
            case 'PUT_HARVEST':
              return { label: 'PUT HARVESTED', cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' };
            case 'ASSIGNED':
              return { label: 'PUT EXERCISED / ASSIGNED', cls: 'bg-rose-500/20 text-rose-300 border-rose-500/40' };
            case 'SELL_CALL_WHEEL':
              return { label: 'WHEEL CALL SOLD', cls: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40' };
            case 'CALLED_AWAY':
              return { label: 'CALL EXERCISED / CALLED AWAY', cls: 'bg-emerald-500/25 text-emerald-200 border-emerald-400/50' };
            case 'COLLAR_EXIT':
              return { label: 'RESCUE COLLAR', cls: 'bg-purple-500/20 text-purple-300 border-purple-500/40' };
            case 'BUY':
              return { label: 'BUY', cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' };
            default:
              return { label: action, cls: 'bg-blue-500/20 text-blue-300 border-blue-500/40' };
          }
        };

        return (
          <div
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={() => setAuditModalOpen(false)}
          >
            <div
              className="w-full max-w-2xl max-h-[88vh] bg-[#0b1120] border border-slate-700/80 rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="p-4 border-b border-slate-800 flex items-start justify-between gap-3 bg-[#0e1526]">
                <div>
                  <div className="flex items-center gap-2">
                    <ListOrdered className="w-4 h-4 text-indigo-400" />
                    <h3 className="font-extrabold text-sm sm:text-base text-slate-100">
                      Transaction Audit Trail
                    </h3>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                      {timeframe} • {allLogs.length} Events
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {result.strategyName} — timestamped sales, exercises, assignments &amp; rolls
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const hdr = ['Timestamp', 'Date', 'Ticker', 'Action', 'OptionType', 'Strike', 'Expiration', 'Contracts', 'SpotPrice', 'FillPrice', 'NetBasis', 'PnL_USD', 'ReturnPct', 'Reason'];
                      const rows = filteredLogs.map((t) => [
                        `"${t.timestamp || t.date}"`,
                        t.date,
                        t.symbol,
                        t.action,
                        t.optionType || '',
                        t.strike ?? '',
                        t.expirationDate ?? '',
                        t.contracts ?? '',
                        t.spotPrice ?? '',
                        t.price,
                        t.netBasis ?? '',
                        t.pnlUsd ?? '',
                        t.returnPct ?? '',
                        `"${t.reason.replace(/"/g, '""')}"`,
                      ]);
                      const csv = [hdr.join(','), ...rows.map(r => r.join(','))].join('\n');
                      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `alphapulse-${selectedStrategy}-${timeframe}-audit-trail.csv`;
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/40 text-emerald-300 text-[10px] font-mono font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3 h-3" />
                    CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuditModalOpen(false)}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                    aria-label="Close audit trail modal"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Summary Strip + Filters */}
              <div className="p-3 border-b border-slate-800/80 space-y-2.5 bg-[#090d16]">
                <div className="grid grid-cols-3 gap-2 text-center font-mono text-[10px]">
                  <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-2">
                    <div className="text-slate-400">Options Sold</div>
                    <div className="font-extrabold text-sm text-amber-300 mt-0.5">{soldCount}</div>
                  </div>
                  <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-2">
                    <div className="text-slate-400">Exercised / Assigned</div>
                    <div className="font-extrabold text-sm text-rose-300 mt-0.5">{exercisedCount}</div>
                  </div>
                  <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-2">
                    <div className="text-slate-400">Harvested / Exited</div>
                    <div className="font-extrabold text-sm text-emerald-300 mt-0.5">{closedCount}</div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1">
                    {[
                      { id: 'all', label: `All (${allLogs.length})` },
                      { id: 'sold', label: 'Options Sold' },
                      { id: 'exercised', label: 'Exercised / Assigned' },
                      { id: 'closed', label: 'Harvested / Called' },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setAuditFilter(f.id as any)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold border transition-colors cursor-pointer ${
                          auditFilter === f.id
                            ? 'bg-indigo-600 text-white border-indigo-400'
                            : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  <select
                    value={auditTickerFilter}
                    onChange={(e) => setAuditTickerFilter(e.target.value)}
                    className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-[10px] font-mono font-bold text-slate-200 focus:outline-none focus:border-indigo-500"
                    aria-label="Filter transactions by ticker"
                  >
                    <option value="ALL">All Tickers</option>
                    {uniqueTickers.map((sym) => (
                      <option key={sym} value={sym}>{sym}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Scrollable Transaction Ledger */}
              <div className="flex-1 overflow-y-auto p-3 space-y-2">
                {filteredLogs.length === 0 ? (
                  <div className="text-center py-10 text-xs text-slate-500 font-mono">
                    No matching transactions for the selected filter.
                  </div>
                ) : (
                  filteredLogs.map((tr) => {
                    const meta = getActionMeta(tr.action);
                    return (
                      <div
                        key={tr.id}
                        className="bg-[#0e1526] border border-slate-800/90 rounded-xl p-3 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`text-[9px] font-mono font-extrabold px-2 py-0.5 rounded border ${meta.cls}`}>
                              {meta.label}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setAuditModalOpen(false);
                                onSelectTicker(tr.symbol);
                              }}
                              className="font-mono font-extrabold text-xs text-white hover:text-emerald-300 underline decoration-slate-700 cursor-pointer"
                            >
                              {tr.symbol}
                            </button>
                            <span className="text-[10px] font-mono text-indigo-300 flex items-center gap-1 bg-slate-900/90 px-2 py-0.5 rounded border border-slate-800">
                              <Clock className="w-3 h-3 text-indigo-400" />
                              {tr.timestamp || tr.date}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 font-mono text-xs">
                            {tr.pnlUsd !== undefined && (
                              <span className={`font-extrabold ${tr.pnlUsd >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                {tr.pnlUsd >= 0 ? '+' : '-'}${Math.abs(tr.pnlUsd).toLocaleString()}
                              </span>
                            )}
                            {tr.returnPct !== undefined && (
                              <span className={`text-[10px] px-1.5 py-0.5 rounded ${tr.returnPct >= 0 ? 'bg-emerald-500/15 text-emerald-300' : 'bg-rose-500/15 text-rose-300'}`}>
                                {tr.returnPct >= 0 ? '+' : ''}{tr.returnPct}%
                              </span>
                            )}
                          </div>
                        </div>

                        {(tr.strike || tr.expirationDate || tr.contracts || tr.spotPrice || tr.netBasis) && (
                          <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 bg-slate-950/70 border border-slate-800/70 rounded-lg p-2 font-mono text-[10px]">
                            {tr.strike !== undefined && (
                              <div>
                                <div className="text-[9px] text-slate-500">Strike</div>
                                <div className="text-slate-200 font-bold">${tr.strike} {tr.optionType || ''}</div>
                              </div>
                            )}
                            {tr.expirationDate && (
                              <div>
                                <div className="text-[9px] text-slate-500">Expiration</div>
                                <div className="text-slate-200 font-bold">{tr.expirationDate}</div>
                              </div>
                            )}
                            {tr.contracts !== undefined && (
                              <div>
                                <div className="text-[9px] text-slate-500">Size</div>
                                <div className="text-slate-200 font-bold">{tr.contracts}x ({tr.contracts * 100} shs)</div>
                              </div>
                            )}
                            {tr.spotPrice !== undefined && (
                              <div>
                                <div className="text-[9px] text-slate-500">Spot @ Fill</div>
                                <div className="text-slate-200 font-bold">
                                  {formatCurrency(tr.spotPrice, tr.currency || 'USD', targetCurrency, krwUsdRate)}
                                </div>
                              </div>
                            )}
                            {tr.netBasis !== undefined ? (
                              <div>
                                <div className="text-[9px] text-slate-500">Net Basis</div>
                                <div className="text-emerald-300 font-bold">${tr.netBasis}/sh</div>
                              </div>
                            ) : tr.premiumPerShare !== undefined ? (
                              <div>
                                <div className="text-[9px] text-slate-500">Option Credit</div>
                                <div className="text-amber-300 font-bold">${tr.premiumPerShare}/sh</div>
                              </div>
                            ) : null}
                          </div>
                        )}

                        <p className="text-[11px] text-slate-300 leading-snug">
                          {tr.reason}
                        </p>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
