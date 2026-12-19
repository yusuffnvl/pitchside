"""Birleşik lig, takım ve oyuncu arama uç noktası."""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.schemas import ApiEnvelope, SearchPayload
from app.services.search_service import search_service

router = APIRouter(prefix="/api/search", tags=["Search"])


@router.get("", response_model=ApiEnvelope[SearchPayload])
def search_entities(
    q: str = Query(default="", max_length=64),
    db: Session = Depends(get_db),
) -> ApiEnvelope[SearchPayload]:
    return search_service.search(db, q)
