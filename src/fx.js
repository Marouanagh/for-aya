import { colors, drawHeart, reduceMotion } from './art.js';

/** Heart confetti on a fixed full-screen canvas. Returns a stop() function. */
export function heartBurst({ count = 70, x = 0.5, y = 0.45, spread = 1 } = {}) {
  if (reduceMotion()) count = Math.min(count, 12);
  const c = colors();
  const fills = [c.blushDeep, c.blush, c.peachDeep, c.lavenderDeep, c.butter, c.berrySoft];
  const cv = document.createElement('canvas');
  cv.className = 'fx';
  document.body.appendChild(cv);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = innerWidth, h = innerHeight;
  cv.width = w * dpr; cv.height = h * dpr;
  const ctx = cv.getContext('2d');
  ctx.scale(dpr, dpr);
  const ps = Array.from({ length: count }, () => {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2 * spread;
    const v = 380 + Math.random() * 520;
    return {
      x: w * x, y: h * y,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      s: 6 + Math.random() * 9, r: Math.random() * 6, vr: (Math.random() - 0.5) * 8,
      f: fills[(Math.random() * fills.length) | 0], life: 0, max: 2.2 + Math.random() * 1.4,
    };
  });
  let last = performance.now(), raf;
  const loop = (now) => {
    const dt = Math.min(0.033, (now - last) / 1000); last = now;
    ctx.clearRect(0, 0, w, h);
    let alive = 0;
    for (const p of ps) {
      p.life += dt;
      if (p.life > p.max) continue;
      alive++;
      p.vy += 700 * dt; p.vx *= 0.985; p.vy *= 0.985;
      p.x += p.vx * dt + Math.sin(p.life * 5 + p.r) * 0.6; p.y += p.vy * dt; p.r += p.vr * dt;
      ctx.save();
      ctx.globalAlpha = Math.min(1, (p.max - p.life) * 2);
      ctx.translate(p.x, p.y); ctx.rotate(Math.sin(p.r) * 0.6);
      drawHeart(ctx, 0, 0, p.s, p.f, c.berry, 1.6);
      ctx.restore();
    }
    if (alive) raf = requestAnimationFrame(loop); else cv.remove();
  };
  raf = requestAnimationFrame(loop);
  return () => { cancelAnimationFrame(raf); cv.remove(); };
}
