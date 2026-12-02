// kidney3d.js: the glass kidney on the landing page, drawn with plain WebGL (no libraries).
//
// How it works:
//   1. buildKidneyMesh() makes the shape in code: a squashed sphere bent into a bean,
//      with a dent (the hilum) where three tubes come out: renal vein, renal artery, ureter.
//   2. The headline word that sits BEHIND the kidney is also painted into a texture.
//      The glass shader looks that texture up slightly off to the side (refraction),
//      so the word bends through the glass like a real lens.
//   3. Everything that moves (spin, tilt, scale, reveal) uses springs, so it feels soft.

var KidneyScene = (function () {

  // ---------------------------------------------------------------
  // Tiny 3D maths (4x4 matrices stored as arrays of 16 numbers, column by column)
  // ---------------------------------------------------------------
  function multiply(a, b) {
    var out = new Float32Array(16);
    for (var column = 0; column < 4; column++) {
      for (var row = 0; row < 4; row++) {
        var sum = 0;
        for (var k = 0; k < 4; k++) { sum += a[k * 4 + row] * b[column * 4 + k]; }
        out[column * 4 + row] = sum;
      }
    }
    return out;
  }
  function perspective(fieldOfView, aspect, near, far) {
    var f = 1 / Math.tan(fieldOfView / 2);
    var out = new Float32Array(16);
    out[0] = f / aspect; out[5] = f;
    out[10] = (far + near) / (near - far); out[11] = -1;
    out[14] = (2 * far * near) / (near - far);
    return out;
  }
  function translation(x, y, z) {
    var out = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
    return out;
  }
  function scaling(s) { return new Float32Array([s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, 0, 0, 0, 1]); }
  function rotationX(a) { var c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); }
  function rotationY(a) { var c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); }
  function rotationZ(a) { var c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); }

  function normalize(v) {
    var length = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1;
    return [v[0] / length, v[1] / length, v[2] / length];
  }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }

  // ---------------------------------------------------------------
  // The shape
  // ---------------------------------------------------------------
  function bodyPoint(u, v) {
    var sx = Math.sin(v) * Math.cos(u);
    var sy = Math.cos(v);
    var sz = Math.sin(v) * Math.sin(u);
    var x = 0.6 * sx * (1 + 0.06 * sy);
    var y = 1.0 * sy;
    var z = 0.42 * sz * (1 + 0.04 * sy);
    // Bean: the two ends bend towards the hilum side (+x)
    x = x + 0.26 * y * y;
    // The hilum: a soft dent in the middle of the inner side
    var innerSide = Math.max(sx, 0);
    var dent = 0.36 * Math.exp(-(y * y) / (0.34 * 0.34)) * Math.exp(-(sz * sz) / (0.55 * 0.55)) * Math.pow(innerSide, 1.4);
    x = x - dent;
    // Very gentle lobes so it reads as an organ, not a pill
    var lobes = 1 + 0.012 * Math.sin(6 * y + 1.3) * Math.cos(3 * u);
    return [x * lobes, y * lobes, z * lobes];
  }

  function bezier(p0, p1, p2, p3, t) {
    var s = 1 - t;
    var out = [];
    for (var i = 0; i < 3; i++) {
      out.push(s * s * s * p0[i] + 3 * s * s * t * p1[i] + 3 * s * t * t * p2[i] + t * t * t * p3[i]);
    }
    return out;
  }
  function bezierTangent(p0, p1, p2, p3, t) {
    var s = 1 - t;
    var out = [];
    for (var i = 0; i < 3; i++) {
      out.push(3 * s * s * (p1[i] - p0[i]) + 6 * s * t * (p2[i] - p1[i]) + 3 * t * t * (p3[i] - p2[i]));
    }
    return normalize(out);
  }

  function buildKidneyMesh() {
    var positions = [];
    var normals = [];
    var kinds = [];
    var indices = [];

    // --- body: one vertex at each pole, rings in between (no seam, no pinched poles) ---
    var around = 168;
    var rings = 104;
    var bodyStart = 0;
    positions.push(bodyPoint(0, 0));
    for (var ring = 1; ring < rings; ring++) {
      for (var a = 0; a < around; a++) {
        positions.push(bodyPoint((a / around) * Math.PI * 2, (ring / rings) * Math.PI));
      }
    }
    positions.push(bodyPoint(0, Math.PI));
    var northPole = 0;
    var southPole = positions.length - 1;
    function ringVertex(r, a) { return 1 + (r - 1) * around + (a % around); }
    for (var a1 = 0; a1 < around; a1++) {
      indices.push(northPole, ringVertex(1, a1 + 1), ringVertex(1, a1));
    }
    for (var r1 = 1; r1 < rings - 1; r1++) {
      for (var a2 = 0; a2 < around; a2++) {
        var topLeft = ringVertex(r1, a2);
        var topRight = ringVertex(r1, a2 + 1);
        var bottomLeft = ringVertex(r1 + 1, a2);
        var bottomRight = ringVertex(r1 + 1, a2 + 1);
        indices.push(topLeft, topRight, bottomLeft, topRight, bottomRight, bottomLeft);
      }
    }
    for (var a3 = 0; a3 < around; a3++) {
      indices.push(southPole, ringVertex(rings - 1, a3), ringVertex(rings - 1, a3 + 1));
    }
    var bodyCount = positions.length;

    // Smooth normals: add up each triangle's normal on its three corners.
    for (var n = 0; n < bodyCount; n++) { normals.push([0, 0, 0]); kinds.push(0); }
    var signedVolume = 0;
    for (var t = 0; t < indices.length; t += 3) {
      var pa = positions[indices[t]], pb = positions[indices[t + 1]], pc = positions[indices[t + 2]];
      var edge1 = [pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]];
      var edge2 = [pc[0] - pa[0], pc[1] - pa[1], pc[2] - pa[2]];
      var face = cross(edge1, edge2);
      signedVolume += dot(pa, cross(pb, pc));
      for (var corner = 0; corner < 3; corner++) {
        var normal = normals[indices[t + corner]];
        normal[0] += face[0]; normal[1] += face[1]; normal[2] += face[2];
      }
    }
    // Make sure every normal points outwards, whatever order the corners went in.
    var flip = signedVolume < 0 ? -1 : 1;
    for (var m = 0; m < bodyCount; m++) {
      var unit = normalize(normals[m]);
      normals[m] = [unit[0] * flip, unit[1] * flip, unit[2] * flip];
    }

    // --- tubes: start hidden inside the hilum, curve out, end in a rounded tip ---
    function addTube(p0, p1, p2, p3, startRadius, endRadius, kind) {
      var steps = 120;
      var sides = 28;
      var first = positions.length;
      var tangent = bezierTangent(p0, p1, p2, p3, 0);
      var side = Math.abs(tangent[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
      var frameNormal = normalize(cross(tangent, side));
      for (var i = 0; i <= steps; i++) {
        var along = i / steps;
        var centre = bezier(p0, p1, p2, p3, along);
        tangent = bezierTangent(p0, p1, p2, p3, along);
        // "Parallel transport": keep the ring from twisting as the tube bends
        var d = dot(frameNormal, tangent);
        frameNormal = normalize([frameNormal[0] - tangent[0] * d, frameNormal[1] - tangent[1] * d, frameNormal[2] - tangent[2] * d]);
        var binormal = cross(tangent, frameNormal);
        var baseRadius = startRadius + (endRadius - startRadius) * along;
        // Last 12%: a quarter circle down to a closed, rounded tip
        var tip = along > 0.88 ? (along - 0.88) / 0.12 : 0;
        var profile = Math.sqrt(Math.max(0, 1 - tip * tip));
        var radius = baseRadius * profile;
        for (var k = 0; k < sides; k++) {
          var angle = (k / sides) * Math.PI * 2;
          var radial = [
            frameNormal[0] * Math.cos(angle) + binormal[0] * Math.sin(angle),
            frameNormal[1] * Math.cos(angle) + binormal[1] * Math.sin(angle),
            frameNormal[2] * Math.cos(angle) + binormal[2] * Math.sin(angle)
          ];
          positions.push([centre[0] + radial[0] * radius, centre[1] + radial[1] * radius, centre[2] + radial[2] * radius]);
          // On the rounded tip the surface turns to face along the tube
          normals.push(normalize([
            radial[0] * profile + tangent[0] * tip,
            radial[1] * profile + tangent[1] * tip,
            radial[2] * profile + tangent[2] * tip
          ]));
          kinds.push(kind);
        }
      }
      for (var s = 0; s < steps; s++) {
        for (var q = 0; q < sides; q++) {
          var v00 = first + s * sides + q;
          var v01 = first + s * sides + ((q + 1) % sides);
          var v10 = first + (s + 1) * sides + q;
          var v11 = first + (s + 1) * sides + ((q + 1) % sides);
          indices.push(v00, v10, v01, v01, v10, v11);
        }
      }
    }
    // Renal vein, renal artery, ureter (same coordinates as the body, hilum near x = 0.24)
    addTube([0.08, 0.10, 0.04], [0.45, 0.16, 0.10], [0.70, 0.38, 0.06], [0.95, 0.66, 0.0], 0.085, 0.064, 1);
    addTube([0.08, 0.00, -0.08], [0.48, 0.02, -0.16], [0.80, 0.22, -0.22], [1.04, 0.42, -0.26], 0.058, 0.044, 2);
    addTube([0.08, -0.12, 0.02], [0.42, -0.30, 0.08], [0.50, -0.72, 0.10], [0.42, -1.24, 0.04], 0.05, 0.036, 3);

    // Centre the whole thing on its middle.
    var low = [Infinity, Infinity, Infinity];
    var high = [-Infinity, -Infinity, -Infinity];
    positions.forEach(function (p) {
      for (var i = 0; i < 3; i++) { low[i] = Math.min(low[i], p[i]); high[i] = Math.max(high[i], p[i]); }
    });
    var middle = [(low[0] + high[0]) / 2, (low[1] + high[1]) / 2, (low[2] + high[2]) / 2];

    var vertexData = new Float32Array(positions.length * 7);
    for (var v = 0; v < positions.length; v++) {
      vertexData[v * 7 + 0] = positions[v][0] - middle[0];
      vertexData[v * 7 + 1] = positions[v][1] - middle[1];
      vertexData[v * 7 + 2] = positions[v][2] - middle[2];
      vertexData[v * 7 + 3] = normals[v][0];
      vertexData[v * 7 + 4] = normals[v][1];
      vertexData[v * 7 + 5] = normals[v][2];
      vertexData[v * 7 + 6] = kinds[v];
    }
    return {
      vertices: vertexData,
      indices: new Uint16Array(indices),
      hilum: [0.24 - middle[0], 0 - middle[1], 0 - middle[2]],
      size: [high[0] - low[0], high[1] - low[1], high[2] - low[2]]
    };
  }

  // ---------------------------------------------------------------
  // Shaders
  // ---------------------------------------------------------------
  var VERTEX_SHADER = [
    "attribute vec3 aPosition;",
    "attribute vec3 aNormal;",
    "attribute float aKind;",
    "uniform mat4 uModel;",
    "uniform mat4 uViewProjection;",
    "varying vec3 vWorld;",
    "varying vec3 vNormal;",
    "varying vec3 vObject;",
    "varying float vKind;",
    "varying vec3 vObjectNormal;",
    "void main() {",
    "  vec4 world = uModel * vec4(aPosition, 1.0);",
    "  vWorld = world.xyz;",
    "  vNormal = mat3(uModel) * aNormal;",
    "  vObjectNormal = aNormal;",
    "  vObject = aPosition;",
    "  vKind = aKind;",
    "  gl_Position = uViewProjection * world;",
    "}"
  ].join("\n");

  var FRAGMENT_SHADER = [
    "precision highp float;",
    "uniform sampler2D uText;",
    "uniform vec2 uResolution;",
    "uniform vec3 uCamera;",
    "uniform vec3 uHilum;",
    "uniform float uTime;",
    "uniform float uAlpha;",
    "uniform vec3 uLens;",
    "varying vec3 vWorld;",
    "varying vec3 vNormal;",
    "varying vec3 vObject;",
    "varying float vKind;",
    "varying vec3 vObjectNormal;",
    // The 'mechanism' inside: circuit-board traces and little round pads, made from a grid.
    "float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }",
    "float circuit(vec2 p) {",
    "  vec2 cell = floor(p);",
    "  vec2 f = fract(p) - 0.5;",
    "  float pick = hash(cell);",
    "  float line = pick < 0.34 ? abs(f.y) : (pick < 0.68 ? abs(f.x) : abs(f.x - f.y) * 0.7071);",
    "  float trace = (1.0 - smoothstep(0.035, 0.07, line)) * step(0.3, hash(cell + 7.3));",
    "  float pad = (1.0 - smoothstep(0.05, 0.09, abs(length(f) - 0.16))) * step(0.78, hash(cell + 3.1));",
    "  return max(trace, pad);",
    "}",
    // Wrap the flat pattern round the 3D shape from three sides (triplanar mapping).
    "float wrapped(vec3 p, vec3 n) {",
    "  vec3 w = pow(abs(n), vec3(4.0));",
    "  w = w / (w.x + w.y + w.z);",
    "  return circuit(p.yz) * w.x + circuit(p.xz) * w.y + circuit(p.xy) * w.z;",
    "}",
    "void main() {",
    "  vec3 N = normalize(vNormal);",
    "  vec3 V = normalize(uCamera - vWorld);",
    "  float facing = clamp(dot(N, V), 0.0, 1.0);",
    "  float rim = pow(1.0 - facing, 3.0);",
    // Refraction: look up the word behind, pushed by the surface slope. Three slightly
    // different pushes for red, green and blue give a faint prism edge.
    "  vec2 uv = gl_FragCoord.xy / uResolution;",
    "  vec2 bend = N.xy * (0.03 + 0.07 * (1.0 - facing));",
    "  float textR = texture2D(uText, uv - bend * 1.00).a;",
    "  float textG = textR;",
    "  float textB = textR;",
    "  vec3 seenThrough = vec3(textR, textG, textB) * 0.5;",
    // Dark glass body: a little lighter towards the edges
    "  vec3 colour = mix(vec3(0.085, 0.085, 0.095), vec3(0.018, 0.018, 0.022), facing) + seenThrough;",
    // Inner structure: red lines fanning out from the hilum, like renal pyramids,
    // with a slow pulse running outwards along them.
    "  vec3 fromHilum = vObject - uHilum;",
    "  float hilumDistance = length(fromHilum.xy);",
    "  float fan = atan(fromHilum.y, -fromHilum.x);",
    "  float spokeCoord = fan * 11.0 / 3.14159;",
    "  float arcCoord = hilumDistance * 9.5;",
    "#ifdef THIN_LINES",
    "  float spokeGap = abs(fract(spokeCoord + 0.5) - 0.5);",
    "  float arcGap = abs(fract(arcCoord + 0.5) - 0.5);",
    "  float spokes = 1.0 - smoothstep(fwidth(spokeCoord) * 0.6, fwidth(spokeCoord) * 1.6, spokeGap);",
    "  float arcs = 1.0 - smoothstep(fwidth(arcCoord) * 0.6, fwidth(arcCoord) * 1.6, arcGap);",
    "#else",
    "  float spokes = smoothstep(0.99, 1.0, abs(sin(spokeCoord * 3.14159)));",
    "  float arcs = smoothstep(0.995, 1.0, abs(sin(arcCoord * 3.14159)));",
    "#endif",
    "  float lines = max(spokes, arcs * 0.55) * smoothstep(0.18, 0.4, hilumDistance);",
    "  float wave = fract(hilumDistance * 1.3 - uTime * 0.28);",
    "  float pulse = smoothstep(0.0, 0.06, wave) * (1.0 - smoothstep(0.06, 0.32, wave));",
    "  float isBody = 1.0 - step(0.5, vKind);",
    "  float isArtery = step(1.5, vKind) * (1.0 - step(2.5, vKind));",
    "  vec3 red = vec3(1.0, 0.23, 0.18);",
    "  colour += red * lines * (0.09 + 0.8 * pulse) * (1.0 - rim) * isBody;",
    "  colour += red * isArtery * (0.18 + 0.5 * (1.0 - facing)) * (0.6 + 0.4 * sin(uTime * 2.4));",
    // Light: a sharp key highlight, a softer fill, and long studio-softbox streaks
    "  vec3 keyLight = normalize(vec3(-0.45, 0.75, 0.6));",
    "  vec3 fillLight = normalize(vec3(0.75, -0.25, 0.5));",
    "  float key = pow(max(dot(N, normalize(keyLight + V)), 0.0), 120.0) * 1.5;",
    "  float fill = pow(max(dot(N, normalize(fillLight + V)), 0.0), 34.0) * 0.32;",
    "  vec3 R = reflect(-V, N);",
    "  float softbox = smoothstep(0.62, 0.9, R.y) * 0.32 + smoothstep(0.82, 0.98, -R.x) * 0.16;",
    "  colour += vec3(1.0) * (key + fill + softbox * (0.3 + 0.7 * rim));",
    "  colour += vec3(0.92, 0.93, 1.0) * rim * 0.75;",
    // The lens: where you look (the pointer), the glass clears and the mechanism shows.
    "  float lensDistance = distance(gl_FragCoord.xy, uLens.xy);",
    "  float lens = uLens.z > 1.0 ? 1.0 - smoothstep(uLens.z * 0.5, uLens.z, lensDistance) : 0.0;",
    "  float lensEdge = uLens.z > 1.0 ? 1.0 - smoothstep(0.0, 2.0, abs(lensDistance - uLens.z * 0.96)) : 0.0;",
    "  vec3 surfaceN = normalize(vObjectNormal);",
    "  float outerTraces = wrapped(vObject * 7.0, surfaceN);",
    "  float innerTraces = wrapped(vObject * 9.5 + 2.7, surfaceN);",
    "  float flow = fract(vObject.y * 1.4 + vObject.x * 0.6 - uTime * 0.45);",
    "  float flowPulse = smoothstep(0.0, 0.05, flow) * (1.0 - smoothstep(0.05, 0.22, flow));",
    "  vec3 mechanism = vec3(0.9, 0.93, 1.0) * outerTraces * 0.75 + red * innerTraces * (0.35 + 1.4 * flowPulse);",
    "  colour += vec3(1.0) * outerTraces * 0.035 * (1.0 - rim);",
    "  colour = mix(colour, colour * 0.45 + mechanism + rim * 0.25, lens);",
    "  colour += vec3(1.0) * lensEdge * 0.5;",
    "  gl_FragColor = vec4(colour * uAlpha, uAlpha);",
    "}"
  ].join("\n");

  function compile(gl, type, source) {
    var shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader));
    }
    return shader;
  }

  // A spring, the same idea as in app.js.
  function Spring(value, stiffness, damping) {
    this.value = value; this.target = value; this.velocity = 0;
    this.stiffness = stiffness; this.damping = damping;
  }
  Spring.prototype.step = function (dt) {
    var steps = Math.max(1, Math.ceil(dt * 240));
    var h = dt / steps;
    for (var i = 0; i < steps; i++) {
      var force = -this.stiffness * (this.value - this.target) - this.damping * this.velocity;
      this.velocity += force * h;
      this.value += this.velocity * h;
    }
  };

  // ---------------------------------------------------------------
  // The scene
  // ---------------------------------------------------------------
  // options: { hero, canvas, behindText (element), reduceMotion }
  function KidneyScene(options) {
    var self = this;
    this.hero = options.hero;
    this.canvas = options.canvas;
    this.behindText = options.behindText;
    this.reduceMotion = options.reduceMotion === true;
    this.visible = false;
    this.ok = false;
    this.time = 0;
    this.scroll = 0;
    this.yaw = -0.5;
    this.yawVelocity = 0;
    this.dragging = false;
    this.tiltX = new Spring(0, 18, 7);
    this.tiltY = new Spring(0, 18, 7);
    this.reveal = new Spring(0, 26, 7.5);
    // The lens that shows the mechanism. It trails the pointer; with no pointer it drifts on its own.
    this.lensX = new Spring(0, 90, 16);
    this.lensY = new Spring(0, 90, 16);
    this.lensRadius = new Spring(0, 60, 12);
    this.lastPointerTime = -100000;
    this.kidneyScreen = { x: 0, y: 0, height: 0 };
    this.mirrorTextUntil = 0;
    this.textCanvas = document.createElement("canvas");
    this.textContext = this.textCanvas.getContext("2d");
    this.mesh = buildKidneyMesh();

    this.setUpGl();
    this.canvas.addEventListener("webglcontextlost", function (event) {
      event.preventDefault();
      self.ok = false;
    });
    this.canvas.addEventListener("webglcontextrestored", function () { self.setUpGl(); self.resize(); });

    // Follow the pointer a little; drag to spin.
    var drag = null;
    this.hero.addEventListener("pointermove", function (event) {
      var box = self.hero.getBoundingClientRect();
      var x = (event.clientX - box.left) / box.width - 0.5;
      var y = (event.clientY - box.top) / box.height - 0.5;
      self.tiltX.target = y * 0.32;
      self.tiltY.target = x * 0.42;
      self.lensX.target = event.clientX - box.left;
      self.lensY.target = event.clientY - box.top;
      if (performance.now() - self.lastPointerTime > 3000) {
        // Coming back after a while: jump the lens to the pointer instead of sliding across.
        self.lensX.value = self.lensX.target;
        self.lensY.value = self.lensY.target;
      }
      self.lastPointerTime = performance.now();
      if (drag) {
        var now = performance.now();
        var seconds = Math.max(0.008, (now - drag.time) / 1000);
        var dx = event.clientX - drag.x;
        self.yaw += dx * 0.009;
        self.yawVelocity = (dx * 0.009) / seconds;
        drag = { x: event.clientX, time: now };
      }
    });
    this.hero.addEventListener("pointerdown", function (event) {
      if (event.target.closest("button, a")) { return; }
      drag = { x: event.clientX, time: performance.now() };
      self.dragging = true;
      self.hero.classList.add("spinning");
    });
    window.addEventListener("pointerup", function () {
      drag = null;
      self.dragging = false;
      self.hero.classList.remove("spinning");
    });
    this.hero.addEventListener("pointerleave", function () {
      self.tiltX.target = 0;
      self.tiltY.target = 0;
      self.lastPointerTime = performance.now() - 2200;
    });

    var resizeObserver = new ResizeObserver(function () { self.resize(); });
    resizeObserver.observe(this.canvas);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { self.drawText(); });
    }
  }

  KidneyScene.prototype.setUpGl = function () {
    var gl = this.canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: true });
    this.gl = gl;
    if (!gl) { this.hero.classList.add("no-gl"); return; }
    try {
      var program = gl.createProgram();
      gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER));
      // Thin, even lines need the derivatives extension; without it we fall back to a simpler pattern.
      var thinLines = gl.getExtension("OES_standard_derivatives") ? "#extension GL_OES_standard_derivatives : enable\n#define THIN_LINES\n" : "";
      gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, thinLines + FRAGMENT_SHADER));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { throw new Error(gl.getProgramInfoLog(program)); }
      this.program = program;
    } catch (error) {
      // Show the plain words instead of a broken kidney, and say why in the console.
      console.warn("Kidney shader failed:", error.message);
      this.hero.classList.add("no-gl");
      return;
    }
    gl.useProgram(this.program);

    this.vertexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vertexBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, this.mesh.vertices, gl.STATIC_DRAW);
    this.indexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, this.mesh.indices, gl.STATIC_DRAW);

    var stride = 7 * 4;
    var position = gl.getAttribLocation(this.program, "aPosition");
    var normal = gl.getAttribLocation(this.program, "aNormal");
    var kind = gl.getAttribLocation(this.program, "aKind");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 3, gl.FLOAT, false, stride, 0);
    gl.enableVertexAttribArray(normal);
    gl.vertexAttribPointer(normal, 3, gl.FLOAT, false, stride, 12);
    gl.enableVertexAttribArray(kind);
    gl.vertexAttribPointer(kind, 1, gl.FLOAT, false, stride, 24);

    this.uniforms = {};
    var names = ["uModel", "uViewProjection", "uText", "uResolution", "uCamera", "uHilum", "uTime", "uAlpha", "uLens"];
    for (var i = 0; i < names.length; i++) { this.uniforms[names[i]] = gl.getUniformLocation(this.program, names[i]); }

    this.textTexture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.textTexture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 0);
    this.ok = true;
    this.textDirty = true;
  };

  KidneyScene.prototype.resize = function () {
    var ratio = Math.min(window.devicePixelRatio || 1, 2);
    var width = Math.max(1, Math.round(this.canvas.clientWidth * ratio));
    var height = Math.max(1, Math.round(this.canvas.clientHeight * ratio));
    if (width === this.canvas.width && height === this.canvas.height && !this.textDirty) { return; }
    this.canvas.width = width;
    this.canvas.height = height;
    this.textCanvas.width = width;
    this.textCanvas.height = height;
    this.drawText();
  };

  // Paint the word that sits behind the kidney into the refraction texture,
  // copying its live font, spacing, blur and opacity so the two always line up.
  KidneyScene.prototype.drawText = function () {
    var context = this.textContext;
    var ratio = this.canvas.width / Math.max(1, this.canvas.clientWidth);
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, this.textCanvas.width, this.textCanvas.height);
    var element = this.behindText;
    if (element && element.offsetWidth > 0) {
      var style = getComputedStyle(element);
      var box = element.getBoundingClientRect();
      var canvasBox = this.canvas.getBoundingClientRect();
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.font = style.fontWeight + " " + style.fontSize + " " + style.fontFamily;
      context.fillStyle = "#fff";
      context.globalAlpha = Number(style.opacity);
      context.filter = style.filter && style.filter !== "none" ? style.filter : "none";
      var spacing = style.letterSpacing === "normal" ? 0 : parseFloat(style.letterSpacing);
      var text = element.textContent;
      var metrics = context.measureText(text);
      var ascent = metrics.fontBoundingBoxAscent || parseFloat(style.fontSize) * 0.97;
      var descent = metrics.fontBoundingBoxDescent || parseFloat(style.fontSize) * 0.24;
      // Where CSS puts the baseline inside a line box
      var baseline = box.top - canvasBox.top + (box.height - (ascent + descent)) / 2 + ascent;
      var left = box.left - canvasBox.left;
      context.textBaseline = "alphabetic";
      if ("letterSpacing" in context) {
        context.letterSpacing = spacing + "px";
        context.fillText(text, left, baseline);
      } else {
        // Older browsers: place each letter by hand
        var x = left;
        for (var i = 0; i < text.length; i++) {
          context.fillText(text[i], x, baseline);
          x += context.measureText(text[i]).width + spacing;
        }
      }
      context.globalAlpha = 1;
      context.filter = "none";
    }
    this.textDirty = false;
    if (!this.ok) { return; }
    var gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.textTexture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.textCanvas);
  };

  // Play the entrance: spin in, grow, and fade up with a spring.
  KidneyScene.prototype.enter = function (delaySeconds) {
    var self = this;
    this.reveal.value = 0;
    this.reveal.velocity = 0;
    this.reveal.target = 0;
    this.yaw = -2.8;
    this.yawVelocity = 0;
    // Keep copying the behind word while its CSS reveal plays.
    this.mirrorTextUntil = performance.now() + 2600;
    this.revealStarted = false;
    setTimeout(function () { self.reveal.target = 1; self.revealStarted = true; }, (delaySeconds || 0) * 1000);
    if (this.reduceMotion) { this.reveal.value = 1; this.reveal.target = 1; this.yaw = 0; this.revealStarted = true; }
  };

  KidneyScene.prototype.tick = function (dt) {
    if (!this.visible || !this.ok || this.canvas.width < 2) { return; }
    if (this.scroll > this.hero.offsetHeight) { return; }
    this.time += dt;
    if (performance.now() < this.mirrorTextUntil || this.textDirty) { this.drawText(); }

    if (!this.reduceMotion) {
      if (!this.dragging && this.revealStarted) {
        // A slow swing either side of the front view, pulled by a soft spring.
        var swing = 0.5 * Math.sin(this.time * 0.3);
        // Aim for the nearest copy of the swing, so a big drag never unwinds several turns.
        var turns = Math.round((this.yaw - swing) / (Math.PI * 2));
        var target = swing + turns * Math.PI * 2;
        var pull = (target - this.yaw) * 3.2 - this.yawVelocity * 2.7;
        this.yawVelocity += pull * dt;
        this.yaw += this.yawVelocity * dt;
      }
      this.tiltX.step(dt);
      this.tiltY.step(dt);
      this.reveal.step(dt);
    }
    this.moveLens(dt);
    this.draw();
  };

  KidneyScene.prototype.moveLens = function (dt) {
    var width = this.canvas.clientWidth;
    var idle = performance.now() - this.lastPointerTime > 3200;
    var bigRadius = Math.max(90, Math.min(170, width * 0.11));
    if (idle) {
      // Drift slowly over the kidney so the inside still shows during a talk.
      var screen = this.kidneyScreen;
      this.lensX.target = screen.x + screen.height * 0.2 * Math.sin(this.time * 0.42);
      this.lensY.target = screen.y + screen.height * 0.28 * Math.sin(this.time * 0.31 + 1.2);
      this.lensRadius.target = bigRadius * 0.82;
    } else {
      this.lensRadius.target = bigRadius;
    }
    if (this.reveal.value < 0.6) { this.lensRadius.target = 0; }
    if (this.reduceMotion) {
      this.lensX.value = this.lensX.target;
      this.lensY.value = this.lensY.target;
      this.lensRadius.value = this.lensRadius.target;
      return;
    }
    this.lensX.step(dt);
    this.lensY.step(dt);
    this.lensRadius.step(dt);
  };

  KidneyScene.prototype.draw = function () {
    var gl = this.gl;
    var width = this.canvas.width;
    var height = this.canvas.height;
    gl.viewport(0, 0, width, height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.program);

    var aspect = width / height;
    var fieldOfView = (30 * Math.PI) / 180;
    var cameraDistance = 6;
    var halfHeight = cameraDistance * Math.tan(fieldOfView / 2);
    // Fit the kidney (with its tubes) to the hero, on wide and on tall screens.
    var fitHeight = (halfHeight * 2 * 0.9) / this.mesh.size[1];
    var fitWidth = (halfHeight * 2 * aspect * (aspect < 0.9 ? 0.8 : 0.6)) / this.mesh.size[0];
    var reveal = this.reveal.value;
    var scale = Math.min(fitHeight, fitWidth) * (0.74 + 0.26 * reveal);
    var progress = Math.min(1, this.scroll / Math.max(1, this.hero.offsetHeight));
    var floatY = this.reduceMotion ? 0 : Math.sin(this.time * 0.9) * 0.035;
    var centreX = aspect < 0.9 ? 0 : halfHeight * aspect * 0.05;
    var centreY = (aspect < 0.9 ? 0.06 * halfHeight : 0) + floatY + progress * halfHeight * 0.55;

    var model = translation(centreX, centreY, 0);
    model = multiply(model, rotationX(this.tiltX.value + 0.12 + progress * 0.5));
    model = multiply(model, rotationY(this.yaw + this.tiltY.value));
    model = multiply(model, rotationZ(-0.16));
    model = multiply(model, scaling(scale));
    var viewProjection = multiply(perspective(fieldOfView, aspect, 0.5, 30), translation(0, 0, -cameraDistance));

    gl.uniformMatrix4fv(this.uniforms.uModel, false, model);
    gl.uniformMatrix4fv(this.uniforms.uViewProjection, false, viewProjection);
    gl.uniform2f(this.uniforms.uResolution, width, height);
    gl.uniform3f(this.uniforms.uCamera, 0, 0, cameraDistance);
    gl.uniform3f(this.uniforms.uHilum, this.mesh.hilum[0], this.mesh.hilum[1], this.mesh.hilum[2]);
    gl.uniform1f(this.uniforms.uTime, this.time);
    gl.uniform1f(this.uniforms.uAlpha, Math.max(0, Math.min(1, reveal * 1.25)));
    var ratio = width / Math.max(1, this.canvas.clientWidth);
    gl.uniform3f(this.uniforms.uLens, this.lensX.value * ratio, height - this.lensY.value * ratio, Math.max(0, this.lensRadius.value) * ratio);

    // Remember where the kidney sits on screen (for the drifting lens).
    var centre = [centreX, centreY, 0, 1];
    var clip = [0, 0, 0, 0];
    for (var row = 0; row < 4; row++) {
      for (var k = 0; k < 4; k++) { clip[row] += viewProjection[k * 4 + row] * centre[k]; }
    }
    this.kidneyScreen = {
      x: (clip[0] / clip[3] * 0.5 + 0.5) * this.canvas.clientWidth,
      y: (0.5 - clip[1] / clip[3] * 0.5) * this.canvas.clientHeight,
      height: (scale * this.mesh.size[1] / (2 * halfHeight)) * this.canvas.clientHeight
    };
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.textTexture);
    gl.uniform1i(this.uniforms.uText, 0);
    gl.drawElements(gl.TRIANGLES, this.mesh.indices.length, gl.UNSIGNED_SHORT, 0);
  };

  return KidneyScene;
})();
