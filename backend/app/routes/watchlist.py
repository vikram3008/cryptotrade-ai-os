from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.models.trading import WatchlistItem
from app.schemas.trading import WatchlistCreate, WatchlistResponse

router = APIRouter(
    prefix="/watchlist",
    tags=["Watchlist"]
)


@router.get("", response_model=List[WatchlistResponse])
def list_watchlist(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return db.query(WatchlistItem).filter(WatchlistItem.user_id == current_user.id).all()


@router.post("", response_model=WatchlistResponse)
def add_watchlist_item(
    payload: WatchlistCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    existing = (
        db.query(WatchlistItem)
        .filter(WatchlistItem.user_id == current_user.id, WatchlistItem.symbol == payload.symbol.upper())
        .first()
    )
    if existing:
        return existing

    item = WatchlistItem(user_id=current_user.id, symbol=payload.symbol.upper())
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.delete("/{symbol}")
def remove_watchlist_item(
    symbol: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    item = (
        db.query(WatchlistItem)
        .filter(WatchlistItem.user_id == current_user.id, WatchlistItem.symbol == symbol.upper())
        .first()
    )
    if not item:
        raise HTTPException(status_code=404, detail="Symbol not in watchlist")

    db.delete(item)
    db.commit()
    return {"deleted": True}
