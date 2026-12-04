// PoolGraph.js: a pool drawn as a ring of families in 3D, on a <canvas>.
//
// Families sit around a circle; the circle turns; you can drag it.
// Faint lines: "can give". White loops: the chosen plan. Red: the focused ring.
//
// This is a plain class (no React inside). components/PoolGraphCanvas.jsx makes one,
// passes it the pool and plan, and calls destroy() when the canvas leaves the page.

import { Spring, addTicker, clamp, reduceMotion } from "@/lib/motion";
import { showTip, hideTip } from "@/lib/tooltip";

const INK = "243,243,241";
const RED = "255,59,47";

// Every arrow of every ring, as "from,to" keys, so we can look them up quickly.
function edgesOf(rings) {
  const edges = {};
  for (const ring of rings) {
    for (let i = 0; i < ring.length; i++) {
      edges[ring[i] + "," + ring[(i + 1) % ring.length]] = true;
    }
  }
  return edges;
}

export default class PoolGraph {
  // options: { background: true for the quiet pool behind the page, onHover(familyId or null) }
  constructor(canvas, options) {
    this.canvas = canvas;
    this.context = canvas.getContext("2d");
    this.background = options.background === true;
    this.onHover = options.onHover || function () {};
    this.pool = { families: [], arrows: [] };
    this.points = {};
    this.projected = [];
    this.plan = [];
    this.planEdges = {};
    this.focus = null;
    this.focusEdges = {};
    this.markedId = null;
    this.hoverId = null;
    this.angle = 0.6;
    if (reduceMotion()) {
      this.baseSpin = 0;
    } else if (this.background) {
      this.baseSpin = 0.035;
    } else {
      this.baseSpin = 0.11;
    }
    this.spin = this.baseSpin;
    // When paused, the ring stops turning on its own (you can still drag it).
    this.paused = false;
    this.tilt = new Spring(this.background ? 0.5 : 0.42, 40, 11);
    this.grow = new Spring(1, 70, 11);
    this.width = 0;
    this.height = 0;

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas);

    this.listeners = [];
    if (!this.background) {
      this.listenForDrag();
    }
    this.removeTicker = addTicker((dt) => this.tick(dt));
  }

  // Remember each listener so destroy() can take it off again.
  listen(target, name, handler) {
    target.addEventListener(name, handler);
    this.listeners.push({ target: target, name: name, handler: handler });
  }

  listenForDrag() {
    const canvas = this.canvas;
    let drag = null;
    this.listen(canvas, "pointerdown", (event) => {
      drag = { x: event.clientX, y: event.clientY, time: performance.now() };
      canvas.setPointerCapture(event.pointerId);
      hideTip();
    });
    this.listen(canvas, "pointermove", (event) => {
      if (drag) {
        const now = performance.now();
        const dx = event.clientX - drag.x;
        const dy = event.clientY - drag.y;
        const seconds = Math.max(0.008, (now - drag.time) / 1000);
        this.angle = this.angle - dx * 0.008;
        this.spin = (-dx * 0.008) / seconds;
        this.tilt.target = clamp(this.tilt.target + dy * 0.004, 0.12, 1.05);
        drag = { x: event.clientX, y: event.clientY, time: now };
        return;
      }
      this.hoverAt(event);
    });
    const endDrag = () => {
      drag = null;
    };
    this.listen(canvas, "pointerup", endDrag);
    this.listen(canvas, "pointercancel", endDrag);
    this.listen(canvas, "pointerleave", () => {
      this.hoverId = null;
      this.onHover(null);
      hideTip();
    });
  }

  destroy() {
    this.removeTicker();
    this.resizeObserver.disconnect();
    for (const listener of this.listeners) {
      listener.target.removeEventListener(listener.name, listener.handler);
    }
    this.listeners = [];
  }

  resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    this.width = this.canvas.clientWidth;
    this.height = this.canvas.clientHeight;
    this.canvas.width = Math.round(this.width * ratio);
    this.canvas.height = Math.round(this.height * ratio);
    this.context.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  setPool(pool) {
    this.pool = pool;
    this.points = {};
    const count = pool.families.length;
    for (let i = 0; i < count; i++) {
      const around = (i / count) * Math.PI * 2 - Math.PI / 2;
      // A gentle wave up and down makes bigger rings read as 3D.
      const wave = count > 8 ? 0.13 * Math.sin(around * 3) : 0;
      this.points[pool.families[i].id] = { x: Math.cos(around), y: wave, z: Math.sin(around) };
    }
    this.popIn();
    this.setPlan([]);
    this.setFocus(null);
  }

  // Shrink the ring and let it spring back to full size.
  popIn() {
    this.grow.value = 0.2;
    this.grow.target = 1;
  }

  setPaused(paused) {
    this.paused = paused;
  }

  setPlan(plan) {
    this.plan = plan;
    this.planEdges = edgesOf(plan);
  }

  setFocus(ring) {
    this.focus = ring;
    this.focusEdges = ring ? edgesOf([ring]) : {};
  }

  tick(dt) {
    if (this.width === 0) {
      return;
    }
    // After a drag, the spin eases back to its slow idle speed (or to a stop, if paused).
    let idleSpin = this.baseSpin;
    if (this.paused) {
      idleSpin = 0;
    }
    this.spin = this.spin + (idleSpin - this.spin) * Math.min(1, dt * 1.6);
    // Easing never quite reaches zero by itself, so once paused and nearly still, stop fully.
    if (this.paused && Math.abs(this.spin) < 0.002) {
      this.spin = 0;
    }
    this.angle = this.angle + this.spin * dt;
    this.tilt.step(dt);
    this.grow.step(dt);
    this.draw();
  }

  // The biggest ring size that still fits inside a W by H canvas.
  // We walk round the outer dial ticks (the widest part of the drawing) at the current
  // tilt, and see how far they reach from the middle. Then we pick the size that keeps
  // that reach inside the canvas, with room left over for the family labels.
  // The ring is a circle, so turning it never changes how far it reaches: only the tilt does.
  scaleThatFits(W, H) {
    const outerRadius = 1.27;
    const waveHeight = 0.13;
    const labelRoomSides = 34;
    const labelRoomTopBottom = 30;
    let reachSideways = 0.01;
    let reachUpDown = 0.01;
    for (let step = 0; step < 64; step++) {
      const around = (step / 64) * Math.PI * 2;
      const x = Math.cos(around) * outerRadius;
      const z = Math.sin(around) * outerRadius;
      // Try the point a little above and a little below, because the families sit on a wave.
      for (const height of [-waveHeight, waveHeight]) {
        const y = height * this.cosT - z * this.sinT;
        const depth = height * this.sinT + z * this.cosT;
        const perspective = 3.2 / (3.2 + depth);
        reachSideways = Math.max(reachSideways, Math.abs(x * perspective));
        reachUpDown = Math.max(reachUpDown, Math.abs(y * perspective));
      }
    }
    const fitSideways = (W / 2 - labelRoomSides) / reachSideways;
    const fitUpDown = (H / 2 - labelRoomTopBottom) / reachUpDown;
    return Math.max(20, Math.min(fitSideways, fitUpDown));
  }

  // Turn a 3D point into a screen point (rotate around, tilt, then perspective).
  project(point) {
    const x = point.x * this.cosA + point.z * this.sinA;
    const z = -point.x * this.sinA + point.z * this.cosA;
    const y = point.y * this.cosT - z * this.sinT;
    const depth = point.y * this.sinT + z * this.cosT;
    const perspective = 3.2 / (3.2 + depth);
    return {
      x: this.centerX + x * this.scale * perspective,
      y: this.centerY + y * this.scale * perspective,
      s: perspective,
      front: (1 - depth) / 2
    };
  }

  // Bend each arrow towards the middle, and to one side, so A->B and B->A don't overlap.
  curveControl(from, to) {
    return {
      x: (from.x + to.x) * 0.28 - (to.z - from.z) * 0.13,
      y: (from.y + to.y) * 0.28,
      z: (from.z + to.z) * 0.28 + (to.x - from.x) * 0.13
    };
  }

  draw() {
    const ctx = this.context;
    const W = this.width;
    const H = this.height;
    const families = this.pool.families;
    const count = families.length;

    this.cosA = Math.cos(this.angle);
    this.sinA = Math.sin(this.angle);
    this.cosT = Math.cos(this.tilt.value);
    this.sinT = Math.sin(this.tilt.value);
    this.centerX = W / 2;
    this.centerY = H / 2 + (this.background ? H * 0.04 : 0);
    if (this.background) {
      this.scale = Math.min(W, H) * 0.47;
    } else {
      this.scale = this.scaleThatFits(W, H);
    }

    ctx.clearRect(0, 0, W, H);
    if (count === 0) {
      return;
    }
    const grow = this.grow.value;

    // The guide ring, plus dial ticks around it.
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(" + INK + "," + (this.background ? 0.05 : 0.09) + ")";
    ctx.beginPath();
    for (let g = 0; g <= 96; g++) {
      const a = (g / 96) * Math.PI * 2;
      const q = this.project({ x: Math.cos(a), y: 0, z: Math.sin(a) });
      if (g === 0) {
        ctx.moveTo(q.x, q.y);
      } else {
        ctx.lineTo(q.x, q.y);
      }
    }
    ctx.stroke();
    if (!this.background) {
      for (let t = 0; t < 120; t++) {
        const angle = (t / 120) * Math.PI * 2;
        const long = t % 10 === 0;
        const outerRadius = long ? 1.27 : 1.23;
        const inner = this.project({ x: Math.cos(angle) * 1.2, y: 0, z: Math.sin(angle) * 1.2 });
        const outer = this.project({ x: Math.cos(angle) * outerRadius, y: 0, z: Math.sin(angle) * outerRadius });
        ctx.strokeStyle = "rgba(" + INK + "," + (0.04 + 0.12 * inner.front) * (long ? 1.6 : 1) + ")";
        ctx.beginPath();
        ctx.moveTo(inner.x, inner.y);
        ctx.lineTo(outer.x, outer.y);
        ctx.stroke();
      }
    }

    // Faint "can give" arrows.
    let baseAlpha = 0.045;
    if (!this.background) {
      baseAlpha = count <= 10 ? 0.2 : 0.085;
    }
    for (const arrow of this.pool.arrows) {
      const key = arrow[0] + "," + arrow[1];
      if (this.planEdges[key] || this.focusEdges[key]) {
        continue;
      }
      this.drawEdge(arrow[0], arrow[1], "rgba(" + INK + ",", baseAlpha * grow, 1, false);
    }

    // The plan, then the focused ring on top in red.
    const planAlpha = this.background ? 0.28 : 0.92;
    for (const key of Object.keys(this.planEdges)) {
      if (this.focusEdges[key]) {
        continue;
      }
      const ids = key.split(",").map(Number);
      this.drawEdge(ids[0], ids[1], "rgba(" + INK + ",", planAlpha * grow, this.background ? 1 : 1.4, !this.background);
    }
    if (this.focus) {
      ctx.shadowColor = "rgba(" + RED + ",0.9)";
      ctx.shadowBlur = 14;
      for (const key of Object.keys(this.focusEdges)) {
        const ids = key.split(",").map(Number);
        this.drawEdge(ids[0], ids[1], "rgba(" + RED + ",", grow, 2, true);
      }
      ctx.shadowBlur = 0;
    }

    // Families, far ones first.
    const inPlan = {};
    for (const ring of this.plan) {
      for (const id of ring) {
        inPlan[id] = true;
      }
    }
    const inFocus = {};
    if (this.focus) {
      for (const id of this.focus) {
        inFocus[id] = true;
      }
    }

    this.projected = [];
    for (const family of families) {
      const screen = this.project(this.points[family.id]);
      screen.family = family;
      this.projected.push(screen);
    }
    const drawOrder = this.projected.slice().sort((a, b) => a.s - b.s);
    let nodeSize = 5;
    if (!this.background) {
      nodeSize = count <= 10 ? 12 : 8;
    }
    ctx.textBaseline = "middle";
    for (const screen of drawOrder) {
      const id = screen.family.id;
      const hot = id === this.hoverId || id === this.markedId;
      const size = nodeSize * screen.s * grow * (hot ? 1.35 : 1);
      let light = 0.35 + 0.65 * screen.front;
      if (this.background) {
        light = light * 0.5;
      }
      if (inFocus[id]) {
        ctx.fillStyle = "rgba(" + RED + "," + Math.max(light, 0.75) + ")";
        ctx.fillRect(screen.x - size / 2, screen.y - size / 2, size, size);
      } else if (inPlan[id]) {
        ctx.fillStyle = "rgba(" + INK + "," + light + ")";
        ctx.fillRect(screen.x - size / 2, screen.y - size / 2, size, size);
      } else {
        ctx.fillStyle = "#030304";
        ctx.fillRect(screen.x - size / 2, screen.y - size / 2, size, size);
        ctx.strokeStyle = "rgba(" + INK + "," + light * 0.7 + ")";
        ctx.lineWidth = 1;
        ctx.strokeRect(screen.x - size / 2 + 0.5, screen.y - size / 2 + 0.5, size - 1, size - 1);
      }
      if (hot) {
        ctx.strokeStyle = "rgba(" + INK + ",0.9)";
        ctx.strokeRect(screen.x - size / 2 - 5, screen.y - size / 2 - 5, size + 10, size + 10);
      }
      if (!this.background) {
        this.drawLabel(screen, size, light, hot, count);
      }
    }
  }

  // Label a family just outside the ring.
  drawLabel(screen, size, light, hot, count) {
    const ctx = this.context;
    const dx = screen.x - this.centerX;
    const dy = screen.y - this.centerY;
    const length = Math.sqrt(dx * dx + dy * dy) || 1;
    const labelX = screen.x + (dx / length) * (14 + size / 2);
    const labelY = screen.y + (dy / length) * (14 + size / 2);
    if (dx < -4) {
      ctx.textAlign = "right";
    } else if (dx > 4) {
      ctx.textAlign = "left";
    } else {
      ctx.textAlign = "center";
    }
    ctx.font = "400 " + (count <= 10 ? 12 : 10) + "px ui-monospace, 'SF Mono', Menlo, 'JetBrains Mono', monospace";
    ctx.fillStyle = "rgba(" + INK + "," + light * (hot ? 1 : 0.8) + ")";
    ctx.fillText(String(screen.family.id), labelX, labelY);
    if (count <= 10) {
      ctx.font = "500 9px -apple-system, BlinkMacSystemFont, 'SF Pro Text', Inter, sans-serif";
      ctx.fillStyle = "rgba(" + INK + "," + light * 0.45 + ")";
      ctx.fillText(screen.family.patient + " · " + screen.family.donor, labelX, labelY + 14);
    }
  }

  // Draw one arrow from family `fromId` to family `toId` as a curve.
  drawEdge(fromId, toId, colour, alpha, width, withHead) {
    const from = this.points[fromId];
    const to = this.points[toId];
    if (!from || !to) {
      return;
    }
    const ctx = this.context;
    const start = this.project(from);
    const end = this.project(to);
    const control = this.project(this.curveControl(from, to));
    const depthLight = 0.4 + (0.6 * (start.front + end.front)) / 2;
    ctx.strokeStyle = colour + alpha * depthLight + ")";
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.quadraticCurveTo(control.x, control.y, end.x, end.y);
    ctx.stroke();
    if (!withHead) {
      return;
    }
    // A small arrowhead most of the way along the curve.
    const t = 0.8;
    const px = (1 - t) * (1 - t) * start.x + 2 * (1 - t) * t * control.x + t * t * end.x;
    const py = (1 - t) * (1 - t) * start.y + 2 * (1 - t) * t * control.y + t * t * end.y;
    let tx = 2 * (1 - t) * (control.x - start.x) + 2 * t * (end.x - control.x);
    let ty = 2 * (1 - t) * (control.y - start.y) + 2 * t * (end.y - control.y);
    const length = Math.sqrt(tx * tx + ty * ty) || 1;
    tx = tx / length;
    ty = ty / length;
    const size = (6 * (start.s + end.s)) / 2;
    ctx.fillStyle = colour + alpha * depthLight + ")";
    ctx.beginPath();
    ctx.moveTo(px + tx * size, py + ty * size);
    ctx.lineTo(px - tx * size - ty * size * 0.6, py - ty * size + tx * size * 0.6);
    ctx.lineTo(px - tx * size + ty * size * 0.6, py - ty * size - tx * size * 0.6);
    ctx.closePath();
    ctx.fill();
  }

  hoverAt(event) {
    const box = this.canvas.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    let nearest = null;
    let nearestDistance = 20;
    for (const screen of this.projected) {
      const distance = Math.hypot(screen.x - x, screen.y - y);
      if (distance < nearestDistance) {
        nearest = screen;
        nearestDistance = distance;
      }
    }
    const id = nearest ? nearest.family.id : null;
    if (id !== this.hoverId) {
      this.hoverId = id;
      this.onHover(id);
    }
    if (nearest) {
      const family = nearest.family;
      showTip(event.clientX, event.clientY, ["Family " + family.id, "Patient " + family.patient + " · Donor " + family.donor]);
    } else {
      hideTip();
    }
  }
}
