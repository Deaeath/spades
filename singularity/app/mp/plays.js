'use strict';
/*
  Films that play by themselves (docs/drivers/MOVING_PICTURES.md, "The page"): our own samples, each with a still that
  stands in for it. One plays only while it is looked at, so many at a time at most, those nearest the middle first, and
  the one under the pointer whatever happens. None play where less motion is asked for, or once somebody has pressed
  Hold still, which the page remembers.

    MPPlays.face(sample)   a tile's picture: the still, and the film over it while it is in view
    MPPlays.hold(yes)      everything still, or moving again; MPPlays.held says which
    MPPlays.switch()       the button for it
*/
(function (win, doc) {
  const P = win.RunixPage; const { el } = P; const MP = win.MP; const glyph = win.MPGlyph; const L = win.MPPlays = { held: false };
  const MOST = Math.max(2, Math.min(14, win.navigator.hardwareConcurrency || 8)); const LET_GO = 9000; const seen = new Set(); let under = null; let asked = 0;

  const start = (n) => { const v = n.runixFilm; if (!v.src) v.src = n.runixUrl; if (v.paused) v.play().catch(() => {}); };
  const stop = (n) => { if (!n.runixFilm.paused) n.runixFilm.pause(); };
  /** Out of view for a while, it gives back what it had loaded. */
  const letGo = (n) => { if (seen.has(n) || n === under) return; n.runixFilm.removeAttribute('src'); n.runixFilm.load(); n.classList.remove('on'); };
  function settle() {
    asked = 0; for (const n of seen) if (!n.isConnected) seen.delete(n); let on = MP.calm() ? [] : [...seen];
    if (on.length > MOST) { const x = win.innerWidth / 2; const y = win.innerHeight / 2; on = on.map((n) => { const r = n.getBoundingClientRect(); return { n, far: Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y) - (r.width + r.height) / 2 }; }).sort((a, b) => a.far - b.far).slice(0, MOST).map((r) => r.n); }
    const go = new Set(on); if (under && !MP.calm()) go.add(under); for (const n of seen) if (go.has(n)) start(n); else stop(n);
  }
  const soon = () => { if (!asked) asked = win.requestAnimationFrame(settle); };
  const watch = typeof IntersectionObserver === 'function' ? new IntersectionObserver((list) => { for (const e of list) { const n = e.target; if (e.isIntersecting) { clearTimeout(n.runixLate); seen.add(n); } else if (seen.delete(n)) { stop(n); n.runixLate = setTimeout(letGo, LET_GO, n); } } soon(); }, { threshold: 0.15 }) : null;

  L.face = (s) => {
    const film = el('video', { muted: true, loop: true, playsInline: true, preload: 'none', tabindex: '-1', 'aria-hidden': 'true', disablePictureInPicture: true }); film.muted = true; const n = el('span', { class: 'face plays' }, el('img', { src: s.stillUrl, alt: '', loading: 'lazy', draggable: 'false' }), film); n.runixFilm = film; n.runixUrl = s.url;
    film.addEventListener('playing', () => n.classList.add('on')); if (watch) watch.observe(n);
    n.addEventListener('pointerenter', () => { under = n; soon(); }); n.addEventListener('pointerleave', () => { if (under === n) under = null; soon(); }); return n;
  };
  L.hold = (yes, { keep = true } = {}) => { if (L.held === Boolean(yes)) return; L.held = Boolean(yes); doc.documentElement.toggleAttribute('data-held', L.held); if (keep) P.keep('held', L.held); soon(); MP.say('held', L.held); };
  const drawn = (b) => { const t = L.held ? 'Let the pictures move' : 'Hold the pictures still'; b.replaceChildren(L.held ? P.icon('play') : glyph('pause')); b.title = t; b.setAttribute('aria-label', t); return b; };
  L.switch = () => drawn(el('button', { class: 'ic', type: 'button', dataset: { hold: '1' }, on: { click: () => L.hold(!L.held) } })); MP.on('held', () => doc.querySelectorAll('[data-hold]').forEach(drawn));
  P.recall('held', (yes) => { if (yes === true) L.hold(true, { keep: false }); });
}(globalThis, document));
