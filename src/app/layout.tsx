import type { Metadata } from "next";
import Script from "next/script";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { getActiveVertical } from "@/config/verticals";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { getSiteSettings } from "@/lib/supabase/site-settings";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["600", "700", "800"],
});

const vertical = getActiveVertical();
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://siamxo.com";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: vertical.seo.homeTitle,
    template: "%s | SiamXO",
  },
  description: vertical.seo.homeDescription,
  icons: {
    icon: "/brand/siamxo-icon-square.svg",
  },
  openGraph: {
    type: "website",
    locale: "th_TH",
    siteName: "SiamXO",
    title: vertical.seo.homeTitle,
    description: vertical.seo.homeDescription,
    images: [
      {
        url: "/images/hero-scan-v2.jpg",
        width: 1200,
        height: 630,
        alt: "SiamXO — แพลตฟอร์มส่อง เช่า พระเครื่องและวัตถุมงคลออนไลน์",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: vertical.seo.homeTitle,
    description: vertical.seo.homeDescription,
    images: ["/images/hero-scan-v2.jpg"],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const adsenseClient = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID;
  const { announcementBar } = await getSiteSettings();
  const barToneClass =
    announcementBar.tone === "promo"
      ? "bg-brand text-white"
      : announcementBar.tone === "warning"
      ? "bg-amber-400 text-amber-950"
      : "bg-cerulean text-white";
  return (
    <html lang="th" className={`${jakarta.variable} overflow-x-clip`}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+Thai+Looped:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen w-full overflow-x-clip flex flex-col bg-[#FAF9F6] text-ink selection:bg-[#D4472C]/15 selection:text-ink">
        {adsenseClient ? (
          <Script
            id="google-adsense"
            async
            strategy="afterInteractive"
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(adsenseClient)}`}
            crossOrigin="anonymous"
          />
        ) : null}
        {announcementBar.enabled && announcementBar.text ? (
          <div className={`px-4 py-2 text-center text-[13px] font-semibold ${barToneClass}`}>
            {announcementBar.href ? (
              <a href={announcementBar.href} className="hover:underline">
                {announcementBar.text}
              </a>
            ) : (
              announcementBar.text
            )}
          </div>
        ) : null}
        <SiteHeader vertical={vertical} />
        <main className="flex-1 w-full min-w-0">{children}</main>
        <SiteFooter vertical={vertical} />
        <MobileBottomNav />
      </body>
    </html>
  );
}
