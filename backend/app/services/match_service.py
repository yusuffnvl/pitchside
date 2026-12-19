"""
Yaklaşan maçlar için Maç Önü Kısa Özet (Head-to-Head) servisi.
"""

from typing import Any, Dict, List, Literal, Tuple

from sqlalchemy.orm import Session

from app.core.config import CACHE_TTL, LEAGUES
from app.db.cache_manager import cache_manager
from app.models.schemas import (
    ApiEnvelope,
    H2HMatch,
    H2HPayload,
    MatchSummary,
    MetaInfo,
    TeamFormSummary,
)
from app.scrapers.espn_client import espn_client


def _parse_form_events(events: List[Dict[str, Any]], team_id: str) -> Tuple[List[Literal["W", "D", "L"]], float, float]:
    form: List[Literal["W", "D", "L"]] = []
    gf_total = 0
    ga_total = 0
    count = 0

    for ev in events[:5]:
        res = (ev.get("gameResult") or "").upper()
        if res in ("W", "D", "L"):
            form.append(res)  # type: ignore[arg-type]

        h_score = ev.get("homeTeamScore")
        a_score = ev.get("awayTeamScore")
        h_id = str(ev.get("homeTeamId", ""))
        try:
            hs, as_ = int(h_score), int(a_score)
            if h_id == team_id:
                gf_total += hs
                ga_total += as_
            else:
                gf_total += as_
                ga_total += hs
            count += 1
        except (TypeError, ValueError):
            pass

    avg_gf = round(gf_total / count, 2) if count else 0.0
    avg_ga = round(ga_total / count, 2) if count else 0.0
    return list(reversed(form)), avg_gf, avg_ga


class MatchService:
    async def get_match_h2h(
        self,
        db: Session,
        match_id: str,
        league_code: str = "tur.1",
        force_refresh: bool = False,
    ) -> ApiEnvelope[H2HPayload]:
        slug = LEAGUES[league_code].espn_slug if league_code in LEAGUES else "eng.1"

        async def _fetcher() -> Tuple[Dict[str, Any], str]:
            raw = await espn_client.fetch_match_summary(slug, match_id)
            return raw, "espn_match_summary"

        cache_res = await cache_manager.get_or_fetch(
            db=db,
            cache_key=f"match_h2h:{league_code}:{match_id}",
            category="match_h2h",
            ttl_seconds=CACHE_TTL["match_h2h"],
            fetcher=_fetcher,
            force_refresh=force_refresh,
        )

        raw = cache_res.data
        header = raw.get("header") or {}
        comp = (header.get("competitions") or [{}])[0]
        competitors = comp.get("competitors") or []
        home = next((c for c in competitors if c.get("homeAway") == "home"), {})
        away = next((c for c in competitors if c.get("homeAway") == "away"), {})

        h_team = home.get("team") or {}
        a_team = away.get("team") or {}
        h_id = str(h_team.get("id", ""))
        a_id = str(a_team.get("id", ""))

        def _logo(t: Dict[str, Any]) -> str:
            logos = t.get("logos") or []
            return logos[0].get("href", "") if logos else ""

        match = MatchSummary(
            match_id=match_id,
            league_code=league_code,
            date=comp.get("date") or "",
            status="scheduled",
            status_detail=((comp.get("status") or {}).get("type") or {}).get("shortDetail", ""),
            home_team_id=h_id,
            home_team_name=h_team.get("displayName", ""),
            home_short_name=h_team.get("abbreviation", ""),
            home_crest=_logo(h_team),
            away_team_id=a_id,
            away_team_name=a_team.get("displayName", ""),
            away_short_name=a_team.get("abbreviation", ""),
            away_crest=_logo(a_team),
            venue=((raw.get("gameInfo") or {}).get("venue") or {}).get("fullName", ""),
        )

        box_form = (raw.get("boxscore") or {}).get("form") or []
        h_form_events: List[Dict[str, Any]] = []
        a_form_events: List[Dict[str, Any]] = []
        for entry in box_form:
            tid = str((entry.get("team") or {}).get("id", ""))
            if tid == h_id:
                h_form_events = entry.get("events") or []
            elif tid == a_id:
                a_form_events = entry.get("events") or []

        hf, h_gf, h_ga = _parse_form_events(h_form_events, h_id)
        af, a_gf, a_ga = _parse_form_events(a_form_events, a_id)

        h2h_list: List[H2HMatch] = []
        for block in raw.get("headToHeadGames") or []:
            for ev in block.get("events") or []:
                try:
                    h2h_list.append(
                        H2HMatch(
                            date=ev.get("gameDate", ""),
                            home_team=ev.get("homeTeamName") or ev.get("homeTeam", ""),
                            away_team=ev.get("awayTeamName") or ev.get("awayTeam", ""),
                            home_score=int(ev.get("homeTeamScore", 0)),
                            away_score=int(ev.get("awayTeamScore", 0)),
                            competition=ev.get("leagueName", ""),
                        )
                    )
                except (TypeError, ValueError):
                    continue
            if h2h_list:
                break

        payload = H2HPayload(
            match=match,
            home_summary=TeamFormSummary(
                team_id=h_id,
                name=match.home_team_name,
                short_name=match.home_short_name,
                crest_url=match.home_crest,
                form=hf,
                avg_goals_for=h_gf,
                avg_goals_against=h_ga,
                venue_label="İç Saha",
            ),
            away_summary=TeamFormSummary(
                team_id=a_id,
                name=match.away_team_name,
                short_name=match.away_short_name,
                crest_url=match.away_crest,
                form=af,
                avg_goals_for=a_gf,
                avg_goals_against=a_ga,
                venue_label="Dış Saha",
            ),
            head_to_head=h2h_list[:6],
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


match_service = MatchService()
