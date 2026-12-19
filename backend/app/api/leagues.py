"""Lig listesi ve puan durumu uç noktaları."""

from typing import List, Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.schemas import ApiEnvelope, LeagueInfo, StandingsPayload
from app.services.league_service import league_service

router = APIRouter(prefix="/api", tags=["Leagues"])


@router.get("/leagues", response_model=List[LeagueInfo])
def get_leagues() -> List[LeagueInfo]:
    return league_service.list_leagues()


@router.get("/standings/{league_code}", response_model=ApiEnvelope[StandingsPayload])
async def get_standings(
    league_code: str,
    split: Literal["overall", "home", "away"] = Query(default="overall"),
    refresh: bool = Query(default=False),
    db: Session = Depends(get_db),
) -> ApiEnvelope[StandingsPayload]:
    try:
        return await league_service.get_standings(db, league_code, split=split, force_refresh=refresh)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Puan durumu alınamadı: {exc}") from exc
