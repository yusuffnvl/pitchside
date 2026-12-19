"""
Lig puan durumu (Genel / İç Saha / Dış Saha) ve yaklaşan fikstür iş mantığı.
"""

import logging
from typing import Any, Dict, List, Literal, Optional, Tuple

from sqlalchemy.orm import Session

from app.core.config import CACHE_TTL, LEAGUES, LeagueConfig
from app.db.cache_manager import cache_manager
from app.models.schemas import (
    ApiEnvelope,
    LeagueInfo,
    MatchSummary,
    MetaInfo,
    StandingRow,
    StandingsPayload,
)
from app.scrapers.espn_client import espn_client

logger = logging.getLogger(__name__)


def _parse_record_string(record: str) -> Tuple[int, int, int]:
    """'10-2-3' biçimindeki W-D-L kaydını tam sayılara ayırır."""
    parts = [p.strip() for p in record.split("-")]
    if len(parts) == 3 and all(p.isdigit() for p in parts):
        return int(parts[0]), int(parts[1]), int(parts[2])
    return 0, 0, 0


def _stat_map(stats: List[Dict[str, Any]]) -> Dict[str, Dict[str, Any]]:
    mapping: Dict[str, Dict[str, Any]] = {}
    for s in stats:
        if s.get("name"):
            mapping[s["name"]] = s
            mapping[s["name"].lower()] = s
        if s.get("type"):
            mapping[s["type"]] = s
            mapping[s["type"].lower()] = s
    return mapping


def _extract_split_record(
    smap: Dict[str, Dict[str, Any]],
    split: Literal["home", "away"],
) -> Tuple[int, int, int]:
    """ESPN'in farklı liglerde kullandığı Home/Road/Away kayıt anahtarlarını güvenle okur."""
    candidates = ("home", "totalhome") if split == "home" else ("away", "road", "totalaway")
    for key in candidates:
        item = smap.get(key)
        if not item:
            continue
        raw_val = item.get("displayValue") or item.get("summary") or ""
        w, d, l = _parse_record_string(str(raw_val))
        if (w + d + l) > 0:
            return w, d, l
    return 0, 0, 0


def _zone_for_rank(league: LeagueConfig, rank: int) -> Tuple[Optional[str], Optional[str]]:
    for start, end, z_type, label in league.zones:
        if start <= rank <= end:
            return z_type, label
    return None, None


def parse_espn_events(events: List[Dict[str, Any]], league_code: str) -> List[MatchSummary]:
    """ESPN scoreboard/schedule event listesini MatchSummary şemasına dönüştürür."""
    matches: List[MatchSummary] = []
    for ev in events:
        comps = ev.get("competitions") or []
        if not comps:
            continue
        comp = comps[0]
        competitors = comp.get("competitors") or []
        home = next((c for c in competitors if c.get("homeAway") == "home"), None)
        away = next((c for c in competitors if c.get("homeAway") == "away"), None)
        if not home or not away:
            continue

        status_obj = (comp.get("status") or ev.get("status") or {}).get("type") or {}
        state = status_obj.get("state", "pre")
        if state == "post" or status_obj.get("completed"):
            status: Literal["scheduled", "live", "finished"] = "finished"
        elif state == "in":
            status = "live"
        else:
            status = "scheduled"

        def _extract_score(c: Dict[str, Any]) -> Optional[int]:
            if status == "scheduled":
                return None
            raw = c.get("score")
            if isinstance(raw, dict):
                raw = raw.get("displayValue") or raw.get("value")
            try:
                return int(float(raw)) if raw not in (None, "") else None
            except (TypeError, ValueError):
                return None

        def _crest(team: Dict[str, Any]) -> str:
            if team.get("logo"):
                return team["logo"]
            logos = team.get("logos") or []
            return logos[0].get("href", "") if logos else ""

        h_team = home.get("team") or {}
        a_team = away.get("team") or {}

        matches.append(
            MatchSummary(
                match_id=str(ev.get("id", "")),
                league_code=league_code,
                date=ev.get("date", ""),
                status=status,
                status_detail=status_obj.get("shortDetail") or status_obj.get("description") or "",
                home_team_id=str(h_team.get("id", "")),
                home_team_name=h_team.get("displayName") or h_team.get("name") or "",
                home_short_name=h_team.get("abbreviation") or h_team.get("shortDisplayName") or "",
                home_crest=_crest(h_team),
                home_score=_extract_score(home),
                away_team_id=str(a_team.get("id", "")),
                away_team_name=a_team.get("displayName") or a_team.get("name") or "",
                away_short_name=a_team.get("abbreviation") or a_team.get("shortDisplayName") or "",
                away_crest=_crest(a_team),
                away_score=_extract_score(away),
                venue=(comp.get("venue") or {}).get("fullName", ""),
            )
        )
    return matches


def _build_form_from_events(events: List[MatchSummary]) -> Dict[str, List[Literal["W", "D", "L"]]]:
    """Tamamlanan son maçlardan her takım için son 5 maçlık W/D/L dizisi çıkarır."""
    finished = [m for m in events if m.status == "finished" and m.home_score is not None and m.away_score is not None]
    finished.sort(key=lambda m: m.date)
    forms: Dict[str, List[Literal["W", "D", "L"]]] = {}

    for m in finished:
        hs, as_ = m.home_score or 0, m.away_score or 0
        if hs > as_:
            h_res, a_res = "W", "L"
        elif hs < as_:
            h_res, a_res = "L", "W"
        else:
            h_res, a_res = "D", "D"

        forms.setdefault(m.home_team_id, []).append(h_res)  # type: ignore[arg-type]
        forms.setdefault(m.away_team_id, []).append(a_res)  # type: ignore[arg-type]

    return {tid: seq[-5:] for tid, seq in forms.items()}


class LeagueService:
    def list_leagues(self) -> List[LeagueInfo]:
        return [
            LeagueInfo(
                code=cfg.code,
                name=cfg.name,
                country=cfg.country,
                short_code=cfg.short_code,
            )
            for cfg in LEAGUES.values()
        ]

    async def get_standings(
        self,
        db: Session,
        league_code: str,
        split: Literal["overall", "home", "away"] = "overall",
        force_refresh: bool = False,
    ) -> ApiEnvelope[StandingsPayload]:
        if league_code not in LEAGUES:
            raise ValueError(f"Desteklenmeyen lig kodu: {league_code}")

        cfg = LEAGUES[league_code]

        async def _fetch_bundle() -> Tuple[Dict[str, Any], str]:
            standings_raw = await espn_client.fetch_standings(cfg.espn_slug)
            try:
                scoreboard_raw = await espn_client.fetch_scoreboard(cfg.espn_slug, days_back=21, days_ahead=14)
            except Exception as exc:
                logger.info("Scoreboard atlandı (%s): %s", league_code, exc)
                scoreboard_raw = {"events": []}
            return {"standings": standings_raw, "scoreboard": scoreboard_raw}, "espn_public_api"

        cache_res = await cache_manager.get_or_fetch(
            db=db,
            cache_key=f"standings:{league_code}",
            category="standings",
            ttl_seconds=CACHE_TTL["standings"],
            fetcher=_fetch_bundle,
            force_refresh=force_refresh,
        )

        raw_standings = cache_res.data.get("standings", {})
        raw_events = cache_res.data.get("scoreboard", {}).get("events", [])
        all_matches = parse_espn_events(raw_events, league_code)
        form_map = _build_form_from_events(all_matches)
        upcoming = [m for m in all_matches if m.status in ("scheduled", "live")][:12]

        # ESPN puan durumu girdilerini topla
        entries: List[Dict[str, Any]] = []
        children = raw_standings.get("children") or []
        if children:
            for child in children:
                entries.extend((child.get("standings") or {}).get("entries") or [])
        else:
            entries = (raw_standings.get("standings") or {}).get("entries") or []

        rows: List[StandingRow] = []
        for idx, entry in enumerate(entries, start=1):
            team = entry.get("team") or {}
            tid = str(team.get("id", ""))
            logos = team.get("logos") or []
            crest = logos[0].get("href", "") if logos else ""
            smap = _stat_map(entry.get("stats") or [])

            def _num(key: str, default: int = 0) -> int:
                item = smap.get(key)
                if not item:
                    return default
                try:
                    return int(float(item.get("value", default)))
                except (TypeError, ValueError):
                    return default

            overall_played = _num("gamesPlayed")
            overall_w = _num("wins")
            overall_d = _num("ties")
            overall_l = _num("losses")
            overall_gf = _num("pointsFor")
            overall_ga = _num("pointsAgainst")
            overall_pts = _num("points")
            rank = _num("rank", idx)

            rows.append(
                StandingRow(
                    rank=rank,
                    team_id=tid,
                    team_name=team.get("displayName") or team.get("name") or "",
                    short_name=team.get("abbreviation") or team.get("shortDisplayName") or "",
                    crest_url=crest,
                    played=overall_played,
                    won=overall_w,
                    drawn=overall_d,
                    lost=overall_l,
                    goals_for=overall_gf,
                    goals_against=overall_ga,
                    goal_diff=overall_gf - overall_ga,
                    points=overall_pts,
                    form=form_map.get(tid, []),
                )
            )

        rows.sort(key=lambda r: r.rank)

        # Lig hattı renk etiketlerini uygula
        for r in rows:
            z_type, z_label = _zone_for_rank(cfg, r.rank)
            r.zone = z_type  # type: ignore[assignment]
            r.zone_label = z_label

        payload = StandingsPayload(
            league=LeagueInfo(
                code=cfg.code,
                name=cfg.name,
                country=cfg.country,
                short_code=cfg.short_code,
            ),
            split="overall",
            rows=rows,
            upcoming_matches=upcoming,
        )

        return ApiEnvelope(
            data=payload,
            meta=MetaInfo(
                last_updated=cache_res.last_updated,
                is_stale=cache_res.is_stale,
                source=cache_res.source,
                stale_reason=cache_res.stale_reason,
            ),
        )


league_service = LeagueService()