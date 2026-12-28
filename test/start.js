// For /new?step, loaded 2 s after the page: startTest([minutes...]) plays the start of winter with no input and films it (6 pictures a page);
// the numbers: flakes, share of box, limbs and ground that shows snow, and mean / highest px there. startTest.close(x, y, w, h) shows one part big
{
  const S = claudeSnowDay, film = document.createElement('canvas');
  film.width = 1359; film.height = 857; film.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;pointer-events:none;display:none'; document.body.append(film);
  const paint = (c, x, y, w, h, X, Y, W, H) => {
    c.fillStyle = '#1a1a1a'; c.fillRect(X, Y, W, H);
    const b = S.state.box, k = W / w; c.fillStyle = '#303030'; c.save(); c.beginPath(); c.rect(X, Y, W, H); c.clip(); c.fillRect(X + (b.x - x) * k, Y + (b.y - y) * k, b.w * k, b.h * k);
    for (const v of document.querySelectorAll('canvas')) if (v !== film && v.style.pointerEvents === 'none') { const q = v.width / innerWidth; c.drawImage(v, x * q, y * q, w * q, h * q, X, Y, W, H); }
    c.restore();
  };
  const about = (h, show) => { const a = [...h]; return `${Math.round(100 * a.filter((v) => v > show).length / a.length)}% ${(a.reduce((p, q) => p + q, 0) / a.length).toFixed(1)}/${Math.max(...a).toFixed(1)}`; };
  window.startTest = (minutes = [1, 3, 4.5, 6, 8.5, 12]) => {
    const out = [], c = film.getContext('2d'); let n = 0;
    for (const m of minutes) {
      step(Math.max(0, m * 60 - S.state.clock));
      const s = S.state;
      out.push(`${m} min: flow ${s.falling.toFixed(1)} flakes ${s.flakes.length} box ${about(s.drift.h, 0.5)} limbs ${about(s.oaks.flatMap((o) => o.limbs).flatMap((l) => [...l.load]), 0.7)} ground ${about(s.ground.h, 0.5)}`);
      paint(c, 0, 0, 1359, 857, (n % 3) * 453, (n / 3 | 0) % 2 * 428, 451, 284); c.fillStyle = '#fa0'; c.fillText(`${m} min`, (n % 3) * 453 + 215, (n / 3 | 0) % 2 * 428 + 12); n++;
    }
    film.style.display = 'block';
    return out.join('\n');
  };
  startTest.close = (x, y, w, h) => { paint(film.getContext('2d'), x, y, w, h, 0, 0, 1359, 1359 * h / w); film.style.display = 'block'; };
}
