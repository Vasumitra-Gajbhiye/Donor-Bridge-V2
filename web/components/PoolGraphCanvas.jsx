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

import { useEffect, useRef } from "react";
import PoolGraph from "@/lib/PoolGraph";

export default function PoolGraphCanvas({ id, pool, plan, focus, markedId, onHover, background }) {
  const canvasRef = useRef(null);
  const graphRef = useRef(null);
  const onHoverRef = useRef(onHover);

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

  return <canvas id={id} ref={canvasRef} aria-hidden={background ? "true" : undefined}></canvas>;
}
