"use client";

// Decomposition page: how we broke the problem into small steps before we wrote any code.
//
// The page is a list of flowcharts (one card each). Clicking a card opens it full screen
// (FlowOverlay), where you can step through it box by box and watch the data move.
// The charts themselves are plain data in components/decomposition/flowcharts.js.

import { useRef, useState } from "react";
import View from "@/components/View";
import FlowChart from "@/components/decomposition/FlowChart";
import FlowOverlay from "@/components/decomposition/FlowOverlay";
import FLOWCHARTS from "@/components/decomposition/flowcharts";

export default function DecompositionPage() {
  return (
    <View id="view-decomposition" label="Decomposition">
      <Decomposition />
    </View>
  );
}

// The shapes we use, so the audience can read every chart.
const LEGEND = [
  { name: "Start / end", shape: <rect x="1" y="3" width="30" height="16" rx="8" /> },
  { name: "Step", shape: <rect x="1" y="3" width="30" height="16" /> },
  { name: "Yes / no question", shape: <polygon points="16,1 31,11 16,21 1,11" /> },
  { name: "For each", shape: <polygon points="6,3 26,3 31,11 26,19 6,19 1,11" /> },
  { name: "Output", shape: <polygon points="6,3 31,3 26,19 1,19" /> }
];

function Decomposition() {
  const [openChartId, setOpenChartId] = useState(null);
  const [origin, setOrigin] = useState({ x: 0, y: 0 });
  // The card that opened the chart, so the keyboard focus can go back to it afterwards.
  const openerRef = useRef(null);

  function openFromCard(chartId, event) {
    const card = event.currentTarget;
    const rect = card.getBoundingClientRect();
    openerRef.current = card;
    setOrigin({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
    setOpenChartId(chartId);
  }

  // A box in one chart can open another chart (the big picture links to the detailed ones).
  function openFromChart(chartId) {
    setOrigin({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
    setOpenChartId(chartId);
  }

  function closeChart() {
    setOpenChartId(null);
    if (openerRef.current) {
      openerRef.current.focus();
    }
  }

  return (
    <div className="dc-page">
      <div className="view-head">
        <div>
          <p className="micro" data-in="">Decomposition</p>
          <h2 className="title reveal">One question, broken into small steps.</h2>
        </div>
        <p className="bench-note dc-lead" data-in="" style={{ "--i": 1 }}>
          Before writing code we split the problem into the 5 steps of our plan, and drew each one. Every chart
          became one file in kidney_swap/. Click a chart to walk through it.
        </p>
      </div>

      <div className="dc-legend" data-in="" style={{ "--i": 2 }}>
        {LEGEND.map((item) => (
          <span className="dc-legend-item" key={item.name}>
            <svg viewBox="0 0 32 22" aria-hidden="true">{item.shape}</svg>
            <span className="micro">{item.name}</span>
          </span>
        ))}
      </div>

      <div className="dc-grid">
        {FLOWCHARTS.map((chart, index) => (
          <button
            key={chart.id}
            className="dc-card glass"
            data-in=""
            style={{ "--i": index + 3 }}
            onClick={(event) => openFromCard(chart.id, event)}
            aria-label={"Open flowchart " + chart.number + ": " + chart.title}
          >
            <div className="dc-card-top">
              <b className="dc-card-num">{chart.number}</b>
              <span className="tag">{chart.steps.length} steps</span>
            </div>
            <div className="dc-thumb">
              <FlowChart chart={chart} mode="thumb" />
            </div>
            <span className="dc-card-title">{chart.title}</span>
            <span className="mono dc-file">{chart.file}</span>
            <p className="bench-note">{chart.summary}</p>
          </button>
        ))}
      </div>

      {openChartId ? (
        <FlowOverlay
          key={openChartId}
          chartId={openChartId}
          origin={origin}
          onClose={closeChart}
          onOpenChart={openFromChart}
        />
      ) : null}
    </div>
  );
}
