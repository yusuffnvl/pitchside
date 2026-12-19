"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { FavoriteTeamItem } from "@/types";

interface FavoritesContextValue {
  favorites: FavoriteTeamItem[];
  loading: boolean;
  isFavorite: (leagueCode: string, teamId: string) => boolean;
  toggleFavorite: (team: {
    team_id: string;
    league_code: string;
    name: string;
    short_name: string;
    crest_url: string;
  }) => Promise<void>;
  refreshFavorites: () => Promise<void>;
}

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

export function FavoritesProvider({ children }: { children: React.ReactNode }) {
  const [favorites, setFavorites] = useState<FavoriteTeamItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const refreshFavorites = useCallback(async () => {
    try {
      const list = await api.getFavorites();
      setFavorites(list);
    } catch {
      // Backend henüz erişilebilir değilse sessizce boş bırakılır
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshFavorites();
  }, [refreshFavorites]);

  const isFavorite = useCallback(
    (leagueCode: string, teamId: string) =>
      favorites.some((f) => f.league_code === leagueCode && f.team_id === teamId),
    [favorites]
  );

  const toggleFavorite = useCallback(
    async (team: {
      team_id: string;
      league_code: string;
      name: string;
      short_name: string;
      crest_url: string;
    }) => {
      const exists = favorites.some(
        (f) => f.league_code === team.league_code && f.team_id === team.team_id
      );

      if (exists) {
        await api.removeFavorite(team.league_code, team.team_id);
        setFavorites((prev) =>
          prev.filter(
            (f) => !(f.league_code === team.league_code && f.team_id === team.team_id)
          )
        );
      } else {
        const created = await api.addFavorite(team);
        setFavorites((prev) => [created, ...prev]);
      }
    },
    [favorites]
  );

  return (
    <FavoritesContext.Provider
      value={{ favorites, loading, isFavorite, toggleFavorite, refreshFavorites }}
    >
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites(): FavoritesContextValue {
  const ctx = useContext(FavoritesContext);
  if (!ctx) throw new Error("useFavorites yalnızca FavoritesProvider içinde kullanılabilir.");
  return ctx;
}
