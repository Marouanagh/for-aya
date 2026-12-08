// Hand-drawn art: canvas characters + inline SVG icons, one outline style.

let C = null;
/** Read the CSS colour tokens once so canvas art uses the same palette. */
export function colors() {
  if (C) return C;
  const cs = getComputedStyle(document.documentElement);
  const g = (n) => cs.getPropertyValue(`--${n}`).trim();
  C = {};
  for (const n of ['cream', 'paper', 'blush', 'blush-deep', 'peach', 'peach-deep', 'lavender', 'lavender-deep', 'mint', 'sky', 'sea', 'sea-deep', 'butter', 'tile', 'wood', 'berry', 'berry-soft', 'berry-faint', 'night', 'star', 'white', 'shadow']) {
    C[n.replace(/-(\w)/g, (_, c) => c.toUpperCase())] = g(n);
  }
  return C;
}

export const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ── canvas helpers ──────────────────────────────────────────
export function heartPath(ctx, x, y, s) {
  // heart centred on x,y with half-width s
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.95);
  ctx.bezierCurveTo(x - s * 1.25, y + s * 0.1, x - s * 1.05, y - s * 1.05, x, y - s * 0.4);
  ctx.bezierCurveTo(x + s * 1.05, y - s * 1.05, x + s * 1.25, y + s * 0.1, x, y + s * 0.95);
  ctx.closePath();
}

export function drawHeart(ctx, x, y, s, fill, stroke = colors().berry, lw = s * 0.22) {
  heartPath(ctx, x, y, s);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.lineJoin = 'round'; ctx.stroke(); }
}

function ell(ctx, x, y, rx, ry, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(rx, 0.1), Math.max(ry, 0.1), rot, 0, Math.PI * 2);
}

export function rrect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * Draw a chibi character. (x, y) = feet on the ground. r = body radius.
 * o.kind: 'me' (cream bunny, berry scarf) | 'aya' (peach bunny, bow, backpack)
 * o.t: time in s, o.run: 0..1 running intensity, o.facing: 1 right / -1 left
 * o.sx/o.sy: squash, o.eyes: 'open' | 'happy' | 'dizzy', o.alpha
 */
export function drawChar(ctx, x, y, r, o = {}) {
  const c = colors();
  const t = o.t || 0;
  const run = o.run || 0;
  const lw = r * 0.13;
  const aya = o.kind === 'aya';
  const body = aya ? c.peach : c.paper;
  ctx.save();
  ctx.globalAlpha = o.alpha ?? 1;
  ctx.translate(x, y);
  ctx.scale((o.facing || 1) * (o.sx || 1), o.sy || 1);
  ctx.lineWidth = lw;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = c.berry;
  const cy = -r * 0.95; // body centre

  // feet (alternate when running)
  const step = Math.sin(t * 18) * run;
  for (const s of [-1, 1]) {
    ell(ctx, s * r * 0.42 + step * s * r * 0.18, -r * 0.12 - Math.max(0, step * s) * r * 0.2, r * 0.26, r * 0.16);
    ctx.fillStyle = body; ctx.fill(); ctx.stroke();
  }

  // backpack (behind)
  if (aya) {
    rrect(ctx, -r * 1.12, cy - r * 0.35, r * 0.55, r * 0.8, r * 0.18);
    ctx.fillStyle = c.lavenderDeep; ctx.fill(); ctx.stroke();
  }

  // scarf tail (behind)
  if (!aya) {
    const flap = Math.sin(t * 12) * r * 0.12 * (0.4 + run);
    ctx.beginPath();
    ctx.moveTo(-r * 0.55, cy + r * 0.4);
    ctx.quadraticCurveTo(-r * 1.15, cy + r * 0.35 + flap, -r * 1.45, cy + r * 0.15 - flap);
    ctx.lineTo(-r * 1.35, cy + r * 0.55 - flap);
    ctx.quadraticCurveTo(-r * 1.0, cy + r * 0.68 + flap, -r * 0.5, cy + r * 0.62);
    ctx.closePath();
    ctx.fillStyle = c.berrySoft; ctx.fill(); ctx.stroke();
  }

  // ears
  const earLen = aya ? r * 0.8 : r * 1.05;
  const wig = Math.sin(t * 9) * 0.08 * (0.3 + run);
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(s * r * 0.36, cy - r * 0.68);
    ctx.rotate(s * (aya ? 0.38 : 0.2) + wig * s - run * 0.25);
    ell(ctx, 0, -earLen * 0.45, r * 0.24, earLen * 0.55);
    ctx.fillStyle = body; ctx.fill(); ctx.stroke();
    ell(ctx, 0, -earLen * 0.42, r * 0.1, earLen * 0.36);
    ctx.fillStyle = c.blushDeep; ctx.fill();
    ctx.restore();
  }

  // body
  ell(ctx, 0, cy, r, r * 0.92);
  ctx.fillStyle = body; ctx.fill(); ctx.stroke();

  // scarf band
  if (!aya) {
    ctx.save();
    ell(ctx, 0, cy, r - lw * 0.5, r * 0.92 - lw * 0.5); ctx.clip();
    ctx.beginPath();
    ctx.moveTo(-r * 1.1, cy + r * 0.3);
    ctx.quadraticCurveTo(0, cy + r * 0.52, r * 1.1, cy + r * 0.3);
    ctx.lineTo(r * 1.1, cy + r * 0.62);
    ctx.quadraticCurveTo(0, cy + r * 0.84, -r * 1.1, cy + r * 0.62);
    ctx.closePath();
    ctx.fillStyle = c.berrySoft; ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(-r * 0.97, cy + r * 0.33);
    ctx.quadraticCurveTo(0, cy + r * 0.52, r * 0.97, cy + r * 0.33);
    ctx.moveTo(-r * 0.86, cy + r * 0.66);
    ctx.quadraticCurveTo(0, cy + r * 0.84, r * 0.86, cy + r * 0.66);
    ctx.lineWidth = lw * 0.8; ctx.stroke();
  } else {
    // backpack strap
    ctx.beginPath();
    ctx.moveTo(-r * 0.62, cy - r * 0.55);
    ctx.quadraticCurveTo(-r * 0.25, cy + r * 0.1, -r * 0.55, cy + r * 0.6);
    ctx.lineWidth = lw * 1.2; ctx.strokeStyle = c.lavenderDeep; ctx.stroke();
    ctx.strokeStyle = c.berry; ctx.lineWidth = lw;
  }

  // face
  const fx = r * 0.14;
  const ey = cy - r * 0.08;
  ctx.fillStyle = c.berry;
  if (o.eyes === 'happy') {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(fx + s * r * 0.32, ey + r * 0.05, r * 0.11, Math.PI * 1.1, Math.PI * 1.9);
      ctx.lineWidth = lw * 0.9; ctx.stroke();
    }
  } else if (o.eyes === 'dizzy') {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      const ex = fx + s * r * 0.32;
      for (let a = 0; a < Math.PI * 3.2; a += 0.3) {
        const rr = r * 0.03 + a * r * 0.014;
        const px = ex + Math.cos(a + t * 10) * rr;
        const py = ey + Math.sin(a + t * 10) * rr;
        a === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      }
      ctx.lineWidth = lw * 0.6; ctx.stroke();
    }
  } else {
    const blink = (Math.sin(t * 1.7 + (aya ? 2 : 0)) > 0.985) ? 0.15 : 1;
    for (const s of [-1, 1]) {
      ell(ctx, fx + s * r * 0.32, ey, r * 0.1, r * 0.13 * blink);
      ctx.fill();
      ell(ctx, fx + s * r * 0.32 + r * 0.035, ey - r * 0.045, r * 0.035, r * 0.035 * blink);
      ctx.fillStyle = c.white; ctx.fill(); ctx.fillStyle = c.berry;
    }
  }
  // cheeks
  ctx.globalAlpha = (o.alpha ?? 1) * 0.75;
  for (const s of [-1, 1]) { ell(ctx, fx + s * r * 0.58, cy + r * 0.16, r * 0.15, r * 0.09); ctx.fillStyle = c.blushDeep; ctx.fill(); }
  ctx.globalAlpha = o.alpha ?? 1;
  // mouth
  ctx.beginPath();
  ctx.moveTo(fx - r * 0.1, cy + r * 0.12);
  ctx.quadraticCurveTo(fx - r * 0.05, cy + r * 0.2, fx, cy + r * 0.12);
  ctx.quadraticCurveTo(fx + r * 0.05, cy + r * 0.2, fx + r * 0.1, cy + r * 0.12);
  ctx.lineWidth = lw * 0.7; ctx.stroke();

  // aya's bow on the right ear
  if (aya) {
    ctx.save();
    ctx.translate(r * 0.45, cy - r * 0.78);
    ctx.lineWidth = lw * 0.8;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(s * r * 0.32, -r * 0.24, s * r * 0.34, 0);
      ctx.quadraticCurveTo(s * r * 0.32, r * 0.24, 0, 0);
      ctx.fillStyle = c.lavender; ctx.fill(); ctx.stroke();
    }
    ell(ctx, 0, 0, r * 0.08, r * 0.08); ctx.fillStyle = c.lavenderDeep; ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

/** Small heart-bearing letter collectible. (x,y) centre, s = half width. */
export function drawLetter(ctx, x, y, s, t = 0) {
  const c = colors();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t * 3) * 0.12);
  ctx.lineWidth = s * 0.16; ctx.lineJoin = 'round'; ctx.strokeStyle = c.berry;
  rrect(ctx, -s, -s * 0.7, s * 2, s * 1.4, s * 0.2);
  ctx.fillStyle = c.paper; ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-s, -s * 0.62); ctx.lineTo(0, s * 0.1); ctx.lineTo(s, -s * 0.62);
  ctx.stroke();
  drawHeart(ctx, 0, s * 0.18, s * 0.3, c.blushDeep, null);
  ctx.restore();
}

// ── SVG (DOM) art ────────────────────────────────────────────
const S = 'stroke="var(--berry)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"';

export const svgHeart = (cls = '') => `<svg viewBox="0 0 32 32" aria-hidden="true" class="${cls}"><path class="heart-fill" d="M16 28S3 20 3 11.5A6.5 6.5 0 0 1 16 8a6.5 6.5 0 0 1 13 3.5C29 20 16 28 16 28z" ${S.replace('3.5', '2.5')}/></svg>`;

export const svgSparkle = `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 0c.8 5.6 4.4 9.2 10 10-5.6.8-9.2 4.4-10 10-.8-5.6-4.4-9.2-10-10C5.6 9.2 9.2 5.6 10 0z"/></svg>`;

export const svgMoon = `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M40 6a26 26 0 1 0 18 40A22 22 0 0 1 40 6z" fill="var(--star)"/><circle cx="24" cy="30" r="3" fill="var(--butter)"/><circle cx="32" cy="44" r="2" fill="var(--butter)"/></svg>`;

export const svgSound = (on) => on
  ? `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="var(--berry)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" fill="var(--blush)"/><path d="M15.5 9.5a3.5 3.5 0 0 1 0 5M18 7a7 7 0 0 1 0 10"/></svg>`
  : `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="var(--berry)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" fill="var(--berry-faint)"/><path d="M16 10l4 4M20 10l-4 4"/></svg>`;

export const svgPin = (fill) => `<svg viewBox="0 0 30 30" aria-hidden="true"><path d="M15 28s-9-8.5-9-15a9 9 0 0 1 18 0c0 6.5-9 15-9 15z" fill="${fill}" ${S.replace('3.5', '2.2')}/><circle cx="15" cy="12.5" r="3.2" fill="var(--paper)" ${S.replace('3.5', '1.8')}/></svg>`;

export const svgMiniMe = `<svg viewBox="0 0 32 32" aria-hidden="true"><ellipse cx="11" cy="8" rx="3.2" ry="7" transform="rotate(-12 11 8)" fill="var(--paper)" ${S.replace('3.5', '1.8')}/><ellipse cx="20" cy="8" rx="3.2" ry="7" transform="rotate(12 20 8)" fill="var(--paper)" ${S.replace('3.5', '1.8')}/><ellipse cx="16" cy="20" rx="11" ry="10" fill="var(--paper)" ${S.replace('3.5', '1.8')}/><path d="M6 23q10 5 20 0v3q-10 5-20 0z" fill="var(--berry-soft)"/><circle cx="13" cy="18.5" r="1.5" fill="var(--berry)"/><circle cx="20" cy="18.5" r="1.5" fill="var(--berry)"/></svg>`;

export const svgLetterIcon = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="2.5" fill="var(--paper)" stroke="var(--berry)" stroke-width="2"/><path d="M3 6l9 7 9-7" fill="none" stroke="var(--berry)" stroke-width="2" stroke-linejoin="round"/></svg>`;

/** Story icons, 100×100, same outline as everything else. */
export const storyIcons = {
  tetouan: `<svg viewBox="0 0 100 100" aria-hidden="true">
    <path d="M4 70 24 44l14 14 18-26 22 24 18-10v44H4z" fill="var(--mint)" ${S}/>
    <rect x="58" y="30" width="12" height="40" fill="var(--paper)" ${S}/><path d="M56 30h16l-8-10z" fill="var(--tile)" ${S}/>
    <rect x="14" y="56" width="26" height="30" fill="var(--paper)" ${S}/><path d="M12 56h30l-4-7H16z" fill="var(--tile)" ${S}/>
    <path d="M22 86V74a5 5 0 0 1 10 0v12" fill="var(--blush)" ${S}/>
    <rect x="40" y="62" width="40" height="24" fill="var(--paper)" ${S}/><path d="M38 62h44l-5-7H43z" fill="var(--tile)" ${S}/>
    <path d="M52 72a4 4 0 0 1 8 0v4h-8z" fill="var(--sea)" ${S.replace('3.5', '2.5')}/>
    <path d="M2 88h96" ${S}/></svg>`,
  phone: `<svg viewBox="0 0 100 100" aria-hidden="true">
    <rect x="30" y="12" width="40" height="76" rx="9" fill="var(--paper)" ${S}/>
    <rect x="36" y="22" width="28" height="50" rx="3" fill="var(--lavender)" ${S.replace('3.5', '2.5')}/>
    <path d="M50 60s-10-6-10-12.5a5 5 0 0 1 10-2.5 5 5 0 0 1 10 2.5C60 54 50 60 50 60z" fill="var(--blush-deep)" ${S.replace('3.5', '2.5')}/>
    <circle cx="50" cy="80" r="3" fill="var(--berry)"/>
    <path d="M78 26a14 14 0 0 1 0 20M84 20a22 22 0 0 1 0 32M22 26a14 14 0 0 0 0 20M16 20a22 22 0 0 0 0 32" fill="none" ${S}/></svg>`,
  bracelet: `<svg viewBox="0 0 100 100" aria-hidden="true">
    <ellipse cx="50" cy="54" rx="36" ry="22" fill="none" stroke="var(--berry)" stroke-width="11"/>
    <ellipse cx="50" cy="54" rx="36" ry="22" fill="none" stroke="var(--butter)" stroke-width="5.5"/>
    <rect x="20" y="62" width="60" height="24" rx="12" fill="var(--paper)" ${S}/>
    <text x="50" y="79" text-anchor="middle" direction="rtl" font-family="system-ui, sans-serif" font-weight="700" font-size="15" fill="var(--berry)">دل‌آرا</text>
    <path d="M78 30l2.5 5 5.5.8-4 3.8 1 5.4-5-2.6-5 2.6 1-5.4-4-3.8 5.5-.8z" fill="var(--paper)" ${S.replace('3.5', '2')}/>
    <path d="M18 24s-6-3.6-6-7.5a3 3 0 0 1 6-1.4 3 3 0 0 1 6 1.4c0 3.9-6 7.5-6 7.5z" fill="var(--blush-deep)" ${S.replace('3.5', '2')}/></svg>`,
  plane: `<svg viewBox="0 0 100 100" aria-hidden="true">
    <path d="M8 74q20-10 40-6t44-8" fill="none" ${S} stroke-dasharray="2 9"/>
    <path d="M22 50 82 26a7 7 0 0 1 5 12L32 64z" fill="var(--paper)" ${S}/>
    <path d="M52 38 40 18h10l20 12M46 55l2 22h8l6-28" fill="var(--sky)" ${S}/>
    <path d="M28 56 14 48l4-6 14 6" fill="var(--blush)" ${S}/>
    <circle cx="68" cy="34" r="2.5" fill="var(--berry)"/><circle cx="58" cy="38" r="2.5" fill="var(--berry)"/></svg>`,
  suitcase: `<svg viewBox="0 0 100 100" aria-hidden="true">
    <path d="M38 28v-8a4 4 0 0 1 4-4h16a4 4 0 0 1 4 4v8" fill="none" ${S}/>
    <rect x="18" y="28" width="64" height="54" rx="9" fill="var(--lavender-deep)" ${S}/>
    <path d="M36 28v54M64 28v54" ${S}/>
    <circle cx="27" cy="86" r="4" fill="var(--paper)" ${S.replace('3.5', '2.5')}/><circle cx="73" cy="86" r="4" fill="var(--paper)" ${S.replace('3.5', '2.5')}/>
    <circle cx="50" cy="46" r="8" fill="var(--butter)" ${S.replace('3.5', '2.5')}/>
    <rect x="40" y="60" width="20" height="11" rx="3" fill="var(--blush)" transform="rotate(-8 50 65)" ${S.replace('3.5', '2.5')}/>
    <path d="M72 38l3 6 6 1-4.5 4 1 6-5.5-3-5.5 3 1-6-4.5-4 6-1z" fill="var(--paper)" ${S.replace('3.5', '2')}/></svg>`,
  heart: `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 86S12 62 12 36a19 19 0 0 1 38-8 19 19 0 0 1 38 8c0 26-38 50-38 50z" fill="var(--blush-deep)" ${S}/></svg>`,
};

export const picColors = ['var(--peach)', 'var(--sky)', 'var(--blush)', 'var(--butter)', 'var(--mint)'];
