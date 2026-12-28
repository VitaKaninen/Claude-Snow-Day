// ==UserScript==
// @name        Claude Snow Day
// @namespace   https://github.com/VitaKaninen
// @version     0.56.0
// @author      VitaKaninen
// @description Keeps the winter snow on Claude's new-chat page all year: falling flakes, a drift on the message box you can sweep into snowballs and snowmen. Steps aside while Claude's own snow is on.
// @match       https://claude.ai/*
// @run-at      document-idle
// @noframes
// @grant       none
// @downloadURL https://raw.githubusercontent.com/VitaKaninen/Claude-Snow-Day/main/Claude-Snow-Day.user.js
// @updateURL   https://raw.githubusercontent.com/VitaKaninen/Claude-Snow-Day/main/Claude-Snow-Day.user.js
// ==/UserScript==

(function () {
  'use strict';

  // Keep: Tampermonkey makes every use of a global slow (docs/SPEED.md)
  const { Math, performance, Infinity, Number, Object, Array, Map, Float32Array, Float64Array, Uint32Array, document } = window, undefined = void 0;

  const CFG = {
    paths: /^\/(new)?\/?$/,
    flakesPerPixel: 1 / 11000,
    maxFlakes: 6000, onePicture: 600,
    stormFlakes: 0.2,
    coatHeight: 10,
    pour: 0.07,
    packing: 0.1,
    airDrag: 0.1,
    airShelter: 2,
    airHold: 1.5,
    swirl: 2.2,
    stir: 1.6,
    clumpFall: 165,
    hop: 1.5,
    wear: 12,
    grains: 120,
    gatherSpeed: 600,
    maxBalls: 12,
    maxCrumbs: 600,
    maxGrains: 1000,
    squallGrains: 250,
  };
  const KEY = 'claude-snow-day.off';
  const PREFS_KEY = 'claude-snow-day.settings';
  // Defaults reproduce the original, except gustLow, caught, the trees, the clearing gust and the slow start
  const DEFAULTS = {
    flowMin: 100, flowMax: 100, windMin: 0, windMax: 0, everyMin: 3, everyMax: 10,
    sizeStart: 3, sizeMost: 11, fallMin: 15, fallMax: 35, gust: 100, gustLow: 200, caught: 50,
    storm: true, stormDepth: 25, stormMin: 5, stormMax: 10, stormPower: 100, restAfter: 0, squall: true, squallGap: 20,
    driftHeight: 91, groundAfter: 10, groundScale: 100, buildSpeed: 100, scour: 100, throwSpeed: 900, trees: 0, oak: 100, bar: false,
  };
  // [title, [label, unit, lowest, highest, key, key for max?]...]
  const FIELDS = [
    ['Weather', ['Snowfall', '% of normal', 0, 5000, 'flowMin', 'flowMax'], ['Wind (minus = left)', 'px/s', -300, 300, 'windMin', 'windMax'], ['Changes every', 'minutes', 0.1, 600, 'everyMin', 'everyMax']],
    ['Flakes', ['Largest at the start', 'px', 1, 30, 'sizeStart'], ['Largest in a blizzard', 'px', 1, 30, 'sizeMost']],
    ['How they fall', ['Falling speed', 'px/s', 1, 300, 'fallMin', 'fallMax'], ['Air moved by the mouse', '%', 0, 500, 'gust'], ['Same, close to the bottom snow', '%', 0, 500, 'gustLow'], ['Caught by the message box, biggest first', '%', 0, 100, 'caught']],
    ['Blizzard', ['Lasts', 'minutes', 0, 600, 'stormMin', 'stormMax'], ['Starts once the bottom snow is', 'px deep', 0, 300, 'stormDepth'], ['Strength', '%', 0, 200, 'stormPower']],
    ['Saving power', ['Stop everything after', 'idle min, 0 = never', 0, 1200, 'restAfter']],
    ['Clearing gust', ['Not more often than', 'minutes', 0, 600, 'squallGap']],
    ['Snow on the ground', ['Depth on the message box', 'px', 0, 300, 'driftHeight'], ['Depth at the bottom', '%', 0, 300, 'groundScale'], ['Snow stays on the ground after', 'minutes', 0, 600, 'groundAfter'], ['Build-up speed', '%', 0, 5000, 'buildSpeed'], ['Blown around by wind', '%', 0, 500, 'scour'], ['Mouse speed that throws snow', 'px/s', 100, 5000, 'throwSpeed'], ['Bare trees at the sides', '% size, 0 = none', 0, 150, 'oak'], ['Small trees in the background', '0 = none', 0, 12, 'trees']],
  ];
  function readPrefs() {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(PREFS_KEY)) || {}; } catch (e) { /* unreadable: defaults */ }
    const out = { ...DEFAULTS };
    for (const k in out) if (typeof saved[k] === typeof out[k]) out[k] = saved[k];
    return out;
  }
  let prefs = readPrefs();
  const between = (a, b, t) => Math.min(a, b) + Math.abs(b - a) * t;
  const GRAVITY = 1500;
  const BREAK_SPEED = 560;
  // A ball holds this much less loose snow than its mass
  const PACKED = 1.6;
  const NEST = 0.85;
  const HEAD_MIN_BASE = 10.5;

  const DARK = { flake: '#ffffff', far: 0.31, near: 0.53, size: 1, speed: 1, amount: 1, body: '#e9e9e8', ink: [0, 0, 0], inkA: 0.05, rim: 0, crumb: '#e9e9e8', grain: 0.35, ball: 0.8, twig: '#403f39', pine: ['#2f3d37', '#394a42'], pineFar: ['#27322d', '#2e3a35'], snowFar: '#b4b6b6', bark: '#3a332d', limb: '#e9e9e8', oak: ['#28231f', '#3d352e', '#1d1916'], frost: '#b9bec4' };
  const LIGHT = { flake: '#aac5e6', far: 1, near: 1, size: 1.26, speed: 1.5, amount: 1.8, body: '#ffffff', ink: [172, 202, 242], inkA: 0.3, rim: 0.2, crumb: '#ddeaf9', grain: 0.14, ball: 0.4, twig: '#3d3d3a', pine: ['#7d9a8d', '#8fab9e'], pineFar: ['#a9bfb5', '#b8cac1'], snowFar: '#f2f7fd', bark: '#94887c', limb: '#d9e6f7', oak: ['#7d7064', '#9c8e80', '#6b5f55'], frost: '#bcd3ee' };

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const rand = (a, b) => a + Math.random() * (b - a);
  const radiusOf = (mass) => Math.sqrt(mass / 1.6 / Math.PI);
  const massOf = (radius) => radius * radius * 1.6 * Math.PI;

  // Smooth 1-D noise, 0..1
  function noise(x, seed) {
    const h = (n) => { const s = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453; return s - Math.floor(s); };
    const i = Math.floor(x), f = x - i;
    return mix(h(i), h(i + 1), f * f * (3 - 2 * f));
  }

  // ---- snow layer: one height per pixel column

  class Layer {
    constructor(width, seed) {
      this.w = Math.max(1, Math.round(width));
      this.h = new Float64Array(this.w);
      this.got = 0;
      this.firm = new Float64Array(this.w); // height of the packed snow, under the loose snow
      this.seed = seed;
    }
    // Same snow stretched to a new width
    resized(width) {
      const next = new Layer(width, this.seed);
      for (let i = 0; i < next.w; i++) { const j = Math.floor(i * this.w / next.w); next.h[i] = this.h[j]; next.firm[i] = this.firm[j]; }
      return next;
    }
    has(x) { return x >= 0 && x < this.w; }
    at(x) { return this.has(x) ? this.h[x | 0] : 0; }
    // One flake lands: a tiny bump, rolled off any steep pile. `got` = snow that landed since the last frame
    flake(x, mass, size) {
      const at = (i) => (this.has(i) ? this.h[i] : Infinity);
      let c = Math.round(x);
      for (let n = 0; n < 30; n++) { const l = at(c - 5), e = at(c + 5); if (at(c) - Math.min(l, e) < 3) break; c += l < e || (l === e && Math.random() < 0.5) ? -5 : 5; }
      const r = Math.max(1, Math.round(size / 2)), all = (r + 1) ** 2;
      for (let k = -r; k <= r; k++) if (this.has(c + k)) { const by = mass * (r + 1 - Math.abs(k)) / all; this.h[c + k] += by; this.got += by; }
    }
    // Falling snow fills small gaps first, so ragged snow slowly grows smooth on top; broad hills and walls stay, slits and stumps do not
    sift(by, margin = 1) {
      const { h, w } = this, sum = this.sums ||= new Float64Array(w + 1), gain = this.gain ||= new Float64Array(w);
      let all = 0;
      for (let i = 0; i < w; i++) sum[i + 1] = sum[i] + h[i];
      for (let i = margin; i < w - margin; i++) {
        const r = Math.min(7, i, w - 1 - i), d = (sum[i + r + 1] - sum[i - r]) / (2 * r + 1) - h[i], l = h[i - r] - h[i], e = h[i + r] - h[i], small = Math.min(l, e) > 2 || Math.max(l, e) < -2 ? 1 : ease(9, 3, Math.abs(d));
        all += gain[i] = d > 0.5 ? small * Math.min(by * 7, (d - 0.5) * 0.3) : d < -0.5 ? small * Math.max(-by * 2, (d + 0.5) * 0.3) : 0;
      }
      all /= w - 2 * margin;
      for (let i = margin; i < w - margin; i++) h[i] = Math.max(0, h[i] + gain[i] - all);
    }
    // Set a lump down: it fills what is under it and keeps its own ragged top, `tall` px from edge to crown
    chunk(x, mass, wide, tall = mass / wide) {
      const { h, w } = this, half = wide / 2;
      x = clamp(x, Math.min(half, w / 2), Math.max(w - 1 - half, w / 2));
      const a = Math.max(0, Math.ceil(x - half)), b = Math.min(w - 1, Math.floor(x + half)), n = b - a + 1;
      if (n < 1 || !(mass > 0)) return;
      const at = [-1, rand(-0.9, -0.65), rand(-0.5, -0.25), rand(-0.1, 0.2), rand(0.35, 0.55), rand(0.7, 0.92), 1];
      const up = [rand(-1.2, -0.8), rand(-0.7, -0.2), rand(-0.3, 0.1), rand(-0.25, 0.25), rand(-0.3, 0.1), rand(-0.7, -0.2), rand(-1.2, -0.8)];
      const top = new Float64Array(n), rough = Math.min(1.4, tall * 0.2);
      let lo = Infinity, hi = -Infinity;
      for (let i = a, k = 1; i <= b; i++) {
        const u = (i - x) / half;
        while (k < 6 && at[k] < u) k++;
        const v = top[i - a] = tall * mix(up[k - 1], up[k], clamp((u - at[k - 1]) / (at[k] - at[k - 1]), 0, 1)) + rand(-0.5, 0.5) * rough;
        lo = Math.min(lo, h[i] - v); hi = Math.max(hi, h[i] - v);
      }
      hi += mass / n;
      for (let p = 0; p < 24; p++) {
        const mid = (lo + hi) / 2;
        let sum = 0;
        for (let i = a; i <= b; i++) sum += Math.max(0, mid + top[i - a] - h[i]);
        if (sum > mass) hi = mid; else lo = mid;
      }
      for (let i = a; i <= b; i++) h[i] = Math.max(h[i], lo + top[i - a]);
    }
    // Where a lump of this width comes to rest: it tumbles off steep heaps
    tumble(x, wide) {
      const { w } = this, half = Math.max(4, wide / 2), high = (c) => (c < 0 || c >= w ? Infinity : this.mean(c, half));
      for (let n = 0; n < 40; n++) {
        const l = high(x - half * 2), r = high(x + half * 2);
        if (high(x) - Math.min(l, r) <= half * 1.2) break;
        x += (l < r ? -1 : 1) * half * 1.6;
      }
      return clamp(x, 0, w - 1);
    }
    // Add or remove a smooth low mound without loosening the snow; returns the mass moved
    shift(x, mass, spread, floor) {
      const a = Math.max(0, Math.ceil(x - spread)), b = Math.min(this.w - 1, Math.floor(x + spread));
      let sum = 0, moved = 0;
      for (let i = a; i <= b; i++) sum += 1 - ((i - x) / (spread + 1)) ** 2;
      for (let i = a; i <= b; i++) {
        const want = mass * (1 - ((i - x) / (spread + 1)) ** 2) / sum, by = floor ? Math.max(want, Math.min(0, floor[i] - this.h[i])) : want;
        this.h[i] += by; moved += by;
      }
      return moved;
    }
    cutTo(i, depth) {
      if (!this.has(i) || this.h[i] <= depth) return 0;
      const taken = this.h[i] - depth;
      this.h[i] = depth;
      return taken;
    }
    take(x, half, depth, floor = 0) {
      let got = 0;
      for (let i = Math.ceil(x - half); i <= x + half; i++) if (this.has(i)) got += this.cutTo(i, Math.max(floor, this.h[i] - depth * (1 - ((i - x) / (half + 1)) ** 2)));
      return got;
    }
    // Height the packed snow in column i has lost
    lost(i) { return this.firm[i] * CFG.packing / (1 - CFG.packing); }
    // Remove height, loose snow first; packed snow comes out loose again. Returns its loose volume
    lift(i, height) {
      const by = Math.min(height, this.h[i]);
      if (by <= 0) return 0;
      const before = this.lost(i);
      this.h[i] -= by; this.firm[i] = Math.min(this.firm[i], this.h[i]);
      return by + before - this.lost(i);
    }
    // Pack the snow under and just around a pointer at (x, z); snow already packed does not give any further
    press(x, z, radius) {
      const { h, firm, w } = this, c = clamp(x, 0, w - 1) | 0, sunk = h[c] + this.lost(c) - (z - radius);
      if (sunk <= 0) return;
      const wide = radius + 24;
      for (let i = Math.max(0, Math.ceil(x - wide)); i <= Math.min(w - 1, x + wide); i++) {
        const lost = this.lost(i), most = Math.min(sunk, (h[i] + lost) * CFG.packing) * ease(wide, radius * 0.6, Math.abs(i - x));
        const by = Math.min(most - lost, (h[i] - firm[i]) * CFG.packing);
        if (by <= 0) continue;
        h[i] -= by; firm[i] += by * (1 - CFG.packing) / CFG.packing;
        this.hot = performance.now();
      }
    }
    // A round pointer moves from (x0, z0) to (x1, z1): from above it packs the snow; `lifts` and `pushes` (0..1) say how
    // much snow it breaks loose going up and sideways; only a `strong` move breaks packed snow. Returns the loosened
    // volume per column and the share of it that was packed
    plow(x0, z0, x1, z1, radius, lifts, pushes, strong) {
      const { h, firm, w } = this, n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 2)), out = new Map();
      const across = Math.abs(x1 - x0) / n, down = Math.max(0, z0 - z1) / n, up = Math.max(0, z1 - z0) / n, side = across * pushes;
      let packed = 0, all = 0;
      for (let s = 1; s <= n; s++) {
        const x = mix(x0, x1, s / n), z = mix(z0, z1, s / n);
        // Under the box's top edge the pointer is behind the snow, not in it
        if (x < -radius || x > w + radius || z < -8) continue;
        if (!pushes && (down > 0 || across > up)) this.press(x, z, radius);
        // What sticks up above its surroundings gets knocked over. A big ball digs no deeper per pass than a small one, or it heaps up waves
        const level = side > 0 ? this.mean(x, 90) : Infinity, knock = Math.min(1, side / 8);
        for (let i = Math.max(0, Math.ceil(x - radius)); i <= Math.min(w - 1, x + radius); i++) {
          const low = Math.max(2, z - Math.sqrt(Math.max(0, radius ** 2 - (i - x) ** 2)));
          const was = firm[i], got = this.lift(i, Math.min(h[i] - Math.max(low, strong ? 0 : was), up * 4 * lifts + side * 0.4 * Math.min(1, 28 / radius) + Math.max(0, h[i] - level) * knock * 0.5));
          if (got > 0) { out.set(i, (out.get(i) || 0) + got); all += got; packed += (was - firm[i]) / (1 - CFG.packing); }
        }
      }
      if (out.size) this.hot = performance.now();
      return { out, packed: all ? packed / all : 0 };
    }
    mean(x, reach) {
      let sum = 0, n = 0;
      for (let i = Math.max(0, Math.ceil(x - reach)); i <= Math.min(this.w - 1, x + reach); i += 4) { sum += this.h[i]; n++; }
      return n ? sum / n : 0;
    }
    near(x, reach) {
      let m = 0;
      for (let i = Math.max(0, Math.ceil(x - reach)); i <= Math.min(this.w - 1, x + reach); i++) m = Math.max(m, this.h[i]);
      return m;
    }
    peak() { let m = 0; for (const v of this.h) if (v > m) m = v; return m; }
  }

  // Thin even coat, steep-shouldered at the box's ends
  function coatGoal(i) {
    const d = Math.min(i, drift.w - 1 - i);
    return CFG.coatHeight * ease(-8, 24, d) * (0.72 + 0.35 * noise(i / 26, drift.seed));
  }
  const bell = (v, at, wide) => Math.exp(-(((v - at) / wide) ** 2) / 2);
  // Deep drift: two broad humps, limited to the room above the box
  function driftGoal(i) {
    const d = Math.min(i, drift.w - 1 - i), t = i / drift.w;
    const hump = 0.59 + 0.045 * ease(0, 0.3, t) + 0.21 * bell(t, 0.425, 0.075) + 0.374 * bell(t, 0.79, 0.12) + 0.035 * bell(t, 0.135, 0.04) - 0.065 * bell(t, 0.95, 0.03);
    const round = Math.sqrt(1 - (1 - clamp((d + 1.5) / 68, 0, 1)) ** 2);
    return Math.min(prefs.driftHeight, Math.max(12, box.y - area.y - 20)) * hump * round;
  }
  // Room left under page controls near the bottom edge, column by column
  function findRoom() {
    if (!host || host.scrollTop > 10) return;
    const before = JSON.stringify(controls);
    controls = [...document.querySelectorAll('button, a')].filter((e) => !panel?.contains(e) && !rig.bar?.contains(e)).map((e) => e.getBoundingClientRect())
      .filter((r) => r.width > 1 && r.left >= area.x && r.right <= area.x + area.w && r.bottom > floorY() - 200 && r.bottom <= floorY() && r.width < area.w * 0.6)
      .map((r) => ({ l: r.left - area.x - 14, r: r.right - area.x + 14, room: Math.max(0, floorY() - r.bottom - 4) }));
    if (JSON.stringify(controls) !== before) shapesTurn++;
  }
  function roomAt(i) {
    let room = Infinity;
    for (const c of controls) { const d = Math.max(0, c.l - i, i - c.r); room = Math.min(room, c.room + d * d / 260); }
    return room;
  }
  function clearControls(dt) {
    if (!controls.length || (push?.kind === 'dozer' && push.layer === ground)) return;
    const k = 1 - Math.exp(-dt / 0.4), { room } = goals();
    for (let i = 0; i < ground.w; i++) { const over = ground.h[i] - room[i]; if (over > 0) { ground.h[i] -= over * k; } }
  }
  const softMin = (a, b) => Math.max(0, Math.min(a, b) - 9 * Math.log(1 + Math.exp(-Math.abs(a - b) / 9)));
  // How deep the bottom snow gets: level, less only where a control needs the room
  const FULL = 0.119;
  const groundGoal = (i) => softMin(roomAt(i), area.h * prefs.groundScale / 100 * FULL);
  // Goal heights per column, redone only when the page, controls or settings change
  let shapes = null, shapesTurn = 0;
  function goals() {
    const key = `${drift.w} ${drift.seed} ${ground.w} ${Math.round(box.y - area.y)} ${Math.round(area.h)} ${shapesTurn}`;
    if (shapes?.key !== key) {
      const list = (n, f) => Float64Array.from({ length: n }, (_, i) => f(i));
      shapes = { key, coat: list(drift.w, coatGoal), drift: list(drift.w, driftGoal), ground: list(ground.w, groundGoal), room: list(ground.w, roomAt) };
    }
    return shapes;
  }
  // In wind the snow on the box drifts too: humps and hollows that change slowly, deeper on the lee side
  let boxed = null;
  function boxGoal() {
    const { drift: calm } = goals(), blown = drift.blown || 0;
    if (blown < 0.02) return calm;
    if (boxed?.calm === calm && Math.abs(clock - boxed.at) < 1) return boxed.shape;
    const most = Math.min(prefs.driftHeight, Math.max(12, box.y - area.y - 20));
    const shape = calm.map((g, i) => Math.min(most, g * mix(1, (0.35 + 0.95 * ease(0.15, 0.85, placed(i / 95, drift.seed + 7, 500))) * (1 + 0.3 * drift.lean * (2 * i / drift.w - 1)), blown)));
    boxed = { calm, at: clock, shape };
    return shape;
  }
  // ---- the cycle (docs/SNOW.md): build (snowfall grows in steps; box and branches freeze first, the ground last), storm, melt, again
  // `fallen` = px of snow that has come down since: it is what cools the surfaces
  let winter = 0, fallen = 0, stormy = 0;
  // px of snow that must fall before it stays on the ground, at a `groundAfter` of 10 min
  const COLD = 28;
  // strength of the blizzard 0-1, warming = how far the thaw has come 0-1, left = seconds until the blizzard ends
  const cycle = { stage: 'build', strength: 0, warming: 0, left: 0, melting: 0, rush: false, quick: false, coming: false, label: null };
  function enterStage(stage, how = {}) {
    Object.assign(cycle, { stage, melting: 0, rush: false, quick: false, coming: false, byHand: false }, how);
    if (stage === 'storm') cycle.left = between(prefs.stormMin, prefs.stormMax, Math.random()) * 60;
    cycle.label?.();
  }
  // By hand: a blizzard within 12 s, or its end and the thaw
  const callStorm = () => { rig.hold = false; enterStage('build', { rush: true }); };
  const callThaw = () => { rig.hold = false; if (cycle.stage !== 'melt' || !cycle.quick) enterStage('melt', { quick: true, melting: cycle.melting }); };
  const blowing = () => cycle.rush || cycle.stage === 'storm';
  const meanOf = (a) => (a.length ? sumOf(a) / a.length : 0);
  const bare = () => meanOf(ground.h) < 1 && meanOf(drift.h) < 1 && oaks.every((o) => o.limbs.every((l) => meanOf(l.load) < 1));
  // The blizzard waits for the bottom snow; after 45 min it comes anyway
  const deepEnough = () => (winter >= prefs.groundAfter * 60 && meanOf(ground.h) >= Math.min(prefs.stormDepth, 0.6 * meanOf(goals().ground))) || winter > 2700;
  function stepCycle(dt) {
    if (rig.hold) return;
    const toward = (v, to, rate) => (v < to ? Math.min(to, v + rate * dt) : Math.max(to, v - rate * dt));
    if (!prefs.storm && cycle.stage === 'storm' && !cycle.byHand) enterStage('build');
    if (cycle.stage === 'melt') {
      cycle.melting += dt;
      cycle.strength = toward(cycle.strength, 0, cycle.quick ? 1 / 8 : 1 / 120);
      if (cycle.strength < 0.5) cycle.warming = toward(cycle.warming, 1, cycle.quick ? 1 / 30 : 1 / 90);
      if (cycle.warming === 1 && (bare() || cycle.melting > 1800)) { winter = fallen = 0; cycle.warming = 0; enterStage('build'); }
      return;
    }
    winter += dt * (cycle.rush ? 21 : 1);
    fallen += dt * (cycle.rush ? 21 : 1) * pour(falling) * prefs.buildSpeed / 100;
    cycle.warming = toward(cycle.warming, 0, 1 / 12);
    if (cycle.stage === 'build') {
      cycle.coming = prefs.storm && (cycle.coming || deepEnough());
      cycle.strength = toward(cycle.strength, cycle.rush || cycle.coming ? 1 : 0, cycle.coming && !cycle.rush ? 1 / 240 : 1 / 12);
      if (cycle.strength === 1) enterStage('storm', { byHand: cycle.rush });
    } else {
      cycle.strength = toward(cycle.strength, 1, 1 / 12);
      cycle.left -= dt;
      if (cycle.left <= 0) enterStage('melt');
    }
  }
  // ---- the test bar: `snow` 0-10 = a downpour that no timer and no surface's cooling counts; `now` follows it; `hold` stops the cycle
  const rig = { snow: 0, now: 0, ebb: false, hold: false, bar: null, show: null };
  // Full snowfall of a blizzard, px/s
  const mostSnow = () => pour(4.2 + 36 * prefs.stormPower / 100);
  const downpour = () => rig.now * mostSnow() * (1 - squall.up);
  // The cycle laid out in minutes, as it usually runs: a = blizzard begins to grow, b = full, c = melting starts, d = end
  function course() {
    const a = prefs.groundAfter + 8, b = a + 4, c = b + (prefs.stormMin + prefs.stormMax) / 2;
    return { a, b, c, d: c + 7 };
  }
  function placeNow() {
    const { a, b, c, d } = course(), { stage, strength, warming } = cycle;
    if (stage === 'melt') return Math.min(d, c + (warming ? Math.max(1 + 1.5 * warming, warming < 1 ? 0 : cycle.melting / 60) : 2 * (1 - strength)));
    if (stage === 'storm') return clamp(c - cycle.left / 60, b, c);
    return strength > 0 ? a + 4 * strength : Math.min(a, winter / 60);
  }
  // Puts everything that runs with the cycle where it would be `at` minutes in; adds no snow
  function goTo(at) {
    const { a, b, c } = course(), flow = (prefs.flowMin + prefs.flowMax) / 200, strength = clamp((at - a) / 4, 0, 1);
    winter = Math.min(at, c) * 60; fallen = 0;
    for (let t = 5; t < winter; t += 10) fallen += 10 * pour(flow * seasonOf(t, 0).flow + 36 * prefs.stormPower / 100 * clamp((t / 60 - a) / 4, 0, 1) ** 1.5) * prefs.buildSpeed / 100;
    if (at < b) { enterStage('build', { coming: at > a }); Object.assign(cycle, { strength, warming: 0 }); }
    else if (at < c) { enterStage('storm', { byHand: true }); Object.assign(cycle, { strength: 1, warming: 0, left: (c - at) * 60 }); }
    else { enterStage('melt', { melting: (at - c) * 60 }); Object.assign(cycle, { strength: clamp(1 - (at - c) / 2, 0, 1), warming: clamp((at - c - 1) / 1.5, 0, 1) }); }
  }
  function clearSnow() {
    drop(); endPush();
    balls = []; crumbs = []; stuck = [];
    for (const l of [drift, ground]) { l.h.fill(0); l.firm.fill(0); l.spare = l.extra = l.owed = l.got = 0; l.chill?.fill(0); l.hot = performance.now(); }
    drift.brink = null;
    for (const o of oaks) for (const l of o.limbs) { l.load.fill(0); l.due.length = 0; }
    for (const t of trees) for (const b of t.boughs) b.load = b.due = 0;
  }
  // t = 1: snow stays on the ground. high, low = how warm the pines, and the air at the ground, still are
  function seasonAt() {
    if (cycle.warming === 0) return seasonOf(winter, cooled(1));
    const now = seasonOf(winter, cooled(1)), start = seasonOf(0, 0), k = ease(0, 1, cycle.warming);
    for (const key in now) now[key] = mix(now[key], start[key], k);
    return now;
  }
  // The snowfall picks up first, to its full calm strength by half the time; only then has enough come down to cool anything
  function seasonOf(winter, cold) {
    const t = prefs.groundAfter > 0 ? winter / (prefs.groundAfter * 60) : 2;
    return { flow: 1 + 0.8 * ease(0.06, 0.16, t) + ease(0.2, 0.32, t) + 1.4 * ease(0.38, 0.5, t), reach: ease(0.06, 0.16, t), high: 1 - ease(0.4, 0.55, cold), low: 1 - ease(0.6, 1, cold) };
  }
  // How far a surface has cooled, 1 = snow stays. `share` = how much snow it takes, against the ground
  function cooled(share) { return prefs.groundAfter > 0 ? fallen / (COLD * prefs.groundAfter / 10 * share) : 2; }
  let season = seasonAt();
  // Snow landing on open ground, px/s, for a snowfall of `f` times the normal. Sparse flakes weigh about what they show;
  // in a blizzard each counts for less, or the page would be full within a minute
  const pour = (f) => CFG.pour * (1 - Math.exp(-f / 2.6) + 1.15 * (1 - Math.exp(-f / 25)));
  // Snow in a flake `d` px wide: `weight` * d * d; `flux` is what flakes of weight 1 would bring, px/s
  let weight = 0, flux = 0;
  // No flake leaves more snow than it shows (unless CFG.maxFlakes cuts their number)
  const weighFlakes = () => {
    weight = flux > 0 ? (pour(falling) * prefs.buildSpeed / 100 * (1 - squall.up) + downpour()) / flux : 0;
    if (flakes.length < CFG.maxFlakes) weight = Math.min(weight, 0.55 * Math.max(1, prefs.buildSpeed / 100));
  };
  // Share of the snowfall that the box and the branches catch: only the big flakes land there
  const catching = () => Math.min(1, prefs.caught * 0.013);
  // ---- melting: every surface starts warm and cools at its own pace: tips of the branches, their thick ends, message box, ground
  const SHARE = { tip: 0.56, trunk: 0.72, box: 0.84, ground: 1 };
  // How fast a bare surface melts snow, px/s: 10 at first, 0.03 (snow begins to stay) once cooled
  function heat(share) {
    return 10 * Math.exp(-Math.min(14, 5.8 * cooled(share) ** 2) * (1 - ease(0, 1, cycle.warming)));
  }
  const limbHeat = (l, i) => heat(mix(SHARE.tip, SHARE.trunk, clamp((l.half[i] - 2) / 14, 0, 1)));
  // What is left of `h` px of snow after dt. It melts from below, faster under more weight, so depth levels off instead of climbing.
  // Only thin snow feels the full heat, or a fallen clod would be gone at once; in the thaw the weight counts for less, or 70 px would be gone in 15 s
  function melt(h, warm, dt) {
    if (h <= 0 || warm < 1e-5) return h;
    const slow = Math.min(warm, 0.15), rate = slow + (warm > slow && h < 12 ? (warm - slow) * Math.exp(-h / 1.5) : 0);
    return Math.max(0, h - rate * (1 + h / mix(2, 60, cycle.warming)) * dt);
  }
  function meltLayer(layer, warm, dt, chill) {
    if (warm < 1e-5) return;
    const { h, w } = layer;
    for (let i = 0; i < w; i++) if (h[i] > 0) h[i] = melt(h[i], chill ? warm * (1 - 0.9 * Math.min(1, chill[i])) : warm, dt);
  }
  // A flake that lands on a warm, bare surface lies there as the flake it is and shrinks away (`stuck`); `on` = drift, ground or a limb.
  // Once it meets snow or another flake, or the surface has cooled, it becomes part of the snow
  let stuck = [];
  const STAY = 0.55;
  const heatUnder = (e) => (e.on === drift ? heat(SHARE.box) : e.on === ground ? heat(SHARE.ground) * (1 - 0.9 * Math.min(1, chilled()[clamp(e.at | 0, 0, ground.w - 1)])) : limbHeat(e.on, e.at));
  const depthUnder = (e) => (e.on.load ? e.on.load[e.at] : e.on.at(e.at));
  // Limbs take fewer flakes than their share of the snow, so each brings more
  const LIMB_GAIN = 1.55;
  function join(e) {
    const m = weight * e.d * e.d * e.left;
    if (e.on.load) {
      // In its own place, or beside it where the snow there is lower
      const { load, n } = e.on;
      let i = e.at;
      for (const k of [Math.max(2, i - 1), Math.min(n, i + 1)]) if (load[i] - load[k] > 1.2) i = k;
      load[i] += m * LIMB_GAIN / CELL;
    } else e.on.flake(e.at, m, e.d);
  }
  function touchSurface(on, at, d, f, shift = 0) {
    const e = { on, at, shift, d, near: f.near, seed: f.seed, left: 1 }, warm = heatUnder(e);
    if (warm < 0.25 || depthUnder(e) > 0.8) { join(e); return; }
    // Gone at once
    if (d * STAY / warm < 0.4) return;
    const close = stuck.find((q) => q.on === on && Math.abs((q.at - at) * (on.load ? CELL : 1) + q.shift - shift) < (q.d + d) * 0.35);
    if (close) { close.left = 0; join({ ...close, left: 1 }); join(e); } else stuck.push(e);
  }
  function stepStuck(dt) {
    stuck = stuck.filter((e) => {
      if (e.on !== drift && e.on !== ground && !oaks.some((o) => o.limbs.includes(e.on))) return false;
      const warm = heatUnder(e);
      e.left -= warm * dt / (e.d * STAY);
      if (e.left <= 0) return false;
      if (warm > 0.05 && depthUnder(e) < 0.8) return true;
      join(e);
      return false;
    });
  }
  function drawStuck(c) {
    for (const e of stuck) {
      const d = e.d * Math.sqrt(e.left);
      let x, y;
      if (e.on.load) { const o = oaks.find((q) => q.limbs.includes(e.on)); if (!o) continue; [x, y] = limbAt(o, e.on, e.at); x += e.shift; y -= e.on.half[e.at] + e.on.load[e.at]; }
      else if (e.on === drift) { x = box.x + e.at; y = driftTop(x); } else { x = area.x + e.at; y = area.y + area.h - ground.at(e.at); }
      const a = (look.far + (look.near - look.far) * e.near) * shown * clamp((y - area.y - 44) / 60, 0, 1), sy = Math.min(19, Math.round(a * 20) - 1) * 24;
      if (sy >= 0) c.drawImage(sprites, (e.seed * 6 | 0) % 6 * 24, sy, 24, 24, x - d / 2, y - d * 0.75, d, d);
    }
  }
  function growSnow(dt) { for (let left = dt; left > 0; left -= 20) growStep(Math.min(20, left), dt > 1); }
  // The flakes bring the snow (stepFlakes). Only for time nobody saw (`skipped`: hidden tab, the button) it is worked out, evenly
  function growStep(dt, skipped) {
    clock += dt; stepCycle(dt);
    stormy = 36 * prefs.stormPower / 100 * cycle.strength ** 1.5;
    season = seasonAt(); if (rig.now) season.reach = Math.max(season.reach, Math.min(1, rig.now * 2));
    falling = (weather.flow ?? 1) * season.flow + stormy;
    const to = goals(), time = dt * prefs.buildSpeed / 100 * (1 - squall.up), by = skipped || !CFG.maxFlakes ? time * pour(falling) : 0;
    loadTrees(by * (1 - catching()), time * season.high, skipped); loadOak(by * catching(), dt, skipped);
    if (by) for (const [layer, more] of [[drift, by * catching()], [ground, by]]) { for (let i = 0; i < layer.w; i++) layer.h[i] += more; layer.got += more * layer.w; }
    meltLayer(drift, heat(SHARE.box), dt);
    if (season.low > 0) { const chill = chilled(), fade = Math.exp(-dt / 15); for (let i = 0; i < ground.w; i++) chill[i] *= fade; }
    meltLayer(ground, heat(SHARE.ground), dt, season.low > 0 && chilled());
    if (stuck.length) stepStuck(dt);
    if (cycle.warming) { blunt(drift, dt); blunt(ground, dt); }
    packBox(boxGoal()); packGround(to.ground);
  }
  // In the thaw thin points melt first, or teeth are left standing
  function blunt(layer, dt) {
    const { w } = layer, was = layer.h.slice(), k = 1 - Math.exp(-dt * cycle.warming * 0.08);
    for (let i = 0; i < w; i++) { const over = was[i] - (was[Math.max(0, i - 5)] + was[Math.min(w - 1, i + 5)]) / 2; if (over > 0) layer.h[i] -= Math.min(over * k, was[i]); }
  }
  // As much as lands packs down once the snow is deep; on the box that also brings out its humps
  function packBox(goal) {
    const { h, w } = drift, by = drift.got / w, deep = drift.mean(w / 2, w) + 3;
    drift.got = 0;
    if (!by) return;
    for (let i = 0; i < w; i++) {
      const d = Math.min(i, w - 1 - i) + 0.5;
      h[i] = Math.max(0, h[i] - by * Math.min(4, (h[i] / Math.max(1, goal[i])) ** 3));
      // Rounded ends, whatever the depth
      if (d < deep) { const over = h[i] - deep * Math.sqrt(1 - (1 - d / deep) ** 2); if (over > 0) h[i] -= Math.min(over, by * 4); }
    }
    drift.sift(by * 0.6, Math.min(24, w >> 2));
  }
  // The bottom snow packs by the same share everywhere, so hills and hollows stay
  function packGround(goal) {
    const { h, firm, w } = ground, by = ground.got, lying = sumOf(h);
    ground.got = 0;
    if (!by || !lying) return;
    const k = Math.max(0, 1 - by / lying * Math.min(4, ((lying + (ground.aloft || 0)) / (sumOf(goal) || 1)) ** 3));
    for (let i = 0; i < w; i++) { h[i] *= k; firm[i] *= k; }
    ground.sift(by / w * 0.4);
  }
  // Snow on the ground chills it for a while, so gathered flakes last longer
  const chilled = () => (ground.chill?.length === ground.w ? ground.chill : (ground.chill = new Float32Array(ground.w)));
  // A flake reaches the bottom snow
  function landFlake(x, d, f) {
    x = x < 0 ? -x : x >= area.w ? 2 * area.w - 2 - x : x;
    const m = weight * d * d;
    touchSurface(ground, x, d, f);
    if (season.low > 0) { const chill = chilled(), cold = Math.exp(-heat(SHARE.ground)); for (let i = Math.max(0, x - 14 | 0); i < Math.min(ground.w, x + 14); i++) chill[i] += m / 28 * 1.5 * cold; }
  }
  // While the ground is warm, small gusts close to it sweep the flakes together in a few places that change
  let gusty = null;
  function gathering() {
    const n = Math.ceil(area.w / 16) + 2;
    if (gusty?.pull.length !== n || Math.abs(clock - gusty.at) > 1) {
      const place = (c) => placed(c * 16 / 85, ground.seed + 203, 60);
      gusty = { at: clock, pull: Float32Array.from({ length: n }, (_, c) => 55 * clamp(4 * (place(c + 1) - place(c - 1)), -1, 1)) };
    }
    return gusty.pull;
  }

  // ---- state

  let off = localStorage.getItem(KEY) === '1';
  let host = null, card = null, back = null, front = null, button = null, sun = null;
  let look = DARK, sprites = null, lumps = null, grain = null;
  const area = { x: 0, y: 0, w: 0, h: 0 };
  const box = { x: 0, y: 0, w: 0, h: 0, r: 14 };
  const mouse = { x: -1e4, y: -1e4, at: -1e4, speed: 0, seen: false };
  let drift = new Layer(1, 1), ground = new Layer(1, 5);
  let controls = [], flakes = [], crumbs = [], balls = [];
  let pushed = null, push = null;
  let held = null, running = false, last = 0, clock = 0, shown = 0, lastInput = performance.now(), lastBusy = 0, lastLayout = 0;

  // Canvas pixels per page pixel. LibreWolf's fingerprinting protection always claims 2; its coarse clock gives it away
  let falseTwo = null;
  function sharpness() {
    const claimed = window.devicePixelRatio || 1;
    if (claimed !== 2) return Math.min(2, claimed);
    falseTwo ??= clockStep(1) > 10;
    return falseTwo ? 1 : 2;
  }
  // Smallest step of the browser's clock, 0 if it stands still
  function clockStep(tries) {
    let least = Infinity;
    for (let k = 0; k < tries; k++) { const a = performance.now(); let b = a; for (let n = 0; b === a && n < 5e6; n++) b = performance.now(); least = Math.min(least, b - a); }
    return least;
  }

  // ---- finding the page parts

  // The rounded, opaque box around the prompt editor
  function findCard() {
    const named = document.querySelector('main [data-cds-part="composer-card"], [data-cds-part="composer-card"]');
    if (named && named.offsetWidth) return named;
    const editor = [...document.querySelectorAll('[contenteditable="true"], main textarea')].find((e) => e.offsetWidth > 200);
    for (let e = editor; e && e !== document.body; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (parseFloat(s.borderTopLeftRadius) >= 8 && !/, 0\)$|transparent/.test(s.backgroundColor) && e.offsetWidth > 260) return e;
    }
    return null;
  }

  const nativeToggle = () => document.querySelector('button[aria-label="Turn snow off"], button[aria-label="Turn snow on"]');
  const nativeIsOn = () => { const b = nativeToggle(); return !!b && b.getAttribute('aria-label') === 'Turn snow off'; };

  function isDark() {
    const mode = document.documentElement.dataset.mode;
    if (mode === 'dark' || mode === 'light') return mode === 'dark';
    for (let e = host; e; e = e.parentElement) {
      const c = getComputedStyle(e).backgroundColor.match(/[\d.]+/g);
      if (c && (c.length < 4 || +c[3] > 0.5)) return +c[0] + +c[1] + +c[2] < 384;
    }
    return matchMedia('(prefers-color-scheme: dark)').matches;
  }

  // ---- artwork

  const SPECKS = Float32Array.from({ length: 128 * 128 }, Math.random);

  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  function makeArt() {
    sprites = canvas(6 * 24, 20 * 24);
    const s = sprites.getContext('2d');
    for (let v = 0; v < 6; v++) for (let k = 0; k < 20; k++) {
      s.save();
      s.globalAlpha = 1;
      const c = canvas(24, 24), g = c.getContext('2d');
      g.translate(12, 12); g.rotate(v * 0.52); g.scale(1, 0.72); g.strokeStyle = g.fillStyle = look.flake; g.lineCap = 'round'; g.lineWidth = 5;
      for (let a = 0; a < 6; a++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 8.5); g.stroke(); }
      g.beginPath(); g.arc(0, 0, 7, 0, 7); g.fill();
      s.globalAlpha = (k + 1) / 20;
      s.drawImage(c, v * 24, k * 24);
      s.restore();
    }
    const t = canvas(128, 128), g = t.getContext('2d'), d = g.createImageData(128, 128);
    for (let i = 0; i < d.data.length; i += 4) { d.data.set(look.ink, i); d.data[i + 3] = 255 * look.inkA * look.grain * SPECKS[i / 4]; }
    g.putImageData(d, 0, 0);
    grain = front.getContext('2d').createPattern(t, 'repeat');
    drift.art = ground.art = null;
    lumps = canvas(8 * 32, 32);
    const l = lumps.getContext('2d');
    l.fillStyle = look.crumb;
    for (let k = 0; k < 8; k++) lumpPath(l, k * 32 + 16, 16, 12, k * 0.8);
  }

  const ICON = '<g fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">' +
    [0, 60, 120, 180, 240, 300].map((a) => `<path transform="rotate(${a} 10 10)" d="M10 10V2.6M8.2 2.6L10 4.4L11.8 2.6"/>`).join('');

  const SUN = '<g fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"><circle cx="10" cy="10" r="3.4"/>' +
    [0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path transform="rotate(${a} 10 10)" d="M10 4.4V2.4"/>`).join('');
  // Trusted Types pages reject innerHTML, so icons are parsed instead
  const icon = (inside) => document.importNode(new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="20" height="20">${inside}</g></svg>`, 'image/svg+xml').documentElement, true);
  function pageButton() {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.claudeSnowDay = '';
    b.style.cssText = 'position:fixed;z-index:20;width:28px;height:28px;padding:4px;border:0;border-radius:8px;background:transparent;cursor:pointer;display:none';
    b.onmouseenter = () => { b.style.background = 'rgba(128,128,128,.22)'; };
    b.onmouseleave = () => { b.style.background = 'transparent'; };
    b.oncontextmenu = (e) => { e.preventDefault(); toggleSettings(); };
    return b;
  }
  // Ends the blizzard and starts the thaw; dim while the snow melts already
  function paintSun() {
    const melts = cycle.stage === 'melt';
    sun.title = sun.ariaLabel = melts ? 'Snow Day script: the snow is melting, then it builds up again' : 'Snow Day script: stop the blizzard and melt the snow';
    sun.style.opacity = melts ? '0.45' : '1';
  }

  function makeButton() {
    button = pageButton(); sun = pageButton();
    sun.append(icon(SUN));
    sun.onclick = () => { if (running) callThaw(); };
    cycle.label = () => { paintSun(); if (panel) panelLabel?.(); };
    paintSun();
    button.onclick = () => {
      off = !off;
      localStorage.setItem(KEY, off ? '1' : '0');
      if (!off) touched();
      paintButton();
      check();
    };
    document.body.append(button, sun);
    paintButton();
  }

  function paintButton() {
    button.title = button.ariaLabel = off ? 'Snow Day script: turn snow on' : 'Snow Day script: turn snow off';
    button.title += ' (right-click for settings)';
    button.replaceChildren(icon(ICON + (off ? '<path d="M2.6 2.6L17.4 17.4"/>' : '')));
    button.style.opacity = off ? '0.55' : '1';
  }

  // ---- settings window

  let panel = null, panelLabel = null;
  function el(tag, css, text, ...kids) {
    const e = document.createElement(tag);
    e.style.cssText = css;
    if (text) e.textContent = text;
    e.append(...kids);
    return e;
  }
  // Save, and make a lower snow limit or a new weather range show at once
  function applyPrefs() {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    weather.left = 0; weather.flow = null; shapesTurn++;
    if (!running) return;
    for (let i = 0; i < drift.w; i++) drift.h[i] = Math.min(drift.h[i], Math.max(goals().coat[i], goals().drift[i]));
    const keep = Math.min(1, sumOf(goals().ground) / (sumOf(ground.h) || 1));
    for (let i = 0; i < ground.w; i++) ground.h[i] *= keep;
  }
  function toggleSettings() {
    if (panel) { panel.remove(); panel = null; return; }
    const number = (key, lowest, highest, name) => {
      const input = el('input', 'width:64px;box-sizing:border-box;padding:3px 5px;border:1px solid #45475a;border-radius:5px;background:#313244;color:#cdd6f4;font:inherit;text-align:right');
      Object.assign(input, { type: 'number', min: lowest, max: highest, step: 'any', value: prefs[key], ariaLabel: name });
      input.onchange = () => {
        const v = input.value === '' ? DEFAULTS[key] : clamp(+input.value, lowest, highest);
        input.value = prefs[key] = v;
        applyPrefs();
      };
      return input;
    };
    panel = el('div', 'position:fixed;z-index:9999;top:48px;right:12px;width:400px;max-width:calc(100vw - 24px);max-height:calc(100vh - 64px);overflow:auto;box-sizing:border-box;padding:14px 16px;border:1px solid #45475a;border-radius:10px;background:#1e1e2e;color:#cdd6f4;font:13px/1.4 system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.45);color-scheme:dark');
    panel.setAttribute('role', 'dialog');
    panel.ariaLabel = 'Claude Snow Day settings';
    const plain = 'padding:4px 12px;border:0;border-radius:6px;background:#45475a;color:#cdd6f4;font:inherit;cursor:pointer';
    const close = el('button', plain, 'Close'), reset = el('button', plain, 'Reset to defaults');
    close.onclick = toggleSettings;
    reset.onclick = () => {
      if (!confirm('Put every Snow Day setting back to its default?')) return;
      prefs = { ...DEFAULTS };
      applyPrefs(); syncBar(); toggleSettings(); toggleSettings();
    };
    // Stays in view while the settings scroll
    const cross = el('button', 'width:28px;height:28px;padding:0;border:0;border-radius:6px;background:transparent;color:#cdd6f4;font:20px/1 system-ui,sans-serif;cursor:pointer', '\u00d7');
    cross.title = cross.ariaLabel = 'Close';
    cross.onmouseenter = () => { cross.style.background = '#45475a'; };
    cross.onmouseleave = () => { cross.style.background = 'transparent'; };
    cross.onclick = toggleSettings;
    panel.append(el('div', 'position:sticky;top:-14px;z-index:1;display:flex;align-items:center;justify-content:space-between;margin:-14px -16px 0;padding:10px 10px 6px 16px;background:#1e1e2e;font-size:15px;font-weight:600', '', el('span', '', 'Claude Snow Day'), cross));
    const blizzard = el('button', plain);
    const label = () => { blizzard.textContent = blowing() ? 'Stop the blizzard' : 'Start a blizzard now'; };
    label(); panelLabel = label;
    blizzard.onclick = () => { if (blowing()) callThaw(); else if (running) callStorm(); };
    const clear = el('button', plain);
    squall.label = () => { clear.textContent = squall.on ? 'Stop the gust' : 'Blow the snow away now'; };
    squall.label();
    clear.onclick = () => { if (squall.on) endSquall(); else if (running) startSquall(true); };
    panel.append(el('div', 'display:flex;flex-wrap:wrap;gap:8px;margin-top:10px', '', blizzard, clear));
    const cell = 'display:grid;grid-template-columns:1fr 64px 64px 82px;gap:4px 8px;align-items:center';
    for (const [title, ...rows] of FIELDS) {
      const head = el('div', cell + ';margin:12px 0 5px;color:#89b4fa;font-weight:600', '', el('span', rows[0][5] ? '' : 'grid-column:1/-1', title));
      if (rows[0][5]) head.append(el('span', 'text-align:right;color:#a6adc8;font-weight:400', 'min'), el('span', 'text-align:right;color:#a6adc8;font-weight:400', 'max'));
      panel.append(head);
      const about = { stormMin: ['storm', 'Let a blizzard build up', 'The snowfall grows into a blizzard, dies down, the snow melts, and it starts over. The sun button skips to the melting.'], squallGap: ['squall', 'Let a blizzard blow deep snow away', 'Once the snow is deep, the next strong wind takes most of it off the page.'] }[rows[0][4]];
      if (about) {
        const tick = el('input', 'accent-color:#89b4fa;margin:0 7px 0 0');
        tick.type = 'checkbox'; tick.checked = prefs[about[0]];
        tick.onchange = () => { prefs[about[0]] = tick.checked; applyPrefs(); };
        panel.append(el('label', 'display:flex;align-items:center;margin-bottom:5px;cursor:pointer', '', tick, about[1]));
        panel.append(el('div', 'margin-bottom:5px;color:#a6adc8;font-size:12px', about[2]));
      }
      const grid = el('div', cell);
      for (const [label, unit, lowest, highest, key, keyMax] of rows) {
        grid.append(el('span', '', label));
        if (keyMax) grid.append(number(key, lowest, highest, `${label}, min`), number(keyMax, lowest, highest, `${label}, max`));
        else grid.append(el('span', ''), number(key, lowest, highest, label));
        grid.append(el('span', 'color:#a6adc8;font-size:12px', unit));
      }
      panel.append(grid);
    }
    const bar = el('input', 'accent-color:#89b4fa;margin:0 7px 0 0');
    bar.type = 'checkbox'; bar.checked = prefs.bar;
    bar.onchange = () => { showBar(bar.checked); };
    panel.append(el('label', 'display:flex;align-items:center;margin-top:14px;cursor:pointer', '', bar, 'Show the test bar at the top of the page'));
    const speed = el('input', 'accent-color:#89b4fa;margin:0 7px 0 0');
    speed.type = 'checkbox'; speed.checked = !!watch;
    speed.onchange = toggleTiming;
    panel.append(el('label', 'display:flex;align-items:center;margin-top:5px;cursor:pointer', '', speed, 'Show the speed readout'));
    panel.append(el('div', 'display:flex;gap:8px;margin-top:14px', '', reset, close));
    panel.append(el('div', 'margin-top:6px;text-align:right;color:#6c7086;font-size:11px', typeof GM_info === 'object' ? `v${GM_info.script.version}` : ''));
    // Claude sends stray typing to its message box
    for (const type of ['keydown', 'keypress', 'keyup', 'paste']) panel.addEventListener(type, (e) => { e.stopPropagation(); if (type === 'keydown' && e.key === 'Escape') toggleSettings(); });
    document.body.append(panel);
  }

  // ---- test bar

  function showBar(want) {
    prefs.bar = want;
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    syncBar();
  }
  // There only while the snow runs; gone, it leaves no downpour and no hold behind
  function syncBar() {
    if (!running || !prefs.bar) {
      if (rig.bar) { rig.bar.remove(); rig.bar = rig.show = null; rig.snow = 0; rig.hold = false; }
      return;
    }
    if (!rig.bar) makeBar();
    rig.show();
  }
  function makeBar() {
    const slider = (most, name) => { const i = el('input', 'flex:1;min-width:60px;margin:0;accent-color:#89b4fa;cursor:pointer'); Object.assign(i, { type: 'range', min: 0, max: most, step: 0.1, value: 0, ariaLabel: name }); return i; };
    const plain = 'padding:3px 10px;border:0;border-radius:6px;background:#45475a;color:#cdd6f4;font:inherit;cursor:pointer';
    const says = 'width:150px;color:#a6adc8;white-space:nowrap;font-variant-numeric:tabular-nums', row = 'display:flex;align-items:center;gap:8px', last = 'width:118px;display:flex;align-items:center;justify-content:space-between';
    const snow = slider(10, 'Extra snow'), amount = el('span', says), place = slider(60, 'Place in the cycle'), where = el('span', says);
    const hold = el('input', 'accent-color:#89b4fa;margin:0 6px 0 0'), clear = el('button', plain, 'Clear snow'), shut = el('button', plain + ';padding:3px 7px', '\u00d7');
    hold.type = 'checkbox'; shut.title = shut.ariaLabel = 'Close the test bar';
    const name = (at) => { const { a, b, c } = course(); return at < prefs.groundAfter * 0.8 ? 'still warm' : at <= a ? 'snow stays' : at < b ? 'blizzard grows' : at < c ? 'blizzard' : 'melting'; };
    rig.show = () => {
      place.max = course().d;
      if (!place.matches(':active')) place.value = placeNow();
      where.textContent = `${(+place.value).toFixed(1)} min, ${name(+place.value)}`;
      amount.textContent = rig.snow ? `${rig.snow.toFixed(1)}x, ${(rig.snow * mostSnow() * 60).toFixed(0)} px a minute` : 'normal';
      hold.checked = rig.hold; snow.value = rig.snow;
    };
    snow.oninput = () => { rig.snow = +snow.value; touched(); rig.show(); };
    place.oninput = () => { const at = +place.value; goTo(at); touched(); rig.show(); };
    hold.onchange = () => { rig.hold = hold.checked; };
    clear.onclick = clearSnow;
    shut.onclick = () => { showBar(false); if (panel) { toggleSettings(); toggleSettings(); } };
    const title = (text) => el('span', 'width:34px', text);
    rig.bar = el('div', `position:fixed;z-index:9998;top:${Math.round(area.y + 50)}px;left:${Math.round(area.x + 12)}px;width:540px;max-width:calc(100vw - 24px);box-sizing:border-box;padding:8px 12px;display:flex;flex-direction:column;gap:6px;border:1px solid #45475a;border-radius:10px;background:rgba(30,30,46,.92);color:#cdd6f4;font:13px/1.4 system-ui,sans-serif;color-scheme:dark`, '',
      el('div', row, '', title('Snow'), snow, amount, el('span', last, '', clear, shut)),
      el('div', row, '', title('Time'), place, where, el('label', last + ';justify-content:flex-start;cursor:pointer', '', hold, 'Hold')));
    rig.bar.dataset.claudeSnowDay = '';
    for (const type of ['keydown', 'keypress', 'keyup']) rig.bar.addEventListener(type, (e) => e.stopPropagation());
    document.body.append(rig.bar);
  }

  // Sit just left of whatever is already in the page's top-right corner
  function placeButton(visible) {
    sun.style.display = 'none';
    if (!visible) { button.style.display = 'none'; return; }
    let left = area.x + area.w - 8;
    for (const b of document.querySelectorAll('main button, header button, main a')) {
      if (b === button || b === sun) continue;
      const r = b.getBoundingClientRect();
      if (r.width && r.top < 44 && r.left > area.x + area.w * 0.6 && r.left < left) left = r.left;
    }
    const look = (x) => ({ display: 'block', left: `${Math.round(left - x)}px`, top: `${Math.round(area.y + 8)}px`, color: isDark() ? '#e8e6e0' : '#3d3d3a' });
    Object.assign(button.style, look(32));
    if (!off) Object.assign(sun.style, look(62));
  }

  // ---- greeting and spark

  let greeting = null, greeted = '', greetedOver = '';
  // The page's big greeting: by its own marker, else large text beside an icon above the box
  function findGreeting(search) {
    const named = host.querySelector('[data-new-page-greeting-text]');
    if (named || !search) return named;
    const top = card.getBoundingClientRect().top;
    return [...host.querySelectorAll('span, h1, h2, div')].find((e) => !e.children.length && e.textContent.trim() && e.parentElement.querySelector('svg') &&
      parseFloat(getComputedStyle(e).fontSize) >= 22 && e.offsetWidth && e.getBoundingClientRect().bottom <= top + 4) || null;
  }
  // From the account button, else from the end of the page's own greeting
  function userName(text) {
    const label = document.querySelector('nav button[aria-haspopup] [role="img"][aria-label]')?.ariaLabel?.trim();
    return label || text.match(/,\s*([^,?!.]+)[?!.]?\s*$/)?.[1].trim() || '';
  }
  // Swap in the snow greeting, keeping the page's own to put back
  function greet(search) {
    if (!greeting?.isConnected) greeting = findGreeting(search);
    if (!greeting || (greeted && greeting.textContent === greeted)) return;
    const text = greeting.firstChild;
    if (text?.nodeType !== 3 || greeting.childNodes.length > 1) return;
    greetedOver = text.data;
    const name = userName(greetedOver);
    text.data = greeted = name ? `Snow day, ${name}?` : 'Snow day?';
  }
  function ungreet() {
    if (greeting?.isConnected && greeted && greeting.textContent === greeted && !nativeIsOn()) greeting.firstChild.data = greetedOver;
    greeting = null; greeted = '';
  }
  // A click on the spark beside the greeting wobbles it
  function shakeSpark(e) {
    const row = running && greeting?.parentElement, svg = row && row.querySelector('svg');
    if (!svg) return;
    const spark = svg.parentElement === row ? svg : svg.parentElement;
    if (spark.contains(e.target)) spark.animate({ rotate: ['0deg', '-18deg', '15deg', '-11deg', '6deg', '0deg'] }, { duration: 600, easing: 'ease-in-out' });
  }

  // ---- mounting and measuring

  function mount() {
    host = card.closest('main') || document.body;
    const make = (z) => {
      const c = canvas(1, 1);
      c.ariaHidden = 'true';
      c.dataset.claudeSnowDay = '';
      c.style.cssText = `position:fixed;left:0;top:0;padding:0!important;margin:0!important;pointer-events:none;${z}`;
      return c;
    };
    back = make(''); front = make('z-index:3;');
    // Never the first child: claude.ai pads whatever that is
    if (host.firstElementChild) host.firstElementChild.after(back); else host.append(back);
    host.append(front);
    look = isDark() ? DARK : LIGHT;
    makeArt();
  }

  function unmount() {
    drop();
    ungreet();
    pushed = null;
    back?.remove(); front?.remove();
    back = front = sky = null;
    flakes = []; crumbs = []; shown = 0;
  }

  // Re-read positions; returns false when there is nothing to draw on
  function measure() {
    if (!card?.isConnected || !back?.isConnected || !front?.isConnected) return false;
    const a = host.getBoundingClientRect(), c = card.getBoundingClientRect();
    if (!c.width || !a.width) return false;
    const w = a.width, h = Math.min(a.height, innerHeight - a.y);
    const dx = c.x - box.x, dy = c.y - box.y;
    const moved = box.w && Math.abs(dx) + Math.abs(dy) > 0.01;
    if (moved) for (const b of balls) if (b !== held && b.x > box.x - 5 && b.x < box.x + box.w + 5 && b.y < box.y + 5) { b.x += dx; b.y += dy; }
    if (Math.round(c.width) !== drift.w) {
      drift = box.w ? drift.resized(c.width) : new Layer(c.width, Math.random() * 99);
      box.r = parseFloat(getComputedStyle(card).borderTopLeftRadius) || 0;
    }
    if (Math.round(w) !== ground.w) ground = area.w ? ground.resized(w) : new Layer(w, Math.random() * 99);
    Object.assign(area, { x: a.x, y: a.y, w, h });
    Object.assign(box, { x: c.x, y: c.y, w: c.width, h: c.height });
    const dpr = sharpness();
    for (const v of [back, front]) {
      const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
      if (v.width !== pw || v.height !== ph) { v.width = pw; v.height = ph; v.style.width = `${w}px`; v.style.height = `${h}px`; }
      const r = v.getBoundingClientRect();
      if (Math.abs(r.x - a.x) > 0.3 || Math.abs(r.y - a.y) > 0.3) {
        v.style.left = `${parseFloat(v.style.left) + a.x - r.x}px`;
        v.style.top = `${parseFloat(v.style.top) + a.y - r.y}px`;
      }
      v.getContext('2d').setTransform(dpr, 0, 0, dpr, -a.x * dpr, -a.y * dpr);
    }
    return true;
  }

  // Top of the box at column i: a thin coat follows its rounded corners, deep snow covers them
  function lip(i) {
    const d = Math.min(i, drift.w - 1 - i);
    if (d >= box.r) return box.y;
    return box.y + (box.r - Math.sqrt(Math.max(0, box.r ** 2 - (box.r - d) ** 2))) * 0.6 * (1 - ease(3, 14, drift.h[clamp(i + (i < box.r ? 12 : -12), 0, drift.w - 1) | 0]));
  }
  const overBox = (x) => x >= box.x && x < box.x + box.w;
  const driftTop = (x) => { const i = clamp(x - box.x, 0, drift.w - 1); return lip(i) - drift.at(i); };
  const floorY = () => area.y + area.h;
  const groundTop = (x) => floorY() - ground.at(clamp(x - area.x, 0, ground.w - 1));

  // ---- flakes

  let falling = 1;

  // ---- clearing gust: a blizzard now and then blows most of the snow off the page (docs/WIND.md)

  const squall = { on: false, ramp: 0, up: 0, way: 1, byHand: false, t: 0, ended: -Infinity, ready: rand(0.8, 0.98), label: null };
  const sumOf = (a) => a.reduce((x, y) => x + y, 0);
  // Snow lying on the bottom, or on the box, as a share of its full depth
  const fullness = (layer, goal) => { const all = sumOf(goal); return all > 0 ? sumOf(layer.h) / all : 0; };
  const snowLeft = () => (prefs.groundScale > 0 ? fullness(ground, goals().ground) : fullness(drift, goals().drift));
  function startSquall(byHand) {
    Object.assign(squall, { on: true, byHand, t: 0, way: Math.sign(airflow) || (Math.random() < 0.5 ? -1 : 1) });
    squall.label?.();
  }
  function endSquall() {
    Object.assign(squall, { on: false, ended: clock, ready: rand(0.8, 0.98) });
    squall.label?.();
  }
  function stepSquall(dt, strength) {
    if (squall.on) {
      squall.t += dt;
      if (squall.t > 240 || (squall.t > 15 && snowLeft() < 0.34) || (!squall.byHand && strength < 0.5)) endSquall();
    } else if (!rig.hold && prefs.squall && prefs.scour > 0 && strength > 0.8 && Math.abs(air.steady) > 85 && squall.ramp === 0 && clock - squall.ended > prefs.squallGap * 60 && snowLeft() > squall.ready) startSquall(false);
    // Swells and dies down smoothly, sooner when the user comes back
    squall.ramp = clamp(squall.ramp + (squall.on ? dt / 12 : -dt / (squall.byHand || strength > 0.5 ? 25 : 8)), 0, 1);
    squall.up = ease(0, 1, squall.ramp);
  }

  // Stop drawing after a long idle time, until input or the window coming back
  let asleep = false, seenAt = performance.now();
  const resting = (now) => prefs.restAfter > 0 && now - Math.max(lastInput, seenAt) > prefs.restAfter * 60000;
  function wake() {
    seenAt = performance.now();
    if (!asleep) return;
    asleep = false;
    if (running) requestAnimationFrame(frame);
  }
  function touched() { lastInput = performance.now(); wake(); }

  // Snowfall and wind drift between their limits, picking new targets now and then
  const weather = { flow: null, wind: 0, toFlow: 1, toWind: 0, left: 0, ease: 1 };
  function stepWeather(dt) {
    weather.left -= dt;
    if (weather.left <= 0) {
      weather.left = Math.max(2, between(prefs.everyMin, prefs.everyMax, Math.random()) * 60);
      weather.ease = Math.min(20, weather.left / 5);
      weather.toFlow = between(prefs.flowMin, prefs.flowMax, Math.random()) / 100;
      weather.toWind = between(prefs.windMin, prefs.windMax, Math.random());
      if (weather.flow === null) { weather.flow = weather.toFlow; weather.wind = weather.toWind; }
    }
    const k = 1 - Math.exp(-dt / weather.ease);
    weather.flow += (weather.toFlow - weather.flow) * k;
    weather.wind += (weather.toWind - weather.wind) * k;
  }

  // Blizzard wind, px/s, minus = left: a slow random walk that keeps returning to calm, plus short gusts
  const air = { walk: Math.random() < 0.5 ? -1 : 1, lean: 0, gust: 0, steady: 0, speed: 0 };
  air.lean = air.walk;
  const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(Math.random() * 2 * Math.PI);
  function stepAir(dt) {
    const s = cycle.strength, slow = Math.exp(-dt / mix(50, 30, s)), quick = Math.exp(-dt / mix(2.5, 1.6, s));
    air.walk = air.walk * slow + Math.sqrt(1 - slow * slow) * gauss();
    air.lean += (air.walk - air.lean) * (1 - Math.exp(-dt / 8));
    air.gust = air.gust * quick + Math.sqrt(1 - quick * quick) * gauss();
    const steady = 95 * Math.tanh(1.3 * air.lean);
    air.steady = steady; air.speed = steady + air.gust * (3 + mix(0.2, 0.28, s) * Math.abs(steady));
  }

  // ---- airflow over the bottom snow: a small 2-D fluid model (after Stam, "Stable Fluids") with the snow as solid ground.
  // It is worked out for a wind of 100 px/s blowing toward higher s, and scaled and mirrored to the real wind
  const MESH = 20, UNIT = 100;
  let flow = null, windX = 0, windY = 0;
  function makeFlow() {
    const n = Math.ceil(area.w / MESH), m = Math.ceil(area.h / MESH), F = () => new Float32Array((n + 2) * (m + 2));
    flow = { n, m, w: area.w, tall: area.h, row: n + 2, u: F().fill(UNIT), v: F(), u2: F(), v2: F(), p: F(), au: F(), av: F(), sum: F(), top: new Float32Array(n + 2), over: new Float32Array(n + 2), eddies: [], next: 0, way: 1 };
  }
  // u lives on the left faces of the cells, v on the lower faces; z points up
  function read(q, row, n, m, a, b) {
    a = a < 0 ? 0 : a > n ? n : a; b = b < 0 ? 0 : b > m ? m : b;
    const c = a | 0, d = b | 0, f = a - c, g = b - d, i = d * row + c;
    return (q[i] * (1 - f) + q[i + 1] * f) * (1 - g) + (q[i + row] * (1 - f) + q[i + row + 1] * f) * g;
  }
  function stepFlow(real) {
    if (!flow || flow.w !== area.w || flow.tall !== area.h) makeFlow();
    const speed = Math.abs(airflow), dt = Math.min(0.12, real * speed / UNIT);
    if (speed < 5) return;
    const way = Math.sign(airflow), { n, m, row, u, v, u2, v2, p, au, av, sum, top, over, eddies } = flow;
    flow.way = way;
    const high = (a) => { const i = clamp(a * MESH, 0, area.w - 1); return ground.h[clamp(way > 0 ? i : area.w - 1 - i, 0, ground.w - 1) | 0] / MESH; };
    for (let c = 0; c <= n; c++) top[c] = high(c);
    for (let d = 0; d < m; d++) for (let c = 0; c <= n; c++) {
      const i = d * row + c, l = Math.min(top[c], top[Math.min(n, c + 1)]), h = Math.max(top[c], top[Math.min(n, c + 1)]);
      au[i] = clamp(d + 1 - top[c], 0, 1);
      av[i] = d ? clamp((d - l) / (h - l + 0.01), 0, 1) : 0;
    }
    for (let c = 0; c <= n; c++) av[m * row + c] = 1;
    // The air carries its own motion along
    const k = dt / MESH;
    for (let d = 0; d < m; d++) for (let c = 0; c <= n; c++) {
      const i = d * row + c;
      const x = c - k * u[i], z = d - k * read(v, row, n, m, c - 0.5, d + 0.5);
      u2[i] = read(u, row, n, m, x, z);
      const x2 = c - k * read(u, row, n, m, c + 0.5, d - 0.5), z2 = d - k * v[i];
      v2[i] = read(v, row, n, m, x2, z2);
    }
    // Swirls drift past near the snow: at its surface each is a short gust, now and then against the wind
    flow.next -= dt;
    if (flow.next <= 0) {
      flow.next = -Math.log(1 - Math.random()) * 0.6 * 1400 / area.w;
      const a = rand(0, n), size = rand(1.8, 4.5);
      eddies.push({ a, b: high(a) + size * rand(0.5, 1.6), size, turn: (Math.random() < 0.6 ? 1 : -1) * rand(120, 260) * CFG.swirl, t: 0 });
    }
    // More of them higher up as the storm grows: they only stir the falling flakes
    if (Math.random() < cycle.strength * dt * 1.7 * area.w / 1400) eddies.push({ a: rand(0, n), b: rand(Math.min(m * 0.3, 8), m * 0.9), size: rand(2, 4), turn: (Math.random() < 0.5 ? 1 : -1) * rand(150, 320) * CFG.swirl, t: 0 });
    for (const e of eddies) {
      e.t += dt; e.a += k * read(u, row, n, m, e.a, e.b - 0.5); e.b += k * read(v, row, n, m, e.a - 0.5, e.b);
      const push = e.turn * dt * Math.sin(Math.PI * Math.min(1, e.t)) * 1.6 / e.size, far = e.size * 2.5;
      for (let d = Math.max(0, Math.floor(e.b - far)); d <= Math.min(m - 1, e.b + far); d++) for (let c = Math.max(1, Math.floor(e.a - far)); c <= Math.min(n - 1, e.a + far); c++) {
        const i = d * row + c, ux = c - e.a, uz = d + 0.5 - e.b, vx = c + 0.5 - e.a, vz = d - e.b;
        u2[i] -= push * uz * Math.exp(-(ux * ux + uz * uz) / (e.size * e.size));
        v2[i] += push * vx * Math.exp(-(vx * vx + vz * vz) / (e.size * e.size));
      }
    }
    flow.eddies = eddies.filter((e) => e.t < 1 && e.a > 0 && e.a < n);
    // The snow slows the air that touches it; high up the wind keeps blowing
    const drag = Math.exp(-CFG.airDrag * dt), calm = Math.exp(-CFG.airShelter * dt), hold = 1 - Math.exp(-CFG.airHold * dt);
    for (let c = 1, line = top[0]; c <= n; c++) { line = Math.max(top[c], line - 0.3); over[c] = line; }
    over[0] = top[0];
    for (let d = 0; d < m; d++) for (let c = 0; c <= n; c++) {
      const i = d * row + c, above = d + 0.5 - top[c];
      if (d + 1 < over[c]) { u2[i] *= calm; v2[i] *= calm; } else if (above < 1.2) { u2[i] *= drag; v2[i] *= drag; }
      if (d > over[c] + 0.5) { u2[i] += (UNIT - u2[i]) * hold; v2[i] *= 1 - hold; }
      if (c === 0) { u2[i] = UNIT * clamp(0.8 + 0.1 * above, 0, 1); v2[i] = 0; }
      if (!au[i]) u2[i] = 0;
      if (!av[i]) v2[i] = 0;
    }
    for (let c = 0; c <= n; c++) v2[m * row + c] = v2[(m - 1) * row + c];
    // Pressure makes the air go round the snow instead of into it
    for (let d = 0; d < m; d++) for (let c = 0; c < n; c++) { const i = d * row + c; sum[i] = (c ? au[i] : 0) + au[i + 1] + av[i] + av[i + row]; }
    for (let pass = 0; pass < 24; pass++) for (let d = 0; d < m; d++) for (let c = (d + pass) & 1; c < n; c += 2) {
      const i = d * row + c, q = sum[i];
      if (q < 0.02) { p[i] = 0; continue; }
      const out = au[i + 1] * u2[i + 1] - au[i] * u2[i] + av[i + row] * v2[i + row] - av[i] * v2[i];
      const around = (c ? au[i] * p[i - 1] : 0) + (c < n - 1 ? au[i + 1] * p[i + 1] : 0) + (d ? av[i] * p[i - row] : 0) + (d < m - 1 ? av[i + row] * p[i + row] : 0);
      p[i] += 1.6 * ((around - out) / q - p[i]);
    }
    for (let d = 0; d <= m; d++) for (let c = 0; c <= n; c++) {
      const i = d * row + c;
      if (c && d < m && au[i]) u2[i] -= (c < n ? p[i] : 0) - p[i - 1];
      if (d && c < n && av[i]) v2[i] -= (d < m ? p[i] : 0) - p[i - row];
      u2[i] = clamp(u2[i], -300, 300); v2[i] = clamp(v2[i], -300, 300);
    }
    // Under the surface the last value above it goes on, or readings close to the snow come out too low
    for (let c = 0; c <= n; c++) {
      const d = Math.min(m - 1, top[c] | 0), e = Math.min(m - 1, Math.ceil(Math.max(top[c], top[Math.min(n, c + 1)]) + 0.01));
      for (let k = d - 1; k >= Math.max(0, d - 3); k--) u2[k * row + c] = u2[d * row + c];
      for (let k = e - 1; k >= Math.max(0, e - 4); k--) if (av[k * row + c] < 0.5) v2[k * row + c] = v2[e * row + c];
    }
    flow.u = u2; flow.u2 = u; flow.v = v2; flow.v2 = v;
  }
  // Wind at a point, i px from the left and z px above the page's bottom, into windX and windY (down)
  function feel(i, z) {
    windX = airflow; windY = 0;
    if (flow && Math.abs(airflow) >= 5) {
      const { n, m, row, u, v, way } = flow, a = (way > 0 ? i : area.w - i) / MESH, b = z / MESH, k = Math.abs(airflow) / UNIT;
      windX = way * k * read(u, row, n, m, a, b - 0.5); windY = -k * read(v, row, n, m, a - 0.5, b);
    }
    if (!stir) return;
    const a = i / MESH, b = (area.h - z) / MESH;
    windX += read(stir.u, stir.row, stir.n, stir.m, a, b - 0.5); windY += read(stir.v, stir.row, stir.n, stir.m, a - 0.5, b);
  }
  // The same just above the snow
  const feelSnow = (i) => feel(i, ground.at(clamp(i, 0, ground.w - 1)) + 18);

  // ---- air stirred by the pointer: the same kind of fluid model over the whole page, y pointing down.
  // The pointer drags the air along and leaves swirls behind it, turning left and right by turns
  const TICK = 1 / 30;
  let stir = null, dipped = -1e4;
  function makeStir() {
    const n = Math.ceil(area.w / MESH), m = Math.ceil(area.h / MESH), F = () => new Float32Array((n + 2) * (m + 2));
    stir = { n, m, w: area.w, tall: area.h, row: n + 2, u: F(), v: F(), u2: F(), v2: F(), p: F(), deep: new Float32Array(n + 1), moves: [], eddies: [], went: 0, side: 1, due: 0, power: 0 };
  }
  // The pointer went from (x0, y0) to (x1, y1), page px, at `speed` px/s
  function wave(x0, y0, x1, y1, speed) {
    const len = Math.hypot(x1 - x0, y1 - y0);
    const high = floorY() - y1 - ground.at(clamp(x1 - area.x, 0, ground.w - 1));
    // A hand in the snow, or just out of it, makes no wind: flings and packing raise no powder
    if (high < 0) dipped = performance.now();
    const much = mix(prefs.gust, prefs.gustLow, ease(260, 60, high)) / 100;
    if (!much || len < 1 || speed < 30 || !area.w || performance.now() - dipped < 300) return;
    if (!stir || stir.w !== area.w || stir.tall !== area.h) makeStir();
    const dx = (x1 - x0) / len, dy = (y1 - y0) / len, hard = Math.min(1, speed / 1100);
    if (stir.moves.length < 40) stir.moves.push({ x: (x0 - area.x) / MESH, y: (y0 - area.y) / MESH, dx, dy, len: len / MESH, speed: 330 * hard ** 0.8 * much });
    if (speed < 200) return;
    stir.went += len;
    while (stir.went > stir.gap || !stir.gap) {
      if (stir.gap) {
        const back = Math.min(len, stir.went -= stir.gap), size = rand(1.5, 3.2), off = stir.side * size * 0.8;
        stir.eddies.push({ a: (x1 - dx * back - area.x) / MESH - dy * off, b: (y1 - dy * back - area.y) / MESH + dx * off, size, turn: -stir.side * rand(300, 560) * CFG.stir * hard * much, t: 0, life: rand(1, 2.2) });
        stir.side = -stir.side;
      }
      stir.gap = rand(50, 120);
    }
    if (stir.eddies.length > 40) stir.eddies.splice(0, stir.eddies.length - 40);
  }
  function stepStir(dt) {
    if (!stir) return;
    if (stir.w !== area.w || stir.tall !== area.h) { stir = null; return; }
    for (stir.due = Math.min(0.07, stir.due + dt); stir && stir.due >= TICK;) { stir.due -= TICK; tickStir(TICK); }
  }
  function tickStir(dt) {
    const { n, m, row, u, v, u2, v2, p, deep } = stir, k = dt / MESH, fade = Math.exp(-dt / 1.3), carry = airflow;
    // First row under the snow, per column
    for (let c = 0; c < n; c++) deep[c] = Math.ceil((area.h - ground.h[Math.min(ground.w - 1, (c + 0.5) * MESH | 0)]) / MESH - 0.5);
    for (let d = 0; d < m; d++) for (let c = 0; c <= n; c++) {
      const i = d * row + c;
      u2[i] = fade * read(u, row, n, m, c - k * (u[i] + carry), d - k * read(v, row, n, m, c - 0.5, d + 0.5));
      v2[i] = fade * read(v, row, n, m, c - k * (read(u, row, n, m, c + 0.5, d - 0.5) + carry), d - k * v[i]);
    }
    for (const g of stir.moves) {
      const x1 = g.x + g.dx * g.len, y1 = g.y + g.dy * g.len;
      const near = (x, y) => { const t = clamp((x - g.x) * g.dx + (y - g.y) * g.dy, 0, g.len), a = x - g.x - g.dx * t, b = y - g.y - g.dy * t; return Math.exp(-(a * a + b * b) / 4.5); };
      for (let d = Math.max(0, Math.floor(Math.min(g.y, y1) - 5)); d <= Math.min(m - 1, Math.max(g.y, y1) + 5); d++) for (let c = Math.max(0, Math.floor(Math.min(g.x, x1) - 5)); c <= Math.min(n, Math.max(g.x, x1) + 5); c++) {
        const i = d * row + c;
        u2[i] += (g.dx * g.speed - u2[i]) * 0.5 * near(c, d + 0.5);
        v2[i] += (g.dy * g.speed - v2[i]) * 0.5 * near(c + 0.5, d);
      }
    }
    stir.moves.length = 0;
    for (const e of stir.eddies) {
      e.t += dt; e.a += k * (read(u, row, n, m, e.a, e.b - 0.5) + carry); e.b += k * read(v, row, n, m, e.a - 0.5, e.b);
      const push = e.turn * dt * Math.sin(Math.PI * Math.min(1, e.t / e.life)) * 1.6 / e.size, far = e.size * 2.5;
      for (let d = Math.max(0, Math.floor(e.b - far)); d <= Math.min(m - 1, e.b + far); d++) for (let c = Math.max(0, Math.floor(e.a - far)); c <= Math.min(n, e.a + far); c++) {
        const i = d * row + c, ux = c - e.a, uy = d + 0.5 - e.b, vx = c + 0.5 - e.a, vy = d - e.b;
        u2[i] -= push * uy * Math.exp(-(ux * ux + uy * uy) / (e.size * e.size));
        v2[i] += push * vx * Math.exp(-(vx * vx + vy * vy) / (e.size * e.size));
      }
    }
    stir.eddies = stir.eddies.filter((e) => e.t < e.life && e.a > -4 && e.a < n + 4);
    // The air goes round the snow and out over the page's edges
    const openX = (c, d) => d < Math.min(deep[Math.max(0, c - 1)], deep[Math.min(n - 1, c)]), openY = (c, d) => d < deep[Math.min(n - 1, c)];
    for (let d = 0; d < m; d++) for (let c = 0; c <= n; c++) { const i = d * row + c; if (!openX(c, d)) u2[i] = 0; if (!openY(c, d)) v2[i] = 0; }
    for (let pass = 0; pass < 16; pass++) for (let d = 0; d < m; d++) for (let c = (d + pass) & 1; c < n; c += 2) {
      if (d >= deep[c]) continue;
      const i = d * row + c, l = openX(c, d), g = openX(c + 1, d), f = d + 1 < deep[c];
      const out = u2[i + 1] - u2[i] + (f ? v2[i + row] : 0) - v2[i], q = l + g + f + 1;
      const around = (l && c ? p[i - 1] : 0) + (g && c < n - 1 ? p[i + 1] : 0) + (d ? p[i - row] : 0) + (f && d < m - 1 ? p[i + row] : 0);
      p[i] += 1.6 * ((around - out) / q - p[i]);
    }
    let most = 0;
    for (let d = 0; d < m; d++) for (let c = 0; c <= n; c++) {
      const i = d * row + c;
      if (openX(c, d)) u2[i] -= (c < n ? p[i] : 0) - (c ? p[i - 1] : 0);
      if (c < n && openY(c, d)) v2[i] -= p[i] - (d ? p[i - row] : 0);
      u2[i] = clamp(u2[i], -700, 700); v2[i] = clamp(v2[i], -700, 700);
      most = Math.max(most, Math.abs(u2[i]), Math.abs(v2[i]));
    }
    stir.u = u2; stir.u2 = u; stir.v = v2; stir.v2 = v; stir.power = most;
    if (most < 4 && !stir.eddies.length) stir = null;
  }

  // Back in through the top or the windward side, in the shares an endless sky would send
  function enter(f, blown, sink) {
    const side = Math.abs(blown) < 10 ? 0 : Math.abs(blown) * area.h;
    if (Math.random() * (side + sink * area.w) < side) { f.x = blown > 0 ? 0 : area.w - 1; f.y = rand(-4, area.h - ground.at(f.x) - 4); }
    else { f.x = rand(0, area.w); f.y = -4; }
  }

  // Flakes nearer than this land on the message box. Small ones fall slower, so fewer of them arrive: count arrivals, not flakes
  function passes(slow, faster) {
    const upTo = (u) => slow * u + faster * u ** 2.6 / 2.6, want = upTo(1) * (1 - prefs.caught / 100);
    let a = 0, b = 1;
    for (let k = 0; k < 12; k++) { const u = (a + b) / 2; if (upTo(u) < want) a = u; else b = u; }
    return prefs.caught >= 100 ? 0 : prefs.caught <= 0 ? 2 : a ** 1.6;
  }
  const sway = (f) => Math.sin(clock * (0.3 + f.seed * 0.04) + f.seed) * (7 + f.near * 12);
  function stepFlakes(dt) {
    stepWeather(dt); stepAir(dt);
    const s = cycle.strength, power = prefs.stormPower / 100;
    falling = weather.flow * season.flow + stormy;
    // The slider is followed smoothly, or the first flakes would be weighed as if they were alone
    rig.now += (rig.snow - rig.now) * Math.min(1, 2 * dt);
    if (!rig.snow && rig.now < 0.01) rig.now = 0;
    // A downpour gets up to 2500 more flakes, larger and faster ones; what is missing to its px/s each flake brings along
    const want = Math.round(Math.min(CFG.maxFlakes, area.w * area.h * CFG.flakesPerPixel * look.amount * (falling - (1 - CFG.stormFlakes) * stormy) + 250 * rig.now));
    // With the slider going down, flakes too many fade out in the air within a second, the latest first
    let live = flakes.length;
    if (rig.ebb) for (const f of flakes) if (f.fade < 1) { f.fade -= dt; live--; if (f.fade <= 0) f.spent = true; }
    rig.ebb = rig.now > 0 || live < flakes.length;
    if (rig.ebb) for (let i = flakes.length - 1; i >= 0 && live > want; i--) if (flakes[i].fade === 1) { flakes[i].fade = 0.999; live--; }
    for (; live < want; live++) flakes.push({ fade: 1, x: rand(0, area.w), y: rand(-20, area.h), vx: 0, vy: 0, near: Math.random() ** 1.6, seed: Math.random() * 7, spent: false });
    stepSquall(dt, s);
    const wind = mix(weather.wind + power * s ** 1.4 * air.speed, squall.way * (190 + 22 * air.gust), squall.up);
    const slow = Math.min(prefs.fallMin, prefs.fallMax) * look.speed, faster = Math.abs(prefs.fallMax - prefs.fallMin) * look.speed;
    const small = passes(slow, faster), calm = 30 * power * s, lift = calm + 25 * rig.now, roof = box.y - drift.peak() - 4;
    airflow = wind; sinking = { slow, faster, lift: calm };
    lap('flakes: weather'); stepFlow(dt); stepStir(dt); lap('airflow');
    weighFlakes();
    const { least, more } = flakeSize();
    const pull = season.low > 0 && season.reach > 0 ? gathering() : null, sweeping = season.low * season.reach, { h: low } = ground, roofs = limbRoofs();
    // Counted near the top: flakes that land early come back in there, so there are fewer farther down
    const open = area.h * 0.3;
    let sum = 0;
    // A light breeze carries the flakes about; too weak to move lying snow
    const breeze = 0.13 * air.steady * season.reach * (1 - s);
    const rows = stir || (flow?.tall === area.h && Math.abs(wind) >= 5);
    for (const f of flakes) {
      let gy = 0, side = wind + breeze;
      if (rows && f.y > 0) { feel(f.x, area.h - f.y); side = windX + breeze; gy = windY; }
      if (pull && area.h - f.y < 280) side += sweeping * ease(280, 80, area.h - f.y) * pull[clamp((f.x + sway(f) + (f.seed - 3.5) * 9) / 16 + 0.5 | 0, 0, pull.length - 1)];
      const follow = Math.min(1, (3.5 + f.near * 2.5) * dt);
      f.vx += (side * (0.6 + f.near) - f.vx) * follow;
      f.vy += (gy + lift - f.vy) * follow;
      f.x += f.vx * dt;
      const blown = wind * (0.6 + f.near);
      let gone = f.x < 0 || f.x >= area.w;
      if (gone && Math.abs(blown) < 10) { f.x = ((f.x % area.w) + area.w) % area.w; gone = false; }
      const from = f.y + area.y, x = f.x + sway(f), over = x + area.x, d = least + more * f.near;
      if (f.y < open) sum += d * d * (slow + faster * f.near + lift);
      f.y = Math.max(-20, f.y + (slow + faster * f.near + f.vy) * dt);
      if (!gone) {
        if (f.y > area.h - low[x < 0 ? 0 : x >= area.w - 1 ? low.length - 1 : x | 0] + 1) { if (season.reach > 0.5) landFlake(x, d, f); gone = true; }
        else if (f.near >= small) {
          if (f.y + area.y > roof && from <= box.y + 8 && overBox(over) && f.y + area.y > driftTop(over) + 1) { touchSurface(drift, over - box.x, d, f); gone = true; }
          else gone = landOnLimb(roofs, x, f.y, d, f);
        } else if (trees.length) gone = landOnBough(f, x, weight * d * d);
      }
      if (gone) { enter(f, blown, slow + faster * f.near + lift); f.spent = f.fade < 1 || Math.random() * live > want; }
    }
    flux = mix(flux || sum / (area.w * open), sum / (area.w * open), Math.min(1, dt / (rig.ebb ? 0.1 : 5)));
    // After a storm the extra flakes fall out, while enough come back in for normal snow
    if (flakes.length > want) flakes = flakes.filter((f) => !f.spent);
  }

  // Heavy snow is put together in memory and drawn as one picture: thousands of single draws cost far more
  let sky = null;
  const stamps = [];
  // Coverage of a flake, `half` half-pixels wide, at a quarter-pixel offset; worked out, as LibreWolf blocks reading a canvas back
  function stampOf(shape, half, fx, fy) {
    const key = ((half * 6 + shape) * 4 + fx) * 4 + fy;
    if (stamps[key]) return stamps[key];
    const wide = half / 2, n = Math.ceil(wide) + 1, a = new Float32Array(n * n), k = 24 / wide, cos = Math.cos(shape * 0.52), sin = Math.sin(shape * 0.52);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let q = 0; q < 16; q++) {
      const u = (x + ((q & 3) + 0.5) / 4 - fx / 4) * k - 12, v = (y + ((q >> 2) + 0.5) / 4 - fy / 4) * k - 12;
      const i = u * cos + v * sin, j = (v * cos - u * sin) / 0.72;
      let hit = i * i + j * j < 49;
      for (let m = 0; m < 6 && !hit; m++) { const ax = Math.cos(m * Math.PI / 3), ay = Math.sin(m * Math.PI / 3), t = clamp(i * ax + j * ay, 0, 8.5); hit = (i - t * ax) ** 2 + (j - t * ay) ** 2 < 6.25; }
      if (hit) a[y * n + x] += 1 / 16;
    }
    return stamps[key] = { n, a };
  }
  function openSky() {
    const w = back.width, h = back.height;
    if (sky?.c.width !== w || sky.c.height !== h) { const c = canvas(w, h), g = c.getContext('2d', { willReadFrequently: true }), img = g.createImageData(w, h); sky = { c, g, img, w, h, px: new Uint32Array(img.data.buffer) }; }
    const v = parseInt(look.flake.slice(1), 16);
    sky.rgb = (v >> 16 | v & 0xff00 | (v & 255) << 16) >>> 0;
    sky.px.fill(0);
    return sky;
  }
  function stampFlake({ px, w, h, rgb }, shape, x, y, d, alpha) {
    const half = Math.max(3, Math.round(d * 2)), u = Math.round((x - half / 4) * 4), v = Math.round((y - half / 4) * 4);
    const { n, a } = stampOf(shape, half, u & 3, v & 3), left = u >> 2, top = v >> 2;
    for (let j = Math.max(0, -top); j < n && top + j < h; j++) for (let i = Math.max(0, -left); i < n && left + i < w; i++) {
      const by = a[j * n + i] * alpha;
      if (by < 0.004) continue;
      const at = (top + j) * w + left + i, was = (px[at] >>> 24) / 255;
      px[at] = (Math.min(255, (was + by - was * by) * 255 + 0.5) << 24 | rgb) >>> 0;
    }
  }
  // Flakes grow with the snowfall (user): `least` + `more` * near
  function flakeSize() {
    const largest = mix(prefs.sizeStart, prefs.sizeMost, 0.3 * clamp((season.flow - 1) / 3.2, 0, 1) + 0.7 * Math.max(cycle.strength, Math.min(1, rig.now / 4))) * look.size;
    return { least: largest * 0.6, more: largest * 0.4 };
  }
  function drawFlakes(c) {
    if (stuck.length) drawStuck(c);
    const heavy = flakes.length > CFG.onePicture ? openSky() : null, dpr = sharpness();
    const { least: small, more } = flakeSize();
    const late = season.reach, high = ground.h, last = ground.w - 1, faint = area.h * 0.4;
    const l = box.x - 2, r = box.x + box.w + 2, top = box.y - 2, foot = box.y + box.h + 2;
    for (const f of flakes) {
      const x = area.x + f.x + sway(f), y = area.y + f.y;
      if (f.y < 44 || (x > l && x < r && y > top && y < foot)) continue;
      const i = x - area.x | 0;
      // Hidden behind the bottom snow
      if (area.h - f.y < high[i < 0 ? 0 : i > last ? last : i] - 5) continue;
      const a = (look.far + (look.near - look.far) * f.near) * shown * Math.min(1, (f.y - 44) / 60) * Math.min(1, Math.max(0, area.h - f.y) / faint + late) * f.fade;
      if (a <= 0.025) continue;
      const d = small + more * f.near;
      if (heavy) { stampFlake(heavy, (f.seed * 6 | 0) % 6, (x - area.x) * dpr, (y - area.y) * dpr, d * dpr, a); continue; }
      const sx = (f.seed * 6 | 0) % 6 * 24, sy = Math.min(19, Math.round(a * 20) - 1) * 24;
      c.drawImage(sprites, sx, sy, 24, 24, x - d / 2, y - d / 2, d, d);
    }
    lap('flakes: put together');
    if (!heavy) return;
    heavy.g.putImageData(heavy.img, 0, 0); lap('flakes: picture copied');
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(heavy.c, 0, 0); c.restore(); lap('flakes: picture drawn');
  }

  // ---- loose crumbs

  function spray(mass, x, y, vx, vy, spread, kick) {
    if (mass <= 0) return;
    const n = clamp(Math.round(mass / 18), 1, 40);
    for (let i = 0; i < n && crumbs.length - blownNow < CFG.maxCrumbs; i++) {
      crumbs.push({ x: x + rand(-spread, spread), y: y + rand(-spread, spread), vx: vx + rand(-kick, kick), vy: vy - Math.random() * kick, m: mass / n, r: 1 + 3.7 * Math.random() ** 1.9, seed: rand(0, 7), t: 0 });
    }
  }

  // Snow in a blown grain: never more than the area it is drawn with, or hills rise out of nowhere where grains settle
  const weigh = (r) => 2 * r * r;
  let blownNow = 0;
  const blownCount = () => (blownNow = crumbs.reduce((k, p) => k + (p.ride !== undefined ? 1 : 0), 0));
  // Snow pushed over an end of the box hangs on until it is too heavy, then breaks off with the edge of the drift
  function calve(n) {
    const { h, w, brink } = drift, way = n ? 1 : -1, wide = Math.min(36, w / 4), side = n ? box.x + box.w : box.x;
    let m = brink[n];
    for (let i = 0; i < wide; i++) { const c = n ? w - 1 - i : i, by = h[c] * 0.7 * (1 - i / wide); h[c] -= by; m += by; }
    brink[n] = 0; brink[n + 2] = rand(900, 2200); drift.hot = performance.now(); drift.calved = (drift.calved || 0) + 1;
    drops(m, (s) => [side + way * (5 + 14 * s), box.y - 34 * (1 - s)], way * rand(15, 45), 0.15);
  }
  // Wind strips the crests, tallest and least sheltered first, and carries light grains off along the surface
  let airflow = 0, sinking = { slow: 15, faster: 20, lift: 0 };
  function scour(layer, ox, baseY, floor, dt) {
    const windy = Math.abs(airflow) > 30 && prefs.scour > 0;
    layer.blown = mix(layer.blown || 0, windy ? 1 : 0, 1 - Math.exp(-dt / (windy ? 90 : 900)));
    layer.lean = mix(layer.lean || 0, clamp(airflow / 95, -1, 1), 1 - Math.exp(-dt / 120));
    const speed = Math.abs(airflow), way = Math.sign(airflow), force = Math.min(1.8, (speed - 30) / 65) * Math.max(prefs.scour / 100, squall.up);
    if (force <= 0) return;
    const { h, w } = layer, k = Math.min(0.45, dt);
    // Smooths, slowly enough for lumps to be seen, toward the drifting shape, not toward level
    const shape = boxGoal();
    let before = h[0] - shape[0];
    for (let i = 1; i < w - 1; i++) { const was = h[i] - shape[i]; h[i] += k * (before - 2 * was + h[i + 1] - shape[i + 1]); before = was; }
    h[0] = h[1]; h[w - 1] = h[w - 2];
    const brink = layer.brink ||= [0, 0, 1200, 1200];
    for (let i = 0; i < Math.min(80, w / 2); i++) {
      const cap = 9.5 * Math.sqrt(i + 0.5);
      for (const [n, c] of [[0, i], [1, w - 1 - i]]) if (h[c] > cap) { brink[n] += 0.12 * (h[c] - cap); h[c] = cap; }
    }
    // Most of it blows away as powder; the rest hangs on
    for (const n of [0, 1]) if (brink[n] > brink[n + 2]) calve(n);
    layer.torn = Math.min(300, layer.torn || 0) + 0.05 * force * w * ease(4, 40, layer.peak()) * dt;
    // In a clearing gust far more leaves, each grain with all the snow it shows
    const bare = squall.up * ease(0.24, 0.5, fullness(layer, goals().drift));
    layer.torn += 0.6 * bare * w * dt;
    if (layer.torn < 10) return;
    const odds = new Float64Array(w), peak = layer.peak();
    let line = 0, total = 0;
    for (let n = 0; n < w; n++) {
      const i = way > 0 ? n : w - 1 - n;
      line = Math.max(h[i], line - 0.25);
      total += Math.max(0, (h[i] - floor[i]) / peak) ** 3 * (h[i] > line - 1 ? 1 : 0.04);
      odds[n] = total;
    }
    if (total <= 0) { layer.torn = 0; return; }
    for (let free = CFG.maxGrains - blownCount(); layer.torn >= 10 && free > 0; free--) {
      const r = 0.9 + 1.3 * Math.random() ** 1.5, m = weigh(r);
      layer.torn -= m;
      const pick = Math.random() * total, n = odds.findIndex((v) => v >= pick), i = way > 0 ? n : w - 1 - n;
      const top = baseY - h[i], got = -layer.shift(i, -mix(0.2, 1, squall.up) * m, 30, floor);
      if (got < 0.1) continue;
      crumbs.push({ x: ox + i, y: top - 1, vx: airflow * 0.3, vy: 0, skim: rand(5, 18), m: got, r, seed: rand(0, 7), t: 0, ride: rand(-0.1, 0.1) });
    }
  }

  // Wind wears the bottom snow down where it is exposed; the snow flies off as grains and lands behind the hills
  const STEP = 4, PATTERN = 900;
  let lee = null;
  const cells = () => Math.ceil(ground.w / STEP);
  // Noise fixed in place whose values change over time; it must never travel, or the hills glide along
  function placed(x, seed, seconds) {
    const t = clock / seconds, n = Math.floor(t);
    return mix(noise(x, seed + n % 997), noise(x, seed + (n + 1) % 997), ease(0, 1, t - n));
  }
  function pile(dt) {
    const speed = Math.abs(airflow), way = Math.sign(airflow), force = Math.min(1.8, (speed - 30) / 65) * Math.max(prefs.scour / 100, squall.up);
    lee = null;
    ground.aloft = crumbs.reduce((a, p) => a + (p.low ? p.m : 0), 0);
    if (force <= 0 || ground.peak() < 6) return;
    const { h, w } = ground, n = cells(), goal = goals().ground, { room } = goals();
    const cell = new Float64Array(n), cap = new Float64Array(n), low = new Float64Array(n), near = new Float64Array(n), raw = new Float64Array(n), rate = new Float64Array(n);
    let want = 0;
    for (let i = 0; i < w; i++) want += goal[i];
    // Deep snow keeps a solid bed; the drifts form on top of it
    const bed = Math.max(3, want / w - 95), mean = want / w - bed, limit = Math.min(area.h * prefs.groundScale / 100 * 0.25, bed + mean * 2.6);
    const steep = clamp(mean / (w * 0.08), 0.5, 1.1), seed = ground.seed;
    ground.lean = mix(ground.lean || 0, clamp(airflow / 95, -1, 1), 1 - Math.exp(-dt / 200));
    for (let c = 0; c < n; c++) {
      const a = c * STEP, b = Math.min(w, a + STEP);
      for (let i = a; i < b; i++) cell[c] += h[i] / (b - a);
      let high = 0.04 + 0.96 * ease(0.15, 0.85, placed(a / 115 + 1.5 * noise(a / 420, seed + 9), seed + 31, PATTERN));
      // A drift behind each tree, a hollow round its trunk
      for (const t of trees) { const d = a - t.x; if (Math.abs(d) < 190) high += t.near * (0.35 * ((1 + ground.lean) * bell(d, 75, 38) + (1 - ground.lean) * bell(d, -75, 38)) - 0.8 * bell(d, 0, 24)); }
      cap[c] = Math.min(bed + (limit - bed) * clamp(high, 0.04, 1), room[a]);
      low[c] = Math.max(3, bed * (0.55 + 0.7 * placed(a / 170, seed + 57, PATTERN * 1.2)));
    }
    // How hard it blows there, 1 = the wind high above
    for (let c = 0; c < n; c++) { feelSnow(c * STEP); near[c] = Math.hypot(windX, windY) / speed; }
    lee = { cap, way, steep };
    if (squall.up > 0.1) { strip(cell, near, want / w, dt); return; }
    // Wear: the higher the faster, most on the side facing the wind and on what sticks out, and only where it blows
    const at = (c) => cell[clamp(c, 0, n - 1)];
    let total = 0;
    for (let c = 0; c < n; c++) {
      const tall = clamp((cell[c] - low[c]) / Math.max(20, cap[c] - low[c]), 0, 1.5), face = way * (at(c + 3) - at(c - 3)) / (6 * STEP);
      const out = cell[c] - (at(c - 10) + at(c + 10)) / 2;
      // Hills that are still growing hardly wear, or every top goes faster than the hollows and all ends up flat
      const spare = ease(-0.35, 0.1, (cell[c] - cap[c]) / Math.max(20, cap[c] - low[c])), blow = Math.max(near[c], 0.5 * spare);
      raw[c] = Math.min(3.5, CFG.wear * force * mix(0.12, 1, spare) * blow ** 2 * tall ** 3 * (0.3 + 1.2 * ease(0, 0.6, face) + ease(0, 30, out)));
    }
    for (let c = 0; c < n; c++) { for (let k = -2; k <= 2; k++) rate[c] += raw[clamp(c + k, 0, n - 1)] / 5; rate[c] += 0.12 * force * Math.min(1, near[c]) * Math.max(0, cell[c] - (at(c - 5) + at(c + 5)) / 2); total += rate[c] * STEP; }
    // Every bit taken off flies: no more wear than the grains can carry
    const free = CFG.maxGrains - blownCount();
    const k = dt * Math.min(1, CFG.grains * 6 / total) * clamp(free / 60, 0, 1), took = new Float64Array(n);
    let sum = 0;
    // Sharp edges wear against the local mean; comparing with single columns copies every kink into a row of teeth
    const upTo = new Float64Array(w + 1);
    for (let i = 0; i < w; i++) upTo[i + 1] = upTo[i] + h[i];
    for (let i = 0; i < w; i++) {
      const u = clamp((i + 0.5) / STEP - 0.5, 0, n - 1), c = u | 0, d = Math.min(n - 1, c + 1);
      const l = Math.max(0, i - 6), r = Math.min(w, i + 7), out = h[i] - (upTo[r] - upTo[l]) / (r - l), edge = Math.max(0, out - 0.15 - Math.abs(i - (l + r - 1) / 2));
      // No wear inside a pit, or it digs itself into a slit
      const by = Math.min(mix(rate[c], rate[d], u - c) + edge * 0.4 * force * Math.min(1, near[c]), h[i] * 4, 4) * k * (1 - ease(0.2, 2, -out));
      if (by > 0) { const got = ground.lift(i, by); took[Math.min(n - 1, i / STEP | 0)] += got; sum += got; }
    }
    ground.loft = (ground.loft || 0) + sum;
    while (ground.loft > 0 && sum > 0) {
      let pick = Math.random() * sum, c = 0;
      while (c < n - 1 && (pick -= took[c]) > 0) c++;
      ground.loft -= loft(clamp((c + Math.random()) * STEP, 0, w - 1));
    }
  }
  // The clearing gust takes the bottom snow down, highest and most exposed first, to a thin uneven layer
  function strip(cell, near, full, dt) {
    const { h, w } = ground, n = cell.length, raw = new Float64Array(n), rate = new Float64Array(n), took = new Float64Array(n);
    let all = 0, sum = 0;
    for (let c = 0; c < n; c++) {
      const keep = full * (0.1 + 0.32 * placed(c * STEP / 150, ground.seed + 77, PATTERN));
      raw[c] = squall.up * Math.min(9, 0.09 * Math.max(0, cell[c] - keep) * (0.35 + Math.min(1.5, near[c])));
    }
    for (let c = 0; c < n; c++) { for (let k = -5; k <= 5; k++) rate[c] += raw[clamp(c + k, 0, n - 1)] / 11; rate[c] += 0.4 * squall.up * Math.max(0, cell[c] - (cell[Math.max(0, c - 5)] + cell[Math.min(n - 1, c + 5)]) / 2); all += rate[c] * STEP; }
    if (!all) return;
    // Leaves some grains free for the box and the trees
    const k = dt * Math.min(1, CFG.squallGrains * 11 / all) * clamp((CFG.maxGrains - 200 - blownCount()) / 60, 0, 1);
    for (let i = 0; i < w; i++) {
      const u = clamp((i + 0.5) / STEP - 0.5, 0, n - 1), c = u | 0, by = Math.min(mix(rate[c], rate[Math.min(n - 1, c + 1)], u - c) * k, h[i]);
      if (by > 0) { const got = ground.lift(i, by); took[Math.min(n - 1, i / STEP | 0)] += got; sum += got; }
    }
    if (!sum) return;
    ground.loft = (ground.loft || 0) + sum;
    while (ground.loft > 0) {
      let pick = Math.random() * sum, c = 0;
      while (c < n - 1 && (pick -= took[c]) > 0) c++;
      ground.loft -= loft(clamp((c + Math.random()) * STEP, 0, w - 1));
    }
  }
  // Air moved by the mouse close to the bottom snow picks up loose snow; packed snow stays
  function flurry(dt) {
    if (!stir || stir.power < 60 || prefs.scour <= 0) return;
    const { h, firm, w } = ground, n = cells(), rate = new Float64Array(n), took = new Float64Array(n);
    let total = 0, sum = 0;
    for (let c = 0; c < n; c++) {
      const i = Math.min(w - 1, c * STEP), a = i / MESH, b = (area.h - h[i] - 18) / MESH;
      const speed = Math.hypot(read(stir.u, stir.row, stir.n, stir.m, a, b - 0.5), read(stir.v, stir.row, stir.n, stir.m, a - 0.5, b));
      rate[c] = clamp((speed - 60) / 40, 0, 4) * Math.min(2, prefs.scour / 100); total += rate[c] * STEP;
    }
    if (!total) return;
    const k = dt * Math.min(1, CFG.grains * 12 / total) * clamp((CFG.maxGrains - blownCount()) / 60, 0, 1);
    for (let i = 0; i < w; i++) {
      const u = clamp((i + 0.5) / STEP - 0.5, 0, n - 1), c = u | 0, by = Math.min(mix(rate[c], rate[Math.min(n - 1, c + 1)], u - c) * k, h[i] - Math.max(3, firm[i]));
      if (by > 0) { const got = ground.lift(i, by); took[Math.min(n - 1, i / STEP | 0)] += got; sum += got; }
    }
    if (!sum) return;
    ground.dust = (ground.dust || 0) + sum;
    while (ground.dust > 0) {
      let pick = Math.random() * sum, c = 0;
      while (c < n - 1 && (pick -= took[c]) > 0) c++;
      ground.dust -= loft(clamp((c + Math.random()) * STEP, 0, w - 1));
    }
  }
  // Blown snow moves like the flakes in the background: same wind, same falling speed, bigger is faster down
  const bulk = (p) => Math.sqrt(clamp((p.r - 0.9) / 2.6, 0, 1));
  // Big grains are clumps: halfway between a flake and thrown snow, so they fall faster and the wind moves them less
  const dense = (p) => clamp((p.r - 0.9) / 2.6, 0, 1);
  const sink = (p) => mix(sinking.slow + sinking.faster * bulk(p), CFG.clumpFall, dense(p));
  const catches = (p) => mix(3.5 + bulk(p) * 2.5, 3, dense(p));
  function waft(p, dt) {
    feel(p.x - area.x, Math.max(floorY() - p.y, ground.at(clamp(p.x - area.x, 0, ground.w - 1)) + 18));
    const follow = Math.min(1, catches(p) * dt), share = mix(1.15, 0.5, dense(p));
    p.vx += (windX * (share + p.ride) - p.vx) * follow;
    p.vy += (sink(p) + sinking.lift + windY * share - p.vy) * follow;
  }
  // Grains off the message box stay just above its snow while the wind blows, then fall like any other
  function skim(p, dt) {
    if (!overBox(p.x) || Math.abs(airflow) < 30) return;
    const top = driftTop(p.x), want = (top - p.skim - 3 * Math.sin(p.t * 1.7 + p.seed) - p.y) * 4;
    p.vy = mix(p.vy, clamp(want, -60, 60) + windY, Math.min(1, 8 * dt));
    if (p.y + p.vy * dt > top - 2) { p.y = top - 2; p.vy = 0; }
  }
  // Weight against wind: pull of a slope, rubbing on level snow, how much less wind a big grain catches than a small one
  const HEFT = 280, RUB = 0.15, LAG = 4.4;
  function loft(i) {
    // Only grains light enough to be blown up the slope come off; the wind sets them moving along the snow
    feelSnow(i);
    const slope = tilt(i), wind = Math.abs(windX), up = Math.max(0, slope * Math.sign(windX));
    const most = clamp((4 * wind / (HEFT * (up + RUB)) - 1) / LAG, 0.05, 1);
    const r = 0.9 + 2.6 * (most * Math.random()) ** mix(2, 1, squall.up) + 2.5 * squall.up * most * Math.random(), m = weigh(r);
    crumbs.push({ x: area.x + i, y: floorY() - ground.at(i) - 1, vx: 0, vy: 0, vt: windX * 0.5, on: true, m, r, seed: rand(0, 7), t: 0, ride: rand(-0.1, 0.1), low: true });
    return m;
  }
  // Slope of the snow, rising to the right = plus
  const tilt = (i) => (ground.at(clamp(i + 8, 0, ground.w - 1)) - ground.at(clamp(i - 8, 0, ground.w - 1))) / 16;
  // Velocity from its parts along the snow and away from it
  function steer(p, slope, along, away) {
    const q = 1 / Math.hypot(1, slope);
    p.vt = along; p.vx = (along - away * slope) * q; p.vy = -(along * slope + away) * q;
  }
  // Whether the wind there could keep a grain of this size sliding along: the bigger, the more wind it takes
  function carried(p, slope) {
    feelSnow(p.x - area.x);
    const q = 1 / Math.hypot(1, slope), wind = (windX - windY * slope) * q;
    return 4 / (1 + LAG * bulk(p)) * Math.abs(wind) - HEFT * Math.max(0, slope * Math.sign(wind)) > HEFT * RUB;
  }
  // A grain in the air goes with the wind there and falls like any flake
  function fly(p, dt) {
    // One that gets nowhere sticks, whatever it is doing: the big ones first
    if (p.from === undefined || Math.abs(p.x - p.from) > 8) { p.from = p.x; p.since = p.t; }
    else if (p.t - p.since > 1 - 0.7 * bulk(p) && p.y > groundTop(p.x) - 6) return rest(p);
    if (p.on) return skitter(p, dt);
    const was = p.x;
    waft(p, dt);
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (!ground.has(p.x - area.x)) return false;
    const deep = p.y - groundTop(p.x);
    if (deep < 0) return true;
    // It stops at the foot of a wall
    if (deep > 16) { p.x = was; return rest(p); }
    return touchDown(p);
  }
  // Dry snow bounces where it lands, higher the faster it goes; a slow grain stays down and skids
  function touchDown(p) {
    p.low = true; p.y = groundTop(p.x) - 1; p.still = undefined;
    const slope = tilt(p.x - area.x), q = 1 / Math.hypot(1, slope);
    const along = (p.vx - p.vy * slope) * q * rand(0.7, 0.95), hit = Math.max(0, (p.vx * slope + p.vy) * q);
    const away = hit * rand(0.2, 0.6) * (1 - 0.7 * dense(p)) + Math.abs(along) * CFG.hop * rand(0, 0.4) * (1 + 0.6 * bulk(p));
    p.on = away < 5 || !carried(p, slope);
    steer(p, slope, along, p.on ? 0 : away);
    return true;
  }
  // Along the surface the wind pushes a grain, its weight holds it back: big ones stop at the foot of a slope, small ones
  // go over the top. It sticks once it has lain still for a moment
  function skitter(p, dt) {
    const i = p.x - area.x, was = p.x, top = groundTop(was), big = bulk(p), slope = tilt(i), q = 1 / Math.hypot(1, slope);
    feelSnow(i);
    // A swirl from the mouse can lift it off the snow
    if (stir && windY * mix(1.15, 0.5, dense(p)) < -1.5 * sink(p)) { p.on = false; p.still = undefined; p.vx = p.vt * q; p.vy = 0; p.y = top - 1; return true; }
    const catching = 4 / (1 + LAG * big), wind = (windX - windY * slope) * q, pull = p.vt * slope < 0 ? clamp(slope, -0.7 * RUB, 0.7 * RUB) : slope, push = catching * (wind - p.vt) - HEFT * pull;
    if (p.still !== undefined) {
      p.still += dt; p.y = top - 1;
      if (wind * push <= 0 || Math.abs(push) < HEFT * p.grip) return p.still < 0.4 || rest(p);
      // Freed with a start, or it would stop again at once and lie there trembling
      p.still = undefined; p.vt = Math.sign(push) * 9;
    }
    const v = p.vt + push * dt, rub = HEFT * RUB * dt, went = Math.abs(p.vt) * dt;
    const along = Math.abs(v) <= rub ? 0 : v - Math.sign(v) * rub;
    // Now and then it catches on the surface, mostly where a drift is growing; only a strong enough push frees it again
    const lack = squall.up > 0.5 ? 0 : lee ? ease(-15, 50, lee.cap[clamp(i / STEP | 0, 0, lee.cap.length - 1)] - ground.at(i)) : 1;
    if (Math.abs(along) < 6 || Math.random() < went / 90 * (0.2 + 2.3 * lack) * (1 - 0.8 * squall.up)) { p.vt = 0; p.still = 0; p.grip = RUB - (0.1 + 0.35 * lack) * (0.2 + 0.8 * big) * Math.log(1 - Math.random()); return true; }
    // Bumps in the snow make it hop; over a crest it flies on the way it was going
    const bend = (ground.at(clamp(i - 16, 0, ground.w - 1)) + ground.at(clamp(i + 16, 0, ground.w - 1)) - 2 * ground.at(i)) / 256;
    const heavy = sink(p) * catches(p), hop = Math.random() < went / 12 && carried(p, slope);
    steer(p, slope, along, hop ? Math.abs(along) * CFG.hop * rand(0.15, 0.7) * (1 + 0.6 * big) : 0);
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (!ground.has(p.x - area.x)) return false;
    const drop = groundTop(p.x) - top;
    if (drop < -16) { p.x = was; return rest(p); }
    if (hop || drop > 8 || -bend * along * along > heavy) { p.on = false; p.y = Math.min(p.y, groundTop(p.x) - 1); } else p.y = groundTop(p.x) - 1;
    return true;
  }
  // A landing grain rolls down a steep place; the snow lying there does not move
  function rest(p) {
    let i = clamp(p.x - area.x, 0, ground.w - 1);
    const steep = (lee?.steep || 0.7) * 8;
    for (let n = 0; n < 60; n++) {
      const here = ground.at(i), l = i >= 8 ? here - ground.at(i - 8) : 0, r = i + 8 < ground.w ? here - ground.at(i + 8) : 0;
      if (Math.max(l, r) <= steep) break;
      i += l > r ? -8 : 8;
    }
    // It rolls off a bump, or every ripple would catch grains and grow
    for (const d of [16, 28]) {
      const l = ground.at(clamp(i - d, 0, ground.w - 1)), r = ground.at(clamp(i + d, 0, ground.w - 1));
      if (ground.at(i) > (l + r) / 2 + 0.3) i = clamp(i + (Math.random() < 0.5 ? -d : d), 0, ground.w - 1);
    }
    // Small grains collapse into powder, big ones stay as a small bump
    if (p.r > 2) ground.chunk(i, p.m, p.r * 3); else ground.chunk(i, p.m, 12, 0.4);
    return false;
  }

  // A lump comes to rest: off steep heaps, then it stays as it is
  function lay(layer, x, mass, wide = clamp(1.9 * Math.sqrt(mass), 9, 240), tall) { layer.chunk(layer.tumble(x, wide), mass, wide, tall); }
  // On the box, what comes from above packs down to the usual depth later on (stepTrees), but not its `own` snow
  function onBox(x, mass, wide, own) { lay(drift, x - box.x, mass, wide); if (!own) drift.extra = (drift.extra || 0) + mass; }
  // Fallen snow stays where it lands, or beside a control that needs the room
  function settleAt(i, mass, wide, tall) {
    const { room } = goals(), free = (c) => ground.has(c) && room[c | 0] - ground.at(c) > 6;
    let c = i;
    for (let d = 0; d < ground.w && !free(c); d += 8) c = free(i - d) ? i - d : i + d;
    if (!ground.has(c)) c = i;
    // Spread out what a control displaced, or it all heaps up at the first free column
    if (c !== i) { const on = c + Math.sign(c - i) * rand(0, 220); if (free(on)) c = on; }
    lay(ground, c, mass, wide, tall);
  }

  // A lump slides over the lying snow, down steep places, and settles once it is slow and not on a slope or a crest
  function slide(p, dt) {
    p.slid += dt;
    const i = p.x - area.x, here = ground.at(i), beside = (d) => { const v = ground.at(clamp(i + d, 0, ground.w - 1)); return Math.abs(v - here) > 12 ? here : v; };
    const slope = (beside(7) - beside(-7)) / 14;
    p.vx = (p.vx - Math.sign(slope) * Math.max(0, Math.abs(slope) - 0.6) * 900 * dt) * Math.exp(-p.drag * dt);
    const dx = p.vx * dt, c = i + dx;
    if (p.spin) p.angle += dx / p.r;
    if (!ground.has(c)) return false;
    const step = ground.at(c) - here, wall = 8 + Math.abs(dx) * 1.5;
    if (step > wall) p.vx *= -0.25;
    else p.x += dx;
    if (step < -wall) { p.slid = undefined; p.vy = 0; return true; }
    p.y = groundTop(p.x) - p.r * 0.5;
    const at = p.x - area.x, flat = Math.abs(slope) < 0.65 && ground.at(at) < ground.mean(at, 60) + 5;
    // Bits wear away on level snow, so lumps moving together leave a thin layer, not a heap
    if (flat && !p.spin && p.m > 4) { const worn = p.m * Math.min(0.5, 2.5 * dt); p.m -= worn; p.r *= Math.sqrt(p.m / (p.m + worn)); settleAt(at, worn, 24, 0.6); }
    if (!(flat && Math.abs(p.vx) < 35) && p.slid < 2.5) return true;
    settleAt(at, p.m);
    return false;
  }

  // Broken-off snow: pieces above ~8 px are chunks that turn in the air
  let fresh = [];
  function piece(x, y, vx, vy, m) {
    const r = Math.sqrt(m / Math.PI);
    const p = { x, y, vx, vy, m, r: r < 5 ? r * rand(0.8, 1.2) : r, seed: rand(0, 7), t: 0 };
    if (r >= 5) { p.angle = rand(0, 7); p.spin = rand(-7, 7); }
    return p;
  }
  // A chunk that lands stays as a flattened lump, the more the steeper it fell; the rest breaks off in bits, none above `most`
  function shatter(p, y, most, put) {
    const was = fresh.length;
    const stays = p.m * mix(0.65, 0.15, ease(60, 400, Math.abs(p.vx)));
    put(stays);
    let left = p.m - stays;
    for (let n = 0; left > 6 && n < 40; n++) {
      const m = Math.min(left, most, n < 3 ? p.m * rand(0.05, 0.13) : rand(8, 45));
      left -= m;
      fresh.push(piece(p.x + rand(-3, 3), y - rand(1, 5), p.vx * rand(0.2, 0.7) + rand(-70, 70), -rand(20, 110), m));
    }
    if (left > 0) fresh.push(piece(p.x, y - 2, p.vx * 0.3, -30, left));
    if (p.own) for (const q of fresh.slice(was)) q.own = true;
  }

  // Something reaches the bottom snow
  function land(p) {
    const i = p.x - area.x;
    if (!ground.has(i)) return false;
    if (p.ride !== undefined) return touchDown(p);
    if (p.dump) { ground.extra = (ground.extra || 0) + p.m; settleAt(i, p.m); return false; }
    if (p.own) { ground.extra = (ground.extra || 0) + p.m; p.own = false; }
    // Moving snow does not stick: it scatters and slides on
    if (p.r > 8 && p.vy > 60) { shatter(p, groundTop(p.x), 700, (m) => settleAt(i, m)); return false; }
    p.vx += rand(-0.3, 0.3) * Math.abs(p.vy); p.vy = 0; p.slid = 0; p.drag = p.spin ? rand(2.5, 6) : rand(1.2, 4);
    return true;
  }

  function stepCrumbs(dt) {
    fresh = [];
    crumbs = crumbs.filter((p) => {
      p.t += dt;
      if (p.slid !== undefined) return slide(p, dt);
      if (p.sunk !== undefined) { p.sunk += dt; p.vx *= Math.exp(-6 * dt); p.x += p.vx * dt; if (overBox(p.x)) p.y = driftTop(p.x); return p.sunk < 0.5; }
      if (p.low) return fly(p, dt);
      const above = p.y, fromX = p.x;
      if (p.ride !== undefined) { waft(p, dt); if (p.skim) skim(p, dt); }
      else { p.vy += 700 * dt; p.vx *= 1 - 0.9 * dt; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.spin) p.angle += p.spin * dt;
      // Torn-out snow leaves its hole first; after that, walls stop it
      if (p.free) { if (p.vy < 0 && p.y >= groundTop(p.x)) return true; p.free = false; }
      else if (p.ride === undefined && p.y > groundTop(p.x) + 8 + Math.abs(p.vx * dt) * 1.5 && above <= groundTop(fromX) + 1) { p.x = fromX; p.vx *= -0.25; }
      if (p.dump && overBox(p.x) && p.vy > 0 && above <= box.y + 6 && p.y >= driftTop(p.x)) { onBox(p.x, p.m); return false; }
      if (p.spin && p.m > 40 && overBox(p.x) && p.vy > 0 && above <= box.y + 6 && p.y >= driftTop(p.x)) { shatter(p, driftTop(p.x), 35, (m) => onBox(p.x, m, undefined, p.own)); return false; }
      if (overBox(p.x) && p.vy > 0 && p.t > 0.04 && above <= box.y + 6 && p.y >= driftTop(p.x)) { if (p.ride !== undefined) { drift.shift(p.x - box.x, p.m, 34); p.sunk = 0; return true; } onBox(p.x, p.m, undefined, p.own); return false; }
      if (p.y >= groundTop(p.x)) return land(p);
      return p.x > area.x - 40 && p.x < area.x + area.w + 40 && p.t < (p.ride === undefined ? 8 : 60);
    });
    crumbs.push(...fresh);
    blownCount();
  }

  // ---- pine trees beside the message box: snow loads the boughs until they let go, and the fall takes lower boughs along

  const SPOTS = [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.88, 1];
  let trees = [], forest = '';
  // Free page width left and right of the message box, as [from, to] in page columns
  function clearings() {
    const l = box.x - area.x, r = l + box.w, trunk = (way) => 90 * (oaks.find((o) => o.way === way)?.k || 0);
    return [[34 + trunk(-1), l - 26], [r + 26, area.w - 34 - trunk(1)]].filter(([a, b]) => b - a > 70);
  }
  function plant() {
    const zones = clearings(), total = zones.reduce((a, [l, r]) => a + r - l, 0), n = Math.min(Math.round(prefs.trees), Math.floor(total / 55));
    const key = `${n} ${prefs.oak} ${Math.round(area.w)} ${Math.round(area.h)} ${Math.round(box.x)} ${Math.round(box.w)} ${prefs.groundScale}`;
    if (key === forest) return;
    forest = key;
    const { ground: goal } = goals(), mean = goal.reduce((a, b) => a + b, 0) / goal.length, dice = (k) => noise(k * 7, ground.seed + 3), old = trees;
    trees = [];
    for (let k = 0; k < n; k++) {
      let x = (k + 0.5 + (dice(k) - 0.5) * 0.7) / n * total;
      for (const [l, r] of zones) { if (x <= r - l) { x += l; break; } x -= r - l; }
      // Tall and small by turns; the small ones stand farther back
      const near = k % 2 ? 0.25 + 0.3 * dice(k + 40) : 0.75 + 0.25 * dice(k + 40), tall = area.h * (0.2 + 0.2 * near), half = tall * (0.2 + 0.05 * dice(k + 80));
      const root = 0.75 * Math.min(goal[clamp(x | 0, 0, goal.length - 1)], mean * 1.3), tiers = clamp(Math.round(tall / 25), 6, 14), gap = tall * 0.8 / tiers, boughs = [];
      for (let j = 0; j < tiers; j++) for (const side of [-1, 1]) {
        const u = j / (tiers - 0.4), long = (half * (1 - u) ** 0.85 + 5) * (0.86 + 0.28 * dice(k * 50 + j * 2 + side)), full = long * (5 + long * 0.12);
        boughs.push({ side, j, z: tall * 0.13 + gap * (j + 0.5 + 0.12 * side), long, gap, full, load: 0, limit: full * rand(0.8, 1.5), take: rand(0.7, 1.3), sag: 0, dip: 0, due: 0, seed: rand(0, 99) });
      }
      trees.push({ x, near, tall, root, boughs, lean: 0, push: 0, seed: rand(0, 99) });
      if (old[k]?.boughs.length === boughs.length) boughs.forEach((b, i) => { b.load = Math.min(old[k].boughs[i].load / old[k].boughs[i].full, 1) * b.full; });
    }
    trees.sort((a, b) => a.near - b.near);
  }
  const bend = (t, z) => t.lean * z * z / t.tall;
  // Where a point of a bough is on the page, s = 0 at the trunk to 1 at the tip
  function along(t, b, s) {
    const down = b.long * 0.42 + b.sag;
    return [area.x + t.x + bend(t, b.z) + b.side * b.long * s, floorY() - t.root - b.z - b.gap * 0.55 * (1 - s) ** 2 + down * (0.3 * s + 0.7 * s * s)];
  }
  function loadTrees(by, melt, skipped) {
    const wind = clamp(airflow / 95, -1, 1), rate = by / 9, keep = Math.exp(-melt / 40);
    for (const t of trees) for (const b of t.boughs) {
      b.load = (b.load + b.full * rate * b.take * (1 - 0.6 * wind * b.side)) * keep;
      // After a long gap the trees are heavy, but do not all let go at once
      if (skipped) b.load = Math.min(b.load, b.limit * rand(0.5, 0.97));
    }
  }
  function stepTrees(dt) {
    plant();
    const gust = 1 - 0.15 * ease(60, 130, Math.abs(airflow));
    for (const t of trees) {
      const want = clamp(airflow / 95, -1.6, 1.6) * 0.055 * (0.8 + 0.4 * noise(clock * 0.9, t.seed));
      t.push += ((want - t.lean) * 14 - t.push * 2.2) * dt; t.lean += t.push * dt;
      for (const b of t.boughs) {
        b.dip += ((b.load / b.full * b.long * 0.17 - b.sag) * 90 - b.dip * 5) * dt; b.sag += b.dip * dt;
        // Boughs under the bottom snow hold nothing of their own
        if (t.root + b.z - b.long * 0.3 < ground.at(clamp(t.x + b.side * b.long * 0.6, 0, ground.w - 1))) { b.load = 0; continue; }
        if (b.due > 0 && (b.due -= dt) <= 0) slip(t, b, b.hit); else if (b.load > b.limit * gust * (1 - 0.8 * loosened((b.j + t.seed) % 6)) && b.load > b.full * 0.12) slip(t, b, 0);
      }
    }
    // On the box, what fell from above packs down to the usual depth
    if (drift.extra > 1) {
      const goal = boxGoal(), over = goal.map((g, i) => Math.max(0, drift.h[i] - g)), all = over.reduce((p, q) => p + q, 0), by = Math.min(all, drift.extra) * (1 - Math.exp(-dt / 75));
      if (all < 1) drift.extra = 0; else { for (let i = 0; i < drift.w; i++) drift.h[i] -= over[i] * by / all; drift.extra -= by; }
    }
    // Snow from the trees and the box comes on top of what lies there: the old snow packs down by as much
    if (ground.extra > 1) {
      const sum = (a) => a.reduce((p, q) => p + q, 0), lying = sum(ground.h), over = lying + (ground.aloft || 0) - sum(goals().ground);
      if (over <= 0) { ground.extra = 0; return; }
      const by = Math.min(over, ground.extra) * (1 - Math.exp(-dt / 240)), k = 1 - by / lying;
      for (let i = 0; i < ground.w; i++) { ground.h[i] *= k; ground.firm[i] *= k; }
      ground.extra -= by;
    }
  }
  // Snow that falls as clods and dust, and piles up where it lands
  function drops(m, at, vx, dust) {
    let left = m;
    for (let free = CFG.maxGrains - blownNow; left > m * (1 - dust) && free > 0; free--) {
      const r = rand(0.9, 1.9), [x, y] = at(Math.random());
      crumbs.push({ x, y: y - rand(0, 5), vx: vx + airflow * 0.4 + rand(-12, 12), vy: rand(0, 50), m: weigh(r), r, seed: rand(0, 7), t: 0, ride: rand(-0.1, 0.1) });
      left -= weigh(r);
    }
    ground.extra = (ground.extra || 0) + m - left;
    while (left > 1) {
      const part = left < 30 ? left : Math.min(left, rand(25, 210)), [x, y] = at(Math.random()), p = piece(x, y - rand(0, 6), vx + rand(-14, 14), rand(0, 40), part);
      p.dump = true; crumbs.push(p); left -= part;
    }
  }
  // A bough lets its snow go; what falls on the boughs below may take their snow along
  function slip(t, b, hit) {
    const m = b.load * rand(0.75, 0.97);
    b.due = b.hit = 0; b.limit = b.full * rand(0.8, 1.5);
    if (m < 8) return;
    b.load -= m;
    t.falls = (t.falls || 0) + 1; t.push -= b.side * m / 9000;
    drops(m, (s) => along(t, b, 0.25 + 0.75 * s), b.side * rand(4, 26) + airflow * mix(0.15, 0.4, squall.up), mix(mix(0.12, 0.4, ease(20, 110, Math.abs(airflow))), 0.8, squall.up));
    const next = t.boughs.find((o) => o.side === b.side && o.j === b.j - 1);
    if (next && !next.due && Math.random() < 0.55 + next.load / next.limit * 0.6 + hit / next.full * 0.25) { next.due = Math.sqrt(2 * b.gap / 700) * rand(0.6, 1.2); next.hit = hit * 0.7 + m; }
    // The jolt can free the other side
    const twin = t.boughs.find((o) => o.side !== b.side && o.j === b.j);
    if (!twin.due && twin.load > twin.limit * 0.85 && Math.random() < 0.3) { twin.due = rand(0.1, 0.5); twin.hit = 0; }
  }
  // The pointer brushes the snow off the boughs it hits
  function brush(x0, y0, x1, y1, speed) {
    if (speed < 250) return;
    for (const t of trees) {
      const x = x1 - area.x - t.x, z = floorY() - y1 - t.root;
      if (z < 0 || z > t.tall * 1.05 || Math.abs(x) > t.boughs[0].long * 1.2) continue;
      t.push += clamp((x1 - x0) / 400, -0.1, 0.1) * z / t.tall;
      for (const b of t.boughs) if (!b.due && x * b.side > -6 && Math.abs(x) < b.long + 8 && Math.abs(z - b.z + b.long * 0.2) < b.gap && b.load > b.full * 0.15) { b.due = 0.02; b.hit = 0; }
    }
  }
  // Each tree is kept as a picture, painted again only once it has visibly moved or its snow has changed
  function drawTrees(c) {
    const dpr = sharpness();
    c.globalAlpha = shown;
    for (const t of trees) {
      const wide = Math.ceil(t.boughs[0].long * 1.3 + t.tall * 0.12 + 12), high = Math.ceil(t.tall + 14), foot = Math.ceil(t.root + 40), left = area.x + t.x - wide, top = floorY() - t.root - high;
      let { art } = t;
      if (!art || art.look !== look || art.dpr !== dpr) art = t.art = { c: canvas(wide * 2 * dpr, (high + foot) * dpr), look, dpr, lean: Infinity, sag: [], load: [] };
      if (Math.abs(t.lean - art.lean) * t.tall > 0.5 || t.boughs.some((b, i) => Math.abs(b.sag - art.sag[i]) > 0.5 || Math.abs(b.load - art.load[i]) > b.long * 0.3)) {
        const g = art.c.getContext('2d');
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, art.c.width, art.c.height);
        g.setTransform(dpr, 0, 0, dpr, -left * dpr, -top * dpr);
        paintTree(g, t);
        art.lean = t.lean; art.sag = t.boughs.map((b) => b.sag); art.load = t.boughs.map((b) => b.load);
      }
      c.drawImage(art.c, left, top, wide * 2, high + foot);
    }
    c.globalAlpha = 1;
  }
  function paintTree(c, t) {
    const X = (z) => area.x + t.x + bend(t, z), foot = floorY() - t.root, k = t.tall / 300;
    const back = t.near < 0.6, pine = back ? look.pineFar : look.pine;
    c.fillStyle = look.bark;
    c.beginPath(); c.moveTo(X(0) - 7 * k, floorY()); c.lineTo(X(0) - 6 * k, foot); c.lineTo(X(t.tall * 0.9) - 1, foot - t.tall * 0.9); c.lineTo(X(t.tall * 0.9) + 1, foot - t.tall * 0.9); c.lineTo(X(0) + 6 * k, foot); c.lineTo(X(0) + 7 * k, floorY()); c.fill();
    c.fillStyle = pine[1];
    c.beginPath(); c.moveTo(X(t.tall * 0.82) - 7 * k, foot - t.tall * 0.82); c.lineTo(X(t.tall), foot - t.tall); c.lineTo(X(t.tall * 0.82) + 7 * k, foot - t.tall * 0.82); c.fill();
    for (const b of t.boughs) {
      const top = SPOTS.map((s) => along(t, b, s)), [x0] = top[0], [x1, y1] = top[7], low = foot - b.z + b.gap * 0.9;
      c.fillStyle = pine[b.side < 0 ? 1 : 0];
      c.beginPath();
      for (const p of top) c.lineTo(...p);
      // Needles hang ragged along the lower edge
      for (let n = 1; n <= 10; n++) { const s = n / 10; c.lineTo(mix(x1, x0, s) + b.side * (n % 2 ? 2 : -2) * k, mix(y1, low, s ** 0.8) + (n % 2 ? 5 + 3 * Math.sin(b.seed + n * 2) : -2) * k); }
      c.closePath(); c.fill();
      const deep = b.load / b.long;
      if (deep < 0.25) continue;
      const cap = (up, s, n) => { const [x, y] = top[n]; return [x + b.side * (n === 7 ? up * 0.25 : 0), y - up * Math.sqrt(Math.max(0, 1 - Math.max(0, s - 0.6) ** 2 * 5.5)) * (1.05 + 0.35 * Math.sin(b.seed + n * 1.7))]; };
      const snow = (drop, color) => {
        c.fillStyle = color; c.beginPath();
        SPOTS.forEach((s, n) => c.lineTo(...cap(deep, s, n)));
        for (let n = 7; n >= 0; n--) c.lineTo(top[n][0], top[n][1] + drop * (0.6 + 0.4 * Math.sin(b.seed * 3 + n * 2.3)));
        c.closePath(); c.fill();
      };
      snow(1 + Math.min(4, deep * 0.45), look.frost); snow(0.5, back ? look.snowFar : look.body);
    }
  }

  // ---- old bare trees at the page's edges, a big one right and a smaller one left: limbs reach over the page and carry a ridge of snow.
  // A tree is worked out as if it stood on the right; the left one is mirrored when it is placed (`way` = -1).
  // Snow builds up equally fast all along; thin wood holds little, so the tips let go often and the thick part seldom, but then a lot.
  // The whole tree leans over as it fills up and springs back when the snow falls

  const CELL = 6;
  let oaks = [], oakKey = '';
  const curve = (p, t) => { const q = 1 - t; return [0, 1].map((k) => q ** 3 * p[0][k] + 3 * q * q * t * p[1][k] + 3 * q * t * t * p[2][k] + t ** 3 * p[3][k]); };
  function growOaks() {
    const rooms = [area.w + area.x - box.x - box.w, box.x - area.x], size = prefs.oak / 100, key = [size, area.w, area.h, ...rooms].map((v) => Math.round(v * 10)).join();
    if (key === oakKey) return;
    oakKey = key;
    const old = oaks;
    oaks = size > 0 ? rooms.map((room, n) => (room < 120 ? null : growOak(room, n ? size * 0.62 : size, n ? -1 : 1))).filter(Boolean) : [];
    for (const o of oaks) old.find((q) => q.way === o.way)?.limbs.forEach((was, m) => o.limbs[m].load.forEach((_, i, load) => { const j = Math.floor(i / o.limbs[m].n * was.n); load[i] = Math.min(o.limbs[m].holds[i], was.load[j]); }));
  }
  function growOak(room, size, way) {
    const W = area.w, H = area.h, k = clamp(room / 350, 0.45, 1.2) * size, r = W - room;
    const limb = (path, thick, thin, seed) => {
      let long = 0; for (let n = 1; n <= 60; n++) { const a = curve(path, (n - 1) / 60), b = curve(path, n / 60); long += Math.hypot(b[0] - a[0], b[1] - a[1]); }
      const n = Math.ceil(long / CELL), at = Array.from({ length: n + 1 }, (_, i) => curve(path, i / n)), half = at.map((_, i) => mix(thick, thin, (i / n) ** 0.7) * (1 + 0.12 * Math.sin(i / 5 + seed) + 0.08 * Math.sin(i / 2.3 + seed * 2)));
      const twigs = [];
      for (let q = 0; q < Math.round(long / 62); q++) {
        const d = (m) => noise(q * 11 + m, seed), i = Math.round(n * (0.24 + 0.74 * (q + d(1) * 0.8) / Math.round(long / 62)));
        if (i <= n) twigs.push({ i, turn: d(2) < 0.72 ? rand(0.55, 1.15) : rand(-0.7, -0.35), long: (34 + 70 * d(3)) * Math.min(1, k + 0.2), wide: Math.max(1.6, half[i] * 0.36), seed: d(4) * 50 });
      }
      const holds = half.map((v) => 3 + 2.1 * v ** 0.78);
      return { at, half, n, twigs, holds, load: new Float64Array(n + 1), grip: holds.map(() => rand(0.75, 1.3)), flex: 0, dip: 0, sway: 0, swing: 0, shake: 0, hitAt: -9, due: [], falls: 0, seed };
    };
    const base = W - 95 * k, limbs = way > 0 ? [
      limb([[W - 55 * k, 0.31 * H], [W - 270 * k, 0.18 * H], [mix(W, W * 0.66, Math.min(1.3, size)), 0.12 * H], [mix(W, W * 0.5, Math.min(1.4, size)), 0.205 * H]], 27 * k, 3.5, 3),
      limb([[W - 45 * k, 0.53 * H], [W - 130 * k, 0.45 * H], [mix(base, r, 0.55), 0.4 * H], [mix(base, r, 0.86), 0.475 * H]], 13 * k, 2.5, 8),
    ] : [
      limb([[W - 45 * k, 0.43 * H], [W - 170 * k, 0.32 * H], [mix(base, r, 0.62), 0.27 * H], [mix(base, r, 0.84), 0.33 * H]], 22 * k, 3, 14),
      limb([[W - 50 * k, 0.29 * H], [W - 130 * k, 0.21 * H], [mix(base, r, 0.35), 0.17 * H], [mix(base, r, 0.6), 0.2 * H]], 13 * k, 2.5, 21),
    ];
    return { k, way, limbs, lean: 0, push: 0 };
  }
  // Left edge of the trunk, px from the page's right edge, by share of the page's height
  const TRUNK = [[0, 165], [0.16, 142], [0.3, 116], [0.5, 86], [0.75, 66], [0.88, 76], [0.96, 108], [1.02, 170]];
  function loadOak(by, dt, skipped) {
    for (const { limbs } of oaks) for (const l of limbs) for (let i = 0; i <= l.n; i++) {
      if (by) l.load[i] += by * (0.75 + 0.5 * noise(i / 9, l.seed));
      if (l.load[i] > 0) l.load[i] = melt(l.load[i], limbHeat(l, i), dt);
      if (skipped) l.load[i] = Math.min(l.load[i], l.holds[i] * l.grip[i] * 0.93);
    }
  }
  // In a clearing gust one limb after another loses its hold
  const loosened = (turn) => squall.up * ease(4 + 7 * turn, 22 + 7 * turn, squall.t);
  function stepOaks(dt) {
    growOaks();
    if (gripped && !oaks.includes(gripped.o)) drop();
    const gust = 1 - 0.12 * ease(60, 130, Math.abs(airflow));
    let turn = 0;
    for (const o of oaks) {
      let all = 0, most = 0;
      for (const l of o.limbs) {
        let weight = 0;
        const hold = gust * (1 - 0.85 * loosened(++turn));
        for (let i = 0; i <= l.n; i++) { weight += l.load[i] / l.holds[i] * (i / l.n); all += l.load[i] * i; most += l.holds[i] * i; }
        const want = weight / l.n * 44 * o.k + clamp(airflow / 95, -1.5, 1.5) * 2.5 * (0.5 + noise(clock * 0.7, l.seed));
        if (gripped?.l === l) pull(o, l, dt);
        else {
          l.dip += ((want - l.flex) * 38 - l.dip * 2.2) * dt; l.flex += l.dip * dt;
          l.swing += (-l.sway * 60 - l.swing * 3) * dt; l.sway += l.swing * dt;
        }
        rattle(o, l, dt);
        // Snow evens out a little along the limb
        for (let i = 1; i <= l.n; i++) { const m = (l.load[i] - l.load[i - 1]) * Math.min(0.3, 0.02 * dt); l.load[i] -= m; l.load[i - 1] += m; }
        for (let i = l.n; i >= 6; i--) if (l.load[i] > l.holds[i] * l.grip[i] * hold) { shed(o, l, i, 1); break; }
        if (l.due.length) { for (const d of l.due) d.t -= dt; const now = l.due.filter((d) => d.t <= 0); l.due = l.due.filter((d) => d.t > 0); for (const d of now) shed(o, l, d.i, 0.8); }
      }
      // How far the top of the trunk has gone over toward the page, px
      const want = 52 * o.k * all / most - o.way * clamp(airflow / 95, -1.5, 1.5) * 3 * o.k * (0.6 + 0.8 * noise(clock * 0.5, o.way + 4));
      o.push += ((want - o.lean) * 16 - o.push * 1.5) * dt; o.lean += o.push * dt;
    }
  }
  const leanAt = (o, y) => o.lean * Math.max(0, 1 - y / area.h) ** 1.6;
  // Where cell i of a limb is, with the limb bent by its snow and carried along by the leaning trunk
  function limbPoint(o, l, i) {
    const [x0, y0] = l.at[0], turn = 1.6 * o.lean / area.h * Math.max(0, 1 - y0 / area.h) ** 0.6, dx = l.at[i][0] + l.sway * (i / l.n) ** 2 - x0, dy = l.at[i][1] + l.flex * (i / l.n) ** 2 - y0, a = Math.cos(turn), b = Math.sin(turn);
    return [x0 - leanAt(o, y0) + dx * a + dy * b, y0 - dx * b + dy * a];
  }
  const limbAt = (o, l, i) => { const [x, y] = limbPoint(o, l, i); return [o.way > 0 ? area.x + x : area.x + area.w - x, area.y + y]; };
  // Top of the snow on each limb per 4 px of the page, and the cell there, for flakes to land on
  let roofs = { at: -Infinity, list: [] };
  function limbRoofs() {
    if (clock - roofs.at < 0.2 && clock >= roofs.at && roofs.key === oakKey) return roofs.list;
    roofs = { at: clock, key: oakKey, list: [] };
    for (const o of oaks) for (const l of o.limbs) {
      const n = Math.ceil(area.w / 4), y = new Float32Array(n).fill(Infinity), cell = new Int16Array(n);
      let before = null;
      for (let i = 2; i <= l.n; i++) {
        const [px, py] = limbAt(o, l, i), at = (px - area.x) / 4, top = py - area.y - l.half[i] - l.load[i];
        if (before) for (let k = Math.max(0, Math.ceil(Math.min(at, before[0]))); k <= Math.min(n - 1, Math.max(at, before[0])); k++) { const v = mix(before[1], top, clamp((k - before[0]) / (at - before[0] || 1), 0, 1)); if (v < y[k]) { y[k] = v; cell[k] = i; } }
        before = [at, top];
      }
      roofs.list.push({ o, l, y, cell });
    }
    return roofs.list;
  }
  // Share of the big flakes that each limb takes; with two of them one above the other, a tenth still falls through
  const CATCH = 0.45;
  function landOnLimb(list, x, y, d, f) {
    const k = Math.round(x / 4), lot = f.seed * 13.7 % 1 / CATCH | 0;
    for (const r of list) if (y >= r.y[k] && y < r.y[k] + 8) {
      // Each limb takes its own flakes, or the upper one leaves nothing for the one below
      let above = 0;
      for (const q of list) if (q.y[k] < r.y[k]) above++;
      if (lot !== above) continue;
      const i = r.cell[k]; touchSurface(r.l, i, d, f, area.x + x - limbAt(r.o, r.l, i)[0]); return true;
    }
    return false;
  }
  // The small flakes, farther back, land on the pines; some pass between the boughs
  function landOnBough(f, x, mass) {
    for (const t of trees) {
      const off = x - t.x, z = area.h - f.y - t.root;
      if (z < 0 || z > t.tall || Math.abs(off) > t.boughs[0].long) { if (f.tree === t) f.tree = null; continue; }
      if (f.tree === t) continue;
      for (const b of t.boughs) {
        const s = off * b.side / b.long;
        if (s < 0 || s > 1) continue;
        const over = z - b.z - b.gap * 0.55 * (1 - s) ** 2 + (b.long * 0.42 + b.sag) * (0.3 * s + 0.7 * s * s);
        if (over > 0 || over < -6) continue;
        if (Math.random() < 0.4) { f.tree = t; return false; }
        b.load += mass;
        return true;
      }
    }
    return false;
  }
  // A stretch of snow around cell i slides off: long where the wood is thick, short at the tip
  function shed(o, l, i, share) {
    const reach = Math.round((14 + 3.4 * l.holds[i] * rand(0.6, 1.5)) / CELL);
    let a = i, b = i, m = 0;
    while (a > 4 && i - a < reach && l.load[a - 1] > l.holds[a - 1] * 0.3) a--;
    while (b < l.n && b - i < reach && l.load[b + 1] > l.holds[b + 1] * 0.3) b++;
    const parts = [];
    for (let c = a; c <= b; c++) {
      const by = l.load[c] * rand(0.8, 0.98) * share * ease(-1, 2, Math.min(c - a, b - c));
      l.load[c] -= by; l.grip[c] = rand(0.75, 1.3); m += by * CELL; parts.push(c);
    }
    if (m < 15) return;
    l.falls++; l.dip -= Math.min(60, m * 0.035) * (i / l.n); l.log = [...(l.log || []).slice(-199), [Math.round(clock), +(i / l.n).toFixed(2), Math.round(m)]];
    const flung = Math.min(1, l.shake / 2000) * (i / l.n) ** 2;
    drops(m, (s) => { const [x, y] = limbAt(o, l, parts[Math.min(parts.length - 1, s * parts.length | 0)]); return [x + rand(-4, 4), y - l.half[i] * 0.4]; }, airflow * mix(0.12, 0.4, squall.up) + clamp(l.swing * o.way * flung * 0.4, -90, 90), mix(mix(0.12, 0.35, ease(20, 110, Math.abs(airflow))), 0.8, squall.up));
    // A heavy fall jolts the limb, and what was nearly ready farther out comes down too
    if (m > 700) for (let c = b + 6; c <= l.n; c += 10) if (l.load[c] > l.holds[c] * 0.4 && Math.random() < 0.8) l.due.push({ i: c, t: rand(0.15, 0.7) });
  }
  // The cell of the nearest limb, or its snow, that the line from one point to another touches
  function limbUnder(x0, y0, x1, y1, room) {
    const dx = x1 - x0, dy = y1 - y0, long = dx * dx + dy * dy;
    let best = null, least = 0;
    for (const o of oaks) for (const l of o.limbs) for (let i = 4; i <= l.n; i++) {
      const [x, b] = limbAt(o, l, i), y = b - l.load[i] / 2, t = long ? clamp(((x - x0) * dx + (y - y0) * dy) / long, 0, 1) : 0;
      const gap = Math.hypot(x0 + dx * t - x, y0 + dy * t - y) - l.half[i] - l.load[i] / 2 - room;
      if (gap < least) { least = gap; best = { o, l, i }; }
    }
    return best;
  }
  // A passing pointer knocks snow off a limb; the faster it goes, the harder the limb is hit and shaken
  function brushOaks(x0, y0, x1, y1, speed) {
    const hit = speed >= 250 && !gripped && !held && limbUnder(x0, y0, x1, y1, 5);
    if (!hit) return;
    const { o, l, i } = hit, u = i / l.n;
    if (l.load[i] > 2) shed(o, l, i, 1);
    if (clock - l.hitAt < 0.12) return;
    l.hitAt = clock;
    const power = ease(250, 1500, speed), far = Math.hypot(x1 - x0, y1 - y0) || 1, kick = (20 + 560 * power) * (0.25 + 0.75 * u);
    l.dip = clamp(l.dip + kick * (y1 - y0) / far, -600, 600);
    l.swing = clamp(l.swing + kick * 0.5 * o.way * (x1 - x0) / far, -200, 200);
    l.shake = Math.min(6000, l.shake + 5500 * power * (0.4 + 0.6 * u));
  }
  // A limb in the hand follows it, elastic, and the rest of the tree trembles along
  let gripped = null;
  function pull(o, l, dt) {
    const { i, dx, dy } = gripped, u = i / l.n, [x, y] = limbAt(o, l, i), k = 1 - Math.exp(-25 * dt), soft = (v, most) => most * Math.tanh(v / most);
    const sideways = (mouse.x - dx - x) * o.way, down = l.flex + (mouse.y - dy - y) / (u * u), give = 110 * o.k * u ** -0.5;
    const flex = l.flex + (clamp(soft(down, give), -90, 150) - l.flex) * k, sway = l.sway + (soft(l.sway + sideways / (u * u), 28 * o.k) - l.sway) * k;
    const dip = (flex - l.flex) / dt, swing = (sway - l.sway) / dt, jerk = Math.abs(dip - l.dip) + 2 * Math.abs(swing - l.swing);
    for (const other of o.limbs) if (other !== l) { other.dip += clamp((dip - l.dip) * 0.06, -40, 40); other.shake = Math.min(1500, other.shake + jerk * 0.1); }
    o.push -= clamp(sideways * 0.6, -60, 60) * o.k * dt * 8;
    l.shake = Math.min(6000, l.shake + jerk);
    Object.assign(l, { flex, sway, dip, swing });
  }
  // Shaking frees snow in patches, the most toward the tip, where the limb moves farthest
  function rattle(o, l, dt) {
    l.shake *= Math.exp(-1.7 * dt);
    const loose = ease(400, 3200, l.shake);
    if (Math.random() > loose * 14 * dt) return;
    const i = Math.round(mix(4, l.n, Math.sqrt(Math.random())));
    if (l.load[i] > 1 && l.load[i] > l.holds[i] * l.grip[i] * (1 - loose * (0.45 + 0.55 * i / l.n))) shed(o, l, i, mix(0.6, 1, loose));
  }
  function drawOaks(c) {
    const dpr = sharpness();
    const repaint = (art, paint) => {
      const g = art.c.getContext('2d'), { x, y, w } = art;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, art.c.width, art.c.height); g.setTransform(dpr, 0, 0, dpr, -x * dpr, -y * dpr);
      paint(g);
      // It fades out toward the top, like the flakes: the page's own bar would cut it off in a hard line
      const fade = g.createLinearGradient(0, 48, 0, 125);
      fade.addColorStop(0, '#000'); fade.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalCompositeOperation = 'destination-out'; g.fillStyle = fade; g.fillRect(x, y, w, 125 - y); g.globalCompositeOperation = 'source-over';
    };
    const blank = (x, y, w, h) => ({ c: canvas(Math.ceil(w * dpr), Math.ceil(h * dpr)), look, dpr, x, y, w, h, lean: Infinity, flex: 0, load: [] });
    const stale = (art) => !art || art.look !== look || art.dpr !== dpr;
    for (const o of oaks) {
      c.save();
      c.globalAlpha = shown; c.translate(area.x + (o.way > 0 ? 0 : area.w), area.y); c.scale(o.way, 1);
      for (const l of o.limbs) {
        if (stale(l.art)) {
          const rows = l.at.map((p) => p[1]), top = Math.max(0, Math.min(...rows) - 90), left = l.at[l.n][0] - 150;
          l.art = blank(left, top, area.w - left, Math.max(...rows) + 220 - top);
        }
        const { art } = l;
        if (Math.abs(art.flex - l.flex) > 0.6 || Math.abs(art.lean - o.lean) > 0.4 || clock - (art.at || 0) > 0.7 && l.load.some((v, i) => Math.abs(v - art.load[i]) > (v < 2 ? 0.2 : 0.7))) {
          repaint(art, (g) => paintLimb(g, o, l));
          Object.assign(art, { flex: l.flex, lean: o.lean, load: l.load.slice(), at: clock });
        }
        c.drawImage(art.c, art.x, art.y, art.w, art.h);
      }
      const wide = 270 * o.k;
      if (stale(o.trunk)) o.trunk = blank(area.w - wide, 0, wide, area.h);
      if (Math.abs(o.trunk.lean - o.lean) > 0.4) { repaint(o.trunk, (g) => paintTrunk(g, o)); o.trunk.lean = o.lean; }
      c.drawImage(o.trunk.c, o.trunk.x, 0, wide, area.h);
      c.restore();
    }
  }
  // In page columns and rows
  function paintTrunk(g, o) {
    const { k } = o, W = area.w, H = area.h, edge = (t) => { const n = Math.max(1, TRUNK.findIndex((p) => p[0] >= t)), a = TRUNK[n - 1], b = TRUNK[n]; return W - leanAt(o, t * H) - k * (mix(a[1], b[1], ease(a[0], b[0], t)) + 2.5 * Math.sin(t * 61) + 1.6 * Math.sin(t * 143)); };
    g.fillStyle = look.oak[0];
    g.beginPath(); g.moveTo(W + 5, 0);
    for (let y = 0; y <= H + 6; y += 6) g.lineTo(edge(y / H), y);
    g.lineTo(W + 5, H + 6); g.fill();
    g.save(); g.clip();
    const shade = g.createLinearGradient(W - 130 * k, 0, W, 0);
    shade.addColorStop(0, look.oak[1]); shade.addColorStop(1, look.oak[0]);
    g.fillStyle = shade; g.fillRect(W - 270 * k, 0, 270 * k, H);
    // Furrows in the bark follow the trunk's edge
    g.lineCap = 'round';
    for (let n = 0; n < 90; n++) {
      const d = (m) => noise(n * 13 + m, 5 + o.way), from = d(1) * 1.05 - 0.05, off = d(2) ** 1.2 * 150 * k, long = 0.03 + 0.09 * d(3);
      g.strokeStyle = look.oak[n % 3 ? 2 : 1]; g.lineWidth = 1 + 2.2 * d(4); g.beginPath();
      for (let s = 0; s <= 6; s++) { const t = clamp(from + long * s / 6, 0, 1.01); g.lineTo(edge(t) + 5 + off * (1 - 0.25 * t) + 3 * Math.sin(s * 1.4 + n), t * H); }
      g.stroke();
    }
    g.restore();
  }
  function paintLimb(g, o, l) {
    const P = (i) => limbPoint(o, l, i), up = (i) => { const [a, b] = [P(Math.max(0, i - 1)), P(Math.min(l.n, i + 1))], q = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / q, -(b[0] - a[0]) / q]; };
    g.lineCap = g.lineJoin = 'round';
    // Bare twigs, forking twice, with a line of snow on top
    const twig = (x, y, turn, long, wide, seed, deep, snow) => {
      const bend = 0.35 * Math.sin(seed * 3), x1 = x - Math.cos(turn + bend) * long * 0.5, y1 = y + Math.sin(turn + bend) * long * 0.5, x2 = x - Math.cos(turn) * long, y2 = y + Math.sin(turn) * long + long * 0.08;
      const line = (color, w, drop) => { g.strokeStyle = color; g.lineWidth = w; g.beginPath(); g.moveTo(x, y - drop); g.quadraticCurveTo(x1, y1 - drop, x2, y2 - drop * 0.6); g.stroke(); };
      line(look.oak[1], wide, 0);
      if (snow > 0.15) line(look.limb, Math.min(wide * 0.9, 2.6) * snow, wide * 0.4 + 0.6);
      if (deep) for (const [s, a] of [[0.45, 0.6], [0.72, -0.55], [0.95, 0.35]]) { const q = 1 - s; twig(q * q * x + 2 * q * s * x1 + s * s * x2, q * q * y + 2 * q * s * y1 + s * s * y2, turn + a * (0.8 + 0.4 * Math.sin(seed + s * 9)), long * (0.62 - 0.25 * s), wide * 0.6, seed + s * 7, deep - 1, snow); }
    };
    for (const t of l.twigs) { const [x, y] = P(t.i); twig(x, y, t.turn, t.long, t.wide, t.seed, 2, clamp(l.load[t.i] / l.holds[t.i], 0, 1)); }
    const edge = (side) => { const out = []; for (let i = 0; i <= l.n; i++) { const [x, y] = P(i), [a, b] = up(i), s = -Math.sign(b) || 1; out.push([x + a * s * l.half[i] * side, y + b * s * l.half[i] * side]); } return out; };
    const top = edge(1), low = edge(-1);
    g.fillStyle = look.oak[1]; g.beginPath(); for (const p of top) g.lineTo(...p); for (const p of [...low].reverse()) g.lineTo(...p); g.closePath(); g.fill();
    g.save(); g.clip();
    // Darker underside and furrows along the limb
    g.strokeStyle = look.oak[0]; for (let i = 0; i < l.n; i++) { g.lineWidth = l.half[i] * 0.95; g.beginPath(); g.moveTo(...low[i]); g.lineTo(...low[i + 1]); g.stroke(); }
    for (let n = 0; n < l.n / 3; n++) {
      const d = (m) => noise(n * 17 + m, l.seed + 1), from = d(1) * l.n | 0, s = d(2) * 1.7 - 0.85;
      g.strokeStyle = look.oak[2]; g.lineWidth = 0.8 + 1.4 * d(3); g.beginPath();
      for (let i = from; i <= Math.min(l.n, from + 3 + 9 * d(4)); i++) g.lineTo(mix(low[i][0], top[i][0], (s + 1) / 2), mix(low[i][1], top[i][1], (s + 1) / 2));
      g.stroke();
    }
    g.restore();
    // The ridge of snow, bulging a little over the wood
    const deep = (i) => { let s = 0; for (let c = -2; c <= 2; c++) s += l.load[clamp(i + c, 0, l.n)]; return mix(l.load[clamp(i, 0, l.n)], s / 5, clamp(s / 15, 0, 1)); };
    const ridge = (drop, color) => {
      let a = -1;
      g.fillStyle = color;
      for (let i = 0; i <= l.n + 1; i++) {
        const snowy = i <= l.n && deep(i) > 0.25;
        if (snowy && a < 0) a = Math.max(0, i - 1);
        if (snowy || a < 0) continue;
        // One cell more on each side: single flakes are small lumps
        const b = Math.min(l.n, i);
        g.beginPath();
        for (let c = a; c <= b; c++) g.lineTo(top[c][0], top[c][1] - deep(c) * (0.96 + 0.08 * Math.sin(c * 0.8 + l.seed)));
        for (let c = b; c >= a; c--) { const h = Math.min(l.half[c] * 0.7, deep(c) * 0.3) * drop; g.lineTo(top[c][0], top[c][1] + h * (0.75 + 0.35 * Math.sin(c * 0.9 + l.seed * 3) + 0.2 * Math.sin(c * 0.37))); }
        g.closePath(); g.fill();
        a = -1;
      }
    };
    ridge(1.35, look.frost); ridge(1, look.limb);
  }

  // ---- sweeping with the pointer

  // What the hand is doing: 'down', 'up' or 'side' (clearly level), for how many px, and whether fast enough to throw
  const stroke = { vx: 0, vy: 0, kind: '', length: 0, fast: false };
  function follow(dx, dy, dt) {
    const k = Math.min(1, 20 * dt), s = stroke;
    s.vx += (dx / dt - s.vx) * k; s.vy += (dy / dt - s.vy) * k;
    const kind = Math.abs(s.vx) > Math.abs(s.vy) * 2.2 ? 'side' : s.vy > 0 ? 'down' : 'up';
    if (kind !== s.kind) { s.kind = kind; s.length = 0; }
    s.length += Math.hypot(dx, dy);
    s.fast = Math.hypot(s.vx, s.vy) > prefs.throwSpeed;
  }
  // Lying snow: packed from above, thrown by fast moves, pushed along by a held ball; all of it lands again
  function plow(layer, x0, y0, x1, y1, radius) {
    const boxed = layer === drift, ox = boxed ? box.x : area.x, base = boxed ? box.y : floorY(), strong = stroke.fast, side = stroke.kind === 'side';
    if (side && !strong && !held) return;
    const { out, packed } = layer.plow(x0 - ox, base - y0, x1 - ox, base - y1, strong ? Math.max(28, radius) : radius,
      stroke.kind === 'up' && strong && stroke.length > 30 ? 1 : 0, side && stroke.length > 14 ? 1 : 0, strong);
    if (!out.size) return;
    const cols = [...out.keys()], vx = clamp((mouse.vx || 0) * 0.6, -650, 650), vy = clamp((mouse.vy || 0) * 0.8, -800, 0);
    let left = layer.spare || 0;
    for (const v of out.values()) left += v;
    const all = left;
    layer.spare = 0;
    if (!strong) { shovel(layer, x1 - ox, Math.sign(stroke.vx), left, radius); return; }
    const wide = stroke.kind === 'up' ? 130 : 40;
    const send = (m, slow) => {
      const i = cols[Math.random() * cols.length | 0], push = rand(0.55, 1.1) * slow;
      left -= m;
      const p = piece(ox + i, base - layer.h[i] - rand(0, Math.min(out.get(i), 90)) - 2, vx * push + rand(-1, 1) * wide, vy * push - Math.abs(vx) * rand(0.05, 0.3) - rand(10, 60), m);
      if (boxed) p.own = true; else p.free = true;
      crumbs.push(p);
    };
    // Mostly chunks, larger where the snow was packed; the rest is bits
    for (const bits = left * (0.45 - 0.25 * packed); left - bits > 130 && crumbs.length - blownNow < CFG.maxCrumbs;) send(Math.min(left - bits, Math.PI * rand(6.5, 13 + 9 * packed) ** 2), 0.85);
    const bulk = Math.max(1, left / 28 / 45);
    while (left > 8 && crumbs.length - blownNow < CFG.maxCrumbs) send(Math.min(left, (8 + 60 * Math.random() ** 2) * bulk), 1);
    // Too little for a lump waits for the next move; too much for the air stays where it was
    if (left > 8) for (const [i, v] of out) layer.h[i] += v * left / all; else layer.spare = left;
  }
  // A held ball piles the snow up in front; what gets too high spills back over
  function shovel(layer, x, way, mass, radius) {
    for (let left = mass; left > 0;) {
      const part = left < 40 ? left : Math.min(left, rand(40, 420));
      left -= part;
      let c = x + way * (radius + rand(6, 30));
      if (layer === drift && !drift.has(c)) {
        // Over the end of the box
        const p = piece(c < 0 ? box.x - rand(2, 8) : box.x + box.w + rand(2, 8), box.y - rand(0, 10), way * rand(15, 70), 0, part);
        p.own = true; crumbs.push(p);
        continue;
      }
      c = clamp(c, 0, layer.w - 1);
      if (layer.at(c) > layer.mean(x, 110) + 22) c = x - way * (radius + rand(4, 40));
      c = clamp(c, 0, layer.w - 1);
      if (layer === drift) lay(drift, c, part); else settleAt(c, part);
    }
  }

  // A slow level stroke is one thing from start to end (`push`): across the top of the snow it rolls a ball, lower down it is a bulldozer
  function sweep(x0, y0, x1, y1) {
    if (gripped) return;
    if (held) {
      push = null;
      for (const layer of [drift, ground]) plow(layer, x0, y0, x1, y1, Math.max(20, held.r));
      return;
    }
    const s = stroke;
    if (push && (s.vx * push.way < -40 || (push.kind === 'dozer' && (s.fast || (s.kind === 'down' && s.length > 30) || !inSnow(push.layer, x1, y1, push.way))))) endPush();
    // A ball ahead at the pointer's height: the hand is after it, and the heap would roll it away
    if (push?.kind === 'dozer' && balls.some((b) => !b.on && Math.abs(y1 - b.y) < b.r + 6 && (b.x - x1) * push.way > 0 && (b.x - x1) * push.way < b.r + 140)) { const { way } = push; endPush(); push = { kind: 'ball', way }; }
    if (s.kind === 'side' && s.length > 8) startRolling(x0, x1, y1, Math.sign(s.vx));
    if (!push && s.kind === 'side' && s.length > 14 && !s.fast) startPush(x1, y1, Math.sign(s.vx));
    if (!push) for (const layer of [drift, ground]) plow(layer, x0, y0, x1, y1, 20);
    else if (push.kind === 'dozer') doze(x1, y1);
  }
  const placeOf = (layer) => (layer === drift ? [box.x, box.y] : [area.x, floorY()]);
  function inSnow(layer, x, y, way) {
    const [ox, base] = placeOf(layer), col = x - ox, z = base - y;
    return col > -12 && col < layer.w + 12 && z > (layer === drift ? -9 : -30) && z < layer.near(col + way * 20, 24) + 14;
  }
  function startPush(x, y, way) {
    // Near a ball the hand is after the ball
    if (balls.some((b) => Math.abs(y - b.y) < b.r + 14 && (b.x - x) * way > -b.r - 12 && (b.x - x) * way < b.r + (y > b.y - b.r ? 140 : 60))) return;
    for (const layer of [drift, ground]) {
      const [ox, base] = placeOf(layer), col = x - ox, z = base - y, deep = layer.mean(clamp(col + way * 12, 0, layer.w - 1), 14);
      if (!layer.has(col) || deep < 1.5 || z > deep + 14 || z < (layer === drift ? -8 : -30)) continue;
      if (z < deep * 2 / 3) { const near = way > 0 ? 0 : layer.w - 1; push = { kind: 'dozer', layer, way, x: Math.abs(col - near) < 60 ? near - way * LEAD : col, seed: rand(0, 99) }; return; }
      if (mouse.speed > CFG.gatherSpeed) return;
      // The first clump: what a thin scrape gives
      let got = 0;
      for (let i = Math.max(0, col - 8 | 0); i <= Math.min(layer.w - 1, col + 8); i++) got += layer.lift(i, 1.7 * rand(0.7, 1.3));
      if (got < 10) { layer.spare = (layer.spare || 0) + got; return; }
      const b = newBall(x, 0, got * PACKED);
      b.y = base - bedUnder(layer, col, b.r) - b.r; b.vx = way * mouse.speed; b.rest = true;
      layer.hot = performance.now();
      pushed = b; push = { kind: 'ball', layer, way, made: b };
      return;
    }
  }
  // How far short of a ball's centre the pointer gets before it pushes; past the centre of a small one, or it could not be picked up
  const contact = (b) => (push?.made === b ? 0.3 * b.r : Math.min(0.15 * b.r, b.r - 14));
  function startRolling(x0, x1, y, way) {
    // A hand that slow is taking aim, not pushing
    if (pushed || push?.kind === 'dozer' || mouse.speed < 60) return;
    const b = balls.find((o) => o !== push?.left && !o.on && !carries(o) && o.rest && y > o.y - o.r - 4 && y < o.y + o.r + 12 && (o.x - x0) * way > contact(o) - 10 && (o.x - x1) * way < contact(o));
    if (b) { pushed = b; push = { kind: 'ball', way }; }
  }
  function stillPushing() {
    const b = pushed, { way } = push || {};
    if (!way || !balls.includes(b) || carries(b)) return false;
    // A new little ball must not knock over the one the hand is going for
    if (push.made === b && balls.some((o) => o !== b && Math.abs(mouse.y - o.y) < o.r + 14 && (o.x - b.x) * way > 0 && (o.x - b.x) * way < o.r + b.r + 45)) { b.vx *= 0.1; push.left = b; return false; }
    return Math.abs(mouse.y - b.y) < b.r + 60 && Math.abs((b.x - mouse.x) * way - contact(b)) < b.r + 40;
  }
  function endPush() { letRoll(); if (push?.over) drift.spare = (drift.spare || 0) + push.over; push = null; }
  // The hand leaves the ball; a clump too small to be one falls apart
  function letRoll() {
    const b = pushed;
    pushed = null;
    if (!b || push?.made !== b || b.r > 5 || !balls.includes(b)) return;
    const [ox] = placeOf(push.layer), m = undo(b);
    if (push.layer === drift) lay(drift, b.x - ox, m); else settleAt(b.x - ox, m);
  }

  // The bulldozer: clears down to the pointer's level, a little uneven, and heaps the snow up ahead; the heap spreads forward as it grows
  const LEAD = 6, REAR = 3.5, FACE = 0.48;
  function doze(x, y) {
    const { layer, way, seed } = push, [ox, base] = placeOf(layer), { h, w } = layer, to = x - ox + way * LEAD, z = Math.max(0, base - y);
    const level = (i) => z + 2 * noise(i / 9, seed) + noise(i / 2.5, seed + 1), rough = (i) => 12 * noise(i / 15, seed + 2) + 5 * noise(i / 5, seed + 3) - 8;
    const back = (i, d) => (d <= 0 ? 0 : d * REAR + Math.min(1, d / 8) * (14 * noise(i / 6, seed + 4) - 7)), fall = (d) => (d < 50 ? d * d * FACE / 100 : (d - 25) * FACE);
    const far = (to - push.x) * way;
    if (far <= 0) return;
    const n = Math.ceil(far / 6), step = far / n;
    for (let s = 1; s <= n; s++) {
      const blade = push.x + way * step * s;
      let load = layer.spare || 0;
      for (let d = -Math.ceil(step); d < 120; d++) {
        const i = Math.round(blade + way * d);
        if (i >= 0 && i < w) load += layer.lift(i, h[i] - level(i) - back(i, d));
      }
      layer.spare = 0;
      if (load < 1) { layer.spare = load; continue; }
      // `high`: where the heap's face would start, so that it holds exactly this snow. Past the end of the layer there is nothing to lie on
      const reach = 40 + Math.ceil(Math.sqrt(load) * 4 + layer.near(blade + way * 60, 90) * 2), rear = new Float64Array(reach), face = new Float64Array(reach), under = new Float64Array(reach);
      for (let d = 0; d < reach; d++) { const i = Math.round(blade + way * d); rear[d] = level(i) + back(i, d); face[d] = rough(i) - fall(d); under[d] = i >= 0 && i < w ? h[i] : layer === drift ? 0 : h[clamp(i, 0, w - 1)]; }
      // The lower of the two, rounded where they meet
      const top = (d, high) => { const a = rear[d], b = high + face[d], e = Math.max(0, 1 - Math.abs(a - b) / 24); return Math.min(a, b) - 6 * e * e * Math.min(1, d / 8); };
      let lo = 0, hi = 3000;
      for (let k = 0; k < 26; k++) {
        const mid = (lo + hi) / 2;
        let sum = 0;
        for (let d = 0; d < reach; d++) sum += Math.max(0, top(d, mid) - under[d]);
        if (sum > load) hi = mid; else lo = mid;
      }
      let over = 0;
      for (let d = 0; d < reach; d++) {
        const i = Math.round(blade + way * d), by = Math.max(0, top(d, lo) - under[d]);
        load -= by;
        if (i >= 0 && i < w) h[i] += by; else over += by;
      }
      layer.spare = Math.max(0, load);
      if (layer === drift) spill(over, way);
    }
    push.x = to;
    layer.hot = performance.now();
    for (const b of balls) if (!b.on && !carries(b) && b.rest && Math.abs(b.y - y) < b.r + 40 && Math.abs(b.x - x) < b.r + 12 && (b.x - x) * way < contact(b)) b.vx = way * Math.min(500, mouse.speed);
  }
  // Snow pushed over an end of the box falls off in clods
  function spill(mass, way) {
    push.over = (push.over || 0) + mass;
    while (push.over > 60) {
      const m = Math.min(push.over, rand(50, 380) * (crumbs.length > 300 ? 4 : 1)), edge = way > 0 ? drift.w - 1 : 0;
      push.over -= m;
      const p = piece(box.x + edge + way * rand(4, 14), box.y - rand(0, 0.7) * drift.near(edge, 6), way * rand(20, 90), rand(0, 40), m);
      p.own = true; crumbs.push(p);
    }
  }

  // ---- snowballs and snowmen

  // Snowballs grow without a limit, except the window: a ball wider than this has nowhere to go. A big held one picks up more per px
  const canGrow = (b) => b.r < 0.3 * Math.min(area.w, area.h);
  const wide = (b) => (canGrow(b) ? Math.max(1, b.r / 32) : 0);
  const carries = (b) => balls.some((o) => o.on === b);
  function newBall(x, y, mass) {
    const b = { x, y, vx: 0, vy: 0, mass, r: radiusOf(mass), angle: Math.random() * 6, on: null, lean: 0, spin: 0, face: 0, scarf: false, gx: 0, gy: 0, hello: 0, waves: 1, hand: { side: 1, hold: 0, x: 0, y: 0 }, rest: false, seed: Math.random() * 99 };
    balls.push(b);
    if (balls.length > CFG.maxBalls) burst(balls.find((o) => o !== b && !o.face) || balls[0]);
    return b;
  }
  // Takes a ball off the page; returns the snow in it. A ball is packed: all of it loose would be more than one saw
  function undo(b) {
    if (b === held) held = null;
    if (b === pushed) pushed = null;
    balls = balls.filter((o) => o !== b);
    for (const o of balls) if (o.on === b) o.on = null;
    return b.mass / 1.6;
  }
  function burst(b) {
    const all = undo(b);
    let left = all;
    // It falls apart into chunks you can see, which stay lying as lumps where they land
    for (let n = 0; n < 24 && left > all * 0.25; n++) {
      const m = Math.min(left, rand(0.04, 0.13) * all), a = rand(0, 7), d = b.r * Math.sqrt(Math.random()) * 0.8;
      left -= m;
      crumbs.push(piece(b.x + Math.cos(a) * d, b.y + Math.sin(a) * d, b.vx * 0.4 + Math.cos(a) * d + rand(-60, 60), -rand(20, 160), m));
    }
    spray(left, b.x, b.y, b.vx * 0.4, -120, b.r * 0.8, 150);
  }
  // A ball that hits lying snow packs what is under it and stays there as a flattened, broken lump; some bits fly off
  function smash(b, layer, ox) {
    const all = undo(b), x = clamp(b.x - ox, 0, layer.w - 1), { r } = b, on = x + clamp(b.vx * 0.04, -r, r);
    const put = (at, m, wide) => { if (layer === drift) onBox(ox + at, m, wide); else settleAt(at, m, wide); };
    layer.press(x, layer.at(x) + r * 0.65, r);
    let bits = all;
    // Its middle in one piece, the rest cracked into lumps on and beside it
    for (const [share, from, to, wide] of [[0.34, -0.1, 0.1, 2], [0.12, -0.8, -0.4, 0.9], [0.12, 0.4, 0.8, 0.9], [0.08, -0.4, 0.4, 0.8], [0.07, -1.3, -0.9, 0.6], [0.07, 0.9, 1.3, 0.6]]) { const m = all * share * rand(0.7, 1.2); bits -= m; put(on + r * rand(from, to), m, r * wide * rand(0.85, 1.2)); }
    for (let n = 0, left = Math.max(0, bits); left > 1 && n < 14; n++) {
      const m = n === 13 ? left : Math.min(left, all * rand(0.01, 0.045)), side = Math.random() < 0.5 ? -1 : 1;
      left -= m;
      crumbs.push(piece(b.x + side * r * rand(0.6, 1.1), b.y + r * rand(0, 0.5), b.vx * 0.3 + side * rand(30, 190), -rand(20, 170), m));
    }
    layer.hot = performance.now();
  }
  function stackOf(b) {
    while (b.on) b = b.on;
    const out = [b];
    for (let up; (up = balls.find((o) => o.on === out[out.length - 1])) && out.length < 9;) out.push(up);
    return out;
  }

  function snowUnder(x, y) {
    const a = overBox(x) ? drift.near(x - box.x, 32) : 0, b = x > area.x && x < area.x + area.w ? ground.near(x - area.x, 32) : 0;
    if (a > 1.5 && y > box.y - a - 7 && y < box.y + 7) return drift;
    if (b > 1.5 && y > floorY() - b - 7) return ground;
    return null;
  }
  const ballUnder = (x, y) => balls.filter((b) => Math.hypot(b.x - x, b.y - y) < b.r + 4).sort((a, b) => a.y - b.y)[0];

  function grab(x, y, inBox) {
    let b = ballUnder(x, y);
    const limb = !b && !inBox && limbUnder(x, y, x, y, 6);
    if (limb) {
      const [a, c] = limbAt(limb.o, limb.l, limb.i);
      gripped = Object.assign(limb, { dx: x - a, dy: y - c });
      document.documentElement.style.cursor = 'grabbing';
      return true;
    }
    if (!b) {
      const layer = snowUnder(x, y);
      if (!layer) return false;
      const c = x - (layer === drift ? box.x : area.x), got = layer.take(c, 34, 7, 0.7);
      layer.hot = performance.now();
      b = newBall(x, y, clamp(got, massOf(6.5), massOf(9)));
    }
    b.on = null;
    held = b;
    pushed = null;
    document.documentElement.style.cursor = 'grabbing';
    return true;
  }
  function drop() {
    if (!held && !gripped) return;
    if (gripped) { const { l } = gripped; l.dip = clamp(l.dip, -300, 300); l.swing = clamp(l.swing, -150, 150); }
    held = gripped = null;
    document.documentElement.style.cursor = '';
  }

  // Land on a layer, roll, and pick snow up
  function touchLayer(b, layer, ox, baseY, py, dx, dt, was) {
    const inset = b.r - Math.min(3, b.r * 0.2), bottom = b.y + inset;
    let deep = layer.at(clamp(b.x - ox, 0, layer.w - 1));
    if (b === held) {
      const roll = Math.abs(dx), snow = layer.near(b.x - ox, b.r + 34);
      if (roll > 0.02 && baseY - bottom < snow - 4) b.mass += roll * Math.min(5, snow * 0.25) * wide(b);
      if (bottom > baseY) { b.y = baseY - inset; b.vy = Math.min(0, b.vy); }
      return false;
    }
    // It rides on the snow, up and down whatever is there
    const at = b.x - ox, reach = Math.max(b.r, 12), bed = deep = bedUnder(layer, at, b.r);
    deep = Math.min(deep, Math.max(0, baseY - py - inset) + Math.abs(dx) * 1.2 + 3 * dt);
    const gap = baseY - deep - bottom;
    if (gap > 0 && !(was && b.vy < 200 && gap < Math.abs(dx) * 1.6 + 0.5)) return false;
    if (b.vy > BREAK_SPEED) { smash(b, layer, ox); return true; }
    b.y = baseY - deep - inset;
    b.vy = Math.min(0, b.vy);
    b.rest = true;
    // Too steep a wall stops it
    if (dx && bedUnder(layer, at + Math.sign(dx) * reach, b.r / 2) - bed > reach * (b === pushed ? 1.75 : 1)) { b.x -= dx; b.vx *= -0.1; return false; }
    // It takes a layer a fifth of its radius deep off the snow it has rolled over, and weighs that much more
    if (Math.abs(b.vx) > 12 && canGrow(b)) {
      const from = Math.floor(at - dx), to = Math.floor(at), way = Math.sign(to - from);
      let got = 0;
      for (let i = from; i !== to; i += way) if (layer.has(i)) got += layer.lift(i, b.r / 5 * (0.7 + 0.6 * noise(i / 5, b.seed)));
      if (got) { b.mass += got * PACKED; layer.hot = performance.now(); }
    }
    const slope = (bedUnder(layer, at + reach * 0.7, b.r / 2) - bedUnder(layer, at - reach * 0.7, b.r / 2)) / (reach * 1.4), still = Math.abs(slope) < 0.35;
    if (!carries(b) && (!still || Math.abs(b.vx) > 5)) b.vx -= clamp(slope, -1, 1) * GRAVITY * 0.4 * dt;
    if (b !== pushed) { b.vx *= Math.exp(-2.6 * dt); if (still && Math.abs(b.vx) < 5) b.vx = 0; }
    return false;
  }
  // Height of the snow that carries a ball of radius r
  function bedUnder(layer, x, r) {
    const half = Math.max(3, r * 0.6), by = Math.max(1, half / 6);
    let sum = 0, n = 0;
    for (let d = -half; d <= half; d += by) { sum += layer.h[clamp(x + d, 0, layer.w - 1) | 0]; n++; }
    return sum / n;
  }

  function moveBall(b, dt) {
    const px = b.x, py = b.y, was = b.rest;
    b.rest = false;
    if (b === held) {
      const k = 1700 / (1 + Math.min(b.mass, 9000) / 900), damp = 1.7 * Math.sqrt(k);
      b.vx += ((mouse.x - b.x) * k - b.vx * damp) * dt;
      b.vy += ((mouse.y - b.y) * k - b.vy * damp) * dt;
    } else {
      const pull = b === pushed && push ? contact(b) - (b.x - mouse.x) * push.way : 0;
      if (pull > 0) {
        const k = 1500 / (1 + Math.min(b.mass, 9000) / 1500);
        b.vx += (push.way * pull * k - (b.vx - push.way * mouse.speed) * 1.8 * Math.sqrt(k)) * dt;
      } else if (b === pushed && push && b.vx * push.way > mouse.speed) b.vx -= (b.vx - push.way * mouse.speed) * 8 * dt;
      else b.vx -= b.vx * 0.5 * dt;
      b.vy += GRAVITY * dt;
    }
    b.x += b.vx * dt; b.y += b.vy * dt;
    const dx = b.x - px;
    if (overBox(b.x) && py < box.y + 4) { if (touchLayer(b, drift, box.x, lip(clamp(b.x - box.x, 0, drift.w - 1)), py, dx, dt, was)) return; }
    else if (b.x > box.x - b.r && b.x < box.x + box.w + b.r && b.y > box.y - b.r && b.y < box.y + box.h + b.r && b !== held) {
      const gapL = b.x - (box.x - b.r), gapR = box.x + box.w + b.r - b.x, gapB = box.y + box.h + b.r - b.y;
      const least = Math.min(gapL, gapR, gapB);
      if (least === gapB) { b.y += gapB; b.vy = Math.abs(b.vy) * 0.2; } else if (least === gapL) { b.x -= gapL; b.vx = -Math.abs(b.vx) * 0.3; } else { b.x += gapR; b.vx = Math.abs(b.vx) * 0.3; }
    }
    if (touchLayer(b, ground, area.x, floorY(), py, dx, dt, was)) return;
    if (b !== held) {
      const l = area.x + b.r, r = area.x + area.w - b.r;
      if (b.x < l || b.x > r) { if (Math.abs(b.vx) > 470) { burst(b); return; } b.x = clamp(b.x, l, r); b.vx *= -0.35; }
    }
    b.angle += (b.x - px) / Math.max(b.r, 6) * (b.rest ? 1 : 0.15);
    b.r = radiusOf(b.mass);
  }

  // Stack balls that settle on each other, push the rest apart
  function meetBalls(dt) {
    for (const a of [...balls]) for (const b of [...balls]) {
      if (a === b || a.on === b || b.on === a || !balls.includes(a) || !balls.includes(b) || a.y > b.y) continue;
      const dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy) || 0.01, near = (a.r + b.r) * NEST;
      if (d >= near) continue;
      const speed = Math.hypot(a.vx - b.vx, a.vy - b.vy);
      if (a !== held && b !== held && speed > BREAK_SPEED) { burst(a); burst(b); continue; }
      if (a !== held && b !== held && !a.on && !carries(b) && (b.rest || b.on) && -dy > d * 0.55) {
        a.on = b; a.lean = Math.atan2(dx, -dy); a.spin = 0; a.vx = a.vy = 0;
        continue;
      }
      if (a.on || b.on) continue;
      const [big, small] = a.mass > b.mass ? [a, b] : [b, a];
      if (big.mass > small.mass * 3 && small !== held && !carries(small) && !carries(big) && Math.abs(big.vx) > 20 && Math.abs(dy) < big.r) {
        big.mass += small.mass;
        if (small === pushed) pushed = big;
        balls = balls.filter((o) => o !== small);
        continue;
      }
      const total = a.mass + b.mass, push = near - d, nx = dx / d, ny = dy / d;
      const ka = b === held ? 1 : a === held ? 0 : b.mass / total;
      a.x += nx * push * ka; a.y += ny * push * ka;
      b.x -= nx * push * (1 - ka); b.y -= Math.min(0, ny * push * (1 - ka));
      const hit = (a.vx - b.vx) * nx;
      if (hit < 0) { a.vx -= hit * nx * ka; b.vx += hit * nx * (1 - ka); }
    }
    for (const b of balls.filter((o) => o.on).sort((p, q) => q.y - p.y)) {
      if (!balls.includes(b.on)) { b.on = null; continue; }
      if (b.on === held && Math.hypot(held.vx, held.vy) > 1100) { b.on = null; b.vx = held.vx * 0.4; continue; }
      b.spin += (-b.lean * 170 - b.spin * 9 - clamp(b.on.vx / 900, -0.4, 0.4) * 60) * dt;
      b.lean = clamp(b.lean + b.spin * dt, -0.6, 0.6);
      const reach = (b.r + b.on.r) * 0.84;
      b.x = b.on.x + Math.sin(b.lean) * reach; b.y = b.on.y - Math.cos(b.lean) * reach;
      b.vx = b.on.vx; b.vy = 0;
    }
  }

  function stepBalls(dt) {
    const n = Math.max(1, Math.ceil(dt * 240));
    for (let s = 0; s < n; s++) {
      for (const b of [...balls]) if (!b.on && balls.includes(b)) moveBall(b, dt / n);
      meetBalls(dt / n);
    }
    for (const b of [...balls]) {
      if (!balls.includes(b)) continue;
      const stack = stackOf(b), top = b.on && !carries(b);
      if (stack.length > 3 || (b.on && b.r > b.on.r * 1.25)) { for (const o of stack) burst(o); continue; }
      if (top && (b.face || stack[0].r >= HEAD_MIN_BASE)) {
        b.face += dt;
        b.scarf = stack.length > 2;
        if (b.mass < b.on.mass * 0.45) b.mass += (b.on.mass * 0.45 - b.mass) * Math.min(1, 7 * dt);
        b.r = radiusOf(b.mass);
        b.gx += (clamp((mouse.x - b.x) / 60, -1, 1) - b.gx) * Math.min(1, 9 * dt);
        b.gy += (clamp((mouse.y - b.y) / 70, -1, 1) - b.gy) * Math.min(1, 9 * dt);
        greetMouse(b, dt);
      } else { b.face = b.hello = b.hand.hold = 0; }
    }
  }
  // Where an arm starts and how long it is
  const shoulder = (b, side) => [b.on.x + side * b.on.r * 0.86, b.on.y - b.on.r * 0.22, 5 + b.on.r * 0.36];
  const WAVE = 1.9;
  // The snowman waves while the mouse is near, and takes hold of it where an arm can reach
  function greetMouse(b, dt) {
    const h = b.hand, there = !mouse.away && !held && b.face > 2.2, side = mouse.x < b.on.x ? -1 : 1;
    const inReach = (s, k) => { const [x, y, len] = shoulder(b, s); return (mouse.x - x) * s > -3 && Math.hypot(mouse.x - x, mouse.y - y) < (len * 1.8 + 12) * k; };
    const holds = there && (h.hold > 0.05 && inReach(h.side, 1.15) || inReach(side, 1));
    if (holds && !(h.hold > 0.05 && inReach(h.side, 1.15))) {
      if (h.side !== side || h.hold < 0.05) { const [x, y, len] = shoulder(b, side); h.side = side; h.x = x + side * Math.cos(0.55) * len; h.y = y - Math.sin(0.55) * len; h.hold = 0; }
    }
    h.hold = clamp(h.hold + (holds ? 7 : -4) * dt, 0, 1);
    if (holds) { const k = Math.min(1, 25 * dt); h.x += (mouse.x - h.x) * k; h.y += (mouse.y - h.y) * k; }
    // One wave, a pause, and again; a wave once begun is finished
    const near = there && Math.hypot(mouse.x - b.x, mouse.y - b.on.y) < 170 + b.on.r && performance.now() - lastInput < 8000;
    if (b.hello > 0 || (near && !holds)) {
      if (!b.hello) b.waves = side;
      b.hello += dt;
      if (b.hello > WAVE + 2.5 || (b.hello > WAVE && !near)) b.hello = 0;
    }
  }

  // ---- drawing snow

  // How each shadow edge runs down from its crest: [place 0..1, slant, bulge px, depth of the bulge px]
  const FOLDS = { drift: [[0, 1.25, 14, 10]], ground: [[0.03, 0.05, 56, 52], [0.3, 2, 48, 16], [0.78, 1.8, 20, 18], [0.97, 0.05, -20, 36]] };
  function foldAt(list, t) {
    const n = list.findIndex((f) => f[0] >= t);
    if (n <= 0) return list[n < 0 ? list.length - 1 : 0];
    const a = list[n - 1], b = list[n], k = ease(a[0], b[0], t);
    return a.map((v, i) => mix(v, b[i], k));
  }
  const BULGE = Float32Array.from({ length: 256 }, (_, i) => Math.exp(-((i / 32 - 1) ** 2) * 1.3));

  // Speckled shading: windward faces stay bright, a shadow starts at each crest and fades with distance
  function shading(layer) {
    const now = performance.now(), { w, h, art: old } = layer;
    if (old && old.w === w && now - old.at < (now - (layer.hot || 0) < 600 ? 33 : 250)) return old;
    const high = Math.ceil(layer.peak()), fits = old && old.w === w && old.base >= high;
    const add = new Float64Array(w + 1), shadow = new Float32Array(w), strength = ease(4, 26, high);
    for (let i = 0; i < w; i++) add[i + 1] = add[i] + h[i];
    const soft = (i) => { const a = clamp(i - 12, 0, w - 1), b = clamp(i + 13, a + 1, w); return (add[b] - add[a]) / (b - a); };
    let s = 0, fresh = 0;
    for (let i = 0; i < w; i++) {
      const was = s, fall = (soft(i - 6) - soft(i + 6)) / 12;
      s += fall > 0.02 ? (1 - s) * Math.min(1, fall / 0.1) * 0.24 : -s * (fall < -0.05 ? 0.018 : 0.012);
      fresh = fresh * 0.968 + Math.max(0, s - was);
      shadow[i] = (0.53 * s + 0.37 * fresh) * strength * ease(1, 20, soft(i));
    }
    const art = fits ? old : { w, c: canvas(w, high + 54), base: high + 40, look, h: new Float64Array(w), shadow: new Float32Array(w) };
    art.at = now;
    let from = fits ? w : 0, to = fits ? -1 : w - 1;
    if (fits) for (let i = 0; i < w; i++) if (Math.abs(h[i] - art.h[i]) > 0.6 || Math.abs(shadow[i] - art.shadow[i]) > 0.04) { if (from > i) from = i; to = i; }
    if (to < from) return art;
    const H = art.c.height, slant = Float32Array.from({ length: H }, (_, d) => d * d / (d + 14)), folds = layer === drift ? FOLDS.drift : FOLDS.ground;
    // Only as far as a fold can carry a shadow from a changed column
    let left = 0, right = 0;
    for (let i = 0; i < w; i += 16) { const [, k, bulge] = foldAt(folds, i / w); left = Math.max(left, k * slant[Math.min(H - 1, Math.ceil(h[i]) + 14)] - Math.min(0, bulge)); right = Math.max(right, bulge); }
    from = Math.max(0, Math.floor(from - left - 2)); to = Math.min(w - 1, Math.ceil(to + right + 2));
    for (let i = from; i <= to; i++) { art.h[i] = h[i]; art.shadow[i] = shadow[i]; }
    const wide = to - from + 1, g = art.c.getContext('2d'), img = g.createImageData(wide, H), px = new Uint32Array(img.data.buffer);
    const ink = look.ink[0] | look.ink[1] << 8 | look.ink[2] << 16, full = 255 * look.inkA, foot = new Float32Array(H);
    for (let y = 0; y < H; y++) { const up = art.base - y; foot[y] = up < 16 ? 0.16 * (1 - up / 16) * strength : 0; }
    const rim = Float32Array.from({ length: H }, (_, d) => look.rim * strength * (Math.exp(-d / 4) + 0.2));
    for (let x = from; x <= to; x++) {
      if (h[x] < 2) continue;
      const top = Math.max(0, Math.floor(art.base - h[x])), [, k, bulge, at] = foldAt(folds, x / w);
      for (let y = top; y < H; y++) {
        const d = y - top, i = x + k * slant[d] - bulge * BULGE[Math.min(255, d * 32 / at | 0)] | 0;
        const v = Math.min(0.95, art.shadow[i < 0 ? 0 : i >= w ? w - 1 : i] + foot[y] + rim[d]);
        if (v < 0.02) continue;
        const a = v + (SPECKS[(y & 127) << 7 | x & 127] - 0.5) * Math.min(1.1, v * 3);
        if (a > 0) px[y * wide + x - from] = (full * Math.min(1, a) + 0.5 | 0) << 24 | ink;
      }
    }
    g.putImageData(img, from, 0);
    art.turn = (art.turn || 0) + 1;
    return layer.art = art;
  }

  function drawDrift(c) {
    const w = drift.w, peak = drift.peak();
    if (peak < 0.4) return;
    const art = shading(drift), wide = 6 * Math.min(1, peak / 14), X = (i) => box.x + i + (i / w - 0.5) * wide;
    const h = (i) => drift.h[clamp(i, 0, w - 1)], under = (i) => Math.min(1, (h(i - 9) + h(i) + h(i + 9)) / 48) * (6.2 + 1.7 * Math.sin(i / 17.5 + 1) + 1.3 * Math.sin(i / 47 + 2.4));
    let i0 = -1;
    const patch = (a, b) => {
      if (b - a < 3) return;
      const endA = a < 3, endB = b > w - 4;
      c.beginPath();
      c.moveTo(X(a), lip(a) + (endA ? under(a + 8) * 0.3 : 0.4));
      for (let i = a; i <= b; i += 2) c.lineTo(X(i), lip(clamp(i, 0, w - 1)) - h(i));
      c.lineTo(X(b), lip(clamp(b, 0, w - 1)) + (endB ? under(b - 8) * 0.3 : 0.4));
      for (let i = b; i >= a; i -= 2) {
        const da = i - a, db = b - i, round = Math.min(1, endA ? Math.sqrt((da + 1) / 9) : da / 24 + 0.1, endB ? Math.sqrt((db + 1) / 9) : db / 24 + 0.1);
        const end = 2.4 * Math.max(endA ? 1 - da / 40 : 0, endB ? 1 - db / 40 : 0, 0) * Math.min(1, h(i) / 12);
        c.lineTo(X(i), lip(clamp(i, 0, w - 1)) + Math.max(0.4, (under(i) + end) * round));
      }
      c.closePath();
      c.fillStyle = look.body; c.fill();
      if (peak < 4) return;
      c.save(); c.clip();
      c.drawImage(art.c, box.x - wide / 2, box.y - art.base, w + wide, art.c.height);
      c.restore();
    };
    for (let i = 0; i <= w; i++) {
      const snowy = i < w && drift.h[i] > 0.5;
      if (snowy && i0 < 0) i0 = i;
      if (!snowy && i0 >= 0) { patch(i0, i - 1); i0 = -1; }
    }
  }

  // Kept as a picture, painted again only where it has visibly changed
  let bed = null;
  function drawGround(c) {
    if (ground.peak() < 0.5) return;
    const { h, w } = ground, art = shading(ground), dpr = sharpness(), W = back.width, H = back.height;
    const key = [W, H, dpr, area.x, area.y, area.h, w].join(), rows = Math.min(H, Math.ceil((ground.peak() + 4) * dpr));
    let fits = bed && bed.key === key && bed.art === art && bed.turn === art.turn && bed.c.height >= rows;
    const now = performance.now(), least = Math.abs(airflow) > 30 || stir || now - (ground.hot || 0) < 600 || now - bed?.at > 150 ? 0.2 : 3;
    for (let i = 0; fits && i < w; i++) if (Math.abs(h[i] - bed.h[i]) > least) fits = false;
    if (!fits) {
      if (bed?.key !== key || bed.c.height < rows) bed = { key, c: canvas(W, Math.min(H, rows + 30)) };
      const g = bed.c.getContext('2d'), y = floorY(), up = H - bed.c.height;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, bed.c.height);
      g.setTransform(dpr, 0, 0, dpr, -area.x * dpr, -area.y * dpr - up);
      g.beginPath(); g.moveTo(area.x, y + 2);
      for (let i = 0; i < w; i += 2) g.lineTo(area.x + i, y - h[i] + (h[i] < 0.5 ? 2 : 0));
      g.lineTo(area.x + area.w, y + 2); g.closePath();
      g.fillStyle = look.body; g.fill();
      g.save(); g.clip(); g.drawImage(art.c, area.x, y - art.base); g.restore();
      bed.at = now; bed.h = h.slice(); bed.art = art; bed.turn = art.turn;
    }
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(bed.c, 0, H - bed.c.height); c.restore();
  }

  function drawBall(c, b) {
    const s = b.seed;
    c.beginPath();
    for (let a = 0; a < 6.28; a += 0.16) {
      const q = a - b.angle, r = b.r * (1 + 0.026 * Math.sin(2 * q + s) + 0.024 * Math.sin(3 * q + s * 2) + 0.014 * Math.sin(5 * q + s * 3));
      c.lineTo(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r);
    }
    c.closePath();
    c.fillStyle = look.body; c.fill();
    const g = c.createLinearGradient(b.x, b.y, b.x + b.r * 0.75, b.y + b.r * 0.75), ink = look.ink.join();
    g.addColorStop(0, `rgba(${ink},0)`); g.addColorStop(1, `rgba(${ink},${look.inkA * look.ball})`);
    c.fillStyle = g; c.fill();
    if (b.r > 6) { c.save(); c.translate(b.x, b.y); c.rotate(b.angle); c.fillStyle = grain; c.fill(); c.restore(); }
  }

  // Loose lumps, a little out of round; chunks are angular, with a shaded underside
  function drawCrumb(c, p) {
    if (p.spin) {
      const corner = (a) => { const q = a * Math.PI * 2 / 7 + p.angle, r = p.r * (1 + 0.24 * Math.sin(a * 2.6 + p.seed * 5)); return [p.x + Math.cos(q) * r, p.y + Math.sin(q) * r]; };
      c.beginPath();
      for (let a = 0; a < 7; a++) c.lineTo(...corner(a));
      c.closePath(); c.fill();
      const body = c.fillStyle, low = [0, 1, 2, 3, 4, 5, 6].map(corner).filter((q) => q[1] > p.y).sort((q, r) => q[0] - r[0]);
      c.fillStyle = `rgba(${look.ink},${look.inkA * 2.4})`;
      c.beginPath(); c.moveTo(p.x, p.y - p.r * 0.1);
      for (const q of low) c.lineTo(...q);
      c.closePath(); c.fill(); c.fillStyle = body;
      return;
    }
    if (p.ride !== undefined) {
      const d = p.r * 32 / 12;
      // Off the message box: as faint as the flakes; a landed grain fades into the snow
      c.globalAlpha = shown * (p.skim ? mix(look.far, look.near, bulk(p)) * Math.min(1, p.t / 0.4) : 1) * (1 - (p.sunk || 0) / 0.5);
      c.drawImage(lumps, (p.seed * 8 / 7 & 7) * 32, 0, 32, 32, p.x - d / 2, p.y - d / 2, d, d);
      c.globalAlpha = shown;
      return;
    }
    lumpPath(c, p.x, p.y, p.r, p.seed);
  }
  function lumpPath(c, x, y, size, seed) {
    c.beginPath();
    for (let a = 0; a < 6; a++) {
      const q = a * Math.PI / 3 + seed, r = size * (1 + 0.24 * Math.sin(a * 2.4 + seed * 5));
      c.lineTo(x + Math.cos(q) * r, y + Math.sin(q) * r);
    }
    c.closePath(); c.fill();
  }

  // Coal eyes, carrot nose, twig arms, and a scarf on three-ball snowmen
  function drawFace(c, b) {
    const t = b.face - 0.25;
    if (t <= 0) return;
    const pop = 1 - Math.exp(-7 * t) * Math.cos(14 * t), r = b.r;
    const swing = (t) => Math.sin(clamp(t / WAVE, 0, 1) * Math.PI) * (0.4 + 0.3 * Math.sin(t * 15));
    const arm = (side) => {
      const wave = Math.max(0, side > 0 ? swing(t) : 0, side === b.waves ? swing(b.hello) : 0), [x, y, long] = shoulder(b, side), h = b.hand;
      let len = long * pop, a = 0.55 + wave;
      if (h.side === side && h.hold > 0) {
        const k = ease(0, 1, h.hold), dx = mix(side * Math.cos(a) * len, h.x - x, k) * side, dy = mix(Math.sin(a) * len, y - h.y, k);
        len = Math.hypot(dx, dy); a = Math.atan2(dy, dx);
      }
      const at = (k, turn) => [x + side * Math.cos(a + turn) * len * k, y - Math.sin(a + turn) * len * k];
      c.beginPath(); c.moveTo(x, y);
      c.quadraticCurveTo(...at(0.5, -0.14), ...at(1, 0));
      c.moveTo(...at(0.6, -0.04)); c.lineTo(...at(0.95, 0.5));
      c.moveTo(...at(0.68, -0.04)); c.lineTo(...at(0.98, -0.38));
      c.stroke();
    };
    c.strokeStyle = look.twig; c.lineWidth = Math.max(2, b.on.r * 0.07); c.lineCap = 'round';
    arm(-1); arm(1);
    if (b.scarf) {
      c.fillStyle = '#c66146';
      c.beginPath(); c.roundRect(b.x + r * 0.2, b.y + r * 0.85, r * 0.42, r * 1.15 * pop, r * 0.12); c.fill();
      c.fillStyle = '#d97757';
      c.beginPath(); c.ellipse(b.x, b.y + r * 0.84, r * 0.88 * pop, r * 0.24, 0, 0, 7); c.fill();
    }
    const fx = b.x + (0.45 * b.gx + 0.08) * r, fy = b.y + 0.22 * b.gy * r - r * 0.18, e = Math.min(r, 6 + r * 0.45) * 0.125 * pop;
    c.fillStyle = '#3d3d3a';
    for (const s of [-1, 1]) { c.beginPath(); c.ellipse(fx + s * r * 0.32, fy, e, e * 1.1, 0, 0, 7); c.fill(); }
    const way = b.gx < -0.05 ? -1 : 1, len = r * (0.35 + 0.6 * Math.abs(b.gx)) * pop, ny = fy + r * 0.24;
    c.fillStyle = '#d97757';
    c.beginPath(); c.moveTo(fx - way * r * 0.08, ny - r * 0.13);
    c.quadraticCurveTo(fx + way * len * 0.6, ny - r * 0.08, fx + way * len, ny + b.gy * r * 0.12);
    c.quadraticCurveTo(fx + way * len * 0.5, ny + r * 0.12, fx - way * r * 0.08, ny + r * 0.13);
    c.closePath(); c.fill();
    c.strokeStyle = '#d97757'; c.lineWidth = r * 0.09; c.lineJoin = 'round'; c.stroke();
  }

  let frontAt = 0, frontKey = '';
  // Whether nothing on the front canvas can have moved
  function frontStill(now) {
    const key = [front.width, front.height, area.x, area.y, box.x, box.y, box.w, balls.length, crumbs.length].join(), same = key === frontKey && drift.art?.look === look;
    if (same && shown === 1 && !crumbs.length && !held && !pushed && now - lastBusy > 1500 && now - (drift.hot || 0) > 600 && now - frontAt < 250 && balls.every((o) => o.rest || o.on)) return true;
    frontKey = key; frontAt = now;
    return false;
  }
  function draw(now) {
    const b = back.getContext('2d'), f = front.getContext('2d');
    b.clearRect(area.x, area.y, area.w, area.h);
    lap('canvas cleared'); drawTrees(b); drawOaks(b); lap('trees: drawn');
    drawFlakes(b);
    b.globalAlpha = shown; drawGround(b); b.globalAlpha = 1; lap('bottom snow: drawn');
    if (frontStill(now)) return;
    f.clearRect(area.x, area.y, area.w, area.h);
    f.globalAlpha = shown;
    const order = [...balls].sort((p, q) => q.y - p.y), low = (o) => o.rest && !o.on && o !== held;
    order.filter(low).forEach((o) => drawBall(f, o));
    drawDrift(f);
    order.filter((o) => !low(o)).forEach((o) => drawBall(f, o));
    for (const o of balls) if (o.on && o.face) drawFace(f, o);
    f.fillStyle = look.crumb;
    lap('box snow and balls: drawn');
    for (const p of crumbs) drawCrumb(f, p);
    lap('grains: drawn');
    f.globalAlpha = 1;
  }

  // ---- speed readout

  const ALL = 'SCRIPT IN ALL', AFTER = 'BROWSER PAINTING, right after', REST = 'everything else, and waiting';
  let watch = null;
  // Books the time since the previous lap under a name
  function lap(name) {
    if (!watch) return;
    const t = performance.now();
    watch.now[name] = (watch.now[name] || 0) + t - watch.at; watch.at = t;
  }
  // Shows or removes a live table: ms per frame for each part, mean of the last 30 s
  function toggleTiming() {
    if (watch) { watch.port.close(); watch.box.remove(); watch = null; return; }
    const plain = 'padding:3px 10px;margin-right:8px;border:0;border-radius:6px;background:#45475a;color:#cdd6f4;font:12px system-ui,sans-serif;cursor:pointer';
    const text = el('pre', 'margin:0 0 8px;font:12px/1.35 Consolas,monospace;white-space:pre', 'Measuring...');
    const copy = el('button', plain, 'Copy'), restart = el('button', plain, 'Start over'), close = el('button', plain, 'Close');
    const box = el('div', `position:fixed;z-index:9998;top:${Math.round(area.y + 52)}px;left:${Math.round(area.x + 12)}px;padding:10px 12px;border:1px solid #45475a;border-radius:10px;background:#1e1e2e;color:#cdd6f4;color-scheme:dark`, '', text, copy, restart, close);
    const fresh = () => ({ from: performance.now(), sums: {}, frames: 0, flakes: 0, grains: 0, calls: 0 });
    const step = clockStep(5), { port1, port2 } = new MessageChannel();
    let blocks = [], block = fresh();
    restart.onclick = () => { blocks = []; block = fresh(); text.textContent = 'Measuring...'; };
    copy.onclick = () => navigator.clipboard.writeText(text.textContent).then(() => { copy.textContent = 'Copied'; setTimeout(() => { copy.textContent = 'Copy'; }, 1500); }, () => { getSelection().selectAllChildren(text); copy.textContent = 'Press Ctrl+C'; });
    close.onclick = () => { toggleTiming(); if (panel) { toggleSettings(); toggleSettings(); } };
    watch = { now: {}, at: performance.now(), calls: 0, port: port2, box };
    port1.onmessage = () => {
      if (!watch) return;
      lap(AFTER);
      const one = watch.now, t = performance.now();
      let script = 0;
      for (const name in one) if (name !== AFTER) script += one[name];
      one[ALL] = script;
      for (const name in one) { const v = block.sums[name] ||= { sum: 0, sq: 0 }; v.sum += one[name]; v.sq += one[name] ** 2; }
      block.frames++; block.flakes += flakes.length; block.grains += crumbs.length; block.calls += watch.calls;
      watch.now = {}; watch.calls = 0;
      if (t - block.from < 1000) return;
      block.took = t - block.from; blocks.push(block); block = fresh(); block.from = t;
      if (blocks.length > 30) blocks.shift();
      show();
    };
    const show = () => {
      const sums = {}, all = { frames: 0, flakes: 0, grains: 0, calls: 0, took: 0 };
      for (const o of blocks) {
        for (const key in all) all[key] += o[key];
        for (const name in o.sums) { const v = sums[name] ||= { sum: 0, sq: 0 }; v.sum += o.sums[name].sum; v.sq += o.sums[name].sq; }
      }
      const { frames, took } = all, seconds = took / 1000;
      const row = (name, ms, off) => `${name.padEnd(30)}${ms.toFixed(2).padStart(7)} ms ${off === undefined ? '       ' : ('+-' + off.toFixed(2)).padEnd(7)}${(ms * frames / took * 100).toFixed(1).padStart(6)} %`;
      const line = (name) => { const { sum, sq } = sums[name], mean = sum / frames; return row(name, mean, 2 * Math.sqrt(Math.max(0, sq / frames - mean * mean) / frames)); };
      const parts = Object.keys(sums).filter((name) => name !== ALL && name !== AFTER).sort((p, q) => sums[q].sum - sums[p].sum);
      text.textContent = [
        `Claude Snow Day ${window.claudeSnowDay.version}, mean of the last ${seconds.toFixed(0)} s`,
        `${(frames / seconds).toFixed(1)} frames per second, browser offers ${(all.calls / seconds).toFixed(1)}`,
        `${Math.round(all.flakes / frames)} flakes, ${Math.round(all.grains / frames)} grains, canvas ${back.width}x${back.height}, clock step ${step.toFixed(3)} ms`,
        '', 'per frame, and share of the time', ...parts.map(line), '',
        line(ALL), line(AFTER), row(REST, (took - sums[ALL].sum - sums[AFTER].sum) / frames),
      ].join('\n');
    };
    document.body.append(box);
  }

  // ---- main loop

  function frame(now) {
    if (!running) return;
    if (watch) watch.calls++;
    if (resting(now)) { asleep = true; return; }
    requestAnimationFrame(frame);
    const gap = now - last;
    // Snow falling off trees and box does not count, or a blizzard runs at 60 fps
    const busy = held || crumbs.some((p) => p.ride === undefined && !p.dump) || stir?.power > 60 || now - lastBusy < 1500;
    if (gap < (busy ? 12 : 30)) return;
    last = now;
    if (watch) watch.at = performance.now();
    if (!measure()) { check(); return; }
    greet(false); lap('page layout');
    const dt = Math.min(0.05, gap / 1000), slow = Math.min(7200, gap / 1000);
    shown = Math.min(1, shown + dt / 1.5);
    mouse.speed *= Math.exp(-6 * dt);
    growSnow(slow);
    clearControls(dt);
    for (const { w, h, firm } of [drift, ground]) for (let i = 0; i < w; i++) if (firm[i] > h[i]) firm[i] = h[i];
    if (push && now - mouse.at > 250) endPush();
    if (pushed && !stillPushing()) letRoll();
    lap('lying snow: settling'); stepFlakes(dt); lap('flakes: moved');
    scour(drift, box.x, box.y, goals().coat, dt); pile(dt); flurry(dt); lap('lying snow: wind');
    stepTrees(dt); stepOaks(dt); lap('trees: moved');
    stepCrumbs(dt); lap('grains: moved'); stepBalls(dt); lap('balls: moved');
    if (balls.some((b) => Math.abs(b.vx) + Math.abs(b.spin) > 3 || (b.face && b.face < 3) || (b.hello > 0 && b.hello < WAVE) || b.hand.hold > 0 && b.hand.hold < 1)) lastBusy = now;
    draw(now);
    if (watch) watch.port.postMessage(0);
  }

  // Decide whether the snow belongs on this page right now
  function check() {
    lastLayout = performance.now();
    const here = CFG.paths.test(location.pathname);
    const native = nativeIsOn();
    if (here && (!card?.isConnected || !card.offsetWidth)) card = findCard();
    const usable = here && !!card?.isConnected && card.offsetWidth > 0;
    if (usable && !native && !off) {
      if (!back?.isConnected || !front?.isConnected || !host?.contains(card)) { unmount(); mount(); }
      const want = isDark() ? DARK : LIGHT;
      if (want !== look) { look = want; makeArt(); }
      greet(true);
      if (!running) { running = true; asleep = false; last = performance.now(); requestAnimationFrame(frame); }
    } else if (running || back) { running = false; unmount(); }
    if (panel && !here) toggleSettings();
    if (watch && !here) toggleTiming();
    if (running && area.w) { findRoom(); }
    if (!running && usable) { const r = (card.closest('main') || document.body).getBoundingClientRect(); Object.assign(area, { x: r.x, y: r.y, w: r.width, h: Math.min(r.height, innerHeight - r.y) }); }
    placeButton(usable && !native);
    syncBar();
  }

  // ---- input

  const CONTROLS = 'a, button, input, select, label, [role="button"], [role="menuitem"], [role="dialog"]';

  // A jittering mouse sensor is not input
  const still = { x: -1e4, y: -1e4 };
  addEventListener('pointermove', (e) => {
    if (Math.hypot(e.clientX - still.x, e.clientY - still.y) > 4) { still.x = e.clientX; still.y = e.clientY; touched(); }
    mouse.away = false;
    if (!running || panel?.contains(e.target) || rig.bar?.contains(e.target)) return;
    const now = e.timeStamp, fresh = now - mouse.at > 250;
    if (!fresh) {
      const dt = Math.max(8, now - mouse.at) / 1000, dx = e.clientX - mouse.x, dy = e.clientY - mouse.y, dist = Math.hypot(dx, dy);
      mouse.speed += (Math.min(1500, dist / dt) - mouse.speed) * Math.min(1, 20 * dt);
      mouse.vx = dx / dt; mouse.vy = dy / dt;
      follow(dx, dy, dt);
      wave(mouse.x, mouse.y, e.clientX, e.clientY, mouse.speed);
      brush(mouse.x, mouse.y, e.clientX, e.clientY, mouse.speed); brushOaks(mouse.x, mouse.y, e.clientX, e.clientY, mouse.speed);
      const fromX = mouse.x, fromY = mouse.y;
      mouse.x = e.clientX; mouse.y = e.clientY;
      sweep(fromX, fromY, e.clientX, e.clientY);
    } else Object.assign(stroke, { vx: 0, vy: 0, kind: '', length: 0, fast: false }), endPush();
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.at = now;
    lastBusy = performance.now();
    if ((held || gripped) && !e.buttons) drop();
    if (!held && !gripped) {
      const free = e.target instanceof Element && !e.target.closest(CONTROLS);
      document.documentElement.toggleAttribute('data-snow-grab', free && !!(ballUnder(mouse.x, mouse.y) || snowUnder(mouse.x, mouse.y) || !card?.contains(e.target) && limbUnder(mouse.x, mouse.y, mouse.x, mouse.y, 6)));
    }
  }, { passive: true, capture: true });

  addEventListener('mousedown', (e) => {
    if (!running || e.button || !(e.target instanceof Element) || e.target.closest(CONTROLS) || !host.contains(e.target)) return;
    mouse.x = e.clientX; mouse.y = e.clientY;
    if (!grab(e.clientX, e.clientY, card?.contains(e.target))) return;
    e.preventDefault(); e.stopPropagation();
  }, true);

  addEventListener('mouseup', drop, true);
  addEventListener('click', shakeSpark, true);
  addEventListener('blur', drop);
  document.documentElement.addEventListener('pointerleave', () => { mouse.away = true; });
  for (const type of ['keydown', 'wheel', 'pointerdown']) addEventListener(type, touched, { passive: true, capture: true });
  addEventListener('focus', wake);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  addEventListener('resize', () => { if (performance.now() - lastLayout > 100) check(); });

  const style = document.createElement('style');
  style.textContent = 'html[data-snow-grab], html[data-snow-grab] * { cursor: grab !important }';
  document.head.append(style);

  makeButton();
  check();
  setInterval(check, 500);

  window.claudeSnowDay = { storm: callStorm, melt: callThaw, version: typeof GM_info === 'object' ? GM_info.script.version : '', CFG, timing: toggleTiming, get prefs() { return prefs; }, get state() { return { running, asleep, off, squall, left: snowLeft(), weather, air, flow, stir, clock, winter, fallen, cycle, season, stuck, heat: { tip: heat(SHARE.tip), trunk: heat(SHARE.trunk), box: heat(SHARE.box), ground: heat(SHARE.ground) }, falling, drift, ground, balls, crumbs, flakes, box, area, held, gripped, trees, oaks }; }, skip(s) { growSnow(s); }, rig, goTo, clearSnow, clear() { startSquall(true); }, feel(i, z) { feel(i, z); return [windX, windY]; } };
})();
