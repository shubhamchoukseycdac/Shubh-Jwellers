import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Cormorant_Garamond, Inter } from "next/font/google";
import "./globals.css";
import ConsentBanner from "@/components/ConsentBanner";
import DemoBanner from "@/components/DemoBanner";
import Footer from "@/components/Footer";
import GoldRateBar from "@/components/GoldRateBar";
import Header from "@/components/Header";
import LikedPopup from "@/components/LikedPopup";
import NavProgress from "@/components/NavProgress";
import WishlistReconcile from "@/components/WishlistReconcile";
import NotifyPrompt from "@/components/NotifyPrompt";
import WishlistSheet from "@/components/WishlistSheet";
import { getGoldRates, getProductSlugs, getSections, getTypes } from "@/lib/data";

// Fonts are downloaded at build time and served from our own domain, so they never block rendering.
const serif = Cormorant_Garamond({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-cormorant", display: "swap" });
const sans = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Shubh Jewellers · Fine gold jewellery", template: "%s · Shubh Jewellers" },
  description: "Hallmarked gold jewellery priced transparently at today's gold rate.",
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Shubh", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#6e1530" };

export const revalidate = 300; // refresh gold rate + products every 5 minutes (admin saves refresh instantly)

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [gold, sections, types, slugs] = await Promise.all([getGoldRates(), getSections(), getTypes(), getProductSlugs()]);
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`}>
      <head>
        <noscript><style>{".reveal{opacity:1!important;transform:none!important}"}</style></noscript>
      </head>
      <body>
        <Suspense fallback={null}><NavProgress /></Suspense>
        <DemoBanner />
        <GoldRateBar gold={gold} />
        <Header sections={sections} types={types} />
        <main>{children}</main>
        <Footer sections={sections} />
        <WishlistSheet />
        <WishlistReconcile slugs={slugs} />
        <LikedPopup />
        <ConsentBanner />
        <NotifyPrompt />
      </body>
    </html>
  );
}
