"""
Live market data.

Primary source: real public ticker data from an exchange (Binance by
default) via ccxt - no API key required, this is public market data.

Fallback: a lightweight in-memory simulator, used only if the exchange
API can't be reached (offline dev environment, network restrictions,
rate limiting, etc.) and MARKET_DATA_FALLBACK_TO_SIMULATION is enabled.
Every route in app/routes/market.py, trades.py etc. only depends on this
module's return shape: { "BTC": {"price": ..., "change": ..., "vol": "..."}, ... }
"""
import random
import time
import threading

from app.config import MARKET_DATA_EXCHANGE, MARKET_DATA_FALLBACK_TO_SIMULATION
from app.services import exchange_service

_LOCK = threading.Lock()

_SYMBOLS = ["BTC/USDT", "ETH/USDT", "SOL/USDT", "BNB/USDT", "XRP/USDT",
            "ADA/USDT", "AVAX/USDT", "DOT/USDT", "DOGE/USDT", "MATIC/USDT", "LINK/USDT"]

# Simulated fallback seed values (only used if the live exchange API is unreachable).
_SIM_PRICES = {
    "BTC":  {"price": 67842.50, "change": -0.15, "vol": "38.2B"},
    "ETH":  {"price": 3521.88,  "change": 0.33,  "vol": "14.1B"},
    "SOL":  {"price": 182.40,   "change": -0.67, "vol": "5.2B"},
    "BNB":  {"price": 412.68,   "change": 0.55,  "vol": "3.8B"},
    "XRP":  {"price": 0.6042,   "change": -1.40, "vol": "6.1B"},
    "ADA":  {"price": 0.4021,   "change": 1.45,  "vol": "2.9B"},
    "AVAX": {"price": 38.72,    "change": -0.50, "vol": "1.8B"},
    "DOT":  {"price": 7.34,     "change": -0.22, "vol": "1.1B"},
    "DOGE": {"price": 0.1124,   "change": 2.11,  "vol": "4.3B"},
    "MATIC":{"price": 0.6421,   "change": -1.04, "vol": "2.1B"},
    "LINK": {"price": 14.82,    "change": -2.45, "vol": "1.7B"},
}

_cache = {"prices": dict(_SIM_PRICES), "source": "simulated", "last_fetch": 0}
_MIN_REFRESH_SECONDS = 3.0
_last_sim_tick = time.time()


def _tick_simulation():
    global _last_sim_tick
    now = time.time()
    if now - _last_sim_tick < _MIN_REFRESH_SECONDS:
        return
    _last_sim_tick = now
    for sym, info in _SIM_PRICES.items():
        delta = (random.random() - 0.5) * 0.006
        info["price"] = round(info["price"] * (1 + delta), 8)
        info["change"] = round(info["change"] + (random.random() - 0.5) * 0.15, 2)


def _refresh_live():
    """Try to pull real prices from the exchange. Cheap no-op if too recent."""
    now = time.time()
    if now - _cache["last_fetch"] < _MIN_REFRESH_SECONDS:
        return

    try:
        live = exchange_service.fetch_public_tickers(_SYMBOLS, MARKET_DATA_EXCHANGE)
        if live:
            _cache["prices"] = live
            _cache["source"] = MARKET_DATA_EXCHANGE
            _cache["last_fetch"] = now
            return
    except exchange_service.ExchangeError:
        pass
    except Exception:
        pass

    # Live fetch failed - fall back to simulation if allowed.
    if MARKET_DATA_FALLBACK_TO_SIMULATION:
        _tick_simulation()
        _cache["prices"] = dict(_SIM_PRICES)
        _cache["source"] = "simulated"
        _cache["last_fetch"] = now


def get_prices():
    with _LOCK:
        _refresh_live()
        return {k: dict(v) for k, v in _cache["prices"].items()}


def get_price(symbol: str):
    with _LOCK:
        _refresh_live()
        info = _cache["prices"].get(symbol.upper())
        return dict(info) if info else None


def get_data_source():
    """Lets the frontend show whether prices are 'live' or 'simulated'."""
    with _LOCK:
        _refresh_live()
        return _cache["source"]
