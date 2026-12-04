"use client";

// Footer.jsx: the thin line at the very end of every page, with links to Credits and AI usage.
//
// Each page scrolls inside its own box (see View.jsx), so View.jsx puts this footer
// at the bottom of that box, after the page's own content.

import Link from "next/link";
import { usePathname } from "next/navigation";

const FOOTER_LINKS = [
  { path: "/credits", label: "Credits" },
  { path: "/ai-usage", label: "AI usage" }
];

export default function Footer() {
  const pathname = usePathname();

  return (
    <footer className="site-footer">
      <span className="site-footer-name">DonorBridge · Paired kidney exchange · India</span>
      <nav className="site-footer-links" aria-label="About this project">
        {FOOTER_LINKS.map((link) => (
          <Link key={link.path} href={link.path} className={pathname === link.path ? "on" : ""}>
            {link.label}
          </Link>
        ))}
      </nav>
    </footer>
  );
}
