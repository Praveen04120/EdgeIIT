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
        sand: {
          50: "#FDFBF7",
          100: "#F7EFE5",
          200: "#F1E4D2", // Soft beige section background
          300: "#E5CBA9", // Sand Beige main background
          400: "#D6B58D",
          500: "#C49E72",
          600: "#A88257",
        },
        deepblue: {
          950: "#0C1E38",
          900: "#173F7A", // Deep Blue headings and primary accents
          800: "#1E4D8F",
          700: "#255DA6",
          600: "#315C96", // Blue border / accent
          500: "#3E74BC",
          400: "#6093D6",
          300: "#8AAED8",
          200: "#BDD2EC",
          100: "#E5EEF9",
          50: "#F2F6FC",
        },
        surface: {
          warm: "#FFFDF9", // White or warm off-white surfaces
          soft: "#F1E4D2", // Soft beige section background
          sand: "#E5CBA9", // Sand Beige background
        },
        ink: {
          DEFAULT: "#202124", // Dark content text
          muted: "#4A4D52",
          light: "#6A6E75",
        },
        score: {
          navy: {
            950: "#0C1E38",
            900: "#173F7A", // Deep Blue
            800: "#1E4D8F",
            700: "#255DA6",
          },
          royal: {
            700: "#173F7A",
            600: "#173F7A", // Deep Blue primary
            500: "#315C96", // Blue accent
            400: "#4B7BB7",
            300: "#8AAED8",
            100: "#E5EEF9",
            50: "#F2F6FC",
          },
          cyan: {
            700: "#173F7A",
            600: "#315C96",
            500: "#315C96",
            400: "#5B8AC4",
            300: "#8AAED8",
            100: "#E5EEF9",
            50: "#F2F6FC",
          },
          ice: {
            50: "#FFFDF9", // warm off-white surface
            100: "#F1E4D2", // soft beige
            200: "#E5CBA9", // sand beige
            300: "#D6B58D",
          },
        },
      },
      fontFamily: {
        sans: ["var(--font-outfit)", "Outfit", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"],
        display: ["var(--font-plus-jakarta)", '"Plus Jakarta Sans"', "Outfit", "system-ui", "sans-serif"],
      },
      boxShadow: {
        soft: "0 4px 20px -2px rgba(23, 63, 122, 0.06), 0 2px 6px -1px rgba(23, 63, 122, 0.04)",
        card: "0 10px 30px -5px rgba(23, 63, 122, 0.08), 0 4px 10px -2px rgba(23, 63, 122, 0.03)",
        glow: "0 0 25px -5px rgba(49, 92, 150, 0.25)",
      },
    },
  },
  plugins: [],
};
export default config;
