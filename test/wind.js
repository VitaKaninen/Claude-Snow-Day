// For /new?step, loaded 2 s after the page: windTest(seconds, wind) blows a steady wind over the bottom snow.
// `glide` is how fast the hills travel (px/s, best match of the surface with itself 20 s later); also a filmstrip
{
  const S = claudeSnowDay; S.CFG.maxFlakes = 0; S.prefs.storm = false;
  S.prefs.windMin = S.prefs.windMax = 0; step(3);
  const g = () => S.state.ground, sum = (q) => [...q].reduce((a, b) => a + b, 0);
  const total = () => Math.round(sum(g().h) + sum(g().firm) / 9 + sum(g().wait || []) * 4 + sum(S.state.crumbs.map((c) => c.m)) + (g().owed || 0) + (g().loft || 0));
  const film = document.createElement('canvas');
  film.width = 1359; film.height = 850;
  film.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;pointer-events:none';
  const shot = (r, label) => {
    const c = film.getContext('2d'), x = (r % 2) * 680, y = (r / 2 | 0) * 212;
    c.fillStyle = '#222'; c.fillRect(x, y, 680, 212);
    for (const v of document.querySelectorAll('canvas')) if (v !== film && v.style.pointerEvents === 'none') {
      const k = v.width / innerWidth; c.drawImage(v, 0, 437 * k, 1359 * k, 420 * k, x, y, 679, 212);
    }
    c.fillStyle = '#fa0'; c.fillText(label, x + 300, y + 14);
  };
  const shift = (a, b) => {
    let best = Infinity, at = 0;
    for (let d = -120; d <= 120; d++) {
      let e = 0, n = 0;
      for (let i = 130; i < a.length - 130; i++) { e += (b[i + d] - a[i]) ** 2; n++; }
      if (e / n < best) { best = e / n; at = d; }
    }
    return at;
  };
  window.windTest = (seconds = 240, wind = 95, fresh = true) => {
    if (fresh) { S.skip(9000); S.skip(9000); step(3); }
    S.prefs.windMin = S.prefs.windMax = wind; S.state.weather.wind = S.state.weather.toWind = wind; S.state.weather.left = 1e9;
    const before = total(), glides = [], parts = Math.round(seconds / 20);
    let grains = 0, jitter = 0;
    for (let k = 0; k < parts; k++) {
      const a = g().h.slice(); step(19.9); const b = g().h.slice(); step(0.04);
      jitter = Math.max(jitter, ...g().h.map((v, i) => Math.abs(v - b[i])));
      glides.push(shift(a, g().h)); grains = Math.max(grains, S.state.crumbs.length);
      if (k % Math.max(1, Math.floor(parts / 8)) === 0) shot(Math.min(7, k / Math.max(1, Math.floor(parts / 8)) | 0), (k + 1) * 20 + ' s');
    }
    document.body.append(film);
    const h = [...g().h];
    return { glide: +(sum(glides) / parts / 20).toFixed(2), glides: glides.join(), mean: +(sum(h) / h.length).toFixed(), peak: +Math.max(...h).toFixed(), lowest: +Math.min(...h).toFixed(), grains, jitter: +jitter.toFixed(3), before, after: total(), bad: h.some(Number.isNaN) };
  };
}
// pathTest(): after windTest, draws the paths of grains and measures their angle to the snow below as they come down
window.pathTest = () => {
  const S = claudeSnowDay, { area } = S.state, top = (x) => area.y + area.h - S.state.ground.at(x - area.x), paths = new Map(), whole = new Map(), done = [];
  for (let k = 0; k < 300; k++) {
    step(0.03);
    const live = new Set(S.state.crumbs);
    for (const p of live) if (p.low) { const q = paths.get(p) || []; const l = q[q.length - 1]; if (l && (Math.abs(p.x - l[0]) > 200 || p.reach > l[2] + 1)) { done.push(q); paths.set(p, [[p.x, p.y, p.reach]]); } else { q.push([p.x, p.y, p.reach]); paths.set(p, q); } }
    for (const p of live) if (p.low) { const w = whole.get(p) || { from: p.x, r: p.r }; w.to = p.x; whole.set(p, w); }
    for (const [p, q] of paths) if (!live.has(p)) { done.push(q); paths.delete(p); }
  }
  const film = document.createElement('canvas'); film.width = innerWidth; film.height = innerHeight;
  film.style.cssText = 'position:fixed;left:0;top:0;z-index:100000;background:#1a1a1a'; document.body.append(film);
  const c = film.getContext('2d'); c.fillStyle = '#ccc';
  S.state.ground.h.forEach((v, i) => c.fillRect(area.x + i, area.y + area.h - v, 1, v));
  const long = done.filter((q) => q.length > 8), steep = [], jump = [];
  for (const q of long) {
    const n = q.length, [a, b] = [q[n - 6], q[n - 1]], run = Math.abs(b[0] - a[0]) || 0.1;
    if (b[1] > a[1]) steep.push(Math.atan((b[1] - a[1]) / run) * 57.3);
    const [e, f] = [q[0], q[5]]; if (f[1] < e[1]) jump.push(Math.atan((e[1] - f[1]) / (Math.abs(f[0] - e[0]) || 0.1)) * 57.3);
  }
  for (const q of long.filter((_, i) => i % Math.ceil(long.length / 50) === 0)) { c.beginPath(); q.forEach(([x, y]) => c.lineTo(x, y)); c.strokeStyle = '#fa0'; c.stroke(); }
  const at = (l, t) => +l.sort((x, y) => x - y)[Math.floor(l.length * t)]?.toFixed();
  const far = (a, b) => at([...whole].filter(([p, w]) => !S.state.crumbs.includes(p) && w.r >= a && w.r < b).map(([, w]) => Math.abs(w.to - w.from)), 0.5);
  return { travelSmallMiddleBig: [far(0, 1.3), far(1.3, 2.2), far(2.2, 9)], paths: long.length, downAngle: [at(steep, 0.5), at(steep, 0.9)], upAngle: [at(jump, 0.5), at(jump, 0.9)] };
};
