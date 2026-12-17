// Wiring: boot the feed, keep the toolbar in sync, handle keys and the saved list.

import { STYLES, COLORS, COLOR_LABELS, RCSB_PAGE } from './config.js';
import { poolCount } from './rcsb.js';
import { StagePool } from './viewer.js';
import { Feed, toast } from './feed.js';
import { Narrator } from './narrator.js';
import { MusicBox } from './music.js';
import { FINISHES } from './looks.js';

const $ = id => document.getElementById(id);

// With random looks on (the default) every slide rolls its own look and the
// chips step the slide on screen. With them off, every slide shares one look,
// remembered here, and the chips change it for all of them.
const prefs = {
  get random() { return localStorage.getItem('instaprot:random') !== '0'; },
  set random(v) { try { localStorage.setItem('instaprot:random', v ? '1' : '0'); } catch {} },
  get fixed() {
    const style = localStorage.getItem('instaprot:style');
    const color = localStorage.getItem('instaprot:color');
    return { style: STYLES.includes(style) ? style : STYLES[0], color: COLORS.includes(color) ? color : COLORS[0] };
  },
  set fixed({ style, color }) {
    try { localStorage.setItem('instaprot:style', style); localStorage.setItem('instaprot:color', color); } catch {}
  },
};

// Two separate lists, deliberately not merged. `saved` is whatever this
// visitor hearted, in their own localStorage — friends open the same site and
// only ever see their own. `picks` is the curated list committed to picks.json,
// read-only, shown to everyone. Merging them (an earlier design) made a
// friend's list fill with structures they never saved, and implied they could
// commit to a repo they cannot write to.
const saved = {
  items: JSON.parse(localStorage.getItem('instaprot:saved') || '[]'),
  has(id) { return this.items.some(i => i.id === id); },
  toggle(id, item) {
    const on = !this.has(id);
    this.items = on ? [item, ...this.items].slice(0, 200) : this.items.filter(i => i.id !== id);
    this._persist();
    return on;
  },
  add(entries) {
    const fresh = entries.filter(e => e && e.id && !this.has(e.id));
    if (!fresh.length) return 0;
    this.items = [...fresh, ...this.items].slice(0, 200);
    this._persist();
    return fresh.length;
  },
  // The body picks.json wants, for whoever can commit it.
  toJSON() {
    return JSON.stringify({ picks: this.items.map(i => ({ id: i.id, name: i.name || '' })) }, null, 2);
  },
  // Durability for people without repo access: the whole list in a URL.
  toLink() {
    const ids = this.items.map(i => i.id).join(',');
    return `${location.origin}${location.pathname}#saves=${ids}`;
  },
  _persist() {
    try { localStorage.setItem('instaprot:saved', JSON.stringify(this.items)); } catch {}
    renderSavedCount();
  },
};

const picks = { items: [] };

// no-cache because Pages serves this with a long max-age, and a stale copy
// would silently swallow whatever was just committed.
async function loadPicks() {
  try {
    const res = await fetch('picks.json', { cache: 'no-cache' });
    if (!res.ok) return;
    const data = await res.json();
    if (Array.isArray(data.picks)) picks.items = data.picks.filter(p => p && p.id);
  } catch {}
}

// A bookmarked #saves= link restores a list on any device. The hash is cleared
// afterwards so a later reload cannot resurrect something since un-hearted.
function importFromHash() {
  const m = location.hash.match(/^#saves=([0-9A-Za-z,_]+)$/);
  if (!m) return 0;
  const entries = m[1].split(',').filter(Boolean).map(id => ({ id: id.toUpperCase(), name: '' }));
  const n = saved.add(entries);
  history.replaceState(null, '', location.pathname + location.search);
  return n;
}

function renderSavedCount() {
  const badge = $('savedCount');
  badge.textContent = String(saved.items.length);
  badge.hidden = saved.items.length === 0;
}

let narrationWarned = false;
const pool = new StagePool();
const narrator = new Narrator();
const music = new MusicBox();
// The music steps back while the narrator talks.
narrator.onSpeaking = on => music.duck(on);
const feed = new Feed({
  root: $('feed'), pool, saved, narrator, music,
  random: prefs.random,
  fixed: prefs.fixed,
  onActive: slide => { hideHint(); showLook(slide); },
  onLook: slide => showLook(slide),
  onFixedLook: fixed => { prefs.fixed = fixed; },
  onNarrationBlocked: reason => {
    if (reason === 'not-allowed') { armUnlock(); return; }
    // Anything else is the device, not the moment: say so once, keep the timer.
    if (!narrationWarned) {
      narrationWarned = true;
      toast('this browser has no voice to read with — check the ringer and volume');
    }
  },
});

// Handy from the console, and the seam any future feature would hang off.
window.instaprot = { feed, pool, prefs, saved, narrator, music };

function showLook(slide) {
  if (!slide || slide !== feed.active) return;
  if (slide.art) {
    $('styleLabel').textContent = `molart · ${slide.art.label}`;
    $('colorLabel').textContent = 'the artist’s';
    return;
  }
  const finish = slide.look.finish !== 'classic' ? ` · ${FINISHES[slide.look.finish].label}` : '';
  $('styleLabel').textContent = slide.look.style + finish;
  $('colorLabel').textContent = COLOR_LABELS[slide.look.color] || slide.look.color;
}

$('styleBtn').addEventListener('click', () => feed.cycleStyle());
$('colorBtn').addEventListener('click', () => feed.cycleColor());

// ----------------------------------------------------------------- narration

const voicePanel = $('voicePanel');

function renderVoice() {
  const sound = narrator.enabled || music.enabled;
  $('voiceIcon').textContent = sound ? '🔊' : '🔇';
  $('voiceBtn').classList.toggle('on', sound);
  $('musicToggle').checked = music.enabled;
  $('musicVolume').value = String(Math.round(music.volume * 100));
  $('musicVolumeValue').textContent = `${Math.round(music.volume * 100)}%`;
  document.body.classList.toggle('music-on', music.enabled);
  $('voiceToggle').checked = narrator.enabled;
  $('voiceVolume').value = String(Math.round(narrator.volume * 100));
  $('voiceVolumeValue').textContent = `${Math.round(narrator.volume * 100)}%`;
  $('randomToggle').checked = feed.random;
  document.body.classList.toggle('fixed-looks', !feed.random);
}

$('randomToggle').addEventListener('change', e => {
  prefs.random = e.target.checked;
  feed.setRandom(e.target.checked);
  renderVoice();
  toast(e.target.checked ? '🎲 every protein rolls its own look' : 'one look for all — set it with the chips');
});

function setNarration(on) {
  narrator.setEnabled(on);
  if (on) {
    // Both calls are synchronous inside the tap that got us here, which is
    // what lets iOS Safari and Chrome start speaking.
    narrator.unlock();
    feed.narrate();
  } else {
    feed.stopNarration();
  }
  renderVoice();
}

function setMusic(on) {
  if (on) music.unlock();   // synchronous, inside the tap
  music.setEnabled(on);
  if (on && feed.active) music.play(feed.active.song);
  renderVoice();
}

$('musicToggle').addEventListener('change', e => setMusic(e.target.checked));
$('musicVolume').addEventListener('input', e => {
  music.setVolume(Number(e.target.value) / 100);
  renderVoice();
});

if (!narrator.supported) {
  $('voiceToggle').closest('.voice-row').hidden = true;
  $('voiceVolume').closest('.voice-row').hidden = true;
  $('voiceNote').hidden = true;
}
if (!music.supported) $('musicRow').hidden = true;

function openVoicePanel(open) {
  voicePanel.hidden = !open;
  $('voiceBtn').setAttribute('aria-expanded', String(open));
}

$('voiceBtn').addEventListener('click', e => {
  e.stopPropagation();
  openVoicePanel(voicePanel.hidden);
});
$('voiceToggle').addEventListener('change', e => setNarration(e.target.checked));
$('voiceVolume').addEventListener('input', e => {
  narrator.setVolume(Number(e.target.value) / 100);
  renderVoice();
});
// An utterance's volume is fixed once it starts, so on release the current
// card is read again at the new level.
$('voiceVolume').addEventListener('change', () => feed.replayCard());
document.addEventListener('pointerdown', e => {
  if (!voicePanel.hidden && !voicePanel.contains(e.target) && !$('voiceBtn').contains(e.target)) openVoicePanel(false);
});

// Narration remembered from an earlier visit cannot start by itself — the
// browser wants a gesture — so the first tap or key anywhere starts it.
function armUnlock() {
  if (!narrator.enabled && !music.enabled) return;
  const go = e => {
    // The chip, the panel and the V / M keys switch sound on or off themselves.
    if (e.target.closest?.('#voiceBtn, #voicePanel') || e.key === 'v' || e.key === 'm') return;
    ['pointerup', 'keydown'].forEach(t => document.removeEventListener(t, go, true));
    if (music.enabled) {
      music.unlock();
      if (feed.active) music.play(feed.active.song);
    }
    if (!narrator.enabled) return;
    narrator.unlocked = false;
    narrator.unlock();
    feed.narrate();
  };
  ['pointerup', 'keydown'].forEach(t => document.addEventListener(t, go, true));
}

const sheet = $('savedSheet');

function row(item, muted) {
  const a = document.createElement('a');
  a.className = 'sheet-row' + (muted ? ' is-pick' : '');
  a.href = RCSB_PAGE(item.id);
  a.target = '_blank';
  a.rel = 'noopener';
  a.innerHTML = `<span class="sheet-id"></span><span class="sheet-name"></span>`;
  a.querySelector('.sheet-id').textContent = item.id;
  a.querySelector('.sheet-name').textContent = item.name || '';
  return a;
}

function section(title, items, muted) {
  const frag = document.createDocumentFragment();
  const h = document.createElement('h3');
  h.className = 'sheet-section';
  h.textContent = title;
  frag.append(h);
  for (const item of items) frag.append(row(item, muted));
  return frag;
}

function renderSheet() {
  const list = $('savedList');
  list.innerHTML = '';

  if (saved.items.length) {
    list.append(section('Yours', saved.items, false));
  } else {
    list.innerHTML = '<p class="sheet-empty">Nothing saved yet. Hit \u2665 on a structure you like.</p>';
  }

  // A pick you have also hearted is already listed above; showing it twice
  // just reads as a bug.
  const unsaved = picks.items.filter(p => !saved.has(p.id));
  if (unsaved.length) list.append(section('Picks', unsaved, true));
}

$('savedBtn').addEventListener('click', () => {
  renderSheet();
  sheet.showModal();
});
$('savedClose').addEventListener('click', () => sheet.close());

async function copy(text, ok) {
  try {
    await navigator.clipboard.writeText(text);
    toast(ok);
  } catch {
    console.log(text);
    toast('clipboard blocked — logged to console');
  }
}

// Works for anyone, repo access or not: the list travels in the URL.
$('savedLink').addEventListener('click', () => {
  if (!saved.items.length) return toast('nothing saved yet');
  copy(saved.toLink(), 'link copied — bookmark it');
});

// The paste-into-GitHub half of the round trip, and useful only to whoever can
// push. Hidden unless this device has been flagged the owner's via #owner.
$('savedJson').addEventListener('click', () => {
  copy(saved.toJSON(), 'copied — paste into picks.json');
});

let hintTimer;
function hideHint() {
  clearTimeout(hintTimer);
  const hint = $('hint');
  if (!hint.hidden) hint.hidden = true;
}

document.addEventListener('keydown', e => {
  if (e.target.closest('input, textarea')) return;
  switch (e.key) {
    case 'ArrowDown': case 'PageDown': case 'j': e.preventDefault(); feed.next(); break;
    case 'ArrowUp': case 'PageUp': case 'k': e.preventDefault(); feed.previous(); break;
    case ' ': e.preventDefault(); feed.setPaused(!feed.paused); toast(feed.paused ? 'paused' : 'spinning'); break;
    case 'ArrowRight': case 'f': feed.nextFact(); break;
    case 'ArrowLeft': feed.previousFact(); break;
    case 's': feed.cycleStyle(); break;
    case 'c': feed.cycleColor(); break;
    case 'r': feed.remix(feed.active); break;
    case 'v': setNarration(!narrator.enabled); break;
    case 'm': setMusic(!music.enabled); break;
    case 'Escape': openVoicePanel(false); break;
    default: break;
  }
});

// Spinning a hidden tab is pure waste.
document.addEventListener('visibilitychange', () => {
  pool.setPaused(document.hidden || feed.paused);
  music.setPaused(document.hidden || feed.paused);
  // Nobody wants a protein talking from a background tab.
  if (document.hidden) feed.stopNarration();
});

async function boot() {
  const sub = $('bootSub');
  renderSavedCount();
  if (location.hash === '#owner') {
    try { localStorage.setItem('instaprot:owner', '1'); } catch {}
    history.replaceState(null, '', location.pathname);
  }
  if (localStorage.getItem('instaprot:owner')) $('savedJson').hidden = false;

  const imported = importFromHash();
  await loadPicks();
  if (imported) toast(`imported ${imported} saved structure${imported === 1 ? '' : 's'}`);
  renderVoice();
  armUnlock();

  try {
    const total = await poolCount();
    sub.textContent = `shuffling ${total.toLocaleString('en-US')} structures…`;
  } catch {
    sub.textContent = 'reaching the PDB…';
  }

  const seed = (location.hash.match(/^#([0-9A-Za-z]{4}|pdb_[0-9a-zA-Z]{8})$/) || [])[1];
  try {
    await feed.start(seed ? seed.toUpperCase() : null);
  } catch (err) {
    sub.innerHTML = `couldn’t reach RCSB.<br><span class="boot-err">${err.message}</span>`;
    return;
  }

  $('boot').classList.add('gone');
  setTimeout(() => $('boot').remove(), 600);
  const hint = $('hint');
  hint.hidden = false;
  hintTimer = setTimeout(() => { hint.hidden = true; }, 4200);
}

boot();
