import { Inter, Fraunces } from "next/font/google";

export const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
export const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", weight: ["400", "500"], display: "swap" });

/** Apply on a page wrapper to opt that page into the white editorial theme (fonts + vars). */
export const themeVars = `${inter.variable} ${fraunces.variable}`;
