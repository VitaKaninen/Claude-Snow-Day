// In /new?step (or ?step&old) at 1359x857: boxTest() moves the pointer through the message box's snow, film strip and snow count.
// Nothing falls meanwhile. lost = snow gone from the whole page, px²; a ball counts as its loose snow (mass / 1.6)
window.boxTest = () => {
  const C = claudeSnowDay, S = () => C.state, sum = (a) => [...a].reduce((p, q) => p + q, 0), out = {};
  Object.assign(C.prefs, { storm: false, oak: 0, squall: false, scour: 0, gust: 0, gustLow: 0 }); C.CFG.maxFlakes = 0;
  step(3);
  const film = document.createElement('canvas'), g = film.getContext('2d'); let shots = 0, button = 0;
  film.width = 1359; film.height = 850; film.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;pointer-events:none'; film.hidden = true; document.body.append(film);
  const shot = (label) => {
    const n = shots++, x = n % 2 * 680, y = (n / 2 | 0) * 121, { box } = S();
    g.fillStyle = '#222'; g.fillRect(x, y, 678, 119);
    for (const v of document.querySelectorAll('canvas')) if (v !== film && v.height > 100 && v.style.pointerEvents === 'none') { const k = v.width / innerWidth; g.drawImage(v, (box.x - 12) * k, (box.y - 110) * k, 680 * k, 120 * k, x, y, 678, 119); }
    g.fillStyle = '#fa0'; g.fillText(label, x + 6, y + 12);
  };
  const lost = (l) => sum(l.firm) / 9, mass = () => { const { drift, ground, crumbs, balls } = S(); return sum(drift.h) + lost(drift) + (drift.spare || 0) + sum(ground.h) + lost(ground) + (ground.spare || 0) + (ground.owed || 0) + sum(crumbs.map((c) => c.m)) + sum(balls.map((b) => b.mass / 1.6)); };
  const move = (x, y) => { const e = new PointerEvent('pointermove', { bubbles: true, clientX: x, clientY: y, buttons: button }); Object.defineProperty(e, 'timeStamp', { value: performance.now() }); (document.elementFromPoint(x, y) || document.body).dispatchEvent(e); };
  const go = (points, speed) => { step(0.5); let [x, y] = points[0]; move(x, y); step(0.03); for (const [p, q] of points.slice(1)) { const n = Math.max(1, Math.ceil(Math.hypot(p - x, q - y) / (speed * 0.0334))); for (let i = 1; i <= n; i++) { move(x + (p - x) * i / n, y + (q - y) * i / n); step(0.03); } x = p; y = q; } };
  const run = (name, points, speed) => {
    const { box } = S(), s = S(); s.balls.splice(0); s.crumbs.splice(0); s.drift.h.fill(0); s.drift.firm.fill(0); s.drift.spare = 0; s.drift.extra = 0; s.ground.extra = 0;
    C.prefs.buildSpeed = 100; C.skip(2400); C.prefs.buildSpeed = 0; step(1); s.drift.extra = 0; s.ground.extra = 0; S().balls.splice(0);
    const before = mass(), was = sum(s.drift.h), top = Math.max(...s.drift.h);
    go(points.map(([x, z]) => [box.x + x, box.y - z]), speed); shot(name);
    const balls = S().balls.map((b) => +b.r.toFixed(1)), chunks = S().crumbs.length; step(5); shot(name + ', 5 s later');
    out[name] = { box: Math.round(was), boxAfter: Math.round(sum(S().drift.h)), lost: Math.round(before - mass()), topBefore: Math.round(top), topAfter: Math.round(Math.max(...S().drift.h)), balls: balls.join(), chunks, bad: [...S().drift.h].some(Number.isNaN) };
  };
  run('press down', [[300, 130], [300, 15], [300, 130]], 400);
  run('press through into the box', [[300, 130], [300, -60]], 400);
  run('move about inside the box', [[100, -40], [500, -30], [200, -60]], 700);
  run('slow sweep', [[40, 40], [560, 40]], 350);
  run('quick push', [[40, 30], [560, 30]], 750);
  run('fast sweep', [[40, 20], [600, 20]], 2000);
  run('flick up', [[330, -60], [330, 300]], 2000);
  film.hidden = false;
  return out;
};
