import { storyIcons, picColors, reduceMotion } from '../art.js';
import { sfx } from '../sfx.js';
import { sparkles } from '../fx.js';

export default function story(el, api) {
  el.className = 'scene s-story';
  const items = api.content.story;
  el.innerHTML = `
    <div class="scene__inner">
      <h2>our story so far</h2>
      <button class="deck" type="button" aria-label="Next memory">
        <div class="deck__back"></div>
      </button>
      <div class="dots" aria-hidden="true">${items.map(() => '<i></i>').join('')}</div>
      <p class="hint">tap the photo</p>
    </div>`;

  const deck = el.querySelector('.deck');
  const dots = [...el.querySelectorAll('.dots i')];
  const hint = el.querySelector('.hint');
  let i = -1;
  let card = null;
  const timers = [];

  function make(k) {
    const m = items[k];
    const c = document.createElement('div');
    c.className = 'polaroid is-entering';
    c.style.setProperty('--r', `${k % 2 ? 2.5 : -2.5}deg`);
    c.innerHTML = `
      <span class="tape tape--l"></span><span class="tape tape--r"></span>
      <div class="polaroid__pic" style="--pic:${picColors[k % picColors.length]}">${storyIcons[m.icon] || storyIcons.heart}</div>
      <div class="polaroid__cap">
        <p class="polaroid__date">${m.date}</p>
        <h3 class="polaroid__title">${m.title}</h3>
        <p class="polaroid__text">${m.text}</p>
      </div>`;
    return c;
  }

  function advance() {
    if (i >= items.length - 1) return;
    i++;
    if (card) {
      sfx.flip();
      const r = deck.getBoundingClientRect();
      timers.push(setTimeout(() => sparkles(r.left + r.width / 2, r.top + r.height * 0.4, 10), 250));
      const old = card;
      old.classList.add('is-leaving');
      timers.push(setTimeout(() => old.remove(), 600));
    }
    card = make(i);
    deck.appendChild(card);
    requestAnimationFrame(() => requestAnimationFrame(() => card.classList.remove('is-entering')));
    dots.forEach((d, k) => d.classList.toggle('on', k === i));
    if (i === items.length - 1) {
      hint.textContent = 'and the story keeps going';
      deck.setAttribute('aria-label', 'Last memory');
      timers.push(setTimeout(() => api.showNext('next ♡'), reduceMotion() ? 0 : 900));
    }
  }

  deck.addEventListener('click', advance);
  advance();
  return () => timers.forEach(clearTimeout);
}
