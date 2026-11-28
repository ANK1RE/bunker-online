/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bunker: {
          950: "#080a09",
          900: "#0d110f",
          850: "#111713",
          800: "#161e18",
          700: "#1e2a22",
          600: "#2a3a2e",
          500: "#3c5142",
          400: "#5d7a63",
          300: "#86a68d",
          200: "#b7c9ba",
          100: "#e2ebe3",
        },
        amber: {
          400: "#f5b544",
          500: "#e89a2b",
        },
        toxic: "#b6f36b",
        blood: "#e05252",
      },
      fontFamily: {
        display: ["'Oswald'", "'Arial Narrow'", "sans-serif"],
        body: ["'Inter'", "system-ui", "sans-serif"],
        mono: ["'JetBrains Mono'", "Consolas", "monospace"],
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(182,243,107,.25), 0 0 40px rgba(182,243,107,.08)",
        card: "0 18px 60px rgba(0,0,0,.45)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        pulseSoft: {
          "0%, 100%": { opacity: "0.5" },
          "50%": { opacity: "1" },
        },
        scan: {
          "0%": { transform: "translateY(-100%)" },
          "100%": { transform: "translateY(100vh)" },
        },
      },
      animation: {
        "fade-up": "fade-up .45s ease-out both",
        "pulse-soft": "pulseSoft 2.4s ease-in-out infinite",
        scan: "scan 9s linear infinite",
      },
    },
  },
  plugins: [],
};
