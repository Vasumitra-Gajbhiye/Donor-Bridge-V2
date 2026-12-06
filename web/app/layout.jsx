// layout.jsx: the frame around every page (Next.js wraps each page in this).
//
// The parts that stay on screen while you move between pages (the intro, the top bar,
// the turning pool in the background and the tooltip) live in components/Shell.jsx.

import { Inter, JetBrains_Mono } from "next/font/google";
import Shell from "@/components/Shell";
import "./globals.css";

// Apple devices use their own SF Pro; everyone else gets Inter, the closest open match.
const inter = Inter({ subsets: ["latin"], weight: ["200", "300", "400", "500"], variable: "--font-inter" });
const jetBrainsMono = JetBrains_Mono({ subsets: ["latin"], weight: ["400"], variable: "--font-mono" });

// The text and picture people see when the link is shared (LinkedIn, WhatsApp, X, Slack).
// The picture itself is app/opengraph-image.png; Next.js adds it to every page by itself.
const SITE_URL = "https://donorbridge.vasumitragajbhiye.com";
const SHARE_TITLE = "DonorBridge: should India allow three-way kidney swaps?";
const SHARE_TEXT =
  "Three-way kidney swaps help only while the final tests usually pass. " +
  "We simulated donor pools to find where they stop paying: p > 0.82. A live, clickable answer.";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: "DonorBridge",
  description: SHARE_TEXT,
  openGraph: {
    title: SHARE_TITLE,
    description: SHARE_TEXT,
    url: SITE_URL,
    siteName: "DonorBridge",
    locale: "en_IN",
    type: "website"
  },
  twitter: {
    card: "summary_large_image",
    title: SHARE_TITLE,
    description: SHARE_TEXT
  }
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#030304"
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={inter.variable + " " + jetBrainsMono.variable}>
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
