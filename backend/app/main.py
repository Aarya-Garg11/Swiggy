"""Campus API: FastAPI + PostgreSQL backend for the student food prototype.

Run:  uvicorn app.main:app --reload     (from the backend folder)
Docs: http://localhost:8000/docs (Swagger UI) · http://localhost:8000/redoc
"""
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import get_settings
from .db import SessionLocal, engine
from .routers import auth, cart, catalog, features, me
from .seed import init_db, sync_catalog

TAGS = [
    {"name": "Auth", "description": "Simulated college-email verification. Use the returned token with **Authorize**."},
    {"name": "Me", "description": "Full app state, profile, Safe Mode and demo reset."},
    {"name": "Catalog", "description": "Sample restaurants, dishes, care products, coupons and mess menus."},
    {"name": "Cart & orders", "description": "Server-side pricing: student prices, best coupon, delivery split and points."},
    {"name": "AI Picks", "description": "Budget-aware meal recommendations. Prices are computed, never guessed."},
    {"name": "Mess", "description": "Monthly mess plan with skip/pause calendar and batched slots."},
    {"name": "Order Together", "description": "Shared deliveries within 500 m. Students only see 'A student from <block>'."},
    {"name": "Rewards", "description": "Points ledger, unlock after 5 orders, configurable bonuses."},
]


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db(engine)
    with SessionLocal() as db:
        sync_catalog(db)
    yield


app = FastAPI(
    title="Campus API",
    version="1.0.0",
    summary="Cheap, healthy and safe food for students living away from home. All data is sample data.",
    openapi_tags=TAGS,
    lifespan=lifespan,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in get_settings().cors_origins.split(",")],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
for r in (auth.router, me.router, catalog.router, cart.router, features.ai, features.mess, features.together, features.rewards):
    app.include_router(r, prefix="/api")


@app.get("/api/health", tags=["Me"], summary="Liveness check")
def health():
    return {"ok": True}
