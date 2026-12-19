"use client";

import React from "react";
import type { FormResult } from "@/types";

interface FormBadgesProps {
  form: FormResult[];
  size?: "sm" | "md";
}

const STYLES: Record<FormResult, string> = {
  W: "bg-pitch/15 text-pitch border-pitch/40",
  D: "bg-[#262B31]/70 text-text-secondary border-[#374151]",
  L: "bg-[#EF4444]/15 text-[#F87171] border-[#EF4444]/40",
};

export function FormBadges({ form, size = "sm" }: FormBadgesProps) {
  if (!form || form.length === 0) {
    return <span className="num-cell text-xs text-text-muted">—</span>;
  }

  const dim = size === "sm" ? "w-[18px] h-[18px] text-[10px]" : "w-6 h-6 text-xs";

  return (
    <div className="inline-flex items-center gap-1">
      {form.slice(-5).map((res, idx) => (
        <span
          key={`${res}-${idx}`}
          title={res === "W" ? "Galibiyet" : res === "D" ? "Beraberlik" : "Mağlubiyet"}
          className={`num-cell inline-flex items-center justify-center rounded-sm border font-semibold leading-none ${dim} ${STYLES[res]}`}
        >
          {res}
        </span>
      ))}
    </div>
  );
}
