"use client";

// SearchTree.jsx: watch Exact search the 6-family example at p = 1.0.
//
// It runs the same idea as best_from in exact.py (without the extra-credit bound):
// for each ring in turn, first SKIP it, then TAKE it (only if it shares no family with
// the rings already taken). Every call is one dot. Each row of the tree is one ring.
// The bottom row holds the complete plans, with how many transplants each gives.
//
// The tree grows in the order the calls happen. At the end, the path to the best plan lights up red.

import { useState } from "react";
import Kidney from "@/lib/kidney";

const P = 1.0;
const pool = Kidney.examplePool();
const rings = Kidney.findRings(pool, 3);

// Builds the whole tree once. Each node is one call of best_from:
//   depth       which ring it decides about (the bottom row has depth = number of rings)
//   parent      the node that called it (null for the first call)
//   took        true if the parent took its ring to get here, false if it skipped it
//   value       transplants of the rings taken so far
function buildTree() {
  const nodes = [];

  function bestFrom(start, used, parent, took, valueSoFar) {
    const node = { id: nodes.length, depth: start, parent: parent, took: took, value: valueSoFar, children: [] };
    nodes.push(node);
    if (parent !== null) {
      nodes[parent].children.push(node.id);
    }
    if (start === rings.length) {
      return;
    }

    // Option 1: skip this ring.
    bestFrom(start + 1, used, node.id, false, valueSoFar);

    // Option 2: take this ring, but only if none of its families is used already.
    const ring = rings[start];
    let clashes = false;
    for (const family of ring) {
      if (used.includes(family)) {
        clashes = true;
      }
    }
    if (!clashes) {
      const usedWithRing = used.concat(ring);
      bestFrom(start + 1, usedWithRing, node.id, true, valueSoFar + Kidney.ringValue(ring, P));
    }
  }

  bestFrom(0, [], null, null, 0);
  return nodes;
}

const nodes = buildTree();

// The complete plans are the nodes in the bottom row. The best is the first one with the biggest value.
const leaves = [];
let bestLeaf = null;
for (const node of nodes) {
  if (node.depth === rings.length) {
    leaves.push(node);
    if (bestLeaf === null || node.value > bestLeaf.value) {
      bestLeaf = node;
    }
  }
}

// The nodes on the path from the top to the best plan.
const onBestPath = {};
let walker = bestLeaf;
while (walker !== null) {
  onBestPath[walker.id] = true;
  if (walker.parent === null) {
    walker = null;
  } else {
    walker = nodes[walker.parent];
  }
}

// How many calls a search would make if it could not skip clashing rings: a full tree.
let fullTreeCalls = 0;
for (let depth = 0; depth <= rings.length; depth++) {
  fullTreeCalls = fullTreeCalls + Math.pow(2, depth);
}

// Where everything goes in the drawing (it is 640 wide and 380 tall).
const LEFT = 96;
const RIGHT = 620;
const TOP = 22;
const BOTTOM = 326;

// Leaves are spread evenly along the bottom; every other node sits above the middle of its children.
const xOfNode = {};
for (let index = 0; index < leaves.length; index++) {
  xOfNode[leaves[index].id] = LEFT + ((index + 0.5) / leaves.length) * (RIGHT - LEFT);
}
// Go from the last node to the first: children always come after their parent.
for (let index = nodes.length - 1; index >= 0; index--) {
  const node = nodes[index];
  if (node.children.length > 0) {
    let total = 0;
    for (const childId of node.children) {
      total = total + xOfNode[childId];
    }
    xOfNode[node.id] = total / node.children.length;
  }
}

function yOfDepth(depth) {
  return TOP + (depth / rings.length) * (BOTTOM - TOP);
}

// "(2,5,3)"
function ringText(ring) {
  return "(" + ring.join(",") + ")";
}

// How long (in ms) between one call appearing and the next.
const STEP_MS = 45;

export default function SearchTree() {
  // Bumping this number redraws the tree, which plays the growing animation again.
  const [replayCount, setReplayCount] = useState(0);

  const rowLabels = [];
  for (let depth = 0; depth < rings.length; depth++) {
    rowLabels.push(
      <text key={"row" + depth} className="t-row" x={LEFT - 22} y={yOfDepth(depth)}>
        {ringText(rings[depth])}
      </text>
    );
  }

  const edges = [];
  const dots = [];
  for (const node of nodes) {
    const x = xOfNode[node.id];
    const y = yOfDepth(node.depth);
    const delay = { "--o": node.id };

    if (node.parent !== null) {
      const parentX = xOfNode[node.parent];
      const parentY = yOfDepth(node.depth - 1);
      let className = "t-edge";
      if (node.took) {
        className = className + " took";
      }
      if (onBestPath[node.id]) {
        className = className + " best";
      }
      edges.push(
        <line key={"edge" + node.id} className={className} style={delay} x1={parentX} y1={parentY} x2={x} y2={y} />
      );
    }

    if (node.depth === rings.length) {
      let className = "t-leaf";
      if (node.id === bestLeaf.id) {
        className = className + " best";
      }
      dots.push(
        <g key={"leaf" + node.id} className={className} style={delay}>
          <rect x={x - 6} y={y - 6} width="12" height="12" />
          <text x={x} y={y + 26}>{node.value}</text>
        </g>
      );
    } else {
      let className = "t-dot";
      if (onBestPath[node.id]) {
        className = className + " best";
      }
      dots.push(<circle key={"dot" + node.id} className={className} style={delay} cx={x} cy={y} r="3.5" />);
    }
  }

  return (
    <>
      <div className="panel-label">
        <span className="micro">
          <span className="hiw-key-inline"><i></i>Skip</span>
          <span className="hiw-key-inline"><i className="took"></i>Take</span>
          <span className="hiw-key-inline"><i className="red"></i>Best plan</span>
        </span>
        <button className="text-btn hiw-small-btn" onClick={() => setReplayCount(replayCount + 1)}>Replay</button>
      </div>
      <svg
        key={replayCount}
        className="hiw-tree"
        viewBox="0 0 640 380"
        role="img"
        aria-label={"The take-or-skip search makes " + nodes.length + " calls and finds a best plan worth " + bestLeaf.value + " transplants"}
        style={{ "--total": nodes.length, "--step": STEP_MS + "ms" }}
      >
        <text className="t-head" x={LEFT - 22} y={TOP - 4 - 14}>RING</text>
        {rowLabels}
        <text className="t-row" x={LEFT - 22} y={BOTTOM}>PLAN</text>
        {edges}
        {dots}
      </svg>
      <div className="hiw-stats">
        <div><b className="num">{nodes.length}</b><span className="micro">calls, not {fullTreeCalls}</span></div>
        <div><b className="num">{leaves.length}</b><span className="micro">full plans</span></div>
        <div><b className="num red">{bestLeaf.value}</b><span className="micro">best · transplants</span></div>
      </div>
    </>
  );
}
