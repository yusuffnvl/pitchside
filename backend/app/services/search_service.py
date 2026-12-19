"""
Cmd+K / Ctrl+K arama modalı için birleşik arama servisi.
"""

import json
from typing import List

from sqlalchemy.orm import Session

from app.core.config import LEAGUES
from app.models.orm import ApiCache, TransferRumor
from app.models.schemas import ApiEnvelope, MetaInfo, SearchPayload, SearchResultItem


class SearchService:
    def search(self, db: Session, query: str) -> ApiEnvelope[SearchPayload]:
        q = query.strip().lower()
        results: List[SearchResultItem] = []
        seen = set()

        for cfg in LEAGUES.values():
            if not q or q in cfg.name.lower() or q in cfg.country.lower() or q in cfg.short_code.lower():
                results.append(
                    SearchResultItem(
                        kind="league",
                        id=cfg.code,
                        title=cfg.name,
                        subtitle=cfg.country,
                        href=f"/leagues/{cfg.code}",
                        badge=cfg.short_code,
                    )
                )

        if q:
            standings_caches = db.query(ApiCache).filter(ApiCache.category == "standings").all()
            for row in standings_caches:
                league_code = row.cache_key.replace("standings:", "")
                league_name = LEAGUES[league_code].name if league_code in LEAGUES else league_code
                try:
                    data = json.loads(row.payload_json)
                    children = (data.get("standings") or {}).get("children") or []
                    entries = []
                    for c in children:
                        entries.extend((c.get("standings") or {}).get("entries") or [])
                    for entry in entries:
                        team = entry.get("team") or {}
                        tid = str(team.get("id", ""))
                        tname = team.get("displayName") or team.get("name") or ""
                        abbr = team.get("abbreviation") or ""
                        key = f"team:{league_code}:{tid}"
                        if key in seen:
                            continue
                        if q in tname.lower() or q in abbr.lower():
                            seen.add(key)
                            results.append(
                                SearchResultItem(
                                    kind="team",
                                    id=tid,
                                    title=tname,
                                    subtitle=league_name,
                                    href=f"/teams/{tid}?league={league_code}",
                                    badge=abbr,
                                )
                            )
                except Exception:
                    continue

            rumors = (
                db.query(TransferRumor)
                .filter(TransferRumor.player_name.ilike(f"%{q}%"))
                .limit(8)
                .all()
            )
            for r in rumors:
                results.append(
                    SearchResultItem(
                        kind="player",
                        id=r.rumor_hash,
                        title=r.player_name,
                        subtitle=f"{r.current_club} → {r.target_club} (%{r.probability_pct})",
                        href=f"/transfers?team={r.target_club}",
                        badge=r.position[:10],
                    )
                )

        return ApiEnvelope(
            data=SearchPayload(query=query, results=results[:18]),
            meta=MetaInfo(last_updated="", is_stale=False, source="local_index"),
        )


search_service = SearchService()
