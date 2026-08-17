from dotenv import load_dotenv
import os

load_dotenv()

APP_NAME = os.getenv("APP_NAME", "CryptoTrade AI OS")

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./cryptotrade.db")

SECRET_KEY = os.getenv("SECRET_KEY", "insecure_dev_secret_change_me")
ALGORITHM = os.getenv("ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "1440"))

# "*" (default) allows any origin - fine for local dev since we use Bearer tokens
# (not cookies), so credentials are not required for CORS.
_cors_env = os.getenv("CORS_ORIGINS", "*")
if _cors_env.strip() == "*":
    CORS_ORIGINS = ["*"]
else:
    CORS_ORIGINS = [o.strip() for o in _cors_env.split(",") if o.strip()]

# ---------------------------------------------------------------------------
# Exchange / live trading configuration
# ---------------------------------------------------------------------------
# Fernet key used to encrypt user exchange API keys/secrets at rest.
# Generate with: python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
EXCHANGE_ENCRYPTION_KEY = os.getenv("EXCHANGE_ENCRYPTION_KEY", "")

# Exchanges supported for real order execution via ccxt.
SUPPORTED_EXCHANGES = ["binance", "kraken", "coinbase", "bybit", "kucoin", "okx"]

# Which exchange's public ticker feed to use for live market data shown in
# the app (no API key required for public market data).
MARKET_DATA_EXCHANGE = os.getenv("MARKET_DATA_EXCHANGE", "binance")

# If true, market_service falls back to a simulated price feed when the
# public exchange API can't be reached (offline dev, firewalled network, etc).
MARKET_DATA_FALLBACK_TO_SIMULATION = os.getenv("MARKET_DATA_FALLBACK_TO_SIMULATION", "true").lower() == "true"
