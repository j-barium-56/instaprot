// A small pool of live py2Dmol viewers.
//
// Each viewer owns a WebGL context and browsers only allow a handful at once,
// so the feed never creates one per slide. Instead a few canvases are kept
// alive and moved through the DOM to whichever slides are near the reader,
// reloading their coordinates as they go. Reparenting a canvas keeps its
// context, so this is much cheaper than tearing viewers down.

import { POOL_SIZE } from './config.js';
import { FINISHES } from './looks.js';

const BACKGROUND_IS_TRANSPARENT = true;

// py2Dmol's per-style defaults (LOOK_DEFAULTS in the vendored bundle), used only if the
// bundle stops exposing them.
const STYLE_DEFAULTS = {
  richardson: { width: 3, outlineWidth: 1 },
  ribbon: { width: 3, outlineWidth: 2 },
  '3d': { width: 3, outlineWidth: 0 },
  tube: { width: 3, outlineWidth: 3 },
};

export class StagePool {
  constructor({ size = POOL_SIZE } = {}) {
    this.size = size;
    this.slots = [];
    this.clock = 0;
    this.activeKey = null;
  }

  /** py2Dmol attaches to a plain div; we make one slot's worth of them lazily. */
  _newSlot() {
    const host = document.createElement('div');
    host.className = 'stage';
    // py2Dmol reads the wheel as zoom. Here the wheel is how you move through
    // the feed, so the event is stopped before it reaches the canvas — and,
    // crucially, without preventDefault, so the scroller still scrolls.
    host.addEventListener('wheel', e => e.stopPropagation(), { capture: true });
    const slot = { host, viewer: null, key: null, token: 0, used: 0 };
    this.slots.push(slot);
    return slot;
  }

  _slotFor(key, keep) {
    const mine = this.slots.find(s => s.key === key);
    if (mine) return mine;
    if (this.slots.length < this.size) return this._newSlot();
    const free = this.slots
      .filter(s => !keep.has(s.key))
      .sort((a, b) => a.used - b.used)[0];
    return free || this.slots.sort((a, b) => a.used - b.used)[0];
  }

  /**
   * Put `key`'s structure on screen inside `container`, drawn with `look`
   * ({ style, color, finish }). `keep` lists the keys that must not be evicted
   * (the reader's neighbours).
   */
  async show({ key, container, text, look, keep = new Set() }) {
    const slot = this._slotFor(key, new Set([...keep, key]));
    slot.used = ++this.clock;

    if (slot.host.parentElement !== container) container.appendChild(slot.host);
    if (slot.key === key && slot.viewer) {
      if (look && slot.look !== look) this._setLook(slot, look);
      this._applyLook(slot.viewer);
      return slot.viewer;
    }

    const token = ++slot.token;
    slot.key = key;

    // Wait for layout: py2Dmol sizes itself from the host, and a zero-height
    // host produces a zero-size canvas that never recovers.
    if (!slot.host.clientHeight) await new Promise(requestAnimationFrame);
    if (token !== slot.token) return null;

    try {
      if (!slot.viewer) {
        slot.viewer = py2Dmol.show(slot.host, text, {
          name: key,
          style: look.style,
          color: look.color,
          box: false,
          controls: false,
          orient: true,
          select: false,
        });
      } else {
        slot.viewer.resetAll();
        slot.viewer.load(text, key);
        slot.viewer.setStyle(look.style);
        try { slot.viewer.setColor(look.color); } catch { /* mode unsupported for this data */ }
        slot.viewer.orient({ animate: false });
      }
      slot.look = look;
      this._applyFinish(slot.viewer, look.finish);
      this._applyLook(slot.viewer);
      slot.viewer.autoRotate = key === this.activeKey;
      slot.viewer.render('instaprot:show');
      return slot.viewer;
    } catch (err) {
      slot.key = null;
      throw err;
    }
  }

  _applyLook(viewer) {
    if (BACKGROUND_IS_TRANSPARENT && !viewer.isTransparent) viewer.setClearColor(true);
  }

  /** Only the slide being watched is allowed to burn GPU on spinning. */
  setActive(key) {
    this.activeKey = key;
    for (const slot of this.slots) {
      if (!slot.viewer) continue;
      const shouldSpin = slot.key === key && !this.paused;
      if (slot.viewer.autoRotate !== shouldSpin) {
        slot.viewer.autoRotate = shouldSpin;
        slot.viewer.render('instaprot:spin');
      }
    }
  }

  setPaused(paused) {
    this.paused = paused;
    this.setActive(this.activeKey);
  }

  /** Redraw `key` with a new look, if it is on a canvas right now. */
  setLook(key, look) {
    const slot = this.slots.find(s => s.key === key && s.viewer);
    if (slot) this._setLook(slot, look);
  }

  _setLook(slot, look) {
    const v = slot.viewer;
    const old = slot.look || {};
    if (old.style !== look.style) v.setStyle(look.style);
    if (old.color !== look.color) {
      try { v.setColor(look.color); } catch { /* mode unsupported for this data */ }
    }
    slot.look = look;
    this._applyFinish(v, look.finish);
    this._applyLook(v);
    v.render('instaprot:look');
  }

  /**
   * A finish adjusts a style's own defaults. Those come from py2Dmol's
   * published LOOK_DEFAULTS, never from the viewer's current values: setStyle
   * does not reset every field for every style (tube keeps the previous line
   * width), so reading them back would let one slide's finish leak into the
   * next and compound as canvases are reused.
   */
  _applyFinish(v, name) {
    const f = FINISHES[name] || FINISHES.classic;
    const key = v.style === 'tube' ? 'tube' : (v.stylePreset || 'richardson');
    const d = window.py2dmolCartoon?.LOOK_DEFAULTS?.[key] || STYLE_DEFAULTS[key] || STYLE_DEFAULTS.richardson;
    // Tubes are drawn round and fat already; a full chunky finish fuses them into blobs.
    const scale = f.widthScale ? (key === 'tube' ? 1 + (f.widthScale - 1) * 0.4 : f.widthScale) : 1;
    v.lineWidth = d.width * scale;
    v.relativeOutlineWidth = f.outlineWidth ?? d.outlineWidth;
    v.outlineMode = f.outlineMode ?? (d.outlineWidth > 0 ? 'full' : 'none');
    v.shadowEnabled = f.shadow !== false;
    v.shadowStrength = f.shadowStrength ?? 0.5;
    v._invalidateShadowCache?.();
    v._invalidateSegmentCache?.();
  }

  /** Re-frame the structure on the active slide. */
  recenter(key) {
    const slot = this.slots.find(s => s.key === key);
    if (slot?.viewer) { slot.viewer.orient(); slot.viewer.render('instaprot:orient'); }
  }

  /**
   * A transparent PNG of one structure as it is currently posed. py2Dmol
   * re-renders offscreen for this, so it is the view on screen at full quality
   * rather than a scrape of the canvas.
   */
  snapshot(key) {
    const slot = this.slots.find(s => s.key === key);
    if (!slot?.viewer) return Promise.reject(new Error('nothing to save yet'));
    return new Promise((resolve, reject) => {
      slot.viewer._renderImage(
        { format: 'png', dpi: 200, transparent: true },
        (image, err) => (err || !image?.blob ? reject(err || new Error('render failed')) : resolve(image.blob)),
      );
    });
  }

  has(key) { return this.slots.some(s => s.key === key && s.viewer); }
}
