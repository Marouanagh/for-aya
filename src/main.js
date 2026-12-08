import { content } from './content.js';
import { svgHeart, svgSound, reduceMotion } from './art.js';
import { setMuted, isMuted } from './music.js';
import { sfx } from './sfx.js';
import { sparkles, ambient } from './fx.js';
import intro from './scenes/intro.js';
import envelope from './scenes/envelope.js';
import story from './scenes/story.js';
import game from './scenes/game.js';
import cake from './scenes/cake.js';
import jar from './scenes/jar.js';
import finale from './scenes/finale.js';

// [scene, wipe colour token, dark chrome?]
const SCENES = [
  [intro, '--night', true],
  [envelope, '--blush', false],
  [story, '--lavender', false],
  [game, '--sky', false],
  [cake, '--peach', false],
  [jar, '--mint', false],
  [finale, '--blush', false],
];

document.documentElement.classList.add('js');
const app = document.getElementById('app');
app.innerHTML = '';

// chrome: progress hearts + mute
const chrome = document.createElement('div');
chrome.className = 'chrome';
chrome.innerHTML = `
  <div class="progress" role="img" aria-label="Chapter 1 of ${SCENES.length}">
    ${SCENES.map(() => `<span>${svgHeart()}</span>`).join('')}
  </div>
  <button class="mute" type="button" aria-label="Mute music" hidden>${svgSound(true)}</button>`;
document.body.appendChild(chrome);
const progress = chrome.querySelector('.progress');
const muteBtn = chrome.querySelector('.mute');
muteBtn.addEventListener('click', () => {
  setMuted(!isMuted());
  muteBtn.innerHTML = svgSound(!isMuted());
  muteBtn.setAttribute('aria-label', isMuted() ? 'Play music' : 'Mute music');
});

const dock = document.createElement('div');
dock.className = 'dock';
document.body.appendChild(dock);

const wipe = document.createElement('div');
wipe.className = 'wipe';
document.body.appendChild(wipe);

let index = -1;
let cleanup = null;
let busy = false;

function setProgress(i) {
  [...progress.children].forEach((el, k) => {
    el.classList.toggle('is-done', k < i);
    el.classList.toggle('is-current', k === i);
  });
  progress.setAttribute('aria-label', `Chapter ${i + 1} of ${SCENES.length}`);
  chrome.classList.toggle('is-dark', SCENES[i][2]);
}

function mount(i) {
  cleanup?.();
  dock.innerHTML = '';
  app.innerHTML = '';
  index = i;
  setProgress(i);
  const el = document.createElement('section');
  app.appendChild(el);
  cleanup = SCENES[i][0](el, api) || null;
  if (!SCENES[i][2] && SCENES[i][0] !== game) ambient(el);
}

let lastTap = { x: '50%', y: '50%' };
document.addEventListener('pointerdown', (e) => {
  lastTap = { x: `${e.clientX}px`, y: `${e.clientY}px` };
  if (e.target.closest('.btn, .link, .mute')) sfx.tap();
  // a little sparkle wherever she taps (not inside the game, where taps are jumps)
  if (!e.target.closest('.s-game')) sparkles(e.clientX, e.clientY, 6);
}, true);

function go(i) {
  if (busy || i === index) return;
  busy = true;
  const target = SCENES[i];
  wipe.style.setProperty('--x', lastTap.x);
  wipe.style.setProperty('--y', lastTap.y);
  wipe.style.background = `var(${target[1]})`;
  wipe.className = 'wipe';
  const fast = reduceMotion();
  // force reflow so the wipe restarts from a closed circle
  void wipe.offsetWidth;
  wipe.classList.add('is-in');
  sfx.whoosh();
  setTimeout(() => {
    mount(i);
    wipe.classList.remove('is-in');
    wipe.classList.add('is-out');
    setTimeout(() => { wipe.className = 'wipe'; busy = false; }, fast ? 50 : 480);
  }, fast ? 60 : 580);
}

const api = {
  content,
  next: () => go(Math.min(index + 1, SCENES.length - 1)),
  restart: () => go(0),
  /** Show the "next" button in the dock. */
  showNext(label = 'next ♡', opts = {}) {
    dock.innerHTML = '';
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `btn ${opts.soft ? 'btn--soft' : ''}`;
    b.textContent = label;
    b.addEventListener('click', () => api.next());
    dock.appendChild(b);
    return b;
  },
  hideNext() { dock.innerHTML = ''; },
  showMute() { muteBtn.hidden = false; },
};

const dev = import.meta.env.DEV && Number(new URLSearchParams(location.search).get('scene'));
mount(dev > 0 && dev < SCENES.length ? dev : 0);

// for her, if she ever opens dev tools
console.log(
  `%c♡ hi ${content.her}.\n%cif you're reading this, you opened dev tools on your birthday present.\nof course you did. I love that about you.\n\n// TODO: be with ${content.her} forever ✔ compiled`,
  'font: 600 22px Fredoka, sans-serif; color: #ee9fae;',
  'font: 14px ui-monospace, monospace; color: #8b3d6c; line-height: 1.6;'
);
