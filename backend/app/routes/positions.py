from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.models.trading import Position, PortfolioAccount, Trade
from app.schemas.trading import PositionCreate, PositionResponse
from app.services.market_service import get_prices
from app.services.trading_service import compute_unrealized_pnl

router = APIRouter(
    prefix="/positions",
    tags=["Positions"]
)


@router.get("", response_model=List[PositionResponse])
def list_positions(
    mode: Optional[str] = "live",
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return (
        db.query(Position)
        .filter(Position.user_id == current_user.id, Position.mode == mode)
        .all()
    )


@router.post("", response_model=PositionResponse)
def open_position(
    payload: PositionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    position = Position(user_id=current_user.id, **payload.dict())
    db.add(position)
    db.commit()
    db.refresh(position)
    return position


@router.delete("/{position_id}")
def close_position(
    position_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    position = (
        db.query(Position)
        .filter(Position.id == position_id, Position.user_id == current_user.id)
        .first()
    )
    if not position:
        raise HTTPException(status_code=404, detail="Position not found")

    prices = get_prices()
    symbol = position.pair.split("/")[0]
    current_price = prices.get(symbol, {}).get("price", position.entry_price)

    pnl, pnl_pct = compute_unrealized_pnl(position, current_price)

    trade = Trade(
        user_id=current_user.id,
        pair=position.pair,
        side="sell" if position.side == "long" else "buy",
        amount=position.size,
        price=current_price,
        order_type="Market",
        mode=position.mode,
        pnl=pnl,
        pnl_pct=pnl_pct,
    )
    db.add(trade)

    account = db.query(PortfolioAccount).filter(PortfolioAccount.user_id == current_user.id).first()
    if account:
        if position.mode == "paper":
            account.paper_balance += pnl
        else:
            account.live_balance += pnl
            account.day_pnl += pnl

    db.delete(position)
    db.commit()

    return {"closed": True, "pnl": pnl, "pnl_pct": pnl_pct}
