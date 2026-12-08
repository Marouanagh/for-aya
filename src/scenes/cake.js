import { heartBurst } from '../fx.js';
import { duck } from '../music.js';
import { sfx } from '../sfx.js';
import { sparkles } from '../fx.js';

const CAKE = `
  <svg viewBox="0 0 300 230" aria-hidden="true">
    <ellipse cx="150" cy="214" rx="140" ry="14" fill="var(--berry-faint)"/>
    <path d="M14 204h272" stroke="var(--berry)" stroke-width="4" stroke-linecap="round"/>
    <path d="M28 118h244v78a10 10 0 0 1-10 10H38a10 10 0 0 1-10-10z" fill="var(--blush)" stroke="var(--berry)" stroke-width="4" stroke-linejoin="round"/>
    <path d="M28 160h244" stroke="var(--blush-deep)" stroke-width="10"/>
    <g fill="var(--paper)" stroke="var(--berry)" stroke-width="2.5">
      <circle cx="60" cy="182" r="5"/><circle cx="110" cy="186" r="5"/><circle cx="160" cy="182" r="5"/><circle cx="210" cy="186" r="5"/><circle cx="250" cy="182" r="5"/>
    </g>
    <path d="M28 128q0-14 14-14h216q14 0 14 14v8q-8 10-16 0t-16 2q-8 14-18 0t-18 0q-10 16-20 0t-18 0q-8 12-18 0t-20 2q-10 14-20 0t-18 0q-10 12-20 0t-14 0q-8 10-14 0z" fill="var(--paper)" stroke="var(--berry)" stroke-width="4" stroke-linejoin="round"/>
    <path d="M56 44h188v64a6 6 0 0 1-6 6H62a6 6 0 0 1-6-6z" fill="var(--lavender)" stroke="var(--berry)" stroke-width="4" stroke-linejoin="round"/>
    <path d="M56 52q0-12 12-12h164q12 0 12 12v4q-8 10-16 0t-16 0q-8 12-18 0t-18 0q-8 14-18 0t-18 0q-8 12-18 0t-18 0q-8 10-16 0t-14 0z" fill="var(--paper)" stroke="var(--berry)" stroke-width="4" stroke-linejoin="round"/>
    <g fill="var(--blush-deep)" stroke="var(--berry)" stroke-width="2.5" stroke-linejoin="round">
      <path d="M100 86s-9-5.5-9-11a4.5 4.5 0 0 1 9-2 4.5 4.5 0 0 1 9 2c0 5.5-9 11-9 11z"/>
      <path d="M150 90s-9-5.5-9-11a4.5 4.5 0 0 1 9-2 4.5 4.5 0 0 1 9 2c0 5.5-9 11-9 11z"/>
      <path d="M200 86s-9-5.5-9-11a4.5 4.5 0 0 1 9-2 4.5 4.5 0 0 1 9 2c0 5.5-9 11-9 11z"/>
    </g>
  </svg>`;

export default function cake(el, api) {
  el.className = 'scene s-cake';
  const n = api.content.cake.candles;
  el.innerHTML = `
    <div class="scene__inner">
      <div class="cake-head" style="min-height:120px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:12px">
        <h2 class="finale-line">make a wish…</h2>
        <p class="hint cake-hint">then blow out the candles</p>
      </div>
      <div class="cake">
        <div class="candles">
          ${Array.from({ length: n }, (_, i) => `<button class="candle" type="button" aria-label="Blow out candle ${i + 1}"><span class="candle__stick"></span><span class="candle__flame"></span><span class="candle__smoke"></span></button>`).join('')}
        </div>
        ${CAKE}
      </div>
      <div class="cake-actions" style="display:flex;flex-direction:column;align-items:center;gap:8px;min-height:90px">
        <button class="btn btn--soft mic-btn" type="button">blow into the mic</button>
        <div class="mic-meter" hidden><i></i></div>
        <p class="hint mic-note">or tap each candle</p>
      </div>
    </div>`;

  const candles = [...el.querySelectorAll('.candle')];
  const micBtn = el.querySelector('.mic-btn');
  const meter = el.querySelector('.mic-meter');
  const meterBar = meter.querySelector('i');
  const note = el.querySelector('.mic-note');
  let stream = null, actx = null, raf = 0, done = false;
  const timers = [];
  let stopFx = null;

  function out(c) {
    if (c.classList.contains('is-out')) return;
    c.classList.add('is-out');
    c.disabled = true;
    sfx.puff();
    const r = c.getBoundingClientRect();
    sparkles(r.left + r.width / 2, r.top + 20, 5);
    if (candles.every((x) => x.classList.contains('is-out'))) celebrate();
  }
  candles.forEach((c) => c.addEventListener('click', () => out(c)));

  function stopMic() {
    cancelAnimationFrame(raf);
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
    actx?.close().catch(() => {});
    actx = null;
    duck(false);
  }

  micBtn.addEventListener('click', async () => {
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    } catch {
      note.textContent = 'no mic, no problem: tap each candle';
      micBtn.hidden = true;
      return;
    }
    duck(true);
    micBtn.hidden = true;
    meter.hidden = false;
    note.textContent = 'blow gently toward the bottom of your phone';
    const AC = window.AudioContext || window.webkitAudioContext;
    actx = new AC();
    const src = actx.createMediaStreamSource(stream);
    const an = actx.createAnalyser();
    an.fftSize = 1024;
    src.connect(an);
    const buf = new Float32Array(an.fftSize);
    let floor = 0.01, blowing = 0, nextOut = 0;
    const tick = (now) => {
      an.getFloatTimeDomainData(buf);
      let sum = 0;
      for (const v of buf) sum += v * v;
      const rms = Math.sqrt(sum / buf.length);
      floor = floor * 0.995 + Math.min(rms, 0.05) * 0.005; // adapt to room noise
      const level = Math.min(1, Math.max(0, (rms - floor * 1.5) * 9));
      meterBar.style.transform = `scaleX(${level.toFixed(3)})`;
      blowing = level > 0.32 ? blowing + 1 : Math.max(0, blowing - 2);
      if (blowing > 6 && now > nextOut) {
        const lit = candles.find((c) => !c.classList.contains('is-out'));
        if (lit) out(lit);
        nextOut = now + 140;
      }
      if (!done) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  });

  function celebrate() {
    if (done) return;
    done = true;
    stopMic();
    el.querySelector('.cake-actions').style.visibility = 'hidden';
    const head = el.querySelector('.cake-head');
    const title = api.content.cake.title;
    head.innerHTML = `<h1 class="cake-title" aria-label="${title}">${(() => { let i = 0; return title.split(' ').map((w) => `<span class="word">${[...w].map((ch) => `<span style="--i:${i++}">${ch}</span>`).join('')}</span>`).join(' '); })()}</h1>`;
    sfx.party();
    stopFx = heartBurst({ count: 90, y: 0.55 });
    timers.push(setTimeout(() => heartBurst({ count: 50, x: 0.25, y: 0.6 }), 500));
    timers.push(setTimeout(() => heartBurst({ count: 50, x: 0.75, y: 0.6 }), 800));
    timers.push(setTimeout(() => api.showNext('next ♡'), 1600));
  }

  return () => { stopMic(); timers.forEach(clearTimeout); stopFx?.(); };
}
