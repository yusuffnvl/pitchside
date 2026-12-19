"use client";

import React from "react";
import Link from "next/link";
import { FormBadges } from "@/components/ui/FormBadges";
import { TeamCrest } from "@/components/ui/DataStates";
import type { StandingRow } from "@/types";

interface StandingsTableProps {
  leagueCode: string;
  rows: StandingRow[];
}

const ZONE_BORDER: Record<string, string> = {
  ucl: "border-l-2 border-l-zone-ucl",
  uel: "border-l-2 border-l-zone-uel",
  relegation: "border-l-2 border-l-zone-rel",
};

export function StandingsTable({ leagueCode, rows }: StandingsTableProps) {
  return (
    <div className="overflow-hidden rounded border border-border bg-surface">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-border bg-[#111417] text-[11px] font-semibold uppercase tracking-wider text-text-muted">
              <th className="w-10 py-2.5 pl-3 pr-2 text-center">#</th>
              <th className="py-2.5 pr-4">Takım</th>
              <th className="w-11 px-2 py-2.5 text-right">O</th>
              <th className="w-11 px-2 py-2.5 text-right">G</th>
              <th className="w-11 px-2 py-2.5 text-right">B</th>
              <th className="w-11 px-2 py-2.5 text-right">M</th>
              <th className="hidden w-16 px-2 py-2.5 text-right sm:table-cell">A:Y</th>
              <th className="w-12 px-2 py-2.5 text-right">AV</th>
              <th className="w-12 px-2 py-2.5 text-right text-text-primary">P</th>
              <th className="hidden w-32 py-2.5 pl-3 pr-4 text-right md:table-cell">Son 5</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-xs">
            {rows.map((row) => {
              const zoneClass = row.zone ? ZONE_BORDER[row.zone] : "border-l-2 border-l-transparent";
              const gdColor =
                row.goal_diff > 0
                  ? "text-pitch"
                  : row.goal_diff < 0
                    ? "text-[#F87171]"
                    : "text-text-muted";

              return (
                <tr key={row.team_id} className={`transition-colors hover:bg-surface-hover ${zoneClass}`}>
                  <td
                    className="num-cell py-2 pl-3 pr-2 text-center text-[11px] text-text-secondary"
                    title={row.zone_label || undefined}
                  >
                    {row.rank}
                  </td>
                  <td className="py-2 pr-4">
                    <Link
                      href={`/teams/${row.team_id}?league=${leagueCode}`}
                      className="group flex items-center gap-2.5 font-medium text-text-primary"
                    >
                      <TeamCrest src={row.crest_url} alt={row.team_name} size={18} />
                      <span className="truncate transition-colors group-hover:text-pitch">
                        {row.team_name}
                      </span>
                    </Link>
                  </td>
                  <td className="num-cell px-2 py-2 text-right text-text-secondary">{row.played}</td>
                  <td className="num-cell px-2 py-2 text-right text-text-secondary">{row.won}</td>
                  <td className="num-cell px-2 py-2 text-right text-text-secondary">{row.drawn}</td>
                  <td className="num-cell px-2 py-2 text-right text-text-secondary">{row.lost}</td>
                  <td className="num-cell hidden px-2 py-2 text-right text-text-muted sm:table-cell">
                    {row.goals_for}:{row.goals_against}
                  </td>
                  <td className={`num-cell px-2 py-2 text-right font-medium ${gdColor}`}>
                    {row.goal_diff > 0 ? `+${row.goal_diff}` : row.goal_diff}
                  </td>
                  <td className="num-cell px-2 py-2 text-right font-semibold text-text-primary">
                    {row.points}
                  </td>
                  <td className="hidden py-2 pl-3 pr-4 text-right md:table-cell">
                    <FormBadges form={row.form} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-border bg-[#111417] px-4 py-2 text-[11px] text-text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-0.5 bg-zone-ucl" />
          Şampiyonlar Ligi / Üst Tur
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-0.5 bg-zone-uel" />
          Avrupa Ligi / Play-off
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-0.5 bg-zone-rel" />
          Küme Düşme / Eleme Hattı
        </span>
      </div>
    </div>
  );
}
