"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { formatMatchDate } from "@/lib/formatters";
import { TeamHeader } from "@/components/team/TeamHeader";
import { GoalTimingChart } from "@/components/team/GoalTimingChart";
import { AgeValueScatter } from "@/components/team/AgeValueScatter";
import { SquadTable } from "@/components/team/SquadTable";
import { ErrorPanel, TableSkeleton, TeamCrest } from "@/components/ui/DataStates";
import type { MetaInfo, TeamAnalyticsPayload, TeamOverview } from "@/types";

function TeamDetailContent() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const teamId = params.id;
  const leagueCode = searchParams.get("league") || "tur.1";

  const [overview, setOverview] = useState<TeamOverview | null>(null);
  const [analytics, setAnalytics] = useState<TeamAnalyticsPayload | null>(null);
  const [meta, setMeta] = useState<MetaInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(
    async (forceRefresh = false) => {
      if (forceRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        const [ovRes, anRes] = await Promise.all([
          api.getTeamOverview(teamId, leagueCode, forceRefresh),
          api.getTeamAnalytics(teamId, leagueCode, forceRefresh),
        ]);
        setOverview(ovRes.data);
        setAnalytics(anRes.data);
        setMeta(ovRes.meta);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Takım analitiği yüklenemedi.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [teamId, leagueCode]
  );

  useEffect(() => {
    void loadAll(false);
  }, [loadAll]);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-24 animate-pulse rounded border border-border bg-surface" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-20 animate-pulse rounded border border-border bg-surface" />
          ))}
        </div>
        <TableSkeleton rows={8} />
      </div>
    );
  }

  if (error || !overview) {
    return <ErrorPanel message={error || "Takım bulunamadı."} onRetry={() => void loadAll(true)} />;
  }

  const st = overview.stats;
  const kpiCards = [
    {
      label: "Gol (Atılan / Yenilen)",
      value: `${st.goals_for} : ${st.goals_against}`,
      sub: `${st.goals_per_match.toFixed(2)} / maç`,
    },
    {
      label: "Maç Başı Şut",
      value: st.shots_per_match.toFixed(1),
      sub: `İsabetli: ${st.shots_on_target_per_match.toFixed(1)}`,
    },
    {
      label: "Maç Başı Korner",
      value: st.corners_per_match.toFixed(1),
      sub: `${st.matches_analyzed} maç ort.`,
    },
    {
      label: "Topla Oynama",
      value: `%${st.possession_avg.toFixed(1)}`,
      sub: "Ortalama hakimiyet",
    },
    {
      label: "Kartlar (Sarı / Kırmızı)",
      value: `${st.yellow_cards} / ${st.red_cards}`,
      sub: "Analiz edilen son maçlar",
    },
    {
      label: "Sözleşme Alarmı",
      value: String(analytics?.expiring_contracts.length ?? 0),
      sub: "12 ay içinde biten",
    },
  ];

  return (
    <div className="space-y-5">
      <TeamHeader
        team={overview}
        meta={meta}
        refreshing={refreshing}
        onRefresh={() => void loadAll(true)}
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {kpiCards.map((kpi) => (
          <div key={kpi.label} className="rounded border border-border bg-surface px-3.5 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">
              {kpi.label}
            </p>
            <p className="num-cell mt-1 text-lg font-semibold text-text-primary">{kpi.value}</p>
            <p className="num-cell mt-0.5 text-[11px] text-text-muted">{kpi.sub}</p>
          </div>
        ))}
      </div>

      {analytics && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <GoalTimingChart data={analytics.goal_timing} />
          <AgeValueScatter data={analytics.age_value_scatter} />
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="overflow-hidden rounded border border-border bg-surface">
          <div className="border-b border-border bg-[#111417] px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
            Son Maç Sonuçları
          </div>
          {overview.recent_matches.length === 0 ? (
            <p className="px-4 py-6 text-center text-xs text-text-muted">Sonuç bulunamadı.</p>
          ) : (
            <div className="divide-y divide-border">
              {overview.recent_matches.map((m) => (
                <div
                  key={m.match_id}
                  className="flex items-center justify-between gap-2 px-4 py-2.5 text-xs"
                >
                  <span className="num-cell w-24 shrink-0 text-[11px] text-text-muted">
                    {formatMatchDate(m.date)}
                  </span>
                  <div className="flex min-w-0 flex-1 items-center justify-end gap-2">
                    <span className="truncate text-right font-medium text-text-primary">
                      {m.home_short_name || m.home_team_name}
                    </span>
                    <TeamCrest src={m.home_crest} alt={m.home_team_name} size={15} />
                  </div>
                  <span className="num-cell shrink-0 rounded-sm border border-border bg-canvas px-2 py-0.5 font-semibold text-text-primary">
                    {m.home_score ?? "-"} : {m.away_score ?? "-"}
                  </span>
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <TeamCrest src={m.away_crest} alt={m.away_team_name} size={15} />
                    <span className="truncate font-medium text-text-primary">
                      {m.away_short_name || m.away_team_name}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="overflow-hidden rounded border border-border bg-surface">
          <div className="border-b border-border bg-[#111417] px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
            Yaklaşan Fikstür
          </div>
          {overview.upcoming_matches.length === 0 ? (
            <p className="px-4 py-6 text-center text-xs text-text-muted">
              Yaklaşan maç bulunamadı.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {overview.upcoming_matches.map((m) => (
                <div
                  key={m.match_id}
                  className="flex items-center justify-between gap-2 px-4 py-2.5 text-xs"
                >
                  <span className="num-cell w-28 shrink-0 text-[11px] text-text-muted">
                    {formatMatchDate(m.date)}
                  </span>
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <TeamCrest src={m.home_crest} alt={m.home_team_name} size={15} />
                    <span className="truncate font-medium text-text-primary">
                      {m.home_team_name}
                    </span>
                    <span className="text-text-muted">–</span>
                    <TeamCrest src={m.away_crest} alt={m.away_team_name} size={15} />
                    <span className="truncate font-medium text-text-primary">
                      {m.away_team_name}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {analytics && (
        <SquadTable
          squad={analytics.squad}
          expiringContracts={analytics.expiring_contracts}
          totalValueEur={analytics.total_squad_value_eur}
        />
      )}
    </div>
  );
}

export default function TeamDetailPage() {
  return (
    <Suspense fallback={<TableSkeleton rows={10} />}>
      <TeamDetailContent />
    </Suspense>
  );
}
