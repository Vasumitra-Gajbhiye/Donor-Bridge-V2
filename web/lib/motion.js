// motion.js: the pieces every moving part of the page shares.
//
//   reduceMotion()  -> true if the visitor asked their device for less motion
//   Spring          -> pulls a value towards a target with a little bounce
//   addTicker(fn)   -> runs fn(dt, timeInSeconds) on every animation frame
//
// There is only ONE animation loop for the whole page. Each moving part adds
// a "ticker" function to it, and removes it again when it leaves the page.

let reduceMotionAnswer = null;

export function reduceMotion() {
  if (typeof window === "undefined") {
    return false;
  }
  if (reduceMotionAnswer === null) {
    reduceMotionAnswer = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
  return reduceMotionAnswer;
}

export function clamp(x, low, high) {
  return Math.max(low, Math.min(high, x));
}

// A spring pulls `value` towards `target`. Low damping = more bounce.
export class Spring {
  constructor(value, stiffness, damping, ignoreReduceMotion) {
    this.value = value;
    this.target = value;
    this.velocity = 0;
    this.stiffness = stiffness;
    this.damping = damping;
    // The glass kidney handles reduced motion itself, so it can ask the spring not to.
    this.ignoreReduceMotion = ignoreReduceMotion === true;
  }

  // Moves the spring forward by dt seconds. Returns false once it has settled.
  step(dt) {
    if (reduceMotion() && !this.ignoreReduceMotion) {
      this.value = this.target;
      this.velocity = 0;
      return false;
    }
    const steps = Math.max(1, Math.ceil(dt * 240));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      const force = -this.stiffness * (this.value - this.target) - this.damping * this.velocity;
      this.velocity = this.velocity + force * h;
      this.value = this.value + this.velocity * h;
    }
    if (Math.abs(this.value - this.target) < 0.0005 && Math.abs(this.velocity) < 0.0005) {
      this.value = this.target;
      this.velocity = 0;
      return false;
    }
    return true;
  }
}

// ---------------------------------------------------------------
// The one animation loop
// ---------------------------------------------------------------
const tickers = [];
let loopStarted = false;
let lastTime = 0;

function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (!document.hidden) {
    // Copy the list first, in case a ticker removes itself while we run.
    const running = tickers.slice();
    for (let i = 0; i < running.length; i++) {
      running[i](dt, now / 1000);
    }
  }
  requestAnimationFrame(loop);
}

// Adds a function to the loop. Returns a function that takes it off again.
export function addTicker(ticker) {
  if (!loopStarted) {
    loopStarted = true;
    lastTime = performance.now();
    requestAnimationFrame(loop);
  }
  tickers.push(ticker);
  return function removeTicker() {
    const index = tickers.indexOf(ticker);
    if (index !== -1) {
      tickers.splice(index, 1);
    }
  };
}
