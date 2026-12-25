// For /new?step, loaded 2 s after the page: sweepTest() runs scripted sweeps through the bottom snow and measures the waves
{
  const S = claudeSnowDay; S.CFG.maxFlakes = 0; S.prefs.storm = false; step(3);
  let px = 0, py = 0, shots = 0;
  const ground = () => S.state.ground, sum = (q) => [...q].reduce((a, b) => a + b, 0);
  const reset = () => {
    const g = ground();
    for (const k of ['h', 'firm', 'raw']) g[k].fill(0);
    g.hold.fill(2.2); g.check = null; g.spare = g.owed = 0;
    S.skip(9000); S.skip(9000); step(3);
  };
  const move = (x, y) => {
    px = x; py = y;
    const e = new PointerEvent('pointermove', { bubbles: true, clientX: x, clientY: y });
    Object.defineProperty(e, 'timeStamp', { value: performance.now() });
    (document.elementFromPoint(x, y) || document.body).dispatchEvent(e);
  };
  const film = document.createElement('canvas');
  film.width = 1359; film.height = 850;
  film.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;pointer-events:none;display:none';
  document.body.append(film);
  const shot = (label) => {
    const c = film.getContext('2d'), r = shots++ % 8, x = (r % 2) * 680, y = (r / 2 | 0) * 212;
    c.fillStyle = '#222'; c.fillRect(x, y, 680, 212);
    for (const v of document.querySelectorAll('canvas')) if (v !== film && v.style.pointerEvents === 'none') {
      const k = v.width / innerWidth;
      c.drawImage(v, 0, 437 * k, 1359 * k, 420 * k, x, y, 679, 212);
    }
    c.fillStyle = '#fa0'; c.fillText(label, x + 300, y + 14);
    c.fillStyle = 'red'; c.fillRect(x + px / 2 - 2, y + (py - 437) / 2 - 2, 4, 4);
  };
  // Tallest crest: height above the higher of the two hollows within 80 px on either side
  const crest = () => {
    const h = ground().h;
    let m = 0;
    for (let i = 80; i < h.length - 80; i++) {
      let l = 1e9, r = 1e9;
      for (let k = 1; k <= 80; k++) { l = Math.min(l, h[i - k]); r = Math.min(r, h[i + k]); }
      m = Math.max(m, h[i] - Math.max(l, r));
    }
    return m;
  };
  let base = null, worst = 0, rise = 0;
  const watch = () => { worst = Math.max(worst, crest()); ground().h.forEach((v, i) => { rise = Math.max(rise, v - base[i]); }); };
  const sweep = (points, speed) => {
    step(0.4);
    let [x, y] = points[0];
    move(x, y); step(0.03);
    for (const [p, q] of points.slice(1)) {
      const n = Math.ceil(Math.hypot(p - x, q - y) / (speed * 0.0334));
      for (let i = 1; i <= n; i++) { move(x + (p - x) * i / n, y + (q - y) * i / n); step(0.03); watch(); }
      x = p; y = q;
    }
  };
  const total = () => Math.round(sum(ground().h) + sum(ground().firm) / 9 + sum(S.state.crumbs.map((c) => c.m)) + (ground().spare || 0) + (ground().owed || 0));
  const run = (name, points, speed) => {
    reset();
    base = ground().h.slice(); worst = rise = 0;
    const snow = total(), before = crest();
    sweep(points, speed); shot(name + ': end');
    for (let i = 0; i < 10; i++) { step(0.3); watch(); }
    shot(name + ': 3 s later');
    return { crestBefore: +before.toFixed(), crestWorst: +worst.toFixed(), crestAfter: +crest().toFixed(), rise: +rise.toFixed(), lost: snow - total(), bad: [...ground().h].some(Number.isNaN), crumbs: S.state.crumbs.length };
  };
  const back = [];
  for (let i = 0; i < 4; i++) back.push([100, 800], [1250, 800]);
  window.sweepTest = () => {
    shots = 0;
    const out = {
      right: run('fast right', [[60, 790], [1300, 790]], 2000),
      left: run('fast left', [[1300, 780], [60, 790]], 2000),
      back: run('back and forth', back, 2500),
      slow: run('slow right', [[60, 790], [1300, 790]], 500),
    };
    film.style.display = 'block';
    return out;
  };
}
