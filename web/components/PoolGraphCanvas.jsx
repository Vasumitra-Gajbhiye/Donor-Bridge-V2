"use client";

// PoolGraphCanvas.jsx: a <canvas> with a turning 3D pool on it (see lib/PoolGraph.js).
//
// Props:
//   pool       { families, arrows }, or null for nothing yet
//   plan       the rings to light up in white
//   focus      one ring to light up in red (or null)
//   markedId   a family to draw a box round (or null)
//   onHover    called with a family id when the pointer is over it (null when not)
//   background true for the quiet pool behind the page
//
// Unless it is the background, a small button in the top-right corner pauses the turning.

import { useEffect, useRef, useState } from "react";
import PoolGraph from "@/lib/PoolGraph";

export default function PoolGraphCanvas({ id, pool, plan, focus, markedId, onHover, background }) {
  const canvasRef = useRef(null);
  const graphRef = useRef(null);
  const onHoverRef = useRef(onHover);
  const [paused, setPaused] = useState(false);

  // Keep the newest onHover, without making a new graph each time it changes.
  useEffect(() => {
    onHoverRef.current = onHover;
  });

  // Make the graph once, and stop it when the canvas leaves the page.
  useEffect(() => {
    const graph = new PoolGraph(canvasRef.current, {
      background: background === true,
      onHover: (familyId) => {
        if (onHoverRef.current) {
          onHoverRef.current(familyId);
        }
      }
    });
    graphRef.current = graph;
    return () => {
      graph.destroy();
      graphRef.current = null;
    };
  }, [background]);

  // Pass the pool, plan and focus on to the graph whenever they change.
  useEffect(() => {
    const graph = graphRef.current;
    if (!graph || !pool) {
      return;
    }
    if (graph.pool !== pool) {
      graph.setPool(pool);
    }
    graph.setPlan(plan || []);
    graph.setFocus(focus || null);
  }, [pool, plan, focus, background]);

  useEffect(() => {
    if (graphRef.current) {
      graphRef.current.markedId = markedId === undefined ? null : markedId;
    }
  }, [markedId]);

  // Tell the graph to stop (or start) turning when the pause button is pressed.
  useEffect(() => {
    if (graphRef.current) {
      graphRef.current.setPaused(paused);
    }
  }, [paused, background]);

  // The quiet pool behind the page has no button: it is only decoration.
  if (background) {
    return <canvas id={id} ref={canvasRef} aria-hidden="true"></canvas>;
  }

  let buttonLabel = "Pause turning";
  if (paused) {
    buttonLabel = "Start turning";
  }
  return (
    <>
      <canvas id={id} ref={canvasRef}></canvas>
      <button
        className="spin-btn"
        aria-label={buttonLabel}
        aria-pressed={paused}
        title={buttonLabel}
        onClick={() => setPaused(!paused)}
      >
        {paused ? (
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M2 1 L9 5 L2 9 Z" fill="currentColor" /></svg>
        ) : (
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><rect x="1.5" y="1" width="2.5" height="8" fill="currentColor" /><rect x="6" y="1" width="2.5" height="8" fill="currentColor" /></svg>
        )}
      </button>
    </>
  );
}
