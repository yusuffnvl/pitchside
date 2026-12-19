"use client";

import React, { useState } from "react";
import { AlertTriangle } from "lucide-react";
import { formatEuro } from "@/lib/formatters";
import type { SquadPlayer } from "@/types";

interface SquadTableProps {
  squad: SquadPlayer[];
  expiringContracts: SquadPlayer[];
  totalValueEur: number;
}

export function SquadTable({ squad, expiringContracts, totalValueEur }: SquadTableProps) {
  const [tab, setTab] = useState<"all" | "expiring">("all");
  const rows = tab === "all" ? squad : expiringContracts;

  return (
    <div className="overflow-hidden rounded border border-border bg-surface">
      <div className="flex flex-col gap-2 border-b border-border bg-[#111417] px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded border border-border bg-canvas p-0.5">
          <button
            type="button"
            onClick={() => setTab("all")}
            className={`rounded-sm px-2.5 py-1 text-xs font-medium transition-colors ${
              tab === "all"
                ? "bg-surface-hover text-text-primary"
                : "text-text-muted hover:text-text-secondary"
            }`}
          >
            Tüm Kadro <span className="num-cell ml-1 text-[10px]">({squad.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("expiring")}
            className={`inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1 text-xs font-medium transition-colors ${
              tab === "expiring"
                ? "bg-amber-500/15 text-amber-300"
                : "text-text-muted hover:text-text-secondary"
            }`}
          >
            <AlertTriangle className="h-3 w-3 text-amber-400" />
            Sözleşmesi Bitenler (&lt;1 Yıl)
            <span className="num-cell text-[10px]">({expiringContracts.length})</span>
          </button>
        </div>

        <div className="text-xs text-text-muted">
          Toplam Kadro Değeri:{" "}
          <span className="num-cell font-semibold text-text-primary">
            {formatEuro(totalValueEur)}
          </span>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="px-4 py-8 text-center text-xs text-text-muted">
          {tab === "expiring"
            ? "12 ay içinde sözleşmesi biten oyuncu kaydı bulunmuyor."
            : "Kadro listesi alınamadı."}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-border text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                <th className="w-12 py-2 pl-4 pr-2">#</th>
                <th className="py-2 pr-4">Oyuncu</th>
                <th className="py-2 pr-4">Pozisyon</th>
                <th className="w-16 px-2 py-2 text-right">Yaş</th>
                <th className="px-3 py-2 text-right">Piyasa Değeri</th>
                <th className="py-2 pl-3 pr-4 text-right">Sözleşme Bitiş</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-xs">
              {rows.map((p) => (
                <tr key={p.player_id} className="transition-colors hover:bg-surface-hover">
                  <td className="num-cell py-2 pl-4 pr-2 text-text-muted">{p.jersey || "—"}</td>
                  <td className="py-2 pr-4 font-medium text-text-primary">
                    {p.name}
                    {p.nationality && (
                      <span className="ml-2 text-[10px] font-normal text-text-muted">
                        {p.nationality}
                      </span>
                    )}
                  </td>
                  <td className="py-2 pr-4 text-text-secondary">{p.position}</td>
                  <td className="num-cell px-2 py-2 text-right text-text-secondary">{p.age}</td>
                  <td className="num-cell px-3 py-2 text-right font-medium text-text-primary">
                    {formatEuro(p.market_value_eur)}
                  </td>
                  <td className="num-cell py-2 pl-3 pr-4 text-right">
                    <span
                      className={
                        p.expiring_soon
                          ? "rounded-sm border border-amber-500/40 bg-amber-500/10 px-1.5 py-0.5 text-[11px] text-amber-300"
                          : "text-text-secondary"
                      }
                    >
                      {p.contract_until}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
