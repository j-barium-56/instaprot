// InstaProt's entry into molart: one shared renderer that paints a structure
// in a named style and returns a PNG. Built as a single ES module into
// instaprot/vendor/molart.painter.js.
import { loadStructure } from './io/load';
import { allStyles, getStyle } from './art/registry';
import { MolartRenderer } from './renderer/renderer';

let renderer: MolartRenderer | null = null;

function ensure(): MolartRenderer {
  if (renderer) return renderer;
  // The renderer runs its own draw loop on this canvas; keep it tiny, square
  // (exports frame the central square) and out of sight. One WebGL context, reused.
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;left:-200px;top:0;width:64px;height:64px;pointer-events:none;opacity:0';
  document.body.appendChild(canvas);
  renderer = new MolartRenderer(canvas);
  return renderer;
}

export const styles = () => allStyles().map((s) => ({ id: s.id, label: s.label, technique: s.technique }));

/** Paint `text` (mmCIF or PDB) in style `styleId` on white paper; resolves to a PNG blob. */
export async function paint(text: string, name: string, styleId: string, size = 900, seed = 0): Promise<Blob> {
  const r = ensure();
  const s = loadStructure(text, name);
  r.setStructure(s);
  r.setStyle(getStyle(styleId), { seed, deform: 0, art: false, faces: true, ascii: 0.5, colors: null });
  return r.exportPNG(size, size, false);
}
