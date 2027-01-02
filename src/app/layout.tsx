import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { REPO_URL, SITE_URL, kodaSource } from "@/koda/site";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";

const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

const TITLE = "Koda: one calm window for a team of AI agents";
const DESCRIPTION =
  "Koda is an open source desktop app for macOS, Windows and Linux where AI agents are teammates. Chat with them, hand them tasks, review their code, see what they cost, and reach them from your phone.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: TITLE, template: "%s | Koda docs" },
  description: DESCRIPTION,
  applicationName: "Koda",
  keywords: [
    "AI agents",
    "AI desktop app",
    "multi-agent",
    "open source",
    "local-first",
    "Electron",
    "MCP",
    "coding agents",
    "agent automations",
    "remote access",
  ],
  robots: { index: true, follow: true, googleBot: { "max-image-preview": "large", "max-snippet": -1 } },
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE_URL,
    siteName: "Koda",
    title: TITLE,
    description: DESCRIPTION,
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const structuredData = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Koda",
  description: DESCRIPTION,
  url: SITE_URL,
  applicationCategory: "DeveloperApplication",
  operatingSystem: "macOS, Windows, Linux",
  softwareVersion: kodaSource.version,
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  license: "https://opensource.org/license/mit",
  codeRepository: REPO_URL,
  programmingLanguage: "TypeScript",
};

/** Runs before the first paint: the docs open in the theme you last chose, or your system's. */
const themeScript = `document.documentElement.dataset.js="";try{document.documentElement.dataset.theme=localStorage.getItem("koda:theme")||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light")}catch{}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geist.variable} ${geistMono.variable}`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <a href="#main" className="skip">
          Skip to content
        </a>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
        {children}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
