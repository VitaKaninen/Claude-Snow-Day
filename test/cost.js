// In /new?step (or ?step&old): costTest() times a blizzard with the wind held steady, then with parts switched off, ms per frame
window.costTest = (seconds = 5, lean = 0.9) => {
  const C = claudeSnowDay, S = () => C.state, out = {}, was = { ...C.prefs }, cfg = { ...C.CFG };
  const run = (s) => { for (let t = 0; t < s; t += 0.034) { Object.assign(S().air, { walk: lean, lean, gust: 0 }); step(0.03); } };
  const time = (name, set = {}, conf = {}) => {
    Object.assign(C.prefs, was, { storm: true, stormMin: 1e6, stormMax: 1e6, squall: false }, set); Object.assign(C.CFG, cfg, conf); run(5);
    const all = [];
    for (let k = 0; k < 3; k++) { const a = Date.now(); run(seconds); all.push((Date.now() - a) / Math.ceil(seconds / 0.034)); }
    out[name] = `${all.sort((a, b) => a - b)[1].toFixed(2)} ms, ${S().flakes.length} flakes, ${S().crumbs.length} grains, wind ${S().air.speed.toFixed(0)}`;
  };
  step(3); C.prefs.storm = false; C.skip(1500); step(5); C.prefs.storm = true; C.prefs.squall = false; C.storm(); run(15);
  time('all'); time('no trees', { oak: 0 }); time('no blown snow', { scour: 0 }); time('no flakes', {}, { maxFlakes: 1 }); time('no trees, blown snow or flakes', { oak: 0, scour: 0 }, { maxFlakes: 1 });
  Object.assign(C.prefs, was); Object.assign(C.CFG, cfg);
  return out;
};
