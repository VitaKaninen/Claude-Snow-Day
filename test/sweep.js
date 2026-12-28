// For /new?step, loaded 2 s after the page: sweepTest() runs scripted sweeps through the bottom snow and measures the waves
{
  const S = claudeSnowDay; S.CFG.maxFlakes = 0; S.prefs.storm = false; step(3);
  let px = 0, py = 0, shots = 0;
  const ground = () => S.state.ground, sum = (q) => [...q].reduce((a, b) => a + b, 0);
  const reset = () => {
    const g = ground();
    for (const k of ['h', 'firm']) g[k].fill(0);
    g.check = null; g.shaped = false; g.spare = g.owed = 0;
    S.skip(9000); S.skip(9000); step(3);
  };
  let button = 0;
  const move = (x, y) => {
    px = x; py = y;
    const e = new PointerEvent('pointermove', { bubbles: true, clientX: x, clientY: y, buttons: button });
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
    for (const v of document.querySelectorAll('canvas')) if (v !== film && v.height > 100 && v.style.pointerEvents === 'none') {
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
  let base = null, worst = 0, rise = 0, watch2 = () => {};
  const groundY = (x) => S.state.area.y + S.state.area.h - ground().at(x - S.state.area.x);
  const watch = () => { watch2();worst = Math.max(worst, crest()); ground().h.forEach((v, i) => { rise = Math.max(rise, v - base[i]); }); };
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
  // Packing must survive slow lifts and slanted strokes; only fast moves may throw
  window.strokeTest = () => {
    shots = 0;
    const out = {}, at = (x) => +ground().h[x].toFixed(1);
    const one = (name, points, speed) => {
      const h = ground().h.slice(), snow = total();
      let air = 0, high = 0;
      const old = watch2; watch2 = () => { for (const c of S.state.crumbs) if (c.slid === undefined) high = Math.max(high, groundY(c.x) - c.y); air = Math.max(air, S.state.crumbs.length); };
      sweep(points, speed); shot(name); step(3); watch2 = old;
      let moved = 0, rose = 0; ground().h.forEach((v, i) => { moved += Math.abs(v - h[i]); rose = Math.max(rose, v - h[i]); });
      out[name] = { at1000: at(1000), lumps: air, flewUp: Math.round(high), moved: Math.round(moved), rose: +rose.toFixed(1), lost: snow - total() };
    };
    reset(); base = ground().h.slice(); out.start = at(1000);
    one('press', [[1000, 640], [1000, 800]], 500);
    one('lift slowly (400 px/s)', [[1000, 800], [1000, 600]], 400);
    one('pack up and down x6 (700 px/s)', Array.from({ length: 13 }, (_, i) => [1000, i % 2 ? 790 : 660]), 700);
    one('slanted packing 40 deg (600 px/s)', Array.from({ length: 9 }, (_, i) => [900 + i * 25, i % 2 ? 760 : 670]), 600);
    one('slow push right (300 px/s)', [[800, 780], [1050, 780]], 300);
    one('fast flick up (2000 px/s)', [[1000, 830], [1000, 500]], 2000);
    one('fast sweep right (2000 px/s)', [[200, 790], [900, 790]], 2000);
    film.style.display = 'block';
    return out;
  };
  // Cut walls must stand for a minute, chunks must fly and break, a slow push must pile snow up
  window.solidTest = () => {
    shots = 0;
    const out = {}, snap = () => ground().h.slice(), chunks = () => S.state.crumbs.filter((c) => c.spin).map((c) => Math.round(c.r)).sort((a, b) => b - a);
    const steepest = () => { let m = 0; ground().h.forEach((v, i, h) => { if (i) m = Math.max(m, Math.abs(v - h[i - 1])); }); return +m.toFixed(1); };
    reset(); base = snap(); let snow = total();
    sweep([[1150, 640], [1150, 790]], 400); sweep([[1150, 790], [1150, 560]], 1800); step(0.1); shot('packed, then flung up');
    out.packedFling = { chunks: chunks(), all: S.state.crumbs.length, mass: Math.round(sum(S.state.crumbs.map((c) => c.m))) };
    step(8); shot('8 s later'); const a = snap(); out.wall = steepest(); step(60); const b = snap(); shot('1 min later'); out.changeInAMinute = +Math.max(...a.map((v, i) => Math.abs(v - b[i]))).toFixed(2); out.lost = snow - total();
    reset(); base = snap(); snow = total();
    sweep([[250, 700], [250, 830]], 1200); sweep([[200, 830], [330, 560]], 1800); step(0.1); shot('loose snow, slanted fling'); out.looseFling = { chunks: chunks(), all: S.state.crumbs.length };
    step(0.35); shot('0.35 s later'); step(4); shot('4 s later');
    sweep([[1250, 740], [900, 760]], 250); shot('slow push left'); step(3); shot('3 s later'); out.lost2 = snow - total();
    film.style.display = 'block';
    return out;
  };
  const press = (x, y) => { move(x, y); step(0.1); button = 1; (document.elementFromPoint(x, y) || document.body).dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, clientX: x, clientY: y, buttons: 1 })); };
  const letGo = () => { button = 0; dispatchEvent(new MouseEvent('mouseup', { bubbles: true })); };
  // A snowball grabbed at the bottom, swiped to and fro through the snow, then dropped from a height
  window.ballTest = (speed = 1500) => {
    shots = 0;
    const out = {}, snap = () => ground().h.slice();
    reset(); base = snap(); worst = rise = 0; out.before = +crest().toFixed();
    press(300, 800); out.held = !!S.state.held;
    sweep([[300, 800], [1050, 805], [300, 800], [1050, 805]], speed); shot('3 swipes'); out.worst = +worst.toFixed(); out.rise = +rise.toFixed();
    sweep([[1050, 805], [300, 800], [1050, 805], [300, 800]], speed); shot('6 swipes'); out.worst6 = +worst.toFixed(); out.rise6 = +rise.toFixed();
    step(3); out.after = +crest().toFixed(); out.radius = +(S.state.held?.r || 0).toFixed();
    sweep([[300, 800], [600, 480]], 700); step(1); shot('lifted'); const u = snap();
    letGo(); step(0.55); shot('falling or just hit'); step(0.3); shot('0.3 s on'); step(3); shot('3 s on');
    let top = 0, all = 0; snap().forEach((q, i) => { if (Math.abs(i - 600) < 150) { top = Math.max(top, q - u[i]); all += q - u[i]; } });
    out.dropRise = +top.toFixed(1); out.dropSnow = Math.round(all); out.balls = S.state.balls.length;
    step(60); shot('1 min on');
    film.style.display = 'block';
    return out;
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
