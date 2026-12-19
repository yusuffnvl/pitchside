"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Pin } from "lucide-react";
import { api } from "@/lib/api";
import { NewsFeed } from "@/components/news/NewsFeed";
import { FreshnessBadge } from "@/components/ui/FreshnessBadge";
import { EmptyPanel, ErrorPanel, TableSkeleton } from "@/components/ui/DataStates";
import type { MetaInfo, NewsItem } from "@/types";

export default function NewsPage() {
  const [articles, setArticles] = useState<NewsItem[]>([]);
  const [sources, setSources] = useState<string[]>([]);
  const [selectedSource, setSelectedSource] = useState<string>("all");
  const [favoritesOnly, setFavoritesOnly] = useState<boolean>(false);
  const [meta, setMeta] = useState<MetaInfo | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const loadNews = useCallback(
    async (forceRefresh = false) => {
      if (forceRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        const res = await api.getNews({
          favoritesOnly,
          source: selectedSource,
          refresh: forceRefresh,
        });
        setArticles(res.data.articles);
        setSources(res.data.sources);
        setMeta(res.meta);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Haber akışı yüklenemedi.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [favoritesOnly, selectedSource]
  );

  useEffect(() => {
    void loadNews(false);
  }, [loadNews]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-text-primary">
            Futbol Haber Akışı
          </h2>
          <p className="mt-0.5 text-xs text-text-muted">
            BBC Sport, The Guardian, ESPN FC, TRT Spor ve NTV Spor RSS beslemelerinden sıfır tık
            tuzağı editoryal akış.
          </p>
        </div>

        <FreshnessBadge
          meta={meta}
          refreshing={refreshing}
          onRefresh={() => void loadNews(true)}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedSource("all")}
            className={`rounded border px-2.5 py-1 text-xs font-medium transition-colors ${
              selectedSource === "all"
                ? "border-pitch/50 bg-pitch/15 text-pitch"
                : "border-border bg-surface text-text-secondary hover:text-text-primary"
            }`}
          >
            Tüm Kaynaklar
          </button>
          {sources.map((src) => (
            <button
              key={src}
              type="button"
              onClick={() => setSelectedSource(src)}
              className={`rounded border px-2.5 py-1 text-xs font-medium transition-colors ${
                selectedSource === src
                  ? "border-pitch/50 bg-pitch/15 text-pitch"
                  : "border-border bg-surface text-text-secondary hover:text-text-primary"
              }`}
            >
              {src}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setFavoritesOnly((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 rounded border px-3 py-1 text-xs font-medium transition-colors ${
            favoritesOnly
              ? "border-pitch/50 bg-pitch/15 text-pitch"
              : "border-border bg-surface text-text-secondary hover:text-text-primary"
          }`}
        >
          <Pin className="h-3 w-3" />
          Sadece Favori Takımlarım
        </button>
      </div>

      {error && <ErrorPanel message={error} onRetry={() => void loadNews(true)} />}

      {loading ? (
        <TableSkeleton rows={8} />
      ) : articles.length > 0 ? (
        <NewsFeed articles={articles} />
      ) : !error ? (
        <EmptyPanel
          title="Gösterilecek haber bulunamadı"
          subtitle={
            favoritesOnly
              ? "Favori takımlarınızla eşleşen güncel haber yok. Sol menüden takım sabitleyebilir veya filtreyi kaldırabilirsiniz."
              : "RSS kaynakları şu anda boş yanıt döndü."
          }
        />
      ) : null}
    </div>
  );
}
