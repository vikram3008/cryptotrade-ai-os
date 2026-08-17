from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import Base, engine
from app.config import APP_NAME, CORS_ORIGINS

# Import every model so Base.metadata knows about all tables before create_all
from app.models.user import User
from app.models.trading import (
    PortfolioAccount, Position, Strategy, Alert,
    WatchlistItem, Trade, LadderOrder, LadderLevel, ChatMessage
)

from app.routes.auth import router as auth_router
from app.routes.exchange import router as exchange_router
from app.routes.market import router as market_router
from app.routes.portfolio import router as portfolio_router
from app.routes.positions import router as positions_router
from app.routes.strategies import router as strategies_router
from app.routes.alerts import router as alerts_router
from app.routes.watchlist import router as watchlist_router
from app.routes.trades import router as trades_router
from app.routes.chat import router as chat_router

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=f"{APP_NAME} API",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=False,   # using Bearer tokens, not cookies
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(exchange_router)
app.include_router(market_router)
app.include_router(portfolio_router)
app.include_router(positions_router)
app.include_router(strategies_router)
app.include_router(alerts_router)
app.include_router(watchlist_router)
app.include_router(trades_router)
app.include_router(chat_router)


@app.get("/")
def root():
    return {
        "message": f"{APP_NAME} Backend Running"
    }


@app.get("/health")
def health():
    return {
        "status": "healthy"
    }
