"use client";

// Shell.jsx: everything that stays on screen while you move between pages.
//
//   - the intro: the name sharpens out of a blur (click to skip)
//   - the top bar with the page links and a line that springs under the current one
//   - a quiet pool turning behind the glass, and two soft lights
//   - the tooltip box
//
// It also tells each page when the intro has finished (useReady), so a page only
// appears, and plays its entrance, once the intro is out of the way.

import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Kidney from "@/lib/kidney";
import { reduceMotion } from "@/lib/motion";
import { hideTip } from "@/lib/tooltip";
import PoolGraphCanvas from "@/components/PoolGraphCanvas";

const PAGES = [
  { path: "/demo", label: "Demo" },
  { path: "/lab", label: "Lab" },
  { path: "/sweep", label: "Sweep" },
  { path: "/proof", label: "Proof" },
  { path: "/left-out", label: "Left out" },
  { path: "/realistic", label: "Realistic" },
  { path: "/backups", label: "Back-ups" },
  { path: "/timing", label: "Big-O" },
  { path: "/night-before", label: "Night before" }
];

const ReadyContext = createContext(false);

// True once the intro has gone.
export function useReady() {
  return useContext(ReadyContext);
}

export default function Shell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [backdrop, setBackdrop] = useState(null);

  // The intro: leave after 2.3 seconds, or straight away on a click.
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), reduceMotion() ? 0 : 2300);
    return () => clearTimeout(timer);
  }, []);

  // The pool behind everything (worked out here, in the browser, not on the server).
  useEffect(() => {
    const pool = Kidney.makePool(28, 11);
    const rings = Kidney.findRings(pool, 3);
    const plan = Kidney.fastExactSolve(rings, 0.8, 300).plan;
    setBackdrop({ pool: pool, plan: plan });
  }, []);

  // Old links like /#lab (from the GitHub Pages site) go to the matching page.
  useEffect(() => {
    const name = window.location.hash.slice(1);
    for (const page of PAGES) {
      if (page.path === "/" + name) {
        router.replace(page.path);
      }
    }
  }, [router]);

  // Escape goes home.
  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === "Escape") {
        router.push("/");
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [router]);

  // body.ready fades the backdrop in; body.inside dims it on every page but home.
  useEffect(() => {
    document.body.classList.toggle("ready", ready);
    document.body.classList.toggle("inside", pathname !== "/");
    hideTip();
  }, [ready, pathname]);

  return (
    <ReadyContext.Provider value={ready}>
      {/* Behind everything: a slowly turning pool, and two soft lights for the glass to blur */}
      <PoolGraphCanvas
        id="backdrop"
        background={true}
        pool={backdrop ? backdrop.pool : null}
        plan={backdrop ? backdrop.plan : []}
      />
      <div className="glow g1" aria-hidden="true"></div>
      <div className="glow g2" aria-hidden="true"></div>

      <div id="intro" className={ready ? "gone" : ""} onClick={() => setReady(true)}>
        <div className="intro-inner">
          <div className="intro-word">DonorBridge</div>
          <div className="intro-line"></div>
          <div className="micro intro-sub">Paired kidney exchange · India</div>
        </div>
      </div>

      <TopBar pathname={pathname} />

      <main>{children}</main>

      <div className="tip glass" id="tip" role="status"></div>
    </ReadyContext.Provider>
  );
}

function TopBar({ pathname }) {
  const navRef = useRef(null);
  const markRef = useRef(null);

  // Slide the white line under the link for the current page.
  useLayoutEffect(() => {
    function placeMark() {
      const nav = navRef.current;
      const mark = markRef.current;
      const on = nav.querySelector("a.on");
      if (!on) {
        mark.style.opacity = "0";
        return;
      }
      mark.style.opacity = "1";
      mark.style.width = Math.max(0, on.offsetWidth - 28) + "px";
      mark.style.transform = "translateX(" + (on.offsetLeft + 14) + "px)";
    }
    placeMark();
    window.addEventListener("resize", placeMark);
    return () => window.removeEventListener("resize", placeMark);
  }, [pathname]);

  return (
    <header className="topbar glass">
      <Link className="brand" href="/" aria-label="Home">
        <span className="brand-mark"></span>
        <span className="brand-text">DonorBridge</span>
      </Link>
      <nav className="nav" aria-label="Sections" ref={navRef}>
        {PAGES.map((page) => (
          <Link key={page.path} href={page.path} className={pathname === page.path ? "on" : ""}>
            {page.label}
          </Link>
        ))}
        <span className="nav-mark" ref={markRef}></span>
      </nav>
    </header>
  );
}
