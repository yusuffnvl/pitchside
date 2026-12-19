"""RSS spor haber akışı uç noktası."""

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.schemas import ApiEnvelope, NewsPayload
from app.services.news_service import news_service

router = APIRouter(prefix="/api/news", tags=["News"])


@router.get("", response_model=ApiEnvelope[NewsPayload])
async def get_news_feed(
    favorites_only: bool = Query(default=False),
    source: Optional[str] = Query(default=None),
    refresh: bool = Query(default=False),
    db: Session = Depends(get_db),
) -> ApiEnvelope[NewsPayload]:
    try:
        return await news_service.get_news(
            db=db,
            favorites_only=favorites_only,
            source=source,
            force_refresh=refresh,
        )
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Haber akışı alınamadı: {exc}") from exc
