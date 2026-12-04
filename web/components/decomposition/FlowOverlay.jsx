"use client";

// FlowOverlay.jsx: one flowchart opened up to fill the screen.
//
//   left    the chart, with the token travelling from box to box
//   right   what happens at this step, a small example with real data, and the pseudocode
//   bottom  Back / Play / Next, and one mark per step (click one to jump to it)
//
// Keys: → next step, ← step back, Space play / pause, Esc close.

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { reduceMotion } from "@/lib/motion";
import FlowChart from "@/components/decomposition/FlowChart";
import { findFlowchart } from "@/components/decomposition/flowcharts";

// How long each step stays on screen while playing, in milliseconds.
const PLAY_STEP_TIME = 2800;

// The index of the arrow that goes from one box to another, or -1 if there is none.
function findEdge(chart, fromId, toId) {
  for (let index = 0; index < chart.edges.length; index++) {
    if (chart.edges[index].from === fromId && chart.edges[index].to === toId) {
      return index;
    }
  }
  return -1;
}

export default function FlowOverlay({ chartId, origin, onClose, onOpenChart }) {
  const chart = findFlowchart(chartId);
  const lastStep = chart.steps.length - 1;

  const [stepIndex, setStepIndex] = useState(0);
  // True when we moved forward by one step, so the token should travel. False after Back or a jump.
  const [movedForward, setMovedForward] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [closing, setClosing] = useState(false);
  const sheetRef = useRef(null);
  const codeRef = useRef(null);
  const stageRef = useRef(null);

  const step = chart.steps[stepIndex];

  // Find the box for this step (the step can name its own pseudocode lines, or use the box's).
  let activeNode = null;
  for (const node of chart.nodes) {
    if (node.id === step.node) {
      activeNode = node;
    }
  }
  let activeLines = [];
  if (step.lines) {
    activeLines = step.lines;
  } else if (activeNode && activeNode.lines) {
    activeLines = activeNode.lines;
  }

  // Which boxes and arrows we have already passed, up to this step.
  const seenNodes = {};
  const seenEdges = {};
  for (let index = 0; index <= stepIndex; index++) {
    seenNodes[chart.steps[index].node] = true;
    if (index > 0) {
      const edge = findEdge(chart, chart.steps[index - 1].node, chart.steps[index].node);
      if (edge >= 0) {
        seenEdges[edge] = true;
      }
    }
  }

  // The arrow the token travels along: from the last step's box to this one.
  let travelEdge = -1;
  if (stepIndex > 0) {
    const edgeIn = findEdge(chart, chart.steps[stepIndex - 1].node, step.node);
    if (movedForward) {
      travelEdge = edgeIn;
    } else if (edgeIn >= 0) {
      // No travelling after Back or a jump, but still show which arrow led here.
      seenEdges[edgeIn] = true;
    }
  }

  function goNext() {
    setMovedForward(true);
    setStepIndex((index) => Math.min(index + 1, lastStep));
  }

  function goBack() {
    setPlaying(false);
    setMovedForward(false);
    setStepIndex((index) => Math.max(index - 1, 0));
  }

  function jumpTo(index) {
    setPlaying(false);
    setMovedForward(false);
    setStepIndex(index);
  }

  function togglePlay() {
    if (playing) {
      setPlaying(false);
      return;
    }
    // Pressing play on the last step starts again from the top.
    if (stepIndex === lastStep) {
      setMovedForward(false);
      setStepIndex(0);
    }
    setPlaying(true);
  }

  // Close with a short fade, then tell the page.
  function close() {
    setClosing(true);
    setTimeout(onClose, reduceMotion() ? 0 : 260);
  }

  // While playing, move on one step at a time, and stop at the end.
  useEffect(() => {
    if (!playing) {
      return;
    }
    if (stepIndex === lastStep) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(goNext, PLAY_STEP_TIME);
    return () => clearTimeout(timer);
  });

  // The keys. We listen on window in the "capture" phase, which runs before the Shell's own
  // Escape key (that one goes home), so here Escape only closes the chart.
  useEffect(() => {
    function onKeyDown(event) {
      let handled = true;
      if (event.key === "Escape") {
        close();
      } else if (event.key === "ArrowRight") {
        setPlaying(false);
        goNext();
      } else if (event.key === "ArrowLeft") {
        goBack();
      } else if (event.key === " ") {
        togglePlay();
      } else {
        handled = false;
      }
      if (handled) {
        event.preventDefault();
        event.stopPropagation();
      }
    }
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  });

  // Move the keyboard focus into the chart when it opens.
  useEffect(() => {
    if (sheetRef.current) {
      sheetRef.current.focus();
    }
  }, []);

  // The chart is drawn at full size so its words stay readable, and the stage scrolls.
  // On every step, glide the stage so the box we are going to sits in the middle.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) {
      return;
    }
    const box = stage.querySelector(".dc-node.next, .dc-node.lit");
    if (!box) {
      return;
    }
    const stageRect = stage.getBoundingClientRect();
    const boxRect = box.getBoundingClientRect();
    const boxMiddle = boxRect.top + boxRect.height / 2 - stageRect.top + stage.scrollTop;
    stage.scrollTo({ top: boxMiddle - stage.clientHeight / 2, behavior: reduceMotion() ? "auto" : "smooth" });
  }, [stepIndex]);

  // Keep the lit pseudocode line in view.
  useEffect(() => {
    const box = codeRef.current;
    if (!box) {
      return;
    }
    const line = box.querySelector(".dc-line.on");
    if (!line) {
      return;
    }
    if (line.offsetTop < box.scrollTop || line.offsetTop + line.offsetHeight > box.scrollTop + box.clientHeight) {
      box.scrollTop = line.offsetTop - box.clientHeight / 3;
    }
  }, [stepIndex]);

  // The pseudocode, one row per line. A "#" starts a comment, which is drawn fainter.
  const codeRows = [];
  for (let index = 0; index < chart.code.length; index++) {
    const lineNumber = index + 1;
    const text = chart.code[index];
    const commentStart = text.indexOf("#");
    let codePart = text;
    let commentPart = "";
    if (commentStart >= 0) {
      codePart = text.slice(0, commentStart);
      commentPart = text.slice(commentStart);
    }
    const isOn = activeLines.includes(lineNumber);
    codeRows.push(
      <div key={index} className={isOn ? "dc-line on" : "dc-line"}>
        <i>{lineNumber}</i>
        <span>
          {codePart}
          {commentPart ? <span className="dc-comment">{commentPart}</span> : null}
        </span>
      </div>
    );
  }

  // One mark per step along the bottom.
  const marks = [];
  for (let index = 0; index <= lastStep; index++) {
    let className = "dc-mark";
    if (index === stepIndex) {
      className = className + " on";
    } else if (index < stepIndex) {
      className = className + " done";
    }
    marks.push(
      <button key={index} className={className} onClick={() => jumpTo(index)} aria-label={"Go to step " + (index + 1)}></button>
    );
  }

  // The sheet grows out of the card that was clicked.
  const sheetStyle = { "--ox": origin.x - 14 + "px", "--oy": origin.y - 14 + "px" };

  const overlay = (
    <div className={closing ? "dc-overlay closing" : "dc-overlay"} onClick={close}>
      <div
        className="dc-sheet"
        style={sheetStyle}
        ref={sheetRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={"Flowchart " + chart.number + ": " + chart.title}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="dc-head">
          <b className="dc-head-num">{chart.number}</b>
          <div className="dc-head-title">
            <h2>{chart.title}</h2>
            <span className="mono dc-file">{chart.file}</span>
          </div>
          <button className="square-btn dc-close" onClick={close} aria-label="Close (Esc)">
            <svg viewBox="0 0 16 16"><path d="M3 3 L13 13 M13 3 L3 13" /></svg>
          </button>
        </header>

        <div className="dc-body">
          <div className="dc-stage" ref={stageRef}>
            <FlowChart
              chart={chart}
              mode="big"
              activeNode={step.node}
              seenNodes={seenNodes}
              seenEdges={seenEdges}
              travelEdge={travelEdge}
              stepKey={stepIndex}
              onOpenLink={onOpenChart}
            />
          </div>

          <aside className="dc-side">
            <div className="dc-say">
              <span className="micro">Step {stepIndex + 1} of {lastStep + 1}</span>
              <p key={"say-" + stepIndex}>{step.say}</p>
              {activeNode && activeNode.link ? (
                <button className="text-btn dc-open-link" onClick={() => onOpenChart(activeNode.link)}>
                  Open chart {findFlowchart(activeNode.link).number} ↗
                </button>
              ) : null}
            </div>

            {step.example ? <Example key={"example-" + stepIndex} example={step.example} /> : null}

            <div className="dc-code-box" ref={codeRef}>
              <span className="micro dc-code-label">Pseudocode</span>
              {codeRows}
            </div>
          </aside>
        </div>

        <footer className="dc-controls">
          <button className="square-btn" onClick={goBack} disabled={stepIndex === 0} aria-label="Back (←)">
            <svg viewBox="0 0 16 16"><path d="M10 3 L5 8 L10 13" /></svg>
          </button>
          <button className="text-btn dc-play" onClick={togglePlay}>
            {playing ? "Pause" : stepIndex === lastStep ? "Replay" : "Play"}
          </button>
          <button
            className="square-btn"
            onClick={() => { setPlaying(false); goNext(); }}
            disabled={stepIndex === lastStep}
            aria-label="Next (→)"
          >
            <svg viewBox="0 0 16 16"><path d="M6 3 L11 8 L6 13" /></svg>
          </button>
          <div className="dc-marks">{marks}</div>
          <span className="micro dc-keys">← → step · Space play · Esc close</span>
        </footer>
      </div>
    </div>
  );

  // Draw the overlay straight into <body>, so nothing on the page can clip or cover it.
  return createPortal(overlay, document.body);
}

// The small example box: a label, then chips (rings, arrows, ...), rows (label + value) and a note.
function Example({ example }) {
  let chips = null;
  if (example.chips) {
    chips = (
      <div className="dc-chips">
        {example.chips.map((chip, index) => (
          <span key={index} className={"dc-chip " + chip.state}>{chip.text}</span>
        ))}
      </div>
    );
  }

  let rows = null;
  if (example.rows) {
    rows = (
      <div className="dc-rows">
        {example.rows.map((row, index) => (
          <div key={index} className={row.state === "red" ? "dc-row red" : "dc-row"}>
            <span>{row.label}</span>
            <b>{row.value}</b>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="dc-example">
      <span className="micro">{example.label}</span>
      {chips}
      {rows}
      {example.note ? <p className="bench-note">{example.note}</p> : null}
    </div>
  );
}
