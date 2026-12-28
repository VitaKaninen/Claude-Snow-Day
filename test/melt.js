// How surfaces cool, without a browser: node test/melt.js [minutes=11] ['{"pref or CFG":value}']
// a line a minute: heat (px/s a bare surface melts), median seconds a lone flake lies there, mean and highest snow, falls from the limbs
const fs = require('fs'), path = require('path');
const [minutes = 11, extra = '{}'] = process.argv.slice(2);
process.argv = [process.argv[0], 'soak.js', 'unused', '0', '100', JSON.stringify({ maxFlakes: 6000, empty: 1, cycle: 1, ...JSON.parse(extra) })];
(0, eval)(`(require, __dirname, process) => {${fs.readFileSync(path.join(__dirname, 'soak.js'), 'utf8').split('const about')[0]}; globalThis.run = step; }`)(require, __dirname, process);
const S = claudeSnowDay, seen = new Map(), mid = (a) => (a.length ? a.sort((p, q) => p - q)[a.length >> 1].toFixed(1) : '-').padStart(4);
const kind = (e) => (e.on === S.state.drift ? 'box' : e.on === S.state.ground ? 'ground' : e.at > e.on.n * 0.65 ? 'tip' : 'trunk');
const about = (h) => `${(h.reduce((a, b) => a + b, 0) / h.length).toFixed(1).padStart(4)}/${Math.max(...h).toFixed(1).padStart(4)}`;
for (let m = 1; m <= minutes; m++) {
  const life = { tip: [], trunk: [], box: [], ground: [] };
  for (let k = 0; k < 600; k++) {
    run(0.1);
    const now = S.state.clock, here = new Set(S.state.stuck);
    for (const e of here) if (!seen.has(e)) seen.set(e, now);
    for (const [e, t] of seen) if (!here.has(e)) { life[kind(e)].push(now - t); seen.delete(e); }
  }
  const { heat, oaks, drift, ground } = S.state, limbs = oaks.flatMap((o) => o.limbs), part = (a, b) => limbs.flatMap((l) => [...l.load].slice(l.n * a | 0, (l.n * b | 0) + 1));
  const snow = { tip: part(0.65, 1), trunk: part(0.05, 0.65), box: [...drift.h], ground: [...ground.h] };
  console.log(String(m).padStart(3), Object.keys(life).map((k) => `${k} ${heat[k].toFixed(2).padStart(5)} ${mid(life[k])} s x${String(life[k].length).padEnd(3)} ${about(snow[k])}`).join(' | '), '| falls', limbs.reduce((a, l) => a + l.falls, 0));
}
