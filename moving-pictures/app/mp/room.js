'use strict';
/**
 * The room some files need on the disk (docs/drivers/MOVING_PICTURES.md, "The parts"), counted here for the page and for
 * what fetches them (lib/getting.js) alike. A file has `bytes`, and `opens` when it is an archive: how large what is in
 * it is. Archives come in first and go once opened, so nothing else ever waits beside an archive and its contents.
 */
(function (root) {
  /** What is left free beside them. */
  const SPARE = 3e9;
  /** { down: what is fetched, needs: the most of it there is at one time, stays: what is there afterwards }. */
  const roomOf = (files) => {
    let down = 0; let opening = 0; let stays = 0;
    for (const f of files) { const n = f.bytes || 0; down += n; if (f.opens) opening += n + f.opens; stays += f.opens || n; }
    return { down, needs: Math.max(opening, stays), stays };
  };
  const api = { roomOf, SPARE };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.MPRoom = api;
}(typeof window === 'undefined' ? globalThis : window));
