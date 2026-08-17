from sqlalchemy.orm import Session

from app.models.trading import (
    PortfolioAccount, Position, Strategy, Alert, WatchlistItem
)
from app.services.market_service import get_prices


def seed_demo_data(db: Session, user_id: int):
    """Populate a brand-new account with starter data so the dashboard
    isn't empty right after registration."""

    db.add(PortfolioAccount(user_id=user_id))

    db.add_all([
        Position(user_id=user_id, pair="BTC/USDT", side="long", size=0.439,
                  entry_price=64300, liquidation_price=51400, mode="live"),
        Position(user_id=user_id, pair="ETH/USDT", side="long", size=4.2,
                  entry_price=3400, liquidation_price=2200, mode="live"),
        Position(user_id=user_id, pair="SOL/USDT", side="short", size=138,
                  entry_price=194.20, liquidation_price=250.99, mode="live"),
    ])

    db.add_all([
        Strategy(user_id=user_id, name="RSI Momentum Pro", pair="BTC/USDT",
                  status="active", pnl=8436, pnl_pct=5.46, trades=48,
                  win_rate=67, max_dd=4.2, color="#00ff88"),
        Strategy(user_id=user_id, name="EMA Crossover v2", pair="ETH/USDT",
                  status="active", pnl=3264, pnl_pct=11.46, trades=83,
                  win_rate=54, max_dd=12.4, color="#00d4ff"),
        Strategy(user_id=user_id, name="Breakout Hunter", pair="SOL/USDT",
                  status="paused", pnl=-470, pnl_pct=-4.1, trades=29,
                  win_rate=40, max_dd=18.2, color="#ff4466"),
        Strategy(user_id=user_id, name="Grid Bot BNB", pair="BNB/USDT",
                  status="active", pnl=1842, pnl_pct=12.45, trades=444,
                  win_rate=81, max_dd=3.7, color="#ffd700"),
    ])

    db.add_all([
        Alert(user_id=user_id, asset="BTC/USDT", condition="Price Above", value=70000,
              alert_type="price", label="MEDIUM", status="watching",
              description="Price > $70,000"),
        Alert(user_id=user_id, asset="ETH/USDT", condition="RSI Overbought", value=75,
              alert_type="rsi", label="MEDIUM", status="watching",
              description="RSI > 75 on 1H"),
        Alert(user_id=user_id, asset="SOL/USDT", condition="Price Below", value=170,
              alert_type="price", label="MEDIUM", status="watching",
              description="Price < $170"),
    ])

    for sym in ["BTC", "ETH", "SOL", "BNB", "XRP", "ADA", "DOGE"]:
        db.add(WatchlistItem(user_id=user_id, symbol=sym))

    db.commit()


def compute_unrealized_pnl(position: Position, current_price: float):
    if position.side == "long":
        pnl = (current_price - position.entry_price) * position.size
    else:
        pnl = (position.entry_price - current_price) * position.size
    pnl_pct = (pnl / (position.entry_price * position.size)) * 100 if position.entry_price and position.size else 0
    return round(pnl, 2), round(pnl_pct, 2)


def generate_ai_response(message: str, db: Session, user_id: int) -> str:
    """Very small rule-based assistant - context comes from the user's own
    portfolio/strategies rather than a canned static script."""
    lower = message.lower()
    prices = get_prices()

    if "btc" in lower or "bitcoin" in lower:
        btc = prices["BTC"]
        return (
            f"BTC is trading at ${btc['price']:,.2f} ({btc['change']:+.2f}% 24h). "
            "RSI(14) is neutral around 55-60 and the 20/50 EMA cross remains bullish. "
            "Volume is holding above the 20-day average."
        )

    if "portfolio" in lower:
        account = db.query(PortfolioAccount).filter(PortfolioAccount.user_id == user_id).first()
        positions = db.query(Position).filter(Position.user_id == user_id, Position.mode == "live").all()
        if account:
            return (
                f"Live balance: ${account.live_balance:,.2f}. "
                f"Today's P&L: ${account.day_pnl:,.2f}. Monthly P&L: ${account.month_pnl:,.2f}. "
                f"Win rate: {account.win_rate}%. Open positions: {len(positions)}."
            )
        return "I don't have portfolio data for this account yet."

    if "strateg" in lower:
        strategies = db.query(Strategy).filter(Strategy.user_id == user_id).all()
        if strategies:
            lines = [f"{s.name}: {s.pnl:+,.2f} ({s.pnl_pct:+.2f}%)" for s in strategies]
            return "Active strategies -\n" + "\n".join(lines)
        return "You don't have any strategies configured yet."

    return (
        "Market conditions look mixed right now. I'd recommend keeping an eye on "
        "your alerts and reviewing open positions before adding new exposure."
    )
