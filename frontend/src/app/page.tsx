import type { Metadata } from "next";
import { Inter, Fraunces } from "next/font/google";
import { Nav } from "@/components/home/Nav";
import { Hero } from "@/components/home/Hero";
import { BookingSearch } from "@/components/home/BookingSearch";
import { Showcase } from "@/components/home/Showcase";
import { Capabilities } from "@/components/home/Capabilities";
import { HowItWorks } from "@/components/home/HowItWorks";
import { Industries } from "@/components/home/Industries";
import { Trust } from "@/components/home/Trust";
import { FinalCTA } from "@/components/home/FinalCTA";
import { Footer } from "@/components/home/Footer";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", weight: ["400", "500"], display: "swap" });

export const metadata: Metadata = {
  title: "FastBooking — The operating system for service businesses",
  description:
    "Manage branches, teams, appointments and payments from one place — and give customers a faster, simpler way to book. Multi-location booking, real-time availability, secure payments.",
};

export default function Home() {
  return (
    <div className={`${inter.variable} ${fraunces.variable} min-h-screen bg-white font-sans text-coal antialiased`}>
      <Nav />
      <main>
        <Hero />
        <BookingSearch />
        <Showcase />
        <Capabilities />
        <HowItWorks />
        <Industries />
        <Trust />
        <FinalCTA />
      </main>
      <Footer />
    </div>
  );
}
