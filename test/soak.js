// Hours of blizzard without a browser: node test/soak.js OUT.json [hours=4] [depth %=100] [JSON of prefs/CFG overrides] [script path]
// Every 5 min: both snow surfaces, and per surface mean, sd (relief), hills (peaks standing 15 px clear), change (px, mean against 10 min before)
const fs = require('fs'), path = require('path'); require('os').setPriority(19);
const [out, hours = 4, depth = 100, extra = '{}', script = path.join(__dirname, '..', 'Claude-Snow-Day.user.js')] = process.argv.slice(2);
const set = JSON.parse(extra), W = set.W || 1359, H = set.H || 857;
let now = 1000, next = [];
const nothing = () => {}, ctx = new Proxy({}, { get: (_, k) => (k === 'createImageData' ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'createLinearGradient' ? () => ({ addColorStop: nothing }) : nothing), set: () => true });
const rect = (x, y, w, h) => ({ x, y, left: x, top: y, width: w, height: h, right: x + w, bottom: y + h });
class Element {
  constructor(r = rect(0, 0, 0, 0)) { this.r = r; this.style = {}; this.dataset = {}; this.isConnected = true; this.offsetWidth = r.width; this.children = []; this.childNodes = []; }
  getBoundingClientRect() { return this.r; } getContext() { return ctx; } getAttribute() { return null; } setAttribute() {} toggleAttribute() {}
  querySelector() { return null; } querySelectorAll() { return []; } append() {} after() {} remove() {} replaceChildren() {} addEventListener() {} contains() { return true; } closest() { return main; } animate() {}
}
const main = new Element(rect(0, 0, W, H)), card = new Element(rect((W - 656) / 2 | 0, 366, 656, 103)), rec = new Element(rect(W / 2 - 28, H - 58, 57, 18));
main.firstElementChild = new Element();
const doc = new Element(); Object.assign(doc, {
  body: new Element(), head: new Element(), documentElement: Object.assign(new Element(), { dataset: { mode: 'dark' } }), hidden: false,
  createElement: (t) => { const c = new Element(); if (t === 'canvas') { c.style.left = c.style.top = '0'; } return c; }, importNode: (n) => n,
  querySelector: (q) => (q.includes('composer-card') ? card : null), querySelectorAll: (q) => (q === 'button, a' ? [rec] : []),
});
Object.defineProperty(globalThis, 'performance', { value: { now: () => now }, configurable: true });
Object.assign(globalThis, { window: globalThis, document: doc, Element, innerHeight: H, innerWidth: W, devicePixelRatio: 1, location: { pathname: '/new' }, addEventListener: nothing,
  getComputedStyle: () => ({ borderTopLeftRadius: '14px', backgroundColor: 'rgb(26,26,26)' }), matchMedia: () => ({ matches: true }), DOMParser: class { parseFromString() { return { documentElement: new Element() }; } },
  requestAnimationFrame: (f) => next.push(f), localStorage: { getItem: () => null, setItem: nothing } });
let every = null; globalThis.setInterval = (f) => { every = f; };
(0, eval)(fs.readFileSync(script, 'utf8').replace(/^    draw\(now\);$/m, ''));
const S = claudeSnowDay, step = (s) => { for (const end = now + s * 1000; now < end;) { now += 33.4; const run = next; next = []; for (const f of run) f(now); } };
every(); S.CFG.maxFlakes = set.maxFlakes ?? 0; S.prefs.groundScale = +depth;
for (const k in set) if (k in S.prefs) S.prefs[k] = set[k]; else if (k in S.CFG) S.CFG[k] = set[k];
const wild = S.prefs.storm && !set.cycle; if (wild) S.prefs.storm = false;
step(3); every(); if (!set.empty) { S.skip(9000); S.skip(9000); }
// Unless `cycle` or storm: false is given: an endless blizzard at once
if (wild) { S.prefs.storm = true; S.prefs.stormMin = S.prefs.stormMax = 1e6; S.storm(); }
const about = (h, old) => {
  const n = h.length, mean = h.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(h.reduce((a, b) => a + (b - mean) ** 2, 0) / n);
  let hills = 0, low = Infinity, high = -Infinity, up = true;
  for (const v of h) { if (up) { high = Math.max(high, v); if (v < high - 15) { hills++; up = false; low = v; } } else { low = Math.min(low, v); if (v > low + 15) { up = true; high = v; } } }
  return { mean: +mean.toFixed(1), sd: +sd.toFixed(1), top: +Math.max(...h).toFixed(), low: +Math.min(...h).toFixed(), hills, change: old ? +(h.reduce((a, v, i) => a + Math.abs(v - old[i]), 0) / n).toFixed(1) : null };
};
const film = [], began = Date.now();
for (let m = 0; m <= hours * 60; m += 5) {
  if (m) step(300);
  const g = [...S.state.ground.h].map((v) => +v.toFixed(1)), d = [...S.state.drift.h].map((v) => +v.toFixed(1)), old = film[film.length - 2];
  film.push({ m, g, d, ground: about(g, old?.g), drift: about(d, old?.d), grains: S.state.crumbs.length, wind: Math.round(S.state.air.speed), real: Math.round((Date.now() - began) / 1000), more: { trees: Math.round((S.state.trees || []).reduce((a, t) => a + t.boughs.reduce((q, b) => q + b.load, 0), 0)), falls: (S.state.trees || []).reduce((a, t) => a + (t.falls || 0), 0), oak: S.state.oaks?.flatMap((o) => o.limbs).map((l) => (l.log || []).filter((f) => f[0] > S.state.clock - 300)), boxExtra: Math.round(S.state.drift.extra || 0), calved: S.state.drift.calved || 0, extra: Math.round(S.state.ground.extra || 0) } });
  fs.writeFileSync(out, JSON.stringify(film));
}
const last = film[film.length - 1]; if (last.g.some(Number.isNaN) || last.d.some(Number.isNaN)) { console.log('NaN heights'); process.exit(1); }
