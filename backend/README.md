# CryptoTrade AI OS — Backend

FastAPI + SQLAlchemy backend providing authentication (JWT) and per-user
trading data (portfolio, positions, strategies, alerts, watchlist, trades,
ladder orders, and a simple rule-based AI copilot).

## 1. Install dependencies

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate
# macOS/Linux
source venv/bin/activate

pip install -r requirements.txt
```

## 2. Configure the database

Open `.env` and choose ONE of the two `DATABASE_URL` options:

- **SQLite (recommended for local dev/testing)** — zero setup, just uncomment
  the SQLite line and comment out the Postgres line:
  ```
  DATABASE_URL=sqlite:///./cryptotrade.db
  ```
- **Postgres** — keep the existing line, but make sure Postgres is running
  locally and the `cryptotrade` database already exists:
  ```sql
  CREATE DATABASE cryptotrade;
  ```

Tables are created automatically on first run (`Base.metadata.create_all`),
no migration step needed.

## 3. Run the server

```bash
uvicorn app.main:app --reload --port 8000
```

The API is now live at `http://localhost:8000`.
Interactive docs: `http://localhost:8000/docs`.

## 4. Endpoints overview

| Area        | Endpoint                              | Notes                              |
|-------------|----------------------------------------|-------------------------------------|
| Auth        | `POST /auth/register`                  | Seeds demo positions/strategies/alerts/watchlist for the new user |
| Auth        | `POST /auth/login`                     | Returns `access_token` (JWT) |
| Auth        | `GET /auth/me`                         | Current user profile |
| Market      | `GET /market/prices`                   | Real live prices from a public exchange API (falls back to simulated if unreachable) |
| Market      | `GET /market/source`                   | Tells you whether prices are currently "live" (exchange name) or "simulated" |
| Exchange    | `GET /exchange/supported`              | List of exchanges ccxt can connect to |
| Exchange    | `GET /exchange/status`                 | Current user's connection state |
| Exchange    | `POST /exchange/connect`               | Validates + stores (encrypted) a user's exchange API key/secret |
| Exchange    | `POST /exchange/disconnect`            | Removes stored credentials |
| Exchange    | `POST /exchange/live-trading`          | Explicit opt-in/out toggle for real order execution |
| Exchange    | `GET /exchange/balance`                | Live balance pulled from the connected exchange |
| Portfolio   | `GET /portfolio/me`                    | Balances & PnL summary |
| Portfolio   | `POST /portfolio/reset-paper`          | Resets paper balance to $100,000 |
| Positions   | `GET/POST /positions`, `DELETE /positions/{id}` | Open/close positions (live or paper) |
| Strategies  | `GET/POST /strategies`, `PATCH .../toggle`, `DELETE ...` | |
| Alerts      | `GET/POST /alerts`, `DELETE /alerts/{id}` | |
| Watchlist   | `GET/POST /watchlist`, `DELETE /watchlist/{symbol}` | |
| Trades      | `GET/POST /trades`, `POST /trades/ladder` | In `live` mode with live trading enabled, places a REAL order via ccxt; otherwise simulated. Placing a trade also opens a position. |
| AI Copilot  | `GET /chat/history`, `POST /chat/message` | |

All endpoints except `/auth/register`, `/auth/login`, `/`, and `/health`
require an `Authorization: Bearer <token>` header.

## Notes / things you may want to swap out later

- **Market data is real by default** (see `app/services/market_service.py`),
  pulled from a public exchange ticker API (no key required) with an
  automatic simulated fallback if that API is unreachable.
- **Real order execution** (`app/services/exchange_service.py`) uses
  [ccxt](https://github.com/ccxt/ccxt) to place real orders on a user's own
  connected exchange account. This only happens for `mode: "live"` trades
  when the user has connected an exchange AND explicitly enabled live
  trading (`POST /exchange/live-trading`); otherwise trades are simulated
  locally so the app is always safe to explore.
- **Exchange API keys are encrypted at rest** using Fernet
  (`app/utils/crypto.py`), keyed by `EXCHANGE_ENCRYPTION_KEY` in `.env`.
  Generate one with:
  ```bash
  python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
  ```
- **The AI copilot** (`app/services/trading_service.py:generate_ai_response`)
  is simple rule-based text generation using the user's own DB data. Swap it
  for a real LLM call (e.g. the Anthropic API) by replacing that one function.
- Passwords are hashed with bcrypt via passlib; JWTs are signed with the
  `SECRET_KEY` in `.env` — change it to a long random string before any real
  deployment.
