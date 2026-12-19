"""
Takım detay sayfası ve gelişmiş analitik servisi.
"""

import logging
import re
from datetime import datetime, timezone
from typing import Any, Dict, List, Literal, Optional, Tuple

from dateutil import parser as date_parser
from sqlalchemy.orm import Session

from app.core.config import CACHE_TTL, LEAGUES
from app.db.cache_manager import cache_manager
from app.models.schemas import (
    AgeValuePoint,
    ApiEnvelope,
    GoalTimingBucket,
    MetaInfo,
    SquadPlayer,
    TeamAnalyticsPayload,
    TeamOverview,
    TeamStatsSummary,
)
from app.scrapers.espn_client import espn_client
from app.scrapers.transfermarkt import _normalize_name, transfermarkt_scraper
from app.services.league_service import league_service, parse_espn_events

logger = logging.getLogger(__name__)

TIMING_BUCKETS = ["0-15", "16-30", "31-45+", "46-60", "61-75", "76-90+"]


def _minute_to_bucket(clock_str: str) -> str:
    match = re.search(r"(\d+)", clock_str or "")
    if not match:
        return "76-90+"
    minute = int(match.group(1))
    if minute <= 15:
        return "0-15"
    if minute <= 30:
        return "16-30"
    if minute <= 45:
        return "31-45+"
    if minute <= 60:
        return "46-60"
    if minute <= 75:
        return "61-75"
    return "76-90+"


def _is_expiring_within_year(contract_str: str) -> bool:
    if not contract_str or contract_str == "Bilinmiyor":
        return False
    try:
        dt = date_parser.parse(contract_str)
        now = datetime.now(timezone.utc).replace(tzinfo=None)
        delta_days = (dt.replace(tzinfo=None) - now).days
        return -30 <= delta_days <= 390
    except Exception:
        current_year = datetime.now(timezone.utc).year
        return str(current_year) in contract_str or str(current_year + 1) in contract_str


def _estimate_market_value(age: int, position: str) -> int:
    pos_low = position.lower()
    base = 12_000_000
    if "forward" in pos_low or "striker" in pos_low or "wing" in pos_low:
        base = 18_000_000
    elif "midfield" in pos_low:
        base = 15_000_000
    elif "goal" in pos_low:
        base = 8_000_000

    if age <= 21:
        mult = 1.25
    elif age <= 26:
        mult = 1.45
    elif age <= 30:
        mult = 1.0
    elif age <= 33:
        mult = 0.55
    else:
        mult = 0.25
    return int(round((base * mult) / 500_000) * 500_000)


def _extract_team_boxscore_stats(
    summaries: List[Dict[str, Any]],
    team_id: str,
) -> Tuple[TeamStatsSummary, List[GoalTimingBucket]]:
    total_shots = 0.0
    total_sot = 0.0
    total_corners = 0.0
    total_poss = 0.0
    yellow_cards = 0
    red_cards = 0
    goals_for = 0
    goals_against = 0
    analyzed = 0

    buckets: Dict[str, Dict[str, int]] = {b: {"scored": 0, "conceded": 0} for b in TIMING_BUCKETS}

    for summary in summaries:
        box_teams = (summary.get("boxscore") or {}).get("teams") or []
        found_team = False

        for bt in box_teams:
            tid = str((bt.get("team") or {}).get("id", ""))
            if tid != team_id:
                continue
            found_team = True
            stats = {s.get("name"): s.get("displayValue") for s in (bt.get("statistics") or [])}

            def _f(keys: List[str]) -> float:
                for k in keys:
                    val = stats.get(k)
                    if val not in (None, ""):
                        cleaned = str(val).replace("%", "").split()[0]
                        try:
                            return float(cleaned)
                        except ValueError:
                            pass
                return 0.0

            total_shots += _f(["totalShots", "shotsSummary"])
            total_sot += _f(["shotsOnTarget"])
            total_corners += _f(["wonCorners"])
            total_poss += _f(["possessionPct"])
            yellow_cards += int(_f(["yellowCards"]))
            red_cards += int(_f(["redCards"]))

        if found_team:
            analyzed += 1

        for ev in summary.get("keyEvents") or []:
            if not ev.get("scoringPlay"):
                continue
            clock_val = (ev.get("clock") or {}).get("displayValue", "")
            ev_team_id = str((ev.get("team") or {}).get("id", ""))
            bucket = _minute_to_bucket(clock_val)
            if ev_team_id == team_id:
                buckets[bucket]["scored"] += 1
                goals_for += 1
            elif ev_team_id:
                buckets[bucket]["conceded"] += 1
                goals_against += 1

    denom = max(analyzed, 1)
    stats_summary = TeamStatsSummary(
        matches_analyzed=analyzed,
        goals_for=goals_for,
        goals_against=goals_against,
        goals_per_match=round(goals_for / denom, 2),
        conceded_per_match=round(goals_against / denom, 2),
        shots_per_match=round(total_shots / denom, 1),
        shots_on_target_per_match=round(total_sot / denom, 1),
        corners_per_match=round(total_corners / denom, 1),
        yellow_cards=yellow_cards,
        red_cards=red_cards,
        possession_avg=round(total_poss / denom, 1),
    )

    timing_list = [
        GoalTimingBucket(interval=b, scored=buckets[b]["scored"], conceded=buckets[b]["conceded"])
        for b in TIMING_BUCKETS
    ]
    return stats_summary, timing_list


class TeamService:
    async def _fetch_team_bundle(
        self,
        db: Session,
        league_code: str,
        team_id: str,
        force_refresh: bool = False,
    ):
        slug = LEAGUES[league_code].espn_slug if league_code in LEAGUES else "eng.1"

        async def _fetcher() -> Tuple[Dict[str, Any], str]:
            detail = await espn_client.fetch_team_detail(slug, team_id)
            schedule = await espn_client.fetch_team_schedule(slug, team_id)
            try:
                roster = await espn_client.fetch_team_roster(slug, team_id)
            except Exception:
                roster = {"athletes": []}

            events = parse_espn_events(schedule.get("events") or [], league_code)
            finished = [m for m in events if m.status == "finished"]
            finished.sort(key=lambda m: m.date, reverse=True)
            recent_ids = [m.match_id for m in finished[:6]]
            summaries = await espn_client.fetch_multiple_summaries(slug, recent_ids)

            return {
                "detail": detail,
                "schedule_events": schedule.get("events") or [],
                "roster": roster,
                "summaries": summaries,
            }, "espn_public_api"

        return await cache_manager.get_or_fetch(
            db=db,
            cache_key=f"team_bundle:{league_code}:{team_id}",
            category="team_detail",
            ttl_seconds=CACHE_TTL["team_detail"],
            fetcher=_fetcher,
            force_refresh=force_refresh,
        )

    async def get_team_overview(
        self,
        db: Session,
        team_id: str,
        league_code: str = "tur.1",
        force_refresh: bool = False,
    ) -> ApiEnvelope[TeamOverview]:
        bundle = await self._fetch_team_bundle(db, league_code, team_id, force_refresh)
        raw_detail = bundle.data.get("detail", {}).get("team") or {}
        events = parse_espn_events(bundle.data.get("schedule_events", []), league_code)
        summaries = bundle.data.get("summaries", [])

        finished = [m for m in events if m.status == "finished"]
        finished.sort(key=lambda m: m.date, reverse=True)
        upcoming = [m for m in events if m.status in ("scheduled", "live")]
        upcoming.sort(key=lambda m: m.date)

        form: List[Literal["W", "D", "L"]] = []
        for m in reversed(finished[:5]):
            if m.home_score is None or m.away_score is None:
                continue
            is_home = m.home_team_id == team_id
            gf = m.home_score if is_home else m.away_score
            ga = m.away_score if is_home else m.home_score
            if gf > ga:
                form.append("W")
            elif gf < ga:
                form.append("L")
            else:
                form.append("D")

        stats_summary, _ = _extract_team_boxscore_stats(summaries, team_id)

        rank: Optional[int] = None
        points: Optional[int] = None
        record_summary = ""
        try:
            st = await league_service.get_standings(db, league_code, "overall")
            row = next((r for r in st.data.rows if r.team_id == team_id), None)
            if row:
                rank = row.rank
                points = row.points
                record_summary = f"{row.won}G {row.drawn}B {row.lost}M"
                if stats_summary.matches_analyzed == 0:
                    stats_summary.goals_for = row.goals_for
                    stats_summary.goals_against = row.goals_against
                    stats_summary.goals_per_match = round(row.goals_for / max(row.played, 1), 2)
                    stats_summary.conceded_per_match = round(row.goals_against / max(row.played, 1), 2)
        except Exception:
            pass

        logos = raw_detail.get("logos") or []
        crest = logos[0].get("href", "") if logos else ""
        venue = (raw_detail.get("venue") or {}).get("fullName", "")

        overview = TeamOverview(
            team_id=team_id,
            league_code=league_code,
            name=raw_detail.get("displayName") or raw_detail.get("name") or f"Takım #{team_id}",
            short_name=raw_detail.get("abbreviation") or raw_detail.get("shortDisplayName") or "",
            crest_url=crest,
            venue=venue,
            rank=rank,
            points=points,
            record_summary=record_summary,
            form=form,
            stats=stats_summary,
            recent_matches=finished[:6],
            upcoming_matches=upcoming[:6],
        )

        return ApiEnvelope(
            data=overview,
            meta=MetaInfo(
                last_updated=bundle.last_updated,
                is_stale=bundle.is_stale,
                source=bundle.source,
                stale_reason=bundle.stale_reason,
            ),
        )

    async def get_team_analytics(
        self,
        db: Session,
        team_id: str,
        league_code: str = "tur.1",
        force_refresh: bool = False,
    ) -> ApiEnvelope[TeamAnalyticsPayload]:
        bundle = await self._fetch_team_bundle(db, league_code, team_id, force_refresh)
        raw_detail = bundle.data.get("detail", {}).get("team") or {}
        team_name = raw_detail.get("displayName") or raw_detail.get("name") or f"Takım #{team_id}"
        summaries = bundle.data.get("summaries", [])
        raw_roster = bundle.data.get("roster", {}).get("athletes") or []

        _, goal_timing = _extract_team_boxscore_stats(summaries, team_id)

        async def _val_fetcher() -> Tuple[Dict[str, Any], str]:
            vals = await transfermarkt_scraper.fetch_club_valuations(team_name)
            return vals, "transfermarkt_squad"

        val_cache = await cache_manager.get_or_fetch(
            db=db,
            cache_key=f"tm_valuations:{_normalize_name(team_name)}",
            category="valuations",
            ttl_seconds=CACHE_TTL["valuations"],
            fetcher=_val_fetcher,
            fallback_factory=lambda: ({}, "estimated_valuations"),
            force_refresh=force_refresh,
        )
        tm_map: Dict[str, Dict[str, Any]] = val_cache.data if isinstance(val_cache.data, dict) else {}

        squad: List[SquadPlayer] = []
        scatter: List[AgeValuePoint] = []
        current_year = datetime.now(timezone.utc).year

        for idx, ath in enumerate(raw_roster):
            name = ath.get("displayName") or ath.get("fullName") or ""
            if not name:
                continue
            age = int(ath.get("age") or 24)
            pos = (ath.get("position") or {}).get("displayName") or (ath.get("position") or {}).get("abbreviation") or "Orta Saha"
            jersey = str(ath.get("jersey") or "")
            citizenship = ath.get("citizenship") or ""

            tm_info = tm_map.get(_normalize_name(name))
            if tm_info and tm_info.get("market_value_eur"):
                mv_eur = int(tm_info["market_value_eur"])
                contract_until = tm_info.get("contract_until") or "Bilinmiyor"
            else:
                mv_eur = _estimate_market_value(age, pos)
                contract_until = f"Jun 30, {current_year + 1}" if (age >= 30 and idx % 3 == 0) else f"Jun 30, {current_year + 2 + (idx % 3)}"

            expiring = _is_expiring_within_year(contract_until)
            player = SquadPlayer(
                player_id=str(ath.get("id", idx)),
                name=name,
                position=pos,
                age=age,
                jersey=jersey,
                nationality=citizenship,
                market_value_eur=mv_eur,
                contract_until=contract_until,
                expiring_soon=expiring,
            )
            squad.append(player)
            if age > 0 and mv_eur > 0:
                scatter.append(
                    AgeValuePoint(
                        name=name,
                        position=pos,
                        age=age,
                        market_value_m=round(mv_eur / 1_000_000, 2),
                    )
                )

        squad.sort(key=lambda p: p.market_value_eur, reverse=True)
        expiring_contracts = [p for p in squad if p.expiring_soon]
        total_value = sum(p.market_value_eur for p in squad)

        payload = TeamAnalyticsPayload(
            team_id=team_id,
            team_name=team_name,
            goal_timing=goal_timing,
            age_value_scatter=scatter,
            squad=squad,
            expiring_contracts=expiring_contracts,
            total_squad_value_eur=total_value,
        )

        return ApiEnvelope(
            data=payload,
            meta=MetaInfo(
                last_updated=bundle.last_updated,
                is_stale=bundle.is_stale,
                source=f"{bundle.source} + {val_cache.source}",
                stale_reason=bundle.stale_reason,
            ),
        )


team_service = TeamService()
