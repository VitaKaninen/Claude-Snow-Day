// The clearing gust without a browser: node test/squall.js one|long|mouse [minutes] ['{"pref or CFG":value}']
// one: full snow, gust by hand, a line every 10 s. long: a blizzard, a line per gust. mouse: input 20 s into a gust (`touched` through the script's own listener)
const fs = require('fs'), path = require('path');
const [mode = 'one', minutes = 4, extra = '{}'] = process.argv.slice(2), set = { W: 1469, H: 924, ...JSON.parse(extra) };
const heard = {};
globalThis.heard = heard;
process.argv = [process.argv[0], 'soak.js', 'unused', '0', '100', JSON.stringify(set)];
const rig = fs.readFileSync(path.join(__dirname, 'soak.js'), 'utf8').split('const about')[0].replace('addEventListener: nothing,\n  getComputedStyle', 'addEventListener: (t, f) => { (heard[t] ||= []).push(f); },\n  getComputedStyle');
(0, eval)(`(require, __dirname, process) => {${rig}; globalThis.run = step; }`)(require, __dirname, process);
const S = claudeSnowDay, mean = (a) => a.reduce((p, q) => p + q, 0) / a.length;
const oak = () => S.state.oaks.reduce((a, o) => a + o.limbs.reduce((q, l) => q + l.load.reduce((x, y) => x + y, 0), 0), 0), pine = () => S.state.trees.reduce((a, t) => a + t.boughs.reduce((q, b) => q + b.load / b.full, 0), 0);
// Tallest single-column tooth: must stay about 1-1.6 px
const tooth = (h) => { let m = 0; for (let i = 6; i < h.length - 6; i++) m = Math.max(m, Math.abs(h[i] - (h[i - 2] + h[i + 2]) / 2)); return m; };
const line = (t) => { const { ground: g, drift: d, crumbs, squall: q, air, left } = S.state; return `${String(t).padStart(5)} s  up ${q.up.toFixed(2)}  left ${left.toFixed(2)}  bottom ${mean(g.h).toFixed(0).padStart(3)} (${Math.min(...g.h).toFixed(0)}-${Math.max(...g.h).toFixed(0)}, tooth ${tooth(g.h).toFixed(1)})  box ${mean(d.h).toFixed(0).padStart(3)} (${Math.max(...d.h).toFixed(0)}, tooth ${tooth(d.h).toFixed(1)})  limbs ${oak().toFixed(0).padStart(5)}  pines ${pine().toFixed(1)}  grains ${crumbs.length}  steady ${air.steady.toFixed(0)}`; };
if (mode === 'long') {
  let on = false, from = 0, count = 0;
  for (let t = 0; t < minutes * 60; t++) {
    run(1);
    const q = S.state.squall;
    if (q.on !== on) { on = q.on; if (on) { from = t; count++; } console.log(on ? `gust ${count} at ${(t / 60).toFixed(1)} min, way ${q.way}, ready at ${q.ready.toFixed(2)}` : `   ends after ${t - from} s`, line(t)); }
    else if (t % 600 === 0) console.log(line(t));
  }
} else {
  run(30); console.log(line(0));
  S.clear();
  for (let t = 10; t <= minutes * 60; t += 10) {
    if (mode === 'mouse' && t === 30) { S.state.squall.byHand = false; for (const f of heard.keydown) f({}); }
    run(10); console.log(line(t));
  }
}
if ([...S.state.ground.h, ...S.state.drift.h].some((v) => !(v >= 0))) { console.log('BAD heights'); process.exit(1); }
