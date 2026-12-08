import { reduceMotion } from '../art.js';

const ENVELOPE = `
  <svg viewBox="0 0 300 210" aria-hidden="true">
    <path d="M6 18 150 120 294 18V196a8 8 0 0 1-8 8H14a8 8 0 0 1-8-8z" fill="var(--peach)" stroke="var(--berry)" stroke-width="4" stroke-linejoin="round"/>
    <path d="M6 200 122 108M294 200 178 108" stroke="var(--berry)" stroke-width="4" stroke-linecap="round"/>
    <path d="M20 190q10-6 20 0t20 0" fill="none" stroke="var(--peach-deep)" stroke-width="3" stroke-linecap="round"/>
    <path d="M250 182l4 8 9 1-6.5 6 1.5 9-8-4.5-8 4.5 1.5-9-6.5-6 9-1z" fill="var(--butter)" stroke="var(--berry)" stroke-width="2.5" stroke-linejoin="round"/>
  </svg>`;
const FLAP = `
  <svg viewBox="0 0 300 122" aria-hidden="true">
    <path d="M10 6h280a6 6 0 0 1 4 10L156 118a10 10 0 0 1-12 0L6 16a6 6 0 0 1 4-10z" fill="var(--peach-deep)" stroke="var(--berry)" stroke-width="4" stroke-linejoin="round"/>
  </svg>`;
const SEAL = `
  <svg viewBox="0 0 64 64" aria-hidden="true">
    <path d="M32 3c5 0 6 4 10 5s8-1 10 3-1 7 1 11 6 5 5 10-5 5-6 9 2 8-2 11-7 0-11 2-5 6-9 6-5-4-9-6-8 1-11-2 0-7-2-11-6-4-6-9 4-6 5-10-2-8 2-11 7 2 10-1S27 3 32 3z" fill="var(--berry-soft)" stroke="var(--berry)" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="32" cy="32" r="17" fill="none" stroke="var(--blush)" stroke-width="1.6" opacity=".6"/>
    <text x="32" y="42" text-anchor="middle" font-family="Caveat, cursive" font-weight="700" font-size="30" fill="var(--blush)">A</text>
  </svg>`;

export default function envelope(el, api) {
  el.className = 'scene s-envelope';
  const lines = api.content.letter;
  el.innerHTML = `
    <div class="scene__inner">
      <p class="hint env-hint">a letter came for you</p>
      <div class="env-wrap">
        <button class="env" type="button" aria-label="Open the envelope">
          <div class="env__back"></div>
          <div class="env__letter"></div>
          <div class="env__body">${ENVELOPE}</div>
          <div class="env__flap">${FLAP}</div>
          <div class="env__seal">${SEAL}</div>
        </button>
      </div>
      <p class="hint env-hint">tap the seal</p>
    </div>
    <article class="letter" aria-label="Letter">
      ${lines.map((l, i) => `<p class="ln ${i === lines.length - 1 && l.trim().startsWith('—') ? 'sign' : ''}">${l}</p>`).join('')}
    </article>`;

  const timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const btn = el.querySelector('.env');
  const letter = el.querySelector('.letter');
  let opened = false;

  btn.addEventListener('click', () => {
    if (opened) return;
    opened = true;
    el.querySelectorAll('.env-hint').forEach((h) => { h.style.opacity = '0'; });
    el.classList.add('is-open');
    const rm = reduceMotion();
    later(() => {
      el.classList.add('is-reading');
      // write the letter one line at a time
      let t = rm ? 0 : 700;
      letter.querySelectorAll('.ln').forEach((p) => {
        const dur = rm ? 0 : Math.min(3.2, 0.5 + p.textContent.length * 0.03);
        later(() => {
          p.style.setProperty('--dur', `${dur}s`);
          p.classList.add('is-writing');
          // keep the newest line in view on small screens
          if (letter.scrollHeight > letter.clientHeight) letter.scrollTo({ top: p.offsetTop - 40, behavior: rm ? 'auto' : 'smooth' });
        }, t);
        t += dur * 1000 + (rm ? 0 : 250);
      });
      later(() => api.showNext('next ♡'), t + 300);
    }, rm ? 50 : 1500);
  });

  return () => timers.forEach(clearTimeout);
}
