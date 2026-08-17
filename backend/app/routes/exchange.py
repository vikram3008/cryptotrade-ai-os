from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.schemas.exchange import (
    ExchangeConnectRequest,
    ExchangeStatusResponse,
    ExchangeBalanceResponse,
    LiveTradingToggleRequest,
)
from app.services import exchange_service
from app.utils.crypto import encrypt_str

router = APIRouter(
    prefix="/exchange",
    tags=["Exchange"]
)


@router.get("/supported")
def list_supported_exchanges():
    from app.config import SUPPORTED_EXCHANGES
    return {"exchanges": SUPPORTED_EXCHANGES}


@router.get("/status", response_model=ExchangeStatusResponse)
def get_status(current_user: User = Depends(get_current_user)):
    return ExchangeStatusResponse(
        connected=current_user.exchange_connected,
        exchange_name=current_user.exchange_name,
        testnet=current_user.exchange_testnet,
        live_trading_enabled=current_user.live_trading_enabled,
    )


@router.post("/connect", response_model=ExchangeStatusResponse)
def connect_exchange(
    payload: ExchangeConnectRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Validates the given API credentials against the real exchange
    (via ccxt fetch_balance) and, only if that succeeds, stores them
    encrypted on the user's account.
    """
    try:
        exchange_service.test_connection(
            payload.exchange_name,
            payload.api_key,
            payload.api_secret,
            bool(payload.testnet),
            payload.passphrase,
        )
    except exchange_service.ExchangeError as e:
        raise HTTPException(status_code=400, detail=str(e))

    current_user.exchange_name = payload.exchange_name.lower()
    current_user.exchange_api_key_enc = encrypt_str(payload.api_key)
    current_user.exchange_api_secret_enc = encrypt_str(payload.api_secret)
    current_user.exchange_passphrase_enc = encrypt_str(payload.passphrase) if payload.passphrase else None
    current_user.exchange_testnet = bool(payload.testnet)
    current_user.exchange_connected = True
    # Live trading must be enabled separately (explicit second opt-in).
    current_user.live_trading_enabled = False

    db.commit()
    db.refresh(current_user)

    return ExchangeStatusResponse(
        connected=current_user.exchange_connected,
        exchange_name=current_user.exchange_name,
        testnet=current_user.exchange_testnet,
        live_trading_enabled=current_user.live_trading_enabled,
    )


@router.post("/disconnect", response_model=ExchangeStatusResponse)
def disconnect_exchange(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    current_user.exchange_name = None
    current_user.exchange_api_key_enc = None
    current_user.exchange_api_secret_enc = None
    current_user.exchange_passphrase_enc = None
    current_user.exchange_connected = False
    current_user.live_trading_enabled = False

    db.commit()
    db.refresh(current_user)

    return ExchangeStatusResponse(connected=False, exchange_name=None, testnet=None, live_trading_enabled=False)


@router.post("/live-trading", response_model=ExchangeStatusResponse)
def toggle_live_trading(
    payload: LiveTradingToggleRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if payload.enabled and not current_user.exchange_connected:
        raise HTTPException(status_code=400, detail="Connect an exchange account before enabling live trading.")

    current_user.live_trading_enabled = payload.enabled
    db.commit()
    db.refresh(current_user)

    return ExchangeStatusResponse(
        connected=current_user.exchange_connected,
        exchange_name=current_user.exchange_name,
        testnet=current_user.exchange_testnet,
        live_trading_enabled=current_user.live_trading_enabled,
    )


@router.get("/balance", response_model=ExchangeBalanceResponse)
def get_balance(current_user: User = Depends(get_current_user)):
    if not current_user.exchange_connected:
        raise HTTPException(status_code=400, detail="No exchange connected.")
    try:
        balances = exchange_service.get_balance(current_user)
    except exchange_service.ExchangeError as e:
        raise HTTPException(status_code=400, detail=str(e))
    return ExchangeBalanceResponse(balances=balances)
