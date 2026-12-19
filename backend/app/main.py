"""
Pitchside FastAPI ana uygulama giriş noktası.
"""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import favorites, leagues, matches, news, search, teams, transfers
from app.core.config import CORS_ORIGINS
from app.core.http_client import http_client
from app.db.database import init_db

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield
    await http_client.close()


app = FastAPI(
    title="Pitchside API",
    description="Sıfır maliyetli, SWR önbellekli futbol takip ve analitik servisi.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(leagues.router)
app.include_router(teams.router)
app.include_router(matches.router)
app.include_router(transfers.router)
app.include_router(news.router)
app.include_router(favorites.router)
app.include_router(search.router)


@app.get("/health", tags=["System"])
def health_check():
    return {"status": "ok", "service": "pitchside-api"}
