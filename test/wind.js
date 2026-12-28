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
    for (const v of document.querySelectorAll('canvas')) if (v !== film && v.height > 100 && v.style.pointerEvents === 'none') {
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
// lullTest(): speeds of blown snow and background flakes side by side in a real blizzard, then after the wind stops dead
window.lullTest = () => {
  const S = claudeSnowDay; S.CFG.maxFlakes = 400; S.prefs.stormMin = S.prefs.stormMax = 1e6; S.storm();
  const air = (v) => { S.state.air.walk = S.state.air.lean = v; S.state.air.gust = 0; };
  const mid = (l) => +(l.sort((a, b) => a - b)[l.length >> 1] ?? NaN).toFixed();
  const look = (secs) => {
    const a = new Map(), dt = 0.2; for (const p of [...S.state.crumbs, ...S.state.flakes]) a.set(p, [p.x, p.y]);
    step(dt);
    const go = (l) => l.filter((p) => a.has(p) && Math.abs(p.y - a.get(p)[1]) < 60 && Math.abs(p.x - a.get(p)[0]) < 80).map((p) => [(p.x - a.get(p)[0]) / 0.2004, (p.y - a.get(p)[1]) / 0.2004]);
    const area = S.state.area, high = S.state.crumbs.filter((p) => p.low && area.y + area.h - S.state.ground.at(p.x - area.x) - p.y > 6), b = go(high), f = go(S.state.flakes);
    return { at: secs, blown: S.state.crumbs.filter((p) => p.low).length, blownSide: mid(b.map((v) => v[0])), blownDown: mid(b.map((v) => v[1])), flakeSide: mid(f.map((v) => v[0])), flakeDown: mid(f.map((v) => v[1])) };
  };
  for (let k = 0; k < 60; k++) { air(1); step(0.5); }
  const out = [look(-1)];
  let t = 0;
  for (const to of [0.5, 1, 2, 3, 5]) { for (; t < to; t += 0.25) { S.prefs.storm = false; Object.assign(S.state.cycle, { stage: 'build', strength: 0 }); air(0); step(0.25); } out.push(look(to)); }
  return out;
};
// riseTest([wind...]): in steady wind, how high blown grains get above where they were picked up, how far they go, and how long they last
window.riseTest = (winds = [35, 45, 60, 80, 100, 130]) => winds.map((wind) => {
  const S = claudeSnowDay, { area } = S.state, seen = new Map();
  S.state.weather.wind = S.state.weather.toWind = wind; step(6);
  for (let k = 0; k < 240; k++) {
    step(0.03);
    for (const p of S.state.crumbs) if (p.low) { const w = seen.get(p) || (p.t < 0.1 ? { x: p.x, y: p.y, up: 0, off: 0 } : null); if (!w) continue; w.up = Math.max(w.up, w.y - p.y); w.off = Math.max(w.off, area.y + area.h - S.state.ground.at(p.x - area.x) - p.y); w.to = p.x; w.t = p.t; seen.set(p, w); }
  }
  const done = [...seen].filter(([p]) => !S.state.crumbs.includes(p)).map(([, w]) => w), at = (f, q) => { const l = done.map(f).sort((a, b) => a - b); return +(l[Math.floor(l.length * q)] ?? NaN).toFixed(1); };
  return { wind, grains: done.length, aboveSurface: [at((w) => w.off, 0.5), at((w) => w.off, 0.95)], travel: [at((w) => Math.abs(w.to - w.x), 0.5), at((w) => Math.abs(w.to - w.x), 0.95)], seconds: at((w) => w.t, 0.5) };
});
// rough(): tallest tooth, px (largest difference from the mean of the columns 3 px either side)
window.rough = () => { const h = claudeSnowDay.state.ground.h; let s = 0; for (let i = 3; i < h.length - 3; i++) s = Math.max(s, Math.abs(h[i] - (h[i - 3] + h[i + 3]) / 2)); return +s.toFixed(2); };
// sortTest([wind...]): per grain size (small, middle, big): px travelled along the wind, net px climbed, and slope (rise per px, upwind to downwind) where it stopped
window.sortTest = (winds = [45, 70, 95, 140, 200], settle = 20) => winds.map((wind) => {
  const S = claudeSnowDay, { area } = S.state, seen = new Map(), g = (x) => S.state.ground.at(Math.max(0, Math.min(area.w - 1, x - area.x)));
  S.prefs.windMin = S.prefs.windMax = S.state.weather.wind = S.state.weather.toWind = wind; step(settle);
  const old = new Set(S.state.crumbs);
  for (let k = 0; k < 900; k++) {
    step(0.03);
    for (const p of S.state.crumbs) if (p.low && !old.has(p)) { const w = seen.get(p) || { x: p.x, z: g(p.x) }; w.to = p.x; seen.set(p, w); }
  }
  const out = { wind, aloft: S.state.crumbs.length };
  for (const [name, a, b] of [['small', 0.9, 1.19], ['middle', 1.19, 2.06], ['big', 2.06, 9]]) {
    const all = [...seen].filter(([p]) => p.r >= a && p.r < b), l = all.filter(([p]) => !S.state.crumbs.includes(p)).map(([, w]) => w), at = (f, q) => { const v = l.map(f).sort((x, y) => x - y); return +(v[Math.floor(v.length * q)] ?? NaN).toFixed(2); };
    const slope = (w) => (g(w.to + 12) - g(w.to - 12)) / 24;
    out[name] = { n: l.length, travel: [at((w) => w.to - w.x, 0.5), at((w) => w.to - w.x, 0.9)].map(Math.round), climb: [at((w) => g(w.to) - w.z, 0.5), at((w) => g(w.to) - w.z, 0.9)].map(Math.round), onLeadingEdge: +(l.filter((w) => slope(w) > 0.1).length / l.length).toFixed(2), inLee: +(l.filter((w) => slope(w) < -0.1).length / l.length).toFixed(2) };
  }
  return out;
});
// airTest(wind): mean wind just above the snow (share of the wind high above) on crests, leading edges, lee sides and in valleys,
// how often it blows backwards, updraft there, and arrows of the airflow drawn over the page
window.airTest = (wind = 95, seconds = 30) => {
  const S = claudeSnowDay, { area, ground } = S.state, w = ground.w, h = ground.h, kind = {};
  S.prefs.windMin = S.prefs.windMax = S.state.weather.wind = S.state.weather.toWind = wind; step(12);
  const mean = (i, d) => { let s = 0, n = 0; for (let k = Math.max(0, i - d); k <= Math.min(w - 1, i + d); k++) { s += h[k]; n++; } return s / n; };
  for (let t = 0; t < seconds * 2; t++) {
    step(0.5);
    for (let i = 30; i < w - 30; i += 10) {
      const slope = (h[i + 12] - h[i - 12]) / 24, out = h[i] - mean(i, 110), name = Math.abs(slope) < 0.15 ? (out > 8 ? 'crest' : out < -8 ? 'valley' : 'level') : slope > 0 ? 'leading' : 'lee';
      const [x, y] = S.feel(i, h[i] + 18), k = kind[name] ||= { x: [], y: [] }; k.x.push(x / wind); k.y.push(-y / wind);
    }
  }
  const film = document.createElement('canvas'); film.width = innerWidth; film.height = innerHeight;
  film.style.cssText = 'position:fixed;left:0;top:0;z-index:100001;background:#1a1a1a'; document.body.append(film);
  const c = film.getContext('2d'); c.fillStyle = '#777'; h.forEach((v, i) => c.fillRect(area.x + i, area.y + area.h - v, 1, v));
  for (let i = 10; i < w; i += 20) for (let z = h[i] + 10; z < area.h; z += 20) {
    const [x, y] = S.feel(i, z), a = area.x + i, b = area.y + area.h - z; c.strokeStyle = x * wind < 0 ? '#f66' : '#8cf';
    c.beginPath(); c.moveTo(a, b); c.lineTo(a + x * 0.16, b + y * 0.16); c.stroke(); c.fillStyle = c.strokeStyle; c.fillRect(a + x * 0.16 - 1, b + y * 0.16 - 1, 2, 2);
  }
  const q = (l, f) => +l.sort((a, b) => a - b)[Math.floor(l.length * f)].toFixed(2);
  return Object.fromEntries(Object.entries(kind).map(([n, k]) => [n, { along: [q(k.x, 0.05), q(k.x, 0.5), q(k.x, 0.95)], backwards: +(k.x.filter((v) => v < 0).length / k.x.length).toFixed(2), up: [q(k.y, 0.5), q(k.y, 0.95)] }]));
};
// slowTest(): wind falls evenly from 120 to 0 in 40 s. Per size: how many grains are left at each wind, and at which wind they stuck;
// `stuck` counts grains that stayed within 10 px for over 2 s without sticking
window.slowTest = () => {
  const S = claudeSnowDay, set = (v) => { S.prefs.windMin = S.prefs.windMax = S.state.weather.wind = S.state.weather.toWind = v; };
  const size = (p) => (p.r < 1.19 ? 0 : p.r < 2.06 ? 1 : 2), left = {}, ends = [[], [], []], at = new Map(), stuck = new Set();
  set(120); step(30);
  let last = [];
  for (let k = 0; k < 480; k++) {
    const v = Math.max(0, 120 - k * 0.3); set(v); step(0.1);
    const now = S.state.crumbs.filter((p) => p.low), live = new Set(now);
    for (const p of last) if (!live.has(p)) ends[size(p)].push(v);
    for (const p of now) { const a = at.get(p); if (!a || Math.abs(a.x - p.x) > 10) at.set(p, { x: p.x, k }); else if (k - a.k > 20) stuck.add(p); }
    if (k % 50 === 0 || k === 479) left[Math.round(v) + (k === 479 ? ' (8 s calm)' : '')] = [0, 1, 2].map((s) => now.filter((p) => size(p) === s).length);
    last = now;
  }
  const mid = (l) => { l = l.filter((v) => v < 60).sort((a, b) => a - b); return [l.length, l[l.length >> 1]?.toFixed()]; };
  return { leftSmallMiddleBig: left, stuckWindBelow60: ends.map(mid), stuck: stuck.size };
};
// mergeTest(wind): snow carried by the blown grains against the area they are drawn with (must stay below 1), the biggest rise of the surface
// in 5 s while it blows, and what the grains add once the wind stops dead: px2 added against px2 drawn, and the biggest rise
window.mergeTest = (wind = 95, seconds = 60) => {
  const S = claudeSnowDay, h = () => S.state.ground.h, set = (v) => { S.prefs.windMin = S.prefs.windMax = S.state.weather.wind = S.state.weather.toWind = v; };
  const drawn = (p) => Math.PI * p.r * p.r * 0.83, sum = (l, f) => l.reduce((a, p) => a + f(p), 0), rise = (a) => +Math.max(...h().map((v, i) => v - a[i])).toFixed(1);
  set(wind); step(20);
  const rises = [], counts = [], loads = [];
  for (let t = 0; t < seconds; t += 5) { const a = h().slice(); step(5); rises.push(rise(a)); const l = S.state.crumbs.filter((p) => p.ride !== undefined); counts.push(l.length); loads.push(sum(l, (p) => p.m) / (sum(l, drawn) || 1)); }
  const l = S.state.crumbs.filter((p) => p.low), a = h().slice(), all = sum([...a], (v) => v) + sum([...(S.state.ground.wait || [])], (v) => v) * 4, area = sum(l, drawn);
  // Per 60 px of page: how much the snow rose, against the grains last seen there
  const rested = [...h()].map(() => 0), last = new Map(), x0 = S.state.area.x;
  for (const p of S.state.crumbs) if (p.ride !== undefined) last.set(p, p.x - x0);
  const waited = new Float64Array(a.length), wait = S.state.ground.wait || []; for (let i = 0; i < a.length; i++) waited[i] = wait[i / 4 | 0] || 0;
  set(0); for (let k = 0; k < 240; k++) { step(0.05); for (const p of S.state.crumbs) if (last.has(p)) last.set(p, p.x - x0); }
  for (const [p, x] of last) if (rested[x | 0] !== undefined) rested[x | 0] += drawn(p);
  const spots = []; for (let i = 0; i + 60 <= a.length; i += 30) { let up = 0, seen = 0, before = 0; for (let k = i; k < i + 60; k++) { up += h()[k] - a[k]; seen += rested[k]; before += waited[k]; } spots.push([i, Math.round(up), Math.round(seen), Math.round(before)]); }
  spots.sort((p, q) => q[1] - p[1]);
  return { grains: counts.join(), carriedPerDrawn: +Math.max(...loads).toFixed(2), risesIn5s: rises.join(), afterStop: { drawn: Math.round(area), added: Math.round(sum([...h()], (v) => v) - all), owed: Math.round(S.state.ground.owed || 0), biggestRise: rise(a), topSpots_x_rose_drawn_waiting: spots.slice(0, 5) } };
};
