import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // white editorial / app theme
        paper: "#FFFFFF",
        mist: "#F7F8F7",
        coal: "#171A18",
        ash: "#737A75",
        hair: { DEFAULT: "#E6E8E6", strong: "#D7DAD7" },
        night: "#071A3B", // brand dark navy (footer, dark panels)
        // brand blue (FastBooking official logo #1769F5)
        brand: { DEFAULT: "#1769F5", dark: "#1257D6", tint: "#E9F1FF", ink: "#0B2E6B" },
        emer: { DEFAULT: "#1769F5", dark: "#1257D6", tint: "#E9F1FF", ink: "#0B2E6B" }, // alias used by marketing components
        // legacy app tokens remapped to the light theme so existing classes re-skin
        ink: { DEFAULT: "#171A18", 800: "#F7F8F7", 700: "#F1F2F1", 600: "#E9EBE9" },
        line: "#E6E8E6",
        mute: "#737A75",
        acc: { DEFAULT: "#1769F5", dim: "#1257D6" },
      },
      fontFamily: {
        sans: ["var(--font-inter, ui-sans-serif)", "system-ui", "sans-serif"],
        serif: ["var(--font-fraunces, Georgia)", "serif"],
      },
      borderRadius: { xl: "14px", "2xl": "18px" },
      boxShadow: {
        hair: "0 1px 2px rgb(23 26 24 / 0.04)",
        card: "0 1px 2px rgb(23 26 24 / 0.04), 0 10px 30px -22px rgb(23 26 24 / 0.18)",
        float: "0 24px 60px -32px rgb(23 26 24 / 0.28)",
      },
      keyframes: {
        shimmer: { "100%": { transform: "translateX(100%)" } },
      },
      animation: {
        shimmer: "shimmer 1.4s infinite",
      },
    },
  },
  plugins: [],
};
export default config;
