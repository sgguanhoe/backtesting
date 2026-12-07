import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  StockQuote,
  CongressTrade,
  HedgeFund,
  OptionFlowItem,
  MarketSentiment,
  SupplyChainNode,
  StockOptionsSummary,
  PriceAlert,
  SmartMoneyAlert,
  RefreshInterval,
  REFRESH_INTERVAL_SECONDS,
  HistoricalPriceDataset,
} from './types/market';
import { PushNotificationToast, PushNotificationData } from './components/PushNotificationToast';
import { Header } from './components/Header';
import { BottomNav, MainNavTab } from './components/BottomNav';
import { MarketsTab } from './components/MarketsTab';
import { SmartMoneyTab } from './components/SmartMoneyTab';
import { OptionsFlowTab } from './components/OptionsFlowTab';
import { AIPulseTab } from './components/AIPulseTab';
import { SupplyChainTab } from './components/SupplyChainTab';
import { BacktestTab } from './components/BacktestTab';
import { StockDetailModal } from './components/StockDetailModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import {
  loadCachedSnapshot,
  saveCachedSnapshot,
  fetchLiveBrowserMarketFeed,
  applyLiveQuotesToSnapshot,
} from './utils/liveMarketFetch';
import {
  buildLiveTradeSignals,
  syncCongressTradesWithStocks,
  syncOptionsWithStocks,
  LiveTradeSignal,
} from './utils/signalEngine';
import {
  STOCKS_DATA,
  CONGRESS_TRADES,
  HEDGE_FUNDS,
  UNUSUAL_OPTIONS,
  MARKET_SENTIMENT,
  SUPPLY_CHAIN_NODES,
  STOCKS_OPTIONS_SUMMARIES,
} from './server/marketData';

const DEFAULT_ALERTS: PriceAlert[] = [
  {
    id: 'alt-1',
    symbol: 'NVDA',
    stockName: 'NVIDIA Corporation',
    targetPrice: 162.00,
    condition: 'ABOVE',
    createdAt: 'Today, 09:30 AM',
    currency: 'USD',
    initialPrice: 155.46,
    triggered: false,
    note: 'Blackwell Momentum Reclaim Target',
    active: true,
  },
  {
    id: 'alt-2',
    symbol: '000660.KS',
    stockName: 'SK Hynix (Onshore)',
    targetPrice: 1080000,
    condition: 'BELOW',
    createdAt: 'Today, 10:15 AM',
    currency: 'KRW',
    initialPrice: 1127000,
    triggered: false,
    note: 'KOSPI HBM3E Dip-Buy Floor Threshold',
    active: true,
  },
  {
    id: 'alt-3',
    symbol: 'EWY',
    stockName: 'iShares MSCI South Korea ETF',
    targetPrice: 132.00,
    condition: 'ABOVE',
    createdAt: 'Yesterday',
    currency: 'USD',
    initialPrice: 131.65,
    triggered: true,
    triggeredAt: '18m ago',
    note: 'Korea Tech ETF Rebound Confirmation',
    active: true,
  }
];

export default function App() {
  const initialCached = useMemo(() => loadCachedSnapshot(), []);

  const [activeTab, setActiveTab] = useState<MainNavTab>('markets');
  const [targetCurrency, setTargetCurrency] = useState<'USD' | 'KRW'>('USD');
  const [krwUsdRate, setKrwUsdRate] = useState<number>(initialCached?.krwUsdRate || 1331.18);

  const [stocks, setStocks] = useState<StockQuote[]>(initialCached?.stocks || STOCKS_DATA);
  const [congressTrades] = useState<CongressTrade[]>(CONGRESS_TRADES);
  const [hedgeFunds] = useState<HedgeFund[]>(HEDGE_FUNDS);
  const [unusualOptions] = useState<OptionFlowItem[]>(UNUSUAL_OPTIONS);
  const [optionsSummaries, setOptionsSummaries] = useState<StockOptionsSummary[]>(
    initialCached?.optionsSummaries || STOCKS_OPTIONS_SUMMARIES
  );
  const [sentiment, setSentiment] = useState<MarketSentiment>(
    initialCached?.sentiment || MARKET_SENTIMENT
  );
  const [supplyChainNodes] = useState<SupplyChainNode[]>(SUPPLY_CHAIN_NODES);

  const [selectedStock, setSelectedStock] = useState<StockQuote | null>(null);
  const [historicalData, setHistoricalData] = useState<HistoricalPriceDataset | null>(
    initialCached?.historicalData || null
  );
  const [lastUpdated, setLastUpdated] = useState<string | null>(initialCached?.capturedAt || null);
  const [dataSource, setDataSource] = useState<'live' | 'snapshot' | 'cache'>(
    initialCached ? 'cache' : 'snapshot'
  );

  // Refs for stable access inside async loadData loop
  const stocksRef = useRef<StockQuote[]>(stocks);
  const histRef = useRef<HistoricalPriceDataset | null>(historicalData);
  const krwRef = useRef<number>(krwUsdRate);
  const optRef = useRef<StockOptionsSummary[]>(optionsSummaries);
  const sentRef = useRef<MarketSentiment>(sentiment);
  stocksRef.current = stocks;
  histRef.current = historicalData;
  krwRef.current = krwUsdRate;
  optRef.current = optionsSummaries;
  sentRef.current = sentiment;

  // Dynamically synchronized derived data across tabs
  const syncedCongressTrades = useMemo(
    () => syncCongressTradesWithStocks(congressTrades, stocks),
    [congressTrades, stocks]
  );

  const syncedOptions = useMemo(
    () => syncOptionsWithStocks(optionsSummaries, unusualOptions, stocks),
    [optionsSummaries, unusualOptions, stocks]
  );

  const liveSignals = useMemo(
    () => buildLiveTradeSignals(stocks, syncedOptions.summaries, syncedCongressTrades),
    [stocks, syncedOptions.summaries, syncedCongressTrades]
  );

  const [watchlist, setWatchlist] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('alphapulse_watchlist');
      return saved ? JSON.parse(saved) : ['NVDA', '000660.KS', 'TSM', 'AAPL'];
    } catch {
      return ['NVDA', '000660.KS', 'TSM', 'AAPL'];
    }
  });

  // Price Point Trigger Alerts state
  const [alerts, setAlerts] = useState<PriceAlert[]>(() => {
    try {
      const saved = localStorage.getItem('alphapulse_price_alerts');
      return saved ? JSON.parse(saved) : DEFAULT_ALERTS;
    } catch {
      return DEFAULT_ALERTS;
    }
  });

  const [activePushNotification, setActivePushNotification] = useState<PushNotificationData | null>(null);

  const saveAlerts = (newAlerts: PriceAlert[]) => {
    setAlerts(newAlerts);
    try {
      localStorage.setItem('alphapulse_price_alerts', JSON.stringify(newAlerts));
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddAlert = (newAlertData: Omit<PriceAlert, 'id' | 'createdAt' | 'triggered'>) => {
    const newAlert: PriceAlert = {
      ...newAlertData,
      id: `alt-${Date.now()}`,
      createdAt: 'Just now',
      triggered: false,
    };
    const updated = [newAlert, ...alerts];
    saveAlerts(updated);
  };

  const handleArmSignalAlert = useCallback(
    (signal: LiveTradeSignal, mode: 'trigger' | 'stop') => {
      const targetPrice = mode === 'trigger' ? signal.triggerPrice : signal.stopPrice;
      const isBearish = signal.bias === 'BEARISH';
      const condition: 'ABOVE' | 'BELOW' =
        mode === 'trigger'
          ? isBearish
            ? 'BELOW'
            : 'ABOVE'
          : isBearish
          ? 'ABOVE'
          : 'BELOW';

      const alreadyExists = alerts.some(
        (a) =>
          a.symbol === signal.ticker &&
          a.active &&
          !a.triggered &&
          Math.abs(a.targetPrice - targetPrice) / Math.max(1, targetPrice) < 0.005
      );
      if (alreadyExists) return;

      const stock = stocks.find((s) => s.symbol === signal.ticker);
      const newAlert: PriceAlert = {
        id: `sig-alt-${Date.now()}-${mode}`,
        symbol: signal.ticker,
        stockName: stock?.name || signal.ticker,
        targetPrice,
        condition,
        createdAt: 'From Signal',
        currency: signal.currency,
        initialPrice: signal.currentPrice,
        triggered: false,
        note: `${signal.setupType} ${mode === 'trigger' ? 'Entry Trigger' : 'Risk Invalidation'}`,
        active: true,
      };
      saveAlerts([newAlert, ...alerts]);
    },
    [alerts, stocks]
  );

  const handleDeleteAlert = (id: string) => {
    saveAlerts(alerts.filter(a => a.id !== id));
  };

  const handleToggleActiveAlert = (id: string) => {
    saveAlerts(alerts.map(a => a.id === id ? { ...a, active: !a.active } : a));
  };

  const handleResetAlert = (id: string) => {
    saveAlerts(alerts.map(a => a.id === id ? { ...a, triggered: false, triggeredAt: undefined, active: true } : a));
  };

  const handleTestPushNotification = () => {
    const testStock = stocks.find(s => s.symbol === 'NVDA') || stocks[0];
    const dummyAlert: PriceAlert = {
      id: `test-${Date.now()}`,
      symbol: testStock.symbol,
      stockName: testStock.name,
      targetPrice: testStock.price,
      condition: 'ABOVE',
      createdAt: 'Just now',
      currency: testStock.currency,
      initialPrice: Number((testStock.price * 0.98).toFixed(2)),
      triggered: true,
      triggeredAt: 'Just now',
      note: 'Simulated Price Push Trigger Demo',
      active: true,
    };
    setActivePushNotification({ type: 'PRICE_TRIGGER', alert: dummyAlert, currentPrice: testStock.price });
  };

  // Smart Money Alert Notification Handler
  const triggerSmartMoneyAlert = useCallback((customAlert?: Partial<SmartMoneyAlert>) => {
    const matchedStock = stocks.find(s => watchlist.includes(s.symbol)) || stocks.find(s => s.symbol === 'NVDA') || stocks[0];
    const defaultSmartAlert: SmartMoneyAlert = {
      id: `sm-${Date.now()}`,
      sourceType: 'CONGRESS',
      sourceName: 'Nancy Pelosi (Speaker Emerita)',
      symbol: matchedStock.symbol,
      stockName: matchedStock.name,
      action: 'CALL_PURCHASE',
      tradeAmount: '$1,000,000 - $5,000,000',
      currentPrice: matchedStock.price,
      significance: 'CRITICAL',
      rationale: `Disclosed purchase of 50 Call Options on ${matchedStock.symbol} ($120 Strike LEAPS Dec-2026). Major high-conviction institutional accumulation on your watchlist stock.`,
      reportedDate: 'Disclosed Today (Periodic Transaction Report)',
      triggeredAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      active: true,
      ...customAlert,
    };
    setActivePushNotification({ type: 'SMART_MONEY', smartAlert: defaultSmartAlert });
  }, [stocks, watchlist]);

  // Evaluate price triggers whenever stocks update
  useEffect(() => {
    let hasChanges = false;
    const updatedAlerts = alerts.map(alert => {
      if (!alert.active || alert.triggered) return alert;
      const matched = stocks.find(s => s.symbol.toUpperCase() === alert.symbol.toUpperCase());
      if (!matched) return alert;

      const isHit =
        (alert.condition === 'ABOVE' && matched.price >= alert.targetPrice) ||
        (alert.condition === 'BELOW' && matched.price <= alert.targetPrice);

      if (isHit) {
        hasChanges = true;
        setActivePushNotification({ type: 'PRICE_TRIGGER', alert, currentPrice: matched.price });
        return {
          ...alert,
          triggered: true,
          triggeredAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
      }
      return alert;
    });

    if (hasChanges) {
      saveAlerts(updatedAlerts);
    }
  }, [stocks]);

  const [isRefreshing, setIsRefreshing] = useState(false);

  // Sync watchlist to localStorage
  const handleToggleWatchlist = useCallback((symbol: string) => {
    setWatchlist(prev => {
      const next = prev.includes(symbol)
        ? prev.filter(s => s !== symbol)
        : [...prev, symbol];
      try {
        localStorage.setItem('alphapulse_watchlist', JSON.stringify(next));
      } catch (e) {
        console.error(e);
      }
      return next;
    });
  }, []);

  // Load baseline verified snapshot (once or when missing) + live browser quotes on every refresh
  const loadData = useCallback(async (showIndicator = false) => {
    if (showIndicator) setIsRefreshing(true);
    try {
      const needsSnapshot = !histRef.current?.daily;

      const [snapshotRes, liveFeed] = await Promise.all([
        needsSnapshot
          ? fetch(`${import.meta.env.BASE_URL}data/market-snapshot.json`, { cache: 'no-cache' })
              .then((r) => (r.ok ? r.json() : null))
              .catch(() => null)
          : Promise.resolve(null),
        fetchLiveBrowserMarketFeed().catch(() => null),
      ]);

      let baseStocks: StockQuote[] = snapshotRes?.stocks?.length
        ? snapshotRes.stocks
        : stocksRef.current;
      let baseHist: HistoricalPriceDataset | null = snapshotRes?.historicalData?.daily
        ? snapshotRes.historicalData
        : histRef.current;
      let nextKrw = snapshotRes?.krwUsdRate || krwRef.current;
      const nextOptions = snapshotRes?.optionsSummaries?.length
        ? snapshotRes.optionsSummaries
        : optRef.current;
      const nextSentiment = snapshotRes?.sentiment || sentRef.current;
      let nextUpdatedAt = snapshotRes?.capturedAt || lastUpdated || new Date().toISOString();
      let nextSource: 'live' | 'snapshot' | 'cache' = snapshotRes ? 'snapshot' : dataSource;

      if (liveFeed) {
        if (liveFeed.krwUsdRate) nextKrw = liveFeed.krwUsdRate;
        if (liveFeed.quotes.size > 0) {
          const merged = applyLiveQuotesToSnapshot(
            baseStocks,
            baseHist,
            liveFeed.quotes,
            liveFeed.fetchedAt
          );
          baseStocks = merged.stocks;
          baseHist = merged.historicalData;
          nextUpdatedAt = liveFeed.fetchedAt;
          nextSource = 'live';
        }
      }

      setKrwUsdRate(nextKrw);
      setOptionsSummaries(nextOptions);
      setSentiment({ ...nextSentiment, krwUsdRate: nextKrw });
      setStocks(baseStocks);
      if (baseHist) setHistoricalData(baseHist);
      setLastUpdated(nextUpdatedAt);
      setDataSource(nextSource);

      if (baseStocks.length && baseHist) {
        saveCachedSnapshot({
          stocks: baseStocks,
          krwUsdRate: nextKrw,
          historicalData: baseHist,
          optionsSummaries: nextOptions,
          sentiment: { ...nextSentiment, krwUsdRate: nextKrw },
          capturedAt: nextUpdatedAt,
          source: nextSource,
        });
      }
    } catch (err) {
      console.error('Failed to refresh market quotes:', err);
    } finally {
      if (showIndicator) {
        setTimeout(() => setIsRefreshing(false), 400);
      }
    }
  }, [dataSource, lastUpdated]);

  useEffect(() => {
    loadData(false);
  }, []);

  // Keep selectedStock synchronized when quotes update
  useEffect(() => {
    if (!selectedStock) return;
    const latest = stocks.find(s => s.symbol === selectedStock.symbol);
    if (latest && latest !== selectedStock) {
      setSelectedStock(latest);
    }
  }, [stocks, selectedStock]);

  // User-selectable auto-refresh interval (e.g. 30s, 1m, 5m, 15m, off)
  const [refreshInterval, setRefreshInterval] = useState<RefreshInterval>(() => {
    try {
      const saved = localStorage.getItem('alphapulse_refresh_interval');
      if (saved && ['30s', '1m', '5m', '15m', 'off'].includes(saved)) {
        return saved as RefreshInterval;
      }
    } catch {}
    return '1m';
  });

  const [secondsRemaining, setSecondsRemaining] = useState<number>(() => {
    return REFRESH_INTERVAL_SECONDS['1m'];
  });

  const handleIntervalChange = (newInterval: RefreshInterval) => {
    setRefreshInterval(newInterval);
    setSecondsRemaining(REFRESH_INTERVAL_SECONDS[newInterval]);
    try {
      localStorage.setItem('alphapulse_refresh_interval', newInterval);
    } catch {}
  };

  // Auto-refresh interval countdown loop
  useEffect(() => {
    if (refreshInterval === 'off') return;

    setSecondsRemaining(REFRESH_INTERVAL_SECONDS[refreshInterval]);

    const timer = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          loadData(false);
          return REFRESH_INTERVAL_SECONDS[refreshInterval];
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [refreshInterval, loadData]);

  const handleManualRefresh = () => {
    loadData(true);
    if (refreshInterval !== 'off') {
      setSecondsRemaining(REFRESH_INTERVAL_SECONDS[refreshInterval]);
    }
  };

  const toggleCurrency = () => {
    setTargetCurrency(prev => prev === 'USD' ? 'KRW' : 'USD');
  };

  const handleSelectTicker = (symbol: string) => {
    const found = stocks.find(s => s.symbol.toUpperCase() === symbol.toUpperCase());
    if (found) {
      setSelectedStock(found);
    } else {
      const fallback = STOCKS_DATA.find(s => s.symbol.toUpperCase() === symbol.toUpperCase());
      if (fallback) setSelectedStock(fallback);
    }
  };

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100 flex flex-col antialiased selection:bg-emerald-500/20">
      {/* Top Mobile App Header with Auto-Refresh interval dropdown + PWA Install */}
      <Header
        targetCurrency={targetCurrency}
        onToggleCurrency={toggleCurrency}
        krwUsdRate={krwUsdRate}
        onRefresh={handleManualRefresh}
        isRefreshing={isRefreshing}
        refreshInterval={refreshInterval}
        onIntervalChange={handleIntervalChange}
        secondsRemaining={secondsRemaining}
        lastUpdated={lastUpdated}
        dataSource={dataSource}
      />

      {/* Global Push Notification Banner when price trigger or smart money alert hits */}
      <PushNotificationToast
        notification={activePushNotification}
        onClose={() => setActivePushNotification(null)}
        onSelectStock={handleSelectTicker}
        onNavigateTab={setActiveTab}
        krwUsdRate={krwUsdRate}
      />

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-lg mx-auto px-3 pt-2.5">
        {activeTab === 'markets' && (
          <MarketsTab
            stocks={stocks}
            signals={liveSignals}
            targetCurrency={targetCurrency}
            krwUsdRate={krwUsdRate}
            watchlist={watchlist}
            alerts={alerts}
            onAddAlert={handleAddAlert}
            onDeleteAlert={handleDeleteAlert}
            onToggleActive={handleToggleActiveAlert}
            onResetAlert={handleResetAlert}
            onArmSignalAlert={handleArmSignalAlert}
            onTestPushNotification={handleTestPushNotification}
            onTriggerSmartMoneyAlert={triggerSmartMoneyAlert}
            onNavigateTab={setActiveTab}
            onToggleWatchlist={handleToggleWatchlist}
            onSelectStock={setSelectedStock}
            onToggleCurrency={toggleCurrency}
          />
        )}

        {activeTab === 'smart_money' && (
          <SmartMoneyTab
            congressTrades={syncedCongressTrades}
            hedgeFunds={hedgeFunds}
            targetCurrency={targetCurrency}
            krwUsdRate={krwUsdRate}
            onSelectTicker={handleSelectTicker}
            watchlist={watchlist}
            onTriggerSmartMoneyAlert={triggerSmartMoneyAlert}
          />
        )}

        {activeTab === 'options' && (
          <OptionsFlowTab
            flows={syncedOptions.flows}
            summaries={syncedOptions.summaries}
            targetCurrency={targetCurrency}
            krwUsdRate={krwUsdRate}
            onSelectTicker={handleSelectTicker}
          />
        )}

        {activeTab === 'ai_pulse' && (
          <AIPulseTab
            sentiment={sentiment}
            onSelectTicker={handleSelectTicker}
          />
        )}

        {activeTab === 'backtest' && (
          <BacktestTab
            stocks={stocks}
            historicalData={historicalData}
            targetCurrency={targetCurrency}
            krwUsdRate={krwUsdRate}
            onSelectTicker={handleSelectTicker}
          />
        )}

        {activeTab === 'supply_chain' && (
          <SupplyChainTab
            nodes={supplyChainNodes}
            onSelectTicker={handleSelectTicker}
          />
        )}
      </main>

      {/* Full Ticker Detail Drawer / Modal */}
      <StockDetailModal
        stock={selectedStock}
        isOpen={!!selectedStock}
        onClose={() => setSelectedStock(null)}
        targetCurrency={targetCurrency}
        onToggleCurrency={toggleCurrency}
        krwUsdRate={krwUsdRate}
        isWatchlisted={selectedStock ? watchlist.includes(selectedStock.symbol) : false}
        onToggleWatchlist={handleToggleWatchlist}
        relatedOptions={
          selectedStock
            ? syncedOptions.flows.filter(o => o.ticker.toUpperCase() === selectedStock.symbol.toUpperCase())
            : []
        }
        relatedCongress={
          selectedStock
            ? syncedCongressTrades.filter(c => c.ticker.toUpperCase() === selectedStock.symbol.toUpperCase())
            : []
        }
      />

      {/* Offline Status Toast */}
      <OfflineIndicator />

      {/* Bottom Navigation Bar */}
      <BottomNav
        activeTab={activeTab}
        onTabChange={setActiveTab}
        whaleAlertCount={syncedOptions.flows.filter(f => f.premiumUsd >= 2000000).length}
      />
    </div>
  );
}
