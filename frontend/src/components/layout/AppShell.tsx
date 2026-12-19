"use client";

import React, { useEffect, useState } from "react";
import { FavoritesProvider } from "@/context/FavoritesContext";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";
import { CommandPalette } from "@/components/layout/CommandPalette";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <FavoritesProvider>
      <div className="min-h-screen bg-canvas text-text-primary">
        <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />
        <div className="lg:pl-[232px]">
          <TopBar onOpenMenu={() => setMobileOpen(true)} onOpenSearch={() => setSearchOpen(true)} />
          <main className="mx-auto max-w-[1440px] px-4 py-5 lg:px-6">{children}</main>
        </div>
        <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
      </div>
    </FavoritesProvider>
  );
}
