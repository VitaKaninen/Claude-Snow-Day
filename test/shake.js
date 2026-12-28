// In /new?step: shakeTest() loads the limbs, then swipes, drags and shakes the big tree's upper limb; prints the snow left on it
window.shakeTest = () => {
  const main = document.querySelector('main'), out = {};
  const fire = (type, x, y, buttons = 0, kind = MouseEvent) => {
    const e = new kind(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, buttons });
    Object.defineProperty(e, 'timeStamp', { value: performance.now() }); main.dispatchEvent(e);
  };
  const S = () => claudeSnowDay.state, tree = () => S().oaks.find((o) => o.way === 1), limb = () => tree().limbs[0];
  const sum = (l) => l.load.reduce((a, b) => a + b, 0), fill = () => { for (const o of S().oaks) for (const l of o.limbs) { l.shake = 0; l.load.forEach((_, i, a) => { a[i] = l.holds[i] * l.grip[i] * 0.7; }); } step(1.5); };
  // Page position of a cell, as the script places it when the tree hangs still enough
  const at = (i) => { const o = tree(), l = limb(), { area } = S(), [x0, y0] = l.at[0], c = (y) => Math.max(0, 1 - y / area.h), t = 1.6 * o.lean / area.h * c(y0) ** 0.6, dx = l.at[i][0] + l.sway * (i / l.n) ** 2 - x0, dy = l.at[i][1] + l.flex * (i / l.n) ** 2 - y0; return [area.x + x0 - o.lean * c(y0) ** 1.6 + dx * Math.cos(t) + dy * Math.sin(t), area.y + y0 - dx * Math.sin(t) + dy * Math.cos(t)]; };
  const move = (x, y, b) => { fire('pointermove', x, y, b, PointerEvent); step(0.03); };
  const run = (name, act) => {
    let left = 0, falls = 0, most = 0, least = 0;
    for (let n = 0; n < 6; n++) { fill(); const l = limb(), was = sum(l), before = l.falls; act(l, () => { most = Math.max(most, l.flex); least = Math.min(least, l.flex); }); left += sum(l) / was / 6; falls += (l.falls - before) / 6; }
    out[name] = `left ${left.toFixed(2)}, falls ${falls.toFixed(1)}, tip ${Math.round(least)} to ${Math.round(most)} px`;
  };
  const swipe = (speed, times) => (l, see) => { for (let n = 0; n < times; n++) { const [x, y] = at(Math.round(l.n * 0.7)), way = n % 2 ? -1 : 1; for (let d = -150; d <= 150; d += speed * 0.034) { move(x, y + way * d); see(); } } for (let n = 0; n < 40; n++) { step(0.034); see(); } };
  const hold = (path, seconds) => (l, see) => { const [x, y] = at(Math.round(l.n * 0.7)); move(x, y); step(0.3); move(x, y); fire('mousedown', x, y, 1); if (!S().gripped) throw new Error('not gripped'); for (let t = 0; t < seconds; t += 0.034) { const [a, b] = path(t); move(x + a, y + b, 1); see(); } fire('mouseup', x, y); if (S().gripped) throw new Error('not let go'); for (let n = 0; n < 60; n++) { step(0.034); see(); } };
  run('nothing', () => step(2));
  run('swipe 300', swipe(300, 1)); run('swipe 800', swipe(800, 1)); run('swipe 2500', swipe(2500, 1)); run('swipe 2500 x6', swipe(2500, 6));
  run('slow pull', hold((t) => [0, Math.min(60, 40 * t)], 2)); run('hold still', hold(() => [0, 0], 1));
  run('shake', hold((t) => [0, 40 * Math.sin(t * 22)], 2)); run('shake sideways', hold((t) => [40 * Math.sin(t * 22), 0], 2));
  return out;
};
