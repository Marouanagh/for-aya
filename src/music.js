// Background music + the shared AudioContext used by sound effects.
// If public/music.mp3 exists it plays that; otherwise a small music-box
// lullaby is synthesised live with WebAudio (written here, nothing to license).

const BEAT = 60 / 76;
const MELODY = [
  [[69, 1], [72, 1], [77, 1]],
  [[76, 2], [72, 1]],
  [[74, 1], [72, 1], [70, 1]],
  [[72, 1], [69, 1], [67, 1]],
  [[69, 1], [72, 1], [77, 1]],
  [[81, 2], [77, 1]],
  [[79, 1], [77, 1], [76, 1]],
  [[77, 3]],
];
const BASS = [53, 57, 58, 48, 53, 50, 58, 53];
export const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

let ctx = null;
let music = null;   // gain for the synth tune
let sfxBus = null;  // gain for sound effects
let audio = null;
let timer = null;
let nextTime = 0;
let step = 0;
let muted = false;
let started = false;
let hasFile = false;
const MUSIC_VOL = 0.15;

export const ready = fetch('./music.mp3', { method: 'HEAD' })
  .then((r) => { hasFile = r.ok && (r.headers.get('content-type') || '').includes('audio'); })
  .catch(() => {});

export const audioCtx = () => ctx;
export const sfxOut = () => sfxBus;

function tone(freq, t, dur, gain, type = 'sine', out = music) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function bell(m, t, beats) {
  const f = hz(m);
  const d = Math.max(1.1, beats * BEAT * 1.4);
  tone(f, t, d, 0.5);
  tone(f * 2, t, d * 0.5, 0.12);
  tone(f * 4.01, t, 0.25, 0.04);
}

function scheduleBar(bar, t0) {
  let t = t0;
  for (const [m, b] of MELODY[bar]) { bell(m, t, b); t += b * BEAT; }
  const root = hz(BASS[bar]);
  tone(root, t0, BEAT * 2.6, 0.22, 'triangle');
  tone(root * 1.5, t0 + BEAT, BEAT * 1.2, 0.08, 'triangle');
  tone(root * 2, t0 + BEAT * 2, BEAT * 1.2, 0.07, 'triangle');
}

function ensureCtx() {
  if (ctx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  sfxBus = ctx.createGain();
  sfxBus.gain.value = muted ? 0 : 0.5;
  sfxBus.connect(ctx.destination);
  music = ctx.createGain();
  music.gain.value = muted ? 0 : MUSIC_VOL;
  // a little room: feedback delay through a lowpass
  const delay = ctx.createDelay();
  delay.delayTime.value = 0.32;
  const fb = ctx.createGain();
  fb.gain.value = 0.28;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 2400;
  music.connect(ctx.destination);
  music.connect(delay);
  delay.connect(lp).connect(fb).connect(delay);
  lp.connect(ctx.destination);
}

function startSynth() {
  nextTime = ctx.currentTime + 0.1;
  const tick = () => {
    while (nextTime < ctx.currentTime + 0.6) {
      scheduleBar(step % MELODY.length, nextTime);
      nextTime += BEAT * 3;
      step++;
      if (step % 16 === 0) nextTime += BEAT * 3;
    }
  };
  tick();
  timer = setInterval(tick, 150);
}

/** Call inside the first user gesture. */
export function startMusic() {
  if (started) return;
  started = true;
  ensureCtx();
  ctx?.resume();
  if (hasFile) {
    audio = new Audio('./music.mp3');
    audio.loop = true;
    audio.volume = 0.5;
    audio.muted = muted;
    audio.play().catch(() => {});
  } else if (ctx) {
    startSynth();
  }
}

export function setMuted(m) {
  muted = m;
  if (audio) audio.muted = m;
  if (ctx) {
    music.gain.setTargetAtTime(m ? 0 : MUSIC_VOL, ctx.currentTime, 0.08);
    sfxBus.gain.setTargetAtTime(m ? 0 : 0.5, ctx.currentTime, 0.05);
  }
}

export const isMuted = () => muted;

/** Lower the music while the mic listens for a blow. */
export function duck(on) {
  if (ctx && !muted) music.gain.setTargetAtTime(on ? 0.02 : MUSIC_VOL, ctx.currentTime, 0.2);
  if (audio) audio.volume = on ? 0.1 : 0.5;
}

/** Small two-note chime, kept for older callers. */
export function blip(freq = 880) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  tone(freq, t, 0.18, 0.25, 'sine', sfxBus);
  tone(freq * 1.5, t + 0.05, 0.2, 0.15, 'sine', sfxBus);
}

document.addEventListener('visibilitychange', () => {
  if (!started) return;
  if (document.hidden) { ctx?.suspend(); audio?.pause(); }
  else { ctx?.resume(); if (audio && !muted) audio.play().catch(() => {}); }
});
