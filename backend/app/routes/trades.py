from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.models.trading import Trade, Position, PortfolioAccount, LadderOrder, LadderLevel
from app.schemas.trading import (
    TradeCreate, TradeResponse,
    LadderOrderCreate, LadderOrderResponse,
)
from app.services.market_service import get_prices
from app.services import exchange_service

router = APIRouter(
    prefix="/trades",
    tags=["Trades"]
)


@router.get("", response_model=List[TradeResponse])
def list_trades(
    mode: Optional[str] = "live",
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return (
        db.query(Trade)
        .filter(Trade.user_id == current_user.id, Trade.mode == mode)
        .order_by(Trade.created_at.desc())
        .all()
    )


@router.post("", response_model=TradeResponse)
def place_trade(
    payload: TradeCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    symbol = payload.pair.split("/")[0]
    prices = get_prices()
    market_price = prices.get(symbol, {}).get("price")
    if market_price is None:
        raise HTTPException(status_code=400, detail=f"Unknown market symbol: {symbol}")

    execution_price = payload.limit_price if (payload.order_type == "Limit" and payload.limit_price) else market_price
    is_real = False
    exchange_order_id = None

    # ------------------------------------------------------------------
    # LIVE mode + a connected exchange with live trading enabled -> place
    # a REAL order via ccxt on the user's own exchange account. Otherwise
    # (paper mode, or live mode without a connected/enabled exchange) the
    # order is simulated locally so the app is fully usable without keys.
    # ------------------------------------------------------------------
    if payload.mode == "live" and current_user.exchange_connected and current_user.live_trading_enabled:
        try:
            order_type = "limit" if (payload.order_type == "Limit" and payload.limit_price) else "market"
            result = exchange_service.place_real_order(
                current_user,
                symbol=payload.pair,
                side=payload.side,
                amount=payload.amount,
                order_type=order_type,
                price=payload.limit_price,
            )
        except exchange_service.ExchangeError as e:
            raise HTTPException(status_code=400, detail=str(e))

        is_real = True
        exchange_order_id = str(result.get("id")) if result.get("id") is not None else None
        filled_price = result.get("average") or result.get("price")
        if filled_price:
            execution_price = float(filled_price)
        filled_amount = result.get("filled") or result.get("amount")
        if filled_amount:
            payload.amount = float(filled_amount)

    trade = Trade(
        user_id=current_user.id,
        pair=payload.pair,
        side=payload.side,
        amount=payload.amount,
        price=execution_price,
        order_type=payload.order_type,
        mode=payload.mode,
        pnl=0,
        pnl_pct=0,
        is_real=is_real,
        exchange_order_id=exchange_order_id,
    )
    db.add(trade)

    # A BUY opens/increases a long position; a SELL opens/increases a short.
    position = Position(
        user_id=current_user.id,
        pair=payload.pair,
        side="long" if payload.side == "buy" else "short",
        size=payload.amount,
        entry_price=execution_price,
        liquidation_price=execution_price * (0.76 if payload.side == "buy" else 1.24),
        mode=payload.mode,
    )
    db.add(position)

    account = db.query(PortfolioAccount).filter(PortfolioAccount.user_id == current_user.id).first()
    if account:
        cost = execution_price * payload.amount
        if payload.mode == "paper":
            account.paper_balance -= cost if payload.side == "buy" else -cost
        else:
            account.live_balance -= cost if payload.side == "buy" else -cost

    db.commit()
    db.refresh(trade)
    return trade


@router.post("/ladder", response_model=LadderOrderResponse)
def create_ladder_order(
    payload: LadderOrderCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ladder = LadderOrder(user_id=current_user.id, total_capital=payload.total_capital)
    db.add(ladder)
    db.flush()  # get ladder.id before adding levels

    for level in payload.levels:
        db.add(LadderLevel(ladder_id=ladder.id, amount=level.amount, price=level.price))

    db.commit()
    db.refresh(ladder)
    return ladder


@router.get("/ladder", response_model=List[LadderOrderResponse])
def list_ladder_orders(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return db.query(LadderOrder).filter(LadderOrder.user_id == current_user.id).all()
