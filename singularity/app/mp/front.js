'use strict';
/*
  What the first room opens on (docs/drivers/MOVING_PICTURES.md, "Make"): a film of our own shots across the whole
  width, one melting into the next, with the box low in it. Each shot says what it is, and gives the words that make
  another like it. Where nothing should move it is one still, and the small frames under it change which.

    MPFront.make({ inside, like })   { node, end } - `inside` stands in it, `like(shot)` is told which one was asked for
*/
(function (win, doc) {
  const P = win.RunixPage; const { el } = P; const MP = win.MP; const glyph = win.MPGlyph; const F = win.MPFront = {};
  const MELT = 0.9; let last = -1; // where it got to, for whoever comes back to the room

  F.make = ({ inside, like }) => {
    const shots = Object.entries(MP.samples.reel || {}).map(([id]) => ({ id, ...MP.sample('reel', id) })); const wall = el('div', { class: 'ft-v', 'aria-hidden': 'true' }); const name = el('b'); const again = el('button', { class: 'btn ghost small', type: 'button', text: 'Make one like it' }); const frames = el('div', { class: 'ft-f', role: 'group', 'aria-label': 'What is playing' });
    const node = el('div', { class: 'front' }, wall, el('div', { class: 'front-in' }, ...inside), shots.length ? el('div', { class: 'ft-s' }, el('div', { class: 'ft-n' }, name, el('span', { class: 'ft-b' }, again, win.MPPlays.switch())), frames) : null);
    let at = -1; let up = null; let next = null; let seen = true; let over = false;
    const film = (s) => { const v = el('video', { src: s.url, poster: s.stillUrl, playsInline: true, preload: 'auto', tabindex: '-1', disablePictureInPicture: true, style: { objectPosition: s.at || '50% 45%' } }); v.muted = true; return v; };
    const still = (s) => el('img', { src: s.stillUrl, alt: '', style: { objectPosition: s.at || '50% 45%' } });
    /** The one before goes once the new one stands over it. */
    function bring(n) { const old = up; up = n; if (!n.isConnected) wall.append(n); n.getBoundingClientRect(); n.classList.add('on'); if (old && old !== n) { setTimeout(() => { old.remove(); if (old.pause) { old.pause(); old.removeAttribute('src'); } }, MELT * 1000 + 80); } }
    function show(i, { keep = null } = {}) {
      if (over || !shots.length) return; at = (i + shots.length) % shots.length; last = at; const s = shots[at]; name.textContent = s.name; frames.childNodes.forEach((b, k) => { if (k === at) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }); node.style.setProperty('--long', `${s.seconds}s`);
      if (MP.calm()) { bring(still(s)); return; } const v = keep || film(s); let gone = false; const on = () => { if (gone || over) return; if (at === shots.indexOf(s)) bring(v); };
      v.addEventListener('timeupdate', () => { if (!gone && v.duration && v.currentTime > v.duration - MELT) { gone = true; if (at === shots.indexOf(s)) show(at + 1, { keep: next && next.runixOf === shots[(at + 1) % shots.length].id ? next : null }); } }); v.addEventListener('error', () => { if (up !== v) bring(still(s)); });
      if (!up) { v.classList.add('on'); } if (v.readyState >= 3) on(); else v.addEventListener('canplay', on, { once: true }); if (!up) { wall.append(v); up = v; } if (seen) v.play().catch(() => {}); v.addEventListener('playing', () => { if (over) return; const n = shots[(at + 1) % shots.length]; if (shots.length > 1 && (!next || next.runixOf !== n.id)) { next = film(n); next.runixOf = n.id; } }, { once: true });
    }
    frames.append(...shots.map((s, i) => el('button', { type: 'button', 'aria-label': `Show: ${s.name}`, title: s.name, on: { click: () => show(i) } }, el('img', { src: s.stillUrl, alt: '', loading: 'lazy', draggable: 'false' }), el('i'))));
    again.addEventListener('click', () => { const s = shots[at]; if (s) like(s); }); const eye = typeof IntersectionObserver === 'function' ? new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (up && up.play) { if (seen && !MP.calm()) up.play().catch(() => {}); else up.pause(); } }) : null; if (eye) eye.observe(node);
    const held = () => { if (over) return; if (MP.calm()) { if (up && up.pause) up.pause(); node.classList.add('held'); } else { node.classList.remove('held'); if (up && up.play && seen) up.play().catch(() => {}); else show(at); } }; F.held = held;
    if (shots.length) show(last + 1); held(); return { node, end() { over = true; if (F.held === held) F.held = null; if (eye) eye.disconnect(); if (up && up.pause) up.pause(); } };
  };
  MP.on('held', () => { if (F.held) F.held(); });
}(globalThis, document));
