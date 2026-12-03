"use client";

// LineChart.jsx: a small line chart, drawn the same way as the chart on the Sweep page.
// Used by the Back-ups and Big-O pages.
//
// Props:
//   series      a list of lines: { key, name, colour, dashed, points: [{ x, y }, ...] }
//   xTicks      the x values to label under the chart
//   xText       turns an x value into its label, e.g. (p) => p.toFixed(1)
//   xReversed   true to put the biggest x on the left (p goes 1.0 -> 0.5 on our charts)
//   logY        true for a log scale (each grid line is 10 times the one below)
//   yText       turns a y value into its label, e.g. (v) => v + "%"
//   bar         optional dashed level line: { y, label }
//   marks       optional text notes at a point: [{ x, y, label, colour }]
//   drawToken   a number; each time it goes up, the lines draw in again

import { useRef } from "react";
import DrawnPath from "@/components/DrawnPath";
import { useElementSize } from "@/components/hooks";

// A round step for the y axis that gives about six lines.
function niceStep(range) {
  const steps = [0.5, 1, 2, 5, 10, 20, 50, 100];
  for (const step of steps) {
    if (range / step <= 6) {
      return step;
    }
  }
  return 200;
}

export default function LineChart({ series, xTicks, xText, xReversed, logY, yText, bar, marks, drawToken }) {
  const figureRef = useRef(null);
  const size = useElementSize(figureRef);
  const W = size.width;
  const H = size.height;

  if (W === 0 || H === 0) {
    return <div className="fig" ref={figureRef}></div>;
  }

  const margin = { left: 52, right: 14, top: 14, bottom: 28 };

  // How far the x axis goes.
  let xMin = Infinity;
  let xMax = -Infinity;
  for (const x of xTicks) {
    xMin = Math.min(xMin, x);
    xMax = Math.max(xMax, x);
  }
  function xOf(x) {
    let fraction = (x - xMin) / (xMax - xMin);
    if (xReversed) {
      fraction = 1 - fraction;
    }
    return margin.left + fraction * (W - margin.left - margin.right);
  }

  // How far the y axis goes, over every point of every line (and the bar).
  let low = Infinity;
  let high = -Infinity;
  for (const one of series) {
    for (const point of one.points) {
      low = Math.min(low, point.y);
      high = Math.max(high, point.y);
    }
  }
  if (bar) {
    low = Math.min(low, bar.y);
    high = Math.max(high, bar.y);
  }

  // The grid lines: powers of ten on a log scale, round steps otherwise.
  const tickValues = [];
  if (logY) {
    low = Math.pow(10, Math.floor(Math.log10(low)));
    high = Math.pow(10, Math.ceil(Math.log10(high)));
    for (let tick = low; tick <= high * 1.0001; tick = tick * 10) {
      tickValues.push(tick);
    }
  } else {
    low = Math.min(low, 0);
    const step = niceStep(high - low);
    low = Math.floor(low / step) * step;
    high = Math.ceil(high / step) * step;
    for (let tick = low; tick <= high + 1e-9; tick = tick + step) {
      tickValues.push(tick);
    }
  }

  function yOf(value) {
    let fraction;
    if (logY) {
      fraction = (Math.log10(high) - Math.log10(value)) / (Math.log10(high) - Math.log10(low));
    } else {
      fraction = (high - value) / (high - low);
    }
    return margin.top + fraction * (H - margin.top - margin.bottom);
  }

  const gridLines = [];
  for (const tick of tickValues) {
    const y = yOf(tick).toFixed(1);
    const isZero = !logY && Math.abs(tick) < 1e-9;
    gridLines.push(
      <g key={"tick" + tick}>
        <line className={isZero ? "zero" : "axis"} x1={margin.left} x2={W - margin.right} y1={y} y2={y} />
        <text x={margin.left - 10} y={y} textAnchor="end" dominantBaseline="middle">{yText(tick)}</text>
      </g>
    );
  }

  return (
    <div className="fig" ref={figureRef}>
      <svg viewBox={"0 0 " + W + " " + H}>
        {gridLines}
        {xTicks.map((x) => (
          <text key={"x" + x} x={xOf(x).toFixed(1)} y={H - 6} textAnchor="middle">{xText(x)}</text>
        ))}
        {bar ? (
          <g>
            <line x1={margin.left} x2={W - margin.right} y1={yOf(bar.y).toFixed(1)} y2={yOf(bar.y).toFixed(1)} stroke="var(--ink-3)" strokeDasharray="2 4" />
            <text x={W - margin.right} y={yOf(bar.y) - 8} textAnchor="end">{bar.label}</text>
          </g>
        ) : null}
        {series.map((one) => {
          const parts = [];
          for (let index = 0; index < one.points.length; index++) {
            const command = index === 0 ? "M" : "L";
            parts.push(command + xOf(one.points[index].x).toFixed(1) + " " + yOf(one.points[index].y).toFixed(1));
          }
          if (parts.length === 0) {
            return null;
          }
          return (
            <g key={one.key}>
              <DrawnPath d={parts.join(" ")} colour={one.colour} dashed={one.dashed === true} drawToken={drawToken} />
              {one.points.map((point, index) => (
                <rect
                  key={index}
                  x={(xOf(point.x) - 3.5).toFixed(1)}
                  y={(yOf(point.y) - 3.5).toFixed(1)}
                  width="7"
                  height="7"
                  style={{ fill: "var(--bg)", stroke: one.colour }}
                />
              ))}
            </g>
          );
        })}
        {(marks || []).map((mark, index) => (
          <text key={"mark" + index} x={xOf(mark.x) + 8} y={yOf(mark.y) - 8} style={{ fill: mark.colour || "var(--ink-2)" }}>
            {mark.label}
          </text>
        ))}
      </svg>
    </div>
  );
}
