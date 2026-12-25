import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import type { ReactNode } from "react";
import { site } from "@/content/site";
import { asset } from "@/lib/asset";
import { baseUrl, isLive, restaurantSchema } from "@/lib/seo";
import "./globals.css";

const display = Playfair_Display({ subsets: ["latin"], variable: "--font-display", display: "swap" });
const body = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const accent = Cormorant_Garamond({ subsets: ["latin"], style: "italic", weight: "500", variable: "--font-accent", display: "swap", preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title: site.seo.title,
  description: site.seo.description,
  alternates: { canonical: "/" },
  robots: isLive ? { index: true, follow: true } : { index: false, follow: false },
  icons: { icon: asset("/assets/brand/icon-48.png"), apple: asset("/assets/brand/icon-180.png") },
  openGraph: { type: "website", locale: "en_MY", siteName: site.name, title: site.seo.title, description: site.seo.description, url: "/", images: [{ url: `${baseUrl}/assets/brand/share.jpg`, width: 1200, height: 630, alt: `${site.name}, a murtabak stall lit up at night` }] },
  twitter: { card: "summary_large_image", title: site.seo.title, description: site.seo.description, images: [`${baseUrl}/assets/brand/share.jpg`] },
};
export const viewport: Viewport = { themeColor: "#21150F", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-MY" className={`${display.variable} ${body.variable} ${accent.variable}`}>
      <body>
        {children}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(restaurantSchema()).replace(/</g, "\\u003c") }} />
      </body>
    </html>
  );
}
