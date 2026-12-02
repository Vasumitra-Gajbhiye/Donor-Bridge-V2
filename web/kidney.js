// kidney.js: the kidney swap logic, copied from kidney_swap/ so the page can run it live.
//
// Each part matches a Python file:
//   PythonRandom              -> Python's own random.Random (so make_pool gives the SAME pools)
//   canGive, makePool         -> pool.py
//   ringValue, planValue,
//   findRings                 -> rings.py
//   greedySolve               -> greedy.py
//   exactSolve                -> exact.py (same recursion, same bound, same answers)
//   fastExactSolve            -> a quicker exact search for the bigger pools in the Lab
//
// If you change a rule in kidney_swap/, change it here too.

var Kidney = (function () {

  // ---------------------------------------------------------------
  // Python's random number generator (Mersenne Twister, MT19937).
  // Written out by hand so that a seed here gives exactly the same
  // numbers as random.Random(seed) in Python.
  // ---------------------------------------------------------------
  function PythonRandom(seed) {
    this.state = new Uint32Array(624);
    this.index = 625;
    this.seedWithArray(seedToKey(seed));
  }

  // Python splits a whole-number seed into 32-bit pieces, smallest piece first.
  function seedToKey(seed) {
    var number = Math.abs(Math.floor(seed));
    var key = [];
    while (number > 0) {
      key.push(number % 4294967296);
      number = Math.floor(number / 4294967296);
    }
    if (key.length === 0) {
      key.push(0);
    }
    return key;
  }

  PythonRandom.prototype.seedWithNumber = function (seed) {
    var state = this.state;
    state[0] = seed >>> 0;
    for (var i = 1; i < 624; i++) {
      var previous = state[i - 1] ^ (state[i - 1] >>> 30);
      state[i] = (Math.imul(1812433253, previous) + i) >>> 0;
    }
    this.index = 624;
  };

  PythonRandom.prototype.seedWithArray = function (key) {
    var state = this.state;
    this.seedWithNumber(19650218);
    var i = 1;
    var j = 0;
    var steps = Math.max(624, key.length);
    for (; steps > 0; steps--) {
      var previous = state[i - 1] ^ (state[i - 1] >>> 30);
      state[i] = ((state[i] ^ Math.imul(previous, 1664525)) + key[j] + j) >>> 0;
      i++;
      j++;
      if (i >= 624) { state[0] = state[623]; i = 1; }
      if (j >= key.length) { j = 0; }
    }
    for (steps = 623; steps > 0; steps--) {
      var previousAgain = state[i - 1] ^ (state[i - 1] >>> 30);
      state[i] = ((state[i] ^ Math.imul(previousAgain, 1566083941)) - i) >>> 0;
      i++;
      if (i >= 624) { state[0] = state[623]; i = 1; }
    }
    state[0] = 0x80000000;
    this.index = 624;
  };

  PythonRandom.prototype.nextWord = function () {
    var state = this.state;
    if (this.index >= 624) {
      // Make the next 624 numbers in one go (the "twist").
      for (var k = 0; k < 624; k++) {
        var mixed = (state[k] & 0x80000000) | (state[(k + 1) % 624] & 0x7fffffff);
        var next = state[(k + 397) % 624] ^ (mixed >>> 1);
        if (mixed & 1) { next = next ^ 0x9908b0df; }
        state[k] = next >>> 0;
      }
      this.index = 0;
    }
    var y = state[this.index];
    this.index++;
    y = y ^ (y >>> 11);
    y = y ^ ((y << 7) & 0x9d2c5680);
    y = y ^ ((y << 15) & 0xefc60000);
    y = y ^ (y >>> 18);
    return y >>> 0;
  };

  // Same as Python's rng.random(): a number from 0 up to (not including) 1.
  PythonRandom.prototype.random = function () {
    var a = this.nextWord() >>> 5;
    var b = this.nextWord() >>> 6;
    return (a * 67108864 + b) / 9007199254740992;
  };

  // Same as Python's rng.choices(items, weights)[0].
  PythonRandom.prototype.choice = function (items, weights) {
    var runningTotals = [];
    var total = 0;
    for (var i = 0; i < weights.length; i++) {
      total = total + weights[i];
      runningTotals.push(total);
    }
    var target = this.random() * total;
    // Find the first running total that is bigger than the target (Python's bisect_right).
    var low = 0;
    var high = items.length - 1;
    while (low < high) {
      var middle = Math.floor((low + high) / 2);
      if (target < runningTotals[middle]) { high = middle; } else { low = middle + 1; }
    }
    return items[low];
  };

  // ---------------------------------------------------------------
  // pool.py
  // ---------------------------------------------------------------
  var BLOOD_GROUPS = ["O", "A", "B", "AB"];
  // Agrawal et al. (2014), 10,000 Indian donors (same numbers as pool.py)
  var INDIA_BLOOD_MIX = { O: 0.3712, A: 0.2288, B: 0.3226, AB: 0.0774 };
  var TISSUE_PASS_CHANCE = 0.89;
  var GIVES_TO = {
    O: ["O", "A", "B", "AB"],
    A: ["A", "AB"],
    B: ["B", "AB"],
    AB: ["AB"]
  };

  function canGive(donor, patient) {
    return GIVES_TO[donor].indexOf(patient) !== -1;
  }

  // A pool is { families: [{id, patient, donor}], arrows: [[i, j], ...] }
  function makePool(n, seed) {
    var rng = new PythonRandom(seed);
    var groups = Object.keys(INDIA_BLOOD_MIX);
    var weights = [];
    for (var g = 0; g < groups.length; g++) {
      weights.push(INDIA_BLOOD_MIX[groups[g]]);
    }

    var families = [];
    while (families.length < n) {
      var patient = rng.choice(groups, weights);
      var donor = rng.choice(groups, weights);
      // Same rule as pool.py: join if blood doesn't match, or if it matches but tissue fails.
      if (!canGive(donor, patient)) {
        families.push({ id: families.length + 1, patient: patient, donor: donor });
      } else if (rng.random() >= TISSUE_PASS_CHANCE) {
        families.push({ id: families.length + 1, patient: patient, donor: donor });
      }
    }

    var arrows = [];
    for (var a = 0; a < families.length; a++) {
      for (var b = 0; b < families.length; b++) {
        if (a === b) { continue; }
        if (canGive(families[a].donor, families[b].patient)) {
          if (rng.random() < TISSUE_PASS_CHANCE) {
            arrows.push([families[a].id, families[b].id]);
          }
        }
      }
    }
    return { families: families, arrows: arrows };
  }

  // The 6-family worked example from simple_plan/INSTRUCTIONS.md, arrows typed in by hand.
  function examplePool() {
    var bloods = [["A", "B"], ["O", "B"], ["B", "O"], ["B", "O"], ["B", "B"], ["B", "AB"]];
    var families = [];
    for (var i = 0; i < bloods.length; i++) {
      families.push({ id: i + 1, patient: bloods[i][0], donor: bloods[i][1] });
    }
    var arrows = [[1, 4], [1, 6], [2, 3], [2, 4], [2, 5], [2, 6], [3, 1], [3, 2], [3, 4],
                  [3, 5], [3, 6], [4, 1], [4, 2], [4, 6], [5, 3], [5, 4], [5, 6]];
    return { families: families, arrows: arrows };
  }

  // ---------------------------------------------------------------
  // rings.py
  // ---------------------------------------------------------------
  function ringValue(ring, p) {
    return ring.length * Math.pow(p, ring.length);
  }

  function planValue(plan, p) {
    var total = 0;
    for (var i = 0; i < plan.length; i++) {
      total = total + ringValue(plan[i], p);
    }
    return total;
  }

  function findRings(pool, maxLength) {
    var ids = pool.families.map(function (family) { return family.id; });
    var hasArrow = {};
    pool.arrows.forEach(function (arrow) { hasArrow[arrow[0] + "," + arrow[1]] = true; });
    function arrow(i, j) { return hasArrow[i + "," + j] === true; }

    var rings = [];
    ids.forEach(function (a) {
      ids.forEach(function (b) {
        if (a < b && arrow(a, b) && arrow(b, a)) { rings.push([a, b]); }
      });
    });
    if (maxLength >= 3) {
      ids.forEach(function (a) {
        ids.forEach(function (b) {
          if (a < b && arrow(a, b)) {
            ids.forEach(function (c) {
              if (a < c && b !== c && arrow(b, c) && arrow(c, a)) { rings.push([a, b, c]); }
            });
          }
        });
      });
    }
    return rings;
  }

  function ringClashes(ring, used) {
    for (var i = 0; i < ring.length; i++) {
      if (used[ring[i]]) { return true; }
    }
    return false;
  }

  // ---------------------------------------------------------------
  // greedy.py
  // ---------------------------------------------------------------
  function greedySolve(rings, p) {
    // JavaScript's sort keeps equal items in order, like Python's sorted().
    var bestFirst = rings.slice().sort(function (x, y) { return ringValue(y, p) - ringValue(x, p); });
    var plan = [];
    var used = {};
    bestFirst.forEach(function (ring) {
      if (!ringClashes(ring, used)) {
        plan.push(ring);
        ring.forEach(function (family) { used[family] = true; });
      }
    });
    return plan;
  }

  // ---------------------------------------------------------------
  // exact.py: skip-or-take recursion with the same bound.
  // Good for the small worked example; picks the same plan as Python.
  // ---------------------------------------------------------------
  function exactSolve(rings, p) {
    function mostWeCouldAdd(start, used) {
      var bestShare = {};
      for (var r = start; r < rings.length; r++) {
        var ring = rings[r];
        if (ringClashes(ring, used)) { continue; }
        var share = ringValue(ring, p) / ring.length;
        ring.forEach(function (family) {
          if (bestShare[family] === undefined || share > bestShare[family]) { bestShare[family] = share; }
        });
      }
      var total = 0;
      Object.keys(bestShare).forEach(function (family) { total = total + bestShare[family]; });
      return total;
    }

    function bestFrom(start, used) {
      if (start === rings.length) { return { value: 0, plan: [] }; }
      var skip = bestFrom(start + 1, used);
      var ring = rings[start];
      if (ringClashes(ring, used)) { return skip; }

      var usedAfterTaking = Object.assign({}, used);
      ring.forEach(function (family) { usedAfterTaking[family] = true; });
      var mostTakeCouldBeWorth = ringValue(ring, p) + mostWeCouldAdd(start + 1, usedAfterTaking);
      if (mostTakeCouldBeWorth <= skip.value) { return skip; }

      var rest = bestFrom(start + 1, usedAfterTaking);
      var takeValue = ringValue(ring, p) + rest.value;
      if (takeValue > skip.value) {
        return { value: takeValue, plan: [ring].concat(rest.plan) };
      }
      return skip;
    }

    return bestFrom(0, {}).plan;
  }

  // ---------------------------------------------------------------
  // A faster exact search for the Lab's bigger pools.
  // Instead of "skip or take each ring", it goes family by family:
  // the next free family either joins one of its rings, or stays unmatched.
  // It gives a plan with the same (best) value as exact.py and the ILP.
  // Returns { plan, value, proven }; proven is false if it ran out of time (timeLimitMs).
  // ---------------------------------------------------------------
  function fastExactSolve(rings, p, timeLimitMs) {
    if (!timeLimitMs) { timeLimitMs = 600; }
    var startTime = Date.now();
    var ringsOfFamily = {};
    var bestShare = {};
    rings.forEach(function (ring) {
      var share = ringValue(ring, p) / ring.length;
      ring.forEach(function (family) {
        if (!ringsOfFamily[family]) { ringsOfFamily[family] = []; bestShare[family] = 0; }
        ringsOfFamily[family].push(ring);
        if (share > bestShare[family]) { bestShare[family] = share; }
      });
    });
    var families = Object.keys(ringsOfFamily).map(Number).sort(function (x, y) { return x - y; });
    families.forEach(function (family) {
      ringsOfFamily[family].sort(function (x, y) { return ringValue(y, p) - ringValue(x, p); });
    });

    var used = {};
    var currentPlan = [];
    var best = { value: -1, plan: [] };
    var nodes = 0;
    var gaveUp = false;

    function search(position, currentValue) {
      nodes++;
      // Check the clock now and then. If we run out of time, keep the best plan found so far.
      if (nodes % 2000 === 0 && Date.now() - startTime > timeLimitMs) { gaveUp = true; }
      if (gaveUp) { return; }
      while (position < families.length && used[families[position]]) { position++; }
      if (position === families.length) {
        if (currentValue > best.value + 1e-12) {
          best = { value: currentValue, plan: currentPlan.slice() };
        }
        return;
      }
      // Bound: every free family gets its best share from a ring that is still possible
      // (no member already used). Can that beat the best so far? If not, stop here.
      var bound = currentValue;
      for (var k = position; k < families.length; k++) {
        var free = families[k];
        if (used[free]) { continue; }
        var freeRings = ringsOfFamily[free];
        for (var f = 0; f < freeRings.length; f++) {
          if (!ringClashes(freeRings[f], used)) {
            // Rings are sorted best first, so the first possible one has the best share.
            bound = bound + ringValue(freeRings[f], p) / freeRings[f].length;
            break;
          }
        }
      }
      if (bound <= best.value + 1e-12) { return; }

      var family = families[position];
      var options = ringsOfFamily[family];
      for (var r = 0; r < options.length && !gaveUp; r++) {
        var ring = options[r];
        if (ringClashes(ring, used)) { continue; }
        ring.forEach(function (member) { used[member] = true; });
        currentPlan.push(ring);
        search(position + 1, currentValue + ringValue(ring, p));
        currentPlan.pop();
        ring.forEach(function (member) { used[member] = false; });
      }
      // Or leave this family out of every ring.
      used[family] = true;
      search(position + 1, currentValue);
      used[family] = false;
    }

    search(0, 0);
    if (best.value < 0) { best = { value: 0, plan: [] }; }
    return { plan: best.plan, value: best.value, proven: !gaveUp };
  }

  return {
    PythonRandom: PythonRandom,
    BLOOD_GROUPS: BLOOD_GROUPS,
    canGive: canGive,
    makePool: makePool,
    examplePool: examplePool,
    ringValue: ringValue,
    planValue: planValue,
    findRings: findRings,
    greedySolve: greedySolve,
    exactSolve: exactSolve,
    fastExactSolve: fastExactSolve
  };
})();

// Lets Node load this file for testing (the browser ignores this).
if (typeof module !== "undefined") { module.exports = Kidney; }
