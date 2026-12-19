"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Menu, Search } from "lucide-react";
import { LEAGUE_LABELS } from "@/lib/formatters";

interface TopBarProps {
  onOpenMenu: () => void;
  onOpenSearch: () => void;
}

function getBreadcrumb(pathname: string): string {
  if (pathname === "/") return "Puan Durumu / Süper Lig";
  if (pathname.startsWith("/leagues/")) {
    const code = pathname.replace("/leagues/", "");
    return `Puan Durumu / ${LEAGUE_LABELS[code] || code}`;
  }
  if (pathname.startsWith("/teams/")) return "Takım Analitiği";
  if (pathname.startsWith("/transfers")) return "Transfermarkt Söylenti Merkezi";
  if (pathname.startsWith("/news")) return "Haber Akışı";
  return "Matchday Desk";
}

export function TopBar({ onOpenMenu, onOpenSearch }: TopBarProps) {
  const pathname = usePathname();
  const title = getBreadcrumb(pathname);

  return (
    <header className="sticky top-0 z-20 flex h-12 items-center justify-between border-b border-border bg-canvas/95 px-4 backdrop-blur-sm lg:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Menüyü aç"
          className="rounded border border-border bg-surface p-1.5 text-text-secondary hover:text-text-primary lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>
        <h1 className="text-xs font-medium tracking-tight text-text-secondary">{title}</h1>
      </div>

      <button
        type="button"
        onClick={onOpenSearch}
        className="flex w-52 items-center justify-between rounded border border-border bg-surface px-2.5 py-1.5 text-xs text-text-muted transition-colors hover:border-[#374151] hover:text-text-secondary sm:w-72"
      >
        <span className="flex items-center gap-2 truncate">
          <Search className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">Takım, lig veya oyuncu ara...</span>
        </span>
        <kbd className="num-cell hidden rounded-sm border border-border bg-canvas px-1.5 py-0.5 text-[10px] text-text-muted sm:inline-block">
          ⌘K
        </kbd>
      </button>
    </header>
  );
}
