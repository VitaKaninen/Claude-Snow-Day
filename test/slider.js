// The Snow slider of the test bar let go: mean falling speed (px/s), flakes, snow landing (px over the page's width per s).
// In /new?step (add &old for a saved copy): sliderTest(5)
window.sliderTest = (level, before = 15, after = 12) => {
  const { rig, state } = claudeSnowDay, out = [];
  const snow = () => { const { drift, ground } = claudeSnowDay.state; return (drift.h.reduce((a, b) => a + b, 0) + ground.h.reduce((a, b) => a + b, 0)) / ground.w; };
  const row = (at) => {
    const { flakes } = claudeSnowDay.state, was = new Map(flakes.map((f) => [f, f.y])), had = snow();
    step(0.5);
    let sum = 0, n = 0;
    for (const f of claudeSnowDay.state.flakes) { const y = was.get(f); if (y !== undefined && f.y > y) { sum += (f.y - y) / 0.5; n++; } }
    out.push(`${at}s ${(sum / n).toFixed(0)}px/s ${claudeSnowDay.state.flakes.length} ${((snow() - had) / 0.5).toFixed(2)}`);
  };
  rig.hold = true; rig.snow = 0; step(3); row('calm');
  rig.snow = level; step(before); row('on');
  rig.snow = 0;
  for (let t = 0; t < after; t += t < 4 ? 0.5 : 2) { row(t); if (t >= 4) step(1.5); }
  return `${level}x: ${out.join(' | ')}`;
};
