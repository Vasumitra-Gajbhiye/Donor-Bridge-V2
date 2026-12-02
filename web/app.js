// app.js: everything that moves on the page.
//
// Parts, in order:
//   1. small helpers and a spring (the "springy" motion everywhere)
//   2. Graph3D: draws a pool as a turning 3D ring of families
//   3. Carousel: the 2.5D turning ring of cards
//   4. the five views: home, demo, lab, sweep, proof
//   5. the intro and the page router
//
// The kidney swap rules themselves live in kidney.js (a copy of kidney_swap/).

(function () {
  "use strict";

  var K = window.Kidney;
  var RESULTS = window.DONORBRIDGE_RESULTS || null;
  var REDUCE_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var INK = "243,243,241";
  var RED = "255,59,47";

  // =================================================================
  // 1. Helpers
  // =================================================================
  function byId(id) { return document.getElementById(id); }
  function clamp(x, low, high) { return Math.max(low, Math.min(high, x)); }
  function signed(x, decimals) { return (x > 0 ? "+" : x < 0 ? "−" : "±") + Math.abs(x).toFixed(decimals); }
  function planText(plan) {
    if (plan.length === 0) { return "No rings"; }
    return plan.map(function (ring) { return "(" + ring.join(" ") + ")"; }).join("  ");
  }
  function samePlan(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

  // A spring pulls `value` towards `target`. Low damping = more bounce.
  function Spring(value, stiffness, damping) {
    this.value = value;
    this.target = value;
    this.velocity = 0;
    this.stiffness = stiffness;
    this.damping = damping;
  }
  // Moves the spring forward by dt seconds. Returns false once it has settled.
  Spring.prototype.step = function (dt) {
    if (REDUCE_MOTION) { this.value = this.target; this.velocity = 0; return false; }
    var steps = Math.max(1, Math.ceil(dt * 240));
    var h = dt / steps;
    for (var i = 0; i < steps; i++) {
      var force = -this.stiffness * (this.value - this.target) - this.damping * this.velocity;
      this.velocity = this.velocity + force * h;
      this.value = this.value + this.velocity * h;
    }
    if (Math.abs(this.value - this.target) < 0.0005 && Math.abs(this.velocity) < 0.0005) {
      this.value = this.target;
      this.velocity = 0;
      return false;
    }
    return true;
  };

  // One animation loop for the whole page. Anything that moves adds a function here.
  var tickers = [];
  var lastTime = performance.now();
  function loop(now) {
    var dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    if (!document.hidden) {
      for (var i = 0; i < tickers.length; i++) { tickers[i](dt, now / 1000); }
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  // Numbers that spring to their new value instead of jumping.
  var numberTweens = [];
  function setNumber(element, value, decimals, style) {
    if (!element) { return; }
    var tween = element._tween;
    if (!tween) {
      tween = { element: element, spring: new Spring(0, 140, 18), active: true };
      element._tween = tween;
      numberTweens.push(tween);
    }
    tween.decimals = decimals;
    tween.style = style || "";
    tween.spring.target = value;
    tween.active = true;
  }
  tickers.push(function (dt) {
    numberTweens.forEach(function (tween) {
      if (!tween.active) { return; }
      tween.active = tween.spring.step(dt);
      var shown = tween.spring.value;
      var text = shown.toFixed(tween.decimals);
      if (tween.style === "signed") { text = signed(shown, tween.decimals); }
      if (tween.style === "percent") { text = signed(shown, tween.decimals) + "%"; }
      if (tween.style === "ms") { text = Math.round(shown) + " ms"; }
      if (tween.style === "pct") { text = Math.round(shown) + "%"; }
      tween.element.textContent = text;
    });
  });

  // Tooltip that follows the pointer.
  var tip = byId("tip");
  function showTip(x, y, lines) {
    tip.textContent = "";
    lines.forEach(function (line, index) {
      var span = document.createElement("span");
      span.className = index === 0 ? "micro on" : "micro";
      span.textContent = line;
      tip.appendChild(span);
    });
    var left = clamp(x + 16, 8, window.innerWidth - tip.offsetWidth - 8);
    var top = clamp(y + 16, 8, window.innerHeight - tip.offsetHeight - 8);
    tip.style.left = left + "px";
    tip.style.top = top + "px";
    tip.classList.add("show");
  }
  function hideTip() { tip.classList.remove("show"); }

  // Segmented switch: a white block slides (springs) under the chosen button.
  function Seg(root, onChange) {
    var self = this;
    this.root = root;
    this.block = root.querySelector(".seg-block");
    this.buttons = Array.prototype.slice.call(root.querySelectorAll("button"));
    this.buttons.forEach(function (button) {
      button.addEventListener("click", function () {
        self.select(button);
        onChange(button.dataset);
      });
    });
  }
  Seg.prototype.select = function (button) {
    this.buttons.forEach(function (other) { other.classList.toggle("on", other === button); });
    this.refresh();
  };
  Seg.prototype.refresh = function () {
    var on = this.root.querySelector("button.on");
    if (!on || on.offsetWidth === 0) { return; }
    this.block.style.width = on.offsetWidth + "px";
    this.block.style.transform = "translateX(" + on.offsetLeft + "px)";
  };

  // =================================================================
  // 2. Graph3D: a pool drawn as a ring of families in 3D.
  //    Families sit around a circle; the circle turns; you can drag it.
  //    Faint lines: "can give". White loops: the chosen plan. Red: the focused ring.
  // =================================================================
  function Graph3D(canvas, options) {
    var self = this;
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
    this.visible = this.background;
    this.angle = 0.6;
    this.baseSpin = REDUCE_MOTION ? 0 : (this.background ? 0.035 : 0.11);
    this.spin = this.baseSpin;
    this.tilt = new Spring(this.background ? 0.5 : 0.42, 40, 11);
    this.grow = new Spring(1, 70, 11);
    this.width = 0;
    this.height = 0;

    var resizeObserver = new ResizeObserver(function () { self.resize(); });
    resizeObserver.observe(canvas);

    if (!this.background) {
      var drag = null;
      canvas.addEventListener("pointerdown", function (event) {
        drag = { x: event.clientX, y: event.clientY, time: performance.now() };
        canvas.setPointerCapture(event.pointerId);
        hideTip();
      });
      canvas.addEventListener("pointermove", function (event) {
        if (drag) {
          var now = performance.now();
          var dx = event.clientX - drag.x;
          var dy = event.clientY - drag.y;
          var seconds = Math.max(0.008, (now - drag.time) / 1000);
          self.angle = self.angle - dx * 0.008;
          self.spin = -dx * 0.008 / seconds;
          self.tilt.target = clamp(self.tilt.target + dy * 0.004, 0.12, 1.05);
          drag = { x: event.clientX, y: event.clientY, time: now };
          return;
        }
        self.hoverAt(event);
      });
      function endDrag() { drag = null; }
      canvas.addEventListener("pointerup", endDrag);
      canvas.addEventListener("pointercancel", endDrag);
      canvas.addEventListener("pointerleave", function () {
        self.hoverId = null;
        self.onHover(null);
        hideTip();
      });
    }

    tickers.push(function (dt) { self.tick(dt); });
  }

  Graph3D.prototype.resize = function () {
    var ratio = Math.min(window.devicePixelRatio || 1, 2);
    this.width = this.canvas.clientWidth;
    this.height = this.canvas.clientHeight;
    this.canvas.width = Math.round(this.width * ratio);
    this.canvas.height = Math.round(this.height * ratio);
    this.context.setTransform(ratio, 0, 0, ratio, 0, 0);
  };

  Graph3D.prototype.setPool = function (pool) {
    this.pool = pool;
    this.points = {};
    var count = pool.families.length;
    for (var i = 0; i < count; i++) {
      var around = (i / count) * Math.PI * 2 - Math.PI / 2;
      // A gentle wave up and down makes bigger rings read as 3D.
      var wave = count > 8 ? 0.13 * Math.sin(around * 3) : 0;
      this.points[pool.families[i].id] = { x: Math.cos(around), y: wave, z: Math.sin(around) };
    }
    this.grow.value = 0.2;
    this.grow.target = 1;
    this.setPlan([]);
    this.setFocus(null);
  };

  function edgesOf(rings) {
    var edges = {};
    rings.forEach(function (ring) {
      for (var i = 0; i < ring.length; i++) {
        edges[ring[i] + "," + ring[(i + 1) % ring.length]] = true;
      }
    });
    return edges;
  }
  Graph3D.prototype.setPlan = function (plan) { this.plan = plan; this.planEdges = edgesOf(plan); };
  Graph3D.prototype.setFocus = function (ring) { this.focus = ring; this.focusEdges = ring ? edgesOf([ring]) : {}; };

  Graph3D.prototype.tick = function (dt) {
    if (!this.visible || this.width === 0) { return; }
    // After a drag, the spin eases back to its slow idle speed.
    this.spin = this.spin + (this.baseSpin - this.spin) * Math.min(1, dt * 1.6);
    this.angle = this.angle + this.spin * dt;
    this.tilt.step(dt);
    this.grow.step(dt);
    this.draw();
  };

  // Turn a 3D point into a screen point (rotate around, tilt, then perspective).
  Graph3D.prototype.project = function (point) {
    var x = point.x * this.cosA + point.z * this.sinA;
    var z = -point.x * this.sinA + point.z * this.cosA;
    var y = point.y * this.cosT - z * this.sinT;
    var depth = point.y * this.sinT + z * this.cosT;
    var perspective = 3.2 / (3.2 + depth);
    return {
      x: this.centerX + x * this.scale * perspective,
      y: this.centerY + y * this.scale * perspective,
      s: perspective,
      front: (1 - depth) / 2
    };
  };

  Graph3D.prototype.curveControl = function (from, to) {
    // Bend each arrow towards the middle, and to one side, so A->B and B->A don't overlap.
    return {
      x: (from.x + to.x) * 0.28 - (to.z - from.z) * 0.13,
      y: (from.y + to.y) * 0.28,
      z: (from.z + to.z) * 0.28 + (to.x - from.x) * 0.13
    };
  };

  Graph3D.prototype.draw = function () {
    var ctx = this.context;
    var W = this.width;
    var H = this.height;
    var families = this.pool.families;
    var count = families.length;
    var self = this;

    this.cosA = Math.cos(this.angle);
    this.sinA = Math.sin(this.angle);
    this.cosT = Math.cos(this.tilt.value);
    this.sinT = Math.sin(this.tilt.value);
    this.centerX = W / 2;
    this.centerY = H / 2 + (this.background ? H * 0.04 : 0);
    this.scale = this.background ? Math.min(W, H) * 0.47 : Math.min(W * (W < 560 ? 0.33 : 0.39), H * 0.6);

    ctx.clearRect(0, 0, W, H);
    if (count === 0) { return; }
    var grow = this.grow.value;

    // The guide ring, plus dial ticks around it.
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(" + INK + "," + (this.background ? 0.05 : 0.09) + ")";
    ctx.beginPath();
    for (var g = 0; g <= 96; g++) {
      var a = (g / 96) * Math.PI * 2;
      var q = this.project({ x: Math.cos(a), y: 0, z: Math.sin(a) });
      if (g === 0) { ctx.moveTo(q.x, q.y); } else { ctx.lineTo(q.x, q.y); }
    }
    ctx.stroke();
    if (!this.background) {
      for (var t = 0; t < 120; t++) {
        var angle = (t / 120) * Math.PI * 2;
        var long = t % 10 === 0;
        var inner = this.project({ x: Math.cos(angle) * 1.2, y: 0, z: Math.sin(angle) * 1.2 });
        var outer = this.project({ x: Math.cos(angle) * (long ? 1.27 : 1.23), y: 0, z: Math.sin(angle) * (long ? 1.27 : 1.23) });
        ctx.strokeStyle = "rgba(" + INK + "," + (0.04 + 0.12 * inner.front) * (long ? 1.6 : 1) + ")";
        ctx.beginPath();
        ctx.moveTo(inner.x, inner.y);
        ctx.lineTo(outer.x, outer.y);
        ctx.stroke();
      }
    }

    // Faint "can give" arrows.
    var baseAlpha = this.background ? 0.045 : (count <= 10 ? 0.2 : 0.085);
    this.pool.arrows.forEach(function (arrow) {
      var key = arrow[0] + "," + arrow[1];
      if (self.planEdges[key] || self.focusEdges[key]) { return; }
      self.drawEdge(arrow[0], arrow[1], "rgba(" + INK + ",", baseAlpha * grow, 1, false);
    });

    // The plan, then the focused ring on top in red.
    var planAlpha = this.background ? 0.28 : 0.92;
    Object.keys(this.planEdges).forEach(function (key) {
      if (self.focusEdges[key]) { return; }
      var ids = key.split(",").map(Number);
      self.drawEdge(ids[0], ids[1], "rgba(" + INK + ",", planAlpha * grow, self.background ? 1 : 1.4, !self.background);
    });
    if (this.focus) {
      ctx.shadowColor = "rgba(" + RED + ",0.9)";
      ctx.shadowBlur = 14;
      Object.keys(this.focusEdges).forEach(function (key) {
        var ids = key.split(",").map(Number);
        self.drawEdge(ids[0], ids[1], "rgba(" + RED + ",", grow, 2, true);
      });
      ctx.shadowBlur = 0;
    }

    // Families, far ones first.
    var inPlan = {};
    this.plan.forEach(function (ring) { ring.forEach(function (id) { inPlan[id] = true; }); });
    var inFocus = {};
    if (this.focus) { this.focus.forEach(function (id) { inFocus[id] = true; }); }

    this.projected = families.map(function (family) {
      var screen = self.project(self.points[family.id]);
      screen.family = family;
      return screen;
    });
    var drawOrder = this.projected.slice().sort(function (a, b) { return a.s - b.s; });
    var nodeSize = this.background ? 5 : (count <= 10 ? 12 : 8);
    ctx.textBaseline = "middle";
    drawOrder.forEach(function (screen) {
      var id = screen.family.id;
      var hot = id === self.hoverId || id === self.markedId;
      var size = nodeSize * screen.s * grow * (hot ? 1.35 : 1);
      var light = 0.35 + 0.65 * screen.front;
      if (self.background) { light = light * 0.5; }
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
      if (!self.background) {
        // Label each family just outside the ring.
        var dx = screen.x - self.centerX;
        var dy = screen.y - self.centerY;
        var length = Math.sqrt(dx * dx + dy * dy) || 1;
        var labelX = screen.x + (dx / length) * (14 + size / 2);
        var labelY = screen.y + (dy / length) * (14 + size / 2);
        ctx.textAlign = dx < -4 ? "right" : dx > 4 ? "left" : "center";
        ctx.font = "400 " + (count <= 10 ? 12 : 10) + "px ui-monospace, 'SF Mono', Menlo, 'JetBrains Mono', monospace";
        ctx.fillStyle = "rgba(" + INK + "," + light * (hot ? 1 : 0.8) + ")";
        ctx.fillText(String(id), labelX, labelY);
        if (count <= 10) {
          ctx.font = "500 9px -apple-system, BlinkMacSystemFont, 'SF Pro Text', Inter, sans-serif";
          ctx.fillStyle = "rgba(" + INK + "," + light * 0.45 + ")";
          ctx.fillText(screen.family.patient + " · " + screen.family.donor, labelX, labelY + 14);
        }
      }
    });
  };

  // Draw one arrow from family `fromId` to family `toId` as a curve.
  Graph3D.prototype.drawEdge = function (fromId, toId, colour, alpha, width, withHead) {
    var from = this.points[fromId];
    var to = this.points[toId];
    if (!from || !to) { return; }
    var ctx = this.context;
    var start = this.project(from);
    var end = this.project(to);
    var control = this.project(this.curveControl(from, to));
    var depthLight = 0.4 + 0.6 * (start.front + end.front) / 2;
    ctx.strokeStyle = colour + alpha * depthLight + ")";
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.quadraticCurveTo(control.x, control.y, end.x, end.y);
    ctx.stroke();
    if (withHead) {
      // A small arrowhead most of the way along the curve.
      var t = 0.8;
      var px = (1 - t) * (1 - t) * start.x + 2 * (1 - t) * t * control.x + t * t * end.x;
      var py = (1 - t) * (1 - t) * start.y + 2 * (1 - t) * t * control.y + t * t * end.y;
      var tx = 2 * (1 - t) * (control.x - start.x) + 2 * t * (end.x - control.x);
      var ty = 2 * (1 - t) * (control.y - start.y) + 2 * t * (end.y - control.y);
      var length = Math.sqrt(tx * tx + ty * ty) || 1;
      tx = tx / length;
      ty = ty / length;
      var size = 6 * (start.s + end.s) / 2;
      ctx.fillStyle = colour + alpha * depthLight + ")";
      ctx.beginPath();
      ctx.moveTo(px + tx * size, py + ty * size);
      ctx.lineTo(px - tx * size - ty * size * 0.6, py - ty * size + tx * size * 0.6);
      ctx.lineTo(px - tx * size + ty * size * 0.6, py - ty * size - tx * size * 0.6);
      ctx.closePath();
      ctx.fill();
    }
  };

  Graph3D.prototype.hoverAt = function (event) {
    var box = this.canvas.getBoundingClientRect();
    var x = event.clientX - box.left;
    var y = event.clientY - box.top;
    var nearest = null;
    var nearestDistance = 20;
    this.projected.forEach(function (screen) {
      var distance = Math.hypot(screen.x - x, screen.y - y);
      if (distance < nearestDistance) { nearest = screen; nearestDistance = distance; }
    });
    var id = nearest ? nearest.family.id : null;
    if (id !== this.hoverId) {
      this.hoverId = id;
      this.onHover(id);
    }
    if (nearest) {
      var family = nearest.family;
      showTip(event.clientX, event.clientY, ["Family " + family.id, "Patient " + family.patient + " · Donor " + family.donor]);
    } else {
      hideTip();
    }
  };

  // =================================================================
  // 3. Carousel: cards stand around a ring that turns in 2.5D.
  //    Drag, scroll, use the arrow keys, or click a card to turn to it.
  //    Clicking the front card "picks" it.
  // =================================================================
  function Carousel(root, options) {
    var self = this;
    this.root = root;
    this.options = options;
    this.items = [];
    this.cards = [];
    this.position = new Spring(0, 170, 17);
    this.focused = -1;
    this.visible = false;
    this.dirty = true;
    this.floor = document.createElement("div");
    this.floor.className = "carousel-floor";
    root.appendChild(this.floor);
    this.emptyNote = document.createElement("div");
    this.emptyNote.className = "carousel-empty micro";
    this.emptyNote.hidden = true;
    root.appendChild(this.emptyNote);

    var drag = null;
    root.addEventListener("pointerdown", function (event) {
      if (event.button !== 0 || self.items.length === 0) { return; }
      var card = event.target.closest(".card3d");
      drag = {
        startX: event.clientX, startPosition: self.position.value,
        lastX: event.clientX, lastTime: performance.now(), speed: 0, moved: false,
        cardIndex: card ? Number(card.dataset.index) : -1
      };
    });
    window.addEventListener("pointermove", function (event) {
      if (!drag) { return; }
      var dx = event.clientX - drag.startX;
      if (!drag.moved && Math.abs(dx) > 5) {
        drag.moved = true;
        root.classList.add("dragging");
      }
      if (!drag.moved) { return; }
      var now = performance.now();
      var seconds = Math.max(0.008, (now - drag.lastTime) / 1000);
      var newSpeed = -(event.clientX - drag.lastX) / self.pixelsPerItem() / seconds;
      drag.speed = drag.speed * 0.6 + newSpeed * 0.4;
      drag.lastX = event.clientX;
      drag.lastTime = now;
      self.position.value = drag.startPosition - dx / self.pixelsPerItem();
      self.position.target = self.position.value;
      self.position.velocity = 0;
      self.dirty = true;
    });
    window.addEventListener("pointerup", function () {
      if (!drag) { return; }
      if (drag.moved) {
        // Let it coast, then spring onto the nearest card.
        self.position.velocity = drag.speed;
        self.position.target = self.limit(Math.round(self.position.value + drag.speed * 0.22));
      } else if (drag.cardIndex >= 0) {
        if (drag.cardIndex === self.focused) {
          if (self.options.onPick) { self.options.onPick(drag.cardIndex, self.items[drag.cardIndex]); }
        } else {
          self.goTo(drag.cardIndex);
        }
      }
      root.classList.remove("dragging");
      drag = null;
    });

    var wheelTotal = 0;
    var wheelLock = 0;
    root.addEventListener("wheel", function (event) {
      if (self.items.length < 2) { return; }
      var sideways = Math.abs(event.deltaX) > Math.abs(event.deltaY);
      event.preventDefault();
      wheelTotal = wheelTotal + (sideways ? event.deltaX : event.deltaY);
      var now = performance.now();
      if (Math.abs(wheelTotal) > 28 && now > wheelLock) {
        self.turn(wheelTotal > 0 ? 1 : -1);
        wheelTotal = 0;
        wheelLock = now + 140;
      }
    }, { passive: false });

    root.addEventListener("keydown", function (event) {
      if (event.key === "ArrowRight") { self.turn(1); event.preventDefault(); }
      if (event.key === "ArrowLeft") { self.turn(-1); event.preventDefault(); }
      if (event.key === "Enter" && self.options.onPick && self.focused >= 0) {
        self.options.onPick(self.focused, self.items[self.focused]);
      }
    });

    var resizeObserver = new ResizeObserver(function () { self.dirty = true; });
    resizeObserver.observe(root);
    tickers.push(function (dt) { self.tick(dt); });
  }

  Carousel.prototype.loops = function () { return this.items.length >= 6; };
  Carousel.prototype.stepAngle = function () { return (Math.PI * 2) / Math.max(this.items.length, 12); };
  Carousel.prototype.cardSize = function () { return this.options.size(this.root.clientWidth); };
  Carousel.prototype.radius = function () {
    return (this.cardSize().width / 2) / Math.tan(this.stepAngle() / 2) * 1.04;
  };
  Carousel.prototype.pixelsPerItem = function () { return Math.max(60, this.radius() * Math.sin(this.stepAngle())); };
  Carousel.prototype.limit = function (position) {
    if (this.loops()) { return position; }
    return clamp(position, 0, Math.max(0, this.items.length - 1));
  };
  Carousel.prototype.turn = function (direction) {
    this.position.target = this.limit(Math.round(this.position.target) + direction);
    this.dirty = true;
  };
  Carousel.prototype.goTo = function (index) {
    var count = this.items.length;
    if (count === 0) { return; }
    if (this.loops()) {
      // Turn the short way round.
      var current = Math.round(this.position.target);
      var difference = (((index - current) % count) + count) % count;
      if (difference > count / 2) { difference = difference - count; }
      this.position.target = current + difference;
    } else {
      this.position.target = this.limit(index);
    }
    this.dirty = true;
  };

  // Replace all cards. `spinIn` makes them swing into place.
  Carousel.prototype.setItems = function (items, spinIn) {
    var self = this;
    this.items = items;
    this.floor.textContent = "";
    this.cards = items.map(function (item, index) {
      var card = document.createElement("div");
      card.className = "card3d";
      card.dataset.index = String(index);
      var face = document.createElement("div");
      face.className = "card3d-face";
      face.innerHTML = self.options.render(item, index);
      card.appendChild(face);
      self.floor.appendChild(card);
      return card;
    });
    this.emptyNote.hidden = items.length > 0;
    this.emptyNote.textContent = this.options.emptyText || "Nothing here";
    var start = this.limit(Math.min(Math.round(this.position.target), Math.max(0, items.length - 1)));
    if (!this.loops()) { start = clamp(start, 0, Math.max(0, items.length - 1)); }
    this.position.target = start;
    this.position.value = spinIn && !REDUCE_MOTION ? start - 2.2 : start;
    this.position.velocity = 0;
    this.focused = -1;
    this.dirty = true;
  };

  // Redraw what is on each card (for example after p changes) without moving anything.
  Carousel.prototype.refreshCards = function () {
    var self = this;
    this.cards.forEach(function (card, index) {
      card.firstChild.innerHTML = self.options.render(self.items[index], index);
    });
  };

  Carousel.prototype.tick = function (dt) {
    if (!this.visible) { return; }
    var moving = this.position.step(dt);
    if (!moving && !this.dirty) { return; }
    this.dirty = false;
    this.layout();
  };

  Carousel.prototype.layout = function () {
    var count = this.cards.length;
    if (count === 0) { return; }
    var size = this.cardSize();
    var step = this.stepAngle();
    var radius = this.radius();
    var loops = this.loops();
    for (var i = 0; i < count; i++) {
      var offset = i - this.position.value;
      if (loops) {
        offset = ((offset % count) + count) % count;
        if (offset > count / 2) { offset = offset - count; }
      }
      var theta = offset * step;
      var x = Math.sin(theta) * radius;
      var z = (Math.cos(theta) - 1) * radius;
      var facing = Math.cos(theta);
      var opacity = loops ? 0.1 + 0.9 * Math.pow((facing + 1) / 2, 2.4) : clamp(1 - Math.abs(offset) * 0.24, 0, 1);
      var card = this.cards[i];
      card.style.width = size.width + "px";
      card.style.height = size.height + "px";
      card.style.transform = "translate3d(" + (x - size.width / 2) + "px," + (-size.height / 2) + "px," + z + "px) rotateY(" + theta + "rad)";
      card.style.opacity = opacity.toFixed(3);
      card.style.visibility = opacity < 0.02 || facing < -0.05 ? "hidden" : "visible";
      card.style.zIndex = String(Math.round(1000 + z));
      card.style.setProperty("--sheen", (offset * -70).toFixed(1) + "%");
      card.classList.toggle("front", Math.abs(offset) < 0.5);
    }
    var nearest = Math.round(this.position.value);
    if (loops) { nearest = ((nearest % count) + count) % count; } else { nearest = clamp(nearest, 0, count - 1); }
    if (nearest !== this.focused) {
      this.focused = nearest;
      if (this.options.onFocus) { this.options.onFocus(nearest, this.items[nearest]); }
    }
  };

  // A small drawing of one ring for its card: squares for families, arrows between them.
  function ringGlyph(ring) {
    var points = ring.length === 2 ? [[22, 34], [98, 34]] : [[60, 8], [102, 58], [18, 58]];
    var parts = [];
    for (var i = 0; i < ring.length; i++) {
      var a = points[i];
      var b = points[(i + 1) % ring.length];
      var bend = ring.length === 2 ? (i === 0 ? -22 : 22) : 0;
      var midX = (a[0] + b[0]) / 2;
      var midY = (a[1] + b[1]) / 2 + bend;
      parts.push('<path class="edge" d="M' + a[0] + " " + a[1] + " Q" + midX + " " + midY + " " + b[0] + " " + b[1] + '"/>');
      // arrowhead near b, pointing along the curve
      var dx = b[0] - midX;
      var dy = b[1] - midY;
      var length = Math.sqrt(dx * dx + dy * dy);
      dx = dx / length;
      dy = dy / length;
      var tipX = b[0] - dx * 11;
      var tipY = b[1] - dy * 11;
      parts.push('<path class="head" d="M' + (tipX + dx * 5).toFixed(1) + " " + (tipY + dy * 5).toFixed(1) +
        " L" + (tipX - dx * 3 - dy * 3.5).toFixed(1) + " " + (tipY - dy * 3 + dx * 3.5).toFixed(1) +
        " L" + (tipX - dx * 3 + dy * 3.5).toFixed(1) + " " + (tipY - dy * 3 - dx * 3.5).toFixed(1) + 'Z"/>');
    }
    for (var j = 0; j < ring.length; j++) {
      var p = points[j];
      parts.push('<rect x="' + (p[0] - 6) + '" y="' + (p[1] - 6) + '" width="12" height="12"/>');
      parts.push('<text x="' + p[0] + '" y="' + (p[1] + 0.5) + '">' + Number(ring[j]) + "</text>");
    }
    return '<svg viewBox="0 0 120 68" aria-hidden="true">' + parts.join("") + "</svg>";
  }

  // tags: [{text, cls}]
  function ringCard(ring, p, tags) {
    var tagHtml = tags.map(function (tag) { return '<span class="tag ' + tag.cls + '">' + tag.text + "</span>"; }).join("");
    return '<div class="ring-card">' +
      '<div class="ring-top"><span class="micro">' + ring.length + '-way</span><span class="tags">' + tagHtml + "</span></div>" +
      ringGlyph(ring) +
      '<div class="val"><span class="tuple">' + ring.join(" → ") + "</span><b class=\"num\">" + K.ringValue(ring, p).toFixed(2) + "</b></div>" +
      "</div>";
  }

  function ringCardSize(width) {
    var cardWidth = clamp(width * 0.2, 150, 190);
    return { width: cardWidth, height: 196 };
  }

  // =================================================================
  // 4. The views
  // =================================================================
  var views = {};

  // ---------- backdrop: a quiet pool turning behind the glass ----------
  var backdrop = new Graph3D(byId("backdrop"), { background: true });
  (function () {
    var pool = K.makePool(28, 11);
    backdrop.setPool(pool);
    var rings = K.findRings(pool, 3);
    backdrop.setPlan(K.fastExactSolve(rings, 0.8, 300).plan);
  })();

  // ---------- HOME: the glass kidney, then the idea in four steps ----------
  (function () {
    var homeElement = byId("view-home");
    var rows = RESULTS ? RESULTS.sweep.rows : [];
    var crossover = RESULTS && RESULTS.sweep.crossover !== null ? Number(RESULTS.sweep.crossover) : null;
    var agree = RESULTS ? RESULTS.comparison.pools.length - RESULTS.comparison.mismatches : null;
    var total = RESULTS ? RESULTS.comparison.pools.length : null;
    byId("home-cross").textContent = crossover !== null ? crossover.toFixed(2) : "—";
    byId("takeaway-cross").textContent = crossover !== null ? crossover.toFixed(2) : "—";

    // --- the glass kidney ---
    var kidney = null;
    if (window.KidneyScene) {
      kidney = new KidneyScene({
        hero: byId("hero"),
        canvas: byId("kidney-canvas"),
        behindText: byId("hero-behind"),
        reduceMotion: REDUCE_MOTION
      });
      tickers.push(function (dt) { kidney.tick(dt); });
    }
    homeElement.addEventListener("scroll", function () {
      if (kidney) { kidney.scroll = homeElement.scrollTop; }
    }, { passive: true });

    Array.prototype.forEach.call(document.querySelectorAll("[data-scroll]"), function (button) {
      button.addEventListener("click", function () {
        byId(button.dataset.scroll).scrollIntoView({ behavior: REDUCE_MOTION ? "auto" : "smooth", block: "start" });
      });
    });

    // --- small SVG helpers for the story drawings ---
    var SVG = "http://www.w3.org/2000/svg";
    function svgElement(name, attributes, text) {
      var element = document.createElementNS(SVG, name);
      Object.keys(attributes).forEach(function (key) { element.setAttribute(key, attributes[key]); });
      if (text !== undefined) { element.textContent = text; }
      return element;
    }
    // An arrow from `from` to `to`, bent sideways by `bend`, with a red kidney travelling along it.
    function addArrow(svg, from, to, bend) {
      var dx = to[0] - from[0];
      var dy = to[1] - from[1];
      var length = Math.hypot(dx, dy);
      var control = [(from[0] + to[0]) / 2 - (dy / length) * bend, (from[1] + to[1]) / 2 + (dx / length) * bend];
      var d = "M" + from[0] + " " + from[1] + " Q" + control[0].toFixed(1) + " " + control[1].toFixed(1) + " " + to[0] + " " + to[1];
      var path = svgElement("path", { d: d, "class": "arrow" });
      svg.appendChild(path);
      var pathLength = path.getTotalLength() || length;
      path.style.strokeDasharray = pathLength + " " + pathLength;
      path.style.setProperty("--len", String(pathLength));
      var tx = to[0] - control[0];
      var ty = to[1] - control[1];
      var tl = Math.hypot(tx, ty) || 1;
      tx = tx / tl;
      ty = ty / tl;
      var size = 12;
      svg.appendChild(svgElement("path", {
        "class": "head",
        d: "M" + to[0] + " " + to[1] +
          " L" + (to[0] - tx * size * 1.5 - ty * size * 0.7).toFixed(1) + " " + (to[1] - ty * size * 1.5 + tx * size * 0.7).toFixed(1) +
          " L" + (to[0] - tx * size * 1.5 + ty * size * 0.7).toFixed(1) + " " + (to[1] - ty * size * 1.5 - tx * size * 0.7).toFixed(1) + "Z"
      }));
      if (!REDUCE_MOTION) {
        var token = svgElement("rect", { "class": "token", x: -7, y: -7, width: 14, height: 14 });
        token.appendChild(svgElement("animateMotion", {
          dur: "2.6s", repeatCount: "indefinite", path: d, rotate: "auto",
          calcMode: "spline", keyPoints: "0;1", keyTimes: "0;1", keySplines: "0.65 0 0.35 1"
        }));
        svg.appendChild(token);
      }
    }
    function addFamily(svg, centreX, top, size, label, patientText, donorText, gap) {
      svg.appendChild(svgElement("text", { "class": "label", x: centreX, y: top - 18 }, label));
      svg.appendChild(svgElement("rect", { "class": "node patient", x: centreX - size / 2, y: top, width: size, height: size }));
      svg.appendChild(svgElement("rect", { "class": "node", x: centreX - size / 2, y: top + size + gap, width: size, height: size }));
      // One letter = a blood group drawn big; a word = a small role label
      var patientClass = patientText.length > 2 ? "role" : "letter";
      var donorClass = donorText.length > 2 ? "role" : "letter";
      svg.appendChild(svgElement("text", { "class": patientClass, x: centreX, y: top + size / 2 }, patientText));
      svg.appendChild(svgElement("text", { "class": donorClass, x: centreX, y: top + size * 1.5 + gap }, donorText));
      // The family's own donor can't give to its own patient
      var middleY = top + size + gap / 2;
      svg.appendChild(svgElement("line", { "class": "dash", x1: centreX, y1: top + size, x2: centreX, y2: top + size + gap }));
      svg.appendChild(svgElement("path", { "class": "no", d: "M" + (centreX - 9) + " " + (middleY - 9) + " L" + (centreX + 9) + " " + (middleY + 9) + " M" + (centreX + 9) + " " + (middleY - 9) + " L" + (centreX - 9) + " " + (middleY + 9) }));
    }

    // Step 1: two families swap donors (blood groups make it easy to check by eye)
    (function () {
      var svg = byId("svg-swap");
      addFamily(svg, 140, 74, 118, "FAMILY 1", "A", "B", 58);
      addFamily(svg, 500, 74, 118, "FAMILY 2", "B", "A", 58);
      svg.appendChild(svgElement("text", { "class": "label", x: 320, y: 138 }, "PATIENT"));
      svg.appendChild(svgElement("text", { "class": "label", x: 320, y: 314 }, "DONOR"));
      addArrow(svg, [199, 309], [441, 133], 0);
      addArrow(svg, [441, 309], [199, 133], 0);
    })();

    // Step 2: the ring 2 -> 5 -> 3 -> 2 from the six-family example
    (function () {
      var svg = byId("svg-ring");
      var size = 80;
      var gap = 30;
      addFamily(svg, 320, 40, size, "FAMILY 2", "PATIENT", "DONOR", gap);
      addFamily(svg, 540, 228, size, "FAMILY 5", "PATIENT", "DONOR", gap);
      addFamily(svg, 100, 228, size, "FAMILY 3", "PATIENT", "DONOR", gap);
      // each donor (lower square) gives to the next family's patient (upper square)
      addArrow(svg, [360, 190], [500, 262], -18);
      addArrow(svg, [500, 378], [140, 274], -30);
      addArrow(svg, [140, 362], [280, 84], 26);
      var pool = K.examplePool();
      var rings = K.findRings(pool, 3);
      var twoWayOnly = K.fastExactSolve(rings.filter(function (ring) { return ring.length === 2; }), 1).value;
      var withRings = K.fastExactSolve(rings, 1).value;
      byId("ring-two").textContent = String(Math.round(twoWayOnly));
      byId("ring-three").textContent = String(Math.round(withRings));
    })();

    // Step 3: one slider, the chance each ring goes ahead
    (function () {
      var input = byId("risk-p");
      function update() {
        var p = Number(input.value);
        var fraction = (p - Number(input.min)) / (Number(input.max) - Number(input.min));
        input.style.setProperty("--fill", (fraction * 100).toFixed(1) + "%");
        byId("risk-p-out").textContent = p.toFixed(2);
        Array.prototype.forEach.call(document.querySelectorAll(".risk-row"), function (row) {
          var k = Number(row.dataset.k);
          var chance = Math.pow(p, k);
          row.querySelector(".risk-bar i").style.width = (chance * 100).toFixed(1) + "%";
          setNumber(row.querySelector("[data-chance]"), chance * 100, 0, "pct");
          row.querySelector("[data-expected]").textContent = (k * chance).toFixed(2) + " expected";
        });
      }
      input.addEventListener("input", update);
      update();
    })();

    // Step 4: the answer, straight from the exported sweep
    function pBelow(key, threshold) {
      // Same idea as find_crossover in sweep.py: first p where the value drops under the threshold.
      for (var i = 0; i < rows.length; i++) {
        if (Number(rows[i][key]) < threshold) {
          if (i === 0) { return Number(rows[i].p); }
          var before = rows[i - 1];
          var after = rows[i];
          var part = (threshold - after[key]) / (before[key] - after[key]);
          return Number(after.p) + (Number(before.p) - Number(after.p)) * part;
        }
      }
      return null;
    }
    if (RESULTS) {
      var countZero = pBelow("gain_by_count", 0);
      byId("fact-count").textContent = countZero !== null ? "Loses transplants below p " + countZero.toFixed(2) : "Never loses transplants here";
      byId("fact-expected").textContent = crossover !== null ? "3-way adds 5%+ only above p " + crossover.toFixed(2) : "3-way always adds 5%+";
      byId("answer-source").textContent = RESULTS.sweep.families + " families × " + RESULTS.sweep.pools + " pools · ILP";
    } else {
      byId("fact-count").textContent = "No results yet";
      byId("fact-expected").textContent = "Run web/export_results.py";
    }

    var answerFigure = byId("answer-fig");
    function drawAnswer(animate) {
      if (!RESULTS || rows.length === 0) { return; }
      var W = answerFigure.clientWidth;
      var H = answerFigure.clientHeight;
      if (W === 0 || H === 0) { return; }
      var margin = { left: 52, right: 16, top: 18, bottom: 34 };
      var pMax = Number(rows[0].p);
      var pMin = Number(rows[rows.length - 1].p);
      var low = 0;
      var high = 5;
      rows.forEach(function (row) {
        low = Math.min(low, row.gain_by_count, row.gain_by_expected);
        high = Math.max(high, row.gain_by_count, row.gain_by_expected);
      });
      low = Math.floor(low / 10) * 10;
      high = Math.ceil(high / 10) * 10;
      function xOf(p) { return margin.left + (pMax - p) / (pMax - pMin) * (W - margin.left - margin.right); }
      function yOf(v) { return margin.top + (high - v) / (high - low) * (H - margin.top - margin.bottom); }
      var parts = [];
      for (var tick = low; tick <= high; tick += 10) {
        parts.push('<line class="' + (tick === 0 ? "zero" : "axis") + '" x1="' + margin.left + '" x2="' + (W - margin.right) + '" y1="' + yOf(tick).toFixed(1) + '" y2="' + yOf(tick).toFixed(1) + '"/>');
        parts.push('<text x="' + (margin.left - 12) + '" y="' + yOf(tick).toFixed(1) + '" text-anchor="end" dominant-baseline="middle">' + tick + "%</text>");
      }
      rows.forEach(function (row) {
        parts.push('<text x="' + xOf(row.p).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle">' + Number(row.p).toFixed(1) + "</text>");
      });
      parts.push('<line x1="' + margin.left + '" x2="' + (W - margin.right) + '" y1="' + yOf(5).toFixed(1) + '" y2="' + yOf(5).toFixed(1) + '" stroke="var(--ink-3)" stroke-dasharray="2 5"/>');
      if (crossover !== null) {
        var x = xOf(crossover).toFixed(1);
        parts.push('<line x1="' + x + '" x2="' + x + '" y1="' + margin.top + '" y2="' + (H - margin.bottom) + '" stroke="var(--red)" stroke-dasharray="1 4"/>');
        parts.push('<text x="' + (Number(x) + 10) + '" y="' + (margin.top + 6) + '" style="fill:var(--red)">p ' + crossover.toFixed(2) + "</text>");
      }
      [["gain_by_expected", "var(--ink)"], ["gain_by_count", "var(--red)"]].forEach(function (line) {
        var d = rows.map(function (row, index) {
          return (index === 0 ? "M" : "L") + xOf(row.p).toFixed(1) + " " + yOf(row[line[0]]).toFixed(1);
        }).join(" ");
        parts.push('<path class="line" data-line style="stroke:' + line[1] + ';stroke-width:2.4" d="' + d + '"/>');
        rows.forEach(function (row) {
          parts.push('<rect x="' + (xOf(row.p) - 4.5).toFixed(1) + '" y="' + (yOf(row[line[0]]) - 4.5).toFixed(1) + '" width="9" height="9" style="fill:var(--bg);stroke:' + line[1] + ';stroke-width:1.6"/>');
        });
      });
      answerFigure.innerHTML = '<svg viewBox="0 0 ' + W + " " + H + '">' + parts.join("") + "</svg>";
      Array.prototype.forEach.call(answerFigure.querySelectorAll("[data-line]"), function (path) {
        var pathLength = path.getTotalLength();
        path.style.strokeDasharray = pathLength + " " + pathLength;
        path.style.strokeDashoffset = animate && !REDUCE_MOTION ? String(pathLength) : "0";
        if (animate && !REDUCE_MOTION) {
          requestAnimationFrame(function () { requestAnimationFrame(function () { path.style.strokeDashoffset = "0"; }); });
        }
      });
    }
    if (!RESULTS) {
      answerFigure.innerHTML = '<div class="empty-note"><span class="micro">No sweep results yet</span><code>uv run python web/export_results.py</code></div>';
    }
    var answerResize = new ResizeObserver(function () { drawAnswer(false); });
    answerResize.observe(answerFigure);

    // Each step plays in when it scrolls into view, and again next time.
    var stepObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var wasIn = entry.target.classList.contains("in");
        entry.target.classList.toggle("in", entry.isIntersecting);
        if (entry.isIntersecting && !wasIn && entry.target.id === "step-answer") { drawAnswer(true); }
      });
    }, { root: homeElement, threshold: 0.25 });
    Array.prototype.forEach.call(homeElement.querySelectorAll(".step, .takeaway"), function (element) {
      stepObserver.observe(element);
    });

    // --- explore: the four working parts on a turning ring ---
    function glyph(kind) {
      var parts = [];
      if (kind === "demo") {
        var six = [];
        for (var i = 0; i < 6; i++) {
          var a = (i / 6) * Math.PI * 2 - Math.PI / 2;
          six.push([60 + Math.cos(a) * 46, 52 + Math.sin(a) * 30]);
        }
        parts.push('<ellipse cx="60" cy="52" rx="46" ry="30" class="g-faint"/>');
        parts.push('<path class="g-red" d="M' + six[1].join(" ") + " L" + six[4].join(" ") + " L" + six[2].join(" ") + 'Z"/>');
        parts.push('<path class="g-ink" d="M' + six[0].join(" ") + " L" + six[3].join(" ") + '"/>');
        six.forEach(function (p) { parts.push('<rect x="' + (p[0] - 4) + '" y="' + (p[1] - 4) + '" width="8" height="8"/>'); });
      }
      if (kind === "lab") {
        var many = [];
        for (var k = 0; k < 18; k++) {
          var b = (k / 18) * Math.PI * 2;
          many.push([60 + Math.cos(b) * 50, 52 + Math.sin(b) * 32]);
        }
        for (var m = 0; m < 18; m++) {
          parts.push('<path class="g-faint" d="M' + many[m].join(" ") + " L" + many[(m * 7 + 5) % 18].join(" ") + '"/>');
        }
        parts.push('<path class="g-ink" d="M' + many[2].join(" ") + " L" + many[9].join(" ") + " L" + many[14].join(" ") + 'Z"/>');
        many.forEach(function (p) { parts.push('<rect x="' + (p[0] - 2.5) + '" y="' + (p[1] - 2.5) + '" width="5" height="5"/>'); });
      }
      if (kind === "sweep") {
        parts.push('<path class="g-faint" d="M4 86 H116 M4 12 V86"/>');
        parts.push('<path class="g-ink" d="M10 22 L30 34 L50 44 L70 52 L90 54 L110 54"/>');
        parts.push('<path class="g-red" d="M10 22 L30 42 L50 58 L70 70 L90 78 L110 84"/>');
        parts.push('<path class="g-faint" stroke-dasharray="3 3" d="M37 12 V86"/>');
      }
      if (kind === "proof") {
        for (var r = 0; r < 5; r++) {
          for (var c = 0; c < 5; c++) {
            parts.push('<rect class="g-fill" x="' + (22 + c * 16) + '" y="' + (8 + r * 16) + '" width="12" height="12"/>');
          }
        }
      }
      return '<svg viewBox="0 0 120 96" aria-hidden="true">' + parts.join("") + "</svg>";
    }

    var modules = [
      { key: "demo", label: "Demo", big: "6", meta: "Families · greedy vs exact" },
      { key: "lab", label: "Lab", big: "Live", meta: "Any pool · any p" },
      { key: "sweep", label: "Sweep", big: crossover !== null ? crossover.toFixed(2) : "—", meta: "Crossover p" },
      { key: "proof", label: "Proof", big: agree !== null ? agree + "/" + total : "—", meta: "Exact = ILP" }
    ];
    var carousel = new Carousel(byId("home-carousel"), {
      size: function (width) {
        var cardWidth = clamp(width * 0.24, 220, 280);
        return { width: cardWidth, height: cardWidth * 1.3 };
      },
      render: function (module) {
        return '<div class="module-card">' +
          '<div class="panel-label"><span class="micro on">' + module.label + "</span></div>" +
          '<div class="glyph">' + glyph(module.key) + "</div>" +
          '<div class="row"><span class="big num">' + module.big + '</span><span class="micro" style="text-align:right">' + module.meta + "</span></div>" +
          "</div>";
      },
      onFocus: function (index) {
        byId("home-index").textContent = "0" + (index + 1) + " / 0" + modules.length;
      },
      onPick: function (index, module) { go(module.key); }
    });
    carousel.setItems(modules, false);
    byId("home-prev").addEventListener("click", function () { carousel.turn(-1); });
    byId("home-next").addEventListener("click", function () { carousel.turn(1); });

    views.home = {
      element: homeElement,
      carousels: [carousel],
      graphs: kidney ? [kidney] : [],
      enter: function () {
        homeElement.scrollTop = 0;
        if (kidney) { kidney.scroll = 0; kidney.enter(0.45); }
        try { homeElement.focus({ preventScroll: true }); } catch (error) { /* older browsers */ }
      }
    };
  })();

  // ---------- DEMO: the 6-family worked example ----------
  (function () {
    var pool = K.examplePool();
    var rings = K.findRings(pool, 3);
    var p = 1;
    var shownSolver = "exact";
    var greedyPlan = [];
    var exactPlan = [];

    var familyRows = byId("demo-families");
    pool.families.forEach(function (family) {
      var row = document.createElement("div");
      row.className = "fam-row";
      row.dataset.id = String(family.id);
      row.innerHTML = '<span class="id"></span><span class="blood"></span><span class="giv">·</span><span class="blood"></span>';
      row.children[0].textContent = String(family.id);
      row.children[1].textContent = family.patient;
      row.children[3].textContent = family.donor;
      row.addEventListener("mouseenter", function () { graph.markedId = family.id; });
      row.addEventListener("mouseleave", function () { graph.markedId = null; });
      familyRows.appendChild(row);
    });
    byId("demo-arrows").textContent = pool.arrows.length + " arrows · " + rings.length + " rings";

    var graph = new Graph3D(byId("demo-graph"), {
      onHover: function (id) {
        Array.prototype.forEach.call(familyRows.children, function (row) {
          row.classList.toggle("hot", Number(row.dataset.id) === id);
        });
      }
    });
    graph.setPool(pool);

    function inPlan(plan, ring) {
      return plan.some(function (other) { return samePlan(other, ring); });
    }

    var carousel = new Carousel(byId("demo-rings"), {
      size: ringCardSize,
      render: function (ring) {
        var tags = [];
        tags.push({ text: "G", cls: inPlan(greedyPlan, ring) ? "on" : "" });
        tags.push({ text: "E", cls: inPlan(exactPlan, ring) ? "on" : "" });
        return ringCard(ring, p, tags);
      },
      onFocus: function (index, ring) { graph.setFocus(ring); }
    });

    function update() {
      greedyPlan = K.greedySolve(rings, p);
      exactPlan = K.exactSolve(rings, p);
      var greedyValue = K.planValue(greedyPlan, p);
      var exactValue = K.planValue(exactPlan, p);
      setNumber(byId("demo-greedy-value"), greedyValue, 2);
      setNumber(byId("demo-exact-value"), exactValue, 2);
      setNumber(byId("demo-delta"), exactValue - greedyValue, 2, "signed");
      byId("demo-greedy-plan").textContent = planText(greedyPlan);
      byId("demo-exact-plan").textContent = planText(exactPlan);
      graph.setPlan(shownSolver === "greedy" ? greedyPlan : exactPlan);
      carousel.refreshCards();
    }

    var seg = new Seg(byId("demo-p"), function (data) {
      p = Number(data.p);
      update();
    });

    Array.prototype.forEach.call(document.querySelectorAll("#view-demo .solver"), function (button) {
      button.addEventListener("click", function () {
        shownSolver = button.dataset.solver;
        Array.prototype.forEach.call(document.querySelectorAll("#view-demo .solver"), function (other) {
          other.classList.toggle("on", other === button);
        });
        graph.setPlan(shownSolver === "greedy" ? greedyPlan : exactPlan);
      });
    });

    carousel.setItems(rings, false);
    update();

    views.demo = {
      element: byId("view-demo"),
      carousels: [carousel],
      graphs: [graph],
      segs: [seg],
      enter: function () {
        graph.grow.value = 0.2;
        carousel.setItems(rings, true);
        update();
      }
    };
  })();

  // ---------- LAB: any pool, solved live ----------
  (function () {
    var familiesInput = byId("lab-n");
    var seedInput = byId("lab-seed");
    var pInput = byId("lab-p");
    var state = { n: 14, seed: 3, p: 0.7, policy: "expected" };
    var pool = null;
    var rings = [];
    var twoWayRings = [];
    var countResult = null;
    var plans = {};
    var pending = false;

    var graph = new Graph3D(byId("lab-graph"), {});
    var carousel = new Carousel(byId("lab-rings"), {
      size: ringCardSize,
      emptyText: "No rings in this plan",
      render: function (ring) { return ringCard(ring, state.p, []); },
      onFocus: function (index, ring) { graph.setFocus(ring); }
    });

    function setFill(input) {
      var fraction = (Number(input.value) - Number(input.min)) / (Number(input.max) - Number(input.min));
      input.style.setProperty("--fill", (fraction * 100).toFixed(1) + "%");
    }

    function rebuild() {
      pool = K.makePool(state.n, state.seed);
      rings = K.findRings(pool, 3);
      twoWayRings = rings.filter(function (ring) { return ring.length === 2; });
      // Picked by count = picked as if p were 1.0, the same plan for every p (like sweep.py).
      countResult = K.fastExactSolve(rings, 1, 500);
      graph.setPool(pool);
      setNumber(byId("lab-arrows"), pool.arrows.length, 0);
      setNumber(byId("lab-ring-count"), rings.length, 0);
      plans = {};
      solve(true);
    }

    function solve(spinIn) {
      var p = state.p;
      var startTime = performance.now();
      var twoWay = K.fastExactSolve(twoWayRings, p, 300);
      var expected = K.fastExactSolve(rings, p, 500);
      var greedy = K.greedySolve(rings, p);
      var milliseconds = performance.now() - startTime;

      var oldPlan = plans[state.policy];
      plans = { two: twoWay.plan, count: countResult.plan, expected: expected.plan, greedy: greedy };
      var values = {
        two: K.planValue(twoWay.plan, p),
        count: K.planValue(countResult.plan, p),
        expected: K.planValue(expected.plan, p),
        greedy: K.planValue(greedy, p)
      };
      var biggest = Math.max(values.two, values.count, values.expected, values.greedy, 0.0001);
      Array.prototype.forEach.call(document.querySelectorAll("#lab-policies .policy"), function (row) {
        var key = row.dataset.policy;
        setNumber(row.querySelector("[data-v]"), values[key], 2);
        row.querySelector(".bar i").style.width = (values[key] / biggest * 100).toFixed(1) + "%";
        var gainElement = row.querySelector("[data-g]");
        if (key === "two") {
          gainElement.textContent = "Baseline for gains";
        } else if (values.two === 0) {
          gainElement.textContent = "—";
        } else {
          setNumber(gainElement, (values[key] - values.two) / values.two * 100, 1, "percent");
        }
      });
      setNumber(byId("lab-time"), milliseconds, 0, "ms");
      var proven = twoWay.proven && expected.proven && countResult.proven;
      byId("lab-proof").textContent = proven ? "Exact · proven best" : "Best found in time";

      var plan = plans[state.policy];
      graph.setPlan(plan);
      if (spinIn || !oldPlan || !samePlan(oldPlan, plan)) {
        carousel.setItems(plan, spinIn === true);
      } else {
        carousel.refreshCards();
      }
    }

    // While the p slider moves, solve at most once per frame.
    function solveSoon() {
      if (pending) { return; }
      pending = true;
      requestAnimationFrame(function () { pending = false; solve(false); });
    }

    familiesInput.addEventListener("input", function () {
      state.n = Number(familiesInput.value);
      byId("lab-n-out").textContent = String(state.n);
      setFill(familiesInput);
      rebuild();
    });
    pInput.addEventListener("input", function () {
      state.p = Number(pInput.value);
      byId("lab-p-out").textContent = state.p.toFixed(2);
      setFill(pInput);
      solveSoon();
    });
    function setSeed(seed) {
      state.seed = Math.max(0, Math.floor(Number(seed) || 0));
      seedInput.value = String(state.seed);
      rebuild();
    }
    seedInput.addEventListener("change", function () { setSeed(seedInput.value); });
    byId("lab-seed-down").addEventListener("click", function () { setSeed(state.seed - 1); });
    byId("lab-seed-up").addEventListener("click", function () { setSeed(state.seed + 1); });
    byId("lab-seed-random").addEventListener("click", function () { setSeed(Math.floor(Math.random() * 10000)); });

    Array.prototype.forEach.call(document.querySelectorAll("#lab-policies .policy"), function (row) {
      row.addEventListener("click", function () {
        state.policy = row.dataset.policy;
        Array.prototype.forEach.call(document.querySelectorAll("#lab-policies .policy"), function (other) {
          other.classList.toggle("on", other === row);
        });
        graph.setPlan(plans[state.policy]);
        carousel.setItems(plans[state.policy], true);
      });
    });

    setFill(familiesInput);
    setFill(pInput);
    rebuild();

    views.lab = {
      element: byId("view-lab"),
      carousels: [carousel],
      graphs: [graph],
      enter: function () {
        graph.grow.value = 0.2;
        carousel.setItems(plans[state.policy] || [], true);
      }
    };
  })();

  // ---------- SWEEP: the headline result ----------
  (function () {
    var figure = byId("sweep-fig");
    var mode = "gain";
    var scrubIndex = 2;
    var rows = RESULTS ? RESULTS.sweep.rows : [];
    var crossover = RESULTS && RESULTS.sweep.crossover !== null ? Number(RESULTS.sweep.crossover) : null;
    var threshold = RESULTS ? Number(RESULTS.sweep.threshold) : 5;

    var SERIES = {
      gain: [
        { key: "gain_by_expected", name: "3-way · by expected", colour: "var(--ink)", swatch: "" },
        { key: "gain_by_count", name: "3-way · by count", colour: "var(--red)", swatch: "red" }
      ],
      total: [
        { key: "three_by_expected", name: "3-way · by expected", colour: "var(--ink)", swatch: "" },
        { key: "three_by_count", name: "3-way · by count", colour: "var(--red)", swatch: "red" },
        { key: "two_way", name: "2-way only", colour: "var(--ink-3)", swatch: "dash", dashed: true }
      ]
    };

    if (!RESULTS) {
      figure.innerHTML = '<div class="empty-note"><span class="micro">No sweep results yet</span><code>uv run python web/export_results.py</code></div>';
      byId("sweep-cross").textContent = "—";
      byId("sweep-meta").textContent = "Results not exported yet";
    } else {
      byId("sweep-meta").textContent = RESULTS.sweep.families + " families × " + RESULTS.sweep.pools + " pools · ILP";
    }

    function niceStep(range) {
      var steps = [0.5, 1, 2, 5, 10, 20, 50];
      for (var i = 0; i < steps.length; i++) {
        if (range / steps[i] <= 6) { return steps[i]; }
      }
      return 100;
    }

    var svg = null;
    function draw(animateLines) {
      if (!RESULTS || rows.length === 0) { return; }
      var W = figure.clientWidth;
      var H = figure.clientHeight;
      if (W === 0 || H === 0) { return; }
      var margin = { left: 44, right: 14, top: 14, bottom: 28 };
      var pMax = rows[0].p;
      var pMin = rows[rows.length - 1].p;
      function xOf(p) { return margin.left + (pMax - p) / (pMax - pMin) * (W - margin.left - margin.right); }

      var series = SERIES[mode];
      var low = Infinity;
      var high = -Infinity;
      rows.forEach(function (row) {
        series.forEach(function (one) {
          low = Math.min(low, Number(row[one.key]));
          high = Math.max(high, Number(row[one.key]));
        });
      });
      if (mode === "gain") {
        low = Math.min(low, 0);
        high = Math.max(high, threshold);
      }
      var step = niceStep(high - low);
      low = Math.floor(low / step) * step;
      high = Math.ceil(high / step) * step;
      function yOf(value) { return margin.top + (high - value) / (high - low) * (H - margin.top - margin.bottom); }

      var parts = [];
      for (var tick = low; tick <= high + 1e-9; tick = tick + step) {
        var y = yOf(tick).toFixed(1);
        parts.push('<line class="' + (Math.abs(tick) < 1e-9 && mode === "gain" ? "zero" : "axis") + '" x1="' + margin.left + '" x2="' + (W - margin.right) + '" y1="' + y + '" y2="' + y + '"/>');
        var label = (Math.round(tick * 10) / 10) + (mode === "gain" ? "%" : "");
        parts.push('<text x="' + (margin.left - 10) + '" y="' + y + '" text-anchor="end" dominant-baseline="middle">' + label + "</text>");
      }
      rows.forEach(function (row) {
        parts.push('<text x="' + xOf(row.p).toFixed(1) + '" y="' + (H - 6) + '" text-anchor="middle">' + Number(row.p).toFixed(1) + "</text>");
      });
      if (mode === "gain") {
        var thresholdY = yOf(threshold).toFixed(1);
        parts.push('<line x1="' + margin.left + '" x2="' + (W - margin.right) + '" y1="' + thresholdY + '" y2="' + thresholdY + '" stroke="var(--ink-3)" stroke-dasharray="2 4"/>');
        parts.push('<text x="' + (W - margin.right) + '" y="' + (Number(thresholdY) - 8) + '" text-anchor="end">5% bar</text>');
      }
      if (crossover !== null) {
        var crossX = xOf(crossover).toFixed(1);
        parts.push('<line x1="' + crossX + '" x2="' + crossX + '" y1="' + margin.top + '" y2="' + (H - margin.bottom) + '" stroke="var(--red)" stroke-width="1" stroke-dasharray="1 3"/>');
        parts.push('<text x="' + (Number(crossX) + 8) + '" y="' + (margin.top + 4) + '" style="fill:var(--red)">p ' + crossover.toFixed(2) + "</text>");
      }
      parts.push('<line id="sweep-scrub" y1="' + margin.top + '" y2="' + (H - margin.bottom) + '" stroke="var(--ink-2)"/>');
      series.forEach(function (one) {
        var d = rows.map(function (row, index) {
          return (index === 0 ? "M" : "L") + xOf(row.p).toFixed(1) + " " + yOf(Number(row[one.key])).toFixed(1);
        }).join(" ");
        parts.push('<path class="line" data-line style="stroke:' + one.colour + '" d="' + d + '"' + (one.dashed ? ' data-dashed="1"' : "") + "/>");
        rows.forEach(function (row, index) {
          parts.push('<rect class="pt" data-index="' + index + '" x="' + (xOf(row.p) - 3.5).toFixed(1) + '" y="' + (yOf(Number(row[one.key])) - 3.5).toFixed(1) + '" width="7" height="7" style="fill:var(--bg);stroke:' + one.colour + '"/>');
        });
      });
      parts.push('<rect id="sweep-hit" x="0" y="0" width="' + W + '" height="' + H + '" fill="transparent"/>');

      figure.innerHTML = '<svg viewBox="0 0 ' + W + " " + H + '">' + parts.join("") + "</svg>";
      svg = figure.firstChild;

      // Draw the lines in, like a pen.
      Array.prototype.forEach.call(svg.querySelectorAll("[data-line]"), function (path) {
        var length = path.getTotalLength();
        if (path.dataset.dashed) {
          path.style.strokeDasharray = "4 4";
          return;
        }
        path.style.strokeDasharray = length + " " + length;
        path.style.strokeDashoffset = animateLines && !REDUCE_MOTION ? String(length) : "0";
        if (animateLines && !REDUCE_MOTION) {
          requestAnimationFrame(function () { requestAnimationFrame(function () { path.style.strokeDashoffset = "0"; }); });
        }
      });

      var hit = svg.querySelector("#sweep-hit");
      function scrubAt(event) {
        var box = svg.getBoundingClientRect();
        var x = event.clientX - box.left;
        var best = 0;
        rows.forEach(function (row, index) {
          if (Math.abs(xOf(row.p) - x) < Math.abs(xOf(rows[best].p) - x)) { best = index; }
        });
        setScrub(best);
      }
      hit.addEventListener("pointermove", scrubAt);
      hit.addEventListener("pointerdown", scrubAt);
      draw.xOf = xOf;
      setScrub(scrubIndex);
    }

    function setScrub(index) {
      scrubIndex = index;
      var row = rows[index];
      if (!row) { return; }
      if (svg && draw.xOf) {
        var line = svg.querySelector("#sweep-scrub");
        var x = draw.xOf(row.p).toFixed(1);
        line.setAttribute("x1", x);
        line.setAttribute("x2", x);
        Array.prototype.forEach.call(svg.querySelectorAll(".pt"), function (point) {
          point.style.fill = Number(point.dataset.index) === index ? point.style.stroke : "var(--bg)";
        });
      }
      byId("sweep-read-p").textContent = Number(row.p).toFixed(1);
      var readout = byId("sweep-read");
      if (readout.children.length !== SERIES[mode].length) {
        readout.innerHTML = SERIES[mode].map(function (one) {
          return '<div class="read-row"><i class="' + one.swatch + '"></i><span class="micro">' + one.name + '</span><b class="num">0</b></div>';
        }).join("");
      }
      SERIES[mode].forEach(function (one, seriesIndex) {
        var valueElement = readout.children[seriesIndex].querySelector("b");
        if (mode === "gain") {
          setNumber(valueElement, Number(row[one.key]), 1, "percent");
        } else {
          setNumber(valueElement, Number(row[one.key]), 2);
        }
      });
      Array.prototype.forEach.call(byId("sweep-chips").children, function (chip, chipIndex) {
        chip.classList.toggle("on", chipIndex === index);
      });
    }

    var chips = byId("sweep-chips");
    rows.forEach(function (row, index) {
      var chip = document.createElement("button");
      chip.className = "p-chip";
      chip.innerHTML = "<b class=\"num\"></b><span class=\"micro num\"></span>";
      chip.firstChild.textContent = Number(row.p).toFixed(1);
      chip.lastChild.textContent = signed(Number(row.gain_by_expected), 1) + "%";
      chip.addEventListener("click", function () { setScrub(index); });
      chips.appendChild(chip);
    });

    var seg = new Seg(byId("sweep-mode"), function (data) {
      mode = data.mode;
      byId("sweep-y-label").textContent = mode === "gain" ? "Gain over 2-way only" : "Expected transplants per pool";
      byId("sweep-read").innerHTML = "";
      draw(true);
    });

    var resizeObserver = new ResizeObserver(function () {
      if (views.sweep && views.sweep.element.classList.contains("active")) { draw(false); }
    });
    resizeObserver.observe(figure);

    views.sweep = {
      element: byId("view-sweep"),
      carousels: [],
      graphs: [],
      segs: [seg],
      enter: function () {
        if (crossover !== null) { setNumber(byId("sweep-cross"), crossover, 2); }
        byId("sweep-read").innerHTML = "";
        requestAnimationFrame(function () { draw(true); });
      }
    };
  })();

  // ---------- PROOF: Exact vs ILP on 100 pools ----------
  (function () {
    var cellsElement = byId("proof-cells");
    var detail = byId("proof-detail");
    var runButton = byId("proof-run");
    var comparison = RESULTS ? RESULTS.comparison : null;
    var pools = comparison ? comparison.pools : [];
    var browserValues = {};
    var selected = 0;
    var running = false;

    if (!comparison) {
      detail.innerHTML = '<div class="empty-note"><span class="micro">No comparison yet</span><code>uv run python web/export_results.py</code></div>';
      runButton.disabled = true;
      byId("proof-meta").textContent = "Results not exported yet";
    } else {
      byId("proof-meta").textContent = pools.length + " pools · " + comparison.families + " families · p " +
        comparison.p_values.map(function (p) { return Number(p).toFixed(1); }).join(" and ");
      byId("proof-total").textContent = String(pools.length);
    }

    pools.forEach(function (pool, index) {
      var cell = document.createElement("button");
      cell.className = "cell" + (pool.agree ? "" : " bad");
      cell.setAttribute("aria-label", "Pool seed " + pool.seed);
      cell.addEventListener("mouseenter", function () { select(index); });
      cell.addEventListener("focus", function () { select(index); });
      cell.addEventListener("click", function () { select(index); });
      cellsElement.appendChild(cell);
    });

    function select(index) {
      selected = index;
      Array.prototype.forEach.call(cellsElement.children, function (cell, cellIndex) {
        cell.classList.toggle("on", cellIndex === index);
      });
      var pool = pools[index];
      if (!pool) { return; }
      var html = '<div class="panel-label"><span class="micro on">Seed ' + Number(pool.seed) + '</span><span class="micro">' +
        Number(pool.rings) + " rings</span></div>";
      html += '<div class="detail-table" style="grid-template-columns:auto 1fr 1fr 1fr">';
      html += '<span class="micro">p</span><span class="micro" style="text-align:right">Exact</span><span class="micro" style="text-align:right">ILP</span><span class="micro" style="text-align:right">Browser</span>';
      pool.values.forEach(function (value, valueIndex) {
        var browser = browserValues[index] ? browserValues[index][valueIndex].toFixed(3) : "—";
        html += '<span class="micro on">' + Number(value.p).toFixed(1) + "</span><b class=\"num\">" + Number(value.exact).toFixed(3) +
          "</b><b class=\"num\">" + Number(value.ilp).toFixed(3) + "</b><b class=\"num\">" + browser + "</b>";
      });
      html += "</div>";
      html += '<span class="micro">' + (pool.agree ? "Same value · agree" : "Different value · mismatch") + "</span>";
      detail.innerHTML = html;
    }

    function animateAgreeCount() {
      if (!comparison) { return; }
      setNumber(byId("proof-agree"), pools.length - comparison.mismatches, 0);
    }

    // Re-run every pool with the browser's own copy of the code, and compare with the ILP.
    runButton.addEventListener("click", function () {
      if (running || !comparison) { return; }
      running = true;
      runButton.disabled = true;
      browserValues = {};
      var matches = 0;
      Array.prototype.forEach.call(cellsElement.children, function (cell) { cell.className = "cell idle"; });
      byId("proof-browser").textContent = "0/" + pools.length;
      var index = 0;
      function work() {
        var perFrame = REDUCE_MOTION ? pools.length : 2;
        for (var k = 0; k < perFrame && index < pools.length; k++, index++) {
          var pool = pools[index];
          var rings = K.findRings(K.makePool(comparison.families, pool.seed), 3);
          var values = pool.values.map(function (value) { return K.fastExactSolve(rings, Number(value.p), 2000).value; });
          browserValues[index] = values;
          var same = values.every(function (value, valueIndex) { return Math.abs(value - Number(pool.values[valueIndex].ilp)) < 1e-9; });
          if (same) { matches++; }
          var cell = cellsElement.children[index];
          cell.className = "cell scan";
          (function (cellToSettle, isSame) {
            setTimeout(function () { cellToSettle.className = "cell " + (isSame ? "ok" : "bad"); }, 160);
          })(cell, same);
          byId("proof-browser").textContent = matches + "/" + pools.length;
        }
        if (index < pools.length) {
          requestAnimationFrame(work);
        } else {
          running = false;
          runButton.disabled = false;
          runButton.textContent = "Run again";
          select(selected);
        }
      }
      requestAnimationFrame(work);
    });

    if (comparison) { select(0); }

    views.proof = {
      element: byId("view-proof"),
      carousels: [],
      graphs: [],
      enter: function () {
        byId("proof-agree").textContent = "0";
        if (byId("proof-agree")._tween) { byId("proof-agree")._tween.spring.value = 0; }
        animateAgreeCount();
      }
    };
  })();

  // 3D glass: panels lean towards the pointer and catch a moving highlight.
  function attachTilt(element) {
    element.addEventListener("pointermove", function (event) {
      if (event.pointerType === "touch") { return; }
      var box = element.getBoundingClientRect();
      var x = (event.clientX - box.left) / box.width;
      var y = (event.clientY - box.top) / box.height;
      element.style.setProperty("--ry", ((x - 0.5) * 7).toFixed(2) + "deg");
      element.style.setProperty("--rx", ((0.5 - y) * 6).toFixed(2) + "deg");
      element.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
      element.style.setProperty("--my", (y * 100).toFixed(1) + "%");
      element.style.setProperty("--sheen", "1");
    });
    element.addEventListener("pointerleave", function () {
      element.style.setProperty("--ry", "0deg");
      element.style.setProperty("--rx", "0deg");
      element.style.setProperty("--sheen", "0");
    });
  }
  if (!REDUCE_MOTION) {
    Array.prototype.forEach.call(document.querySelectorAll("[data-tilt]"), attachTilt);
  }

  // =================================================================
  // 5. Router and intro
  // =================================================================
  var currentView = null;
  var navMark = document.querySelector(".nav-mark");
  var nav = document.querySelector(".nav");

  function placeNavMark() {
    var on = nav.querySelector("button.on");
    if (!on) { navMark.style.opacity = "0"; return; }
    navMark.style.opacity = "1";
    navMark.style.width = Math.max(0, on.offsetWidth - 28) + "px";
    navMark.style.transform = "translateX(" + (on.offsetLeft + 14) + "px)";
  }

  function setVisible(view, visible) {
    view.carousels.forEach(function (carousel) { carousel.visible = visible; carousel.dirty = true; });
    view.graphs.forEach(function (graph) { graph.visible = visible; });
  }

  function go(name, fromHash) {
    if (!views[name]) { name = "home"; }
    if (name === currentView) { return; }
    hideTip();
    var previous = currentView ? views[currentView] : null;
    var next = views[name];
    if (previous) {
      var leavingElement = previous.element;
      leavingElement.classList.remove("active");
      leavingElement.classList.add("leaving");
      setTimeout(function () { leavingElement.classList.remove("leaving"); }, 460);
      setTimeout(function () { if (!leavingElement.classList.contains("active")) { setVisible(previous, false); } }, 460);
    }
    next.element.classList.add("active");
    next.element.scrollTop = 0;
    setVisible(next, true);
    if (next.enter) { next.enter(); }
    (next.segs || []).forEach(function (seg) { seg.refresh(); });
    currentView = name;
    document.body.classList.toggle("inside", name !== "home");

    Array.prototype.forEach.call(nav.querySelectorAll("button"), function (button) {
      button.classList.toggle("on", button.dataset.go === name);
    });
    placeNavMark();
    if (!fromHash) {
      try { history.replaceState(null, "", "#" + name); } catch (error) { /* some sandboxes block this */ }
    }
  }

  Array.prototype.forEach.call(document.querySelectorAll("[data-go]"), function (button) {
    button.addEventListener("click", function () { go(button.dataset.go); });
  });
  window.addEventListener("hashchange", function () { go(location.hash.slice(1), true); });
  window.addEventListener("resize", function () {
    placeNavMark();
    if (currentView && views[currentView].segs) {
      views[currentView].segs.forEach(function (seg) { seg.refresh(); });
    }
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") { go("home"); }
  });

  var intro = byId("intro");
  var introDone = false;
  function finishIntro() {
    if (introDone) { return; }
    introDone = true;
    intro.classList.add("gone");
    document.body.classList.add("ready");
    go(location.hash.slice(1) || "home", true);
  }
  intro.addEventListener("click", finishIntro);
  setTimeout(finishIntro, REDUCE_MOTION ? 0 : 2300);
})();
