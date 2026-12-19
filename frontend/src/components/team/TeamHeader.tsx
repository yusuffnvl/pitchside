"use client";

import React, { useState } from "react";
import { MapPin, Pin } from "lucide-react";
import { useFavorites } from "@/context/FavoritesContext";
import { FormBadges } from "@/components/ui/FormBadges";
import { FreshnessBadge } from "@/components/ui/FreshnessBadge";
import { TeamCrest } from "@/components/ui/DataStates";
import { LEAGUE_LABELS } from "@/lib/formatters";
import type { MetaInfo, TeamOverview } from "@/types";

interface TeamHeaderProps {
  team: TeamOverview;
  meta: MetaInfo | null;
  onRefresh: () => void;
  refreshing: boolean;
}

export function TeamHeader({ team, meta, onRefresh, refreshing }: TeamHeaderProps) {
  const { isFavorite, toggleFavorite } = useFavorites();
  const [pinBusy, setPinBusy] = useState(false);
  const pinned = isFavorite(team.league_code, team.team_id);

  const handleTogglePin = async () => {
    setPinBusy(true);
    try {
      await toggleFavorite({
        team_id: team.team_id,
        league_code: team.league_code,
        name: team.name,
        short_name: team.short_name || team.name.slice(0, 3).toUpperCase(),
        crest_url: team.crest_url,
      });
    } finally {
      setPinBusy(false);
    }
  };

  return (
    <div className="rounded border border-border bg-surface p-4 lg:p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded border border-border bg-canvas p-2">
            <TeamCrest src={team.crest_url} alt={team.name} size={40} />
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-semibold tracking-tight text-text-primary">{team.name}</h2>
              <span className="rounded-sm border border-border bg-canvas px-1.5 py-0.5 text-[11px] text-text-secondary">
                {LEAGUE_LABELS[team.league_code] || team.league_code}
              </span>
              {team.rank !== null && (
                <span className="num-cell rounded-sm border border-pitch/30 bg-pitch/10 px-1.5 py-0.5 text-[11px] font-semibold text-pitch">
                  #{team.rank} • {team.points} P
                </span>
              )}
            </div>

            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-text-muted">
              {team.venue && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {team.venue}
                </span>
              )}
              {team.record_summary && (
                <span className="num-cell text-text-secondary">{team.record_summary}</span>
              )}
              <div className="inline-flex items-center gap-1.5">
                <span>Form:</span>
                <FormBadges form={team.form} />
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={pinBusy}
            onClick={() => void handleTogglePin()}
            className={`inline-flex items-center gap-1.5 rounded border px-3 py-1.5 text-xs font-medium transition-colors ${
              pinned
                ? "border-pitch/50 bg-pitch/15 text-pitch hover:bg-pitch/20"
                : "border-border bg-canvas text-text-primary hover:bg-surface-hover"
            }`}
          >
            <Pin className="h-3.5 w-3.5" />
            {pinned ? "Favorilere Sabitlendi" : "Favoriye Sabitle"}
          </button>

          <FreshnessBadge meta={meta} onRefresh={onRefresh} refreshing={refreshing} />
        </div>
      </div>
    </div>
  );
}
