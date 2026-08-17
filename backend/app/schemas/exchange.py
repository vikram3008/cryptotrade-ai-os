from typing import Optional, Dict
from pydantic import BaseModel


class ExchangeConnectRequest(BaseModel):
    exchange_name: str          # "binance" | "kraken" | "coinbase" | "bybit" | "kucoin" | "okx"
    api_key: str
    api_secret: str
    passphrase: Optional[str] = None
    testnet: Optional[bool] = True


class ExchangeStatusResponse(BaseModel):
    connected: bool
    exchange_name: Optional[str] = None
    testnet: Optional[bool] = None
    live_trading_enabled: bool = False


class ExchangeBalanceResponse(BaseModel):
    balances: Dict[str, float]


class LiveTradingToggleRequest(BaseModel):
    enabled: bool
