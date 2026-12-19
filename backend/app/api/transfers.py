"""Transfermarkt söylentileri uç noktası."""

from typing import Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.schemas import ApiEnvelope, TransferRumorsPayload
from app.services.transfer_service import transfer_service

router = APIRouter(prefix="/api/transfers", tags=["Transfers"])


@router.get("/rumors", response_model=ApiEnvelope[TransferRumorsPayload])
async def get_transfer_rumors(
    league: Optional[str] = Query(default=None),
    team: Optional[str] = Query(default=None),
    direction: Literal["all", "in", "out"] = Query(default="all"),
    min_prob: int = Query(default=0, ge=0, le=100),
    refresh: bool = Query(default=False),
    db: Session = Depends(get_db),
) -> ApiEnvelope[TransferRumorsPayload]:
    try:
        return await transfer_service.get_rumors(
            db=db,
            league=league,
            team=team,
            direction=direction,
            min_prob=min_prob,
            force_refresh=refresh,
        )
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Transfer söylentileri alınamadı: {exc}") from exc
