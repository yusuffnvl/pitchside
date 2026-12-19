import type {
  ApiEnvelope,
  FavoriteTeamItem,
  H2HPayload,
  LeagueInfo,
  NewsPayload,
  SearchPayload,
  StandingsPayload,
  StandingsSplit,
  TeamAnalyticsPayload,
  TeamOverview,
  TransferRumorsPayload,
} from "@/types";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://localhost:8000";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
    cache: "no-store",
  });

  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const errBody = await res.json();
      if (errBody?.detail) detail = String(errBody.detail);
    } catch {
      // JSON gövdesi yoksa durum kodu kullanılır
    }
    throw new Error(detail);
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export const api = {
  getLeagues: () => request<LeagueInfo[]>("/api/leagues"),

  getStandings: (leagueCode: string, split: StandingsSplit = "overall", refresh = false) =>
    request<ApiEnvelope<StandingsPayload>>(
      `/api/standings/${encodeURIComponent(leagueCode)}?split=${split}&refresh=${refresh}`
    ),

  getTeamOverview: (teamId: string, leagueCode: string, refresh = false) =>
    request<ApiEnvelope<TeamOverview>>(
      `/api/teams/${encodeURIComponent(teamId)}?league=${encodeURIComponent(leagueCode)}&refresh=${refresh}`
    ),

  getTeamAnalytics: (teamId: string, leagueCode: string, refresh = false) =>
    request<ApiEnvelope<TeamAnalyticsPayload>>(
      `/api/teams/${encodeURIComponent(teamId)}/analytics?league=${encodeURIComponent(leagueCode)}&refresh=${refresh}`
    ),

  getMatchH2H: (matchId: string, leagueCode: string) =>
    request<ApiEnvelope<H2HPayload>>(
      `/api/matches/${encodeURIComponent(matchId)}/h2h?league=${encodeURIComponent(leagueCode)}`
    ),

  getTransferRumors: (params: {
    league?: string;
    team?: string;
    direction?: "all" | "in" | "out";
    minProb?: number;
    refresh?: boolean;
  }) => {
    const qs = new URLSearchParams();
    if (params.league && params.league !== "all") qs.set("league", params.league);
    if (params.team?.trim()) qs.set("team", params.team.trim());
    if (params.direction && params.direction !== "all") qs.set("direction", params.direction);
    if (params.minProb && params.minProb > 0) qs.set("min_prob", String(params.minProb));
    if (params.refresh) qs.set("refresh", "true");
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return request<ApiEnvelope<TransferRumorsPayload>>(`/api/transfers/rumors${suffix}`);
  },

  getNews: (params: { favoritesOnly?: boolean; source?: string; refresh?: boolean }) => {
    const qs = new URLSearchParams();
    if (params.favoritesOnly) qs.set("favorites_only", "true");
    if (params.source && params.source !== "all") qs.set("source", params.source);
    if (params.refresh) qs.set("refresh", "true");
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return request<ApiEnvelope<NewsPayload>>(`/api/news${suffix}`);
  },

  getFavorites: () => request<FavoriteTeamItem[]>("/api/favorites"),

  addFavorite: (payload: {
    team_id: string;
    league_code: string;
    name: string;
    short_name: string;
    crest_url: string;
  }) =>
    request<FavoriteTeamItem>("/api/favorites", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  removeFavorite: (leagueCode: string, teamId: string) =>
    request<void>(
      `/api/favorites/${encodeURIComponent(leagueCode)}/${encodeURIComponent(teamId)}`,
      { method: "DELETE" }
    ),

  search: (query: string) =>
    request<ApiEnvelope<SearchPayload>>(`/api/search?q=${encodeURIComponent(query)}`),
};
