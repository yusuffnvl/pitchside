"use client";

import React from "react";
import { ArrowUpRight } from "lucide-react";
import { formatRelativeTime } from "@/lib/formatters";
import type { NewsItem } from "@/types";

export function NewsFeed({ articles }: { articles: NewsItem[] }) {
  return (
    <div className="divide-y divide-border overflow-hidden rounded border border-border bg-surface">
      {articles.map((art) => (
        <article key={art.guid} className="group p-4 transition-colors hover:bg-surface-hover">
          <div className="mb-1.5 flex flex-wrap items-center gap-2 text-[11px]">
            <span className="rounded-sm border border-border bg-canvas px-1.5 py-0.5 font-medium text-text-secondary">
              {art.source_name}
            </span>
            <span className="num-cell text-text-muted">{formatRelativeTime(art.published_at)}</span>
            {art.matched_favorites.map((fav) => (
              <span
                key={fav}
                className="rounded-sm border border-pitch/40 bg-pitch/10 px-1.5 py-0.5 text-[10px] font-medium text-pitch"
              >
                {fav}
              </span>
            ))}
          </div>

          <a
            href={art.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-start gap-1.5 text-sm font-semibold leading-snug text-text-primary transition-colors group-hover:text-pitch"
          >
            <span>{art.title}</span>
            <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-text-muted group-hover:text-pitch" />
          </a>

          {art.summary && (
            <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-text-secondary">
              {art.summary}
            </p>
          )}
        </article>
      ))}
    </div>
  );
}
