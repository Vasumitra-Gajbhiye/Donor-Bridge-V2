"use client";

// FlowChart.jsx: draws one flowchart (from flowcharts.js) as an SVG picture.
//
// It has two sizes:
//   mode "thumb"  a small picture for the cards on the page: shapes and arrows only, no words
//   mode "big"    the full chart in the open overlay, with words, and a red dot (the "token")
//                 that travels along an arrow to the box that is lit up next
//
// The boxes and arrows are worked out from plain numbers: each box knows its centre (x, y)
// and its kind, and each arrow knows which side of a box it leaves and joins.

import { useEffect, useRef, useState } from "react";
import { reduceMotion } from "@/lib/motion";

// How big each kind of box is, in drawing units.
const SIZES = {
  start: { w: 220, h: 56 },
  end: { w: 220, h: 56 },
  step: { w: 260, h: 64 },
  decision: { w: 250, h: 96 },
  loop: { w: 260, h: 64 },
  data: { w: 260, h: 64 }
};

// How long the token takes to travel along one arrow, in milliseconds.
const TRAVEL_TIME = 750;

// The box around a node: its centre, width and height.
function boxOf(node) {
  const size = SIZES[node.kind];
  let width = size.w;
  if (node.w) {
    width = node.w;
  }
  return { x: node.x, y: node.y, w: width, h: size.h };
}

// The point in the middle of one side of a box.
function sidePoint(box, side) {
  if (side === "top") {
    return [box.x, box.y - box.h / 2];
  }
  if (side === "bottom") {
    return [box.x, box.y + box.h / 2];
  }
  if (side === "left") {
    return [box.x - box.w / 2, box.y];
  }
  return [box.x + box.w / 2, box.y];
}

// The corner points of one arrow, from the side it leaves to the side it joins.
function edgePoints(edge, nodesById) {
  let exitSide = "bottom";
  if (edge.exit) {
    exitSide = edge.exit;
  }
  let enterSide = "top";
  if (edge.enter) {
    enterSide = edge.enter;
  }
  const start = sidePoint(boxOf(nodesById[edge.from]), exitSide);
  const end = sidePoint(boxOf(nodesById[edge.to]), enterSide);

  const points = [start];
  const leavesUpOrDown = exitSide === "top" || exitSide === "bottom";
  const joinsUpOrDown = enterSide === "top" || enterSide === "bottom";

  if (edge.via) {
    // The chart gave the corners itself (used for arrows that loop back).
    for (const corner of edge.via) {
      points.push(corner);
    }
  } else if (leavesUpOrDown && joinsUpOrDown) {
    // Down, across, down: bend halfway between the two boxes.
    if (start[0] !== end[0]) {
      const middleY = (start[1] + end[1]) / 2;
      points.push([start[0], middleY]);
      points.push([end[0], middleY]);
    }
  } else if (!leavesUpOrDown && !joinsUpOrDown) {
    // Across, down, across.
    if (start[1] !== end[1]) {
      const middleX = (start[0] + end[0]) / 2;
      points.push([middleX, start[1]]);
      points.push([middleX, end[1]]);
    }
  } else if (!leavesUpOrDown && joinsUpOrDown) {
    // Across, then down (or up) into the box.
    points.push([end[0], start[1]]);
  } else {
    // Down (or up), then across into the box.
    points.push([start[0], end[1]]);
  }

  points.push(end);
  return points;
}

// Turns a list of corner points into an SVG path with softly rounded corners.
function roundedPath(points) {
  const radius = 12;
  let path = "M" + points[0][0] + " " + points[0][1];

  for (let index = 1; index < points.length - 1; index++) {
    const before = points[index - 1];
    const corner = points[index];
    const after = points[index + 1];

    // How far we can round without running past the middle of either line.
    const lengthIn = Math.hypot(corner[0] - before[0], corner[1] - before[1]);
    const lengthOut = Math.hypot(after[0] - corner[0], after[1] - corner[1]);
    const round = Math.min(radius, lengthIn / 2, lengthOut / 2);
    if (round === 0) {
      continue;
    }

    // Stop a little before the corner, curve round it, and carry on a little after it.
    const stopX = corner[0] + ((before[0] - corner[0]) / lengthIn) * round;
    const stopY = corner[1] + ((before[1] - corner[1]) / lengthIn) * round;
    const goX = corner[0] + ((after[0] - corner[0]) / lengthOut) * round;
    const goY = corner[1] + ((after[1] - corner[1]) / lengthOut) * round;
    path = path + " L" + stopX + " " + stopY + " Q" + corner[0] + " " + corner[1] + " " + goX + " " + goY;
  }

  const last = points[points.length - 1];
  return path + " L" + last[0] + " " + last[1];
}

// Where an arrow's label ("yes", "no", ...) goes: just after the arrow leaves its box.
function labelPlace(edge, points) {
  const start = points[0];
  const next = points[1];
  if (next[0] > start[0]) {
    return { x: start[0] + 12, y: start[1] - 10, anchor: "start" };
  }
  if (next[0] < start[0]) {
    return { x: start[0] - 12, y: start[1] - 10, anchor: "end" };
  }
  if (next[1] < start[1]) {
    return { x: start[0] + 10, y: start[1] - 8, anchor: "start" };
  }
  return { x: start[0] + 10, y: start[1] + 20, anchor: "start" };
}

// The outline of one box, in the shape that matches its kind.
function Shape({ node, box, className }) {
  const left = box.x - box.w / 2;
  const right = box.x + box.w / 2;
  const top = box.y - box.h / 2;
  const bottom = box.y + box.h / 2;

  if (node.kind === "start" || node.kind === "end") {
    // A rounded pill: where the chart starts or stops.
    return <rect className={className} x={left} y={top} width={box.w} height={box.h} rx={box.h / 2} />;
  }
  if (node.kind === "decision") {
    // A diamond: a yes / no question.
    const points = box.x + "," + top + " " + right + "," + box.y + " " + box.x + "," + bottom + " " + left + "," + box.y;
    return <polygon className={className} points={points} />;
  }
  if (node.kind === "loop") {
    // A long hexagon: "for each ...".
    const cut = 22;
    const points =
      (left + cut) + "," + top + " " + (right - cut) + "," + top + " " + right + "," + box.y + " " +
      (right - cut) + "," + bottom + " " + (left + cut) + "," + bottom + " " + left + "," + box.y;
    return <polygon className={className} points={points} />;
  }
  if (node.kind === "data") {
    // A slanted box: something printed or saved.
    const slant = 16;
    const points =
      (left + slant) + "," + top + " " + (right + slant) + "," + top + " " +
      (right - slant) + "," + bottom + " " + (left - slant) + "," + bottom;
    return <polygon className={className} points={points} />;
  }
  // A plain box: one step of work.
  return <rect className={className} x={left} y={top} width={box.w} height={box.h} />;
}

// The words inside a box: one or two lines of text, then a small line of code.
function NodeWords({ node, box }) {
  const lines = node.text.split("\n");
  const rows = [];
  for (const line of lines) {
    rows.push({ text: line, isCode: false });
  }
  if (node.code) {
    rows.push({ text: node.code, isCode: true });
  }

  // Space the rows 21 units apart, centred on the middle of the box.
  const gap = 21;
  const firstY = box.y - ((rows.length - 1) * gap) / 2;

  const words = [];
  for (let index = 0; index < rows.length; index++) {
    words.push(
      <text key={index} className={rows[index].isCode ? "dc-code" : "dc-text"} x={box.x} y={firstY + index * gap}>
        {rows[index].text}
      </text>
    );
  }
  return words;
}

export default function FlowChart({ chart, mode, activeNode, seenNodes, seenEdges, travelEdge, stepKey, onOpenLink }) {
  const big = mode === "big";
  const edgeRefs = useRef([]);
  const tokenRefs = useRef([]);
  const [arrived, setArrived] = useState(true);

  // Look a node up by its id.
  const nodesById = {};
  for (const node of chart.nodes) {
    nodesById[node.id] = node;
  }

  // Every time the step changes, send the token along the arrow it came by.
  useEffect(() => {
    if (!big) {
      return;
    }
    const path = edgeRefs.current[travelEdge];
    if (travelEdge === undefined || travelEdge < 0 || !path || reduceMotion()) {
      setArrived(true);
      return;
    }

    // Put the token at the start of the arrow before it shows.
    const startPoint = path.getPointAtLength(0);
    for (const dot of tokenRefs.current) {
      dot.setAttribute("cx", startPoint.x);
      dot.setAttribute("cy", startPoint.y);
    }

    setArrived(false);
    const totalLength = path.getTotalLength();
    let startTime = null;
    let frame = 0;

    // Moves the token a little further along the arrow on every animation frame.
    function moveToken(time) {
      if (startTime === null) {
        startTime = time;
      }
      const progress = Math.min(1, (time - startTime) / TRAVEL_TIME);
      // Fast at first, then gently slowing down into the box.
      const eased = 1 - Math.pow(1 - progress, 3);

      // The token is three dots: the head, and two smaller ones trailing behind it.
      for (let index = 0; index < tokenRefs.current.length; index++) {
        const dot = tokenRefs.current[index];
        const distance = Math.max(0, eased * totalLength - index * 14);
        const point = path.getPointAtLength(distance);
        dot.setAttribute("cx", point.x);
        dot.setAttribute("cy", point.y);
      }

      if (progress < 1) {
        frame = requestAnimationFrame(moveToken);
      } else {
        setArrived(true);
      }
    }

    frame = requestAnimationFrame(moveToken);
    return () => cancelAnimationFrame(frame);
  }, [big, travelEdge, stepKey]);

  // The arrows.
  const edgeDrawings = [];
  for (let index = 0; index < chart.edges.length; index++) {
    const edge = chart.edges[index];
    const points = edgePoints(edge, nodesById);
    const path = roundedPath(points);

    // An arrow is "hot" (red) while the token is on it or has just used it.
    let state = "";
    if (big && index === travelEdge) {
      state = "hot";
    } else if (big && seenEdges && seenEdges[index]) {
      state = "seen";
    }

    let label = null;
    if (big && edge.label) {
      const place = labelPlace(edge, points);
      label = (
        <text className={"dc-edge-label " + state} x={place.x} y={place.y} textAnchor={place.anchor}>
          {edge.label.toUpperCase()}
        </text>
      );
    }

    edgeDrawings.push(
      <g key={index}>
        <path
          ref={(element) => { edgeRefs.current[index] = element; }}
          className={"dc-edge " + state}
          d={path}
          pathLength="1"
          style={{ "--i": index }}
          markerEnd={"url(#" + chart.id + "-" + mode + "-head-" + (state === "" ? "dim" : state) + ")"}
        />
        {/* A dashed line on top that runs along the arrow: always on the hot arrow, on hover in a thumbnail */}
        {state === "hot" || !big ? <path className="dc-flow" d={path} /> : null}
        {label}
      </g>
    );
  }

  // The boxes.
  const nodeDrawings = [];
  for (let index = 0; index < chart.nodes.length; index++) {
    const node = chart.nodes[index];
    const box = boxOf(node);

    let className = "dc-node " + node.kind;
    if (big && node.id === activeNode) {
      className = className + (arrived ? " lit" : " next");
    } else if (big && seenNodes && seenNodes[node.id]) {
      className = className + " seen";
    }
    const canOpen = big && node.link && onOpenLink;
    if (canOpen) {
      className = className + " link";
    }

    nodeDrawings.push(
      <g
        key={node.id}
        className={className}
        style={{ "--i": index }}
        onClick={canOpen ? () => onOpenLink(node.link) : undefined}
      >
        {/* A copy of the outline that grows and fades, once, when the token arrives */}
        {big && node.id === activeNode && arrived ? <Shape key={stepKey} node={node} box={box} className="dc-pulse" /> : null}
        <Shape node={node} box={box} className="dc-shape" />
        {big ? <NodeWords node={node} box={box} /> : null}
        {big && node.badge ? (
          <g className="dc-badge">
            <rect x={box.x + box.w / 2 - 104} y={box.y - box.h / 2 - 11} width="96" height="22" />
            <text x={box.x + box.w / 2 - 56} y={box.y - box.h / 2}>{node.badge.toUpperCase()}</text>
          </g>
        ) : null}
        {canOpen ? <text className="dc-link-mark" x={box.x + box.w / 2 + 16} y={box.y}>↗</text> : null}
      </g>
    );
  }

  // The little arrow heads, one per colour.
  const heads = [];
  for (const state of ["dim", "seen", "hot"]) {
    heads.push(
      <marker
        key={state}
        id={chart.id + "-" + mode + "-head-" + state}
        className={"dc-head " + state}
        viewBox="0 0 10 10"
        refX="9"
        refY="5"
        markerWidth="7"
        markerHeight="7"
        orient="auto-start-reverse"
      >
        <path d="M0 0 L10 5 L0 10 Z" />
      </marker>
    );
  }

  return (
    <svg
      className={"dc-svg " + mode}
      viewBox={"-20 -10 " + (chart.width + 40) + " " + (chart.height + 20)}
      style={big ? { maxWidth: chart.width + 40 + "px" } : undefined}
      role="img"
      aria-label={"Flowchart: " + chart.title}
    >
      <defs>{heads}</defs>
      {edgeDrawings}
      {nodeDrawings}
      {big ? (
        <g className={arrived ? "dc-token gone" : "dc-token"} aria-hidden="true">
          <circle ref={(element) => { tokenRefs.current[2] = element; }} r="4" className="tail-2" cx="-100" cy="-100" />
          <circle ref={(element) => { tokenRefs.current[1] = element; }} r="5.5" className="tail-1" cx="-100" cy="-100" />
          <circle ref={(element) => { tokenRefs.current[0] = element; }} r="7.5" className="head" cx="-100" cy="-100" />
        </g>
      ) : null}
    </svg>
  );
}
