"""
Transfermarkt transfer söylentileri iş mantığı.
"""

from datetime import datetime, timezone
from typing import Any, Dict, List, Literal, Optional, Tuple

from sqlalchemy.orm import Session

from app.core.config import CACHE_TTL
from app.db.cache_manager import cache_manager
from app.models.orm import TransferRumor
from app.models.schemas import ApiEnvelope, MetaInfo, TransferRumorItem, TransferRumorsPayload
from app.scrapers.transfermarkt import transfermarkt_scraper


class TransferService:
    def _sync_rumors_table(self, db: Session, items: List[Dict[str, Any]]) -> None:
        now = datetime.now(timezone.utc)
        for item in items:
            r_hash = item["id"]
            existing = db.query(TransferRumor).filter(TransferRumor.rumor_hash == r_hash).first()
            if existing:
                existing.probability_pct = item["probability_pct"]
                existing.market_value_eur = item["market_value_eur"]
                existing.updated_at = now
            else:
                db.add(
                    TransferRumor(
                        rumor_hash=r_hash,
                        player_name=item["player_name"],
                        position=item["position"],
                        age=item["age"],
                        market_value_eur=item["market_value_eur"],
                        contract_until=item["contract_until"],
                        current_club=item["current_club"],
                        target_club=item["target_club"],
                        league_code=item["league_code"],
                        probability_pct=item["probability_pct"],
                        rumor_url=item.get("rumor_url", ""),
                        updated_at=now,
                    )
                )
        db.commit()

    async def get_rumors(
        self,
        db: Session,
        league: Optional[str] = None,
        team: Optional[str] = None,
        direction: Literal["all", "in", "out"] = "all",
        min_prob: int = 0,
        force_refresh: bool = False,
    ) -> ApiEnvelope[TransferRumorsPayload]:
        async def _fetcher() -> Tuple[List[Dict[str, Any]], str]:
            items = await transfermarkt_scraper.fetch_rumors()
            try:
                self._sync_rumors_table(db, items)
            except Exception:
                db.rollback()
            return items, "transfermarkt_live"

        cache_res = await cache_manager.get_or_fetch(
            db=db,
            cache_key="transfers:rumors:all",
            category="transfers",
            ttl_seconds=CACHE_TTL["transfers"],
            fetcher=_fetcher,
            fallback_factory=lambda: (transfermarkt_scraper.get_fallback_rumors(), "transfermarkt_fallback"),
            force_refresh=force_refresh,
        )

        raw_items: List[Dict[str, Any]] = cache_res.data or []
        filtered: List[TransferRumorItem] = []
        team_q = (team or "").strip().lower()

        for raw in raw_items:
            if raw.get("probability_pct", 0) < min_prob:
                continue
            if league and league != "all" and raw.get("league_code") != league:
                continue

            cur = (raw.get("current_club") or "").lower()
            tgt = (raw.get("target_club") or "").lower()
            item_dir: Literal["in", "out", "neutral"] = "neutral"

            if team_q:
                is_in = team_q in tgt
                is_out = team_q in cur
                if not is_in and not is_out:
                    continue
                item_dir = "in" if is_in else "out"
                if direction == "in" and not is_in:
                    continue
                if direction == "out" and not is_out:
                    continue
            elif direction != "all":
                item_dir = "in" if direction == "in" else "out"

            filtered.append(
                TransferRumorItem(
                    id=str(raw["id"]),
                    player_name=raw["player_name"],
                    position=raw.get("position", "N/A"),
                    age=int(raw.get("age", 0)),
                    market_value_eur=int(raw.get("market_value_eur", 0)),
                    contract_until=raw.get("contract_until", "Bilinmiyor"),
                    current_club=raw.get("current_club", ""),
                    target_club=raw.get("target_club", ""),
                    league_code=raw.get("league_code", "other"),
                    probability_pct=int(raw.get("probability_pct", 0)),
                    direction=item_dir,
                    rumor_url=raw.get("rumor_url", ""),
                    updated_at=raw.get("updated_at", cache_res.last_updated),
                )
            )

        filtered.sort(key=lambda r: (r.probability_pct, r.market_value_eur), reverse=True)

        return ApiEnvelope(
            data=TransferRumorsPayload(total=len(filtered), rumors=filtered),
            meta=MetaInfo(
                last_updated=cache_res.last_updated,
                is_stale=cache_res.is_stale,
                source=cache_res.source,
                stale_reason=cache_res.stale_reason,
            ),
        )


transfer_service = TransferService()
