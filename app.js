(() => {
  'use strict';

  const IMPORTED_FOCUS = [];

  const WATCHLIST_DATA = [
    { ticker: 'NVDA', company: 'NVIDIA Corp', group: 'semis', price: 146.82, changePct: 3.18, relVol: 1.64, netFlowM: 642.5, vwap: 145.10, darkPoolPct: 47.2, putCall: 0.44, catalyst: 'Blackwell Rack Ramp', spark: [137, 139, 138, 141, 143, 144, 146.82] },
    { ticker: 'AVGO', company: 'Broadcom Inc', group: 'semis', price: 218.45, changePct: 2.44, relVol: 1.48, netFlowM: 318.2, vwap: 216.30, darkPoolPct: 45.8, putCall: 0.51, catalyst: 'Custom AI ASIC Orders', spark: [208, 210, 212, 211, 215, 216, 218.45] },
    { ticker: 'MSFT', company: 'Microsoft Corp', group: 'mag7', price: 438.90, changePct: 1.12, relVol: 1.15, netFlowM: 412.0, vwap: 436.75, darkPoolPct: 42.1, putCall: 0.58, catalyst: 'Azure CapEx Guide', spark: [429, 431, 433, 434, 436, 437, 438.90] },
    { ticker: 'AAPL', company: 'Apple Inc', group: 'mag7', price: 242.15, changePct: 0.64, relVol: 0.94, netFlowM: 285.4, vwap: 241.40, darkPoolPct: 41.0, putCall: 0.67, catalyst: 'Services Margin Mix', spark: [238, 239, 240, 239, 241, 241, 242.15] },
    { ticker: 'META', company: 'Meta Platforms', group: 'mag7', price: 614.30, changePct: 1.95, relVol: 1.32, netFlowM: 374.8, vwap: 610.20, darkPoolPct: 43.9, putCall: 0.49, catalyst: 'Ad Yield & Llama Spend', spark: [596, 601, 599, 605, 609, 611, 614.30] },
    { ticker: 'AMZN', company: 'Amazon.com Inc', group: 'mag7', price: 221.74, changePct: 1.38, relVol: 1.21, netFlowM: 310.6, vwap: 220.15, darkPoolPct: 40.6, putCall: 0.54, catalyst: 'AWS Trainium2 Adoption', spark: [214, 216, 217, 218, 219, 220, 221.74] },
    { ticker: 'GOOGL', company: 'Alphabet Inc', group: 'mag7', price: 191.40, changePct: -0.42, relVol: 0.89, netFlowM: -68.4, vwap: 192.05, darkPoolPct: 39.2, putCall: 0.88, catalyst: 'Search Regulatory Watch', spark: [194, 193, 194, 192, 192, 192, 191.40] },
    { ticker: 'TSLA', company: 'Tesla Inc', group: 'mag7', price: 368.55, changePct: -1.26, relVol: 1.39, netFlowM: -144.2, vwap: 371.80, darkPoolPct: 46.5, putCall: 0.96, catalyst: 'Delivery Margin Print', spark: [379, 376, 374, 375, 372, 370, 368.55] },
    { ticker: 'TSM', company: 'TSMC ADR', group: 'semis', price: 204.60, changePct: 2.08, relVol: 1.37, netFlowM: 224.7, vwap: 202.90, darkPoolPct: 44.3, putCall: 0.47, catalyst: 'CoWoS Capacity Expansion', spark: [197, 199, 200, 201, 202, 203, 204.60] },
    { ticker: 'AMD', company: 'Advanced Micro Devices', group: 'semis', price: 141.28, changePct: 1.52, relVol: 1.28, netFlowM: 112.9, vwap: 140.40, darkPoolPct: 43.1, putCall: 0.62, catalyst: 'MI325X Cloud Ramp', spark: [136, 137, 138, 138, 139, 140, 141.28] },
    { ticker: 'ASML', company: 'ASML Holding', group: 'semis', price: 734.10, changePct: 0.88, relVol: 1.04, netFlowM: 89.3, vwap: 731.50, darkPoolPct: 38.7, putCall: 0.69, catalyst: 'High-NA EUV Bookings', spark: [721, 725, 724, 728, 730, 732, 734.10] },
    { ticker: 'MU', company: 'Micron Technology', group: 'semis', price: 109.42, changePct: -0.95, relVol: 1.18, netFlowM: -41.6, vwap: 110.20, darkPoolPct: 41.8, putCall: 0.91, catalyst: 'HBM3E Supply Check', spark: [113, 112, 111, 111, 110, 110, 109.42] },
    { ticker: 'QCOM', company: 'Qualcomm Inc', group: 'semis', price: 168.90, changePct: 0.41, relVol: 0.86, netFlowM: 28.5, vwap: 168.30, darkPoolPct: 37.4, putCall: 0.74, catalyst: 'Edge AI Handset Cycle', spark: [166, 167, 167, 168, 168, 168, 168.90] },
    { ticker: 'MRVL', company: 'Marvell Technology', group: 'semis', price: 114.65, changePct: 2.91, relVol: 1.58, netFlowM: 138.4, vwap: 113.10, darkPoolPct: 46.1, putCall: 0.42, catalyst: '800G Optical DSP Demand', spark: [108, 109, 110, 111, 112, 113, 114.65] },
    { ticker: 'ARM', company: 'Arm Holdings', group: 'semis', price: 152.34, changePct: -0.54, relVol: 1.11, netFlowM: -19.8, vwap: 153.15, darkPoolPct: 40.9, putCall: 0.83, catalyst: 'v9 Royalty Mix', spark: [155, 154, 154, 153, 153, 153, 152.34] }
  ];

  const FLOW_DATA = [
    { time: '15:42:18', ticker: 'NVDA', type: 'sweep', detail: '150C · 2027-01-15', notional: 6420000, signal: 'Bullish', note: 'Multi-exchange ask-side sweep · 4.2x OI' },
    { time: '15:39:04', ticker: 'AVGO', type: 'darkpool', detail: 'FINRA ADF · 18,500 sh', notional: 4041325, signal: 'Bullish', note: 'Above-VWAP institutional block print' },
    { time: '15:34:51', ticker: 'META', type: 'sweep', detail: '620C · 2027-02-19', notional: 3810000, signal: 'Bullish', note: 'Aggressive opening call sweep' },
    { time: '15:28:12', ticker: 'TSLA', type: 'sweep', detail: '360P · 2027-01-15', notional: 3150000, signal: 'Bearish', note: 'Downside hedge sweep near intraday low' },
    { time: '15:21:44', ticker: 'MSFT', type: 'darkpool', detail: 'EDGX Dark · 12,000 sh', notional: 5266800, signal: 'Bullish', note: 'Closing cross institutional accumulation' },
    { time: '15:16:09', ticker: 'MRVL', type: 'sweep', detail: '120C · 2027-03-19', notional: 1840000, signal: 'Bullish', note: 'Optical interconnect momentum sweep' },
    { time: '15:09:33', ticker: 'GOOGL', type: 'darkpool', detail: 'FINRA TRF · 22,400 sh', notional: 4287360, signal: 'Neutral', note: 'Mid-spread institutional rebalance' },
    { time: '14:58:20', ticker: 'TSM', type: 'sweep', detail: '210C · 2027-02-19', notional: 2690000, signal: 'Bullish', note: 'Foundry demand call block' },
    { time: '14:47:15', ticker: 'MU', type: 'sweep', detail: '105P · 2027-01-15', notional: 1190000, signal: 'Bearish', note: 'Memory margin protective put buy' },
    { time: '14:35:02', ticker: 'AMZN', type: 'darkpool', detail: 'FINRA ADF · 19,000 sh', notional: 4213060, signal: 'Bullish', note: 'Print at offer · institutional absorption' }
  ];

  const ROTATION_SERIES = {
    '1D': {
      labels: ['09:30', '10:30', '11:30', '12:30', '13:30', '14:30', '15:30'],
      cohorts: [
        { name: 'Fabless Semis', color: '#22c55e', returnPct: '+2.34%', netFlow: '+$980M', regime: 'Accumulation', points: [0, 0.45, 0.92, 1.18, 1.62, 2.04, 2.34] },
        { name: 'Mag7 Core', color: '#3b82f6', returnPct: '+1.28%', netFlow: '+$1.84B', regime: 'Accumulation', points: [0, 0.22, 0.48, 0.65, 0.91, 1.10, 1.28] },
        { name: 'Foundry & Equip', color: '#a855f7', returnPct: '+1.46%', netFlow: '+$314M', regime: 'Steady Inflow', points: [0, 0.30, 0.51, 0.72, 1.05, 1.29, 1.46] },
        { name: 'Memory & Storage', color: '#f59e0b', returnPct: '-0.62%', netFlow: '-$41M', regime: 'Rotation Out', points: [0, -0.18, -0.35, -0.22, -0.48, -0.55, -0.62] },
        { name: 'SPY Benchmark', color: '#94a3b8', returnPct: '+0.48%', netFlow: '+$410M', regime: 'Baseline', points: [0, 0.08, 0.19, 0.24, 0.31, 0.42, 0.48] }
      ]
    },
    '1W': {
      labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
      cohorts: [
        { name: 'Fabless Semis', color: '#22c55e', returnPct: '+5.82%', netFlow: '+$4.12B', regime: 'Leadership', points: [0, 1.4, 2.9, 4.3, 5.82] },
        { name: 'Mag7 Core', color: '#3b82f6', returnPct: '+3.14%', netFlow: '+$6.40B', regime: 'Accumulation', points: [0, 0.8, 1.6, 2.5, 3.14] },
        { name: 'Foundry & Equip', color: '#a855f7', returnPct: '+3.95%', netFlow: '+$1.45B', regime: 'Accumulation', points: [0, 1.1, 2.2, 3.0, 3.95] },
        { name: 'Memory & Storage', color: '#f59e0b', returnPct: '-1.15%', netFlow: '-$280M', regime: 'Distribution', points: [0, 0.3, -0.4, -0.8, -1.15] },
        { name: 'SPY Benchmark', color: '#94a3b8', returnPct: '+1.42%', netFlow: '+$2.10B', regime: 'Baseline', points: [0, 0.4, 0.7, 1.1, 1.42] }
      ]
    },
    '1M': {
      labels: ['W1', 'W2', 'W3', 'W4'],
      cohorts: [
        { name: 'Fabless Semis', color: '#22c55e', returnPct: '+11.40%', netFlow: '+$14.8B', regime: 'Leadership', points: [0, 3.4, 7.6, 11.4] },
        { name: 'Mag7 Core', color: '#3b82f6', returnPct: '+7.85%', netFlow: '+$22.1B', regime: 'Accumulation', points: [0, 2.1, 5.2, 7.85] },
        { name: 'Foundry & Equip', color: '#a855f7', returnPct: '+8.20%', netFlow: '+$5.9B', regime: 'Accumulation', points: [0, 2.5, 5.1, 8.2] },
        { name: 'Memory & Storage', color: '#f59e0b', returnPct: '+1.90%', netFlow: '+$610M', regime: 'Neutral', points: [0, -0.8, 0.6, 1.9] },
        { name: 'SPY Benchmark', color: '#94a3b8', returnPct: '+3.45%', netFlow: '+$8.4B', regime: 'Baseline', points: [0, 1.0, 2.2, 3.45] }
      ]
    },
    '1Q': {
      labels: ['M1', 'M2', 'M3'],
      cohorts: [
        { name: 'Fabless Semis', color: '#22c55e', returnPct: '+24.6%', netFlow: '+$38.2B', regime: 'Leadership', points: [0, 11.4, 24.6] },
        { name: 'Mag7 Core', color: '#3b82f6', returnPct: '+16.2%', netFlow: '+$51.4B', regime: 'Accumulation', points: [0, 7.9, 16.2] },
        { name: 'Foundry & Equip', color: '#a855f7', returnPct: '+19.1%', netFlow: '+$14.6B', regime: 'Accumulation', points: [0, 9.2, 19.1] },
        { name: 'Memory & Storage', color: '#f59e0b', returnPct: '+6.4%', netFlow: '+$2.3B', regime: 'Lagging', points: [0, 2.1, 6.4] },
        { name: 'SPY Benchmark', color: '#94a3b8', returnPct: '+8.8%', netFlow: '+$19.7B', regime: 'Baseline', points: [0, 4.1, 8.8] }
      ]
    }
  };

  const BRIEFINGS = [
    {
      time: 'Closing Tape · 15:45 ET',
      title: 'Semiconductor ASIC & Networking Sweeps Outpace Broad Mega-Cap Flow',
      body: 'Institutional call buying concentrated in NVDA, AVGO, and MRVL at 2.14x aggregate call-to-put notional. Dark pool blocks above VWAP signal sustained accumulation into tomorrow’s session.'
    },
    {
      time: 'Midday Desk · 12:30 ET',
      title: 'Mag7 Bifurcation: Cloud AI Beneficiaries Bid While EV & Search Hedge',
      body: 'MSFT, AMZN, and META absorbed +$1.09B in net institutional inflow while TSLA and GOOGL saw protective put sweeps and neutral mid-spread dark pool rebalancing.'
    },
    {
      time: 'Pre-Market · 08:45 ET',
      title: 'Foundry Capacity Checks Support TSM & ASML Relative Strength',
      body: 'Overnight ADR positioning pushed CoWoS packaging and EUV equipment names +1.46% ahead of SPY, keeping Fabless Semis in clear sector leadership.'
    }
  ];

  const state = {
    sector: 'all',
    search: '',
    sortKey: 'netFlowM',
    sortDir: 'desc',
    selectedTicker: IMPORTED_FOCUS[0] || 'NVDA',
    flowType: 'all',
    flowSentiment: 'all',
    flowMinSize: 0,
    timeframe: '1D',
    liveFeed: true,
    rules: [
      { id: 1, ticker: 'NVDA', kind: 'Options Sweep', thresholdM: 2.5, active: true },
      { id: 2, ticker: 'AVGO', kind: 'Dark Pool Block', thresholdM: 3.0, active: true },
      { id: 3, ticker: 'ALL', kind: 'Options Sweep', thresholdM: 5.0, active: true }
    ]
  };

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatNotional(amount) {
    if (Math.abs(amount) >= 1e6) return '$' + (amount / 1e6).toFixed(2) + 'M';
    if (Math.abs(amount) >= 1e3) return '$' + (amount / 1e3).toFixed(0) + 'K';
    return '$' + amount.toFixed(0);
  }

  function buildSparkline(points, isUp) {
    const min = Math.min(...points);
    const max = Math.max(...points);
    const span = max - min || 1;
    const width = 76;
    const height = 22;
    const coords = points
      .map((val, i) => {
        const x = ((i / (points.length - 1)) * (width - 4) + 2).toFixed(1);
        const y = (height - 3 - ((val - min) / span) * (height - 6)).toFixed(1);
        return x + ',' + y;
      })
      .join(' ');
    const stroke = isUp ? 'var(--positive)' : 'var(--negative)';
    return '<svg width="76" height="22" viewBox="0 0 76 22" aria-hidden="true"><polyline fill="none" stroke="' + stroke + '" stroke-width="1.75" points="' + coords + '" /></svg>';
  }

  function renderWatchlist() {
    const tbody = document.getElementById('watchlist-body');
    if (!tbody) return;

    const query = state.search.trim().toLowerCase();
    const filtered = WATCHLIST_DATA.filter((item) => {
      const sectorOk = state.sector === 'all' || item.group === state.sector;
      const queryOk =
        !query ||
        item.ticker.toLowerCase().includes(query) ||
        item.company.toLowerCase().includes(query);
      return sectorOk && queryOk;
    }).sort((a, b) => {
      const av = a[state.sortKey];
      const bv = b[state.sortKey];
      if (typeof av === 'string' && typeof bv === 'string') {
        return state.sortDir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
      }
      return state.sortDir === 'asc' ? av - bv : bv - av;
    });

    if (filtered.length === 0) {
      tbody.innerHTML = '<tr><td colspan="9" class="muted-cell">No tickers match your current filter.</td></tr>';
      return;
    }

    tbody.innerHTML = filtered
      .map((item) => {
        const isUp = item.changePct >= 0;
        const flowUp = item.netFlowM >= 0;
        const biasLabel = item.netFlowM > 50 ? 'Accumulation' : item.netFlowM < -20 ? 'Distribution' : 'Neutral';
        const biasClass = item.netFlowM > 50 ? 'positive' : item.netFlowM < -20 ? 'negative' : 'muted-cell';
        const selectedClass = item.ticker === state.selectedTicker ? 'selected' : '';
        return '<tr data-ticker="' + escapeHtml(item.ticker) + '" class="' + selectedClass + '">' +
          '<td class="ticker-cell mono">' + escapeHtml(item.ticker) + '</td>' +
          '<td>' + escapeHtml(item.company) + '</td>' +
          '<td class="muted-cell">' + (item.group === 'mag7' ? 'Mag7' : 'Semis') + '</td>' +
          '<td class="num mono">$' + item.price.toFixed(2) + '</td>' +
          '<td class="num mono ' + (isUp ? 'positive' : 'negative') + '">' + (isUp ? '+' : '') + item.changePct.toFixed(2) + '%</td>' +
          '<td class="num mono">' + item.relVol.toFixed(2) + 'x</td>' +
          '<td class="num mono ' + (flowUp ? 'positive' : 'negative') + '">' + (flowUp ? '+' : '') + '$' + item.netFlowM.toFixed(1) + 'M</td>' +
          '<td class="' + biasClass + '">' + biasLabel + '</td>' +
          '<td class="num">' + buildSparkline(item.spark, isUp) + '</td>' +
        '</tr>';
      })
      .join('');

    renderDetailDrawer();
  }

  function renderDetailDrawer() {
    const host = document.getElementById('ticker-detail');
    if (!host) return;
    const item = WATCHLIST_DATA.find((x) => x.ticker === state.selectedTicker);
    if (!item) {
      host.classList.add('hidden');
      return;
    }
    host.classList.remove('hidden');
    host.innerHTML =
      '<div class="detail-metric"><span>Selected Equity</span><strong class="mono">' + escapeHtml(item.ticker) + ' · ' + escapeHtml(item.company) + '</strong></div>' +
      '<div class="detail-metric"><span>Session VWAP</span><strong class="mono">$' + item.vwap.toFixed(2) + '</strong></div>' +
      '<div class="detail-metric"><span>Dark Pool Share</span><strong class="mono">' + item.darkPoolPct.toFixed(1) + '%</strong></div>' +
      '<div class="detail-metric"><span>Put / Call Ratio</span><strong class="mono">' + item.putCall.toFixed(2) + '</strong></div>' +
      '<div class="detail-metric"><span>Primary Catalyst</span><strong>' + escapeHtml(item.catalyst) + '</strong></div>';
  }

  function renderFlow() {
    const tbody = document.getElementById('flow-body');
    if (!tbody) return;

    const rows = FLOW_DATA.filter((row) => {
      const typeOk = state.flowType === 'all' || row.type === state.flowType;
      const sentOk = state.flowSentiment === 'all' || row.signal === state.flowSentiment;
      const sizeOk = row.notional >= state.flowMinSize;
      return typeOk && sentOk && sizeOk;
    });

    if (rows.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" class="muted-cell">No institutional prints match your selected flow filters.</td></tr>';
      return;
    }

    tbody.innerHTML = rows
      .map((row) => {
        const sigClass = row.signal === 'Bullish' ? 'positive' : row.signal === 'Bearish' ? 'negative' : 'warning';
        return '<tr>' +
          '<td class="mono muted-cell">' + escapeHtml(row.time) + '</td>' +
          '<td class="ticker-cell mono">' + escapeHtml(row.ticker) + '</td>' +
          '<td>' + (row.type === 'sweep' ? 'Options Sweep' : 'Dark Pool') + '</td>' +
          '<td class="mono">' + escapeHtml(row.detail) + '</td>' +
          '<td class="num mono">' + formatNotional(row.notional) + '</td>' +
          '<td class="' + sigClass + '">' + escapeHtml(row.signal) + '</td>' +
          '<td class="muted-cell">' + escapeHtml(row.note) + '</td>' +
        '</tr>';
      })
      .join('');
  }

  function renderRotation() {
    const series = ROTATION_SERIES[state.timeframe];
    const chartHost = document.getElementById('rotation-chart');
    const legendHost = document.getElementById('rotation-legend');
    const tbody = document.getElementById('rotation-body');
    if (!series || !chartHost || !legendHost || !tbody) return;

    legendHost.innerHTML = series.cohorts
      .map((c) => '<span class="legend-item"><span class="legend-swatch" style="background:' + c.color + '"></span>' + escapeHtml(c.name) + '</span>')
      .join('');

    const allVals = series.cohorts.flatMap((c) => c.points);
    const min = Math.min(...allVals, 0);
    const max = Math.max(...allVals, 1);
    const span = max - min || 1;
    const width = 560;
    const height = 220;
    const padX = 36;
    const padY = 20;

    const zeroY = padY + ((max - 0) / span) * (height - padY * 2);

    const gridLines = [0, 0.25, 0.5, 0.75, 1]
      .map((t) => {
        const y = (padY + t * (height - padY * 2)).toFixed(1);
        const val = (max - t * span).toFixed(1) + '%';
        return '<line x1="' + padX + '" y1="' + y + '" x2="' + (width - 12) + '" y2="' + y + '" stroke="rgba(148,163,184,0.16)" stroke-dasharray="3 3" />' +
               '<text x="4" y="' + (Number(y) + 4) + '" fill="#94a3b8" font-size="10" font-family="JetBrains Mono, monospace">' + val + '</text>';
      })
      .join('');

    const xLabels = series.labels
      .map((lbl, idx) => {
        const x = (padX + (idx / (series.labels.length - 1)) * (width - padX - 16)).toFixed(1);
        return '<text x="' + x + '" y="' + (height - 2) + '" text-anchor="middle" fill="#94a3b8" font-size="10" font-family="JetBrains Mono, monospace">' + escapeHtml(lbl) + '</text>';
      })
      .join('');

    const lines = series.cohorts
      .map((c) => {
        const pts = c.points
          .map((val, idx) => {
            const x = (padX + (idx / (c.points.length - 1)) * (width - padX - 16)).toFixed(1);
            const y = (padY + ((max - val) / span) * (height - padY * 2)).toFixed(1);
            return x + ',' + y;
          })
          .join(' ');
        return '<polyline fill="none" stroke="' + c.color + '" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" points="' + pts + '" />';
      })
      .join('');

    chartHost.innerHTML =
      '<svg viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="Sector rotation performance chart">' +
      gridLines +
      '<line x1="' + padX + '" y1="' + zeroY.toFixed(1) + '" x2="' + (width - 12) + '" y2="' + zeroY.toFixed(1) + '" stroke="rgba(148,163,184,0.38)" />' +
      lines +
      xLabels +
      '</svg>';

    tbody.innerHTML = series.cohorts
      .map((c) => {
        const isPos = c.returnPct.startsWith('+');
        return '<tr>' +
          '<td>' + escapeHtml(c.name) + '</td>' +
          '<td class="num mono ' + (isPos ? 'positive' : 'negative') + '">' + escapeHtml(c.returnPct) + '</td>' +
          '<td class="num mono">' + escapeHtml(c.netFlow) + '</td>' +
          '<td class="muted-cell">' + escapeHtml(c.regime) + '</td>' +
        '</tr>';
      })
      .join('');
  }

  function renderAlertsAndBriefings() {
    const list = document.getElementById('alert-rules-list');
    const briefings = document.getElementById('briefings-list');
    if (list) {
      if (state.rules.length === 0) {
        list.innerHTML = '<li class="rule-item muted-cell">No alert rules configured. Add one above to monitor sweeps.</li>';
      } else {
        list.innerHTML = state.rules
          .map((rule) =>
            '<li class="rule-item">' +
              '<span><strong class="mono">' + escapeHtml(rule.ticker) + '</strong> · ' + escapeHtml(rule.kind) + ' ≥ <span class="mono">$' + rule.thresholdM.toFixed(1) + 'M</span></span>' +
              '<span class="rule-actions">' +
                '<button class="btn btn-secondary toggle-rule-btn" data-rule-id="' + rule.id + '" type="button">' + (rule.active ? 'Active' : 'Paused') + '</button>' +
                '<button class="btn btn-secondary remove-rule-btn" data-rule-id="' + rule.id + '" type="button">Remove</button>' +
              '</span>' +
            '</li>'
          )
          .join('');
      }
    }

    if (briefings) {
      briefings.innerHTML = BRIEFINGS.map((b) =>
        '<article class="briefing-item">' +
          '<div class="briefing-meta">' + escapeHtml(b.time) + '</div>' +
          '<div class="briefing-title">' + escapeHtml(b.title) + '</div>' +
          '<p class="briefing-body">' + escapeHtml(b.body) + '</p>' +
        '</article>'
      ).join('');
    }
  }

  function wireEvents() {
    const themeToggle = document.getElementById('theme-toggle');
    if (themeToggle) {
      themeToggle.addEventListener('click', () => {
        const html = document.documentElement;
        const next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        html.setAttribute('data-theme', next);
        themeToggle.textContent = next === 'dark' ? 'Light Mode' : 'Dark Mode';
      });
    }

    const feedToggle = document.getElementById('feed-toggle');
    if (feedToggle) {
      feedToggle.addEventListener('click', () => {
        state.liveFeed = !state.liveFeed;
        feedToggle.textContent = state.liveFeed ? 'Pause Live Feed' : 'Resume Live Feed';
      });
    }

    const exportCsv = document.getElementById('export-csv');
    if (exportCsv) {
      exportCsv.addEventListener('click', () => {
        const header = 'Ticker,Company,Group,Price,ChangePct,RelVol,NetFlowM,VWAP,DarkPoolPct,PutCall';
        const rows = WATCHLIST_DATA.map((r) =>
          [r.ticker, '"' + r.company + '"', r.group, r.price.toFixed(2), r.changePct.toFixed(2), r.relVol.toFixed(2), r.netFlowM.toFixed(1), r.vwap.toFixed(2), r.darkPoolPct.toFixed(1), r.putCall.toFixed(2)].join(',')
        );
        const blob = new Blob([[header].concat(rows).join('\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'alphapulse-mag7-semis.csv';
        link.click();
        URL.revokeObjectURL(url);
      });
    }

    document.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        state.sector = btn.getAttribute('data-sector') || 'all';
        renderWatchlist();
      });
    });

    const searchInput = document.getElementById('watchlist-search');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        state.search = e.target.value || '';
        renderWatchlist();
      });
    }

    document.querySelectorAll('.sort-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-sort') || 'netFlowM';
        if (state.sortKey === key) {
          state.sortDir = state.sortDir === 'desc' ? 'asc' : 'desc';
        } else {
          state.sortKey = key;
          state.sortDir = 'desc';
        }
        renderWatchlist();
      });
    });

    const watchlistBody = document.getElementById('watchlist-body');
    if (watchlistBody) {
      watchlistBody.addEventListener('click', (e) => {
        const row = e.target.closest('tr[data-ticker]');
        if (!row) return;
        state.selectedTicker = row.getAttribute('data-ticker') || 'NVDA';
        renderWatchlist();
      });
    }

    document.querySelectorAll('.flow-type-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.flow-type-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        state.flowType = btn.getAttribute('data-flow-type') || 'all';
        renderFlow();
      });
    });

    const sentimentSelect = document.getElementById('flow-sentiment');
    if (sentimentSelect) {
      sentimentSelect.addEventListener('change', (e) => {
        state.flowSentiment = e.target.value;
        renderFlow();
      });
    }

    const sizeSelect = document.getElementById('flow-min-size');
    if (sizeSelect) {
      sizeSelect.addEventListener('change', (e) => {
        state.flowMinSize = Number(e.target.value) || 0;
        renderFlow();
      });
    }

    document.querySelectorAll('.tf-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tf-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        state.timeframe = btn.getAttribute('data-tf') || '1D';
        renderRotation();
      });
    });

    const alertForm = document.getElementById('alert-form');
    if (alertForm) {
      alertForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const tickerEl = document.getElementById('alert-ticker');
        const kindEl = document.getElementById('alert-kind');
        const threshEl = document.getElementById('alert-threshold');
        const ticker = (tickerEl.value || '').trim().toUpperCase();
        const thresholdM = Number(threshEl.value);
        if (!ticker || !Number.isFinite(thresholdM) || thresholdM <= 0) return;
        state.rules.unshift({
          id: Date.now(),
          ticker: ticker,
          kind: kindEl.value,
          thresholdM: thresholdM,
          active: true
        });
        tickerEl.value = '';
        renderAlertsAndBriefings();
      });
    }

    const rulesList = document.getElementById('alert-rules-list');
    if (rulesList) {
      rulesList.addEventListener('click', (e) => {
        const toggleBtn = e.target.closest('.toggle-rule-btn');
        if (toggleBtn) {
          const id = Number(toggleBtn.getAttribute('data-rule-id'));
          const rule = state.rules.find((r) => r.id === id);
          if (rule) rule.active = !rule.active;
          renderAlertsAndBriefings();
          return;
        }
        const removeBtn = e.target.closest('.remove-rule-btn');
        if (removeBtn) {
          const id = Number(removeBtn.getAttribute('data-rule-id'));
          state.rules = state.rules.filter((r) => r.id !== id);
          renderAlertsAndBriefings();
        }
      });
    }
  }

  function startPulseSimulation() {
    window.setInterval(() => {
      if (!state.liveFeed) return;
      for (const item of WATCHLIST_DATA) {
        const jitter = (Math.random() - 0.49) * 0.14;
        item.price = Math.max(10, Number((item.price * (1 + jitter / 100)).toFixed(2)));
        item.changePct = Number((item.changePct + jitter).toFixed(2));
        item.spark[item.spark.length - 1] = item.price;
      }
      const mag7Flow = WATCHLIST_DATA.filter((w) => w.group === 'mag7').reduce((sum, w) => sum + w.netFlowM, 0);
      const semisFlow = WATCHLIST_DATA.filter((w) => w.group === 'semis').reduce((sum, w) => sum + w.netFlowM, 0);
      const magEl = document.getElementById('kpi-mag7-flow');
      const semisEl = document.getElementById('kpi-semis-flow');
      if (magEl) magEl.textContent = (mag7Flow >= 0 ? '+' : '-') + '$' + (Math.abs(mag7Flow) / 1000).toFixed(2) + 'B';
      if (semisEl) semisEl.textContent = (semisFlow >= 0 ? '+' : '-') + '$' + (Math.abs(semisFlow) / 1000).toFixed(2) + 'B';
      const updated = document.getElementById('last-updated');
      if (updated) updated.textContent = 'Updated ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      renderWatchlist();
    }, 3500);
  }

  wireEvents();
  renderWatchlist();
  renderFlow();
  renderRotation();
  renderAlertsAndBriefings();
  startPulseSimulation();
})();
