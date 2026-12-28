// Life of the grains the wind lifts off the message box, without a browser: node test/box.js [wind px/s=95] [seconds=120] [script path]
// back = share that lands on the box again, life = median seconds there, far = median px, perSec = lifted per second; mean depth before -> after
const fs = require('fs'), path = require('path');
const [wind = 95, seconds = 120, script = ''] = process.argv.slice(2);
process.argv = [process.argv[0], 'soak.js', 'unused', '0', '100', '{"storm":false}', ...(script ? [path.resolve(script)] : [])];
(0, eval)(`(require, __dirname, process) => {${fs.readFileSync(path.join(__dirname, 'soak.js'), 'utf8').split('const about')[0]}; globalThis.run = step; }`)(require, __dirname, process);
const S = claudeSnowDay, W0 = S.state.weather; S.prefs.windMin = S.prefs.windMax = W0.wind = W0.toWind = +wind; W0.left = 1e9;
run(120);
const mean = () => S.state.drift.h.reduce((a, b) => a + b, 0) / S.state.drift.w, L = (656 / 2 | 0), left = (1359 - 656) / 2 | 0, right = left + 656;
const seen = new Map(), done = [], before = mean(), t0 = performance.now();
let most = 0;
for (let t = 0; t < seconds; t += 0.0334) {
  run(0.0334);
  const now = performance.now(), here = new Set(S.state.crumbs);
  for (const p of here) if (!seen.has(p) && p.ride !== undefined && !p.low && p.t < 0.05 && p.x > left - 5 && p.x < right + 5 && p.y < 375) seen.set(p, { x: p.x, t: now, r: p.r, top: p.y, y: p.y });
  let n = 0;
  for (const [p, s] of seen) { if (here.has(p) && !p.low && p.sunk === undefined) { s.last = p.x; s.y = p.y; s.top = Math.min(s.top, p.y); if (p.y < 372) n++; } else { done.push({ back: !p.low && s.last > left && s.last < right && s.y < 380, life: (now - s.t) / 1000, far: Math.abs((s.last ?? s.x) - s.x), r: s.r }); seen.delete(p); } }
  most += n;
}
const mid = (a) => a.sort((p, q) => p - q)[a.length >> 1]?.toFixed(2), back = done.filter((d) => d.back);
console.log(JSON.stringify({ wind: +wind,  perSec: +(done.length / seconds).toFixed(1), back: +(back.length / done.length).toFixed(2), life: mid(back.map((d) => d.life)), far: mid(back.map((d) => d.far)), r: mid(done.map((d) => d.r)), inView: +(most / (seconds / 0.0334)).toFixed(1), depth: `${before.toFixed(1)} -> ${mean().toFixed(1)}` }));
