"use client";

import React from "react";
import {
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import type { AgeValuePoint } from "@/types";

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: AgeValuePoint }>;
}

function ScatterTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || !payload.length) return null;
  const pt = payload[0].payload;
  return (
    <div className="rounded border border-border bg-canvas px-3 py-2 text-xs">
      <p className="font-semibold text-text-primary">{pt.name}</p>
      <p className="text-[11px] text-text-muted">{pt.position}</p>
      <div className="num-cell mt-1.5 flex items-center gap-3 text-[11px]">
        <span className="text-text-secondary">Yaş: {pt.age}</span>
        <span className="font-semibold text-pitch">€{pt.market_value_m.toFixed(1)}M</span>
      </div>
    </div>
  );
}

export function AgeValueScatter({ data }: { data: AgeValuePoint[] }) {
  return (
    <div className="rounded border border-border bg-surface p-4">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-text-primary">
            Piyasa Değeri vs. Yaş Dağılımı
          </h3>
          <p className="mt-0.5 text-[11px] text-text-muted">
            Genç potansiyeller (sol) ve tecrübeli çekirdek kadro (sağ) dengesi
          </p>
        </div>
        <span className="num-cell text-[11px] text-text-muted">Milyon €</span>
      </div>

      {data.length === 0 ? (
        <div className="flex h-52 items-center justify-center text-xs text-text-muted">
          Kadro değerleme verisi mevcut değil.
        </div>
      ) : (
        <div className="h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid stroke="#262B31" strokeDasharray="2 2" />
              <XAxis
                type="number"
                dataKey="age"
                name="Yaş"
                domain={["dataMin - 1", "dataMax + 1"]}
                tick={{ fill: "#9CA3AF", fontSize: 11, fontFamily: "var(--font-jetbrains-mono)" }}
                axisLine={{ stroke: "#262B31" }}
                tickLine={false}
              />
              <YAxis
                type="number"
                dataKey="market_value_m"
                name="Değer"
                unit="M"
                tick={{ fill: "#6B7280", fontSize: 11, fontFamily: "var(--font-jetbrains-mono)" }}
                axisLine={false}
                tickLine={false}
              />
              <ZAxis range={[42, 42]} />
              <Tooltip content={<ScatterTooltip />} cursor={{ strokeDasharray: "3 3", stroke: "#374151" }} />
              <Scatter data={data} fill="#10B981" fillOpacity={0.85} />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
