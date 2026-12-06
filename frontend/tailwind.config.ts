import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // dark app theme (unchanged — used by /book, /login, dashboards)
        ink: { DEFAULT: "#0a0e14", 800: "#0f1520", 700: "#161d2b", 600: "#1e2738" },
        line: "#263142",
        mute: "#8a97aa",
        acc: { DEFAULT: "#4ade80", dim: "#22c55e" },
        // marketing site (white editorial theme)
        paper: "#FFFFFF",
        mist: "#F7F8F7",
        coal: "#171A18",
        ash: "#737A75",
        hair: { DEFAULT: "#E6E8E6", strong: "#D7DAD7" },
        emer: { DEFAULT: "#0C7A55", dark: "#0A6145", tint: "#EAF5EF", ink: "#0A4D37" },
        night: "#141714",
      },
      fontFamily: {
        // vars are only defined on the marketing homepage; app pages fall back to system
        sans: ["var(--font-inter, ui-sans-serif)", "system-ui", "sans-serif"],
        serif: ["var(--font-fraunces, Georgia)", "serif"],
      },
      borderRadius: { xl: "14px", "2xl": "20px" },
      boxShadow: {
        hair: "0 1px 2px rgb(23 26 24 / 0.04)",
        card: "0 1px 2px rgb(23 26 24 / 0.04), 0 10px 30px -22px rgb(23 26 24 / 0.18)",
        float: "0 24px 60px -32px rgb(23 26 24 / 0.28)",
      },
    },
  },
  plugins: [],
};
export default config;
