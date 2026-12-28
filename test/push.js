// In /new?step at 1359x857: pushTest(name) films one stroke through the snow (6 pictures) and counts snow. Names: keys of CASES
// lost = snow gone from the page, px2 (a ball counts as its loose snow); pop = most a column rose in one frame behind the pointer
{
  const C = claudeSnowDay, S = () => C.state, sum = (a) => [...a].reduce((p, q) => p + q, 0);
  Object.assign(C.prefs, { storm: false, oak: 0, squall: false, scour: 0, gust: 0, gustLow: 0 }); C.CFG.maxFlakes = 0;
  step(3);
  document.getElementById('film')?.remove();
  const film = document.createElement('canvas'), g = film.getContext('2d'); let shots = 0, button = 0, mx = 0, my = 0;
  film.id = 'film'; film.width = 1359; film.height = 850; film.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;pointer-events:none;background:#000'; film.hidden = true; document.body.append(film);
  const where = (low) => { const { box, area } = S(); return low ? { x: area.x + 100, y: area.y + area.h, w: 900 } : { x: box.x - 40, y: box.y, w: 740 }; };
  const shot = (label, low) => {
    const o = where(low), k = 679 / o.w, high = 283 / k, top = o.y - high * (low ? 1 : 0.85), n = shots++, x = n % 2 * 680, y = (n >> 1) * 284;
    g.save(); g.beginPath(); g.rect(x, y, 679, 283); g.clip(); g.fillStyle = '#1a1a1a'; g.fillRect(x, y, 679, 283);
    if (!low) { g.fillStyle = '#303030'; g.fillRect(x + 40 * k, y + 283 * 0.85, 656 * k, 60); }
    for (const v of document.querySelectorAll('canvas')) if (v !== film && v.height > 100 && v.style.pointerEvents === 'none') { const q = v.width / innerWidth; g.drawImage(v, o.x * q, top * q, o.w * q, high * q, x, y, 679, 283); }
    g.fillStyle = 'red'; g.fillRect(x + (mx - o.x) * k - 4, y + (my - top) * k - 4, 8, 8);
    g.fillStyle = '#fa0'; g.font = '24px sans-serif'; g.fillText(label, x + 6, y + 26); g.restore();
  };
  const lost = (l) => sum(l.firm) / 9 + sum(l.h) + (l.spare || 0);
  const mass = () => { const { drift, ground, crumbs, balls } = S(); return lost(drift) + lost(ground) + (ground.owed || 0) + sum(crumbs.map((c) => c.m)) + sum(balls.map((b) => b.mass / 1.6)); };
  const move = (x, y) => { mx = x; my = y; const e = new PointerEvent('pointermove', { bubbles: true, clientX: x, clientY: y, buttons: button }); Object.defineProperty(e, 'timeStamp', { value: performance.now() }); (document.elementFromPoint(x, y) || document.body).dispatchEvent(e); };
  const reset = (skip) => {
    const s = S();
    s.balls.splice(0); s.crumbs.splice(0);
    for (const l of [s.drift, s.ground]) { l.h.fill(0); l.firm.fill(0); l.spare = l.extra = 0; }
    C.prefs.buildSpeed = 100; C.skip(skip); C.prefs.buildSpeed = 0; step(1);
    S().balls.splice(0); s.drift.extra = s.ground.extra = 0;
  };
  // points: [x, z] from the layer's left end and floor; z as a function gets the snow's height there
  const stroke = (layer, low, points, speed, every) => {
    const { box, area } = S(), ox = low ? area.x : box.x, base = low ? area.y + area.h : box.y, z = (q, x) => base - (typeof q === 'function' ? q(layer.at(x)) : q);
    let [x] = points[0], pop = 0, n = 0;
    step(0.5); move(ox + x, z(points[0][1], x)); step(0.03);
    const total = sum(points.slice(1).map((p, i) => Math.abs(p[0] - points[i][0])));
    let gone = 0, next = every;
    for (let i = 1; i < points.length; i++) {
      const [to] = points[i], way = Math.sign(to - x) || 1;
      while ((to - x) * way > 0) {
        const by = Math.min(speed * 0.0334, Math.abs(to - x)), was = layer.h.slice();
        const flat = typeof points[i][1] === 'function' ? points[i][1] : (v) => points[i][1];
        x += way * by; gone += by; move(ox + x, z(flat, x)); step(0.03); n++;
        for (let c = 0; c < layer.w; c++) if ((c - x) * way < -20) pop = Math.max(pop, layer.h[c] - was[c]);
        if (gone / total > next) { shot(Math.round(x) + ' px', low); next += every; }
      }
    }
    return pop;
  };
  const CASES = {
    boxLow: [2400, 0, [[-10, 6], [690, 6]], 300], boxMid: [2400, 0, [[5, 25], [400, 25]], 300], boxTop: [2400, 0, [[60, (h) => h + 1], [600, (h) => h + 1]], 300],
    boxLevel: [2400, 0, [[60, 52], [600, 52]], 300], thinTop: [700, 0, [[30, (h) => h + 2], [620, (h) => h + 2]], 300], thinLow: [700, 0, [[-10, 1], [690, 1]], 300],
    groundLow: [2400, 1, [[200, 8], [900, 8]], 400], groundTop: [2400, 1, [[200, (h) => h], [900, (h) => h]], 400],
  };
  window.pushTest = (name, speed) => {
    const [skip, low, points, usual] = CASES[name];
    reset(skip); shots = 0; film.hidden = false; g.clearRect(0, 0, 1359, 850);
    const s = S(), layer = low ? s.ground : s.drift, before = mass(), top = layer.peak(), mean = sum(layer.h) / layer.w, pop = stroke(layer, low, points, speed || usual, 0.19);
    const balls = S().balls.map((b) => [Math.round(b.x), +b.r.toFixed(1)]), after = mass();
    step(4); shot('4 s later', low);
    return { mean: +mean.toFixed(1), top: Math.round(top), balls, pop: +pop.toFixed(1), lost: Math.round(before - after), lostLater: Math.round(before - mass()), of: Math.round(before), left: +(sum(layer.h) / layer.w).toFixed(1), topAfter: Math.round(layer.peak()), bad: layer.h.some(Number.isNaN) };
  };
  // Going for a ball of radius r at `speed` px/s and clicking when the pointer is over it: how far it had moved, and whether it was caught
  window.pickTest = (skip = 700, speed = 500) => [6, 9, 14, 22, 35].flatMap((r) => [0, 0.4].map((off) => {
    reset(skip);
    const { box, drift } = S(), press = (x, y) => (document.elementFromPoint(x, y) || document.body).dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, clientX: x, clientY: y, buttons: 1 }));
    // Any ball: pick one up from the snow and give it the size
    move(box.x + 400, box.y - drift.at(400) + 1); press(mx, my); const b = S().held; if (!b) return { r, none: true };
    b.mass = r * r * 1.6 * Math.PI; b.r = r; dispatchEvent(new MouseEvent('mouseup', { bubbles: true })); b.y = box.y - drift.at(400) - r - 1; b.vx = b.vy = 0; move(box.x + 100, box.y - 200); step(2); if (!S().balls.includes(b)) return { r, off, gone: true };
    const from = b.x, aim = b.x - r * off;
    // A hand slows down before it clicks
    for (let x = box.x + 150; x < aim - 0.5; x += Math.min(speed * 0.0334, 0.5 + (aim - x) * 0.25)) { move(x, b.y); step(0.03); }
    move(aim, b.y); step(0.15);
    const moved = +(b.x - from).toFixed(1); press(mx, my); const held = S().held === b;
    dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
    return { r, off, moved, held, sizes: S().balls.map((q) => Math.round(q.r)).join(), balls: S().balls.length };
  }));
}
// A ball already lying there: pushed out of its own pit, then up a hill of 50 px and let go just past the top. [column, height of its foot, radius]
window.hillTest = () => {
  const C = claudeSnowDay, S = () => C.state, { box, drift } = S(), out = {};
  Object.assign(C.prefs, { storm: false, oak: 0, squall: false, scour: 0, gust: 0, gustLow: 0 }); C.CFG.maxFlakes = 0;
  C.prefs.buildSpeed = 100; C.skip(2400); C.prefs.buildSpeed = 0; step(1);
  const move = (x, y) => { const e = new PointerEvent('pointermove', { bubbles: true, clientX: x, clientY: y }); Object.defineProperty(e, 'timeStamp', { value: performance.now() }); (document.elementFromPoint(x, y) || document.body).dispatchEvent(e); };
  const put = (c, r) => {
    S().balls.splice(0); const x = box.x + c, y = box.y - drift.at(c) + 1;
    move(x, y); (document.elementFromPoint(x, y) || document.body).dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, clientX: x, clientY: y, buttons: 1 }));
    const b = S().held; b.r = r; b.mass = r * r * 1.6 * Math.PI; dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
    Object.assign(b, { x, y: box.y - drift.at(c) - r - 1, vx: 0, vy: 0 }); move(box.x, box.y - 250); step(1.5); return b;
  };
  const at = (b) => [Math.round(b.x - box.x), Math.round(box.y - b.y - b.r), +b.r.toFixed(1)], go = (b, from, to) => { for (let x = from; x < to; x += 8) { move(box.x + x, b.y + 4); step(0.03); } };
  let b = put(200, 14); go(b, 140, 400); out.pushedTo400 = at(b);
  drift.firm.fill(0); drift.h.forEach((v, i) => { drift.h[i] = 20 + 50 * Math.exp(-(((i - 300) / 60) ** 2)); });
  b = put(120, 12); go(b, 60, 335); out.pastTop = at(b); step(4); out.later = at(b);
  return out;
};
