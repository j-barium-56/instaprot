// The rare molart slides. molart (vendor/molart.painter.js) is a separate
// renderer with its own WebGL context, so it is loaded only when the first
// molart slide comes up, paints one still at a time, and hands back a PNG.

import { MOLART_PX } from './config.js';

let modulePromise = null;
let queue = Promise.resolve();

function load() {
  if (!modulePromise) {
    modulePromise = import('../../vendor/molart.painter.js').catch(err => {
      modulePromise = null;   // let a later slide try again
      throw err;
    });
  }
  return modulePromise;
}

/** molart's style list: [{ id, label, technique }]. */
export async function molartStyles() {
  return (await load()).styles();
}

/**
 * Paint `text` (mmCIF or PDB) in molart style `styleId`. Paints run one after
 * another: there is a single molart renderer and each paint blocks the main
 * thread briefly.
 */
export function paint(text, name, styleId, seed = 0) {
  const job = queue.then(async () => {
    const mod = await load();
    // Let a scroll that is still settling finish before the main thread is busy.
    await new Promise(r => setTimeout(r, 120));
    return mod.paint(text, name, styleId, MOLART_PX, seed);
  });
  queue = job.catch(() => {});
  return job;
}
