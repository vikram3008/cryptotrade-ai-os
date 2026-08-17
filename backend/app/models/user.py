from sqlalchemy import Column, Integer, String, Boolean
from app.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)

    full_name = Column(String, nullable=False)

    email = Column(String, unique=True, nullable=False, index=True)

    hashed_password = Column(String, nullable=False)

    is_verified = Column(Boolean, default=False)

    # ---------------------------------------------------------------
    # Live exchange connection (for real order execution via ccxt).
    # api_key / api_secret / passphrase are stored ENCRYPTED at rest
    # (see app/utils/crypto.py) - never stored or returned in plaintext.
    # ---------------------------------------------------------------
    exchange_name = Column(String, nullable=True)          # e.g. "binance", "kraken", "coinbase", "bybit"
    exchange_api_key_enc = Column(String, nullable=True)
    exchange_api_secret_enc = Column(String, nullable=True)
    exchange_passphrase_enc = Column(String, nullable=True)  # some exchanges (coinbase/okx) need this
    exchange_testnet = Column(Boolean, default=True)         # defaults to testnet/sandbox for safety
    exchange_connected = Column(Boolean, default=False)
    live_trading_enabled = Column(Boolean, default=False)    # explicit opt-in required to place REAL orders
