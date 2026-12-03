// RingCard.jsx: one card in a ring carousel (demo and lab pages).
//
// Shows how many families are in the ring, a small drawing of it, the families in order,
// and the ring's expected transplants at chance p.

import Kidney from "@/lib/kidney";
import { clamp } from "@/lib/motion";

// The size of a ring card for a carousel this many pixels wide.
export function ringCardSize(width) {
  return { width: clamp(width * 0.2, 150, 190), height: 196 };
}

// A small drawing of one ring: squares for families, curved arrows between them.
function RingGlyph({ ring }) {
  let points;
  if (ring.length === 2) {
    points = [[22, 34], [98, 34]];
  } else {
    points = [[60, 8], [102, 58], [18, 58]];
  }

  const arrows = [];
  for (let i = 0; i < ring.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % ring.length];
    let bend = 0;
    if (ring.length === 2) {
      bend = i === 0 ? -22 : 22;
    }
    const midX = (a[0] + b[0]) / 2;
    const midY = (a[1] + b[1]) / 2 + bend;
    // The arrowhead sits just before b, pointing along the curve.
    let dx = b[0] - midX;
    let dy = b[1] - midY;
    const length = Math.sqrt(dx * dx + dy * dy);
    dx = dx / length;
    dy = dy / length;
    const tipX = b[0] - dx * 11;
    const tipY = b[1] - dy * 11;
    const head =
      "M" + (tipX + dx * 5).toFixed(1) + " " + (tipY + dy * 5).toFixed(1) +
      " L" + (tipX - dx * 3 - dy * 3.5).toFixed(1) + " " + (tipY - dy * 3 + dx * 3.5).toFixed(1) +
      " L" + (tipX - dx * 3 + dy * 3.5).toFixed(1) + " " + (tipY - dy * 3 - dx * 3.5).toFixed(1) + "Z";
    arrows.push(
      <g key={"arrow" + i}>
        <path className="edge" d={"M" + a[0] + " " + a[1] + " Q" + midX + " " + midY + " " + b[0] + " " + b[1]} />
        <path className="head" d={head} />
      </g>
    );
  }

  const families = [];
  for (let j = 0; j < ring.length; j++) {
    const p = points[j];
    families.push(
      <g key={"family" + j}>
        <rect x={p[0] - 6} y={p[1] - 6} width="12" height="12" />
        <text x={p[0]} y={p[1] + 0.5}>{ring[j]}</text>
      </g>
    );
  }

  return (
    <svg viewBox="0 0 120 68" aria-hidden="true">
      {arrows}
      {families}
    </svg>
  );
}

// tags: [{ text, on }] little labels in the top corner (the demo uses G and E)
export default function RingCard({ ring, p, tags }) {
  return (
    <div className="ring-card">
      <div className="ring-top">
        <span className="micro">{ring.length}-way</span>
        <span className="tags">
          {tags.map((tag) => (
            <span key={tag.text} className={tag.on ? "tag on" : "tag"}>{tag.text}</span>
          ))}
        </span>
      </div>
      <RingGlyph ring={ring} />
      <div className="val">
        <span className="tuple">{ring.join(" → ")}</span>
        <b className="num">{Kidney.ringValue(ring, p).toFixed(2)}</b>
      </div>
    </div>
  );
}
