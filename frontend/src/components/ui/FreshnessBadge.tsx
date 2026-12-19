"use client";

import React from "react";
import { AlertTriangle, Clock, RefreshCw } from "lucide-react";
import { formatRelativeTime } from "@/lib/formatters";
import type { MetaInfo } from "@/types";

interface FreshnessBadgeProps {
  meta?: MetaInfo | null;
  onRefresh?: () => void;
  refreshing?: boolean;
}

export function FreshnessBadge({ meta, onRefresh, refreshing = false }: FreshnessBadgeProps) {
  if (!meta) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div
        className={`inline-flex items-center gap-1.5 rounded border px-2 py-1 text-[11px] ${
          meta.is_stale
            ? "border-amber-500/40 bg-amber-500/10 text-amber-300"
            : "border-border bg-surface text-text-secondary"
        }`}
        title={meta.stale_reason || `Kaynak: ${meta.source}`}
      >
        {meta.is_stale ? (
          <AlertTriangle className="h-3 w-3 shrink-0 text-amber-400" />
        ) : (
          <Clock className="h-3 w-3 shrink-0 text-text-muted" />
        )}
        <span className="num-cell">
          Son güncelleme: {formatRelativeTime(meta.last_updated)}
        </span>
        {meta.is_stale && (
          <span className="border-l border-amber-500/30 pl-1.5 text-[10px] uppercase tracking-wider text-amber-200">
            Önbellek
          </span>
        )}
      </div>

      {onRefresh && (
        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 rounded border border-border bg-surface px-2.5 py-1 text-[11px] font-medium text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary disabled:opacity-50"
        >
          <RefreshCw className={`h-3 w-3 ${refreshing ? "animate-spin text-pitch" : ""}`} />
          <span>Yenile</span>
        </button>
      )}
    </div>
  );
}
