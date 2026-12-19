"""
SQLite tabanlı Stale-While-Revalidate (SWR) önbellek katmanı.
Dış veri kaynakları yanıt vermediğinde uygulamayı çökertmeden son geçerli veriyi döndürür.
"""

import json
import logging
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any, Awaitable, Callable, Optional, Tuple

from sqlalchemy.orm import Session

from app.models.orm import ApiCache

logger = logging.getLogger(__name__)


@dataclass
class CacheResult:
    data: Any
    last_updated: str
    is_stale: bool
    source: str
    stale_reason: Optional[str] = None


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


def _to_iso(dt: datetime) -> str:
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.isoformat()


class CacheManager:
    """API yanıtlarını SQLite `api_cache` tablosunda TTL kontrollü saklar."""

    async def get_or_fetch(
        self,
        db: Session,
        cache_key: str,
        category: str,
        ttl_seconds: int,
        fetcher: Callable[[], Awaitable[Tuple[Any, str]]],
        fallback_factory: Optional[Callable[[], Tuple[Any, str]]] = None,
        force_refresh: bool = False,
    ) -> CacheResult:
        now = _utcnow()
        existing = db.get(ApiCache, cache_key)

        if existing and not force_refresh:
            fetched_at = existing.fetched_at
            if fetched_at.tzinfo is None:
                fetched_at = fetched_at.replace(tzinfo=timezone.utc)
            age_seconds = (now - fetched_at).total_seconds()
            if age_seconds < existing.ttl_seconds:
                try:
                    return CacheResult(
                        data=json.loads(existing.payload_json),
                        last_updated=_to_iso(fetched_at),
                        is_stale=False,
                        source=existing.source,
                    )
                except json.JSONDecodeError:
                    logger.warning("Bozuk JSON önbelleği yenilenecek: %s", cache_key)

        try:
            fresh_data, source_name = await fetcher()
            payload_str = json.dumps(fresh_data, ensure_ascii=False)

            if existing:
                existing.payload_json = payload_str
                existing.source = source_name
                existing.fetched_at = now
                existing.ttl_seconds = ttl_seconds
                existing.category = category
            else:
                db.add(
                    ApiCache(
                        cache_key=cache_key,
                        category=category,
                        payload_json=payload_str,
                        source=source_name,
                        fetched_at=now,
                        ttl_seconds=ttl_seconds,
                    )
                )
            db.commit()

            return CacheResult(
                data=fresh_data,
                last_updated=_to_iso(now),
                is_stale=False,
                source=source_name,
            )

        except Exception as exc:
            db.rollback()
            logger.warning("Dış kaynak hatası [%s]: %s", cache_key, exc)

            if existing:
                try:
                    return CacheResult(
                        data=json.loads(existing.payload_json),
                        last_updated=_to_iso(existing.fetched_at),
                        is_stale=True,
                        source=existing.source,
                        stale_reason="Dış kaynak geçici olarak yanıt vermedi; önbellekteki son veri gösteriliyor.",
                    )
                except json.JSONDecodeError:
                    pass

            if fallback_factory is not None:
                fb_data, fb_source = fallback_factory()
                return CacheResult(
                    data=fb_data,
                    last_updated=_to_iso(now),
                    is_stale=True,
                    source=fb_source,
                    stale_reason="Canlı veri kaynağına şu an ulaşılamıyor; yedek veri seti gösteriliyor.",
                )

            raise


cache_manager = CacheManager()
