// The whole cycle without a browser, a line a minute: node test/cycle.js [minutes=40] ['{"pref or CFG":value}'] [sun: minute the sun button is pressed]
const fs = require('fs'), path = require('path');
const [minutes = 40, extra = '{}', sun = 0] = process.argv.slice(2);
process.argv = [process.argv[0], 'soak.js', 'unused', '0', '100', JSON.stringify({ maxFlakes: 700, empty: 1, cycle: 1, ...JSON.parse(extra) })];
(0, eval)(`(require, __dirname, process) => {${fs.readFileSync(path.join(__dirname, 'soak.js'), 'utf8').split('const about')[0]}; globalThis.run = step; }`)(require, __dirname, process);
const S = claudeSnowDay, about = (h) => { h = [...h]; return `${(h.reduce((a, b) => a + b, 0) / h.length).toFixed(1).padStart(5)} (${Math.min(...h).toFixed(0)}-${Math.max(...h).toFixed(0)}, bare ${Math.round(100 * h.filter((v) => v < 0.5).length / h.length)}%)`; };
for (let m = 1; m <= minutes; m++) {
  run(60); if (m === +sun) S.melt();
  const { cycle: c, ground, drift, oaks, falling, air, flakes, squall } = S.state;
  console.log(String(m).padStart(3), c.stage.padEnd(5), `str ${c.strength.toFixed(2)} warm ${c.warming.toFixed(2)} flow ${falling.toFixed(1)} fl ${flakes.length} wind ${(c.strength ** 2 * air.steady).toFixed(0)}${squall.on ? ' GUST' : ''}`.padEnd(52), '| ground', about(ground.h), '| box', about(drift.h), '| limbs', about(oaks.flatMap((o) => o.limbs).flatMap((l) => [...l.load])));
}
