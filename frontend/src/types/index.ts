export interface MetaInfo {
  last_updated: string;
  is_stale: boolean;
  source: string;
  stale_reason?: string | null;
}

export interface ApiEnvelope<T> {
  data: T;
  meta: MetaInfo;
}

export type FormResult = "W" | "D" | "L";
export type StandingsSplit = "overall" | "home" | "away";

export interface LeagueInfo {
  code: string;
  name: string;
  country: string;
  short_code: string;
}

export interface StandingRow {
  rank: number;
  team_id: string;
  team_name: string;
  short_name: string;
  crest_url: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goals_for: number;
  goals_against: number;
  goal_diff: number;
  points: number;
  form: FormResult[];
  zone?: "ucl" | "uel" | "relegation" | null;
  zone_label?: string | null;
}

export interface MatchSummary {
  match_id: string;
  league_code: string;
  date: string;
  status: "scheduled" | "live" | "finished";
  status_detail: string;
  home_team_id: string;
  home_team_name: string;
  home_short_name: string;
  home_crest: string;
  home_score: number | null;
  away_team_id: string;
  away_team_name: string;
  away_short_name: string;
  away_crest: string;
  away_score: number | null;
  venue: string;
}

export interface StandingsPayload {
  league: LeagueInfo;
  split: StandingsSplit;
  rows: StandingRow[];
  upcoming_matches: MatchSummary[];
}

export interface TeamStatsSummary {
  matches_analyzed: number;
  goals_for: number;
  goals_against: number;
  goals_per_match: number;
  conceded_per_match: number;
  shots_per_match: number;
  shots_on_target_per_match: number;
  corners_per_match: number;
  yellow_cards: number;
  red_cards: number;
  possession_avg: number;
}

export interface GoalTimingBucket {
  interval: string;
  scored: number;
  conceded: number;
}

export interface SquadPlayer {
  player_id: string;
  name: string;
  position: string;
  age: number;
  jersey: string;
  nationality: string;
  market_value_eur: number;
  contract_until: string;
  expiring_soon: boolean;
}

export interface AgeValuePoint {
  name: string;
  position: string;
  age: number;
  market_value_m: number;
}

export interface TeamOverview {
  team_id: string;
  league_code: string;
  name: string;
  short_name: string;
  crest_url: string;
  venue: string;
  rank: number | null;
  points: number | null;
  record_summary: string;
  form: FormResult[];
  stats: TeamStatsSummary;
  recent_matches: MatchSummary[];
  upcoming_matches: MatchSummary[];
}

export interface TeamAnalyticsPayload {
  team_id: string;
  team_name: string;
  goal_timing: GoalTimingBucket[];
  age_value_scatter: AgeValuePoint[];
  squad: SquadPlayer[];
  expiring_contracts: SquadPlayer[];
  total_squad_value_eur: number;
}

export interface TeamFormSummary {
  team_id: string;
  name: string;
  short_name: string;
  crest_url: string;
  form: FormResult[];
  avg_goals_for: number;
  avg_goals_against: number;
  venue_label: string;
}

export interface H2HMatch {
  date: string;
  home_team: string;
  away_team: string;
  home_score: number;
  away_score: number;
  competition: string;
}

export interface H2HPayload {
  match: MatchSummary;
  home_summary: TeamFormSummary;
  away_summary: TeamFormSummary;
  head_to_head: H2HMatch[];
}

export interface TransferRumorItem {
  id: string;
  player_name: string;
  position: string;
  age: number;
  market_value_eur: number;
  contract_until: string;
  current_club: string;
  target_club: string;
  league_code: string;
  probability_pct: number;
  direction: "in" | "out" | "neutral";
  rumor_url: string;
  updated_at: string;
}

export interface TransferRumorsPayload {
  total: number;
  rumors: TransferRumorItem[];
}

export interface NewsItem {
  guid: string;
  title: string;
  summary: string;
  source_name: string;
  lang: string;
  url: string;
  published_at: string;
  matched_favorites: string[];
}

export interface NewsPayload {
  total: number;
  sources: string[];
  articles: NewsItem[];
}

export interface FavoriteTeamItem {
  id: number;
  team_id: string;
  league_code: string;
  name: string;
  short_name: string;
  crest_url: string;
  created_at: string;
}

export interface SearchResultItem {
  kind: "league" | "team" | "player";
  id: string;
  title: string;
  subtitle: string;
  href: string;
  badge: string;
}

export interface SearchPayload {
  query: string;
  results: SearchResultItem[];
}
