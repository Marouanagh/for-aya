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

/** A small puff of sparkles and tiny hearts at a screen point (DOM, transform/opacity only). */
export function sparkles(x, y, n = 8) {
  if (reduceMotion()) n = Math.min(n, 3);
  const box = document.createElement('div');
  box.className = 'sparkles';
  box.style.left = `${x}px`;
  box.style.top = `${y}px`;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.6;
    const d = 26 + Math.random() * 34;
    const s = document.createElement('i');
    s.className = i % 3 === 0 ? 'spk spk--heart' : 'spk';
    s.style.setProperty('--dx', `${Math.cos(a) * d}px`);
    s.style.setProperty('--dy', `${Math.sin(a) * d - 10}px`);
    s.style.setProperty('--r', `${Math.random() * 90 - 45}deg`);
    s.style.animationDelay = `${Math.random() * 60}ms`;
    box.appendChild(s);
  }
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 900);
}

/** Slow drifting doodle hearts behind a scene's content. */
export function ambient(el, n = 9) {
  const layer = document.createElement('div');
  layer.className = 'ambient';
  layer.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < n; i++) {
    const h = document.createElement('i');
    h.style.left = `${(i / n) * 100 + Math.random() * 8}%`;
    h.style.setProperty('--d', `${14 + Math.random() * 10}s`);
    h.style.setProperty('--delay', `-${Math.random() * 20}s`);
    h.style.setProperty('--s', `${0.6 + Math.random() * 0.8}`);
    layer.appendChild(h);
  }
  el.prepend(layer);
}
