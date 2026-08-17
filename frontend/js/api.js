// ============================================================
// API HELPER - shared between login/ and the main app
// ============================================================

// Change this if your backend runs somewhere other than localhost:8000
const API_BASE = 'http://localhost:8000';

const Auth = {
  getToken() {
    return localStorage.getItem('access_token');
  },
  getTokenType() {
    return localStorage.getItem('token_type') || 'bearer';
  },
  getFullName() {
    return localStorage.getItem('full_name') || '';
  },
  setSession({ access_token, token_type }, full_name) {
    localStorage.setItem('access_token', access_token);
    localStorage.setItem('token_type', token_type || 'bearer');
    if (full_name) localStorage.setItem('full_name', full_name);
  },
  clearSession() {
    localStorage.removeItem('access_token');
    localStorage.removeItem('token_type');
    localStorage.removeItem('full_name');
  },
  isLoggedIn() {
    return !!this.getToken();
  },
};

/**
 * Wrapper around fetch() that talks to the FastAPI backend.
 * - Prefixes API_BASE
 * - Adds JSON headers
 * - Adds the Bearer token when logged in
 * - Redirects to the login page on 401
 */
async function apiFetch(path, options = {}) {
  const headers = Object.assign(
    { 'Content-Type': 'application/json' },
    options.headers || {}
  );

  const token = Auth.getToken();
  if (token) {
    headers['Authorization'] = `${Auth.getTokenType()} ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  } catch (err) {
    throw new Error('Could not reach the backend. Is it running on ' + API_BASE + '?');
  }

  if (response.status === 401) {
    Auth.clearSession();
    const onLoginPage = window.location.pathname.includes('/login/');
    if (!onLoginPage) {
      window.location.href = './login/index.html';
    }
    throw new Error('Session expired. Please sign in again.');
  }

  if (!response.ok) {
    let detail = `Request failed (${response.status})`;
    try {
      const body = await response.json();
      if (body && body.detail) detail = body.detail;
    } catch (e) { /* ignore parse errors */ }
    throw new Error(detail);
  }

  if (response.status === 204) return null;
  return response.json();
}

const api = {
  register: (full_name, email, password) =>
    apiFetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ full_name, email, password }),
    }),

  login: (email, password) =>
    apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  me: () => apiFetch('/auth/me'),

  portfolio: () => apiFetch('/portfolio/me'),
  resetPaperBalance: () => apiFetch('/portfolio/reset-paper', { method: 'POST' }),

  positions: (mode = 'live') => apiFetch(`/positions?mode=${mode}`),
  openPosition: (data) => apiFetch('/positions', { method: 'POST', body: JSON.stringify(data) }),
  closePosition: (id) => apiFetch(`/positions/${id}`, { method: 'DELETE' }),

  strategies: () => apiFetch('/strategies'),
  createStrategy: (data) => apiFetch('/strategies', { method: 'POST', body: JSON.stringify(data) }),
  toggleStrategy: (id) => apiFetch(`/strategies/${id}/toggle`, { method: 'PATCH' }),
  deleteStrategy: (id) => apiFetch(`/strategies/${id}`, { method: 'DELETE' }),

  alerts: () => apiFetch('/alerts'),
  createAlert: (data) => apiFetch('/alerts', { method: 'POST', body: JSON.stringify(data) }),
  deleteAlert: (id) => apiFetch(`/alerts/${id}`, { method: 'DELETE' }),

  watchlist: () => apiFetch('/watchlist'),
  addWatchlist: (symbol) => apiFetch('/watchlist', { method: 'POST', body: JSON.stringify({ symbol }) }),
  removeWatchlist: (symbol) => apiFetch(`/watchlist/${symbol}`, { method: 'DELETE' }),

  trades: (mode = 'live') => apiFetch(`/trades?mode=${mode}`),
  placeTrade: (data) => apiFetch('/trades', { method: 'POST', body: JSON.stringify(data) }),
  createLadder: (data) => apiFetch('/trades/ladder', { method: 'POST', body: JSON.stringify(data) }),

  prices: () => apiFetch('/market/prices'),
  marketSource: () => apiFetch('/market/source'),

  chatHistory: () => apiFetch('/chat/history'),
  sendChat: (message) => apiFetch('/chat/message', { method: 'POST', body: JSON.stringify({ message }) }),

  // --- Exchange (real trading account connection) ---
  supportedExchanges: () => apiFetch('/exchange/supported'),
  exchangeStatus: () => apiFetch('/exchange/status'),
  connectExchange: (data) => apiFetch('/exchange/connect', { method: 'POST', body: JSON.stringify(data) }),
  disconnectExchange: () => apiFetch('/exchange/disconnect', { method: 'POST' }),
  toggleLiveTrading: (enabled) => apiFetch('/exchange/live-trading', { method: 'POST', body: JSON.stringify({ enabled }) }),
  exchangeBalance: () => apiFetch('/exchange/balance'),
};
