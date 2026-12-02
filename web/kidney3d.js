// kidney3d.js: the glass kidney on the landing page.
//
// The kidney is a real anatomical model (NIH Human Reference Atlas, right kidney, CC BY 4.0)
// drawn with three.js:
//   - the outer capsule is physically based glass (it bends what is behind it),
//   - the ten renal pyramids inside are the "mechanism": dark glossy parts with red edges
//     that pulse one after another, and light up when you look at (hover over) the kidney,
//   - the headline word behind the kidney is painted onto a backdrop inside the 3D scene,
//     so the glass refracts it for real.
// Everything that moves (swing, tilt, pop-in, x-ray) uses springs.

var KidneyScene = (function () {
  var MODEL_URL = "models/kidney-right.glb";
  var BACKGROUND = "#030304";
  var RED = 0xff3b2f;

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

  // options: { hero, canvas, behindText (element), reduceMotion }
  function KidneyScene(options) {
    var self = this;
    this.hero = options.hero;
    this.canvas = options.canvas;
    this.behindText = options.behindText;
    this.reduceMotion = options.reduceMotion === true;
    this.visible = false;
    this.scroll = 0;
    this.time = 0;
    this.modelReady = false;
    this.entered = false;
    this.revealDue = false;
    this.revealStarted = false;
    this.yaw = -2.8;
    this.yawVelocity = 0;
    this.dragging = false;
    this.tiltX = new Spring(0, 18, 7);
    this.tiltY = new Spring(0, 18, 7);
    this.grow = new Spring(0, 60, 8.5);
    this.xray = new Spring(0, 26, 9);
    this.pointer = null;
    this.lastPointerTime = -100000;
    this.mirrorTextUntil = 0;
    this.pyramids = [];

    var THREE = window.THREE;
    if (!THREE || !THREE.GLTFLoader || !THREE.RoomEnvironment) {
      this.hero.classList.add("no-gl");
      return;
    }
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

    // Soft studio reflections for the glass (generated, no image files needed)
    var pmrem = new THREE.PMREMGenerator(renderer);
    this.scene.environment = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture;

    this.scene.add(new THREE.AmbientLight(0xffffff, 0.25));
    var key = new THREE.DirectionalLight(0xffffff, 1.1);
    key.position.set(-3, 4, 5);
    this.scene.add(key);
    // A small white light that follows the pointer, so highlights slide as you move
    this.pointerLight = new THREE.PointLight(0xffffff, 0.9, 12);
    this.pointerLight.position.set(0, 0, 3);
    this.scene.add(this.pointerLight);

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

    // The kidney hangs from a pivot so it can swing, tilt and float.
    this.pivot = new THREE.Group();
    this.scene.add(this.pivot);
    this.redLight = new THREE.PointLight(RED, 0.5, 4);
    this.pivot.add(this.redLight);

    var loader = new THREE.GLTFLoader();
    function onModelLoaded(gltf) { self.setUpModel(gltf.scene); }
    function onModelFailed(error) { console.warn("Kidney model failed to load:", error && error.message); }
    if (window.KIDNEY_MODEL_BASE64) {
      // Some hosts can't serve .glb files, so the same model can also arrive as text.
      var text = atob(window.KIDNEY_MODEL_BASE64);
      var bytes = new Uint8Array(text.length);
      for (var i = 0; i < text.length; i++) { bytes[i] = text.charCodeAt(i); }
      loader.parse(bytes.buffer, "", onModelLoaded, onModelFailed);
    } else {
      loader.load(MODEL_URL, onModelLoaded, undefined, onModelFailed);
    }

    // Pointer: tilt a little, light follows, hover = x-ray; drag = spin.
    this.raycaster = new THREE.Raycaster();
    var drag = null;
    this.hero.addEventListener("pointermove", function (event) {
      var box = self.hero.getBoundingClientRect();
      var x = (event.clientX - box.left) / box.width;
      var y = (event.clientY - box.top) / box.height;
      self.tiltX.target = (y - 0.5) * 0.32;
      self.tiltY.target = (x - 0.5) * 0.42;
      self.pointer = { x: x * 2 - 1, y: -(y * 2 - 1) };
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
      self.pointer = null;
      self.lastPointerTime = performance.now() - 2500;
    });

    var resizeObserver = new ResizeObserver(function () { self.resize(); });
    resizeObserver.observe(this.canvas);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { self.drawBackdrop(); });
    }
  }

  KidneyScene.prototype.setUpModel = function (root) {
    var THREE = window.THREE;
    var self = this;
    var capsule = null;

    // Glass for the outside. Thickness and attenuation are in the model's own units (metres).
    this.glass = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 0,
      roughness: 0.06,
      transmission: 1,
      thickness: 0.035,
      ior: 1.5,
      attenuationColor: new THREE.Color(0xb8bcc8),
      attenuationDistance: 0.12,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      iridescence: 0.3,
      iridescenceIOR: 1.3,
      iridescenceThicknessRange: [200, 520],
      envMapIntensity: 1.5
    });

    root.traverse(function (node) {
      if (!node.isMesh) { return; }
      var name = node.name;
      if (name.indexOf("capsule") !== -1) {
        node.material = self.glass;
        capsule = node;
      } else if (name.indexOf("renal_pyramid") !== -1) {
        // The mechanism: glossy dark parts with glowing red edges
        var material = new THREE.MeshStandardMaterial({ color: 0x18181c, metalness: 0.6, roughness: 0.3, emissive: 0xc8140c, emissiveIntensity: 0.4 });
        node.material = material;
        var edgeMaterial = new THREE.LineBasicMaterial({ color: RED });
        node.add(new THREE.LineSegments(new THREE.EdgesGeometry(node.geometry, 14), edgeMaterial));
        self.pyramids.push({ material: material, edges: edgeMaterial });
      } else if (name.indexOf("renal_papilla") !== -1) {
        node.material = new THREE.MeshBasicMaterial({ color: 0xf3f3f1, toneMapped: false });
      } else {
        // Cortex, renal columns and the hilum would hide the inside, so they stay out.
        node.visible = false;
      }
    });
    if (!capsule) { console.warn("Kidney model: no capsule found"); return; }
    this.capsule = capsule;

    // Centre the model on the capsule and scale it to 2 units tall.
    root.updateMatrixWorld(true);
    var box = new THREE.Box3().setFromObject(capsule);
    var centre = box.getCenter(new THREE.Vector3());
    var size = box.getSize(new THREE.Vector3());
    root.position.sub(centre);
    this.holder = new THREE.Group();
    this.holder.add(root);
    this.holder.scale.setScalar(2 / size.y);
    this.modelSize = { width: (size.x / size.y) * 2, height: 2 };
    this.pivot.add(this.holder);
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
      // Where CSS puts the baseline inside the line box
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
    this.entered = true;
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
    if (!this.visible || !this.renderer || this.canvas.clientWidth < 2) { return; }
    if (this.scroll > this.hero.offsetHeight) { return; }
    this.time += dt;
    if (performance.now() < this.mirrorTextUntil) { this.drawBackdrop(); }

    if (!this.reduceMotion) {
      if (!this.dragging && this.revealStarted) {
        // A slow swing either side of the front view, pulled by a soft spring.
        var swing = 0.5 * Math.sin(this.time * 0.3);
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
    this.updateXray(dt);
    this.place();
    this.renderer.render(this.scene, this.camera);
  };

  // Looking at the kidney (hovering it) clears the glass and lights the mechanism.
  // With no pointer around (say, on a projector), it breathes in and out by itself.
  KidneyScene.prototype.updateXray = function (dt) {
    var idle = performance.now() - this.lastPointerTime > 3500;
    var hovering = false;
    if (this.pointer && this.capsule && this.revealStarted) {
      this.raycaster.setFromCamera(this.pointer, this.camera);
      hovering = this.raycaster.intersectObject(this.capsule, false).length > 0;
    }
    if (hovering) { this.xray.target = 1; }
    else if (idle) { this.xray.target = 0.45 + 0.4 * Math.sin(this.time * 0.7); }
    else { this.xray.target = 0.12; }
    if (this.reduceMotion) { this.xray.value = this.xray.target; } else { this.xray.step(dt); }
    this.hero.classList.toggle("looking", hovering);

    var x = Math.max(0, Math.min(1, this.xray.value));
    if (this.glass) {
      this.glass.roughness = 0.07 - 0.05 * x;
      this.glass.iridescence = 0.22 + 0.2 * x;
    }
    var time = this.time;
    this.pyramids.forEach(function (pyramid, index) {
      var wave = Math.max(0, Math.sin(time * 2.1 - index * 0.62));
      var pulse = 0.35 + 0.65 * wave * wave;
      pyramid.material.emissiveIntensity = (0.2 + 1.5 * x) * pulse;
      var edge = (0.35 + 1.1 * x) * (0.55 + 0.45 * pulse);
      pyramid.edges.color.setRGB(1.0 * edge, 0.23 * edge, 0.18 * edge);
    });
    this.redLight.intensity = 0.2 + 1.6 * x;
    if (this.pointer) {
      this.pointerLight.position.set(this.pointer.x * 3, this.pointer.y * 2, 3);
    }
  };

  KidneyScene.prototype.place = function () {
    var aspect = this.camera.aspect;
    var halfHeight = this.camera.position.z * Math.tan((this.camera.fov * Math.PI) / 360);
    var size = this.modelSize || { width: 1.2, height: 2 };
    var fitHeight = (halfHeight * 2 * (aspect < 0.9 ? 0.5 : 0.78)) / size.height;
    var fitWidth = (halfHeight * 2 * aspect * (aspect < 0.9 ? 0.62 : 0.6)) / size.width;
    var scale = Math.min(fitHeight, fitWidth) * Math.max(0, this.grow.value);
    var progress = Math.min(1, this.scroll / Math.max(1, this.hero.offsetHeight));
    var floatY = this.reduceMotion ? 0 : Math.sin(this.time * 0.9) * 0.035;
    this.pivot.position.set(
      aspect < 0.9 ? 0 : halfHeight * aspect * 0.04,
      (aspect < 0.9 ? 0.04 * halfHeight : 0) + floatY + progress * halfHeight * 0.55,
      0
    );
    this.pivot.scale.setScalar(Math.max(0.0001, scale));
    this.pivot.rotation.set(this.tiltX.value + 0.08 + progress * 0.5, this.yaw + this.tiltY.value, -0.12);
  };

  return KidneyScene;
})();
