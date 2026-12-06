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
        night: "#0B1730", // brand dark navy (footer, dark panels)
        // brand blue (FastBooking logo #1463E8)
        brand: { DEFAULT: "#1463E8", dark: "#0F52C2", tint: "#E8F0FE", ink: "#0B3E99" },
        emer: { DEFAULT: "#1463E8", dark: "#0F52C2", tint: "#E8F0FE", ink: "#0B3E99" }, // alias used by marketing components
        // legacy app tokens remapped to the light theme so existing classes re-skin
        ink: { DEFAULT: "#171A18", 800: "#F7F8F7", 700: "#F1F2F1", 600: "#E9EBE9" },
        line: "#E6E8E6",
        mute: "#737A75",
        acc: { DEFAULT: "#1463E8", dim: "#0F52C2" },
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
