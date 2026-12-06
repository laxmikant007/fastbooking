import type { Metadata } from "next";
import "./globals.css";
import { inter, fraunces } from "./fonts";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: "FastBooking — Hotel Booking Platform",
  description: "Search hotels, book rooms, and manage every property in real time.",
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/favicon-180.png",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${fraunces.variable}`}>
      <body className="font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
