// "Get to Aya": a tiny cosy runner. Tap / space to jump. You can't lose.
import { colors, drawChar, drawHeart, drawLetter, rrect, reduceMotion, svgPin, svgMiniMe, svgHeart, svgLetterIcon } from '../art.js';
import { sfx } from '../sfx.js';
import { heartBurst } from '../fx.js';

const LENGTH = 7200;      // world units from Paris to Tetouan
const GRAV = 2300;
const JUMP = 780;
const R = 22;              // player radius
const PX = 96;             // player screen x (logical)
const TILE = 800;

// ── seeded random so the level is the same every play ─────────
function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) / 2147483647); }

function buildLevel() {
  const rand = rng(20261208);
  const obstacles = [], items = [];
  let x = 900;
  let k = 0;
  while (x < LENGTH - 900) {
    const p = x / LENGTH;
    const pool = p < 0.36 ? ['suitcase', 'wifi', 'clock', 'suitcase'] : p < 0.64 ? ['cloud', 'clock', 'suitcase', 'cloud'] : ['wifi', 'cloud', 'suitcase', 'clock'];
    const type = pool[(rand() * pool.length) | 0];
    obstacles.push({ x, type, hit: false });
    // hearts in a jump arc over the obstacle, or a little run before it
    if (k % 3 !== 2) {
      for (let j = -2; j <= 2; j++) items.push({ x: x + j * 34, h: 118 - j * j * 14, kind: 'heart', got: false });
    } else {
      for (let j = 0; j < 4; j++) items.push({ x: x - 260 + j * 38, h: 34, kind: 'heart', got: false });
    }
    if (k % 4 === 1) items.push({ x: x + 200 + rand() * 60, h: 150, kind: 'letter', got: false });
    const gap = 560 - p * 160 + rand() * 220;
    x += gap;
    k++;
  }
  return { obstacles, items };
}

const OB = {
  suitcase: { w: 44, h: 40, lift: 0 },
  wifi: { w: 30, h: 60, lift: 0 },
  clock: { w: 40, h: 56, lift: 0 },
  cloud: { w: 66, h: 34, lift: 26 },
};

// ── tile painters (drawn once per resize into offscreen canvases) ──
function paintParisFar(g, c, base) {
  g.fillStyle = c.lavenderDeep; g.globalAlpha = 0.55;
  // Eiffel tower
  const ex = 520, top = base - 250;
  g.beginPath();
  g.moveTo(ex - 52, base); g.quadraticCurveTo(ex - 18, base - 110, ex - 7, top + 20); g.lineTo(ex - 3, top); g.lineTo(ex + 3, top);
  g.lineTo(ex + 7, top + 20); g.quadraticCurveTo(ex + 18, base - 110, ex + 52, base);
  g.lineTo(ex + 30, base); g.quadraticCurveTo(ex, base - 50, ex - 30, base); g.closePath(); g.fill();
  g.fillRect(ex - 30, base - 92, 60, 7); g.fillRect(ex - 17, base - 170, 34, 6);
  // haussmann blocks
  let x = 0;
  const hs = [120, 150, 110, 170, 130, 140, 115, 160];
  hs.forEach((h, i) => {
    const w = 70 + (i % 3) * 20;
    if (x + w > ex - 60 && x < ex + 60) { x += w + 6; return; }
    g.fillRect(x, base - h, w, h);
    g.beginPath(); g.moveTo(x - 4, base - h); g.lineTo(x + 10, base - h - 22); g.lineTo(x + w - 10, base - h - 22); g.lineTo(x + w + 4, base - h); g.fill();
    x += w + 6;
  });
  g.globalAlpha = 1;
}
function paintParisNear(g, c, base) {
  let x = 10;
  const cols = [c.blush, c.peach, c.paper, c.blush, c.butter];
  for (let i = 0; i < 6; i++) {
    const w = 110 + (i % 2) * 24, h = 96 + ((i * 37) % 40);
    g.fillStyle = cols[i % cols.length];
    g.strokeStyle = c.berry; g.lineWidth = 3; g.lineJoin = 'round';
    g.beginPath(); g.rect(x, base - h, w, h); g.fill(); g.stroke();
    // mansard roof
    g.fillStyle = c.lavenderDeep;
    g.beginPath(); g.moveTo(x - 6, base - h); g.lineTo(x + 12, base - h - 26); g.lineTo(x + w - 12, base - h - 26); g.lineTo(x + w + 6, base - h); g.closePath(); g.fill(); g.stroke();
    // windows + balconies
    g.fillStyle = c.sky;
    for (let r = 0; r < 2; r++) for (let k = 0; k < 3; k++) {
      const wx = x + 14 + k * (w - 28) / 3, wy = base - h + 16 + r * 36;
      rrect(g, wx, wy, 20, 24, 8); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(wx - 3, wy + 26); g.lineTo(wx + 23, wy + 26); g.stroke();
    }
    // chimney
    g.fillStyle = c.peachDeep; g.beginPath(); g.rect(x + w - 34, base - h - 40, 12, 16); g.fill(); g.stroke();
    x += w + 26;
    if (i === 2) { // street lamp
      g.strokeStyle = c.berry; g.lineWidth = 4; g.beginPath(); g.moveTo(x - 13, base); g.lineTo(x - 13, base - 70); g.stroke();
      g.fillStyle = c.butter; g.lineWidth = 3; rrect(g, x - 21, base - 86, 16, 18, 5); g.fill(); g.stroke();
    }
  }
}
function paintSeaFar(g, c, base) {
  g.fillStyle = c.sea; g.fillRect(0, base - 70, TILE, 70);
  g.strokeStyle = c.white; g.lineWidth = 3; g.lineCap = 'round'; g.globalAlpha = 0.7;
  for (let i = 0; i < 9; i++) { const x = (i * 97) % TILE, y = base - 52 + (i % 3) * 16; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 10, y - 6, x + 20, y); g.stroke(); }
  g.globalAlpha = 1;
  // little sailboat
  g.strokeStyle = c.berry; g.lineWidth = 3; g.lineJoin = 'round';
  g.fillStyle = c.paper; g.beginPath(); g.moveTo(560, base - 70); g.lineTo(560, base - 130); g.lineTo(600, base - 78); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = c.peachDeep; g.beginPath(); g.moveTo(530, base - 74); g.lineTo(610, base - 74); g.lineTo(598, base - 60); g.lineTo(542, base - 60); g.closePath(); g.fill(); g.stroke();
  // far coast of Spain fading out
  g.fillStyle = c.lavenderDeep; g.globalAlpha = 0.35;
  g.beginPath(); g.moveTo(0, base - 70); g.quadraticCurveTo(80, base - 110, 180, base - 70); g.fill(); g.globalAlpha = 1;
}
function paintSeaNear(g, c, base) {
  g.fillStyle = c.paper; g.strokeStyle = c.berry; g.lineWidth = 3;
  const puff = (x, y, s) => { g.beginPath(); g.arc(x, y, 22 * s, Math.PI, 0); g.arc(x + 30 * s, y - 8 * s, 28 * s, Math.PI, 0); g.arc(x + 62 * s, y, 20 * s, Math.PI, 0); g.closePath(); g.fill(); g.stroke(); };
  puff(120, base - 160, 1); puff(470, base - 210, 0.8); puff(660, base - 120, 0.6);
  // seagull
  g.lineWidth = 3; g.beginPath(); g.moveTo(320, base - 230); g.quadraticCurveTo(330, base - 242, 340, base - 230); g.quadraticCurveTo(350, base - 242, 360, base - 230); g.stroke();
}
function paintTetFar(g, c, base) {
  g.fillStyle = c.tile; g.globalAlpha = 0.45;
  g.beginPath(); g.moveTo(0, base);
  g.lineTo(0, base - 120); g.lineTo(120, base - 210); g.lineTo(220, base - 150); g.lineTo(340, base - 240); g.lineTo(470, base - 160); g.lineTo(560, base - 200); g.lineTo(680, base - 130); g.lineTo(800, base - 120); g.lineTo(800, base);
  g.closePath(); g.fill(); g.globalAlpha = 1;
  // white medina on the hillside
  g.fillStyle = c.paper;
  for (let i = 0; i < 24; i++) { const x = (i * 71) % TILE, h = 18 + (i * 13) % 26, y = base - 30 - ((i * 29) % 70); g.fillRect(x, y - h, 26 + (i % 3) * 8, h + 30); }
}
function paintTetNear(g, c, base) {
  g.strokeStyle = c.berry; g.lineWidth = 3; g.lineJoin = 'round';
  let x = 0;
  for (let i = 0; i < 6; i++) {
    const w = 96 + (i % 3) * 20, h = 80 + ((i * 41) % 46);
    g.fillStyle = c.paper; g.beginPath(); g.rect(x, base - h, w, h); g.fill(); g.stroke();
    // green tile roof band
    g.fillStyle = c.tile; g.beginPath(); g.moveTo(x - 6, base - h); g.lineTo(x + w + 6, base - h); g.lineTo(x + w - 2, base - h - 12); g.lineTo(x + 2, base - h - 12); g.closePath(); g.fill(); g.stroke();
    // arched blue door
    g.fillStyle = i % 2 ? c.sea : c.seaDeep;
    g.beginPath(); g.moveTo(x + w / 2 - 13, base); g.lineTo(x + w / 2 - 13, base - 32); g.arc(x + w / 2, base - 32, 13, Math.PI, 0); g.lineTo(x + w / 2 + 13, base); g.fill(); g.stroke();
    // window with arch
    g.fillStyle = c.sky; g.beginPath(); g.moveTo(x + 14, base - h + 44); g.lineTo(x + 14, base - h + 26); g.arc(x + 23, base - h + 26, 9, Math.PI, 0); g.lineTo(x + 32, base - h + 44); g.closePath(); g.fill(); g.stroke();
    // plant pot
    g.fillStyle = c.peachDeep; rrect(g, x + w - 26, base - 18, 16, 18, 3); g.fill(); g.stroke();
    g.fillStyle = c.mint; g.beginPath(); g.arc(x + w - 18, base - 24, 10, 0, Math.PI * 2); g.fill(); g.stroke();
    if (i === 3) { // minaret
      const mx = x + w + 14;
      g.fillStyle = c.paper; g.beginPath(); g.rect(mx, base - 190, 34, 190); g.fill(); g.stroke();
      g.fillStyle = c.tile; g.beginPath(); g.rect(mx - 4, base - 198, 42, 10); g.fill(); g.stroke();
      g.fillStyle = c.paper; g.beginPath(); g.rect(mx + 8, base - 224, 18, 26); g.fill(); g.stroke();
      g.fillStyle = c.tile; g.beginPath(); g.moveTo(mx + 6, base - 224); g.lineTo(mx + 17, base - 240); g.lineTo(mx + 28, base - 224); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = c.sea; g.beginPath(); g.moveTo(mx + 11, base - 150); g.lineTo(mx + 11, base - 166); g.arc(mx + 17, base - 166, 6, Math.PI, 0); g.lineTo(mx + 23, base - 150); g.closePath(); g.fill(); g.stroke();
      x += 50;
    }
    x += w + 18;
  }
}

const PHASES = [
  { far: paintParisFar, near: paintParisNear, sky: ['lavender', 'cream'] },
  { far: paintSeaFar, near: paintSeaNear, sky: ['sky', 'cream'] },
  { far: paintTetFar, near: paintTetNear, sky: ['peach', 'cream'] },
];

function weights(p) {
  const f = (a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));
  const toSea = f(0.33, 0.4), toTet = f(0.6, 0.67);
  return [1 - toSea, toSea * (1 - toTet), toTet];
}

// ── obstacle sprites ────────────────────────────────────────────
function drawObstacle(g, c, o, sx, gy, t) {
  const d = OB[o.type];
  g.save();
  g.translate(sx, gy - d.lift);
  g.strokeStyle = c.berry; g.lineWidth = 3; g.lineJoin = 'round'; g.lineCap = 'round';
  const grump = (x, y, s = 1) => {
    g.fillStyle = c.berry;
    g.beginPath(); g.arc(x - 6 * s, y, 2.2 * s, 0, 7); g.arc(x + 6 * s, y, 2.2 * s, 0, 7); g.fill();
    g.lineWidth = 2.2; g.beginPath(); g.moveTo(x - 10 * s, y - 6 * s); g.lineTo(x - 3 * s, y - 4 * s); g.moveTo(x + 10 * s, y - 6 * s); g.lineTo(x + 3 * s, y - 4 * s);
    g.moveTo(x - 4 * s, y + 7 * s); g.quadraticCurveTo(x, y + 4 * s, x + 4 * s, y + 7 * s); g.stroke(); g.lineWidth = 3;
  };
  if (o.type === 'suitcase') {
    g.beginPath(); g.moveTo(-9, -40); g.lineTo(-9, -48); g.lineTo(9, -48); g.lineTo(9, -40); g.stroke();
    g.fillStyle = c.lavenderDeep; rrect(g, -22, -40, 44, 36, 7); g.fill(); g.stroke();
    g.fillStyle = c.paper; for (const x of [-14, 14]) { g.beginPath(); g.arc(x, -2, 4, 0, 7); g.fill(); g.stroke(); }
    g.fillStyle = c.butter; g.beginPath(); g.arc(12, -30, 5, 0, 7); g.fill(); g.stroke();
    grump(-2, -22, 0.9);
  } else if (o.type === 'wifi') {
    g.fillStyle = c.wood; g.beginPath(); g.rect(-3, -40, 6, 40); g.fill(); g.stroke();
    g.fillStyle = c.butter; rrect(g, -24, -66, 48, 34, 8); g.fill(); g.stroke();
    g.beginPath(); g.arc(0, -42, 3, 0, 7); g.fillStyle = c.berry; g.fill();
    for (const r of [9, 15]) { g.beginPath(); g.arc(0, -42, r, Math.PI * 1.25, Math.PI * 1.75); g.stroke(); }
    g.strokeStyle = c.blushDeep; g.lineWidth = 3.5; g.beginPath(); g.moveTo(-12, -60); g.lineTo(12, -38); g.stroke();
    g.fillStyle = c.berry; g.font = '600 10px Fredoka, sans-serif'; g.textAlign = 'center'; g.fillText('bad wifi', 0, -70);
  } else if (o.type === 'clock') {
    g.beginPath(); g.moveTo(-8, -18); g.lineTo(-12, 0); g.moveTo(8, -18); g.lineTo(12, 0); g.stroke();
    g.fillStyle = c.peach; g.beginPath(); g.arc(0, -36, 21, 0, 7); g.fill(); g.stroke();
    g.fillStyle = c.paper; g.beginPath(); g.arc(0, -36, 15, 0, 7); g.fill();
    const a = t * 2;
    g.beginPath(); g.moveTo(0, -36); g.lineTo(Math.cos(a) * 11, -36 + Math.sin(a) * 11); g.moveTo(0, -36); g.lineTo(Math.cos(a * 0.2) * 7, -36 + Math.sin(a * 0.2) * 7); g.stroke();
    g.fillStyle = c.berry; g.font = '600 10px Fredoka, sans-serif'; g.textAlign = 'center'; g.fillText('timezone', 0, -62);
    g.fillStyle = c.butter; g.beginPath(); g.arc(-15, -54, 5, 0, 7); g.arc(15, -54, 5, 0, 7); g.fill(); g.stroke();
  } else if (o.type === 'cloud') {
    // rain (cosmetic)
    g.strokeStyle = c.seaDeep; g.lineWidth = 2.5;
    for (let i = 0; i < 5; i++) { const x = -22 + i * 11, y = ((t * 120 + i * 9) % 26); g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x - 2, y); g.stroke(); }
    g.strokeStyle = c.berry; g.lineWidth = 3;
    g.fillStyle = c.lavenderDeep;
    g.beginPath(); g.arc(-20, -8, 14, Math.PI * 0.5, Math.PI * 1.5); g.arc(-4, -22, 16, Math.PI, Math.PI * 1.9); g.arc(16, -16, 14, Math.PI * 1.3, Math.PI * 0.5); g.closePath(); g.fill(); g.stroke();
    grump(-2, -12, 0.9);
  }
  g.restore();
}

// ── the scene ───────────────────────────────────────────────────
export default function game(el, api) {
  el.className = 'scene s-game';
  const gc = api.content.game;
  const c = colors();
  el.innerHTML = `
    <canvas aria-label="Get to Aya: a little running game"></canvas>
    <div class="hud" aria-hidden="true">
      <div class="map">
        <div class="map__line"></div>
        <div class="map__pin map__pin--a">${svgPin('var(--lavender)')}</div>
        <div class="map__pin map__pin--b">${svgPin('var(--blush-deep)')}</div>
        <div class="map__me">${svgMiniMe}</div>
        <span class="map__label map__label--a">${gc.from}</span>
        <span class="map__label map__label--b">Aya, in ${gc.herStops[0]}</span>
      </div>
      <div class="stats"><span class="st-h">${svgHeart()}<b>0</b></span><span class="st-l">${svgLetterIcon}<b>0</b></span></div>
    </div>
    <div class="overlay start">
      <div class="card">
        <h2>Get to Aya</h2>
        <p>Run from ${gc.from} to ${api.content.her}. Tap anywhere to jump over grumpy clouds, bad wifi, timezones and suitcases, and catch every heart.</p>
        <p class="hint">Bumping into things only makes you dizzy. You can't lose.</p>
        <button class="btn start-btn" type="button">start running</button>
      </div>
    </div>`;

  const cv = el.querySelector('canvas');
  const g = cv.getContext('2d');
  const hud = el.querySelector('.hud');
  const meEl = el.querySelector('.map__me');
  const lineEl = el.querySelector('.map__line');
  const ayaLabel = el.querySelector('.map__label--b');
  const stH = el.querySelector('.st-h'), stL = el.querySelector('.st-l');
  const rm = reduceMotion();
  hud.querySelector('.stats .heart-fill').style.fill = 'var(--blush-deep)';

  let dpr, s, W, H, GY, tiles;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = cv.clientWidth, ch = cv.clientHeight;
    cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
    s = Math.min(ch / 440, cw / 430);
    W = cw / s; H = ch / s;
    GY = Math.min(H - 84, H * 0.86);
    // pre-render the six skyline tiles
    tiles = PHASES.map((ph) => {
      const mk = (paint) => {
        const t = document.createElement('canvas');
        const band = 300;
        t.width = Math.ceil(TILE * s * dpr); t.height = Math.ceil(band * s * dpr);
        const tg = t.getContext('2d');
        tg.scale(s * dpr, s * dpr);
        paint(tg, c, band);
        return t;
      };
      return { far: mk(ph.far), near: mk(ph.near) };
    });
  }
  resize();
  window.addEventListener('resize', resize);

  const level = buildLevel();
  const st = {
    mode: 'ready', t: 0, dist: 0, y: 0, vy: 0, ground: true, coyote: 0, buffer: 0, holding: false,
    dizzy: 0, invuln: 0, hearts: 0, letters: 0, px: PX, hugT: 0, shake: 0, particles: [], stopIdx: 0, stopT: 0,
  };
  const clouds = Array.from({ length: 6 }, (_, i) => ({ x: i * 170 + 40, y: 40 + (i * 53) % 120, s: 0.5 + (i % 3) * 0.25 }));

  function jumpPress() {
    if (st.mode !== 'run') return;
    st.buffer = 0.13;
    st.holding = true;
  }
  function jumpRelease() { st.holding = false; }
  const onDown = (e) => { if (e.target.closest('button')) return; e.preventDefault(); jumpPress(); };
  const onKey = (e) => {
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
      if (st.mode === 'run') e.preventDefault();
      if (e.type === 'keydown' && !e.repeat) jumpPress();
      if (e.type === 'keyup') jumpRelease();
    }
  };
  el.addEventListener('pointerdown', onDown);
  el.addEventListener('pointerup', jumpRelease);
  el.addEventListener('pointercancel', jumpRelease);
  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onKey);

  el.querySelector('.start-btn').addEventListener('click', () => {
    el.querySelector('.start').remove();
    st.mode = 'run';
  });

  function bump(elx) { elx.classList.remove('bump'); void elx.offsetWidth; elx.classList.add('bump'); }
  function burst(x, y, n, kind = 'heart', spread = 1) {
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4 * spread;
      const v = 120 + Math.random() * 160;
      st.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: 0.9 + Math.random() * 0.5, kind, s: 5 + Math.random() * 4 });
    }
  }

  function update(dt) {
    st.t += dt;
    // Aya's pin keeps travelling until the end
    st.stopT += dt;
    const p = st.dist / LENGTH;
    if (p < 0.85 && st.stopT > 1.8) {
      st.stopT = 0;
      st.stopIdx = (st.stopIdx + 1) % (gc.herStops.length - 1);
      ayaLabel.textContent = `Aya, in ${gc.herStops[st.stopIdx]}`;
    } else if (p >= 0.85 && st.stopIdx !== -1) {
      st.stopIdx = -1;
      ayaLabel.textContent = `Aya, in ${gc.herStops[gc.herStops.length - 1]}`;
    }

    if (st.mode === 'run') {
      const speed = (250 + p * 70) * (st.dizzy > 0 ? 0.45 : 1);
      st.dist = Math.min(LENGTH, st.dist + speed * dt);
      if (st.dist >= LENGTH) { st.mode = 'arrive'; }
    }
    if (st.mode === 'arrive') {
      const target = (LENGTH + PX + 200 - st.dist) - R * 1.7;
      st.px = Math.min(target, st.px + 150 * dt);
      if (st.px >= target - 0.5 && st.ground) { st.mode = 'hug'; st.hugT = 0; st.hugX = st.px; st.kneel = 0; }
    }
    if (st.mode === 'hug') {
      st.hugT += dt;
      if (st.hugT > 0.35 && st.hugT - dt <= 0.35) { burst(st.px + R * 0.85, GY - R * 2.2, 18, 'heart', 1.2); sfx.hug(); }
      if (Math.random() < dt * 3) burst(st.px + R * 0.85, GY - R * 2.4, 1);
      // then he steps back and kneels with a ring
      if (st.hugT > 1.6) {
        if (st.kneel === 0) sfx.sparkle();
        st.kneel = Math.min(1, (st.hugT - 1.6) * 2.5);
        st.px = st.hugX - st.kneel * R * 0.8;
      }
      if (st.hugT > 3.6 && !el.querySelector('.win')) win();
    }

    // physics
    st.buffer -= dt; st.coyote -= dt;
    if (st.buffer > 0 && (st.ground || st.coyote > 0) && st.dizzy <= 0 && st.mode === 'run') {
      st.vy = -JUMP; st.ground = false; st.buffer = 0; st.coyote = 0;
      sfx.jump();
    }
    if (!st.ground) {
      if (!st.holding && st.vy < -300) st.vy = -300; // short hop on quick tap
      st.vy += GRAV * dt;
      st.y += st.vy * dt;
      if (st.y >= 0) { st.y = 0; st.vy = 0; st.ground = true; st.land = 0.12; }
    }
    st.land = Math.max(0, (st.land || 0) - dt);
    st.dizzy = Math.max(0, st.dizzy - dt);
    st.invuln = Math.max(0, st.invuln - dt);
    st.shake = Math.max(0, st.shake - dt);

    // collisions
    const pcx = st.px, pcy = GY + st.y - R * 0.95, pr = R * 0.78;
    for (const o of level.obstacles) {
      const sx = o.x - st.dist + PX;
      if (sx < -80 || sx > W + 80) continue;
      if (o.hit || st.invuln > 0 || st.mode !== 'run') continue;
      const d = OB[o.type];
      const left = sx - d.w / 2 + 5, right = sx + d.w / 2 - 5;
      const top = GY - d.lift - d.h + 6, bottom = GY - d.lift;
      const nx = Math.max(left, Math.min(pcx, right)), ny = Math.max(top, Math.min(pcy, bottom));
      if ((pcx - nx) ** 2 + (pcy - ny) ** 2 < pr * pr) {
        o.hit = true;
        st.dizzy = 1; st.invuln = 1.8; st.shake = rm ? 0 : 0.25;
        const lost = Math.min(3, st.hearts);
        st.hearts -= lost;
        if (lost) burst(pcx, pcy - R, lost * 2, 'heart', 0.8);
        burst(pcx, pcy - R * 1.2, 4, 'star', 0.6);
        stH.querySelector('b').textContent = st.hearts; bump(stH);
        sfx.bonk();
      }
    }
    for (const it of level.items) {
      if (it.got) continue;
      const sx = it.x - st.dist + PX;
      if (sx < -40 || sx > W + 40) continue;
      const iy = GY - it.h + Math.sin(st.t * 3 + it.x) * 4;
      if ((pcx - sx) ** 2 + (pcy - iy) ** 2 < (R + 12) ** 2) {
        it.got = true;
        if (it.kind === 'heart') { st.hearts++; stH.querySelector('b').textContent = st.hearts; bump(stH); sfx.coin(st.hearts); }
        else { st.letters++; stL.querySelector('b').textContent = st.letters; bump(stL); sfx.letter(); }
        burst(sx, iy, 3, 'spark', 1.4);
      }
    }
    // particles
    for (let i = st.particles.length - 1; i >= 0; i--) {
      const q = st.particles[i];
      q.life += dt;
      if (q.life > q.max) { st.particles.splice(i, 1); continue; }
      q.vy += 260 * dt; q.x += q.vx * dt; q.y += q.vy * dt;
    }
    // HUD map marker
    const lw = lineEl.offsetWidth;
    meEl.style.transform = `translateX(${(Math.min(1, st.dist / LENGTH) * lw).toFixed(1)}px)`;
  }

  function mixSky(w) {
    // blend the three sky gradients by weight; top colour only (bottom is cream throughout)
    const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const tops = PHASES.map((ph) => hex(c[ph.sky[0]]));
    const rgb = [0, 1, 2].map((k) => Math.round(tops.reduce((a, t, i) => a + t[k] * w[i], 0)));
    return `rgb(${rgb.join(',')})`;
  }

  function draw() {
    const p = st.dist / LENGTH;
    const w = weights(p);
    g.setTransform(dpr * s, 0, 0, dpr * s, 0, 0);
    if (st.shake > 0) g.translate((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 4);
    // sky
    const sky = g.createLinearGradient(0, 0, 0, GY);
    sky.addColorStop(0, mixSky(w));
    sky.addColorStop(1, c.cream);
    g.fillStyle = sky; g.fillRect(-10, -10, W + 20, H + 20);
    // sun
    g.fillStyle = c.butter; g.globalAlpha = 0.9; g.beginPath(); g.arc(W * 0.78, GY - 300, 34, 0, 7); g.fill(); g.globalAlpha = 1;
    // drifting sky clouds
    g.fillStyle = c.white; g.globalAlpha = 0.85;
    for (const cl of clouds) {
      const x = ((cl.x - st.dist * 0.05 * cl.s - st.t * 6) % (W + 200) + W + 200) % (W + 200) - 100;
      const y = GY - 420 + cl.y;
      g.beginPath(); g.arc(x, y, 18 * cl.s, 0, 7); g.arc(x + 22 * cl.s, y - 8 * cl.s, 24 * cl.s, 0, 7); g.arc(x + 46 * cl.s, y, 17 * cl.s, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
    // skyline tiles with parallax
    const band = 300;
    for (const [layer, f] of [['far', 0.18], ['near', 0.45]]) {
      PHASES.forEach((_, i) => {
        if (w[i] <= 0.001) return;
        g.globalAlpha = w[i];
        const off = (st.dist * f) % TILE;
        for (let x = -off; x < W; x += TILE) g.drawImage(tiles[i][layer], x, GY - band, TILE, band);
      });
      g.globalAlpha = 1;
    }
    // ground: cobbles → pier over water → sandy path
    const gh = H - GY + 20;
    const groundCols = [c.blush, c.wood, c.peach];
    groundCols.forEach((col, i) => {
      if (w[i] <= 0.001) return;
      g.globalAlpha = w[i];
      if (i === 1) { g.fillStyle = c.sea; g.fillRect(0, GY + 14, W, gh); }
      g.fillStyle = col; g.fillRect(0, GY, W, i === 1 ? 16 : gh);
      g.strokeStyle = c.berry; g.lineWidth = 3;
      g.beginPath(); g.moveTo(0, GY); g.lineTo(W, GY); g.stroke();
      g.lineWidth = 2; g.strokeStyle = c.berryFaint;
      const step = i === 1 ? 30 : 46;
      const off = st.dist % step;
      for (let x = -off; x < W + step; x += step) {
        if (i === 0) { rrect(g, x + 4, GY + 10, 34, 14, 6); g.stroke(); rrect(g, x + 26, GY + 30, 34, 14, 6); g.stroke(); }
        else if (i === 1) { g.beginPath(); g.moveTo(x, GY + 2); g.lineTo(x, GY + 14); g.stroke(); if (((x + st.dist) / step | 0) % 4 === 0) { g.fillStyle = c.wood; g.fillRect(x + 12, GY + 14, 6, 30); } }
        else { g.fillStyle = c.berryFaint; g.beginPath(); g.arc(x + 10, GY + 18, 2.5, 0, 7); g.arc(x + 32, GY + 34, 2, 0, 7); g.fill(); }
      }
      g.globalAlpha = 1;
    });
    // collectibles
    for (const it of level.items) {
      if (it.got) continue;
      const sx = it.x - st.dist + PX;
      if (sx < -30 || sx > W + 30) continue;
      const iy = GY - it.h + Math.sin(st.t * 3 + it.x) * 4;
      if (it.kind === 'heart') drawHeart(g, sx, iy, 10 + Math.sin(st.t * 6 + it.x) * 0.8, c.blushDeep, c.berry, 2.4);
      else drawLetter(g, sx, iy, 13, st.t + it.x);
    }
    // obstacles
    for (const o of level.obstacles) {
      const sx = o.x - st.dist + PX;
      if (sx < -80 || sx > W + 80) continue;
      drawObstacle(g, c, o, sx, GY, st.t);
    }
    // Aya, waiting at the end
    const ayaX = LENGTH + PX + 200 - st.dist;
    if (ayaX < W + 60) {
      const hop = st.mode === 'hug' ? (st.kneel > 0.6 ? Math.abs(Math.sin(st.t * 7)) * 5 : 0) : Math.abs(Math.sin(st.t * 4)) * 6;
      g.fillStyle = c.berryFaint; g.beginPath(); g.ellipse(ayaX, GY + 3, R * 0.9, 4, 0, 0, 7); g.fill();
      const sq = st.mode === 'hug' ? 1 + 0.06 * Math.sin(st.hugT * 5) : 1;
      drawChar(g, ayaX, GY - hop, R, { kind: 'aya', t: st.t, facing: -1, eyes: st.mode === 'hug' ? 'happy' : 'open', sx: 1 / sq, sy: sq });
      if (st.mode !== 'hug') { g.fillStyle = c.berry; g.font = '600 13px Fredoka, sans-serif'; g.textAlign = 'center'; g.fillText(api.content.her, ayaX, GY - R * 3.4 - hop); }
    }
    // player
    const blinkOff = st.invuln > 0 && st.dizzy <= 0 && Math.floor(st.t * 12) % 2 === 0;
    g.fillStyle = c.berryFaint; g.beginPath(); g.ellipse(st.px, GY + 3, R * 0.9 * (1 + st.y / 400), 4, 0, 0, 7); g.fill();
    if (!blinkOff) {
      let sx = 1, sy = 1;
      if (!st.ground) { sx = 0.9; sy = 1.12; }
      if (st.land > 0) { sx = 1.15; sy = 0.86; }
      if (st.mode === 'hug') { const k = 1 + 0.06 * Math.sin(st.hugT * 5); sx = 1 / k; sy = k; if (st.kneel > 0) { sx = 1 + 0.12 * st.kneel; sy = 1 - 0.2 * st.kneel; } }
      const wob = st.dizzy > 0 ? Math.sin(st.t * 20) * 0.12 : 0;
      g.save(); g.translate(st.px, GY + st.y); g.rotate(wob);
      drawChar(g, 0, 0, R, { kind: 'me', t: st.t, run: st.ground && (st.mode === 'run' || st.mode === 'arrive') ? 1 : 0.2, sx, sy, eyes: st.dizzy > 0 ? 'dizzy' : st.mode === 'hug' ? 'happy' : 'open' });
      g.restore();
      if (st.mode === 'hug' && st.kneel > 0) ringBox(st.px + R * 1.05, GY, st.kneel);
      if (st.dizzy > 0) {
        for (let i = 0; i < 3; i++) {
          const a = st.t * 6 + (i * Math.PI * 2) / 3;
          g.fillStyle = c.butter; g.strokeStyle = c.berry; g.lineWidth = 1.5;
          star(g, st.px + Math.cos(a) * R * 1.1, GY + st.y - R * 2.4 + Math.sin(a) * 5, 5);
        }
      }
    }
    // particles
    for (const q of st.particles) {
      g.globalAlpha = Math.max(0, 1 - q.life / q.max);
      if (q.kind === 'heart') drawHeart(g, q.x, q.y, q.s, c.blushDeep, c.berry, 1.8);
      else if (q.kind === 'star') { g.fillStyle = c.butter; g.strokeStyle = c.berry; g.lineWidth = 1.5; star(g, q.x, q.y, q.s); }
      else { g.fillStyle = c.butter; g.beginPath(); g.arc(q.x, q.y, q.s * 0.5, 0, 7); g.fill(); }
    }
    g.globalAlpha = 1;
  }

  function ringBox(x, y, k) {
    g.save();
    g.globalAlpha = k;
    g.translate(x, y);
    g.strokeStyle = c.berry; g.lineWidth = 2; g.lineJoin = 'round';
    g.fillStyle = c.berrySoft; rrect(g, -9, -10, 18, 10, 2); g.fill(); g.stroke();
    g.save(); g.translate(-9, -10); g.rotate(-0.9 * k); g.fillStyle = c.berrySoft; rrect(g, 0, -8, 18, 8, 2); g.fill(); g.stroke(); g.restore();
    g.fillStyle = c.paper; rrect(g, -6, -12, 12, 4, 1.5); g.fill();
    g.lineWidth = 2.6; g.strokeStyle = c.butter; g.beginPath(); g.ellipse(0, -16, 5, 5.5, 0, 0, 7); g.stroke();
    g.lineWidth = 1.5; g.strokeStyle = c.berry; g.beginPath(); g.ellipse(0, -16, 6.4, 6.9, 0, 0, 7); g.stroke();
    g.fillStyle = c.white; g.strokeStyle = c.berry; g.lineWidth = 1.2;
    const tw = 3 + Math.sin(st.t * 8) * 1.5;
    star(g, 0, -24, 3.2);
    star(g, 8, -26, tw);
    g.restore();
  }

  function star(gg, x, y, r) {
    gg.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; gg.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    gg.closePath(); gg.fill(); gg.stroke();
  }

  function win() {
    const o = document.createElement('div');
    o.className = 'overlay win';
    o.innerHTML = `
      <div class="card">
        <h2 class="q">${gc.question}</h2>
        <p class="secret">${gc.secret}</p>
        <div class="yes-row">${gc.yes.map((y) => `<button class="btn yes-btn" type="button" disabled>${y}</button>`).join('')}</div>
        <code class="todo" hidden>// TODO: be with Aya forever <b>✔ compiled</b></code>
        <button class="btn next-btn" type="button" hidden>next ♡</button>
        <p class="hint">${st.hearts} ${st.hearts === 1 ? 'heart' : 'hearts'} and ${st.letters} ${st.letters === 1 ? 'letter' : 'letters'} collected on the way</p>
        <button class="link again-btn" type="button" disabled>run it again</button>
      </div>`;
    o.querySelectorAll('.yes-btn').forEach((y) => y.addEventListener('click', () => {
      o.querySelector('.q').textContent = gc.afterYes;
      o.querySelector('.yes-row').hidden = true;
      o.querySelector('.todo').hidden = false;
      o.querySelector('.next-btn').hidden = false;
      heartBurst({ count: 120, y: 0.5 });
      setTimeout(() => heartBurst({ count: 60, x: 0.2, y: 0.6 }), 350);
      setTimeout(() => heartBurst({ count: 60, x: 0.8, y: 0.6 }), 650);
      sfx.party();
    }));
    o.querySelector('.next-btn').addEventListener('click', () => api.next());
    o.querySelector('.again-btn').addEventListener('click', () => {
      o.remove();
      Object.assign(st, { mode: 'run', dist: 0, px: PX, hearts: 0, letters: 0, y: 0, vy: 0, ground: true, dizzy: 0, invuln: 0, hugT: 0, kneel: 0 });
      level.obstacles.forEach((x) => { x.hit = false; });
      level.items.forEach((x) => { x.got = false; });
      stH.querySelector('b').textContent = 0; stL.querySelector('b').textContent = 0;
    });
    el.appendChild(o);
    sfx.win();
    // she may still be tapping to jump: don't let a stray tap skip the secret message
    setTimeout(() => o.querySelectorAll('button').forEach((b) => { b.disabled = false; }), 1800);
    console.log('%c// TODO: be with Aya forever ✔ compiled', 'font: 13px ui-monospace, monospace; color: #7cbfa2;');
  }

  // fixed-step loop for smooth, frame-rate independent physics
  let last = performance.now(), acc = 0, raf;
  const STEP = 1 / 120;
  const loop = (now) => {
    acc += Math.min(0.05, (now - last) / 1000);
    last = now;
    while (acc >= STEP) { update(STEP); acc -= STEP; }
    draw();
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);

  // test hook: lets the local test script fast-forward the run
  if (import.meta.env.DEV) window.__game = st;

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', resize);
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('keyup', onKey);
  };
}
