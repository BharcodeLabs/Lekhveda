import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{ts,tsx}",
    "./src/components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        obsidian: "#0B0F19",
        obsidian2: "#111627",
        cyan: {
          glow: "#00F2FE",
        },
        royal: "#4F46E5",
        slate: {
          muted: "#94A3B8",
        },
        emerald: {
          success: "#10B981",
        },
      },
      fontFamily: {
        sans: ["Plus Jakarta Sans", "sans-serif"],
      },
      backdropBlur: {
        glass: "24px",
      },
      boxShadow: {
        glass: "0 8px 32px 0 rgba(0, 0, 0, 0.37)",
        "glow-cyan": "0 0 40px rgba(0, 242, 254, 0.15)",
      },
    },
  },
  plugins: [],
};

export default config;
