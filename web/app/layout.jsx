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

export const metadata = {
  title: "DonorBridge",
  description: "Should India allow three-way kidney swaps? A live, clickable answer."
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
