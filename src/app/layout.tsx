import type { Metadata } from "next";
import {
  Anuphan,
  IBM_Plex_Sans_Thai,
  Noto_Sans_Thai,
  Plus_Jakarta_Sans,
  Prompt,
  Trirong,
} from "next/font/google";
import "./globals.css";
import { getActiveVertical } from "@/config/verticals";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { TempFontSwitcher } from "@/components/TempFontSwitcher";

const trirong = Trirong({
  subsets: ["thai", "latin"],
  variable: "--font-trirong",
  weight: ["400", "500", "600", "700"],
});

const notoThai = Noto_Sans_Thai({
  subsets: ["thai", "latin"],
  variable: "--font-noto-thai",
  weight: ["400", "500", "600", "700"],
});

const ibmPlexThai = IBM_Plex_Sans_Thai({
  subsets: ["thai", "latin"],
  variable: "--font-ibm-plex-thai",
  weight: ["400", "500", "600", "700"],
});

const anuphan = Anuphan({
  subsets: ["thai", "latin"],
  variable: "--font-anuphan",
  weight: ["400", "500", "600", "700"],
});

const prompt = Prompt({
  subsets: ["thai", "latin"],
  variable: "--font-prompt",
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
  return (
    <html
      lang="th"
      data-font-preset="trirong"
      className={`${trirong.variable} ${notoThai.variable} ${ibmPlexThai.variable} ${anuphan.variable} ${prompt.variable} ${jakarta.variable}`}
    >
      <body className="min-h-screen w-full overflow-x-clip flex flex-col bg-[#F8FAFC] text-[#1E293B] antialiased selection:bg-[#D4472C]/15 selection:text-[#0F172A]">
        <SiteHeader vertical={vertical} />
        <main className="flex-1 w-full min-w-0">{children}</main>
        <SiteFooter vertical={vertical} />
        <TempFontSwitcher />
      </body>
    </html>
  );
}
