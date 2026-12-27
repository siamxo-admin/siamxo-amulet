import type { Metadata } from "next";
import Script from "next/script";
import { Anuphan, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { getActiveVertical } from "@/config/verticals";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

const anuphan = Anuphan({
  subsets: ["thai", "latin"],
  variable: "--font-anuphan",
  weight: ["400", "500", "600", "700"],
});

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
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const adsenseClient = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID;
  return (
    <html lang="th" className={`${anuphan.variable} ${jakarta.variable}`}>
      <body className="min-h-screen w-full overflow-x-clip flex flex-col bg-[#F8FAFC] text-[#1E293B] selection:bg-[#D4472C]/15 selection:text-[#0F172A]">
        {adsenseClient ? (
          <Script
            id="google-adsense"
            async
            strategy="afterInteractive"
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(adsenseClient)}`}
            crossOrigin="anonymous"
          />
        ) : null}
        <SiteHeader vertical={vertical} />
        <main className="flex-1 w-full min-w-0">{children}</main>
        <SiteFooter vertical={vertical} />
      </body>
    </html>
  );
}
