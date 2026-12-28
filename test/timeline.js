// The first cycle in numbers, without a browser: node test/timeline.js [minutes=30] [step s=60] ['{"pref":value}'] [script path]
// snow = px/s landing on open ground; melt = px/s off a bare surface; then mean depth and share covered (> 0.5 px)
const fs = require('fs'), path = require('path');
const [minutes = 30, each = 60, extra = '{}', script = path.join(__dirname, '..', 'Claude-Snow-Day.user.js')] = process.argv.slice(2);
process.argv = [process.argv[0], 'soak.js', 'unused', '0', '100', JSON.stringify({ maxFlakes: 700, empty: 1, cycle: 1, ...JSON.parse(extra) }), path.resolve(script)];
(0, eval)(`(require, __dirname, process) => {${fs.readFileSync(path.join(__dirname, 'soak.js'), 'utf8').split('const about')[0]}; globalThis.run = step; }`)(require, __dirname, process);
const S = claudeSnowDay, { CFG } = S, mean = (a) => a.reduce((p, q) => p + q, 0) / a.length;
const pour = (f) => CFG.pour * (1 - Math.exp(-f / 2.6) + 1.15 * (1 - Math.exp(-f / 25))) * S.prefs.buildSpeed / 100;
const show = (a) => `${mean(a).toFixed(1).padStart(5)} ${String(Math.round(100 * a.filter((v) => v > 0.5).length / a.length)).padStart(3)}%`;
console.log(' min  stage str  | x normal  snow  | melt: tip  thick    box ground | depth: tip      thick        box       ground');
for (let t = +each; t <= minutes * 60; t += +each) {
  run(+each);
  const { heat: q, oaks, drift, ground, falling, cycle } = S.state, limbs = oaks.flatMap((o) => o.limbs), part = (a, b) => limbs.flatMap((l) => [...l.load].slice(l.n * a | 0, (l.n * b | 0) + 1));
  console.log((t / 60).toFixed(1).padStart(4), cycle.stage.padStart(6), cycle.strength.toFixed(2), '|', falling.toFixed(1).padStart(7), pour(falling).toFixed(3).padStart(7), ' |', ...['tip', 'trunk', 'box', 'ground'].map((k) => q[k].toFixed(q[k] < 1 ? 3 : 1).padStart(6)), '|', [part(0.65, 1), part(0.05, 0.4), [...drift.h], [...ground.h]].map(show).join('  '));
}
