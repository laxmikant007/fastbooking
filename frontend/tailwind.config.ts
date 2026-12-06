import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: "#0a0e14", 800: "#0f1520", 700: "#161d2b", 600: "#1e2738" },
        line: "#263142",
        mute: "#8a97aa",
        acc: { DEFAULT: "#4ade80", dim: "#22c55e" },
      },
      borderRadius: { xl: "14px", "2xl": "20px" },
    },
  },
  plugins: [],
};
export default config;
