"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Search, Shield, Trophy, User, X } from "lucide-react";
import { api } from "@/lib/api";
import type { SearchResultItem } from "@/types";

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await api.search(query);
        if (!cancelled) {
          setResults(res.data.results);
          setActiveIndex(0);
        }
      } catch {
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 150);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open, query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((prev) => (results.length ? (prev + 1) % results.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((prev) => (results.length ? (prev - 1 + results.length) % results.length : 0));
      } else if (e.key === "Enter" && results[activeIndex]) {
        e.preventDefault();
        router.push(results[activeIndex].href);
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, results, activeIndex, router, onClose]);

  if (!open) return null;

  const iconFor = (kind: SearchResultItem["kind"]) => {
    if (kind === "league") return <Trophy className="h-3.5 w-3.5 text-pitch" />;
    if (kind === "team") return <Shield className="h-3.5 w-3.5 text-text-secondary" />;
    return <User className="h-3.5 w-3.5 text-amber-400" />;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 px-4 pt-20">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-md border border-border bg-surface">
        <div className="flex items-center gap-2.5 border-b border-border px-3.5 py-2.5">
          <Search className="h-4 w-4 text-text-muted" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Takım, lig veya transfer söylentisi oyuncusu ara..."
            className="w-full bg-transparent text-sm text-text-primary placeholder:text-text-muted focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-text-muted hover:bg-surface-hover hover:text-text-primary"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto py-1.5">
          {loading ? (
            <p className="px-4 py-6 text-center text-xs text-text-muted">Aranıyor...</p>
          ) : results.length === 0 ? (
            <p className="px-4 py-6 text-center text-xs text-text-muted">
              Eşleşen kayıt bulunamadı. Önce ilgili ligi açarak yerel indeksi doldurabilirsiniz.
            </p>
          ) : (
            results.map((item, idx) => {
              const selected = idx === activeIndex;
              return (
                <button
                  key={`${item.kind}-${item.id}-${idx}`}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    router.push(item.href);
                    onClose();
                  }}
                  className={`flex w-full items-center justify-between px-3.5 py-2 text-left transition-colors ${
                    selected ? "bg-surface-hover" : ""
                  }`}
                >
                  <div className="flex items-center gap-2.5 overflow-hidden">
                    {iconFor(item.kind)}
                    <div className="truncate">
                      <p className="truncate text-xs font-medium text-text-primary">{item.title}</p>
                      <p className="truncate text-[11px] text-text-muted">{item.subtitle}</p>
                    </div>
                  </div>
                  <div className="ml-3 flex shrink-0 items-center gap-2">
                    {item.badge && (
                      <span className="num-cell rounded-sm border border-border bg-canvas px-1.5 py-0.5 text-[10px] text-text-secondary">
                        {item.badge}
                      </span>
                    )}
                    <ArrowRight className="h-3 w-3 text-text-muted" />
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border bg-canvas px-3.5 py-2 text-[10px] text-text-muted">
          <span>↑↓ Gezin • Enter Aç</span>
          <span>ESC Kapat</span>
        </div>
      </div>
    </div>
  );
}
