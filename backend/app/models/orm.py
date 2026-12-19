"""
Pitchside SQLite ORM tabloları.
"""

from datetime import datetime, timezone

from sqlalchemy import DateTime, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.db.database import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class FavoriteTeam(Base):
    __tablename__ = "favorite_teams"
    __table_args__ = (UniqueConstraint("team_id", "league_code", name="uq_fav_team_league"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    team_id: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    league_code: Mapped[str] = mapped_column(String(32), nullable=False)
    name: Mapped[str] = mapped_column(String(128), nullable=False)
    short_name: Mapped[str] = mapped_column(String(32), nullable=False)
    crest_url: Mapped[str] = mapped_column(String(512), default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class ApiCache(Base):
    __tablename__ = "api_cache"

    cache_key: Mapped[str] = mapped_column(String(256), primary_key=True)
    category: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    payload_json: Mapped[str] = mapped_column(Text, nullable=False)
    source: Mapped[str] = mapped_column(String(128), nullable=False)
    fetched_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    ttl_seconds: Mapped[int] = mapped_column(Integer, nullable=False)


class TransferRumor(Base):
    __tablename__ = "transfer_rumors"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    rumor_hash: Mapped[str] = mapped_column(String(128), unique=True, index=True)
    player_name: Mapped[str] = mapped_column(String(128), nullable=False)
    position: Mapped[str] = mapped_column(String(64), default="N/A")
    age: Mapped[int] = mapped_column(Integer, default=0)
    market_value_eur: Mapped[int] = mapped_column(Integer, default=0)
    contract_until: Mapped[str] = mapped_column(String(32), default="Bilinmiyor")
    current_club: Mapped[str] = mapped_column(String(128), nullable=False)
    target_club: Mapped[str] = mapped_column(String(128), nullable=False)
    league_code: Mapped[str] = mapped_column(String(32), default="other", index=True)
    probability_pct: Mapped[int] = mapped_column(Integer, default=0)
    rumor_url: Mapped[str] = mapped_column(String(512), default="")
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class NewsArticle(Base):
    __tablename__ = "news_articles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    guid: Mapped[str] = mapped_column(String(512), unique=True, index=True)
    title: Mapped[str] = mapped_column(String(512), nullable=False)
    summary: Mapped[str] = mapped_column(Text, default="")
    source_name: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    lang: Mapped[str] = mapped_column(String(8), default="en")
    url: Mapped[str] = mapped_column(String(1024), nullable=False)
    published_at: Mapped[str] = mapped_column(String(64), nullable=False)
    fetched_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
