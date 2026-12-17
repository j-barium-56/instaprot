// Reels-style background music, generated in the browser with the Web Audio
// API: no audio files, no samples, no borrowed songs. Every protein gets its
// own loop — a genre, tempo, key, chord progression and melody rolled from a
// seed — plus a suitably unhinged title for the caption's "original audio".
//
// Like speech, audio may only start from a user gesture, so `unlock()` has to
// be called synchronously from a tap or key handler.

const ON_KEY = 'instaprot:music';
const VOLUME_KEY = 'instaprot:musicVolume';

const LOOKAHEAD_S = 0.14;   // how far ahead notes are scheduled
const TICK_MS = 30;         // how often the scheduler wakes
const FADE_S = 0.35;        // crossfade between two proteins' tracks
const DUCK = 0.28;          // music level while the narrator speaks

const NOTE_NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const SCALES = {
  minor: [0, 2, 3, 5, 7, 8, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  harmonic: [0, 2, 3, 5, 7, 8, 11],
  major: [0, 2, 4, 5, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
};

// Chord progressions as scale degrees (0 = the tonic chord).
const PROGRESSIONS = {
  minor: [[0, 5, 3, 4], [0, 3, 5, 4], [0, 6, 5, 6], [0, 0, 5, 4]],
  major: [[0, 4, 5, 3], [0, 3, 4, 3], [0, 5, 3, 4], [5, 3, 0, 4]],
};

// Each genre is a recipe: tempo range, modes, swing, which instruments play and
// how busy each part is. Step patterns are 16ths over one bar. `gain` evens
// out loudness (measured RMS of one rendered loop varied about 2× across them).
const GENRES = {
  phonk: {
    label: 'phonk', gain: 1, bpm: [124, 142], scales: ['phrygian', 'minor', 'harmonic'], swing: 0,
    kick: [0, 7, 10], snare: [4, 12], hats: 8, lead: 'cowbell', bass: '808dist', leadDensity: 0.55, octave: 5,
  },
  hyperpop: {
    label: 'hyperpop', gain: 0.95, bpm: [150, 172], scales: ['major', 'mixolydian'], swing: 0,
    kick: [0, 4, 8, 12], snare: [4, 12], hats: 16, lead: 'supersaw', bass: 'saw', leadDensity: 0.75, octave: 5, arp: true,
  },
  chiptune: {
    label: '8-bit', gain: 1.7, bpm: [138, 160], scales: ['major', 'minor', 'dorian'], swing: 0,
    kick: [0, 8, 11], snare: [4, 12], hats: 8, lead: 'square', bass: 'triangle', leadDensity: 0.7, octave: 5, arp: true, chip: true,
  },
  lofi: {
    label: 'lo-fi', gain: 1.45, bpm: [72, 88], scales: ['dorian', 'major', 'minor'], swing: 0.18,
    kick: [0, 9], snare: [4, 12], hats: 8, lead: 'keys', bass: 'sine', leadDensity: 0.35, octave: 4, chords: true, crackle: true,
  },
  trap: {
    label: 'trap', gain: 0.85, bpm: [136, 150], scales: ['minor', 'harmonic', 'phrygian'], swing: 0,
    kick: [0, 3, 10], snare: [8], hats: 16, rolls: true, lead: 'bell', bass: '808', leadDensity: 0.45, octave: 5,
  },
};

const TITLE_A = ['helix', 'beta sheet', 'disulfide', 'ribosome', 'mitochondria', 'alpha carbon', 'hydrophobic core', 'active site', 'zinc finger', 'heme', 'lysozyme', 'peptide bond', 'cryo-EM', 'chaperone', 'kinase'];
const TITLE_B = ['drift', 'bounce', 'funk', 'rizz', 'aura', 'grindset', 'speedrun', 'meltdown', 'vibe check', 'anthem', 'trance', 'shuffle', 'mode', 'arc', 'slide'];
const TITLE_FX = {
  none: ['', '', ' [extended]', ' (official audio)', ' (final final v2)'],
  fast: [' (sped up)', ' (nightcore)', ' (2x speed)'],
  slow: [' (slowed + reverb)', ' (slowed)', ' (3am version)'],
};

/** A small, fast seeded PRNG (mulberry32). */
function rngFrom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pickR = (r, list) => list[Math.floor(r() * list.length)];

/** Roll a track. Pure: the same seed always gives the same song. */
export function makeSong(seed = Math.floor(Math.random() * 2 ** 31)) {
  const r = rngFrom(seed);
  const genreId = pickR(r, Object.keys(GENRES));
  const g = GENRES[genreId];
  const scaleName = pickR(r, g.scales);
  const scale = SCALES[scaleName];
  const minorish = scale[2] === 3;
  const root = Math.floor(r() * 12);
  const fx = r() < 0.18 ? 'fast' : r() < 0.22 ? 'slow' : 'none';
  let bpm = Math.round(g.bpm[0] + r() * (g.bpm[1] - g.bpm[0]));
  if (fx === 'fast') bpm = Math.round(bpm * 1.22);
  if (fx === 'slow') bpm = Math.round(bpm * 0.8);
  const prog = pickR(r, PROGRESSIONS[minorish ? 'minor' : 'major']);

  // Drums: the genre's skeleton plus a few rolled extras.
  const kick = new Set(g.kick);
  for (let s = 0; s < 16; s++) if (!kick.has(s) && s % 2 === 0 && r() < 0.12) kick.add(s);
  const snare = new Set(g.snare);
  if (r() < 0.4) snare.add(15);

  // Melody: a two-bar motif from a random walk over the scale, landing on
  // chord tones on the beat, then played twice with the ending varied — call
  // and response, which is most of what makes a loop stick.
  const motif = [];
  let deg = Math.floor(r() * 5);
  for (let bar = 0; bar < 2; bar++) {
    for (let s = 0; s < 16; s++) {
      const strong = s % 4 === 0;
      if (r() > (strong ? g.leadDensity + 0.2 : g.leadDensity)) { motif.push(null); continue; }
      deg += pickR(r, [-2, -1, -1, 0, 1, 1, 2, 3]);
      deg = Math.max(-2, Math.min(9, deg));
      if (strong) deg = Math.round(deg / 2) * 2;   // chord tones are every other scale degree
      motif.push({ deg, len: pickR(r, strong ? [1, 2, 2, 3] : [1, 1, 2]) });
    }
  }
  const variation = motif.slice(16).map(n => (n && r() < 0.5 ? { ...n, deg: n.deg + pickR(r, [-2, 2, 4]) } : n));
  const melody = [...motif, ...motif.slice(0, 16), ...variation];

  const bassRhythm = [];
  for (let s = 0; s < 16; s++) bassRhythm.push(kick.has(s) || (s % 8 === 6 && r() < 0.5));

  const title = `${pickR(r, TITLE_A)} ${pickR(r, TITLE_B)}${pickR(r, TITLE_FX[fx])}`;
  return {
    seed, genre: genreId, g, bpm, root, scale, scaleName, prog, kick, snare, melody, bassRhythm, fx,
    hatRolls: g.rolls ? new Set([pickR(r, [6, 14]), pickR(r, [7, 15])]) : new Set(),
    title,
    label: `${g.label} · ${bpm} bpm · ${NOTE_NAMES[root]} ${scaleName === 'harmonic' ? 'harmonic minor' : scaleName}`,
  };
}

const midiHz = m => 440 * 2 ** ((m - 69) / 12);

export class MusicBox {
  constructor() {
    const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    this.supported = !!AC;
    this.AC = AC;
    this.enabled = this.supported && localStorage.getItem(ON_KEY) === '1';
    const v = localStorage.getItem(VOLUME_KEY);
    this.volume = v !== null && Number.isFinite(Number(v)) ? clamp01(Number(v)) : 0.55;
    this.ctx = null;
    this.song = null;
    this.track = null;      // { song, bus, timer, step, next }
    this.ducked = false;
    this.paused = false;
    this.unlocked = false;
  }

  _ensure() {
    if (this.ctx) return;
    const ctx = new this.AC();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this._level();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    this.master.connect(comp).connect(ctx.destination);
    this.noise = this._noiseBuffer(1.5);
    this.reverb = ctx.createConvolver();
    this.reverb.buffer = this._impulse(2.8);
    this.reverbOut = ctx.createGain();
    this.reverbOut.gain.value = 0.55;
    this.reverb.connect(this.reverbOut).connect(this.master);
    this.drive = ctx.createWaveShaper();
    this.drive.curve = this._driveCurve(18);
    this.drive.oversample = '2x';
  }

  _level() { return this.enabled && !this.paused ? this.volume * (this.ducked ? DUCK : 1) * 0.9 : 0; }
  _ramp() {
    if (!this.ctx) return;
    const g = this.master.gain;
    g.cancelScheduledValues(this.ctx.currentTime);
    g.setTargetAtTime(this._level(), this.ctx.currentTime, 0.12);
  }

  /** Call from inside a tap or key handler. */
  unlock() {
    if (!this.supported) return;
    this._ensure();
    // iOS routes Web Audio through the ringer unless told this is playback.
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    // A one-sample silent buffer started inside the gesture fully wakes iOS.
    const src = this.ctx.createBufferSource();
    src.buffer = this.ctx.createBuffer(1, 1, this.ctx.sampleRate);
    src.connect(this.ctx.destination);
    src.start();
    this.unlocked = true;
  }

  setEnabled(on) {
    this.enabled = this.supported && !!on;
    try { localStorage.setItem(ON_KEY, this.enabled ? '1' : '0'); } catch {}
    if (this.enabled && this.song && this.unlocked) this._start(this.song);
    if (!this.enabled) this._stopTrack();
    this._ramp();
  }

  setVolume(v) {
    this.volume = clamp01(v);
    try { localStorage.setItem(VOLUME_KEY, String(this.volume)); } catch {}
    this._ramp();
  }

  /** Lower the music while the narrator talks. */
  duck(on) {
    if (this.ducked === !!on) return;
    this.ducked = !!on;
    this._ramp();
  }

  setPaused(paused) {
    this.paused = !!paused;
    this._ramp();
    if (!this.ctx) return;
    if (paused) {
      clearInterval(this.track?.timer);
      if (this.track) this.track.timer = null;
    } else if (this.track && !this.track.timer && this.enabled) {
      this.track.next = this.ctx.currentTime + 0.05;
      this.track.timer = setInterval(() => this._tick(), TICK_MS);
    }
  }

  /** Make `song` the one playing (it is remembered while music is off). */
  play(song) {
    this.song = song;
    if (!this.enabled || !this.unlocked || !this.ctx) return;
    if (this.track?.song === song) return;
    this._start(song);
  }

  _start(song) {
    this._stopTrack();
    const ctx = this.ctx;
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0, ctx.currentTime);
    bus.gain.linearRampToValueAtTime(song.g.gain || 1, ctx.currentTime + FADE_S);
    bus.connect(this.master);
    if (song.fx === 'slow') {
      const send = ctx.createGain();
      send.gain.value = 0.6;
      bus.connect(send).connect(this.reverb);
    }
    this.track = { song, bus, step: 0, next: ctx.currentTime + 0.06, timer: null, crackle: null };
    if (!this.paused) this.track.timer = setInterval(() => this._tick(), TICK_MS);
    if (song.g.crackle) this.track.crackle = this._crackle(bus);
    this._tick();
  }

  _stopTrack() {
    const t = this.track;
    if (!t) return;
    clearInterval(t.timer);
    const now = this.ctx.currentTime;
    t.bus.gain.cancelScheduledValues(now);
    t.bus.gain.setValueAtTime(t.bus.gain.value, now);
    t.bus.gain.linearRampToValueAtTime(0, now + FADE_S);
    try { t.crackle?.stop(now + FADE_S); } catch {}
    setTimeout(() => t.bus.disconnect(), (FADE_S + LOOKAHEAD_S + 0.5) * 1000);
    this.track = null;
  }

  _tick() {
    const t = this.track;
    if (!t || !this.ctx) return;
    const song = t.song;
    const stepDur = 60 / song.bpm / 4;
    while (t.next < this.ctx.currentTime + LOOKAHEAD_S) {
      const swing = t.step % 2 === 1 ? song.g.swing * stepDur : 0;
      this._step(song, t.step, t.next + swing, stepDur, t.bus);
      t.next += stepDur;
      t.step = (t.step + 1) % 64;   // four bars
    }
  }

  // ------------------------------------------------------------ arrangement

  _step(song, step, time, dur, out) {
    const s = step % 16;
    const bar = Math.floor(step / 16);
    const g = song.g;
    const chordDeg = song.prog[bar];
    const note = (deg, octave) => {
      const n = song.scale.length;
      const idx = ((deg % n) + n) % n;
      const oct = Math.floor(deg / n);
      return 12 * (octave + 1 + oct) + song.root + song.scale[idx];
    };

    if (song.kick.has(s)) this._kick(out, time, g.chip);
    if (song.snare.has(s)) (g.chip ? this._noiseHit(out, time, 0.12, 2500, 0.35) : this._snare(out, time));
    if (s % (16 / g.hats) === 0 || (g.hats === 8 && s % 2 === 0)) this._hat(out, time, s % 4 === 2 ? 0.16 : 0.1, g.chip);
    if (song.hatRolls.has(s) && bar % 2 === 1) {
      for (let k = 1; k < 3; k++) this._hat(out, time + (k * dur) / 3, 0.09, g.chip);
    }

    if (song.bassRhythm[s]) {
      const len = dur * (g.bass.startsWith('808') ? 3.5 : 1.8);
      this._bass(out, g.bass, midiHz(note(chordDeg, 2)), time, len);
    }

    if (g.chords && s % 8 === 0) {
      for (const d of [0, 2, 4, 6]) this._keys(out, midiHz(note(chordDeg + d, 4)), time, dur * 7.5, 0.05);
    }

    if (g.arp && s % 2 === 1 && !song.melody[step]) {
      const d = chordDeg + [0, 2, 4, 7][(s >> 1) % 4];
      this._lead(out, g.lead, midiHz(note(d, g.octave)), time, dur * 0.9, 0.05);
    }

    // Melody degrees count from the current chord's root, so the even degrees
    // landed on the beat are always that chord's own tones.
    const m = song.melody[step];
    if (m) this._lead(out, g.lead, midiHz(note(chordDeg + m.deg, g.octave)), time, dur * m.len * 0.95, 0.11);
  }

  // ----------------------------------------------------------- instruments

  _env(gain, time, peak, attack, decay) {
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(peak, time + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + attack + decay);
  }

  _osc(type, freq, time, stop) {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, time);
    o.start(time);
    o.stop(stop);
    return o;
  }

  _kick(out, time, chip) {
    const ctx = this.ctx;
    const o = this._osc(chip ? 'square' : 'sine', 160, time, time + 0.45);
    o.frequency.exponentialRampToValueAtTime(42, time + 0.12);
    const g = ctx.createGain();
    this._env(g, time, chip ? 0.35 : 0.9, 0.003, 0.38);
    o.connect(g).connect(out);
  }

  _snare(out, time) {
    this._noiseHit(out, time, 0.18, 1800, 0.5);
    const o = this._osc('triangle', 210, time, time + 0.12);
    const g = this.ctx.createGain();
    this._env(g, time, 0.25, 0.002, 0.1);
    o.connect(g).connect(out);
  }

  _hat(out, time, level, chip) {
    this._noiseHit(out, time, chip ? 0.03 : 0.045, chip ? 9000 : 8000, level, 'highpass');
  }

  _noiseHit(out, time, decay, freq, level, type = 'bandpass') {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    const g = ctx.createGain();
    this._env(g, time, level, 0.001, decay);
    src.connect(f).connect(g).connect(out);
    src.start(time, Math.random());
    src.stop(time + decay + 0.05);
  }

  _bass(out, kind, freq, time, len) {
    const ctx = this.ctx;
    const g = ctx.createGain();
    const type = { '808': 'sine', '808dist': 'sine', saw: 'sawtooth', triangle: 'triangle', sine: 'sine' }[kind] || 'sine';
    const o = this._osc(type, kind.startsWith('808') ? freq * 1.5 : freq, time, time + len + 0.05);
    if (kind.startsWith('808')) o.frequency.exponentialRampToValueAtTime(freq, time + 0.06);
    const peak = kind === 'saw' ? 0.18 : kind === 'triangle' ? 0.35 : 0.55;
    this._env(g, time, peak, 0.005, len);
    if (kind === 'saw') {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 600;
      o.connect(f).connect(g);
    } else if (kind === '808dist') {
      const pre = ctx.createGain();
      pre.gain.value = 1.8;
      o.connect(pre).connect(this._shaper()).connect(g);
    } else {
      o.connect(g);
    }
    g.connect(out);
  }

  _shaper() {
    const ws = this.ctx.createWaveShaper();
    ws.curve = this.drive.curve;
    return ws;
  }

  _keys(out, freq, time, len, level) {
    const ctx = this.ctx;
    const o = this._osc('triangle', freq, time, time + len + 0.1);
    o.detune.value = (Math.random() - 0.5) * 12;   // a little wow, like old tape
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 1400;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.exponentialRampToValueAtTime(level, time + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, time + len);
    o.connect(f).connect(g).connect(out);
  }

  _lead(out, kind, freq, time, len, level) {
    const ctx = this.ctx;
    const g = ctx.createGain();
    const stop = time + len + 0.1;
    if (kind === 'cowbell') {
      // Two detuned squares through a band-pass: the classic drum-machine cowbell recipe.
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = freq * 1.8;
      f.Q.value = 2.5;
      for (const ratio of [1, 1.48]) this._osc('square', freq * ratio, time, stop).connect(f);
      this._env(g, time, level * 1.6, 0.002, Math.min(len, 0.28));
      f.connect(g);
    } else if (kind === 'bell') {
      for (const [ratio, amp] of [[1, 1], [2.76, 0.3], [5.4, 0.12]]) {
        const og = ctx.createGain();
        og.gain.value = amp;
        this._osc('sine', freq * ratio, time, stop).connect(og).connect(g);
      }
      this._env(g, time, level * 1.2, 0.002, len + 0.25);
    } else if (kind === 'supersaw') {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 5200;
      for (const cents of [-14, 0, 14]) {
        const o = this._osc('sawtooth', freq, time, stop);
        o.detune.value = cents;
        o.connect(f);
      }
      this._env(g, time, level * 0.7, 0.005, len);
      f.connect(g);
    } else if (kind === 'keys') {
      this._keys(out, freq, time, len + 0.3, level * 0.9);
      return;
    } else {
      this._osc(kind === 'square' ? 'square' : 'triangle', freq, time, stop).connect(g);
      this._env(g, time, level * (kind === 'square' ? 0.55 : 1), 0.003, len);
    }
    g.connect(out);
  }

  _crackle(out) {
    const ctx = this.ctx;
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() < 0.0009 ? (Math.random() * 2 - 1) * 0.6 : (Math.random() * 2 - 1) * 0.012;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const g = ctx.createGain();
    g.gain.value = 0.35;
    src.connect(g).connect(out);
    src.start();
    return src;
  }

  // ---------------------------------------------------------------- buffers

  _noiseBuffer(seconds) {
    const ctx = this.ctx;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  _impulse(seconds) {
    const ctx = this.ctx;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3;
    }
    return buf;
  }

  _driveCurve(amount) {
    const n = 1024;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * 2 - 1;
      curve[i] = ((1 + amount) * x) / (1 + amount * Math.abs(x));
    }
    return curve;
  }
}

function clamp01(v) { return Math.max(0, Math.min(1, Number(v) || 0)); }
