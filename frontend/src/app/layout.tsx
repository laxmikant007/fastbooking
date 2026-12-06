import type { Metadata } from "next";
import "./globals.css";
import { inter, fraunces } from "./fonts";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: "FastBooking — Hotel Booking Platform",
  description: "Search hotels, book rooms, and manage every property in real time.",
  // Icons are provided by the app/icon.png + app/apple-icon.png file convention,
  // which emits content-hashed URLs that cache-bust automatically.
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
