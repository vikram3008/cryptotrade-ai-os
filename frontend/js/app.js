// ============================================================
// CRYPTOTRADE — Main Application JS
// Talks to the FastAPI backend (see js/api.js) for auth, portfolio,
// positions, strategies, alerts, watchlist, trades and the AI copilot.
// Chart rendering / sparklines / UI helpers stay entirely client-side.
// ============================================================

// ------------------------------------------------------------
// AUTH GUARD
// ------------------------------------------------------------
if (!Auth.isLoggedIn()) {
  window.location.href = './login/index.html';
}

const logoutBtn = document.getElementById('logoutBtn');
if (logoutBtn) {
  logoutBtn.addEventListener('click', () => {
    Auth.clearSession();
    window.location.href = './login/index.html';
  });
}

// ============================================================
// GLOBAL STATE
// (Populated from the backend on load - see loadInitialData() below.
//  Falls back to sensible defaults if a call fails so the UI never
//  ends up completely blank.)
// ============================================================
const state = {
  theme: 'dark',
  activePage: 'dashboard',
  activeChartPeriod: '1M',
  prices: {
    BTC: { price: 67842.50, change: -0.15, vol: '38.2B' },
    ETH: { price: 3521.88, change: 0.33, vol: '14.1B' },
    SOL: { price: 182.40, change: -0.67, vol: '5.2B' },
    BNB: { price: 412.68, change: 0.55, vol: '3.8B' },
    XRP: { price: 0.6042, change: -1.40, vol: '6.1B' },
    ADA: { price: 0.4021, change: 1.45, vol: '2.9B' },
    AVAX: { price: 38.72, change: -0.50, vol: '1.8B' },
    DOT: { price: 7.34, change: -0.22, vol: '1.1B' },
    DOGE: { price: 0.1124, change: 2.11, vol: '4.3B' },
    MATIC: { price: 0.6421, change: -1.04, vol: '2.1B' },
    LINK: { price: 14.82, change: -2.45, vol: '1.7B' },
  },
  portfolio: { total: 118420, dayPnL: 2847, monthPnL: 18240, winRate: 73.4 },
  positions: [],
  strategies: [],
  alerts: [],
  scannerResults: [
    { pair: 'XRP/USDT', rsi: 28.4, signal: 'Oversold', confidence: 845, price: 0.6042, change: -1.51 },
    { pair: 'LINK/USDT', rsi: 27.1, signal: 'Oversold', confidence: 702, price: 14.82, change: -2.41 },
    { pair: 'DOGE/USDT', rsi: 75.4, signal: 'Overbought', confidence: 723, price: 0.1124, change: 2.11 },
    { pair: 'MATIC/USDT', rsi: 79.8, signal: 'Overbought', confidence: 695, price: 0.6421, change: -1.04 },
    { pair: 'UNI/USDT', rsi: 73.1, signal: 'Overbought', confidence: 480, price: 8.421, change: 1.06 },
  ],
  chatHistory: [],
  backtestConfig: { strategy: 'RSI Momentum Pro', asset: 'BTC/USDT', timeframe: '1H', startDate: '2024-01-01', endDate: '2024-12-31', capital: 10000 },
  backtestResults: { totalReturn: 142.6, sharpe: 2.14, sortino: 3.42, calmar: 4.28, maxDD: -12.4, winRate: 68.4, trades: 284 },
};

// ============================================================
// INITIAL DATA LOAD FROM BACKEND
// ============================================================
async function loadInitialData() {
  try {
    const me = await api.me();
    localStorage.setItem('full_name', me.full_name);
    applyUserProfile(me);
  } catch (err) {
    console.warn('Could not load profile:', err.message);
  }

  try {
    const portfolio = await api.portfolio();
    state.portfolio = {
      total: portfolio.live_balance,
      dayPnL: portfolio.day_pnl,
      monthPnL: portfolio.month_pnl,
      winRate: portfolio.win_rate,
    };
  } catch (err) {
    console.warn('Could not load portfolio:', err.message);
  }

  try {
    const positions = await api.positions('live');
    state.positions = positions.map(mapPosition);
  } catch (err) {
    console.warn('Could not load positions:', err.message);
  }

  try {
    const strategies = await api.strategies();
    state.strategies = strategies.map(mapStrategy);
  } catch (err) {
    console.warn('Could not load strategies:', err.message);
  }

  try {
    const alerts = await api.alerts();
    state.alerts = alerts.map(mapAlert);
  } catch (err) {
    console.warn('Could not load alerts:', err.message);
  }

  try {
    const prices = await api.prices();
    Object.keys(prices).forEach(sym => { state.prices[sym] = prices[sym]; });
  } catch (err) {
    console.warn('Could not load market prices:', err.message);
  }

  try {
    const history = await api.chatHistory();
    if (history.length === 0) {
      addChatMsg('ai', welcomeMessage());
    } else {
      history.forEach(m => addChatMsg(m.role, formatChatText(m.role, m.text)));
    }
  } catch (err) {
    addChatMsg('ai', welcomeMessage());
  }

  renderStrategies();
  renderAlerts();
  renderPositions();
  buildTicker();
  renderAllCharts();
}

function applyUserProfile(me) {
  const nameEl = document.getElementById('sidebar-user-name');
  const avatarEl = document.getElementById('sidebar-user-avatar');
  if (nameEl) nameEl.textContent = me.full_name;
  if (avatarEl) {
    const initials = me.full_name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
    avatarEl.textContent = initials || 'U';
  }
}

function mapPosition(p) {
  const current = state.prices[p.pair.split('/')[0]]?.price || p.entry_price;
  const pnl = p.side === 'long'
    ? (current - p.entry_price) * p.size
    : (p.entry_price - current) * p.size;
  const pnlPct = p.entry_price ? (pnl / (p.entry_price * p.size)) * 100 : 0;
  return {
    id: p.id,
    pair: p.pair,
    side: p.side,
    size: `${p.size} ${p.pair.split('/')[0]}`,
    entry: p.entry_price,
    current,
    pnl,
    pnlPct: Math.round(pnlPct * 100) / 100,
    liq: p.liquidation_price,
  };
}

function mapStrategy(s) {
  return {
    id: s.id,
    name: s.name,
    pair: s.pair,
    status: s.status,
    pnl: s.pnl,
    pnlPct: s.pnl_pct,
    trades: s.trades,
    winRate: s.win_rate,
    maxDD: s.max_dd,
    color: s.color,
  };
}

function mapAlert(a) {
  const iconMap = { price: '📈', rsi: '📊', whale: '🐋', sentiment: '💬', risk: '⚠️', strategy: '🤖', custom: '🔔' };
  const colorMap = { price: '#00d4ff', rsi: '#ffd700', whale: '#ff8c00', sentiment: '#8b5cf6', risk: '#ff4466', strategy: '#00d4ff', custom: '#00d4ff' };
  return {
    id: a.id,
    type: a.alert_type,
    icon: iconMap[a.alert_type] || '🔔',
    title: `${a.asset} Alert`,
    label: a.label,
    status: a.status,
    desc: a.description,
    time: timeAgo(a.created_at),
    color: colorMap[a.alert_type] || '#00d4ff',
  };
}

function timeAgo(isoString) {
  const diffMs = Date.now() - new Date(isoString).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function welcomeMessage() {
  const name = Auth.getFullName() || 'there';
  return `<div class="ai-insight-msg"><strong>Hello, ${name}! I'm your AI Trading Copilot.</strong> I have context on your portfolio, strategies, and market conditions.</div>
    <div class="mt-8"><span class="badge badge-ai">Current Status</span></div>
    <div class="mt-8 fs-11" style="line-height:1.8">
      Portfolio: <strong>$${state.portfolio.total.toLocaleString()}</strong><br>
      Market Regime: <strong class="text-accent">Accumulation Phase</strong><br>
      Risk Level: <strong class="text-neutral">Moderate</strong>
    </div>
    <div class="mt-8"><span class="badge badge-buy">Ask me anything</span></div>
    <div class="mt-8 fs-11">Try "Why is BTC falling right now?", "Analyze my portfolio risk", or "Best strategy for today?"</div>`;
}

function formatChatText(role, text) {
  // Backend replies are plain text; wrap them so they look consistent
  // with the styled HTML the assistant bubble expects.
  if (role === 'ai') {
    return `<div class="fs-12" style="line-height:1.7">${text}</div>`;
  }
  return text;
}

// ============================================================
// THEME
// ============================================================
function toggleTheme() {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', state.theme);
  const btn = document.getElementById('themeToggle');
  btn.textContent = state.theme === 'dark' ? '☀️' : '🌙';
  localStorage.setItem('ct-theme', state.theme);
  setTimeout(() => renderAllCharts(), 100);
}

function initTheme() {
  const saved = localStorage.getItem('ct-theme') || 'dark';
  state.theme = saved;
  document.documentElement.setAttribute('data-theme', saved);
  const btn = document.getElementById('themeToggle');
  if (btn) btn.textContent = saved === 'dark' ? '☀️' : '🌙';
}

// ============================================================
// NAVIGATION
// ============================================================
function navigate(page) {
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.querySelectorAll(`[data-nav="${page}"]`).forEach(n => n.classList.add('active'));

  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const target = document.getElementById(`page-${page}`);
  if (target) target.classList.add('active');

  state.activePage = page;

  setTimeout(() => {
    renderChartsForPage(page);
    if (page === 'markets') initOrderbook();
    if (page === 'exchange') refreshExchangeStatus();
  }, 50);
}

function renderChartsForPage(page) {
  switch (page) {
    case 'dashboard': renderDashboardCharts(); break;
    case 'markets': renderMarketChart(); break;
    case 'research': renderResearchCharts(); break;
    case 'backtesting': renderBacktestCharts(); break;
    case 'paper-trading': renderPaperChart(); break;
    case 'trade': renderTradeChart(); break;
    case 'admin': renderAdminChart(); break;
  }
}

// ============================================================
// CHART HELPERS
// ============================================================
function getChartColors() {
  const isDark = state.theme === 'dark';
  return {
    cyan: isDark ? '#00d4ff' : '#0066cc',
    green: isDark ? '#00ff88' : '#00aa55',
    red: isDark ? '#ff4466' : '#cc2244',
    yellow: isDark ? '#ffd700' : '#cc8800',
    purple: '#8b5cf6',
    gridColor: isDark ? 'rgba(0,212,255,0.06)' : 'rgba(30,80,160,0.07)',
    textColor: isDark ? '#7a9cc4' : '#3a5a8a',
    bgCard: isDark ? '#121c2e' : '#ffffff',
  };
}

function generatePriceData(points, base, volatility = 0.02) {
  const data = [];
  let price = base;
  for (let i = 0; i < points; i++) {
    price = price * (1 + (Math.random() - 0.48) * volatility);
    data.push(Math.round(price * 100) / 100);
  }
  return data;
}

function generateLabels(count, unit = 'month') {
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const days = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  if (unit === 'month') return Array.from({ length: count }, (_, i) => months[i % 12]);
  if (unit === 'day') return Array.from({ length: count }, (_, i) => days[i % 7]);
  return Array.from({ length: count }, (_, i) => `${i}:00`);
}

const chartInstances = {};

function destroyChart(id) {
  if (chartInstances[id]) {
    chartInstances[id].destroy();
    delete chartInstances[id];
  }
}

function createLineChart(id, labels, data, color, options = {}) {
  destroyChart(id);
  const canvas = document.getElementById(id);
  if (!canvas) return;
  const c = getChartColors();
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, color + '30');
  gradient.addColorStop(1, color + '00');

  chartInstances[id] = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        data,
        borderColor: color,
        backgroundColor: gradient,
        borderWidth: 1.5,
        fill: true,
        tension: 0.4,
        pointRadius: 0,
        pointHoverRadius: 4,
        pointHoverBackgroundColor: color,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: c.bgCard,
          borderColor: color,
          borderWidth: 1,
          titleColor: c.textColor,
          bodyColor: '#e8f0ff',
          padding: 10,
          cornerRadius: 6,
          ...options.tooltip
        }
      },
      scales: {
        x: {
          grid: { color: c.gridColor, drawBorder: false },
          ticks: { color: c.textColor, font: { size: 10, family: 'JetBrains Mono' }, maxTicksLimit: 8 },
          border: { dash: [3,3] }
        },
        y: {
          position: 'right',
          grid: { color: c.gridColor, drawBorder: false },
          ticks: { color: c.textColor, font: { size: 10, family: 'JetBrains Mono' }, maxTicksLimit: 6,
            callback: (v) => options.yFormat ? options.yFormat(v) : v.toLocaleString()
          },
          border: { dash: [3,3] }
        }
      },
      ...options.extra
    }
  });
  return chartInstances[id];
}

function createBarChart(id, labels, datasets, options = {}) {
  destroyChart(id);
  const canvas = document.getElementById(id);
  if (!canvas) return;
  const c = getChartColors();
  const ctx = canvas.getContext('2d');
  chartInstances[id] = new Chart(ctx, {
    type: 'bar',
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: options.legend || false, labels: { color: c.textColor, font: { size: 10 } } }, tooltip: { backgroundColor: c.bgCard, borderColor: c.cyan, borderWidth: 1, titleColor: c.textColor, bodyColor: '#e8f0ff', padding: 8, cornerRadius: 6 } },
      scales: {
        x: { grid: { display: false }, ticks: { color: c.textColor, font: { size: 10 } } },
        y: { grid: { color: c.gridColor }, ticks: { color: c.textColor, font: { size: 10 } }, ...options.yAxis }
      },
      ...options.extra
    }
  });
}

// ============================================================
// MINI SPARKLINES
// ============================================================
function drawSparkline(canvasId, data, color) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  data.forEach((v, i) => {
    const x = (i / (data.length - 1)) * w;
    const y = h - ((v - min) / range) * (h - 4) - 2;
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  });
  ctx.stroke();
}

// ============================================================
// DASHBOARD CHARTS
// ============================================================
function renderDashboardCharts() {
  const c = getChartColors();
  const labels = generateLabels(12, 'month');
  const portfolioData = generatePriceData(12, 50000, 0.08);
  portfolioData[portfolioData.length - 1] = state.portfolio.total;

  createLineChart('portfolioChart', labels, portfolioData, c.cyan, {
    yFormat: v => '$' + (v/1000).toFixed(0) + 'K'
  });

  state.strategies.forEach((s, i) => {
    const d = generatePriceData(20, 100, 0.04);
    drawSparkline(`spark-${i}`, d, s.color);
  });
}

// ============================================================
// MARKETS CHART
// ============================================================
let marketChartPair = 'BTC/USDT';
let marketChartPeriod = '1D';

function renderMarketChart() {
  const c = getChartColors();
  const pointsMap = { '1H': 60, '4H': 96, '1D': 90, '1W': 52, '1M': 12 };
  const pts = pointsMap[marketChartPeriod] || 60;
  const base = state.prices[marketChartPair.split('/')[0]]?.price || 67000;
  const data = generatePriceData(pts, base * 0.85, 0.018);
  data[data.length - 1] = base;

  const labelUnit = marketChartPeriod === '1M' ? 'month' : marketChartPeriod === '1W' ? 'day' : 'hour';
  const labels = generateLabels(pts, labelUnit);

  createLineChart('marketPriceChart', labels, data, c.cyan, {
    yFormat: v => '$' + v.toLocaleString()
  });

  ['btc','eth','sol','bnb','xrp'].forEach(sym => {
    const d = generatePriceData(20, 100, 0.03);
    drawSparkline(`wl-spark-${sym}`, d, sym === 'sol' ? c.red : c.cyan);
  });
}

// ============================================================
// RESEARCH CHARTS
// ============================================================
function renderResearchCharts() {
  const c = getChartColors();
  const rsiData = Array.from({ length: 60 }, () => 30 + Math.random() * 50);
  createLineChart('rsiChart', Array.from({ length: 60 }, (_, i) => i), rsiData, c.cyan, {
    yFormat: v => v.toFixed(0),
  });

  const macdData = Array.from({ length: 60 }, () => (Math.random() - 0.5) * 800);
  createBarChart('macdChart', Array.from({ length: 60 }, (_, i) => i), [{
    data: macdData,
    backgroundColor: macdData.map(v => v >= 0 ? c.green + 'cc' : c.red + 'cc'),
    borderWidth: 0,
    borderRadius: 1,
  }]);
}

// ============================================================
// BACKTESTING CHARTS
// ============================================================
function renderBacktestCharts() {
  const c = getChartColors();
  const labels = generateLabels(24, 'month');

  const equity = generatePriceData(24, 10000, 0.06);
  equity[equity.length - 1] = 24260;
  const benchmark = generatePriceData(24, 10000, 0.04);
  benchmark[benchmark.length - 1] = 16800;

  destroyChart('equityChart');
  const canvas = document.getElementById('equityChart');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    const g1 = ctx.createLinearGradient(0, 0, 0, canvas.height);
    g1.addColorStop(0, c.cyan + '25'); g1.addColorStop(1, c.cyan + '00');
    const g2 = ctx.createLinearGradient(0, 0, 0, canvas.height);
    g2.addColorStop(0, c.yellow + '15'); g2.addColorStop(1, c.yellow + '00');
    chartInstances['equityChart'] = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [
          { label: 'Strategy', data: equity, borderColor: c.cyan, backgroundColor: g1, borderWidth: 2, fill: true, tension: 0.4, pointRadius: 0 },
          { label: 'Benchmark', data: benchmark, borderColor: c.yellow, backgroundColor: g2, borderWidth: 1.5, fill: true, tension: 0.4, pointRadius: 0, borderDash: [4,4] }
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { display: true, position: 'top', labels: { color: c.textColor, font: { size: 10 }, boxWidth: 20, padding: 14 } },
          tooltip: { backgroundColor: c.bgCard, borderColor: c.cyan, borderWidth: 1, titleColor: c.textColor, bodyColor: '#e8f0ff', padding: 8, cornerRadius: 6 }
        },
        scales: {
          x: { grid: { color: c.gridColor }, ticks: { color: c.textColor, font: { size: 10 }, maxTicksLimit: 8 } },
          y: { grid: { color: c.gridColor }, ticks: { color: c.textColor, font: { size: 10 }, callback: v => '$' + (v/1000).toFixed(0) + 'K' } }
        }
      }
    });
  }

  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const returns = [3.2, 8.1, -2.4, 5.6, -1.2, 9.3, 4.4, -3.1, 6.8, 2.9, 7.1, 5.4];
  createBarChart('monthlyReturns', months, [{
    data: returns,
    backgroundColor: returns.map(v => v >= 0 ? c.green + 'cc' : c.red + 'cc'),
    borderWidth: 0, borderRadius: 2,
  }]);

  const ddData = Array.from({ length: 24 }, () => -(Math.random() * 14));
  createLineChart('drawdownChart', labels, ddData, c.red, {
    yFormat: v => v.toFixed(1) + '%'
  });
}

// ============================================================
// PAPER TRADING CHART
// ============================================================
function renderPaperChart() {
  const c = getChartColors();
  const data = generatePriceData(90, 55000, 0.018);
  data[data.length - 1] = state.prices.BTC.price;
  createLineChart('paperChart', generateLabels(90, 'day'), data, c.cyan, {
    yFormat: v => '$' + v.toLocaleString()
  });
}

// ============================================================
// TRADE CHART
// ============================================================
function renderTradeChart() {
  const c = getChartColors();
  const data = generatePriceData(60, 58000, 0.02);
  data[data.length - 1] = state.prices.BTC.price;
  createLineChart('tradeChart', generateLabels(60, 'hour'), data, c.cyan, {
    yFormat: v => '$' + v.toLocaleString()
  });
}

// ============================================================
// ADMIN CHART
// ============================================================
function renderAdminChart() {
  const c = getChartColors();
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const revenue = [28000, 32000, 38000, 41000, 45000, 52000, 58000, 62000, 68000, 74000, 81000, 184248];
  createBarChart('adminRevenueChart', months, [{
    data: revenue,
    backgroundColor: c.cyan + 'bb',
    borderRadius: 3,
    borderWidth: 0,
  }]);
}

// ============================================================
// RENDER ALL CHARTS
// ============================================================
function renderAllCharts() {
  renderChartsForPage(state.activePage);
}

// ============================================================
// TICKER
// ============================================================
function buildTicker() {
  const symbols = Object.entries(state.prices);
  let html = '';
  for (let r = 0; r < 2; r++) {
    symbols.forEach(([sym, d]) => {
      const up = d.change >= 0;
      html += `<div class="ticker-item">
        <span class="symbol">${sym}</span>
        <span class="price">$${d.price.toLocaleString()}</span>
        <span class="change ${up ? 'up' : 'down'}">${up ? '+' : ''}${d.change}%</span>
      </div>`;
    });
  }
  const el = document.getElementById('ticker-inner');
  if (el) el.innerHTML = html;
}

// ============================================================
// LIVE PRICE UPDATES (pulled from the backend's simulated feed)
// ============================================================
function startPriceUpdates() {
  setInterval(async () => {
    try {
      const prices = await api.prices();
      Object.keys(prices).forEach(sym => { state.prices[sym] = prices[sym]; });
    } catch (err) {
      // fall back to local jitter if the backend is briefly unreachable
      Object.keys(state.prices).forEach(sym => {
        const p = state.prices[sym];
        const delta = (Math.random() - 0.5) * 0.003;
        p.price = Math.round(p.price * (1 + delta) * 100) / 100;
      });
    }
    buildTicker();
    updatePriceDisplays();
    updateOrderbook();
    renderPositions();
  }, 3000);
}

function updatePriceDisplays() {
  const btc = state.prices.BTC;
  const els = document.querySelectorAll('[data-live-btc]');
  els.forEach(el => el.textContent = '$' + btc.price.toLocaleString());
  const tradePrice = document.getElementById('trade-price');
  if (tradePrice) tradePrice.textContent = '$' + btc.price.toLocaleString();
}

// ============================================================
// ORDERBOOK (simulated depth around the live BTC price)
// ============================================================
function initOrderbook() {
  updateOrderbook();
}

function updateOrderbook() {
  const ob = document.getElementById('orderbook-asks');
  const obBids = document.getElementById('orderbook-bids');
  if (!ob || !obBids) return;

  const basePrice = state.prices.BTC.price;

  let asksHtml = '';
  let bidsHtml = '';
  for (let i = 0; i < 12; i++) {
    const askPrice = (basePrice + (12 - i) * 8 + Math.random() * 5).toFixed(2);
    const askVol = (Math.random() * 2 + 0.05).toFixed(3);
    const askTotal = (askPrice * askVol).toFixed(0);
    const fillW = Math.random() * 70 + 10;
    asksHtml += `<div class="orderbook-row" onclick="setTradePrice(${askPrice})">
      <span class="text-negative">${parseFloat(askPrice).toLocaleString()}</span>
      <span style="text-align:right;color:var(--text-secondary)">${askVol}</span>
      <span style="text-align:right;color:var(--text-muted)">${parseInt(askTotal).toLocaleString()}</span>
      <div class="orderbook-fill" style="width:${fillW}%;background:var(--negative)"></div>
    </div>`;
  }

  const spread = document.getElementById('ob-spread');
  if (spread) spread.textContent = '$' + basePrice.toLocaleString();

  for (let i = 0; i < 12; i++) {
    const bidPrice = (basePrice - i * 8 - Math.random() * 5).toFixed(2);
    const bidVol = (Math.random() * 3 + 0.05).toFixed(3);
    const bidTotal = (bidPrice * bidVol).toFixed(0);
    const fillW = Math.random() * 70 + 10;
    bidsHtml += `<div class="orderbook-row" onclick="setTradePrice(${bidPrice})">
      <span class="text-positive">${parseFloat(bidPrice).toLocaleString()}</span>
      <span style="text-align:right;color:var(--text-secondary)">${bidVol}</span>
      <span style="text-align:right;color:var(--text-muted)">${parseInt(bidTotal).toLocaleString()}</span>
      <div class="orderbook-fill" style="width:${fillW}%;background:var(--positive)"></div>
    </div>`;
  }

  ob.innerHTML = asksHtml;
  obBids.innerHTML = bidsHtml;
}

function setTradePrice(price) {
  const el = document.getElementById('trade-limit-price');
  if (el) { el.value = price; showToast('Price Set', `Limit price set to $${parseFloat(price).toLocaleString()}`, '📋'); }
}

// ============================================================
// TOAST NOTIFICATIONS
// ============================================================
function showToast(title, subtitle, icon = '🔔') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `
    <span class="toast-icon">${icon}</span>
    <div>
      <div class="toast-text fw-600">${title}</div>
      <div class="toast-sub">${subtitle}</div>
    </div>`;
  container.appendChild(toast);
  setTimeout(() => { toast.style.opacity = '0'; toast.style.transform = 'translateX(40px)'; toast.style.transition = '0.3s'; setTimeout(() => toast.remove(), 300); }, 3500);
}

// ============================================================
// TRADE ACTIONS (persisted via backend)
// ============================================================
async function placeTrade(side) {
  const pair = document.getElementById('trade-tab-active')?.textContent || 'BTC/USDT';
  const amount = parseFloat(document.getElementById('trade-amount')?.value || '0.1');
  const orderType = document.querySelector('.trade-type-btn.active')?.textContent || 'Market';
  const limitPriceEl = document.getElementById('trade-limit-price');
  const limitPrice = limitPriceEl ? parseFloat(limitPriceEl.value) : undefined;

  try {
    const trade = await api.placeTrade({
      pair,
      side,
      amount,
      order_type: orderType,
      mode: 'live',
      limit_price: orderType === 'Limit' ? limitPrice : undefined,
    });
    const icon = side === 'buy' ? '🟢' : '🔴';
    const realTag = trade.is_real ? ' • LIVE (real exchange fill)' : ' • simulated';
    showToast(`${side.toUpperCase()} Order Placed`, `${amount} ${pair.split('/')[0]} @ $${trade.price.toLocaleString()}${realTag}`, icon);

    const positions = await api.positions('live');
    state.positions = positions.map(mapPosition);
    renderPositions();

    const portfolio = await api.portfolio();
    state.portfolio.total = portfolio.live_balance;
  } catch (err) {
    showToast('Trade Failed', err.message, '⚠️');
  }
}

async function closePosition(idx) {
  const pos = state.positions[idx];
  if (!pos) return;
  try {
    const result = await api.closePosition(pos.id);
    showToast('Position Closed', `${pos.pair} — P&L: ${result.pnl >= 0 ? '+' : ''}$${result.pnl.toFixed(2)}`, '✅');
    state.positions.splice(idx, 1);
    renderPositions();
  } catch (err) {
    showToast('Close Failed', err.message, '⚠️');
  }
}

function renderPositions() {
  const containers = document.querySelectorAll('.positions-table');
  containers.forEach(c => {
    c.innerHTML = state.positions.map((pos, i) => `
      <tr>
        <td><span class="fw-600">${pos.pair}</span></td>
        <td><span class="pos-side ${pos.side}">${pos.side.toUpperCase()}</span></td>
        <td class="text-mono">${pos.size}</td>
        <td class="text-mono">$${pos.entry.toLocaleString()}</td>
        <td class="text-mono" data-live-btc>$${pos.current.toLocaleString()}</td>
        <td class="text-mono ${pos.pnl >= 0 ? 'text-positive' : 'text-negative'}">${pos.pnl >= 0 ? '+' : ''}$${pos.pnl.toFixed(2)}<br><span style="font-size:10px">${pos.pnlPct >= 0 ? '+' : ''}${pos.pnlPct}%</span></td>
        <td class="text-mono text-negative">$${pos.liq.toLocaleString()}</td>
        <td><button class="btn btn-danger btn-sm" onclick="closePosition(${i})">Close</button></td>
      </tr>`).join('');
  });
}

// ============================================================
// STRATEGY ACTIONS
// ============================================================
async function toggleStrategy(idx) {
  const s = state.strategies[idx];
  if (!s) return;
  try {
    const updated = await api.toggleStrategy(s.id);
    s.status = updated.status;
    renderStrategies();
    showToast(`Strategy ${s.status === 'active' ? 'Resumed' : 'Paused'}`, s.name, s.status === 'active' ? '▶️' : '⏸️');
  } catch (err) {
    showToast('Action Failed', err.message, '⚠️');
  }
}

async function deleteStrategy(idx) {
  const s = state.strategies[idx];
  if (!s) return;
  try {
    await api.deleteStrategy(s.id);
    state.strategies.splice(idx, 1);
    renderStrategies();
    showToast('Strategy Removed', s.name, '🗑️');
  } catch (err) {
    showToast('Delete Failed', err.message, '⚠️');
  }
}

function renderStrategies() {
  const container = document.getElementById('strategies-list');
  if (!container) return;
  container.innerHTML = state.strategies.map((s, i) => `
    <div class="strategy-row">
      <div class="strategy-dot" style="background:${s.color}"></div>
      <div>
        <div class="strategy-name">${s.name}</div>
        <div class="strategy-meta">${s.pair} · Trades: ${s.trades} · Win: ${s.winRate}% · Max DD: ${s.maxDD}%</div>
      </div>
      <canvas class="mini-chart strategy-sparkline" id="spark-s${i}" width="70" height="28"></canvas>
      <div class="strategy-profit ${s.pnl >= 0 ? 'up' : 'down'}">
        ${s.pnl >= 0 ? '+' : ''}$${Math.abs(s.pnl).toLocaleString()}<br>
        <span style="font-size:10px">${s.pnlPct >= 0 ? '+' : ''}${s.pnlPct}%</span>
      </div>
      <span class="badge ${s.status === 'active' ? 'badge-live' : 'badge-paused'}">${s.status.toUpperCase()}</span>
      <div class="strategy-actions">
        <button class="icon-btn tooltip" data-tip="${s.status === 'active' ? 'Pause' : 'Resume'}" onclick="toggleStrategy(${i})">${s.status === 'active' ? '⏸' : '▶'}</button>
        <button class="icon-btn tooltip" data-tip="Settings" onclick="showToast('Settings', '${s.name} settings', '⚙️')">⚙</button>
        <button class="icon-btn tooltip" data-tip="Delete" onclick="deleteStrategy(${i})">🗑</button>
      </div>
    </div>`).join('');

  setTimeout(() => {
    state.strategies.forEach((s, i) => {
      const d = generatePriceData(20, 100, 0.04);
      if (s.pnl < 0) d.sort((a, b) => b - a);
      drawSparkline(`spark-s${i}`, d, s.color);
    });
  }, 50);
}

// ============================================================
// ALERTS
// ============================================================
function renderAlerts() {
  const container = document.getElementById('alerts-list');
  if (!container) return;
  container.innerHTML = state.alerts.map((a, i) => `
    <div class="alert-item">
      <div class="alert-icon" style="background:${a.color}22; color:${a.color}">${a.icon}</div>
      <div style="flex:1">
        <div class="flex-between mb-8">
          <span style="font-size:12px;font-weight:600">${a.title}</span>
          <span class="badge badge-${a.label.toLowerCase() === 'critical' ? 'critical' : a.label.toLowerCase() === 'high' ? 'sell' : 'neutral'}">${a.label}</span>
        </div>
        <div style="font-size:11px;color:var(--text-muted)">${a.desc}</div>
      </div>
      <span class="alert-time">${a.time}</span>
      <button class="icon-btn" onclick="dismissAlert(${i})" style="margin-left:6px">✕</button>
    </div>`).join('');
}

async function dismissAlert(idx) {
  const a = state.alerts[idx];
  if (!a) return;
  try {
    await api.deleteAlert(a.id);
    state.alerts.splice(idx, 1);
    renderAlerts();
  } catch (err) {
    showToast('Delete Failed', err.message, '⚠️');
  }
}

async function createAlert() {
  const asset = document.getElementById('alert-asset')?.value || 'BTC/USDT';
  const condition = document.getElementById('alert-condition')?.value || 'Price Above';
  const valueEl = document.querySelector('#page-alerts input[type="number"]');
  const value = valueEl ? parseFloat(valueEl.value) : undefined;

  try {
    const alert = await api.createAlert({ asset, condition, value, alert_type: 'custom', label: 'MEDIUM' });
    state.alerts.unshift(mapAlert(alert));
    renderAlerts();
    showToast('Alert Created', `${condition} alert for ${asset}`, '🔔');
  } catch (err) {
    showToast('Create Failed', err.message, '⚠️');
  }
}

// ============================================================
// SCANNER (client-side simulated signals - no backend model for this yet)
// ============================================================
function runScanner() {
  const btn = document.getElementById('scan-btn');
  if (btn) { btn.textContent = '⟳ Scanning...'; btn.disabled = true; }
  setTimeout(() => {
    state.scannerResults.forEach(r => {
      r.rsi = Math.round((Math.random() * 70 + 15) * 10) / 10;
      r.signal = r.rsi > 70 ? 'Overbought' : r.rsi < 30 ? 'Oversold' : 'Neutral';
      r.confidence = Math.round(Math.random() * 500 + 300);
    });
    renderScannerResults();
    if (btn) { btn.textContent = '⟳ Run Scan'; btn.disabled = false; }
    showToast('Scan Complete', `Found ${state.scannerResults.length} signals`, '🔍');
  }, 1500);
}

function renderScannerResults() {
  const tbody = document.getElementById('scanner-tbody');
  if (!tbody) return;
  tbody.innerHTML = state.scannerResults.map(r => {
    const isOB = r.signal === 'Overbought';
    const isOS = r.signal === 'Oversold';
    return `<div class="scanner-row">
      <span style="font-weight:600;color:var(--text-primary)">${r.pair}</span>
      <span class="text-mono ${isOS ? 'text-positive' : isOB ? 'text-negative' : ''}">${r.rsi}</span>
      <span class="badge ${isOS ? 'badge-buy' : isOB ? 'badge-sell' : 'badge-neutral'}">${r.signal}</span>
      <div style="display:flex;align-items:center;gap:4px">
        <div class="progress-bar" style="width:80px"><div class="progress-fill" style="width:${(r.confidence/1000*100).toFixed(0)}%;background:${isOS?'var(--positive)':isOB?'var(--negative)':'var(--neutral)'}"></div></div>
        <span style="font-size:10px;color:var(--text-muted)">${r.confidence}</span>
      </div>
      <span class="text-mono">$${r.price.toLocaleString()}</span>
      <span class="text-mono ${r.change >= 0 ? 'text-positive' : 'text-negative'}">${r.change >= 0 ? '+' : ''}${r.change}%</span>
      <button class="btn btn-primary btn-sm" onclick="showToast('Trade', 'Opening ${r.pair}', '📊')">Trade</button>
    </div>`;
  }).join('');
}

// ============================================================
// BACKTESTING (client-side simulated results)
// ============================================================
function runBacktest() {
  const btn = document.getElementById('backtest-btn');
  if (btn) { btn.innerHTML = '⟳ Running...'; btn.disabled = true; }
  setTimeout(() => {
    const r = state.backtestResults;
    r.totalReturn = (Math.random() * 200 + 50).toFixed(1);
    r.sharpe = (Math.random() * 3 + 1).toFixed(2);
    r.sortino = (Math.random() * 4 + 1).toFixed(2);
    r.calmar = (Math.random() * 5 + 1).toFixed(2);
    r.maxDD = -(Math.random() * 20 + 5).toFixed(1);
    r.winRate = (Math.random() * 30 + 50).toFixed(1);
    r.trades = Math.floor(Math.random() * 400 + 100);
    document.getElementById('bt-return').textContent = '+' + r.totalReturn + '%';
    document.getElementById('bt-sharpe').textContent = r.sharpe;
    document.getElementById('bt-sortino').textContent = r.sortino;
    document.getElementById('bt-calmar').textContent = r.calmar;
    document.getElementById('bt-maxdd').textContent = r.maxDD + '%';
    document.getElementById('bt-winrate').textContent = r.winRate + '%';
    if (btn) { btn.innerHTML = '▶ Run Backtest'; btn.disabled = false; }
    renderBacktestCharts();
    showToast('Backtest Complete', `${r.trades} trades — Return: +${r.totalReturn}%`, '📈');
  }, 2000);
}

// ============================================================
// AI COPILOT CHAT (backend-powered)
// ============================================================
async function sendChatMessage() {
  const input = document.getElementById('copilot-input');
  if (!input || !input.value.trim()) return;
  const msg = input.value.trim();
  input.value = '';

  addChatMsg('user', msg);
  showTyping();

  try {
    const reply = await api.sendChat(msg);
    removeTyping();
    addChatMsg('ai', formatChatText('ai', reply.text));
  } catch (err) {
    removeTyping();
    addChatMsg('ai', formatChatText('ai', `Sorry, I couldn't reach the AI service (${err.message}).`));
  }
}

function addChatMsg(role, text) {
  const msgs = document.getElementById('chat-messages');
  if (!msgs) return;
  const isAI = role === 'ai';
  const div = document.createElement('div');
  div.className = `chat-msg ${isAI ? '' : 'user'}`;
  div.innerHTML = `
    <div class="chat-avatar" style="background:${isAI ? 'linear-gradient(135deg,#00d4ff,#8b5cf6)' : 'linear-gradient(135deg,#ff4466,#8b5cf6)'}">
      ${isAI ? '🤖' : '👤'}
    </div>
    <div class="chat-bubble ${isAI ? 'ai-bubble' : 'user-bubble'}">${text}</div>`;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
}

function showTyping() {
  const msgs = document.getElementById('chat-messages');
  if (!msgs) return;
  const div = document.createElement('div');
  div.className = 'chat-msg';
  div.id = 'typing-indicator';
  div.innerHTML = `
    <div class="chat-avatar" style="background:linear-gradient(135deg,#00d4ff,#8b5cf6)">🤖</div>
    <div class="chat-bubble ai-bubble"><div class="typing-indicator"><div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div></div></div>`;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
}

function removeTyping() {
  const el = document.getElementById('typing-indicator');
  if (el) el.remove();
}

function useQuickPrompt(text) {
  const input = document.getElementById('copilot-input');
  if (input) { input.value = text; sendChatMessage(); }
}

// ============================================================
// BLOCKCHAIN / DAO (cosmetic - no backend model, kept as UI demo)
// ============================================================
function voteProposal(proposalId, vote) {
  showToast('Vote Cast', `You voted ${vote} on Proposal ${proposalId}`, vote === 'for' ? '✅' : '❌');
  const bar = document.getElementById(`vote-bar-${proposalId}`);
  if (bar && vote === 'for') {
    const current = parseInt(bar.style.width) || 70;
    bar.style.width = Math.min(current + 2, 98) + '%';
  }
}

function connectWallet() {
  showToast('Wallet Connected', '0x742d35Cc6634C0532925a3b8D4C9D...', '🔗');
  const btn = document.getElementById('connect-wallet-btn');
  if (btn) { btn.textContent = '✓ Connected'; btn.style.background = 'rgba(0,255,136,0.1)'; btn.style.color = 'var(--positive)'; btn.style.borderColor = 'rgba(0,255,136,0.25)'; }
}

// ============================================================
// ADMIN (cosmetic)
// ============================================================
function suspendUser(name) {
  showToast('User Suspended', name, '🔒');
}

function viewUser(name) {
  showToast('Viewing User', name, '👤');
}

// ============================================================
// MARKET CHART PERIOD
// ============================================================
function setMarketPeriod(period) {
  marketChartPeriod = period;
  document.querySelectorAll('.market-period-btn').forEach(b => b.classList.remove('active'));
  document.querySelectorAll(`[data-period="${period}"]`).forEach(b => b.classList.add('active'));
  renderMarketChart();
}

function setMarketPair(pair) {
  marketChartPair = pair;
  document.querySelectorAll('.watchlist-item').forEach(w => w.classList.remove('active'));
  renderMarketChart();
  showToast('Chart Updated', `Viewing ${pair}`, '📊');
}

// ============================================================
// RESEARCH TABS
// ============================================================
function switchResearchTab(tab) {
  document.querySelectorAll('.research-tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('[data-rtab]').forEach(c => c.classList.remove('active'));
  document.querySelector(`[data-rtabid="${tab}"]`)?.classList.add('active');
  document.getElementById(`rtab-${tab}`)?.classList.add('active');
}

function setDashPeriod(period, btn) {
  document.querySelectorAll('.chart-controls .chart-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderDashboardCharts();
}

function setTradeType(btn, type) {
  document.querySelectorAll('.trade-type-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  const limitField = document.getElementById('trade-limit-price');
  if (limitField) limitField.disabled = type === 'Market';
}

function filterAlerts(type, btn) {
  document.querySelectorAll('.chart-btn').forEach(b => {
    if (b.onclick && b.onclick.toString().includes('filterAlerts')) b.classList.remove('active');
  });
  btn.classList.add('active');
  showToast('Filter', `Showing ${type === 'all' ? 'all' : type} alerts`, '🔍');
}

// ============================================================
// MULTI-LEVEL BUY BUILDER (ladder orders - persisted via backend)
// ============================================================
const ladderLevelsContainer = document.getElementById('ladderLevels');
const addLevelBtn = document.getElementById('addLevelBtn');
const saveLadderBtn = document.getElementById('saveLadderBtn');

let ladderLevelCount = 0;

function createLadderLevel() {
  ladderLevelCount++;
  const row = document.createElement('div');
  row.className = 'ladder-level';
  row.innerHTML = `
    <label>Level ${ladderLevelCount}</label>
    <input type="number" class="input-field ladder-amount" placeholder="Amount">
    <input type="number" class="input-field ladder-price" placeholder="Buy Price">
    <button class="btn btn-danger remove-level-btn">✕</button>
  `;
  row.querySelector('.remove-level-btn').addEventListener('click', () => row.remove());
  ladderLevelsContainer.appendChild(row);
}

if (ladderLevelsContainer) {
  createLadderLevel();
  createLadderLevel();
  createLadderLevel();

  addLevelBtn.addEventListener('click', createLadderLevel);

  saveLadderBtn.addEventListener('click', async () => {
    const capital = Number(document.getElementById('ladderCapital').value);
    const levels = [];

    document.querySelectorAll('.ladder-level').forEach(level => {
      const amount = Number(level.querySelector('.ladder-amount').value);
      const price = Number(level.querySelector('.ladder-price').value);
      if (amount && price) levels.push({ amount, price });
    });

    if (!capital || levels.length === 0) {
      showToast('Missing Info', 'Enter total capital and at least one level', '⚠️');
      return;
    }

    try {
      await api.createLadder({ total_capital: capital, levels });
      showToast('Ladder Order Saved', `${levels.length} levels · $${capital.toLocaleString()} total`, '📊');
    } catch (err) {
      showToast('Save Failed', err.message, '⚠️');
    }
  });
}

// ============================================================
// INIT
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  navigate('dashboard');
  renderScannerResults();
  startPriceUpdates();

  loadInitialData();
  refreshExchangeStatus();

  document.getElementById('global-search')?.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') e.target.blur();
  });

  document.getElementById('copilot-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') sendChatMessage();
  });

  document.getElementById('themeToggle')?.addEventListener('click', toggleTheme);

  setTimeout(() => showToast('Market Open', 'Live data connected • 400+ pairs', '🟢'), 1200);
});

// ============================================================
// EXCHANGE CONNECTION (real trading account)
// ============================================================
state.exchange = { connected: false, exchange_name: null, testnet: true, live_trading_enabled: false };
let exchangeConnectTestnet = true;

function setTestnetMode(isTestnet) {
  exchangeConnectTestnet = isTestnet;
  document.getElementById('testnet-btn')?.classList.toggle('active', isTestnet);
  document.getElementById('mainnet-btn')?.classList.toggle('active', !isTestnet);
}

document.getElementById('exchange-select')?.addEventListener('change', (e) => {
  const needsPassphrase = e.target.value === 'coinbase' || e.target.value === 'okx';
  const group = document.getElementById('exchange-passphrase-group');
  if (group) group.style.display = needsPassphrase ? 'block' : 'none';
});

async function refreshExchangeStatus() {
  try {
    const status = await api.exchangeStatus();
    state.exchange = status;
    renderExchangeStatus();
  } catch (err) {
    console.warn('Could not load exchange status:', err.message);
  }
  try {
    const { source } = await api.marketSource();
    const label = document.getElementById('market-data-source-label');
    if (label) {
      label.textContent = source === 'simulated'
        ? 'simulated fallback (exchange API unreachable)'
        : `live prices from ${source}`;
    }
  } catch (err) {
    // non-critical
  }
}

function renderExchangeStatus() {
  const s = state.exchange;
  const badge = document.getElementById('exchange-status-badge');
  const navBadge = document.getElementById('exchange-nav-badge');
  const connectedView = document.getElementById('exchange-connected-view');
  const connectForm = document.getElementById('exchange-connect-form');

  if (badge) {
    badge.textContent = s.connected ? `● Connected — ${s.exchange_name} ${s.testnet ? '(testnet)' : ''}` : '● Not Connected';
    badge.className = 'badge ' + (s.connected ? (s.live_trading_enabled ? 'badge-live' : '') : 'badge-critical');
  }
  if (navBadge) {
    navBadge.style.display = s.live_trading_enabled ? 'inline-block' : 'none';
    navBadge.classList.toggle('live-on', !!s.live_trading_enabled);
  }
  if (connectedView && connectForm) {
    connectedView.style.display = s.connected ? 'block' : 'none';
    connectForm.style.display = s.connected ? 'none' : 'block';
  }

  const nameEl = document.getElementById('exchange-connected-name');
  const modeEl = document.getElementById('exchange-connected-mode');
  if (nameEl) nameEl.textContent = s.exchange_name ? s.exchange_name[0].toUpperCase() + s.exchange_name.slice(1) : '—';
  if (modeEl) modeEl.textContent = s.testnet ? 'Testnet / Sandbox' : 'Real Funds';

  const toggle = document.getElementById('live-trading-toggle');
  if (toggle) toggle.checked = !!s.live_trading_enabled;

  if (s.connected) loadExchangeBalance();

  const tradeBanner = document.getElementById('trade-live-banner');
  if (tradeBanner) {
    if (s.connected && s.live_trading_enabled) {
      tradeBanner.innerHTML = `🟢 <strong>Live trading is ON</strong> — orders in Live mode execute for real on your ${s.exchange_name} account${s.testnet ? ' (testnet)' : ''}.`;
      tradeBanner.style.borderColor = 'var(--positive, #00ff88)';
    } else if (s.connected) {
      tradeBanner.innerHTML = `🟡 Exchange connected but live trading is off — orders will be simulated. Tap to enable.`;
      tradeBanner.style.borderColor = 'var(--accent-orange, #f97316)';
    } else {
      tradeBanner.innerHTML = `⚪ No exchange connected — orders will be simulated. Tap to connect a real account.`;
      tradeBanner.style.borderColor = 'var(--border)';
    }
  }
}

async function connectExchange() {
  const btn = document.getElementById('connect-exchange-btn');
  const exchange_name = document.getElementById('exchange-select').value;
  const api_key = document.getElementById('exchange-api-key').value.trim();
  const api_secret = document.getElementById('exchange-api-secret').value.trim();
  const passphrase = document.getElementById('exchange-passphrase').value.trim();

  if (!api_key || !api_secret) {
    showToast('Missing Fields', 'Enter both an API key and secret.', '⚠️');
    return;
  }

  if (btn) { btn.disabled = true; btn.textContent = 'Connecting…'; }
  try {
    const status = await api.connectExchange({
      exchange_name,
      api_key,
      api_secret,
      passphrase: passphrase || undefined,
      testnet: exchangeConnectTestnet,
    });
    state.exchange = status;
    renderExchangeStatus();
    showToast('Exchange Connected', `${exchange_name} connected successfully.`, '✅');
    document.getElementById('exchange-api-key').value = '';
    document.getElementById('exchange-api-secret').value = '';
    document.getElementById('exchange-passphrase').value = '';
  } catch (err) {
    showToast('Connection Failed', err.message, '⚠️');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'Connect Exchange'; }
  }
}

async function disconnectExchange() {
  if (!confirm('Disconnect your exchange account? Live trading will be disabled.')) return;
  try {
    const status = await api.disconnectExchange();
    state.exchange = status;
    renderExchangeStatus();
    showToast('Disconnected', 'Your exchange account has been disconnected.', '🔌');
  } catch (err) {
    showToast('Error', err.message, '⚠️');
  }
}

async function toggleLiveTrading(enabled) {
  try {
    const status = await api.toggleLiveTrading(enabled);
    state.exchange = status;
    renderExchangeStatus();
    showToast(
      enabled ? 'Live Trading Enabled' : 'Live Trading Disabled',
      enabled ? 'Live-mode orders will now execute for real on your exchange.' : 'Live-mode orders will be simulated.',
      enabled ? '⚠️' : '🛑'
    );
  } catch (err) {
    showToast('Error', err.message, '⚠️');
    renderExchangeStatus(); // revert the toggle UI to actual state
  }
}

async function loadExchangeBalance() {
  const list = document.getElementById('exchange-balance-list');
  if (!list) return;
  list.textContent = 'Loading balance…';
  try {
    const { balances } = await api.exchangeBalance();
    const entries = Object.entries(balances || {});
    if (entries.length === 0) {
      list.textContent = 'No non-zero balances found on this account.';
      return;
    }
    list.innerHTML = entries
      .map(([asset, amt]) => `<div class="flex-between" style="padding:4px 0"><span>${asset}</span><span class="text-mono">${amt}</span></div>`)
      .join('');
  } catch (err) {
    list.textContent = 'Could not load balance: ' + err.message;
  }
}
