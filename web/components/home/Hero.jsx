"use client";

// Hero.jsx: the landing screen. One word behind the glass kidney, two in front,
// the question, the answer, and a cue to scroll down.

import { useEffect, useRef } from "react";
import { reduceMotion } from "@/lib/motion";
import { crossoverText } from "@/lib/results";

// sceneRef: the home page keeps the kidney here, so it can tell it how far you have scrolled.
export default function Hero({ sceneRef }) {
  const heroRef = useRef(null);
  const canvasRef = useRef(null);
  const behindRef = useRef(null);

  // Make the glass kidney. three.js is big, so it is only downloaded when this screen appears.
  useEffect(() => {
    let scene = null;
    let leftThePage = false;
    import("@/lib/KidneyScene").then((module) => {
      if (leftThePage) {
        return;
      }
      const KidneyScene = module.default;
      scene = new KidneyScene({
        hero: heroRef.current,
        canvas: canvasRef.current,
        behindText: behindRef.current,
        reduceMotion: reduceMotion()
      });
      scene.enter(0.45);
      sceneRef.current = scene;
    });
    return () => {
      leftThePage = true;
      if (scene) {
        scene.destroy();
      }
      sceneRef.current = null;
    };
  }, [sceneRef]);

  function scrollToFirstStep() {
    document.getElementById("card-problem").scrollIntoView({
      behavior: reduceMotion() ? "auto" : "smooth",
      block: "start"
    });
  }

  return (
    <div className="hero" id="hero" ref={heroRef}>
      <div className="kidney-floor" aria-hidden="true"></div>
      <div className="hero-words" aria-hidden="true">
        <span className="hw hw-1 reveal" id="hero-behind" ref={behindRef}>Three-way</span>
      </div>
      <canvas id="kidney-canvas" ref={canvasRef} aria-hidden="true"></canvas>
      <h1 className="hero-words front">
        <span className="hw hw-2 reveal" style={{ animationDelay: ".15s" }}>kidney</span>{" "}
        <span className="hw hw-3 reveal" style={{ animationDelay: ".3s" }}>swaps</span>
      </h1>
      <div className="hero-q" data-in="" style={{ "--i": 3 }}>
        <span className="micro">Should India allow them?</span>
      </div>
      <div className="hero-answer" data-in="" style={{ "--i": 4 }}>
        <span className="micro">Only while</span>
        <span className="answer-num">
          <span className="p">p&thinsp;&gt;&thinsp;</span>
          <span>{crossoverText()}</span>
        </span>
        <span className="micro"><span className="var">p</span> = chance a final test passes</span>
      </div>
      <button className="scroll-cue" data-in="" style={{ "--i": 5 }} onClick={scrollToFirstStep}>
        <span className="micro">How it works</span>
        <i></i>
      </button>
      <p className="hero-credit">
        <a href="https://sketchfab.com/3d-models/kidney-3aef2741ea754fb486451292b87e159a" target="_blank" rel="noopener">
          Kidney by lissiecowley · CC BY-NC 4.0
        </a>
        {" · "}
        <a href="https://humanatlas.io/3d-reference-library" target="_blank" rel="noopener">
          Inner structure: NIH Human Reference Atlas · CC BY 4.0
        </a>
      </p>
    </div>
  );
}
