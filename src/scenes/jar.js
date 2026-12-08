import { sfx } from '../sfx.js';
import { sparkles } from '../fx.js';

const NOTE_COLORS = ['var(--blush)', 'var(--peach)', 'var(--lavender)', 'var(--butter)', 'var(--paper)'];

function jarSvg(n) {
  // folded notes stacked inside the jar, highest first so pulling removes from the top
  const notes = Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / 4), col = i % 4;
    const x = 52 + col * 30 + (row % 2) * 12;
    const y = 232 - row * 24;
    const rot = ((i * 37) % 50) - 25;
    return `<g class="jar-note" data-i="${i}" transform="translate(${x} ${y}) rotate(${rot})"><rect x="-14" y="-9" width="28" height="18" rx="2.5" fill="${NOTE_COLORS[i % NOTE_COLORS.length]}" stroke="var(--berry)" stroke-width="2.5"/><path d="M-14 0h28" stroke="var(--berry)" stroke-width="1.5" opacity=".35"/></g>`;
  }).reverse().join('');
  return `
  <svg viewBox="0 0 220 280" aria-hidden="true">
    <ellipse cx="110" cy="270" rx="84" ry="8" fill="var(--berry-faint)"/>
    <path d="M52 52h116v16q22 14 22 44v132a22 22 0 0 1-22 22H52a22 22 0 0 1-22-22V112q0-30 22-44z" fill="var(--sky)" fill-opacity=".35"/>
    ${notes}
    <path d="M52 52h116v16q22 14 22 44v132a22 22 0 0 1-22 22H52a22 22 0 0 1-22-22V112q0-30 22-44z" fill="none" stroke="var(--berry)" stroke-width="4" stroke-linejoin="round"/>
    <path d="M44 100q0-18 14-26M44 130v80" stroke="var(--white)" stroke-width="7" stroke-linecap="round" opacity=".8"/>
    <rect x="44" y="26" width="132" height="30" rx="8" fill="var(--peach-deep)" stroke="var(--berry)" stroke-width="4"/>
    <path d="M58 26v30M76 26v30M94 26v30M112 26v30M130 26v30M148 26v30M164 26v30" stroke="var(--berry)" stroke-width="2" opacity=".25"/>
    <path d="M110 40c-14-14-30-6-26 4s26 0 26-4zm0 0c14-14 30-6 26 4s-26 0-26-4z" fill="var(--blush-deep)" stroke="var(--berry)" stroke-width="3" stroke-linejoin="round"/>
    <path d="M104 44l-8 22M116 44l8 22" stroke="var(--berry)" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}

export default function jar(el, api) {
  el.className = 'scene s-jar';
  const reasons = api.content.reasons;
  el.innerHTML = `
    <div class="scene__inner">
      <h2>reasons I love you</h2>
      <button class="jar" type="button" aria-label="Pull a note from the jar">${jarSvg(reasons.length)}</button>
      <p class="hint jar-hint">tap the jar</p>
    </div>`;

  const jarBtn = el.querySelector('.jar');
  const hint = el.querySelector('.jar-hint');
  let i = 0;
  let current = null;
  const timers = [];

  function pull() {
    if (current) {
      const old = current;
      old.classList.remove('is-flying');
      old.classList.add('is-gone');
      sfx.paper();
      timers.push(setTimeout(() => old.remove(), 420));
      current = null;
      if (i >= reasons.length) return;
      return;
    }
    if (i >= reasons.length) return;
    jarBtn.classList.remove('is-shaking');
    void jarBtn.offsetWidth;
    jarBtn.classList.add('is-shaking');
    const svgNote = el.querySelector(`.jar-note[data-i="${reasons.length - 1 - i}"]`);
    if (svgNote) svgNote.style.opacity = '0';
    const n = document.createElement('div');
    n.className = 'note is-flying';
    n.setAttribute('role', 'button');
    n.setAttribute('tabindex', '0');
    n.setAttribute('aria-label', 'Fold the note away');
    n.innerHTML = `<p>${reasons[i]}</p><small>${i + 1} of ${reasons.length}</small>`;
    n.addEventListener('click', pull);
    n.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pull(); } });
    el.appendChild(n);
    current = n;
    i++;
    sfx.rattle();
    timers.push(setTimeout(() => { sfx.unfold(); const r = n.getBoundingClientRect(); sparkles(r.left + r.width / 2, r.top + r.height / 2, 12); }, 600));
    hint.textContent = i < reasons.length ? 'tap the note, then the jar again' : 'that was the last one in the jar. there are more, I promise.';
    if (i === 3 || (i === reasons.length && i < 3)) api.showNext('next ♡', { soft: true });
    if (i === reasons.length) api.showNext('next ♡');
  }

  jarBtn.addEventListener('click', pull);
  return () => timers.forEach(clearTimeout);
}
