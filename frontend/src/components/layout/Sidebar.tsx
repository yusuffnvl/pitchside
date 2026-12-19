"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeftRight, Newspaper, Pin, Shield, Trophy, X } from "lucide-react";
import { useFavorites } from "@/context/FavoritesContext";
import { TeamCrest } from "@/components/ui/DataStates";

const LEAGUES = [
  { code: "tur.1", name: "Süper Lig", short: "TSL" },
  { code: "eng.1", name: "Premier League", short: "EPL" },
  { code: "esp.1", name: "La Liga", short: "LAL" },
  { code: "ita.1", name: "Serie A", short: "SA" },
  { code: "ger.1", name: "Bundesliga", short: "BUN" },
  { code: "fra.1", name: "Ligue 1", short: "L1" },
  { code: "uefa.champions", name: "Şampiyonlar Ligi", short: "UCL" },
];

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const pathname = usePathname();
  const { favorites } = useFavorites();

  const isLeagueActive = (code: string) =>
    pathname === `/leagues/${code}` || (pathname === "/" && code === "tur.1");

  const content = (
    <aside className="flex h-full w-[232px] flex-col border-r border-border bg-surface">
      <div className="flex h-12 items-center justify-between border-b border-border px-4">
        <Link href="/" onClick={onCloseMobile} className="flex items-center gap-2 text-text-primary">
          <span className="h-2 w-2 rounded-sm bg-pitch" />
          <span className="text-sm font-semibold tracking-tight">PITCHSIDE</span>
          <span className="num-cell rounded-sm border border-border bg-canvas px-1 py-0.5 text-[9px] font-medium text-text-muted">
            DESK
          </span>
        </Link>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Menüyü kapat"
          className="rounded p-1 text-text-muted hover:bg-surface-hover hover:text-text-primary lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-2.5 py-3">
        <div className="mb-5">
          <p className="mb-1.5 px-2 text-[10px] font-semibold uppercase tracking-wider text-text-muted">
            Analiz Masası
          </p>
          <nav className="space-y-0.5">
            <Link
              href="/transfers"
              onClick={onCloseMobile}
              className={`flex items-center justify-between rounded px-2 py-1.5 text-xs font-medium transition-colors ${
                pathname.startsWith("/transfers")
                  ? "bg-surface-hover text-text-primary"
                  : "text-text-secondary hover:bg-surface-hover/60 hover:text-text-primary"
              }`}
            >
              <span className="flex items-center gap-2">
                <ArrowLeftRight
                  className={`h-3.5 w-3.5 ${
                    pathname.startsWith("/transfers") ? "text-pitch" : "text-text-muted"
                  }`}
                />
                Transfer Merkezi
              </span>
              <span className="num-cell text-[10px] text-text-muted">TM</span>
            </Link>

            <Link
              href="/news"
              onClick={onCloseMobile}
              className={`flex items-center justify-between rounded px-2 py-1.5 text-xs font-medium transition-colors ${
                pathname.startsWith("/news")
                  ? "bg-surface-hover text-text-primary"
                  : "text-text-secondary hover:bg-surface-hover/60 hover:text-text-primary"
              }`}
            >
              <span className="flex items-center gap-2">
                <Newspaper
                  className={`h-3.5 w-3.5 ${
                    pathname.startsWith("/news") ? "text-pitch" : "text-text-muted"
                  }`}
                />
                Haber Akışı
              </span>
              <span className="num-cell text-[10px] text-text-muted">RSS</span>
            </Link>
          </nav>
        </div>

        <div className="mb-5">
          <p className="mb-1.5 flex items-center justify-between px-2 text-[10px] font-semibold uppercase tracking-wider text-text-muted">
            <span>Ligler</span>
            <Trophy className="h-3 w-3 text-text-muted" />
          </p>
          <nav className="space-y-0.5">
            {LEAGUES.map((lg) => {
              const active = isLeagueActive(lg.code);
              return (
                <Link
                  key={lg.code}
                  href={`/leagues/${lg.code}`}
                  onClick={onCloseMobile}
                  className={`flex items-center justify-between rounded px-2 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "bg-surface-hover text-text-primary"
                      : "text-text-secondary hover:bg-surface-hover/60 hover:text-text-primary"
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <span
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                        active ? "bg-pitch" : "bg-border"
                      }`}
                    />
                    <span className="truncate">{lg.name}</span>
                  </span>
                  <span className="num-cell text-[10px] text-text-muted">{lg.short}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div>
          <p className="mb-1.5 flex items-center justify-between px-2 text-[10px] font-semibold uppercase tracking-wider text-text-muted">
            <span>Sabitlenen Takımlar</span>
            <Pin className="h-3 w-3 text-text-muted" />
          </p>
          {favorites.length === 0 ? (
            <div className="rounded border border-dashed border-border px-2.5 py-3 text-[11px] leading-relaxed text-text-muted">
              Herhangi bir takım sayfasından favorilerinize sabitleyebilirsiniz.
            </div>
          ) : (
            <nav className="space-y-0.5">
              {favorites.map((fav) => {
                const href = `/teams/${fav.team_id}?league=${fav.league_code}`;
                const active = pathname === `/teams/${fav.team_id}`;
                return (
                  <Link
                    key={`${fav.league_code}-${fav.team_id}`}
                    href={href}
                    onClick={onCloseMobile}
                    className={`flex items-center justify-between rounded px-2 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? "bg-surface-hover text-text-primary"
                        : "text-text-secondary hover:bg-surface-hover/60 hover:text-text-primary"
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <TeamCrest src={fav.crest_url} alt={fav.name} size={15} />
                      <span className="truncate">{fav.name}</span>
                    </span>
                    <span className="num-cell text-[10px] text-text-muted">{fav.short_name}</span>
                  </Link>
                );
              })}
            </nav>
          )}
        </div>
      </div>

      <div className="border-t border-border px-4 py-2.5 text-[11px] text-text-muted">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <Shield className="h-3 w-3 text-pitch" />
            Lokal SQLite SWR
          </span>
          <span className="num-cell text-[10px]">v1.0</span>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block">{content}</div>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/70" onClick={onCloseMobile} aria-hidden="true" />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
}
