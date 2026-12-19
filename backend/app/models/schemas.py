"""
FastAPI istek/yanıt veri sözleşmeleri (Pydantic v2).
"""

from typing import Generic, List, Literal, Optional, TypeVar

from pydantic import BaseModel, Field

T = TypeVar("T")


class MetaInfo(BaseModel):
    last_updated: str
    is_stale: bool = False
    source: str
    stale_reason: Optional[str] = None


class ApiEnvelope(BaseModel, Generic[T]):
    data: T
    meta: MetaInfo


class LeagueInfo(BaseModel):
    code: str
    name: str
    country: str
    short_code: str


class StandingRow(BaseModel):
    rank: int
    team_id: str
    team_name: str
    short_name: str
    crest_url: str = ""
    played: int
    won: int
    drawn: int
    lost: int
    goals_for: int
    goals_against: int
    goal_diff: int
    points: int
    form: List[Literal["W", "D", "L"]] = Field(default_factory=list)
    zone: Optional[Literal["ucl", "uel", "relegation"]] = None
    zone_label: Optional[str] = None


class MatchSummary(BaseModel):
    match_id: str
    league_code: str
    date: str
    status: Literal["scheduled", "live", "finished"]
    status_detail: str = ""
    home_team_id: str
    home_team_name: str
    home_short_name: str
    home_crest: str = ""
    home_score: Optional[int] = None
    away_team_id: str
    away_team_name: str
    away_short_name: str
    away_crest: str = ""
    away_score: Optional[int] = None
    venue: str = ""


class StandingsPayload(BaseModel):
    league: LeagueInfo
    split: Literal["overall", "home", "away"]
    rows: List[StandingRow]
    upcoming_matches: List[MatchSummary] = Field(default_factory=list)


class TeamStatsSummary(BaseModel):
    matches_analyzed: int = 0
    goals_for: int = 0
    goals_against: int = 0
    goals_per_match: float = 0.0
    conceded_per_match: float = 0.0
    shots_per_match: float = 0.0
    shots_on_target_per_match: float = 0.0
    corners_per_match: float = 0.0
    yellow_cards: int = 0
    red_cards: int = 0
    possession_avg: float = 0.0


class GoalTimingBucket(BaseModel):
    interval: str
    scored: int
    conceded: int


class SquadPlayer(BaseModel):
    player_id: str
    name: str
    position: str
    age: int
    jersey: str = ""
    nationality: str = ""
    market_value_eur: int = 0
    contract_until: str = "Bilinmiyor"
    expiring_soon: bool = False


class AgeValuePoint(BaseModel):
    name: str
    position: str
    age: int
    market_value_m: float


class TeamOverview(BaseModel):
    team_id: str
    league_code: str
    name: str
    short_name: str
    crest_url: str = ""
    venue: str = ""
    rank: Optional[int] = None
    points: Optional[int] = None
    record_summary: str = ""
    form: List[Literal["W", "D", "L"]] = Field(default_factory=list)
    stats: TeamStatsSummary
    recent_matches: List[MatchSummary]
    upcoming_matches: List[MatchSummary]


class TeamAnalyticsPayload(BaseModel):
    team_id: str
    team_name: str
    goal_timing: List[GoalTimingBucket]
    age_value_scatter: List[AgeValuePoint]
    squad: List[SquadPlayer]
    expiring_contracts: List[SquadPlayer]
    total_squad_value_eur: int = 0


class TeamFormSummary(BaseModel):
    team_id: str
    name: str
    short_name: str
    crest_url: str = ""
    form: List[Literal["W", "D", "L"]] = Field(default_factory=list)
    avg_goals_for: float = 0.0
    avg_goals_against: float = 0.0
    venue_label: str = ""


class H2HMatch(BaseModel):
    date: str
    home_team: str
    away_team: str
    home_score: int
    away_score: int
    competition: str = ""


class H2HPayload(BaseModel):
    match: MatchSummary
    home_summary: TeamFormSummary
    away_summary: TeamFormSummary
    head_to_head: List[H2HMatch]


class TransferRumorItem(BaseModel):
    id: str
    player_name: str
    position: str
    age: int
    market_value_eur: int
    contract_until: str
    current_club: str
    target_club: str
    league_code: str
    probability_pct: int
    direction: Literal["in", "out", "neutral"] = "neutral"
    rumor_url: str = ""
    updated_at: str


class TransferRumorsPayload(BaseModel):
    total: int
    rumors: List[TransferRumorItem]


class NewsItem(BaseModel):
    guid: str
    title: str
    summary: str
    source_name: str
    lang: str
    url: str
    published_at: str
    matched_favorites: List[str] = Field(default_factory=list)


class NewsPayload(BaseModel):
    total: int
    sources: List[str]
    articles: List[NewsItem]


class FavoriteTeamCreate(BaseModel):
    team_id: str
    league_code: str
    name: str
    short_name: str
    crest_url: str = ""


class FavoriteTeamItem(BaseModel):
    id: int
    team_id: str
    league_code: str
    name: str
    short_name: str
    crest_url: str = ""
    created_at: str


class SearchResultItem(BaseModel):
    kind: Literal["league", "team", "player"]
    id: str
    title: str
    subtitle: str
    href: str
    badge: str = ""


class SearchPayload(BaseModel):
    query: str
    results: List[SearchResultItem]
