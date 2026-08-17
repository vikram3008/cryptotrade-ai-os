# CryptoTrade AI OS

A full-stack crypto trading dashboard: FastAPI + SQLAlchemy backend,
vanilla HTML/CSS/JS frontend, JWT authentication, real live market data,
and optional **real order execution** on a user's own exchange account via
[ccxt](https://github.com/ccxt/ccxt) (Binance, Kraken, Coinbase, Bybit,
KuCoin, OKX).

```
.
├── backend/                     FastAPI backend
│   ├── requirements.txt
│   ├── .env                     your local config (DB url, JWT secret, CORS, exchange key)
│   ├── .env.example
│   ├── README.md                backend-specific setup notes
│   └── app/
│       ├── main.py              FastAPI app + router registration
│       ├── config.py            env var loading
│       ├── database.py          SQLAlchemy engine/session
│       ├── dependencies.py      get_current_user (JWT) dependency
│       ├── models/
│       │   ├── user.py          + encrypted exchange API key fields
│       │   └── trading.py       Position, Strategy, Alert, Watchlist, Trade, Ladder, Chat
│       ├── schemas/
│       │   ├── user.py
│       │   ├── trading.py
│       │   └── exchange.py      connect/status/balance request+response shapes
│       ├── services/
│       │   ├── auth_service.py
│       │   ├── trading_service.py   demo-data seeding + AI copilot logic
│       │   ├── market_service.py    REAL live price feed (+ simulated fallback)
│       │   └── exchange_service.py  ccxt wrapper: public prices + real order placement
│       ├── routes/
│       │   ├── auth.py
│       │   ├── exchange.py      connect / disconnect / status / balance / live-trading toggle
│       │   ├── market.py
│       │   ├── portfolio.py
│       │   ├── positions.py
│       │   ├── strategies.py
│       │   ├── alerts.py
│       │   ├── watchlist.py
│       │   ├── trades.py        routes LIVE orders to the real exchange when enabled
│       │   └── chat.py
│       └── utils/
│           ├── security.py      password hashing + JWT encode/decode
│           └── crypto.py        Fernet encryption for stored exchange API keys
│
└── frontend/                    static HTML/CSS/JS (no build step needed)
    ├── index.html                main app (dashboard, markets, trade, exchange, etc.)
    ├── css/style.css
    ├── js/
    │   ├── api.js                fetch wrapper + typed API client + Auth helper
    │   └── app.js                UI logic, charts, wired up to the backend
    └── login/                    ← the login/landing page you provided, used as-is
        ├── index.html            sign in / create account / landing page
        ├── auth.js               wired to /auth/login and /auth/register
        └── *.css / *.js          styling, theme, animations, etc.
```

## Running it

**1. Install & start the backend** (see `backend/README.md` for full detail):

```bash
cd backend
python -m venv venv && source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

By default `backend/.env` points at a Postgres URL you had configured;
comment it out and uncomment the SQLite line if you don't have Postgres
running locally — no setup needed for SQLite.

**2. Serve the frontend** as static files (opening `index.html` directly via
`file://` will NOT work correctly for the login redirect logic — serve it
over HTTP):

```bash
cd frontend
python -m http.server 5500
```

**3. Open the app**

Go to `http://localhost:5500/login/index.html`, create an account, and
you'll be redirected into the full dashboard with real, per-user data
persisted in the database.

If your backend runs somewhere other than `http://localhost:8000`, update
the `API_BASE` constant in `frontend/js/api.js` and `API_BASE_URL` in
`frontend/login/auth.js` (keep them in sync).

## Real exchange trading — how it works

1. **Market data is real by default.** `market_service.py` pulls live public
   ticker prices from Binance (configurable via `MARKET_DATA_EXCHANGE` in
   `.env`) — no API key needed for this part. If the exchange API can't be
   reached (offline dev, restricted network), it automatically falls back
   to a local simulated feed so the app still works.
2. **Connect your exchange account** from the new **Exchange** tab in the
   sidebar. Enter an API key/secret generated on your exchange (trading
   permission only — never enable withdrawals). Credentials are validated
   live against the exchange, then stored **encrypted** (Fernet, via
   `EXCHANGE_ENCRYPTION_KEY` in `.env`) — never in plaintext.
3. **Enable Live Trading** — a separate, explicit toggle on the Exchange
   page. Connecting alone does not let the app place real orders.
4. **Trade.** On the Trade page: orders placed in **Paper** mode are always
   simulated locally, regardless of exchange connection. Orders placed in
   **Live** mode place a REAL order via ccxt on your connected exchange
   once live trading is enabled; otherwise they safely fall back to a local
   simulation so the UI is always usable without real funds at risk.
5. Every trade response includes `is_real: true/false` and, for real fills,
   the `exchange_order_id` returned by the exchange.

Supported exchanges: Binance, Kraken, Coinbase, Bybit, KuCoin, OKX (anything
[ccxt](https://github.com/ccxt/ccxt) supports can be added by extending
`SUPPORTED_EXCHANGES` in `backend/app/config.py`).

**Safety defaults:** new connections default to `testnet: true` (sandbox),
live trading starts OFF on every new connection, and API keys are only ever
decrypted in-memory for the duration of a single request.

## What's wired up vs. simulated

- **Real & persisted (backend/DB):** registration/login (JWT + bcrypt),
  portfolio balances, positions (open/close), strategies (create/pause/
  delete), alerts (create/delete), watchlist, trades, ladder (multi-level
  buy) orders, AI copilot chat history, and exchange connection state.
- **Real (live, no key required):** market prices, pulled from a real
  exchange's public ticker API.
- **Real (opt-in, requires your own API key):** live-mode order execution
  on your connected exchange account.
- **Cosmetic / demo only (not backed by the DB):** the market scanner,
  backtesting results, blockchain/DAO governance panel, and admin panel —
  these were mocked in the original frontend design and are left as
  client-side demos. They're straightforward to wire up the same way as
  the sections above if you want them persisted too.
