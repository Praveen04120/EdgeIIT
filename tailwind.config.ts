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
        score: {
          navy: {
            950: "#061325",
            900: "#0A1D37",
            800: "#0F284E",
            700: "#16386C",
          },
          royal: {
            700: "#1D4ED8",
            600: "#2563EB",
            500: "#3B82F6",
            400: "#60A5FA",
          },
          cyan: {
            700: "#0E7490",
            600: "#0891B2",
            500: "#06B6D4",
            400: "#22D3EE",
            300: "#67E8F9",
            100: "#CFFAFE",
            50: "#ECFEFF",
          },
          ice: {
            50: "#F8FAFC",
            100: "#F0F6FD",
            200: "#E2EEFC",
            300: "#CFE3FA",
          },
        },
      },
      fontFamily: {
        sans: ["Outfit", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"],
        display: ['"Plus Jakarta Sans"', "Outfit", "system-ui", "sans-serif"],
      },
      boxShadow: {
        soft: "0 4px 20px -2px rgba(10, 29, 55, 0.06), 0 2px 6px -1px rgba(10, 29, 55, 0.04)",
        card: "0 10px 30px -5px rgba(10, 29, 55, 0.08), 0 4px 10px -2px rgba(10, 29, 55, 0.03)",
        glow: "0 0 25px -5px rgba(37, 99, 235, 0.25)",
      },
    },
  },
  plugins: [],
};
export default config;
