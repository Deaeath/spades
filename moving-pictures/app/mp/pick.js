'use strict';
/*
  Choosing one of many (docs/drivers/MOVING_PICTURES.md, "The page"): eighty-six looks, thirty-five camera moves,
  ninety-six things that can happen. Each is shown as what it does: a move moves, a mood is on the picture, a join
  joins, a sound is heard. Found by the words anybody would use for it (find.js).

    MPPick.open({ list | rows, title, value, many, free, clear }) → what was picked (an id, a list of them, or words), or undefined
    MPPick.menu(anchor, items, { value })                          → one of a few, from a small list by the button
    MPPick.takes({ fits, title, many })                            → something that was made, or a file from the computer
*/
(function (win, doc) {
  const P = win.RunixPage; const { el, icon } = P; const MP = win.MP; const glyph = win.MPGlyph;
  const FOCUS = 'button:not([disabled]),input,textarea,select,a[href],[tabindex="0"]';

  // ---- what a row shows ----------------------------------------------------------------------------------------------
  /** Camera moves, played on a still by the same arithmetic that films them (path.js): worked out once for each, then the browser's own to run, and only while the card is in view. */
  const SECONDS = 3.2; const REST = 1.1; const POINTS = 60;
  function posed(path, p) {
    const c = win.MPPath.at(path, p, SECONDS); const t = Math.max(-0.7, Math.min(0.7, c.yaw * 1.9)); const u = Math.max(-0.7, Math.min(0.7, c.pitch * 1.9));
    return `perspective(320px) rotateY(${(Math.asin(t) * 57.3).toFixed(2)}deg) rotateX(${(-Math.asin(u) * 57.3).toFixed(2)}deg) rotate(${(-c.roll).toFixed(2)}deg) scale(${(c.zoom * (1 + 0.16 * (Math.abs(c.yaw) + Math.abs(c.pitch)))).toFixed(3)}) translate(${((0.5 - c.x) * 100).toFixed(2)}%,${((0.5 - c.y) * 100).toFixed(2)}%)`;
  }
  const played = (path) => [...Array.from({ length: POINTS + 1 }, (_, i) => ({ transform: posed(path, i / POINTS), offset: ((i / POINTS) * SECONDS) / (SECONDS + REST) })), { transform: posed(path, 1), offset: 1 }];
  const watch = typeof IntersectionObserver === 'function' ? new IntersectionObserver((list) => { for (const e of list) { const n = e.target; if (e.isIntersecting && !MP.calm()) { if (n.runixRun) n.runixRun.play(); else n.runixRun = n.firstChild.animate(played(n.runixPath), { duration: (SECONDS + REST) * 1000, iterations: Infinity, iterationStart: Math.random() * 0.3 }); } else if (n.runixRun) n.runixRun.pause(); } }) : null;
  function moveFace(path, still) {
    const box = el('span', { class: 'face mv' }, el('img', { src: still, alt: '', draggable: 'false' })); box.runixPath = path; box.firstChild.style.transform = posed(path, path.ease === 'beat' ? 0.5 : 0.35); if (watch) watch.observe(box); return box;
  }
  let playing = null;
  function hush() { if (playing) { playing.audio.pause(); playing.btn.removeAttribute('data-on'); playing = null; } }
  function hearFace(s) {
    const btn = el('span', { class: 'face snd', role: 'button', tabindex: '-1', 'aria-hidden': 'true' }, s.wave ? el('img', { class: 'wave', src: `${MP.AT}samples/${s.wave}`, alt: '' }) : null, glyph('play'));
    const play = () => { const on = playing && playing.btn === btn; hush(); if (on) return; const audio = new Audio(s.url); playing = { audio, btn }; btn.setAttribute('data-on', ''); audio.addEventListener('ended', hush); audio.play().catch(hush); };
    btn.addEventListener('click', (e) => { e.stopPropagation(); play(); }); btn.runixPlay = play; return btn;
  }
  /** A tool for sound has nothing to look at before it has made any: what its sound looks like is drawn, 0 to 1 across. */
  const talk = (x, r) => (Math.sin(x * 23 + 1) > -0.42 ? 0.16 + (0.45 + r * 0.45) * Math.abs(Math.sin(x * 74)) ** 0.7 : 0.03); const beat = (x, r) => 0.14 + 0.72 * Math.exp(-((x * 8) % 1) * 2.6) * (Math.floor(x * 8) % 4 === 0 ? 1 : 0.62) + r * 0.12;
  const WAVES = {
    say: talk, voice: (x, r) => talk(x, r) * (x > 0.52 ? 1.25 : 0.5), song: beat, score: (x, r) => 0.1 + 0.7 * Math.sin(Math.PI * x ** 1.7) * (0.7 + r * 0.3), sound: (x, r) => (x < 0.16 ? 0.03 : Math.exp(-(x - 0.16) * 4.2) * (0.75 + r * 0.35)),
    soundtrack: (x, r) => (x < 0.3 ? 0.1 + r * 0.14 : x < 0.36 ? 0.9 : x < 0.62 ? 0.2 + 0.3 * Math.abs(Math.sin(x * 58)) : 0.12 + 0.6 * (x - 0.62) * 2 * (0.6 + r * 0.4)), clean: (x, r) => (x < 0.5 ? Math.max(talk(x, r), 0.2 + r * 0.3) : talk(x, r)), hear: talk, dub: (x, r) => talk((x * 1.7) % 1, r) * (Math.abs(x - 0.5) < 0.03 ? 0.03 : 1), soundfilm: (x, r) => 0.2 + 0.6 * Math.abs(Math.sin(x * 9.4)) * (0.7 + r * 0.3),
  };
  function waveFace(id) {
    const f = WAVES[id]; if (!f) return null; let s = 11 + id.length * 37; const rnd = () => { s = (s * 48271) % 2147483647; return s / 2147483647; }; const bars = Array.from({ length: 50 }, (_, i) => { const h = Math.min(1, Math.max(0.03, f(i / 50, rnd()))) * 74; return `<rect x="${(12.5 + i * 3.7).toFixed(1)}" y="${(65 - h / 2).toFixed(1)}" width="2" height="${h.toFixed(1)}" rx="1"/>`; }).join('');
    const n = el('span', { class: 'face g wv' }); n.innerHTML = `<svg viewBox="0 0 208 130" aria-hidden="true"><g>${bars}</g><g class="on">${bars}</g></svg>`; return n;
  }
  /** One of our samples, whatever it is: a sound is heard, a film plays while it is looked at, what was changed shows what it was. */
  const shown = (s) => (/\.(mp3|wav|ogg)$/.test(s.file) ? hearFace(s) : s.stillUrl ? win.MPPlays.face(s) : el('span', { class: `face${s.before ? ' two' : ''}` }, s.before ? el('img', { src: `${MP.AT}samples/${s.before}`, alt: '', loading: 'lazy', draggable: 'false' }) : null, el('img', { src: s.url, alt: '', loading: 'lazy', draggable: 'false', ...(s.before ? { class: 'aft' } : {}) })));
  /** The picture on a card for one row of a list, or null when it is told in words. A tool for sound has a picture with its sound across the foot of it. */
  function face(list, row) {
    const s = MP.sample(list, row.id); const heard = s && list === 'tools' && !s.stillUrl && waveFace(row.id); if (heard) { heard.classList.add('over'); heard.firstChild.setAttribute('preserveAspectRatio', 'none'); heard.prepend(el('img', { src: s.url, alt: '', loading: 'lazy', draggable: 'false' })); return heard; } if (s) return list === 'moves' && row.path ? moveFace(row.path, s.url) : shown(s);
    if (list === 'formats') { const [a, b] = String(row.shape || '16:9').split(':').map(Number); const n = Math.min(6, Math.max(3, Math.round((row.seconds || 20) / 7))); return el('span', { class: 'face g fmt', style: { '--r': (a / b) || 1.78 } }, ...Array.from({ length: n }, (_, i) => el('i', { style: { '--k': i } }))); }
    if (row.swatch) return el('span', { class: 'face sw' }, ...row.swatch.map((c) => el('i', { style: { background: c } })));
    if (row.of && row.of.pic) return row.of.pic();
    return list === 'tools' ? waveFace(row.id) : null;
  }

  // ---- the chooser ---------------------------------------------------------------------------------------------------
  let shut = null;
  const close = () => { if (shut) shut(undefined); };
  /** A panel beside the desk, over the stage: on a phone it is the whole screen. */
  function panel({ title, cls = '', foot = null }) {
    close(); hush(); const was = doc.activeElement; let settle; const over = new Promise((r) => { settle = r; });
    const x = el('button', { class: 'ic', type: 'button', 'aria-label': 'Close', on: { click: () => done(undefined) } }, icon('x')); const head = el('div', { class: 'pk-head' }, el('h2', { id: 'pk-title', text: title }), x); const body = el('div', { class: 'pk-body' });
    const box = el('section', { class: `pk ${cls}`, role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'pk-title' }, head, body, foot); const veil = el('div', { class: 'pk-veil', on: { click: () => done(undefined) } });
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(undefined); }
      if (e.key === 'Tab') { const all = [...box.querySelectorAll(FOCUS)].filter((n) => n.offsetParent); if (!all.length) return; const a = all[0]; const z = all[all.length - 1]; if (e.shiftKey && doc.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && doc.activeElement === z) { e.preventDefault(); a.focus(); } }
    };
    function done(value) { if (shut !== done) return; shut = null; hush(); box.remove(); veil.remove(); doc.removeEventListener('keydown', onKey, true); if (was && was.isConnected && was.focus) was.focus({ preventScroll: true }); settle(value); }
    shut = done; doc.addEventListener('keydown', onKey, true); doc.body.append(veil, box); return { box, head, body, done, over };
  }
  /** Arrow keys walk a grid of cards the way it is laid out. */
  function walk(grid) {
    grid.addEventListener('keydown', (e) => {
      const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 'down', ArrowUp: 'up', Home: 'first', End: 'last' }[e.key]; if (!d) return; const all = [...grid.querySelectorAll('.cd')].filter((n) => n.offsetParent); const i = all.indexOf(doc.activeElement); if (i < 0) return; e.preventDefault(); let to = all[i];
      if (typeof d === 'number') to = all[i + d]; else if (d === 'first') to = all[0]; else if (d === 'last') to = all[all.length - 1];
      else { const r = all[i].getBoundingClientRect(); const mid = r.left + r.width / 2; let best = 1e9; for (const n of all) { const q = n.getBoundingClientRect(); const dy = d === 'down' ? q.top - r.top : r.top - q.top; if (dy < 8) continue; const cost = dy * 4 + Math.abs(q.left + q.width / 2 - mid); if (cost < best) { best = cost; to = n; } } }
      if (to) { to.focus(); to.scrollIntoView({ block: 'nearest' }); }
    });
  }
  /** Rows from more than one list are told apart by the list they say they are from. */
  const idOf = (row) => (row.list ? `${row.list}:${row.id}` : row.id);
  /** The tool that takes a row of a list, and which of its settings the row is. */
  const USE = { looks: ['picture', 'look'], grades: ['grade', 'grade'], finishes: ['grade', 'finish'], lights: ['relight', 'light'], effects: ['effect', 'effect'], moves: ['move', 'move'], happenings: ['film', 'happening'], joins: ['join', 'join'], formats: ['story', 'format'], cards: ['title', 'card'], 'caption-styles': ['captions', 'style'], sounds: ['sound', 'sound'] };
  const CALLED = { tools: 'Tools', recipes: 'Ready-made', looks: 'Looks', grades: 'Colours', finishes: 'Finishes', lights: 'Light', effects: 'Effects', moves: 'Camera moves', happenings: 'Things that happen', joins: 'Joins', formats: 'Kinds of film', cards: 'Cards', 'caption-styles': 'Captions', sounds: 'Sounds' };
  const rowsOf = (list) => MP.list(list).filter((r) => !r.hidden).map((r) => ({ ...r, list }));
  /** Everything here that goes by it, whatever list it is in, the best first; each says its `list` and what that list is `called`. */
  function everywhere(want, { but = [], most = 6 } = {}) {
    if (!want.trim()) return []; const all = Object.keys(CALLED).filter((l) => !but.includes(l)).flatMap(rowsOf); const found = win.MPFind.scored(all, want, (r) => r.list); if (!found.length || !win.MPFind.words(want).length) return []; const enough = found[0].n * 0.34; const by = {}; return found.filter(({ r, n }) => { if (n < enough) return false; by[r.list] = (by[r.list] || 0) + 1; return by[r.list] <= most; }).map(({ r }) => ({ ...r, called: CALLED[r.list] }));
  }
  /** Opens the tool a row belongs to, with the row chosen in it. */
  function use(list, id) { const desk = win.MPDesk; if (list === 'recipes') { desk.open('ready', { recipe: id }); MP.say('tool', ''); return; } const [op, setting] = USE[list] || [id]; desk.open(op, setting ? { params: { [setting]: id } } : {}); MP.say('tool', op); }

  /** Whether it cannot be had yet without something being fetched: a look is asked about for the tool it is chosen in. */
  const waits = (list, row, op) => { const l = row.list || list; return l === 'looks' ? Boolean(op) && MP.lacks(op, row.id).needs.length > 0 : (l === 'tools' || l === 'recipes') && MP.lacks(row).needs.length > 0; };

  function card(list, row, { on = false, op = null, onPick }) {
    const f = face(row.list || list, row); const b = el('button', { class: `cd${f ? '' : ' told'}`, type: 'button', 'aria-pressed': on ? 'true' : 'false', dataset: { id: idOf(row) }, on: { click: () => onPick(row) } }, f, el('span', { class: 'cd-t' }, row.called ? el('em', { text: row.called }) : null, el('b', { text: row.name.replace('{it}', '…') }), row.says ? el('small', { text: row.says }) : null, waits(list, row, op) ? el('i', { class: 'cd-n', text: 'needs a download' }) : null));
    if (f && f.runixPlay) { b.addEventListener('mouseenter', () => { if (win.matchMedia('(hover: hover)').matches) f.runixPlay(); }); b.addEventListener('mouseleave', hush); } return b;
  }

  /** `wide`: what is typed is looked for in every list there is, not only among `rows`. */
  function open({ list = '', rows = null, title = 'Choose', value = null, many = false, free = false, wide = false, clear = '', placeholder = '', op = null }) {
    const all = rows || MP.list(list); const chosen = new Set(many ? value || [] : value ? [value] : []); const find = el('input', { type: 'search', class: 'pk-find', placeholder: placeholder || `Find one of ${all.length}, in your own words`, 'aria-label': `Search ${title}` });
    const groups = [...new Set(all.map((r) => r.group).filter(Boolean))]; const chips = groups.length > 1 ? el('div', { class: 'pk-groups', role: 'group', 'aria-label': 'Kinds' }) : null; const grid = el('div', { class: 'cards', dataset: { list } }); const own = el('div', { class: 'pk-own' }); const status = el('p', { class: 'sr-only', role: 'status' });
    const foot = many || clear ? el('div', { class: 'pk-foot' }) : null; const p = panel({ title, foot, cls: all.some((r) => face(r.list || list, r)) ? 'wide' : '' }); let group = ''; p.head.after(el('div', { class: 'pk-tools' }, find, chips));
    const pick = (row) => { if (!many) { p.done(idOf(row)); return; } if (chosen.has(row.id)) chosen.delete(row.id); else chosen.add(row.id); for (const n of grid.querySelectorAll('.cd')) n.setAttribute('aria-pressed', chosen.has(n.dataset.id) ? 'true' : 'false'); say(); };
    const say = () => { if (many && foot) foot.replaceChildren(el('span', { class: 'soft', text: chosen.size ? P.plural(chosen.size, 'chosen', 'chosen') : 'None chosen yet' }), el('button', { class: 'btn small', type: 'button', text: 'Use these', on: { click: () => p.done([...chosen]) } })); };
    if (!many && clear) foot.append(el('button', { class: 'btn ghost small', type: 'button', text: clear, on: { click: () => p.done('') } }));
    // Those with something to see stand together; the ones told in words alone follow in lines of their own.
    const apart = (cards) => { const seen = cards.filter((n) => n.querySelector('.face')); const told = cards.filter((n) => !n.querySelector('.face')); return seen.length && told.length ? [...seen, el('div', { class: 'pk-bare' }, ...told)] : cards; };
    const draw = () => {
      const want = find.value.trim(); const found = wide && want && !group ? everywhere(want, { most: 9 }) : win.MPFind.fitting(all.filter((r) => !group || r.group === group), want, Infinity, (r) => r.list || list); status.textContent = want ? P.plural(found.length, 'one found', 'found') : '';
      const parts = !want && !group && groups.length > 1 ? groups.flatMap((g) => [el('h3', { text: g }), ...apart(found.filter((r) => r.group === g).map((r) => card(list, r, { on: chosen.has(r.id), op, onPick: pick })))]) : found.map((r) => card(list, r, { on: chosen.has(r.id), op, onPick: pick })); grid.replaceChildren(...parts);
      own.replaceChildren(...(free && want ? [el('button', { class: 'btn ghost', type: 'button', on: { click: () => p.done(want) } }, 'Use my own words: ', el('b', { text: `“${want}”` }))] : !found.length ? [el('p', { class: 'soft', text: 'Nothing here goes by that. Try it another way.' })] : [])); own.hidden = !own.childNodes.length;
    };
    if (chips) { const all0 = [['', 'All'], ...groups.map((g) => [g, g])]; const paint = () => { for (const c of chips.children) c.setAttribute('aria-pressed', c.dataset.g === group ? 'true' : 'false'); }; chips.append(...all0.map(([g, name]) => el('button', { class: 'chip', type: 'button', dataset: { g }, text: name, on: { click: () => { group = g; paint(); draw(); p.body.scrollTo(0, 0); } } }))); paint(); }
    find.addEventListener('input', P.debounce(draw, 90)); find.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); const first = grid.querySelector('.cd'); if (first) first.click(); else if (free && find.value.trim()) p.done(find.value.trim()); } if (e.key === 'ArrowDown') { e.preventDefault(); const first = grid.querySelector('.cd'); if (first) first.focus(); } });
    walk(grid); p.body.append(own, grid, status); draw(); say(); find.focus(); const on = grid.querySelector('[aria-pressed="true"]'); if (on) on.scrollIntoView({ block: 'center' }); return p.over;
  }

  // ---- a small list by the button --------------------------------------------------------------------------------------
  let menuShut = null;
  function menu(anchor, items, { value = null, label = 'Choose', wide = false } = {}) {
    if (menuShut) menuShut(); let settle; const over = new Promise((r) => { settle = r; });
    const rows = items.filter(Boolean).map((it) => (it === '-' ? el('hr') : el('button', { class: `mn-i${it.bad ? ' bad' : ''}`, type: 'button', role: value === null ? 'menuitem' : 'menuitemradio', ...(value === null ? {} : { 'aria-checked': it.id === value ? 'true' : 'false' }), disabled: Boolean(it.off), on: { click: () => done(it.id) } }, it.glyph ? glyph(it.glyph) : null, it.pic || null, el('span', null, el('b', { text: it.name }), it.says ? el('small', { text: it.says }) : null), it.id === value && value !== null ? icon('check') : null)));
    const box = el('div', { class: `mn${wide ? ' wide' : ''}`, role: 'menu', 'aria-label': label }, ...rows); const buttons = rows.filter((n) => n.tagName === 'BUTTON');
    const off = (e) => { if (!box.contains(e.target) && !anchor.contains(e.target)) done(undefined); }; const key = (e) => { const i = buttons.indexOf(doc.activeElement); if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); e.stopPropagation(); done(undefined); } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const k = (i + (e.key === 'ArrowDown' ? 1 : buttons.length - 1)) % buttons.length; buttons[k].focus(); } };
    function done(v) { if (menuShut !== shutIt) return; menuShut = null; box.remove(); anchor.setAttribute('aria-expanded', 'false'); doc.removeEventListener('pointerdown', off, true); doc.removeEventListener('keydown', key, true); if (anchor.isConnected) anchor.focus({ preventScroll: true }); settle(v); } const shutIt = () => done(undefined); menuShut = shutIt;
    doc.body.append(box); const a = anchor.getBoundingClientRect(); const b = box.getBoundingClientRect(); const down = a.bottom + 6 + b.height <= win.innerHeight - 8 || a.top < win.innerHeight / 2; box.style.maxHeight = `${Math.max(140, down ? win.innerHeight - a.bottom - 16 : a.top - 16)}px`; box.style.left = `${Math.max(8, Math.min(win.innerWidth - b.width - 8, a.right - b.width > 8 && a.left > win.innerWidth / 2 ? a.right - b.width : a.left))}px`; if (down) box.style.top = `${a.bottom + 6}px`; else box.style.bottom = `${win.innerHeight - a.top + 6}px`;
    anchor.setAttribute('aria-expanded', 'true'); doc.addEventListener('pointerdown', off, true); doc.addEventListener('keydown', key, true); (buttons.find((n) => n.getAttribute('aria-checked') === 'true') || buttons[0] || box).focus({ preventScroll: true }); return over;
  }

  // ---- something that was made, or a file ------------------------------------------------------------------------------
  function takes({ fits = () => true, title = 'Which one?', many = false, most = 40, accept = '' } = {}) {
    const chosen = []; const foot = el('div', { class: 'pk-foot' }); const p = panel({ title, cls: 'wide', foot }); const input = el('input', { type: 'file', multiple: many, accept, 'aria-label': 'Choose a file', on: { change: () => { const files = [...input.files]; input.value = ''; if (files.length) p.done(files.slice(0, most).map((f) => MP.bring(f))); } } });
    const from = el('div', { class: 'pk-tools' }, el('button', { class: 'btn', type: 'button', on: { click: () => input.click() } }, icon('upload'), 'From this device'), input, el('span', { class: 'soft', text: 'or one of these, or drop a file anywhere on the page' })); p.head.after(from);
    const say = () => foot.replaceChildren(el('span', { class: 'soft', text: chosen.length ? P.plural(chosen.length, 'chosen', 'chosen') : 'Press the ones you want, in order' }), el('button', { class: 'btn small', type: 'button', text: 'Use these', disabled: !chosen.length, on: { click: () => p.done(chosen.slice()) } })); foot.hidden = !many; if (many) say();
    const grid = el('div', { class: 'cards takes' }); const good = MP.takes.filter(fits); const list = [...good.filter((t) => !t.part), ...good.filter((t) => t.part)];
    grid.append(...list.map((t) => { const b = el('button', { class: 'cd tk', type: 'button', 'aria-pressed': 'false', on: { click: () => { if (!many) { p.done([t]); return; } const i = chosen.indexOf(t); if (i >= 0) chosen.splice(i, 1); else if (chosen.length < most) chosen.push(t); for (const n of grid.children) { const k = chosen.indexOf(n.runixTake); n.setAttribute('aria-pressed', k >= 0 ? 'true' : 'false'); n.dataset.n = k >= 0 ? k + 1 : ''; } say(); } } }, el('span', { class: 'face' }, t.small ? MP.pic(t.small, { v: t.v }) : glyph('notes')), el('span', { class: 'cd-t' }, el('b', { text: t.name }), el('small', { text: MP.sizeOf(t) }))); b.runixTake = t; return b; }));
    walk(grid); p.body.append(list.length ? grid : el('p', { class: 'soft none', text: 'Nothing of that kind in this project yet.' })); const first = grid.querySelector('.cd') || from.querySelector('button'); if (first) first.focus(); return p.over;
  }

  win.MPPick = { called: CALLED, open, everywhere, use, rowsOf, menu, takes, panel, card, face, shown, walk, hush, close, moveFace };
}(globalThis, document));
