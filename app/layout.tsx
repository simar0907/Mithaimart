import type { Metadata } from "next";
import { Mukta, Yatra_One } from "next/font/google";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import "./globals.css";

const mukta = Mukta({ weight: ["400", "700"], subsets: ["latin"], variable: "--font-mukta" });
const yatra = Yatra_One({ weight: "400", subsets: ["latin"], variable: "--font-yatra" });

export const metadata: Metadata = {
  title: "MithaiMart: Indian sweets and namkeen by weight",
  description: "Pick a sweet and a weight, and see the price and best-before date before you pay.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${mukta.variable} ${yatra.variable}`}>
      <body className="flex min-h-screen flex-col font-sans">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
