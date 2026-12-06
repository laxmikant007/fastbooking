import type { Metadata } from "next";
import "./globals.css";
import { inter, fraunces } from "./fonts";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: "FastBooking — Multi-location Booking Platform",
  description: "Book services across branches, manage your business, in real time.",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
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
