"""Takım özet ve gelişmiş analitik uç noktaları."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.schemas import ApiEnvelope, TeamAnalyticsPayload, TeamOverview
from app.services.team_service import team_service

router = APIRouter(prefix="/api/teams", tags=["Teams"])


@router.get("/{team_id}", response_model=ApiEnvelope[TeamOverview])
async def get_team_overview(
    team_id: str,
    league: str = Query(default="tur.1", alias="league"),
    refresh: bool = Query(default=False),
    db: Session = Depends(get_db),
) -> ApiEnvelope[TeamOverview]:
    try:
        return await team_service.get_team_overview(db, team_id, league_code=league, force_refresh=refresh)
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Takım verisi alınamadı: {exc}") from exc


@router.get("/{team_id}/analytics", response_model=ApiEnvelope[TeamAnalyticsPayload])
async def get_team_analytics(
    team_id: str,
    league: str = Query(default="tur.1", alias="league"),
    refresh: bool = Query(default=False),
    db: Session = Depends(get_db),
) -> ApiEnvelope[TeamAnalyticsPayload]:
    try:
        return await team_service.get_team_analytics(db, team_id, league_code=league, force_refresh=refresh)
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Takım analitiği alınamadı: {exc}") from exc
