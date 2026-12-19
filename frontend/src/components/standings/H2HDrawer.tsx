"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { api } from "@/lib/api";
import { formatMatchDate, formatShortDate } from "@/lib/formatters";
import { FormBadges } from "@/components/ui/FormBadges";
import { ErrorPanel, TeamCrest } from "@/components/ui/DataStates";
import type { H2HPayload, MatchSummary } from "@/types";

interface H2HDrawerProps {
  match: MatchSummary | null;
  onClose: () => void;
}

export function H2HDrawer({ match, onClose }: H2HDrawerProps) {
  const [data, setData] = useState<H2HPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!match) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setData(null);

    api
      .getMatchH2H(match.match_id, match.league_code)
      .then((res) => {
        if (!cancelled) setData(res.data);
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [match]);

  if (!match) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-border bg-surface">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-pitch">
              Maç Önü Özeti • Head-to-Head
            </p>
            <p className="num-cell mt-0.5 text-xs text-text-muted">
              {formatMatchDate(match.date)} {match.venue ? `• ${match.venue}` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-text-muted hover:bg-surface-hover hover:text-text-primary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-4">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded border border-border bg-canvas p-3.5">
            <Link
              href={`/teams/${match.home_team_id}?league=${match.league_code}`}
              onClick={onClose}
              className="flex flex-col items-center gap-1.5 text-center hover:text-pitch"
            >
              <TeamCrest src={match.home_crest} alt={match.home_team_name} size={28} />
              <span className="text-xs font-semibold leading-tight">{match.home_team_name}</span>
              <span className="text-[10px] text-text-muted">İç Saha</span>
            </Link>

            <span className="num-cell text-xs font-semibold text-text-muted">VS</span>

            <Link
              href={`/teams/${match.away_team_id}?league=${match.league_code}`}
              onClick={onClose}
              className="flex flex-col items-center gap-1.5 text-center hover:text-pitch"
            >
              <TeamCrest src={match.away_crest} alt={match.away_team_name} size={28} />
              <span className="text-xs font-semibold leading-tight">{match.away_team_name}</span>
              <span className="text-[10px] text-text-muted">Dış Saha</span>
            </Link>
          </div>

          {loading && (
            <div className="space-y-2.5">
              <div className="h-20 animate-pulse rounded border border-border bg-canvas" />
              <div className="h-32 animate-pulse rounded border border-border bg-canvas" />
            </div>
          )}

          {error && <ErrorPanel message={error} />}

          {data && (
            <>
              <div className="rounded border border-border bg-canvas">
                <div className="border-b border-border px-3.5 py-2 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                  Son 5 Maç Formu ve Gol Ortalamaları
                </div>
                <div className="space-y-3 divide-y divide-border p-3.5">
                  {[data.home_summary, data.away_summary].map((side, idx) => (
                    <div key={side.team_id || idx} className={idx === 1 ? "pt-3" : ""}>
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-xs font-medium text-text-primary">
                          {side.name}
                          <span className="ml-1.5 text-[10px] text-text-muted">
                            ({side.venue_label})
                          </span>
                        </span>
                        <FormBadges form={side.form} />
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <div className="flex items-center justify-between rounded-sm border border-border bg-surface px-2.5 py-1.5">
                          <span className="text-text-muted">Atılan Ort.</span>
                          <span className="num-cell font-semibold text-pitch">
                            {side.avg_goals_for.toFixed(2)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between rounded-sm border border-border bg-surface px-2.5 py-1.5">
                          <span className="text-text-muted">Yenilen Ort.</span>
                          <span className="num-cell font-semibold text-text-primary">
                            {side.avg_goals_against.toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded border border-border bg-canvas">
                <div className="border-b border-border px-3.5 py-2 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                  Aralarındaki Son Karşılaşmalar
                </div>
                {data.head_to_head.length === 0 ? (
                  <p className="px-3.5 py-5 text-center text-xs text-text-muted">
                    Yakın dönem H2H kaydı bulunamadı.
                  </p>
                ) : (
                  <div className="divide-y divide-border">
                    {data.head_to_head.map((item, idx) => (
                      <div
                        key={`${item.date}-${idx}`}
                        className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-text-primary">
                            {item.home_team} – {item.away_team}
                          </p>
                          <p className="num-cell text-[10px] text-text-muted">
                            {formatShortDate(item.date)}
                            {item.competition ? ` • ${item.competition}` : ""}
                          </p>
                        </div>
                        <span className="num-cell shrink-0 rounded-sm border border-border bg-surface px-2 py-0.5 font-semibold text-text-primary">
                          {item.home_score} - {item.away_score}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
