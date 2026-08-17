from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text, Boolean
from sqlalchemy.orm import relationship

from app.database import Base


class PortfolioAccount(Base):
    """One row per user - tracks live & paper trading balances/summary stats."""
    __tablename__ = "portfolio_accounts"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)

    live_balance = Column(Float, default=42648.00)
    paper_balance = Column(Float, default=100000.00)

    day_pnl = Column(Float, default=2847.0)
    month_pnl = Column(Float, default=18240.0)
    win_rate = Column(Float, default=73.4)


class Position(Base):
    __tablename__ = "positions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)

    pair = Column(String, nullable=False)
    side = Column(String, nullable=False)          # long | short
    size = Column(Float, nullable=False)
    entry_price = Column(Float, nullable=False)
    liquidation_price = Column(Float, default=0)
    mode = Column(String, default="live")          # live | paper
    opened_at = Column(DateTime, default=datetime.utcnow)


class Strategy(Base):
    __tablename__ = "strategies"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)

    name = Column(String, nullable=False)
    pair = Column(String, nullable=False)
    status = Column(String, default="active")     # active | paused
    pnl = Column(Float, default=0)
    pnl_pct = Column(Float, default=0)
    trades = Column(Integer, default=0)
    win_rate = Column(Float, default=0)
    max_dd = Column(Float, default=0)
    color = Column(String, default="#00d4ff")


class Alert(Base):
    __tablename__ = "alerts"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)

    asset = Column(String, nullable=False)
    condition = Column(String, nullable=False)
    value = Column(Float, nullable=True)
    alert_type = Column(String, default="custom")
    label = Column(String, default="MEDIUM")
    status = Column(String, default="watching")
    description = Column(String, default="")
    created_at = Column(DateTime, default=datetime.utcnow)


class WatchlistItem(Base):
    __tablename__ = "watchlist_items"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    symbol = Column(String, nullable=False)


class Trade(Base):
    __tablename__ = "trades"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)

    pair = Column(String, nullable=False)
    side = Column(String, nullable=False)          # buy | sell
    amount = Column(Float, nullable=False)
    price = Column(Float, nullable=False)
    order_type = Column(String, default="Market")
    mode = Column(String, default="live")          # live | paper
    pnl = Column(Float, default=0)
    pnl_pct = Column(Float, default=0)
    is_real = Column(Boolean, default=False)        # True if actually executed on a connected exchange via ccxt
    exchange_order_id = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class LadderOrder(Base):
    __tablename__ = "ladder_orders"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    total_capital = Column(Float, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    levels = relationship(
        "LadderLevel",
        backref="ladder",
        cascade="all, delete-orphan"
    )


class LadderLevel(Base):
    __tablename__ = "ladder_levels"

    id = Column(Integer, primary_key=True, index=True)
    ladder_id = Column(Integer, ForeignKey("ladder_orders.id"), nullable=False)
    amount = Column(Float, nullable=False)
    price = Column(Float, nullable=False)


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    role = Column(String, nullable=False)          # user | ai
    text = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
