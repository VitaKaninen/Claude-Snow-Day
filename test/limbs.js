// How evenly the limbs collect snow, without a browser: node test/limbs.js [minutes=16] [script path]
// per limb (tree, limb number): minute its tip / middle / thick third first holds 1 px, falls so far, mean load every 2 min
const fs = require('fs'), path = require('path');
const [minutes = 16, script = path.join(__dirname, '..', 'Claude-Snow-Day.user.js')] = process.argv.slice(2);
process.argv = [process.argv[0], 'soak.js', 'unused', '0', '100', JSON.stringify({ maxFlakes: 700, empty: 1, cycle: 1 }), path.resolve(script)];
(0, eval)(`(require, __dirname, process) => {${fs.readFileSync(path.join(__dirname, 'soak.js'), 'utf8').split('const about')[0]}; globalThis.run = step; }`)(require, __dirname, process);
const S = claudeSnowDay, mean = (a) => a.reduce((p, q) => p + q, 0) / a.length, first = {}, loads = {};
for (let t = 10; t <= minutes * 60; t += 10) {
  run(10);
  for (const o of S.state.oaks) o.limbs.forEach((l, n) => {
    const name = `${o.way > 0 ? 'right' : 'left '} ${n ? 'second' : 'main  '}`, f = first[name] ||= {}, load = [...l.load];
    [['tip', 0.67, 1], ['mid', 0.33, 0.67], ['thick', 0.05, 0.33]].forEach(([k, a, b]) => { if (!f[k] && mean(load.slice(l.n * a | 0, l.n * b | 0)) > 1) f[k] = (t / 60).toFixed(1); });
    f.falls = l.falls; if (t % 120 === 0) (loads[name] ||= []).push(mean(load).toFixed(1));
  });
}
for (const n in first) console.log(n, `tip ${first[n].tip} mid ${first[n].mid} thick ${first[n].thick} falls ${first[n].falls}`.padEnd(48), '| load', loads[n].join(' '));
