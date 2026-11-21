import type { Metadata, Viewport } from "next";
import "./globals.css";
import DemoBanner from "@/components/DemoBanner";
import GoldRateBar from "@/components/GoldRateBar";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { getGoldRates, getSections } from "@/lib/data";

export const metadata: Metadata = {
  title: { default: "Aurum Jewellers · Fine gold jewellery", template: "%s · Aurum Jewellers" },
  description: "Hallmarked gold jewellery priced transparently at today's gold rate.",
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Aurum", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#6e1530" };

export const revalidate = 600; // refresh gold rate + products every 10 minutes

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [gold, sections] = await Promise.all([getGoldRates(), getSections()]);
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Inter:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <DemoBanner />
        <GoldRateBar gold={gold} />
        <Header sections={sections} />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
