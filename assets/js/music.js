// Background music: openly licensed tracks bundled in assets/music, a random one
// per protein. Only the track that is playing is downloaded, and only once
// music is switched on.
//
// Playback goes through the Web Audio API (a MediaElementSource into a gain)
// rather than the <audio> element's own volume, because iOS Safari ignores
// that property: the gain is what makes the volume slider and the ducking
// under the narrator work on an iPhone.
//
// Like speech, audio may only start from a user gesture, so `unlock()` has to
// be called synchronously from a tap or key handler.

const ON_KEY = 'instaprot:music';
const VOLUME_KEY = 'instaprot:musicVolume';

const FADE_S = 0.3;   // fade between two proteins' tracks
const DUCK = 0.3;     // music level while the narrator speaks

// All by Kevin MacLeod (incompetech.com), licensed under Creative Commons:
// By Attribution 4.0 (http://creativecommons.org/licenses/by/4.0/). The
// licence asks for this credit; the caption and the Saved sheet show it.
// The files are re-encoded from the published MP3s to 128 kbps AAC, to keep
// each swipe's download small on a phone.
const ARTIST = 'Kevin MacLeod';
// `seconds` is each file's length, so the start point can go in the URL.
export const TRACKS = [
  { file: 'monkeys-spinning-monkeys.m4a', title: 'Monkeys Spinning Monkeys', seconds: 125 },
  { file: 'fluffing-a-duck.m4a', title: 'Fluffing a Duck', seconds: 67 },
  { file: 'sneaky-snitch.m4a', title: 'Sneaky Snitch', seconds: 136 },
  { file: 'run-amok.m4a', title: 'Run Amok', seconds: 107 },
  { file: 'spazzmatica-polka.m4a', title: 'Spazzmatica Polka', seconds: 96 },
  { file: 'investigations.m4a', title: 'Investigations', seconds: 93 },
  { file: 'scheming-weasel-faster.m4a', title: 'Scheming Weasel (faster version)', seconds: 89 },
  { file: 'merry-go.m4a', title: 'Merry Go', seconds: 120 },
  { file: 'quirky-dog.m4a', title: 'Quirky Dog', seconds: 148 },
  { file: 'jaunty-gumption.m4a', title: 'Jaunty Gumption', seconds: 118 },
  { file: 'le-grand-chase.m4a', title: 'Le Grand Chase', seconds: 100 },
  { file: 'happy-happy-game-show.m4a', title: 'Happy Happy Game Show', seconds: 158 },
  { file: 'winner-winner.m4a', title: 'Winner Winner!', seconds: 198 },
  { file: 'farting-around.m4a', title: 'Farting Around', seconds: 54 },
  { file: 'sneaky.m4a', title: 'Sneaky', seconds: 150 },
  { file: 'hyperfun.m4a', title: 'Hyperfun', seconds: 233 },
  { file: 'pixel-peeker-polka-faster.m4a', title: 'Pixel Peeker Polka - faster', seconds: 201 },
  { file: 'local-forecast-elevator.m4a', title: 'Local Forecast - Elevator', seconds: 189 },
  { file: 'theme-for-harold-var-3.m4a', title: 'Theme for Harold (var. 3)', seconds: 76 },
  { file: 'silly-fun.m4a', title: 'Silly Fun', seconds: 74 },
];

/**
 * Pick a protein's track. `avoid` is the previous protein's song, so two
 * neighbours never share one. `start` is the second to begin at (somewhere in
 * the first half), so the same intro does not come round every time.
 */
export function makeSong(avoid = null) {
  const pool = TRACKS.filter(t => t !== avoid?.track);
  const track = pool[Math.floor(Math.random() * pool.length)];
  return {
    track,
    start: Math.floor(Math.random() * track.seconds * 0.5),
    caption: `♫ ${track.title} · ${ARTIST} · CC BY 4.0`,
  };
}

export class MusicBox {
  constructor() {
    const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    this.supported = !!AC && typeof Audio !== 'undefined';
    this.AC = AC;
    this.enabled = this.supported && localStorage.getItem(ON_KEY) === '1';
    const v = localStorage.getItem(VOLUME_KEY);
    this.volume = v !== null && Number.isFinite(Number(v)) ? clamp01(Number(v)) : 0.5;
    this.ctx = null;
    this.audio = null;     // one element for every track, so iOS only has to unlock it once
    this.song = null;      // the song that should be playing
    this.loaded = null;    // the song whose file is in the element
    this.ducked = false;
    this.paused = false;
    this.unlocked = false;
    this.token = 0;
  }

  _ensure() {
    if (this.ctx) return;
    this.ctx = new this.AC();
    this.audio = new Audio();
    this.audio.loop = true;
    this.audio.preload = 'none';
    this.audio.addEventListener('error', () => {
      if (this.audio.src) console.warn('music: could not load', this.audio.src);
    });
    const source = this.ctx.createMediaElementSource(this.audio);
    this.gain = this.ctx.createGain();
    this.gain.gain.value = 0;
    source.connect(this.gain).connect(this.ctx.destination);
  }

  _level() {
    return this.enabled && !this.paused ? this.volume * (this.ducked ? DUCK : 1) : 0;
  }

  _ramp(to = this._level(), seconds = 0.12) {
    if (!this.ctx) return;
    const g = this.gain.gain;
    const now = this.ctx.currentTime;
    g.cancelScheduledValues(now);
    g.setValueAtTime(g.value, now);
    g.linearRampToValueAtTime(to, now + seconds);
  }

  /** Call from inside a tap or key handler. */
  unlock() {
    if (!this.supported) return;
    this._ensure();
    // iOS routes Web Audio through the ringer unless told this is playback.
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    this.unlocked = true;
    // Starting the element inside the gesture is what lets later track
    // changes play without one.
    if (this.enabled && this.song && !this.paused) this._load(this.song, true);
  }

  setEnabled(on) {
    this.enabled = this.supported && !!on;
    try { localStorage.setItem(ON_KEY, this.enabled ? '1' : '0'); } catch {}
    if (!this.ctx) return;
    if (this.enabled && this.song && !this.paused) this._load(this.song, true);
    else if (!this.enabled) this._fadeAndPause();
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
    this._ramp(this._level(), 0.25);
  }

  setPaused(paused) {
    if (this.paused === !!paused) return;
    this.paused = !!paused;
    if (!this.ctx || !this.enabled) return;
    if (paused) this._fadeAndPause();
    else if (this.song) this._load(this.song, true);
  }

  /** Make `song` the one playing (remembered while music is off or paused). */
  play(song) {
    this.song = song;
    if (!this.enabled || !this.unlocked || !this.ctx || this.paused) return;
    this._load(song, false);
  }

  _fadeAndPause() {
    const token = ++this.token;
    this._ramp(0, 0.15);
    setTimeout(() => { if (token === this.token) this.audio.pause(); }, 180);
  }

  /** Switch the element to `song`, fading out what was there first. */
  _load(song, now) {
    const token = ++this.token;
    const a = this.audio;
    const same = this.loaded === song && !!a.src;
    const start = () => {
      if (token !== this.token) return;
      const p = a.play();
      if (p) p.catch(err => { if (token === this.token) console.warn('music: playback refused', err?.name || err); });
      this._ramp(this._level(), same ? 0.12 : FADE_S);
    };
    if (same) { start(); return; }
    const swap = () => {
      if (token !== this.token) return;
      this.loaded = song;
      a.preload = 'auto';
      // A media fragment: the browser starts there itself, as soon as it can
      // (it needs a server that answers Range requests, as Pages does).
      a.src = `assets/music/${song.track.file}#t=${song.start}`;
      start();
    };
    // Inside a gesture there is no time for a fade: play must be called now.
    if (now || !a.src || a.paused) { swap(); return; }
    this._ramp(0, FADE_S);
    setTimeout(swap, FADE_S * 1000);
  }
}

function clamp01(v) { return Math.max(0, Math.min(1, Number(v) || 0)); }
