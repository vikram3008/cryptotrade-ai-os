from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel


# ---------------------------------------------------------------- Portfolio
class PortfolioResponse(BaseModel):
    live_balance: float
    paper_balance: float
    day_pnl: float
    month_pnl: float
    win_rate: float

    class Config:
        from_attributes = True


# ---------------------------------------------------------------- Positions
class PositionCreate(BaseModel):
    pair: str
    side: str  # long | short
    size: float
    entry_price: float
    liquidation_price: Optional[float] = 0
    mode: Optional[str] = "live"


class PositionResponse(BaseModel):
    id: int
    pair: str
    side: str
    size: float
    entry_price: float
    liquidation_price: float
    mode: str
    opened_at: datetime

    class Config:
        from_attributes = True


# ---------------------------------------------------------------- Strategies
class StrategyCreate(BaseModel):
    name: str
    pair: str
    color: Optional[str] = "#00d4ff"


class StrategyResponse(BaseModel):
    id: int
    name: str
    pair: str
    status: str
    pnl: float
    pnl_pct: float
    trades: int
    win_rate: float
    max_dd: float
    color: str

    class Config:
        from_attributes = True


# ---------------------------------------------------------------- Alerts
class AlertCreate(BaseModel):
    asset: str
    condition: str
    value: Optional[float] = None
    alert_type: Optional[str] = "custom"
    label: Optional[str] = "MEDIUM"


class AlertResponse(BaseModel):
    id: int
    asset: str
    condition: str
    value: Optional[float]
    alert_type: str
    label: str
    status: str
    description: str
    created_at: datetime

    class Config:
        from_attributes = True


# ---------------------------------------------------------------- Watchlist
class WatchlistCreate(BaseModel):
    symbol: str


class WatchlistResponse(BaseModel):
    id: int
    symbol: str

    class Config:
        from_attributes = True


# ---------------------------------------------------------------- Trades
class TradeCreate(BaseModel):
    pair: str
    side: str  # buy | sell
    amount: float
    order_type: Optional[str] = "Market"
    mode: Optional[str] = "live"  # live | paper
    limit_price: Optional[float] = None


class TradeResponse(BaseModel):
    id: int
    pair: str
    side: str
    amount: float
    price: float
    order_type: str
    mode: str
    pnl: float
    pnl_pct: float
    is_real: bool = False
    exchange_order_id: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


# ---------------------------------------------------------------- Ladder orders
class LadderLevelIn(BaseModel):
    amount: float
    price: float


class LadderOrderCreate(BaseModel):
    total_capital: float
    levels: List[LadderLevelIn]


class LadderLevelResponse(BaseModel):
    amount: float
    price: float

    class Config:
        from_attributes = True


class LadderOrderResponse(BaseModel):
    id: int
    total_capital: float
    created_at: datetime
    levels: List[LadderLevelResponse]

    class Config:
        from_attributes = True


# ---------------------------------------------------------------- Chat
class ChatMessageCreate(BaseModel):
    message: str


class ChatMessageResponse(BaseModel):
    role: str
    text: str
    created_at: datetime

    class Config:
        from_attributes = True


# ---------------------------------------------------------------- Market
class PriceInfo(BaseModel):
    price: float
    change: float
    vol: str
