"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Calendar, ChevronRight } from "lucide-react";
import { api } from "@/lib/api";
import { formatMatchDate } from "@/lib/formatters";
import { StandingsTable } from "@/components/standings/StandingsTable";
import { H2HDrawer } from "@/components/standings/H2HDrawer";
import { FreshnessBadge } from "@/components/ui/FreshnessBadge";
import { EmptyPanel, ErrorPanel, TableSkeleton, TeamCrest } from "@/components/ui/DataStates";
import type { MatchSummary, MetaInfo, StandingsPayload } from "@/types";

export function LeagueView({ leagueCode }: { leagueCode: string }) {
  const [payload, setPayload] = useState<StandingsPayload | null>(null);
  const [meta, setMeta] = useState<MetaInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedMatch, setSelectedMatch] = useState<MatchSummary | null>(null);

  const loadData = useCallback(
    async (forceRefresh = false) => {
      if (forceRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        const res = await api.getStandings(leagueCode, "overall", forceRefresh);
        setPayload(res.data);
        setMeta(res.meta);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Veri alınamadı.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [leagueCode]
  );

  useEffect(() => {
    void loadData(false);
  }, [loadData]);

  return (
    <div className="space-y-5">
      {/* Üst Başlık ve Yenileme Çubuğu */}
      <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-semibold tracking-tight text-text-primary">
              {payload?.league.name || "Puan Durumu"}
            </h2>
            {payload?.league.short_code && (
              <span className="num-cell rounded-sm border border-border bg-surface px-1.5 py-0.5 text-[11px] text-text-muted">
                {payload.league.short_code}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-text-muted">
            {payload?.league.country || "Sezon"} • Takım satırına tıklayarak detaylı analitik
            sayfasına geçebilirsiniz.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <FreshnessBadge
            meta={meta}
            refreshing={refreshing}
            onRefresh={() => void loadData(true)}
          />
        </div>
      </div>

      {error && <ErrorPanel message={error} onRetry={() => void loadData(true)} />}

      {/* Ana Izgara: Puan Durumu + Yaklaşan Maçlar (H2H) */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_320px]">
        <div>
          {loading ? (
            <TableSkeleton rows={14} />
          ) : payload && payload.rows.length > 0 ? (
            <StandingsTable leagueCode={leagueCode} rows={payload.rows} />
          ) : !error ? (
            <EmptyPanel
              title="Puan durumu verisi bulunamadı"
              subtitle="Seçili lig için sezon tablosu henüz yayınlanmamış olabilir."
            />
          ) : null}
        </div>

        {/* Sağ Panel: Yaklaşan Maçlar & H2H Karşılaştırması */}
        <section className="h-fit overflow-hidden rounded border border-border bg-surface">
          <div className="flex items-center justify-between border-b border-border bg-[#111417] px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <Calendar className="h-3.5 w-3.5 text-pitch" />
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
                Yaklaşan Maçlar (H2H)
              </h3>
            </div>
            <span className="num-cell text-[10px] text-text-muted">
              {payload?.upcoming_matches.length || 0}
            </span>
          </div>

          {loading ? (
            <div className="divide-y divide-border p-3 space-y-2.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-12 animate-pulse rounded-sm bg-[#262B31]/50" />
              ))}
            </div>
          ) : payload && payload.upcoming_matches.length > 0 ? (
            <div className="divide-y divide-border">
              {payload.upcoming_matches.map((m) => (
                <button
                  key={m.match_id}
                  type="button"
                  onClick={() => setSelectedMatch(m)}
                  className="group flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left transition-colors hover:bg-surface-hover"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between text-[10px] text-text-muted">
                      <span className="num-cell">{formatMatchDate(m.date)}</span>
                      {m.status === "live" && (
                        <span className="num-cell font-semibold text-pitch">CANLI</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs font-medium text-text-primary">
                      <TeamCrest src={m.home_crest} alt={m.home_team_name} size={14} />
                      <span className="truncate">{m.home_team_name}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs font-medium text-text-primary">
                      <TeamCrest src={m.away_crest} alt={m.away_team_name} size={14} />
                      <span className="truncate">{m.away_team_name}</span>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span className="rounded-sm border border-border bg-canvas px-1.5 py-0.5 text-[10px] font-medium text-text-secondary group-hover:border-pitch/50 group-hover:text-pitch">
                      H2H
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 text-text-muted group-hover:text-text-primary" />
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <p className="px-4 py-8 text-center text-xs text-text-muted">
              Önümüzdeki 14 gün için planlı maç bulunamadı.
            </p>
          )}
        </section>
      </div>

      <H2HDrawer match={selectedMatch} onClose={() => setSelectedMatch(null)} />
    </div>
  );
}