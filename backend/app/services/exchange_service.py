"""
Real exchange connectivity via ccxt (https://github.com/ccxt/ccxt).

Two concerns live here:

1. PUBLIC market data - no API key needed. Used by market_service.py to
   show real live prices in the app.
2. PRIVATE account access - requires a user's own API key/secret. Used to
   check balances and place REAL orders when a user explicitly connects
   an exchange account and enables live trading.

Safety notes:
- API keys/secrets are only ever decrypted in-memory for the duration of a
  single request and are never logged or returned to the client.
- New connections default to `testnet=True` (sandbox mode) so a user has to
  make a conscious choice before any real funds are at risk.
- Every private call is wrapped so ccxt/network errors turn into clear
  HTTPException-friendly messages instead of leaking stack traces.
"""
import ccxt

from app.config import SUPPORTED_EXCHANGES, MARKET_DATA_EXCHANGE
from app.utils.crypto import decrypt_str


class ExchangeError(Exception):
    pass


# ---------------------------------------------------------------- Public data

_public_client_cache = {}


def _get_public_client(exchange_name: str = None):
    name = (exchange_name or MARKET_DATA_EXCHANGE).lower()
    if name not in _public_client_cache:
        if not hasattr(ccxt, name):
            raise ExchangeError(f"Unsupported exchange: {name}")
        klass = getattr(ccxt, name)
        _public_client_cache[name] = klass({"enableRateLimit": True})
    return _public_client_cache[name]


def fetch_public_tickers(symbols: list, exchange_name: str = None) -> dict:
    """
    Fetch real live tickers for a list of symbols like ['BTC/USDT', 'ETH/USDT'].
    Returns { 'BTC': {'price': ..., 'change': ..., 'vol': ...}, ... }
    Raises ExchangeError on failure so the caller can decide whether to
    fall back to simulated data.
    """
    client = _get_public_client(exchange_name)
    try:
        tickers = client.fetch_tickers(symbols)
    except Exception as e:
        raise ExchangeError(str(e))

    out = {}
    for symbol, t in tickers.items():
        base = symbol.split("/")[0]
        price = t.get("last") or t.get("close")
        change = t.get("percentage")
        quote_vol = t.get("quoteVolume")
        if price is None:
            continue
        out[base] = {
            "price": round(float(price), 8),
            "change": round(float(change), 2) if change is not None else 0.0,
            "vol": _format_volume(quote_vol),
        }
    return out


def _format_volume(v):
    if not v:
        return "0"
    v = float(v)
    if v >= 1_000_000_000:
        return f"{v / 1_000_000_000:.1f}B"
    if v >= 1_000_000:
        return f"{v / 1_000_000:.1f}M"
    if v >= 1_000:
        return f"{v / 1_000:.1f}K"
    return f"{v:.0f}"


# ---------------------------------------------------------------- Private account access

def _build_private_client(user) -> "ccxt.Exchange":
    if not user.exchange_name:
        raise ExchangeError("No exchange connected for this account.")

    name = user.exchange_name.lower()
    if name not in SUPPORTED_EXCHANGES:
        raise ExchangeError(f"Unsupported exchange: {name}")
    if not hasattr(ccxt, name):
        raise ExchangeError(f"ccxt does not support exchange: {name}")

    api_key = decrypt_str(user.exchange_api_key_enc)
    api_secret = decrypt_str(user.exchange_api_secret_enc)
    passphrase = decrypt_str(user.exchange_passphrase_enc) if user.exchange_passphrase_enc else None

    if not api_key or not api_secret:
        raise ExchangeError("Stored exchange credentials could not be decrypted. Please reconnect.")

    klass = getattr(ccxt, name)
    config = {
        "apiKey": api_key,
        "secret": api_secret,
        "enableRateLimit": True,
    }
    if passphrase:
        config["password"] = passphrase

    client = klass(config)

    if user.exchange_testnet:
        try:
            client.set_sandbox_mode(True)
        except Exception:
            # Not every exchange/ccxt build supports sandbox mode toggling;
            # connection will simply fail below if that's the case.
            pass

    return client


def test_connection(exchange_name: str, api_key: str, api_secret: str, testnet: bool, passphrase: str = None):
    """Used at connect-time, before we persist anything, to validate credentials."""
    name = exchange_name.lower()
    if name not in SUPPORTED_EXCHANGES:
        raise ExchangeError(f"Unsupported exchange '{exchange_name}'. Supported: {', '.join(SUPPORTED_EXCHANGES)}")
    if not hasattr(ccxt, name):
        raise ExchangeError(f"ccxt does not support exchange: {name}")

    klass = getattr(ccxt, name)
    config = {"apiKey": api_key, "secret": api_secret, "enableRateLimit": True}
    if passphrase:
        config["password"] = passphrase

    client = klass(config)
    if testnet:
        try:
            client.set_sandbox_mode(True)
        except Exception:
            pass

    try:
        balance = client.fetch_balance()
    except ccxt.AuthenticationError as e:
        raise ExchangeError(f"Authentication failed: {e}")
    except Exception as e:
        raise ExchangeError(f"Could not connect to {exchange_name}: {e}")

    return balance


def get_balance(user):
    client = _build_private_client(user)
    try:
        balance = client.fetch_balance()
    except ccxt.AuthenticationError as e:
        raise ExchangeError(f"Authentication failed: {e}")
    except Exception as e:
        raise ExchangeError(f"Could not fetch balance: {e}")

    totals = balance.get("total", {})
    # Only return non-zero balances, sorted by asset name.
    return {k: v for k, v in sorted(totals.items()) if v and v > 0}


def place_real_order(user, symbol: str, side: str, amount: float, order_type: str = "market", price: float = None):
    """
    Places a REAL order on the user's connected exchange account via ccxt.
    `symbol` must be in ccxt's unified format, e.g. 'BTC/USDT'.
    `side` is 'buy' or 'sell'. `order_type` is 'market' or 'limit'.
    Returns the raw ccxt order dict.
    """
    client = _build_private_client(user)

    if not user.live_trading_enabled:
        raise ExchangeError("Live trading is not enabled for this account. Enable it on the Exchange page first.")

    try:
        if order_type.lower() == "limit":
            if price is None:
                raise ExchangeError("Limit orders require a price.")
            order = client.create_order(symbol, "limit", side, amount, price)
        else:
            order = client.create_order(symbol, "market", side, amount)
    except ccxt.InsufficientFunds as e:
        raise ExchangeError(f"Insufficient funds on exchange: {e}")
    except ccxt.InvalidOrder as e:
        raise ExchangeError(f"Invalid order: {e}")
    except ccxt.AuthenticationError as e:
        raise ExchangeError(f"Authentication failed: {e}")
    except Exception as e:
        raise ExchangeError(f"Order failed: {e}")

    return order
