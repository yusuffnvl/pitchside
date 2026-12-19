"use client";

import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { GoalTimingBucket } from "@/types";

export function GoalTimingChart({ data }: { data: GoalTimingBucket[] }) {
  const hasData = data.some((d) => d.scored > 0 || d.conceded > 0);

  return (
    <div className="rounded border border-border bg-surface p-4">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-text-primary">
            Gol Dakika Dağılımı
          </h3>
          <p className="mt-0.5 text-[11px] text-text-muted">
            Son maç özetlerinden atılan ve yenilen gollerin 15 dakikalık periyotları
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px]">
          <span className="inline-flex items-center gap-1.5 text-text-secondary">
            <span className="h-2 w-2 rounded-sm bg-pitch" />
            Atılan
          </span>
          <span className="inline-flex items-center gap-1.5 text-text-secondary">
            <span className="h-2 w-2 rounded-sm bg-[#EF4444]" />
            Yenilen
          </span>
        </div>
      </div>

      {!hasData ? (
        <div className="flex h-52 items-center justify-center text-xs text-text-muted">
          Bu takım için gol dakika kırılımı henüz mevcut değil.
        </div>
      ) : (
        <div className="h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
              <CartesianGrid stroke="#262B31" strokeDasharray="2 2" vertical={false} />
              <XAxis
                dataKey="interval"
                tick={{ fill: "#9CA3AF", fontSize: 11, fontFamily: "var(--font-jetbrains-mono)" }}
                axisLine={{ stroke: "#262B31" }}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: "#6B7280", fontSize: 11, fontFamily: "var(--font-jetbrains-mono)" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: "#1A1E23" }}
                contentStyle={{
                  backgroundColor: "#0B0D0F",
                  borderColor: "#262B31",
                  borderRadius: "4px",
                  fontSize: "12px",
                  fontFamily: "var(--font-jetbrains-mono)",
                }}
                labelStyle={{ color: "#F3F4F6", marginBottom: "4px" }}
              />
              <Bar dataKey="scored" name="Atılan" fill="#10B981" radius={[2, 2, 0, 0]} maxBarSize={22} />
              <Bar dataKey="conceded" name="Yenilen" fill="#EF4444" radius={[2, 2, 0, 0]} maxBarSize={22} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
