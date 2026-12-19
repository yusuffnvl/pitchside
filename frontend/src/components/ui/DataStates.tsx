"use client";

import React from "react";
import { AlertCircle, RefreshCw } from "lucide-react";

export function TableSkeleton({ rows = 10 }: { rows?: number }) {
  return (
    <div className="overflow-hidden rounded border border-border bg-surface">
      <div className="border-b border-border px-4 py-2.5">
        <div className="h-3 w-48 animate-pulse rounded-sm bg-[#262B31]" />
      </div>
      <div className="divide-y divide-border">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center justify-between px-4 py-2.5">
            <div className="flex items-center gap-3">
              <div className="h-3 w-5 animate-pulse rounded-sm bg-[#262B31]" />
              <div className="h-4 w-4 animate-pulse rounded-sm bg-[#262B31]" />
              <div className="h-3 w-36 animate-pulse rounded-sm bg-[#262B31]" />
            </div>
            <div className="flex items-center gap-4">
              <div className="h-3 w-8 animate-pulse rounded-sm bg-[#262B31]" />
              <div className="h-3 w-8 animate-pulse rounded-sm bg-[#262B31]" />
              <div className="h-3 w-12 animate-pulse rounded-sm bg-[#262B31]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ErrorPanel({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-start justify-between gap-3 rounded border border-[#EF4444]/40 bg-[#EF4444]/5 p-4 sm:flex-row sm:items-center">
      <div className="flex items-start gap-2.5">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F87171]" />
        <div>
          <p className="text-sm font-medium text-text-primary">Veri yüklenirken bir sorun oluştu</p>
          <p className="mt-0.5 text-xs text-text-secondary">{message}</p>
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 rounded border border-border bg-surface px-3 py-1.5 text-xs font-medium text-text-primary transition-colors hover:bg-surface-hover"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Tekrar Dene
        </button>
      )}
    </div>
  );
}

export function EmptyPanel({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="rounded border border-border bg-surface px-6 py-10 text-center">
      <p className="text-sm font-medium text-text-primary">{title}</p>
      <p className="mt-1 text-xs text-text-muted">{subtitle}</p>
    </div>
  );
}

export function TeamCrest({
  src,
  alt,
  size = 18,
}: {
  src?: string;
  alt: string;
  size?: number;
}) {
  const [failed, setFailed] = React.useState(false);
  const initials = alt
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] || "")
    .join("")
    .toUpperCase();

  if (!src || failed) {
    return (
      <span
        style={{ width: size, height: size }}
        className="num-cell inline-flex shrink-0 items-center justify-center rounded-sm border border-border bg-[#1A1E23] text-[9px] font-semibold text-text-secondary"
      >
        {initials || "FC"}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      width={size}
      height={size}
      loading="lazy"
      onError={() => setFailed(true)}
      className="shrink-0 object-contain"
      style={{ width: size, height: size }}
    />
  );
}
