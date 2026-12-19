"""
RSS haber akışı ve favori takımlara göre otomatik etiketleme servisi.
"""

from typing import Any, Dict, List, Optional, Tuple

from sqlalchemy.orm import Session

from app.core.config import CACHE_TTL
from app.db.cache_manager import cache_manager
from app.models.orm import FavoriteTeam, NewsArticle
from app.models.schemas import ApiEnvelope, MetaInfo, NewsItem, NewsPayload
from app.scrapers.rss_aggregator import rss_aggregator


class NewsService:
    def _persist_articles(self, db: Session, items: List[Dict[str, Any]]) -> None:
        for it in items:
            exists = db.query(NewsArticle).filter(NewsArticle.guid == it["guid"]).first()
            if not exists:
                db.add(
                    NewsArticle(
                        guid=it["guid"],
                        title=it["title"],
                        summary=it["summary"],
                        source_name=it["source_name"],
                        lang=it["lang"],
                        url=it["url"],
                        published_at=it["published_at"],
                    )
                )
        db.commit()

    async def get_news(
        self,
        db: Session,
        favorites_only: bool = False,
        source: Optional[str] = None,
        force_refresh: bool = False,
    ) -> ApiEnvelope[NewsPayload]:
        async def _fetcher() -> Tuple[List[Dict[str, Any]], str]:
            articles = await rss_aggregator.fetch_all_feeds()
            try:
                self._persist_articles(db, articles)
            except Exception:
                db.rollback()
            return articles, "rss_feeds"

        cache_res = await cache_manager.get_or_fetch(
            db=db,
            cache_key="news:rss:all",
            category="news",
            ttl_seconds=CACHE_TTL["news"],
            fetcher=_fetcher,
            fallback_factory=lambda: ([], "rss_offline"),
            force_refresh=force_refresh,
        )

        favorites = db.query(FavoriteTeam).all()
        fav_keywords = [(fav.name, [fav.name.lower(), fav.short_name.lower()]) for fav in favorites]

        raw_articles: List[Dict[str, Any]] = cache_res.data or []
        all_sources = sorted({a.get("source_name", "") for a in raw_articles if a.get("source_name")})
        results: List[NewsItem] = []

        for art in raw_articles:
            if source and source != "all" and art.get("source_name") != source:
                continue

            haystack = f"{art.get('title', '')} {art.get('summary', '')}".lower()
            matched: List[str] = []
            for fav_name, keys in fav_keywords:
                if any(len(k) >= 3 and k in haystack for k in keys):
                    matched.append(fav_name)

            if favorites_only and not matched:
                continue

            results.append(
                NewsItem(
                    guid=art["guid"],
                    title=art["title"],
                    summary=art.get("summary", ""),
                    source_name=art.get("source_name", ""),
                    lang=art.get("lang", "en"),
                    url=art.get("url", ""),
                    published_at=art.get("published_at", ""),
                    matched_favorites=matched,
                )
            )

        return ApiEnvelope(
            data=NewsPayload(total=len(results), sources=all_sources, articles=results),
            meta=MetaInfo(
                last_updated=cache_res.last_updated,
                is_stale=cache_res.is_stale,
                source=cache_res.source,
                stale_reason=cache_res.stale_reason,
            ),
        )


news_service = NewsService()
