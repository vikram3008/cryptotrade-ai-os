from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.models.trading import PortfolioAccount
from app.schemas.trading import PortfolioResponse

router = APIRouter(
    prefix="/portfolio",
    tags=["Portfolio"]
)


def _get_or_create_account(db: Session, user_id: int) -> PortfolioAccount:
    account = db.query(PortfolioAccount).filter(PortfolioAccount.user_id == user_id).first()
    if not account:
        account = PortfolioAccount(user_id=user_id)
        db.add(account)
        db.commit()
        db.refresh(account)
    return account


@router.get("/me", response_model=PortfolioResponse)
def read_my_portfolio(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return _get_or_create_account(db, current_user.id)


@router.post("/reset-paper", response_model=PortfolioResponse)
def reset_paper_balance(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    account = _get_or_create_account(db, current_user.id)
    account.paper_balance = 100000.00
    db.commit()
    db.refresh(account)
    return account
