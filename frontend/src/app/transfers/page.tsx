"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { api } from "@/lib/api";
import { RumorsTable } from "@/components/transfers/RumorsTable";
import { FreshnessBadge } from "@/components/ui/FreshnessBadge";
import { EmptyPanel, ErrorPanel, TableSkeleton } from "@/components/ui/DataStates";
import type { MetaInfo, TransferRumorItem } from "@/types";

const LEAGUE_OPTIONS = [
  { code: "all", label: "Tüm Ligler" },
  { code: "tur.1", label: "Süper Lig" },
  { code: "eng.1", label: "Premier League" },
  { code: "esp.1", label: "La Liga" },
  { code: "ita.1", label: "Serie A" },
  { code: "ger.1", label: "Bundesliga" },
  { code: "fra.1", label: "Ligue 1" },
];

function TransfersContent() {
  const searchParams = useSearchParams();
  const initialTeam = searchParams.get("team") || "";

  const [league, setLeague] = useState("all");
  const [team, setTeam] = useState(initialTeam);
  const [direction, setDirection] = useState<"all" | "in" | "out">("all");
  const [highProbOnly, setHighProbOnly] = useState(false);

  const [rumors, setRumors] = useState<TransferRumorItem[]>([]);
  const [meta, setMeta] = useState<MetaInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadRumors = useCallback(
    async (forceRefresh = false) => {
      if (forceRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        const res = await api.getTransferRumors({
          league,
          team,
          direction,
          minProb: highProbOnly ? 50 : 0,
          refresh: forceRefresh,
        });
        setRumors(res.data.rumors);
        setMeta(res.meta);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Transfer söylentileri yüklenemedi.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [league, team, direction, highProbOnly]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadRumors(false);
    }, 180);
    return () => clearTimeout(timer);
  }, [loadRumors]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-text-primary">
            Transfer Söylentileri Merkezi
          </h2>
          <p className="mt-0.5 text-xs text-text-muted">
            Transfermarkt kaynaklı piyasa değeri, sözleşme ve gerçekleşme olasılığı takibi (2 saat
            lokal SWR önbellek).
          </p>
        </div>

        <FreshnessBadge
          meta={meta}
          refreshing={refreshing}
          onRefresh={() => void loadRumors(true)}
        />
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded border border-border bg-surface p-3">
        <select
          value={league}
          onChange={(e) => setLeague(e.target.value)}
          className="rounded border border-border bg-canvas px-2.5 py-1.5 text-xs text-text-primary focus:border-pitch focus:outline-none"
        >
          {LEAGUE_OPTIONS.map((opt) => (
            <option key={opt.code} value={opt.code}>
              {opt.label}
            </option>
          ))}
        </select>

        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-text-muted" />
          <input
            type="text"
            value={team}
            onChange={(e) => setTeam(e.target.value)}
            placeholder="Kulüp adına göre filtrele (ör. Galatasaray, Arsenal)..."
            className="w-full rounded border border-border bg-canvas py-1.5 pl-8 pr-3 text-xs text-text-primary placeholder:text-text-muted focus:border-pitch focus:outline-none"
          />
        </div>

        <div className="inline-flex rounded border border-border bg-canvas p-0.5">
          {[
            { id: "all", label: "Tümü" },
            { id: "in", label: "Gelenler" },
            { id: "out", label: "Gidenler" },
          ].map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setDirection(d.id as "all" | "in" | "out")}
              className={`rounded-sm px-2.5 py-1 text-xs font-medium transition-colors ${
                direction === d.id
                  ? "bg-surface-hover text-text-primary"
                  : "text-text-muted hover:text-text-secondary"
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setHighProbOnly((p) => !p)}
          className={`inline-flex items-center gap-2 rounded border px-3 py-1.5 text-xs font-medium transition-colors ${
            highProbOnly
              ? "border-pitch/50 bg-pitch/15 text-pitch"
              : "border-border bg-canvas text-text-secondary hover:text-text-primary"
          }`}
        >
          <span className={`h-2 w-2 rounded-full ${highProbOnly ? "bg-pitch" : "bg-text-muted"}`} />
          Yalnızca %50+ Olasılık
        </button>
      </div>

      {meta?.is_stale && meta.stale_reason && (
        <div className="rounded border border-amber-500/30 bg-amber-500/5 px-3.5 py-2 text-xs text-amber-200">
          {meta.stale_reason}
        </div>
      )}

      {error && <ErrorPanel message={error} onRetry={() => void loadRumors(true)} />}

      {loading ? (
        <TableSkeleton rows={10} />
      ) : rumors.length > 0 ? (
        <RumorsTable rumors={rumors} />
      ) : !error ? (
        <EmptyPanel
          title="Filtrelere uyan transfer söylentisi yok"
          subtitle="Kulüp adını temizleyin veya %50+ olasılık filtresini kapatarak tüm söylentileri görüntüleyin."
        />
      ) : null}
    </div>
  );
}

export default function TransfersPage() {
  return (
    <Suspense fallback={<TableSkeleton rows={10} />}>
      <TransfersContent />
    </Suspense>
  );
}
