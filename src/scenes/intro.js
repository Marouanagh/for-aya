import { svgSparkle, svgMoon, reduceMotion } from '../art.js';
import { startMusic } from '../music.js';
import { sfx } from '../sfx.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function type(el, text, speed, alive) {
  if (reduceMotion()) { el.textContent = text; return; }
  const caret = document.createElement('i');
  caret.className = 'caret';
  for (let i = 1; i <= text.length; i++) {
    if (!alive()) return;
    el.textContent = text.slice(0, i);
    el.appendChild(caret);
    await wait(text[i - 1] === '…' || text[i - 1] === '.' ? speed * 5 : speed + Math.random() * 40);
  }
  await wait(500);
  caret.remove();
}

export default function intro(el, api) {
  el.className = 'scene s-intro';
  const stars = Array.from({ length: 70 }, () => {
    const s = (Math.random() * 2.4 + 1).toFixed(1);
    return `<i class="star" style="left:${(Math.random() * 100).toFixed(1)}%;top:${(Math.random() * 85).toFixed(1)}%;--s:${s}px;--d:${(2 + Math.random() * 3).toFixed(1)}s;--delay:-${(Math.random() * 4).toFixed(1)}s"></i>`;
  }).join('');
  const sparkles = [[12, 18], [80, 30], [24, 70], [88, 78], [60, 12]]
    .map(([x, y], i) => `<i class="star star--big" style="left:${x}%;top:${y}%;--d:${3 + i * 0.6}s;--delay:-${i}s">${svgSparkle}</i>`).join('');
  el.innerHTML = `
    <div class="stars" aria-hidden="true">${stars}${sparkles}</div>
    <div class="moon" aria-hidden="true">${svgMoon}</div>
    <div class="scene__inner" style="position:relative">
      <h1 class="typed" aria-label="${api.content.intro[0]}"></h1>
      <p class="typed typed--sub"></p>
      <div class="intro-cta" style="min-height:96px"></div>
    </div>`;

  let live = true;
  const alive = () => live;
  const [l1, l2] = el.querySelectorAll('.typed');
  (async () => {
    await wait(700);
    await type(l1, api.content.intro[0], 110, alive);
    await type(l2, api.content.intro[1], 60, alive);
    if (!live) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn glow-btn fade-up';
    b.textContent = 'tap to begin ♡';
    b.addEventListener('click', () => {
      startMusic();
      sfx.sparkle();
      api.showMute();
      api.next();
    });
    el.querySelector('.intro-cta').appendChild(b);
  })();

  return () => { live = false; };
}
