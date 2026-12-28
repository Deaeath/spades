'use strict';
/**
 * Where a camera is at any moment of a move, as numbers (docs/drivers/MOVING_PICTURES.md, "Camera moves"): the same on
 * the page, where each move is played on a card, and in lib/moves.js, which carries a picture through it for real. So a
 * card shows what the move does, never a drawing of something like it.
 */
(function (out) {
  const TAU = Math.PI * 2;
  /** How far along a move is at `p` of its time. */
  const EASE = {
    line: (p) => p,
    inout: (p) => p * p * (3 - 2 * p),
    in: (p) => p * p * p,
    out: (p) => 1 - (1 - p) ** 3,
    snap: (p) => { const q = Math.min(1, p / 0.22); return 1 - (1 - q) ** 4; },
    hit: (p) => { const q = Math.min(1, p / 0.16); const s = 1 - (1 - q) ** 3; return q < 1 ? s : 1 + 0.035 * Math.exp(-14 * (p - 0.16)) * Math.sin(60 * (p - 0.16)); },
    beat: (p) => 0.5 - 0.5 * Math.cos(TAU * p),
    steps: (p) => { const one = (a) => { const q = Math.min(1, Math.max(0, (p - a) / 0.07)); return 1 - (1 - q) ** 3; }; return 0.45 * one(0.12) + 0.55 * one(0.56); },
  };
  /** Hands, as slow sines that never quite repeat: [share, turns a second, phase]. */
  const HANDS = { x: [[0.6, 0.71, 0.3], [0.4, 1.37, 2.1]], y: [[0.6, 0.93, 1.1], [0.4, 1.71, 0.4]], roll: [[1, 0.53, 0.9]] };

  /** Where the camera is at `p` (0 to 1) of a shot `seconds` long. */
  function at(path, p, seconds = 4) {
    const e = (EASE[path.ease] || EASE.inout)(Math.min(1, Math.max(0, p)));
    const v = (k) => path[k][0] + (path[k][1] - path[k][0]) * e;
    const t = p * seconds;
    const wob = (k) => HANDS[k].reduce((n, [a, f, ph]) => n + a * Math.sin(TAU * f * t + ph), 0) * path.shake;
    return { zoom: v('zoom'), x: v('x') + 0.012 * wob('x'), y: v('y') + 0.014 * wob('y'), roll: v('roll') + 0.7 * wob('roll'), yaw: v('yaw'), pitch: v('pitch') };
  }

  Object.assign(out, { TAU, EASE, HANDS, at });
}(typeof module === 'object' && module.exports ? module.exports : (globalThis.MPPath = {})));
