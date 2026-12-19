"""Yaklaşan maçlar için Head-to-Head karşılaştırma uç noktası."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.schemas import ApiEnvelope, H2HPayload
from app.services.match_service import match_service

router = APIRouter(prefix="/api/matches", tags=["Matches"])


@router.get("/{match_id}/h2h", response_model=ApiEnvelope[H2HPayload])
async def get_match_h2h(
    match_id: str,
    league: str = Query(default="tur.1"),
    refresh: bool = Query(default=False),
    db: Session = Depends(get_db),
) -> ApiEnvelope[H2HPayload]:
    try:
        return await match_service.get_match_h2h(db, match_id, league_code=league, force_refresh=refresh)
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"H2H verisi alınamadı: {exc}") from exc
