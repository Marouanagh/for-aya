// Soft, synthesised sound effects. Silent until the first tap starts audio,
// and silent when muted (they go through the shared sfx bus).
import { audioCtx, sfxOut, hz } from './music.js';

let noiseBuf = null;
function noise(ctx) {
  if (noiseBuf) return noiseBuf;
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuf;
}

function env(ctx, g, t, a, peak, dur) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
}

function osc(freq, { type = 'sine', at = 0, dur = 0.2, gain = 0.2, to = null, attack = 0.006 } = {}) {
  const ctx = audioCtx(); const out = sfxOut();
  if (!ctx || !out) return;
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator(); const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.8);
  env(ctx, g, t, attack, gain, dur);
  o.connect(g).connect(out);
  o.start(t); o.stop(t + dur + 0.05);
}

function hiss({ at = 0, dur = 0.25, gain = 0.15, from = 800, to = 3000, type = 'bandpass', q = 1.2, attack = 0.02 } = {}) {
  const ctx = audioCtx(); const out = sfxOut();
  if (!ctx || !out) return;
  const t = ctx.currentTime + at;
  const s = ctx.createBufferSource(); s.buffer = noise(ctx);
  s.playbackRate.value = 0.8 + Math.random() * 0.4;
  const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = ctx.createGain(); env(ctx, g, t, attack, gain, dur);
  s.connect(f).connect(g).connect(out);
  s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
}

const chord = (notes, gap = 0.06, gain = 0.12, dur = 0.6) => notes.forEach((m, i) => { osc(hz(m), { at: i * gap, dur, gain }); osc(hz(m) * 2, { at: i * gap, dur: dur * 0.4, gain: gain * 0.25 }); });

export const sfx = {
  tap: () => osc(620, { dur: 0.09, gain: 0.12, to: 880, type: 'triangle' }),
  whoosh: () => hiss({ dur: 0.55, gain: 0.12, from: 300, to: 2600, attack: 0.2 }),
  seal: () => { osc(180, { dur: 0.12, gain: 0.3, to: 90, type: 'triangle' }); hiss({ dur: 0.08, gain: 0.2, from: 2000, to: 1200, type: 'highpass' }); },
  paper: () => hiss({ dur: 0.45, gain: 0.09, from: 1800, to: 5000, type: 'highpass', attack: 0.08 }),
  pen: () => hiss({ dur: 0.06 + Math.random() * 0.05, gain: 0.035, from: 2500 + Math.random() * 1500, to: 4500, q: 3, attack: 0.01 }),
  flip: () => { hiss({ dur: 0.22, gain: 0.1, from: 900, to: 4000, attack: 0.03 }); osc(520, { at: 0.12, dur: 0.12, gain: 0.08, type: 'triangle' }); },
  sparkle: () => chord([84, 88, 91, 96], 0.045, 0.06, 0.5),
  jump: () => osc(330, { dur: 0.18, gain: 0.12, to: 720, type: 'triangle' }),
  coin: (i = 0) => { osc(hz(79 + (i % 5) * 2), { dur: 0.12, gain: 0.12 }); osc(hz(86 + (i % 5) * 2), { at: 0.06, dur: 0.18, gain: 0.1 }); },
  letter: () => chord([76, 81, 84], 0.05, 0.1, 0.4),
  bonk: () => { osc(220, { dur: 0.3, gain: 0.25, to: 90, type: 'triangle' }); osc(880, { at: 0.08, dur: 0.5, gain: 0.04, to: 600 }); },
  win: () => chord([72, 76, 79, 84, 88], 0.1, 0.13, 0.9),
  puff: () => hiss({ dur: 0.35, gain: 0.18, from: 600, to: 200, type: 'lowpass', attack: 0.02 }),
  party: () => { chord([72, 76, 79, 84], 0.08, 0.12, 0.9); for (let i = 0; i < 6; i++) hiss({ at: 0.2 + i * 0.07, dur: 0.06, gain: 0.08, from: 3000, to: 2000, type: 'highpass' }); },
  rattle: () => { for (let i = 0; i < 4; i++) osc(1200 + Math.random() * 900, { at: i * 0.06, dur: 0.05, gain: 0.05, type: 'triangle' }); },
  unfold: () => { hiss({ dur: 0.3, gain: 0.08, from: 1500, to: 4500, type: 'highpass', attack: 0.05 }); chord([79, 84], 0.08, 0.07, 0.5); },
  hug: () => chord([65, 69, 72, 77, 81], 0.09, 0.12, 1.1),
};
