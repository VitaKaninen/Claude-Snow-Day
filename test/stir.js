// For /new?step, 2 s after load: stirTest(wind) sweeps the pointer in calm air (or wind), draws the stirred air (blue, length = speed) and
// the flakes' paths (orange) at four moments, and returns its strongest speed over time and ms per frame
window.stirTest = (wind = 0, path = [[250, 180], [1050, 230]], ms = 500) => {
  const S = claudeSnowDay; S.prefs.storm = false; S.prefs.windMin = S.prefs.windMax = S.state.weather.wind = S.state.weather.toWind = wind; step(2);
  const film = document.createElement('canvas'); film.width = innerWidth; film.height = innerHeight;
  film.style.cssText = 'position:fixed;left:0;top:0;z-index:100001;background:#1a1a1a;pointer-events:none';
  const c = film.getContext('2d'), power = [], trails = S.state.flakes.map((f) => [f, []]);
  const look = (r) => {
    c.save(); c.translate((r % 2) * 680, (r / 2 | 0) * 428); c.scale(0.5, 0.5);
    const { area, ground } = S.state; c.fillStyle = '#777'; ground.h.forEach((v, i) => c.fillRect(i, area.h - v, 1, v));
    for (let x = 10; x < area.w; x += 20) for (let y = 10; y < area.h - ground.at(x); y += 20) {
      const [a, b] = S.feel(x, area.h - y); if (Math.hypot(a - wind, b) < 5) continue;
      c.strokeStyle = c.fillStyle = '#8cf'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + a * 0.2, y + b * 0.2); c.stroke(); c.fillRect(x + a * 0.2 - 2, y + b * 0.2 - 2, 4, 4);
    }
    c.strokeStyle = '#fa0'; for (const [, t] of trails) { c.beginPath(); t.forEach((p, k) => (k && Math.hypot(p[0] - t[k - 1][0], p[1] - t[k - 1][1]) > 60 ? c.moveTo(...p) : c.lineTo(...p))); c.stroke(); t.length = 0; }
    c.restore();
  };
  const go = (n) => { for (let k = 0; k < n; k++) { step(0.03); for (const [f, t] of trails) t.push([f.x, f.y]); } };
  const n = Math.round(ms / 33), at = (t) => { const q = t * (path.length - 1), i = Math.min(path.length - 2, q | 0); return [0, 1].map((k) => path[i][k] + (path[i + 1][k] - path[i][k]) * (q - i)); };
  const t0 = performance.timeOrigin + performance.now();
  for (let k = 0; k <= n; k++) {
    const [x, y] = at(k / n), e = new PointerEvent('pointermove', { clientX: x, clientY: y, bubbles: true });
    Object.defineProperty(e, 'timeStamp', { value: 1e6 + (window.stirClock = (window.stirClock || 0) + 33) }); document.querySelector('main').dispatchEvent(e); go(1);
  }
  look(0); power.push(S.state.stir?.power | 0);
  for (const r of [1, 2, 3]) { go(r === 1 ? 15 : 30); look(r); power.push(S.state.stir?.power | 0); }
  document.body.append(film);
  const from = Date.now(); go(30); const cost = (Date.now() - from) / 30; go(300);
  return { power, frameMs: cost, goneAfter10s: !S.state.stir, bad: S.state.flakes.some((f) => Number.isNaN(f.x + f.y)) };
};
// flurryTest(height, speed): in calm air, moves the pointer back and forth `height` px above the bottom snow; returns grains raised, how high they
// got, how much the snow changed and whether any was lost; leaves the page as it was 0.3 s after the last move
window.flurryTest = (height = 60, speed = 1200, strokes = 4) => {
  const S = claudeSnowDay, { area } = S.state, g = () => S.state.ground, sum = (l, f) => [...l].reduce((a, v) => a + f(v), 0); S.prefs.storm = false;
  const total = () => sum(g().h, (v) => v) + sum(g().firm, (v) => v / 9) + sum(g().wait || [], (v) => v * 4) + sum(S.state.crumbs, (c) => c.m) + (g().owed || 0) + (g().loft || 0) + (g().dust || 0);
  const before = g().h.slice(), snow = total(), main = document.querySelector('main'); let most = 0, high = 0, wind = 0;
  const watch = () => { step(0.03); most = Math.max(most, S.state.crumbs.length); wind = Math.max(wind, S.state.stir?.power || 0); for (const p of S.state.crumbs) high = Math.max(high, area.y + area.h - g().at(p.x - area.x) - p.y); };
  let x = 850, way = 1;
  for (let k = 0; k < strokes * 450 / speed / 0.033; k++) {
    x += way * speed * 0.033; if (x > 1250 || x < 800) way = -way;
    const e = new PointerEvent('pointermove', { clientX: x, clientY: area.y + area.h - g().at(Math.max(0, Math.min(area.w - 1, x - area.x))) - height, bubbles: true });
    Object.defineProperty(e, 'timeStamp', { value: 3e6 + (window.stirClock = (window.stirClock || 0) + 33) }); main.dispatchEvent(e); watch();
  }
  for (let k = 0; k < 10; k++) watch();
  return { most, high: Math.round(high), wind: Math.round(wind), rose: +Math.max(...g().h.map((v, i) => v - before[i])).toFixed(1), fell: +Math.min(...g().h.map((v, i) => v - before[i])).toFixed(1), lost: Math.round(snow - total()) };
};
