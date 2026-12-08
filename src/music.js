// Background music. If public/music.mp3 exists it plays that; otherwise a
// small music-box lullaby is synthesised live with WebAudio (no file to load,
// nothing to license: the tune is written here).

const BEAT = 60 / 76;
// [midi, beats] per bar; 0 = rest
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
const BASS = [53, 57, 58, 48, 53, 50, 58, 53]; // F A Bb C F D Bb F
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

let mode = null; // 'file' | 'synth'
let audio = null;
let ctx = null;
let master = null;
let timer = null;
let nextTime = 0;
let step = 0;
let muted = false;
let started = false;
let hasFile = false;

// Probe for a user-supplied mp3 before the first tap, so play() can run
// synchronously inside the tap (iOS requires that).
export const ready = fetch('./music.mp3', { method: 'HEAD' })
  .then((r) => { hasFile = r.ok && (r.headers.get('content-type') || '').includes('audio'); })
  .catch(() => {});

function note(freq, t, dur, gain, type = 'sine') {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function bell(m, t, beats) {
  const f = hz(m);
  const d = Math.max(1.1, beats * BEAT * 1.4);
  note(f, t, d, 0.5);
  note(f * 2, t, d * 0.5, 0.12);
  note(f * 4.01, t, 0.25, 0.04);
}

function scheduleBar(bar, t0) {
  let t = t0;
  for (const [m, b] of MELODY[bar]) { if (m) bell(m, t, b); t += b * BEAT; }
  const root = hz(BASS[bar]);
  note(root, t0, BEAT * 2.6, 0.22, 'triangle');
  note(root * 1.5, t0 + BEAT, BEAT * 1.2, 0.08, 'triangle');
  note(root * 2, t0 + BEAT * 2, BEAT * 1.2, 0.07, 'triangle');
}

function startSynth() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.16;
  // a little room: feedback delay through a lowpass
  const delay = ctx.createDelay();
  delay.delayTime.value = 0.32;
  const fb = ctx.createGain();
  fb.gain.value = 0.28;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 2400;
  master.connect(ctx.destination);
  master.connect(delay);
  delay.connect(lp).connect(fb).connect(delay);
  lp.connect(ctx.destination);
  nextTime = ctx.currentTime + 0.1;
  const tick = () => {
    while (nextTime < ctx.currentTime + 0.6) {
      scheduleBar(step % MELODY.length, nextTime);
      nextTime += BEAT * 3;
      step++;
      if (step % 16 === 0) nextTime += BEAT * 3; // breathe between loops
    }
  };
  tick();
  timer = setInterval(tick, 150);
}

/** Call inside the first user gesture. */
export function startMusic() {
  if (started) return;
  started = true;
  if (hasFile) {
    mode = 'file';
    audio = new Audio('./music.mp3');
    audio.loop = true;
    audio.volume = 0.5;
    audio.muted = muted;
    audio.play().catch(() => {});
  } else {
    mode = 'synth';
    startSynth();
  }
}

export function setMuted(m) {
  muted = m;
  if (mode === 'file' && audio) audio.muted = m;
  if (mode === 'synth' && master) master.gain.setTargetAtTime(m ? 0 : 0.16, ctx.currentTime, 0.08);
}

export const isMuted = () => muted;

/** Lower the music while the mic listens for a blow. */
export function duck(on) {
  if (mode === 'synth' && master && !muted) master.gain.setTargetAtTime(on ? 0.03 : 0.16, ctx.currentTime, 0.2);
  if (mode === 'file' && audio) audio.volume = on ? 0.1 : 0.5;
}

/** Tiny "pop" sound effect for collecting things (synth mode only). */
export function blip(freq = 880) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  note(freq, t, 0.18, 0.25);
  note(freq * 1.5, t + 0.05, 0.2, 0.15);
}

document.addEventListener('visibilitychange', () => {
  if (!started) return;
  if (document.hidden) { ctx?.suspend(); audio?.pause(); }
  else { ctx?.resume(); if (audio && !muted) audio.play().catch(() => {}); }
});

export function stopTimer() { clearInterval(timer); }
