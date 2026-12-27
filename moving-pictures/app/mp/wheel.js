'use strict';
/*
  The mark of Moving Pictures: nine pictures of one bird on a wheel, and the bird in the middle flying because they
  follow one another. It is what every film is, still pictures and nothing else, so it stands still until something is
  being made, and turns while it is.

    MPWheel.make({ size, detail })   a <span class="wheel">; detail draws the bird in each of the nine, for a large one
    MPWheel.turn(wheel, on)          set it going, or let it rest
*/
(function (win) {
  const TAU = Math.PI * 2;
  const n = (v) => Math.round(v * 100) / 100;
  /** One wing from the shoulder: up at lift 1, down at -1; the tip follows a little behind the elbow. */
  function wing(sx, sy, reach, lift, tip, back) {
    const ex = sx - back * 0.32; const ey = sy - reach * 0.56 * lift; const tx = sx - back; const ty = sy - reach * tip;
    return `M${n(sx + 7)} ${n(sy)}C${n(sx + 5)} ${n(sy - reach * 0.3 * lift)} ${n(ex + 7)} ${n(ey - 2)} ${n(tx)} ${n(ty)}C${n(tx + 3)} ${n(ty + (ey - ty) * 0.42 + 4)} ${n(ex - 5)} ${n(ey + 7)} ${n(sx - 9)} ${n(sy + 2)}Z`;
  }
  /** The bird at pose `k` of nine, in a box 100 across: its far wing, its body, its near wing. */
  function bird(k) {
    const a = (k / 9) * TAU; const lift = Math.cos(a); const tip = Math.cos(a - 0.55) * 1.04; const bob = -2.4 * Math.cos(a + 0.5); const y = 52 + bob;
    const body = `M24 ${n(y + 5)}C31 ${n(y + 2.5)} 36 ${n(y - 1.5)} 45 ${n(y - 4.5)}C54 ${n(y - 8)} 63 ${n(y - 9)} 69 ${n(y - 7.5)}C73 ${n(y - 6.6)} 75 ${n(y - 4.6)} 82 ${n(y - 3)}C76 ${n(y - 1)} 73 ${n(y + 1.4)} 67 ${n(y + 4)}C57 ${n(y + 8.4)} 44 ${n(y + 8.6)} 35 ${n(y + 7.6)}L17 ${n(y + 12)}Z`;
    return { far: wing(60, y - 5, 25, lift, tip * 0.98, 2), body, near: wing(52, y - 4, 33, lift, tip, 15) };
  }
  const draw = (k) => { const b = bird(k); return `<path class="far" d="${b.far}"/><path d="${b.body}"/><path d="${b.near}"/>`; };

  function make({ size = 28, detail = false } = {}) {
    const span = win.document.createElement('span'); span.className = 'wheel'; span.style.setProperty('--s', `${size}px`); span.setAttribute('aria-hidden', 'true');
    const nine = Array.from({ length: 9 }, (_, k) => k);
    const cells = nine.map((k) => `<g transform="rotate(${k * 40} 50 50)"><g class="cell" style="--k:${k}"><rect x="40.5" y="2" width="19" height="14" rx="${detail ? 3 : 4}"/>${detail ? `<g class="small" transform="translate(42.3 1.7) scale(.154)">${draw(k)}</g>` : ''}</g></g>`).join('');
    span.innerHTML = `<svg viewBox="0 0 100 100">${cells}<g transform="translate(50 50) scale(.72) translate(-50 -50)">${nine.map((k) => `<g class="pose" style="--k:${k}">${draw(k)}</g>`).join('')}</g></svg>`;
    return span;
  }
  const turn = (wheel, on) => { if (!wheel) return; if (on) wheel.setAttribute('data-turn', ''); else wheel.removeAttribute('data-turn'); };
  win.MPWheel = { make, turn, bird };
}(globalThis));
