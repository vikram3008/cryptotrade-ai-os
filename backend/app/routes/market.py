from fastapi import APIRouter, Depends, HTTPException

from app.dependencies import get_current_user
from app.services.market_service import get_prices, get_price, get_data_source

router = APIRouter(
    prefix="/market",
    tags=["Market Data"]
)


@router.get("/prices")
def read_prices(current_user=Depends(get_current_user)):
    """All symbol prices - real live data from the exchange when reachable,
    falling back to a local simulator otherwise. Refreshed every ~3s server-side."""
    return get_prices()


@router.get("/source")
def read_source(current_user=Depends(get_current_user)):
    """Tells the frontend whether prices currently come from a real exchange
    or the local simulator (e.g. if the exchange API is unreachable)."""
    return {"source": get_data_source()}


@router.get("/prices/{symbol}")
def read_price(symbol: str, current_user=Depends(get_current_user)):
    info = get_price(symbol)
    if not info:
        raise HTTPException(status_code=404, detail="Unknown symbol")
    return info
