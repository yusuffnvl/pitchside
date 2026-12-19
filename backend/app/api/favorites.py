"""SQLite'ta saklanan favori takımlar için CRUD uç noktaları."""

from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.orm import FavoriteTeam
from app.models.schemas import FavoriteTeamCreate, FavoriteTeamItem

router = APIRouter(prefix="/api/favorites", tags=["Favorites"])


def _serialize(fav: FavoriteTeam) -> FavoriteTeamItem:
    return FavoriteTeamItem(
        id=fav.id,
        team_id=fav.team_id,
        league_code=fav.league_code,
        name=fav.name,
        short_name=fav.short_name,
        crest_url=fav.crest_url,
        created_at=fav.created_at.isoformat(),
    )


@router.get("", response_model=List[FavoriteTeamItem])
def list_favorites(db: Session = Depends(get_db)) -> List[FavoriteTeamItem]:
    rows = db.query(FavoriteTeam).order_by(FavoriteTeam.created_at.desc()).all()
    return [_serialize(r) for r in rows]


@router.post("", response_model=FavoriteTeamItem, status_code=status.HTTP_201_CREATED)
def add_favorite(payload: FavoriteTeamCreate, db: Session = Depends(get_db)) -> FavoriteTeamItem:
    existing = (
        db.query(FavoriteTeam)
        .filter(FavoriteTeam.team_id == payload.team_id, FavoriteTeam.league_code == payload.league_code)
        .first()
    )
    if existing:
        return _serialize(existing)

    fav = FavoriteTeam(
        team_id=payload.team_id,
        league_code=payload.league_code,
        name=payload.name,
        short_name=payload.short_name,
        crest_url=payload.crest_url,
    )
    db.add(fav)
    db.commit()
    db.refresh(fav)
    return _serialize(fav)


@router.delete("/{league_code}/{team_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_favorite(league_code: str, team_id: str, db: Session = Depends(get_db)) -> None:
    row = (
        db.query(FavoriteTeam)
        .filter(FavoriteTeam.team_id == team_id, FavoriteTeam.league_code == league_code)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Favori takım bulunamadı.")
    db.delete(row)
    db.commit()
