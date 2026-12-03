// kidney3d.js: the glass kidney on the landing page (three.js).
//
// Two models are combined:
//   - the outside: "Kidney" by lissiecowley on Sketchfab (CC BY-NC 4.0): glass shell,
//     adrenal gland on top, renal artery and vein branches, renal pelvis and ureter.
//   - the inside: the ten renal pyramids from the NIH Human Reference Atlas right kidney
//     (CC BY 4.0), fitted inside the shell.
//
// The "glance": circuit-board traces are etched into the glass. They show inside a soft circle
// that follows the pointer (and drifts by itself when nobody is pointing), with red pulses
// running along them. Blood pulses flow out along the vessels and through the pyramids.
// Everything that moves (swing, tilt, pop-in, glance) uses springs.
//
// components/home/Hero.jsx makes one KidneyScene and calls destroy() when the hero leaves the page.

import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Spring as SharedSpring, addTicker } from "@/lib/motion";

var KidneyScene = (function () {
  var SHELL_URL = "/models/kidney-shell.glb";
  var INNER_URL = "/models/kidney-right.glb";
  var SHELL_HALVES = ["Object_12", "Object_13"];
  var ADRENAL_PART = "Object_11";
  var COLLECTING_PART = "Object_9";   // renal pelvis and ureter
  var BACKGROUND = "#030304";

  // The kidney handles reduced motion itself, so its springs always move.
  function Spring(value, stiffness, damping) {
    return new SharedSpring(value, stiffness, damping, true);
  }

  // ---------------------------------------------------------------
  // Shader pieces added to three.js's own materials
  // ---------------------------------------------------------------

  // Circuit traces on the glass, shown inside the glance circle (uLens = x, y, radius in pixels).
  var CIRCUIT_GLSL = [
    "uniform float uTime;",
    "uniform vec3 uLens;",
    "uniform float uGlance;",
    "uniform float uCircuitScale;",
    "varying vec3 vCircuitPosition;",
    "varying vec3 vCircuitNormal;",
    "float circuitHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }",
    // Grid edges switched on at random join up into right-angled traces; some corners get a pad.
    "float circuitPattern(vec2 p) {",
    "  vec2 cell = floor(p);",
    "  vec2 g = fract(p);",
    "  float w = max(fwidth(p.x), fwidth(p.y)) + 0.0001;",
    "  float d = 1.0;",
    "  if (circuitHash(cell + 1.7) > 0.52) d = min(d, g.y);",
    "  if (circuitHash(cell + vec2(0.0, 1.0) + 1.7) > 0.52) d = min(d, 1.0 - g.y);",
    "  if (circuitHash(cell + 5.1) > 0.52) d = min(d, g.x);",
    "  if (circuitHash(cell + vec2(1.0, 0.0) + 5.1) > 0.52) d = min(d, 1.0 - g.x);",
    "  float trace = 1.0 - smoothstep(w * 0.35, w * 1.1, d);",
    "  vec2 corner = floor(p + 0.5);",
    "  float ring = abs(length(p - corner) - 0.16);",
    "  float pad = (1.0 - smoothstep(w * 0.35, w * 1.1, ring)) * step(0.8, circuitHash(corner + 9.2));",
    "  return max(trace, pad);",
    "}",
    "vec3 circuitGlow() {",
    "  vec3 n = normalize(vCircuitNormal);",
    "  vec3 weights = pow(abs(n), vec3(4.0));",
    "  weights = weights / (weights.x + weights.y + weights.z);",
    "  vec3 p = vCircuitPosition * uCircuitScale;",
    "  float traces = circuitPattern(p.yz) * weights.x + circuitPattern(p.xz) * weights.y + circuitPattern(p.xy) * weights.z;",
    "  float lensDistance = distance(gl_FragCoord.xy, uLens.xy);",
    "  float lens = uLens.z > 1.0 ? 1.0 - smoothstep(uLens.z * 0.45, uLens.z, lensDistance) : 0.0;",
    "  float flow = fract(dot(vCircuitPosition, vec3(0.45, 0.8, 0.3)) * 1.3 - uTime * 0.32);",
    "  float pulse = smoothstep(0.0, 0.035, flow) * (1.0 - smoothstep(0.035, 0.18, flow));",
    "  float shown = 0.012 + 0.03 * uGlance + lens;",
    "  return traces * shown * (vec3(0.95, 0.98, 1.05) + vec3(1.0, 0.23, 0.18) * pulse * 2.4);",
    "}"
  ].join("\n");

  function addCircuitGlance(material, uniforms) {
    material.onBeforeCompile = function (shader) {
      shader.uniforms.uTime = uniforms.uTime;
      shader.uniforms.uLens = uniforms.uLens;
      shader.uniforms.uGlance = uniforms.uGlance;
      shader.uniforms.uCircuitScale = uniforms.uCircuitScale;
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vCircuitPosition;\nvarying vec3 vCircuitNormal;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvCircuitPosition = position;\nvCircuitNormal = normal;");
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\n" + CIRCUIT_GLSL)
        .replace("#include <output_fragment>", "outgoingLight += circuitGlow();\n#include <output_fragment>");
    };
  }

  // Pulses that travel outwards from the hilum (blood in the vessels and pyramids).
  function addFlowGlow(material, uniforms, colour, density, speed) {
    material.onBeforeCompile = function (shader) {
      shader.uniforms.uTime = uniforms.uTime;
      shader.uniforms.uFlowOrigin = uniforms.uFlowOrigin;
      shader.uniforms.uFlowStrength = uniforms.uFlowStrength;
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vFlowPosition;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvFlowPosition = position;");
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform float uTime;\nuniform vec3 uFlowOrigin;\nuniform float uFlowStrength;\nvarying vec3 vFlowPosition;")
        .replace("#include <output_fragment>",
          "float flowWave = fract(distance(vFlowPosition, uFlowOrigin) * " + density.toFixed(2) + " - uTime * " + speed.toFixed(2) + ");\n" +
          "float flowPulse = smoothstep(0.0, 0.05, flowWave) * (1.0 - smoothstep(0.05, 0.3, flowWave));\n" +
          "outgoingLight += vec3(" + colour.join(", ") + ") * flowPulse * uFlowStrength;\n" +
          "#include <output_fragment>");
    };
  }

  // ---------------------------------------------------------------
  // Loading a .glb file from public/models/
  // ---------------------------------------------------------------
  function loadModel(url, onDone) {
    var loader = new GLTFLoader();
    function failed(error) {
      console.warn("Model failed to load: " + url, error && error.message);
      onDone(null);
    }
    loader.load(url, function (gltf) { onDone(gltf.scene); }, undefined, failed);
  }

  // A copy of a mesh's shape with its position in the scene built in.
  function bakedGeometry(mesh) {
    var geometry = mesh.geometry.clone();
    geometry.applyMatrix4(mesh.matrixWorld);
    return geometry;
  }
  function boxOf(geometries) {
    var box = new THREE.Box3();
    geometries.forEach(function (geometry) {
      geometry.computeBoundingBox();
      box.union(geometry.boundingBox);
    });
    return box;
  }
  // Turn a shape so `along` points up (+y) and `side` points right (+x), centred on `centre`.
  function uprightMatrix(centre, along, side) {
    var front = new THREE.Vector3().crossVectors(side, along);
    var basis = new THREE.Matrix4().makeBasis(side, along, front);
    basis.transpose();
    return basis.multiply(new THREE.Matrix4().makeTranslation(-centre.x, -centre.y, -centre.z));
  }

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
    this.destroyed = false;
    this.listeners = [];
    this.scroll = 0;
    this.time = 0;
    this.modelReady = false;
    this.revealDue = false;
    this.revealStarted = false;
    this.yaw = -2.8;
    this.yawVelocity = 0;
    this.dragging = false;
    this.tiltX = new Spring(0, 18, 7);
    this.tiltY = new Spring(0, 18, 7);
    this.grow = new Spring(0, 60, 8.5);
    this.glance = new Spring(0, 26, 9);
    this.lensX = new Spring(0, 90, 16);
    this.lensY = new Spring(0, 90, 16);
    this.lensRadius = new Spring(0, 60, 12);
    this.pointer = null;
    this.pointerPixels = null;
    this.lastPointerTime = -100000;
    this.mirrorTextUntil = 0;
    this.pyramids = [];
    this.kidneyScreen = { x: 0, y: 0, height: 0 };

    try {
      this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
    } catch (error) {
      console.warn("WebGL is not available:", error.message);
      this.hero.classList.add("no-gl");
      return;
    }
    var renderer = this.renderer;
    renderer.setClearColor(BACKGROUND, 1);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    this.camera.position.set(0, 0, 6);
    // three.js only works out the camera's view on render; do it now so projecting works before that.
    this.camera.updateMatrixWorld();
    var pmrem = new THREE.PMREMGenerator(renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.25));
    var key = new THREE.DirectionalLight(0xffffff, 1.1);
    key.position.set(-3, 4, 5);
    this.scene.add(key);
    this.pointerLight = new THREE.PointLight(0xffffff, 0.9, 12);
    this.pointerLight.position.set(0, 0, 3);
    this.scene.add(this.pointerLight);

    // Shared shader inputs
    this.uniforms = {
      uTime: { value: 0 },
      uLens: { value: new THREE.Vector3(0, 0, 0) },
      uGlance: { value: 0 },
      uCircuitScale: { value: 7 },
      uFlowOrigin: { value: new THREE.Vector3(0.4, 0, 0) },
      uFlowStrength: { value: 0.6 }
    };

    // The backdrop: black, a soft red floor glow, and the word that sits behind the kidney.
    this.textCanvas = document.createElement("canvas");
    this.textContext = this.textCanvas.getContext("2d");
    this.backdropTexture = new THREE.CanvasTexture(this.textCanvas);
    this.backdropTexture.encoding = THREE.sRGBEncoding;
    this.backdropTexture.generateMipmaps = false;
    this.backdropTexture.minFilter = THREE.LinearFilter;
    this.backdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: this.backdropTexture, toneMapped: false, depthWrite: false })
    );
    this.backdrop.position.z = -3;
    this.scene.add(this.backdrop);

    this.pivot = new THREE.Group();
    this.scene.add(this.pivot);
    this.redLight = new THREE.PointLight(0xff3b2f, 0.3, 4);
    this.pivot.add(this.redLight);

    // Load both models, then build the kidney.
    var loaded = { shell: undefined, inner: undefined };
    function bothLoaded() {
      if (loaded.shell === undefined || loaded.inner === undefined) { return; }
      // The page may have moved on while the models were loading.
      if (self.destroyed) { return; }
      self.buildKidney(loaded.shell, loaded.inner);
    }
    loadModel(SHELL_URL, function (root) { loaded.shell = root; bothLoaded(); });
    loadModel(INNER_URL, function (root) { loaded.inner = root; bothLoaded(); });

    // Pointer: tilt a little, light follows, glance circle follows; drag = spin.
    this.raycaster = new THREE.Raycaster();
    var drag = null;
    this.listen(this.hero, "pointermove", function (event) {
      var box = self.hero.getBoundingClientRect();
      var x = (event.clientX - box.left) / box.width;
      var y = (event.clientY - box.top) / box.height;
      self.tiltX.target = (y - 0.5) * 0.3;
      self.tiltY.target = (x - 0.5) * 0.4;
      self.pointer = { x: x * 2 - 1, y: -(y * 2 - 1) };
      self.pointerPixels = { x: event.clientX - box.left, y: event.clientY - box.top };
      if (performance.now() - self.lastPointerTime > 3000) {
        // Coming back after a while: put the circle under the pointer instead of sliding across.
        self.lensX.value = self.pointerPixels.x;
        self.lensY.value = self.pointerPixels.y;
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
    this.listen(this.hero, "pointerdown", function (event) {
      if (event.target.closest("button, a")) { return; }
      drag = { x: event.clientX, time: performance.now() };
      self.dragging = true;
      self.hero.classList.add("spinning");
    });
    this.listen(window, "pointerup", function () {
      drag = null;
      self.dragging = false;
      self.hero.classList.remove("spinning");
    });
    this.listen(this.hero, "pointerleave", function () {
      self.tiltX.target = 0;
      self.tiltY.target = 0;
      self.pointer = null;
      self.pointerPixels = null;
      self.lastPointerTime = performance.now() - 2500;
    });

    this.resizeObserver = new ResizeObserver(function () { self.resize(); });
    this.resizeObserver.observe(this.canvas);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { if (!self.destroyed) { self.drawBackdrop(); } });
    }
    this.removeTicker = addTicker(function (dt) { self.tick(dt); });
  }

  // Remember each listener so destroy() can take it off again.
  KidneyScene.prototype.listen = function (target, name, handler) {
    target.addEventListener(name, handler);
    this.listeners.push({ target: target, name: name, handler: handler });
  };

  // Stop everything and hand the graphics memory back (the hero is leaving the page).
  KidneyScene.prototype.destroy = function () {
    this.destroyed = true;
    clearTimeout(this.revealTimer);
    if (this.removeTicker) { this.removeTicker(); }
    if (this.resizeObserver) { this.resizeObserver.disconnect(); }
    for (var i = 0; i < this.listeners.length; i++) {
      var listener = this.listeners[i];
      listener.target.removeEventListener(listener.name, listener.handler);
    }
    this.listeners = [];
    if (this.scene) {
      this.scene.traverse(function (node) {
        if (node.geometry) { node.geometry.dispose(); }
        if (node.material) { node.material.dispose(); }
      });
    }
    if (this.backdropTexture) { this.backdropTexture.dispose(); }
    if (this.scene && this.scene.environment) { this.scene.environment.dispose(); }
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.forceContextLoss();
    }
  };

  // Put the two models together, standing upright: adrenal gland on top, vessels to the right.
  KidneyScene.prototype.buildKidney = function (shellRoot, innerRoot) {
    var self = this;
    if (!shellRoot && !innerRoot) { return; }
    var kidney = new THREE.Group();
    var parts = { shell: [], adrenal: [], collecting: [], vessels: [], pyramids: [], papillae: [], innerCapsule: [], innerHilum: [] };

    if (shellRoot) {
      shellRoot.updateMatrixWorld(true);
      shellRoot.traverse(function (node) {
        if (!node.isMesh) { return; }
        var geometry = bakedGeometry(node);
        geometry.deleteAttribute("color");
        if (SHELL_HALVES.indexOf(node.name) !== -1) { parts.shell.push(geometry); }
        else if (node.name === ADRENAL_PART) { parts.adrenal.push(geometry); }
        else if (node.name === COLLECTING_PART) { parts.collecting.push(geometry); }
        else { parts.vessels.push(geometry); }
      });
    }
    if (innerRoot) {
      innerRoot.updateMatrixWorld(true);
      innerRoot.traverse(function (node) {
        if (!node.isMesh) { return; }
        var geometry = bakedGeometry(node);
        if (node.name.indexOf("capsule") !== -1) { parts.innerCapsule.push(geometry); }
        else if (node.name.indexOf("hilum") !== -1) { parts.innerHilum.push(geometry); }
        else if (node.name.indexOf("renal_pyramid") !== -1) { parts.pyramids.push(geometry); }
        else if (node.name.indexOf("renal_papilla") !== -1) { parts.papillae.push(geometry); }
      });
    }
    // Without the Sketchfab model, the reference kidney's own capsule becomes the glass.
    if (parts.shell.length === 0) { parts.shell = parts.innerCapsule; }
    if (parts.shell.length === 0) { return; }

    // 1. Stand the outside up: longest side vertical, adrenal end on top, vessels to the right.
    var shellBox = boxOf(parts.shell);
    var centre = shellBox.getCenter(new THREE.Vector3());
    var size = shellBox.getSize(new THREE.Vector3());
    var along = new THREE.Vector3(size.x >= size.y && size.x >= size.z ? 1 : 0, size.y > size.x && size.y >= size.z ? 1 : 0, size.z > size.x && size.z > size.y ? 1 : 0);
    if (parts.adrenal.length && boxOf(parts.adrenal).getCenter(new THREE.Vector3()).sub(centre).dot(along) < 0) { along.negate(); }
    var sideParts = parts.vessels.length ? parts.vessels : parts.innerHilum;
    var side = sideParts.length ? boxOf(sideParts).getCenter(new THREE.Vector3()).sub(centre) : new THREE.Vector3(1, 0, 0);
    side.sub(along.clone().multiplyScalar(side.dot(along))).normalize();
    var upright = uprightMatrix(centre, along, side);
    var outside = [].concat(parts.shell, parts.adrenal, parts.collecting, parts.vessels);
    outside.forEach(function (geometry) { geometry.applyMatrix4(upright); });

    // 2. Centre on the shell and make it 2 units tall.
    var uprightBox = boxOf(parts.shell);
    var uprightCentre = uprightBox.getCenter(new THREE.Vector3());
    var uprightSize = uprightBox.getSize(new THREE.Vector3());
    var normalise = new THREE.Matrix4().makeScale(2 / uprightSize.y, 2 / uprightSize.y, 2 / uprightSize.y)
      .multiply(new THREE.Matrix4().makeTranslation(-uprightCentre.x, -uprightCentre.y, -uprightCentre.z));
    outside.forEach(function (geometry) { geometry.applyMatrix4(normalise); });
    var shellHalf = new THREE.Vector3(uprightSize.x, uprightSize.y, uprightSize.z).multiplyScalar(1 / uprightSize.y);

    // 3. Fit the reference kidney's pyramids inside the shell the same way.
    if (parts.innerCapsule.length && parts.pyramids.length && parts.shell !== parts.innerCapsule) {
      var innerBox = boxOf(parts.innerCapsule);
      var innerCentre = innerBox.getCenter(new THREE.Vector3());
      var innerSize = innerBox.getSize(new THREE.Vector3());
      var innerAlong = new THREE.Vector3(0, innerSize.y >= innerSize.x && innerSize.y >= innerSize.z ? 1 : 0, 0);
      if (innerAlong.lengthSq() === 0) { innerAlong.set(0, 0, 1); }
      var innerSide = parts.innerHilum.length ? boxOf(parts.innerHilum).getCenter(new THREE.Vector3()).sub(innerCentre) : new THREE.Vector3(1, 0, 0);
      innerSide.sub(innerAlong.clone().multiplyScalar(innerSide.dot(innerAlong))).normalize();
      var innerUpright = uprightMatrix(innerCentre, innerAlong, innerSide);
      var capsuleCopy = parts.innerCapsule[0].clone().applyMatrix4(innerUpright);
      capsuleCopy.computeBoundingBox();
      var innerUprightCentre = capsuleCopy.boundingBox.getCenter(new THREE.Vector3());
      var innerUprightSize = capsuleCopy.boundingBox.getSize(new THREE.Vector3());
      var fit = 0.8;
      // shellHalf is the shell's size relative to its height; the shell is now 2 units tall.
      var fitInside = new THREE.Matrix4().makeScale(
        (2 * shellHalf.x * fit) / innerUprightSize.x,
        (2 * shellHalf.y * fit) / innerUprightSize.y,
        (2 * shellHalf.z * fit) / innerUprightSize.z
      ).multiply(new THREE.Matrix4().makeTranslation(-innerUprightCentre.x, -innerUprightCentre.y, -innerUprightCentre.z))
        .multiply(innerUpright);
      parts.pyramids.forEach(function (geometry) { geometry.applyMatrix4(fitInside); });
      parts.papillae.forEach(function (geometry) { geometry.applyMatrix4(fitInside); });
    } else {
      parts.pyramids = [];
      parts.papillae = [];
    }

    // 4. Materials
    var uniforms = this.uniforms;
    this.glass = new THREE.MeshPhysicalMaterial({
      color: 0xffffff, metalness: 0, roughness: 0.06, transmission: 1, thickness: 0.5, ior: 1.5,
      attenuationColor: new THREE.Color(0xb8bcc8), attenuationDistance: 2.5,
      clearcoat: 1, clearcoatRoughness: 0.04,
      iridescence: 0.3, iridescenceIOR: 1.3, iridescenceThicknessRange: [200, 520],
      envMapIntensity: 1.5
    });
    addCircuitGlance(this.glass, uniforms);
    var vesselMaterial = new THREE.MeshStandardMaterial({ color: 0x2a0806, metalness: 0.45, roughness: 0.28, emissive: 0xc8140c, emissiveIntensity: 0.35 });
    addFlowGlow(vesselMaterial, uniforms, [1.0, 0.25, 0.18], 3.2, 0.55);
    var collectingMaterial = new THREE.MeshStandardMaterial({ color: 0xcfd0d4, metalness: 0.25, roughness: 0.22 });
    addFlowGlow(collectingMaterial, uniforms, [0.9, 0.92, 1.0], 2.0, 0.35);
    var pyramidMaterial = new THREE.MeshStandardMaterial({ color: 0x18181c, metalness: 0.6, roughness: 0.3, emissive: 0xc8140c, emissiveIntensity: 0.3 });
    addFlowGlow(pyramidMaterial, uniforms, [1.0, 0.25, 0.18], 6.0, 0.7);
    this.pyramidMaterial = pyramidMaterial;
    this.vesselMaterial = vesselMaterial;
    this.pyramidEdges = new THREE.LineBasicMaterial({ color: 0xff3b2f });
    var papillaMaterial = new THREE.MeshBasicMaterial({ color: 0xf3f3f1, toneMapped: false });

    function add(geometries, material, edges) {
      geometries.forEach(function (geometry) {
        if (!geometry.attributes.normal) { geometry.computeVertexNormals(); }
        var mesh = new THREE.Mesh(geometry, material);
        if (edges) { mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geometry, 14), edges)); }
        kidney.add(mesh);
        if (material === self.glass) { self.glassMeshes.push(mesh); }
      });
    }
    this.glassMeshes = [];
    add(parts.shell, this.glass);
    add(parts.adrenal, this.glass);
    add(parts.vessels, vesselMaterial);
    add(parts.collecting, collectingMaterial);
    add(parts.pyramids, pyramidMaterial, this.pyramidEdges);
    add(parts.papillae, papillaMaterial);

    // Pulses start at the hilum: the middle of the shell's right-hand side.
    uniforms.uFlowOrigin.value.set(shellHalf.x * 0.5, 0, 0);
    uniforms.uCircuitScale.value = 15;

    var wholeBox = new THREE.Box3().setFromObject(kidney);
    this.modelSize = { width: wholeBox.max.x - wholeBox.min.x, height: 2, top: wholeBox.max.y, right: wholeBox.max.x };
    this.pivot.add(kidney);
    this.modelReady = true;
    if (this.revealDue) { this.startReveal(); }
  };

  KidneyScene.prototype.resize = function () {
    if (!this.renderer) { return; }
    var width = Math.max(1, this.canvas.clientWidth);
    var height = Math.max(1, this.canvas.clientHeight);
    var ratio = Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    // The backdrop exactly fills the view at its depth, so one texture pixel = one screen pixel.
    var distance = this.camera.position.z - this.backdrop.position.z;
    var planeHeight = 2 * distance * Math.tan((this.camera.fov * Math.PI) / 360);
    this.backdrop.scale.set(planeHeight * this.camera.aspect, planeHeight, 1);
    var textWidth = Math.round(width * ratio);
    var textHeight = Math.round(height * ratio);
    if (textWidth !== this.textCanvas.width || textHeight !== this.textCanvas.height) {
      this.textCanvas.width = textWidth;
      this.textCanvas.height = textHeight;
      // The GPU copy has a fixed size, so a new size needs a fresh texture.
      this.backdropTexture.dispose();
    }
    this.drawBackdrop();
  };

  // Paint the backdrop, copying the behind-word's live font, spacing, blur and opacity from the page.
  KidneyScene.prototype.drawBackdrop = function () {
    if (!this.textContext || this.textCanvas.width < 2) { return; }
    var context = this.textContext;
    var width = this.canvas.clientWidth;
    var height = this.canvas.clientHeight;
    var ratio = this.textCanvas.width / Math.max(1, width);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.globalAlpha = 1;
    context.filter = "none";
    context.fillStyle = BACKGROUND;
    context.fillRect(0, 0, width, height);
    var glow = context.createRadialGradient(width * 0.5, height * 0.86, 0, width * 0.5, height * 0.86, Math.min(width, height) * 0.5);
    glow.addColorStop(0, "rgba(255, 59, 47, 0.16)");
    glow.addColorStop(0.55, "rgba(255, 59, 47, 0.035)");
    glow.addColorStop(1, "rgba(255, 59, 47, 0)");
    context.fillStyle = glow;
    context.fillRect(0, 0, width, height);

    var element = this.behindText;
    if (element && element.offsetWidth > 0) {
      var style = getComputedStyle(element);
      var box = element.getBoundingClientRect();
      var canvasBox = this.canvas.getBoundingClientRect();
      context.font = style.fontWeight + " " + style.fontSize + " " + style.fontFamily;
      context.fillStyle = "#f3f3f1";
      context.globalAlpha = Number(style.opacity);
      context.filter = style.filter && style.filter !== "none" ? style.filter : "none";
      var spacing = style.letterSpacing === "normal" ? 0 : parseFloat(style.letterSpacing);
      var text = element.textContent;
      var metrics = context.measureText(text);
      var ascent = metrics.fontBoundingBoxAscent || parseFloat(style.fontSize) * 0.95;
      var descent = metrics.fontBoundingBoxDescent || parseFloat(style.fontSize) * 0.24;
      var baseline = box.top - canvasBox.top + (box.height - (ascent + descent)) / 2 + ascent;
      var left = box.left - canvasBox.left;
      context.textBaseline = "alphabetic";
      if ("letterSpacing" in context) {
        context.letterSpacing = spacing + "px";
        context.fillText(text, left, baseline);
        context.letterSpacing = "0px";
      } else {
        var x = left;
        for (var i = 0; i < text.length; i++) {
          context.fillText(text[i], x, baseline);
          x += context.measureText(text[i]).width + spacing;
        }
      }
      context.globalAlpha = 1;
      context.filter = "none";
    }
    this.backdropTexture.needsUpdate = true;
  };

  KidneyScene.prototype.enter = function (delaySeconds) {
    var self = this;
    this.mirrorTextUntil = performance.now() + 2600;
    this.grow.value = 0;
    this.grow.velocity = 0;
    this.grow.target = 0;
    this.yaw = this.reduceMotion ? 0 : -2.8;
    this.yawVelocity = 0;
    this.revealDue = false;
    this.revealStarted = false;
    clearTimeout(this.revealTimer);
    this.revealTimer = setTimeout(function () {
      self.revealDue = true;
      if (self.modelReady) { self.startReveal(); }
    }, (delaySeconds || 0) * 1000);
  };

  KidneyScene.prototype.startReveal = function () {
    this.revealStarted = true;
    this.grow.target = 1;
    if (this.reduceMotion) { this.grow.value = 1; }
  };

  KidneyScene.prototype.tick = function (dt) {
    if (!this.renderer || this.canvas.clientWidth < 2) { return; }
    if (this.scroll > this.hero.offsetHeight) { return; }
    this.time += dt;
    this.uniforms.uTime.value = this.time;
    if (performance.now() < this.mirrorTextUntil) { this.drawBackdrop(); }

    if (!this.reduceMotion) {
      if (!this.dragging && this.revealStarted) {
        // A slow swing either side of the front view, pulled by a soft spring.
        var swing = 0.45 * Math.sin(this.time * 0.3);
        var turns = Math.round((this.yaw - swing) / (Math.PI * 2));
        var target = swing + turns * Math.PI * 2;
        var pull = (target - this.yaw) * 3.2 - this.yawVelocity * 2.7;
        this.yawVelocity += pull * dt;
        this.yaw += this.yawVelocity * dt;
      }
      this.tiltX.step(dt);
      this.tiltY.step(dt);
      this.grow.step(dt);
    }
    this.place();
    this.updateGlance(dt);
    this.renderer.render(this.scene, this.camera);
  };

  // The glance: a circle that follows the pointer shows the circuits; hovering the kidney
  // also lights the inside. With no pointer (say, on a projector) the circle drifts by itself.
  KidneyScene.prototype.updateGlance = function (dt) {
    var idle = performance.now() - this.lastPointerTime > 3200;
    var hovering = false;
    if (this.pointer && this.glassMeshes && this.revealStarted) {
      this.raycaster.setFromCamera(this.pointer, this.camera);
      hovering = this.raycaster.intersectObjects(this.glassMeshes, false).length > 0;
    }
    var width = this.canvas.clientWidth;
    var bigRadius = Math.max(80, Math.min(150, width * 0.09));
    var screen = this.kidneyScreen;
    if (idle || !this.pointerPixels) {
      this.lensX.target = screen.x + screen.height * 0.18 * Math.sin(this.time * 0.42);
      this.lensY.target = screen.y + screen.height * 0.3 * Math.sin(this.time * 0.31 + 1.2);
      this.lensRadius.target = idle ? bigRadius * 0.85 : 0;
      this.glance.target = idle ? 0.55 + 0.35 * Math.sin(this.time * 0.7) : 0.1;
    } else {
      this.lensX.target = this.pointerPixels.x;
      this.lensY.target = this.pointerPixels.y;
      this.lensRadius.target = hovering ? bigRadius : bigRadius * 0.7;
      this.glance.target = hovering ? 1 : 0.2;
    }
    if (!this.revealStarted || this.grow.value < 0.6) { this.lensRadius.target = 0; }
    var springs = [this.lensX, this.lensY, this.lensRadius, this.glance];
    for (var i = 0; i < springs.length; i++) {
      if (this.reduceMotion) { springs[i].value = springs[i].target; } else { springs[i].step(dt); }
    }
    this.hero.classList.toggle("looking", hovering);

    var x = Math.max(0, Math.min(1, this.glance.value));
    var ratio = this.renderer.getPixelRatio();
    this.uniforms.uLens.value.set(this.lensX.value * ratio, (this.canvas.clientHeight - this.lensY.value) * ratio, Math.max(0, this.lensRadius.value) * ratio);
    this.uniforms.uGlance.value = x;
    this.uniforms.uFlowStrength.value = 0.35 + 1.1 * x;
    if (this.pyramidMaterial) {
      this.pyramidMaterial.emissiveIntensity = 0.15 + 0.9 * x;
      this.vesselMaterial.emissiveIntensity = 0.25 + 0.35 * x;
      var edge = 0.3 + 0.9 * x;
      this.pyramidEdges.color.setRGB(edge, 0.23 * edge, 0.18 * edge);
    }
    this.redLight.intensity = 0.2 + 1.4 * x;
    if (this.pointer) { this.pointerLight.position.set(this.pointer.x * 3, this.pointer.y * 2, 3); }
  };

  KidneyScene.prototype.place = function () {
    var aspect = this.camera.aspect;
    var halfHeight = this.camera.position.z * Math.tan((this.camera.fov * Math.PI) / 360);
    var size = this.modelSize || { width: 1.6, height: 2, top: 1.2, right: 1 };
    var narrow = aspect < 0.9;
    // Size by the kidney body; the ureter may run off the bottom, like the reference's vessels.
    var fitHeight = (halfHeight * 2 * (narrow ? 0.4 : 0.6)) / size.height;
    var fitWidth = (halfHeight * 2 * aspect * (narrow ? 0.78 : 0.55)) / size.width;
    var scale = Math.min(fitHeight, fitWidth) * Math.max(0, this.grow.value);
    var progress = Math.min(1, this.scroll / Math.max(1, this.hero.offsetHeight));
    var floatY = this.reduceMotion ? 0 : Math.sin(this.time * 0.9) * 0.035;
    this.pivot.position.set(
      narrow ? -0.15 * halfHeight * aspect : halfHeight * aspect * 0.0,
      (narrow ? 0.0 : -0.02 * halfHeight) + floatY + progress * halfHeight * 0.55,
      0
    );
    this.pivot.scale.setScalar(Math.max(0.0001, scale));
    this.pivot.rotation.set(this.tiltX.value + 0.06 + progress * 0.5, this.yaw + this.tiltY.value, -0.1);

    // Where the kidney body sits on screen (for the drifting glance circle)
    this.pivot.updateMatrixWorld(true);
    var centre = new THREE.Vector3(0, 0, 0).applyMatrix4(this.pivot.matrixWorld).project(this.camera);
    if (!isFinite(centre.x) || !isFinite(centre.y)) { return; }
    this.kidneyScreen = {
      x: (centre.x * 0.5 + 0.5) * this.canvas.clientWidth,
      y: (0.5 - centre.y * 0.5) * this.canvas.clientHeight,
      height: (scale * 2 / (2 * halfHeight)) * this.canvas.clientHeight
    };
  };

  return KidneyScene;
})();

export default KidneyScene;
