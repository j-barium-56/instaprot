// Reads the caption aloud with the browser's own speech engine (Web Speech
// API): no server, no audio files.
//
// Browsers only let a page start speaking from a user gesture. iOS Safari and
// Chrome both refuse a first utterance that is not inside a tap or key
// handler, so `unlock()` must be called synchronously from one; after that,
// later utterances may start on their own.

const VOLUME_KEY = 'instaprot:volume';
const ON_KEY = 'instaprot:narrate';

// Some engines never fire `end` (an utterance garbage-collected mid-sentence,
// a voice that fails silently). Never let that stall the narration.
const FALLBACK_MS_PER_CHAR = 95;
const FALLBACK_SLACK_MS = 2500;
// No real sentence is spoken this fast. An `end` sooner than this, with no
// `start` before it, means the engine has no audio (some embedded browsers
// and locked-down devices behave this way) rather than that it spoke.
const SILENT_END_MS = 250;

// macOS ships novelty voices that sing, bleat or bubble. Fun once, but they
// make the facts impossible to follow, so they are never rolled.
const NOVELTY = /^(Bahh|Bells|Boing|Bubbles|Cellos|Good News|Bad News|Jester|Organ|Pipe Organ|Superstar|Wobble)\b/i;

export class Narrator {
  constructor() {
    this.supported = typeof window !== 'undefined'
      && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
    this.enabled = this.supported && localStorage.getItem(ON_KEY) === '1';
    const v = Number(localStorage.getItem(VOLUME_KEY));
    this.volume = Number.isFinite(v) && localStorage.getItem(VOLUME_KEY) !== null ? clamp01(v) : 0.8;
    this.unlocked = false;
    this.token = 0;
    this.current = null;   // the live utterance, kept referenced so it is not collected
    this.timer = null;
    this.voice = null;
    this.onSpeaking = () => {};   // (bool) — lets the music duck under the voice
    if (this.supported) {
      this._pickVoice();
      speechSynthesis.addEventListener?.('voiceschanged', () => this._pickVoice());
    }
  }

  _pickVoice() {
    const voices = speechSynthesis.getVoices();
    if (!voices.length) return;
    // English voices only: the captions are English, and a French voice
    // reading English is funny exactly once.
    this.voices = voices.filter(v => /^en([-_]|$)/i.test(v.lang) && !NOVELTY.test(v.name));
    const rank = v => (v.localService ? 2 : 0)
      + (/^en[-_](US|GB)/i.test(v.lang) ? 1 : 0)
      + (/(Samantha|Daniel|Karen|Google US English|Natural|Premium|Enhanced)/i.test(v.name) ? 2 : 0);
    this.voice = [...this.voices].sort((a, b) => rank(b) - rank(a))[0] || null;
  }

  /**
   * A random narrator for one structure: any English voice the device has,
   * with pitch and speed nudged a little. Kept small enough to stay clear.
   */
  rollVoice() {
    const list = this.voices?.length ? this.voices : [];
    return {
      voice: list.length ? list[Math.floor(Math.random() * list.length)] : null,
      pitch: +(0.85 + Math.random() * 0.35).toFixed(2),
      rate: +(0.95 + Math.random() * 0.15).toFixed(2),
    };
  }

  setEnabled(on) {
    this.enabled = this.supported && !!on;
    try { localStorage.setItem(ON_KEY, this.enabled ? '1' : '0'); } catch {}
    if (!this.enabled) this.cancel();
  }

  setVolume(v) {
    this.volume = clamp01(v);
    try { localStorage.setItem(VOLUME_KEY, String(this.volume)); } catch {}
  }

  /** Call from inside a tap or key handler before the first `say`. */
  unlock() {
    if (!this.supported || this.unlocked) return;
    this.unlocked = true;
    // An empty utterance inside the gesture is enough to open the gate on iOS.
    try { speechSynthesis.speak(new SpeechSynthesisUtterance('')); } catch {}
  }

  get speaking() { return !!this.current; }

  /**
   * Speak `text`, one sentence per utterance (Chrome cuts long utterances off
   * after about 15 seconds), then call `done(ok)`. A later `say` or `cancel`
   * makes this one stale: its `done` is never called. `cast` is an optional
   * { voice, pitch, rate } from rollVoice(). On failure `done(false, reason)`
   * gets 'not-allowed' (no user gesture yet), 'silent' (no audio) or the
   * engine's own error code.
   */
  say(text, done = () => {}, cast = null) {
    if (!this.supported) return;
    const token = this._stop();
    const parts = text
      .split(/(?<=[.!?;:])\s+/)
      .map(s => s.trim())
      .filter(Boolean);
    const next = i => {
      if (token !== this.token) return;
      if (i >= parts.length) {
        this.current = null;
        this.onSpeaking(false);
        done(true, null);
        return;
      }
      const u = new SpeechSynthesisUtterance(parts[i]);
      u.volume = this.volume;
      u.rate = cast?.rate || 1.02;
      u.pitch = cast?.pitch || 1;
      const voice = cast?.voice || this.voice;
      if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = 'en-US';
      let finished = false;
      let started = false;
      const t0 = performance.now();
      const finish = (ok, reason = null) => {
        if (finished || token !== this.token) return;
        finished = true;
        clearTimeout(this.timer);
        if (ok) next(i + 1);
        else { this.current = null; this.onSpeaking(false); done(false, reason); }
      };
      u.onstart = () => { started = true; };
      u.onend = () => {
        if (!started && performance.now() - t0 < SILENT_END_MS) finish(false, 'silent');
        else finish(true);
      };
      u.onerror = e => {
        // `interrupted` / `canceled` come from our own cancel(); the token
        // check above already drops those.
        if (e.error === 'not-allowed') this.unlocked = false;
        finish(false, e.error || 'error');
      };
      this.current = u;
      this.onSpeaking(true);
      clearTimeout(this.timer);
      this.timer = setTimeout(() => finish(true), parts[i].length * FALLBACK_MS_PER_CHAR / u.rate + FALLBACK_SLACK_MS);
      speechSynthesis.speak(u);
    };
    next(0);
  }

  _stop() {
    clearTimeout(this.timer);
    if (this.current) this.onSpeaking(false);
    this.current = null;
    if (this.supported && (speechSynthesis.speaking || speechSynthesis.pending)) speechSynthesis.cancel();
    return ++this.token;
  }

  cancel() { if (this.supported) this._stop(); }
}

function clamp01(v) { return Math.max(0, Math.min(1, Number(v) || 0)); }
