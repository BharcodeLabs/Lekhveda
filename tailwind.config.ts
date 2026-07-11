import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{ts,tsx}",
    "./src/components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: "#F8F7F4",
        ink: "#1C1917",
        saffron: {
          DEFAULT: "#F97316",
          soft: "#FFF1E6",
          deep: "#C2410C",
        },
        slate: {
          muted: "#78716C",
        },
        emerald: {
          success: "#16A34A",
          soft: "#EFFCF3",
        },
      },
      fontFamily: {
        sans: ["Plus Jakarta Sans", "sans-serif"],
        display: ["Fraunces", "Georgia", "serif"],
      },
      boxShadow: {
        card: "0 2px 10px rgba(28, 25, 23, 0.06)",
        "card-lg": "0 8px 28px rgba(28, 25, 23, 0.08)",
      },
    },
  },
  plugins: [],
};

export default config;
