"""
ESPN Public Soccer API istemcisi (API anahtarı gerektirmez).
"""

import asyncio
import logging
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List

from app.core.config import ESPN_CONCURRENCY
from app.core.http_client import http_client

logger = logging.getLogger(__name__)

ESPN_SITE_BASE = "https://site.api.espn.com/apis/site/v2/sports/soccer"
ESPN_V2_BASE = "https://site.api.espn.com/apis/v2/sports/soccer"


class EspnSoccerClient:
    def __init__(self) -> None:
        self._sem = asyncio.Semaphore(ESPN_CONCURRENCY)

    async def _get(self, url: str, params: Dict[str, Any] | None = None) -> Dict[str, Any]:
        async with self._sem:
            data = await http_client.get_json(url, params=params)
            if not isinstance(data, dict):
                raise RuntimeError("ESPN beklenmeyen yanıt biçimi döndürdü.")
            return data

    async def fetch_standings(self, league_slug: str) -> Dict[str, Any]:
        return await self._get(f"{ESPN_V2_BASE}/{league_slug}/standings")

    async def fetch_scoreboard(
        self,
        league_slug: str,
        days_back: int = 10,
        days_ahead: int = 14,
    ) -> Dict[str, Any]:
        now = datetime.now(timezone.utc)
        start = (now - timedelta(days=days_back)).strftime("%Y%m%d")
        end = (now + timedelta(days=days_ahead)).strftime("%Y%m%d")
        return await self._get(
            f"{ESPN_SITE_BASE}/{league_slug}/scoreboard",
            params={"dates": f"{start}-{end}", "limit": 100},
        )

    async def fetch_team_detail(self, league_slug: str, team_id: str) -> Dict[str, Any]:
        return await self._get(f"{ESPN_SITE_BASE}/{league_slug}/teams/{team_id}")

    async def fetch_team_roster(self, league_slug: str, team_id: str) -> Dict[str, Any]:
        return await self._get(f"{ESPN_SITE_BASE}/{league_slug}/teams/{team_id}/roster")

    async def fetch_team_schedule(self, league_slug: str, team_id: str) -> Dict[str, Any]:
        return await self._get(f"{ESPN_SITE_BASE}/{league_slug}/teams/{team_id}/schedule")

    async def fetch_match_summary(self, league_slug: str, event_id: str) -> Dict[str, Any]:
        return await self._get(
            f"{ESPN_SITE_BASE}/{league_slug}/summary",
            params={"event": event_id},
        )

    async def fetch_multiple_summaries(
        self,
        league_slug: str,
        event_ids: List[str],
    ) -> List[Dict[str, Any]]:
        if not event_ids:
            return []

        async def _safe_fetch(eid: str) -> Dict[str, Any] | None:
            try:
                return await self.fetch_match_summary(league_slug, eid)
            except Exception as exc:
                logger.debug("Maç özeti atlandı (%s): %s", eid, exc)
                return None

        results = await asyncio.gather(*[_safe_fetch(eid) for eid in event_ids])
        return [r for r in results if r is not None]


espn_client = EspnSoccerClient()
