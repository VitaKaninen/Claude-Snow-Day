// For /new?step, 2 s after load: snowmanTest() builds a three-ball snowman, moves the pointer near him, into his reach, up and down, and away;
// returns the arm's distance from the pointer and the waving, and shows eight enlarged pictures
window.snowmanTest = () => {
  const S = claudeSnowDay, film = document.createElement('canvas'), main = document.querySelector('main'), out = {}; let n = 0, clk = 5e6;
  step(3); S.prefs.storm = false;
  film.width = 1200; film.height = 640; film.style.cssText = 'position:fixed;left:0;top:0;z-index:100001;pointer-events:none'; const c = film.getContext('2d'); c.fillStyle = '#1a1a1a'; c.fillRect(0, 0, 1200, 640);
  const make = (r, on) => { const b = { x: 1000, y: on ? on.y - (on.r + r) * 0.84 : S.state.area.y + S.state.area.h - S.state.ground.at(1000) - r, vx: 0, vy: 0, mass: r * r * 1.6 * Math.PI, r, angle: 1, on: on || null, lean: 0, spin: 0, face: 0, scarf: false, gx: 0, gy: 0, hello: 0, waves: 1, hand: { side: 1, hold: 0, x: 0, y: 0 }, rest: !on, seed: 3 }; S.state.balls.push(b); return b; };
  const base = make(30), body = make(23, base), head = make(16, body); step(0.1);
  let mx = 0, my = 0;
  const move = (x, y) => { mx = x; my = y; clk += 33; const e = new PointerEvent('pointermove', { clientX: x, clientY: y, bubbles: true }); Object.defineProperty(e, 'timeStamp', { value: clk }); main.dispatchEvent(e); step(0.03); };
  const shot = (name) => {
    const x = (n % 4) * 300, y = (n++ / 4 | 0) * 320;
    for (const v of document.querySelectorAll('canvas')) if (v !== film && v.height > 100 && v.style.pointerEvents === 'none') { const k = v.width / innerWidth; c.drawImage(v, (body.x - 75) * k, (body.y - 80) * k, 150 * k, 160 * k, x, y, 300, 320); }
    c.fillStyle = '#fa0'; c.fillText(name, x + 8, y + 14); c.beginPath(); c.arc(x + (mx - body.x + 75) * 2, y + (my - body.y + 80) * 2, 4, 0, 7); c.fill(); c.fillStyle = '#1a1a1a';
    out[name] = { gap: Math.round(Math.hypot(head.hand.x - mx, head.hand.y - my)), hold: +head.hand.hold.toFixed(2), hello: +head.hello.toFixed(2), side: head.waves, balls: S.state.balls.length };
  };
  step(5); shot('mouse far');
  for (let k = 0; k <= 12; k++) move(700 + k * 15, body.y - 20); step(0.25); shot('near, left'); step(0.25); shot('waving');
  for (let k = 0; k <= 12; k++) move(880 + k * (body.x - 45 - 880) / 12, body.y - 15); step(0.4); shot('hand taken');
  const gaps = []; for (let k = 0; k < 60; k++) { move(body.x - 45, body.y - 12 + 18 * Math.sin(k / 3)); gaps.push(Math.hypot(head.hand.x - mx, head.hand.y - my)); if (k === 14) shot('shake: up or down'); if (k === 24) shot('shake: other way'); }
  out.worstGapShaking = Math.round(Math.max(...gaps.slice(10)));
  for (let k = 0; k <= 12; k++) move(body.x - 45 + k * 8, body.y - 100 + 40); for (let k = 0; k <= 8; k++) move(body.x + 45, body.y - 60 + k * 6); step(0.4); shot('right hand');
  for (let k = 0; k <= 12; k++) move(body.x + 45 + k * 25, body.y - 200); step(6); shot('gone');
  document.body.append(film); return out;
};
// bigTest(): grabs a ball on the bottom snow and drags it to and fro; returns its radius along the way, ms per frame, and what happens when it is dropped from high up
window.bigTest = (meters = 6000) => {
  const S = claudeSnowDay, main = document.querySelector('main'), out = { r: [] }; let clk = 8e6;
  step(3); S.skip(9000); S.skip(9000); step(1); S.prefs.storm = false;
  const { area } = S.state, top = (x) => area.y + area.h - S.state.ground.at(x), sum = () => Math.round([...S.state.ground.h].reduce((a, b) => a + b, 0));
  const send = (type, x, y) => { clk += 33; const e = new (type[0] === 'p' ? PointerEvent : MouseEvent)(type, { clientX: x, clientY: y, bubbles: true, cancelable: true, buttons: 1, button: 0 }); if (type[0] === 'p') Object.defineProperty(e, 'timeStamp', { value: clk }); main.dispatchEvent(e); };
  let x = 900, way = 1; send('pointermove', x, top(x) + 3); send('mousedown', x, top(x) + 3); step(0.1);
  const t = Date.now(); let n = 0;
  for (let d = 0; d < meters; d += 25) { x += way * 25; if (x > 1150 || x < 250) way = -way; const b = S.state.held; if (!b) { out.lostAt = d; break; } send('pointermove', x, top(x) - b.r * 0.8); step(0.03); n++; if (n % 40 === 0) out.r.push(Math.round(b.r)); }
  out.msPerFrame = +((Date.now() - t) / n).toFixed(1); const b = S.state.held; out.end = b && Math.round(b.r);
  if (b) { step(1); send('mouseup', x, 300); step(3); out.resting = S.state.balls.length; }
  return out;
};
