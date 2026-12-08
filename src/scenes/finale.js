import { colors, drawChar, drawHeart, reduceMotion } from '../art.js';
import { heartBurst } from '../fx.js';
import { sfx } from '../sfx.js';

function walkScene(canvas) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let w = 0, h = 0;
  const size = () => {
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  size();
  const c = colors();
  const rm = reduceMotion();
  const hearts = [];
  let t = rm ? 10 : 0, last = performance.now(), raf, hugged = false;
  const loop = (now) => {
    const dt = Math.min(0.033, (now - last) / 1000); last = now;
    t += dt;
    ctx.clearRect(0, 0, w, h);
    const r = Math.min(34, h * 0.22);
    const ground = h - 14;
    const mid = w / 2;
    const walk = Math.min(1, t / 3.2);
    const ease = 1 - Math.pow(1 - walk, 2.2);
    const gap = r * 1.75;
    const meX = 24 + r + (mid - gap / 2 - 24 - r) * ease + (walk >= 1 ? r * 0.12 : 0);
    const ayaX = w - 24 - r - (w - 24 - r - (mid + gap / 2)) * ease - (walk >= 1 ? r * 0.12 : 0);
    const moving = walk < 1;
    const bob = moving ? Math.abs(Math.sin(t * 9)) * r * 0.18 : 0;
    const hug = walk >= 1 ? Math.min(1, (t - 3.2) * 3) : 0;
    if (hug >= 1 && !hugged) {
      hugged = true;
      sfx.sparkle();
      for (let k = 0; k < 10; k++) hearts.push({ x: mid, y: ground - r * 2, vx: (Math.random() - 0.5) * 90, vy: -60 - Math.random() * 80, life: 0, s: 6 + Math.random() * 6 });
    }
    if (hugged && Math.random() < dt * 2.2) hearts.push({ x: mid + (Math.random() - 0.5) * r, y: ground - r * 2.2, vx: (Math.random() - 0.5) * 30, vy: -40 - Math.random() * 30, life: 0, s: 5 + Math.random() * 5 });

    // shadows
    ctx.fillStyle = c.berryFaint;
    for (const x of [meX, ayaX]) { ctx.beginPath(); ctx.ellipse(x, ground + 2, r * 0.9, r * 0.16, 0, 0, Math.PI * 2); ctx.fill(); }
    const squeeze = 1 + hug * 0.06 * (1 + Math.sin(t * 4) * 0.3);
    drawChar(ctx, ayaX, ground - bob, r, { kind: 'aya', t, run: moving ? 0.6 : 0, facing: -1, sx: 1 / squeeze, sy: squeeze, eyes: hug > 0.5 ? 'happy' : 'open' });
    drawChar(ctx, meX, ground - bob, r, { kind: 'me', t: t + 0.4, run: moving ? 0.6 : 0, facing: 1, sx: 1 / squeeze, sy: squeeze, eyes: hug > 0.5 ? 'happy' : 'open' });

    for (let k = hearts.length - 1; k >= 0; k--) {
      const p = hearts[k];
      p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.98;
      if (p.life > 2.2) { hearts.splice(k, 1); continue; }
      ctx.globalAlpha = Math.min(1, 2.2 - p.life);
      drawHeart(ctx, p.x + Math.sin(p.life * 4) * 4, p.y, p.s, c.blushDeep, c.berry, 1.6);
      ctx.globalAlpha = 1;
    }
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  addEventListener('resize', size);
  return () => { cancelAnimationFrame(raf); removeEventListener('resize', size); };
}

export default function finale(el, api) {
  el.className = 'scene s-finale';
  const f = api.content.finale;
  el.innerHTML = `
    <div class="scene__inner">
      <div class="walk"><canvas aria-label="Two little bunnies walk toward each other and hug"></canvas></div>
      <div><p class="finale-route">${f.route}</p><p class="finale-line">${f.km},<span class="hand">${f.line}</span></p></div>
      <div>
        <p class="hint" style="margin-bottom:8px">${f.countdownLabel}</p>
        <div class="countdown" role="timer" aria-live="off">
          <div><b data-u="d">0</b><span>days</span></div>
          <div><b data-u="h">0</b><span>hours</span></div>
          <div><b data-u="m">0</b><span>min</span></div>
          <div><b data-u="s">0</b><span>sec</span></div>
        </div>
      </div>
      <div class="finale-actions">
        <button class="btn hug-btn" type="button">send me a hug</button>
        <p class="toast" aria-live="polite"></p>
        <button class="link replay" type="button">replay from the start</button>
      </div>
    </div>`;

  const stopWalk = walkScene(el.querySelector('canvas'));
  const target = new Date(f.nextMeeting).getTime();
  const units = Object.fromEntries([...el.querySelectorAll('.countdown b')].map((b) => [b.dataset.u, b]));
  const tick = () => {
    let s = Math.max(0, Math.floor((target - Date.now()) / 1000));
    if (!s) { el.querySelector('.countdown').previousElementSibling.textContent = 'today we finally meet ♡'; }
    const d = Math.floor(s / 86400); s -= d * 86400;
    const h = Math.floor(s / 3600); s -= h * 3600;
    const m = Math.floor(s / 60); s -= m * 60;
    units.d.textContent = d; units.h.textContent = h; units.m.textContent = m; units.s.textContent = s;
  };
  tick();
  const iv = setInterval(tick, 1000);

  const toast = el.querySelector('.toast');
  el.querySelector('.hug-btn').addEventListener('click', async () => {
    heartBurst({ count: 60, y: 0.7 });
    sfx.hug();
    toast.textContent = 'hug on its way ♡';
    const text = f.hugText;
    const url = f.whatsapp ? `https://wa.me/${f.whatsapp}?text=${encodeURIComponent(text)}` : null;
    setTimeout(async () => {
      if (url) { window.open(url, '_blank'); return; }
      if (navigator.share) { try { await navigator.share({ text }); } catch { /* she closed the sheet */ } return; }
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
    }, 700);
  });
  el.querySelector('.replay').addEventListener('click', () => api.restart());

  return () => { stopWalk(); clearInterval(iv); };
}
