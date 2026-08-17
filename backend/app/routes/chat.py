from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.models.trading import ChatMessage
from app.schemas.trading import ChatMessageCreate, ChatMessageResponse
from app.services.trading_service import generate_ai_response

router = APIRouter(
    prefix="/chat",
    tags=["AI Copilot"]
)


@router.get("/history", response_model=List[ChatMessageResponse])
def get_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return (
        db.query(ChatMessage)
        .filter(ChatMessage.user_id == current_user.id)
        .order_by(ChatMessage.created_at.asc())
        .all()
    )


@router.post("/message", response_model=ChatMessageResponse)
def send_message(
    payload: ChatMessageCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    db.add(ChatMessage(user_id=current_user.id, role="user", text=payload.message))

    reply_text = generate_ai_response(payload.message, db, current_user.id)
    ai_message = ChatMessage(user_id=current_user.id, role="ai", text=reply_text)
    db.add(ai_message)

    db.commit()
    db.refresh(ai_message)
    return ai_message
