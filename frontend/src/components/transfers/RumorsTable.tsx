"use client";

import React from "react";
import { ArrowRight, ExternalLink } from "lucide-react";
import { formatEuro, LEAGUE_LABELS } from "@/lib/formatters";
import type { TransferRumorItem } from "@/types";

export function RumorsTable({ rumors }: { rumors: TransferRumorItem[] }) {
  return (
    <div className="overflow-hidden rounded border border-border bg-surface">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-border bg-[#111417] text-[11px] font-semibold uppercase tracking-wider text-text-muted">
              <th className="py-2.5 pl-4 pr-3">Oyuncu / Pozisyon</th>
              <th className="w-12 px-2 py-2.5 text-right">Yaş</th>
              <th className="px-3 py-2.5">Mevcut Kulüp → Hedef Kulüp</th>
              <th className="hidden px-3 py-2.5 md:table-cell">Lig</th>
              <th className="px-3 py-2.5 text-right">Piyasa Değeri</th>
              <th className="hidden px-3 py-2.5 text-right lg:table-cell">Sözleşme</th>
              <th className="w-36 py-2.5 pl-3 pr-4">Olasılık</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-xs">
            {rumors.map((r) => {
              const highProb = r.probability_pct >= 50;
              return (
                <tr key={r.id} className="transition-colors hover:bg-surface-hover">
                  <td className="py-2.5 pl-4 pr-3">
                    <div className="flex items-center gap-2">
                      <div>
                        <p className="font-medium text-text-primary">{r.player_name}</p>
                        <p className="text-[11px] text-text-muted">{r.position}</p>
                      </div>
                      {r.rumor_url && (
                        <a
                          href={r.rumor_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Transfermarkt kaynağı"
                          className="text-text-muted hover:text-pitch"
                        >
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </td>

                  <td className="num-cell px-2 py-2.5 text-right text-text-secondary">
                    {r.age || "—"}
                  </td>

                  <td className="px-3 py-2.5">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="text-text-secondary">{r.current_club}</span>
                      <ArrowRight className="h-3 w-3 shrink-0 text-text-muted" />
                      <span className="font-medium text-text-primary">{r.target_club}</span>
                      {r.direction !== "neutral" && (
                        <span
                          className={`rounded-sm border px-1 py-0.5 text-[9px] font-semibold uppercase ${
                            r.direction === "in"
                              ? "border-pitch/40 bg-pitch/10 text-pitch"
                              : "border-[#EF4444]/40 bg-[#EF4444]/10 text-[#F87171]"
                          }`}
                        >
                          {r.direction === "in" ? "GELEN" : "GİDEN"}
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="hidden px-3 py-2.5 text-[11px] text-text-muted md:table-cell">
                    {LEAGUE_LABELS[r.league_code] || "Diğer"}
                  </td>

                  <td className="num-cell px-3 py-2.5 text-right font-medium text-text-primary">
                    {formatEuro(r.market_value_eur)}
                  </td>

                  <td className="num-cell hidden px-3 py-2.5 text-right text-text-secondary lg:table-cell">
                    {r.contract_until}
                  </td>

                  <td className="py-2.5 pl-3 pr-4">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-sm bg-[#262B31]">
                        <div
                          className={`h-full transition-all ${highProb ? "bg-pitch" : "bg-text-muted"}`}
                          style={{ width: `${Math.min(100, Math.max(4, r.probability_pct))}%` }}
                        />
                      </div>
                      <span
                        className={`num-cell w-9 text-right text-[11px] font-semibold ${
                          highProb ? "text-pitch" : "text-text-secondary"
                        }`}
                      >
                        %{r.probability_pct}
                      </span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
