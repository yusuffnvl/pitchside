import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: "#0B0D0F",
        surface: "#14171A",
        "surface-hover": "#1A1E23",
        border: "#262B31",
        pitch: "#10B981",
        "text-primary": "#F3F4F6",
        "text-secondary": "#9CA3AF",
        "text-muted": "#6B7280",
        "zone-ucl": "#10B981",
        "zone-uel": "#3B82F6",
        "zone-rel": "#EF4444",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "ui-monospace", "monospace"],
      },
      borderRadius: {
        sm: "2px",
        DEFAULT: "4px",
        md: "6px",
      },
    },
  },
  plugins: [],
};

export default config;
