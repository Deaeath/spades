'use strict';
/*
  The Gallery (docs/GALLERY.md): what people with Runix chose to show, on one wall, newest first, and after it what we
  made ourselves. Press one and it is large, with an arrow to the next. Sharing is one press on anything made here, with
  the name to show it under asked once.

    MPGallery.page(id)     the room, at one thing if its id is given
    MPGallery.share(take)  shows a take to anyone with Runix; the dashboard asks for the yes
*/
(function (win, doc) {
  const P = win.RunixPage; const { el, icon } = P; const MP = win.MP; const Pick = win.MPPick; const glyph = win.MPGlyph; const G = win.MPGallery = {};
  const SHOWS = [['', 'Everything'], ['film', 'Films'], ['picture', 'Pictures'], ['mine', 'Yours']]; const PAGE = 48;
  let show = ''; let loud = true; let how = null; let linked = null; P.recall('gallery', (k) => { if (k && typeof k === 'object') how = k; });

  // ---- sharing ---------------------------------------------------------------------------------------------------------
  /** The name to show things under and whether their words go along: asked the first time, and changed in the Gallery. */
  function asked(yes) {
    return new Promise((done) => {
      const name = el('input', { type: 'text', maxlength: '40', value: (how && how.name) || '', placeholder: 'Leave it empty to show no name', 'aria-label': 'The name to show' }); const words = el('input', { type: 'checkbox', checked: !how || how.words !== false }); const ok = el('button', { class: 'btn', type: 'button', text: yes }); let over = false;
      const end = (v) => { if (over) return; over = true; if (box.isConnected) close(); done(v); }; const close = P.sheet('Share in the Gallery', el('div', { class: 'sheet-f keep' }, el('p', { class: 'soft', text: `${MP.lent ? 'Everyone in the club can look through its Gallery, and nobody outside it.' : 'Anyone with Runix can look through the Gallery.'} Share only what is yours to share. You can take it down again whenever you like.` }), el('div', { class: 'kf' }, el('span', { class: 'kf-n', text: 'Shown as' }), name), el('label', { class: 'gal-w' }, words, el('span', { text: 'Show the words it was made from, so others can make one like it' }))), [el('button', { class: 'btn ghost', type: 'button', text: 'Leave it', on: { click: () => end(false) } }), ok]); const box = name.closest('.sheet'); const left = new MutationObserver(() => { if (!box.isConnected) { left.disconnect(); end(false); } }); left.observe(doc.body, { childList: true });
      ok.addEventListener('click', () => { how = { name: name.value.trim(), words: words.checked }; P.keep('gallery', how); end(true); }); name.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); ok.click(); } }); name.focus();
    });
  }
  G.can = (t) => Boolean(t) && !t.given && t.op !== 'bring' && ['film', 'picture', 'vector'].includes(t.kind);
  /** Sharing goes through Runix on the web, so this PC is linked to it, once. Whoever has not is taken to where that is done. */
  async function ready() {
    if (linked !== true) { const r = await MP.read('gallery', { most: 1 }); if (r.shut || (r.why && !r.linked)) throw new Error(r.why || 'The Gallery is shut just now.'); linked = r.linked === true; } if (linked) return true;
    await new Promise((done) => { const go = el('button', { class: 'btn', type: 'button', text: 'Link this PC' }); const close = P.sheet('Link this PC first', el('p', { class: 'soft', text: 'The Gallery is on Runix on the web, and what you share goes there from this PC. Link the two once, then press Share again.' }), [el('button', { class: 'btn ghost', type: 'button', text: 'Not now', on: { click: () => { close(); done(); } } }), go]); go.addEventListener('click', () => { close(); P.runix.show('settings/web'); done(); }); }); return false;
  }
  G.share = async (t) => {
    if (!(await ready())) return null; if (!how && !(await asked('Next'))) return null; const made = t.made || (await MP.take(t.id).then((x) => x.made, () => null)) || {}; const words = how.words !== false && typeof made.words === 'string' ? made.words.slice(0, 600) : '';
    const r = await MP.act('share', { id: t.id, name: t.name, ...(how.name ? { shownAs: how.name } : {}), ...(words ? { words } : {}) });
    P.toast(r.cut ? 'Its first minute is in the Gallery.' : 'It is in the Gallery.', 'ok'); MP.say('shared', r.shared); return r.shared;
  };

  // ---- what there is to see ------------------------------------------------------------------------------------------------
  /**
   * Our own, which came with the app: every sample it shows large anywhere, films and pictures, once each, and every one a way
   * back to making one like it (the operator, 2026-12-28: "Can we get a gallery to see all of these? They look amazing.").
   */
  const OWN = ['reel', 'wall', 'happenings', 'formats', 'recipes', 'tools', 'looks', 'moves', 'library'];
  function ours(full = {}) {
    const out = []; const seen = new Set();
    const put = (list, id, s, from, of) => {
      if (!s || !s.w || s.w < 400 || seen.has(s.file)) return; seen.add(s.file); const r = from === 'tools' ? MP.op(of) : MP.row(from, of); const film = Boolean(s.stillUrl);
      const name = (r && r.name) || s.name || String(of).replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase());
      const big = full[`${from}-${of}`]; const was = film ? 'film' : 'picture';
      out.push({ id: `${list}-${id}`, own: true, kind: big ? big.kind : was, name, shownAs: '', words: (s && s.words) || '', w: s.w, h: s.h, stillUrl: s.stillUrl || s.url, url: s.url, ...(film ? { loopUrl: s.url } : {}), at: 0, use: [from, of], ...(from === 'recipes' ? { recipe: of } : {}),
        ...(big ? { full: `club-gallery/own/${from}-${of}.${big.kind === 'film' ? 'webm' : 'webp'}`, fw: big.w, fh: big.h, ...(big.sound ? { sound: true } : {}) } : {}) });
    };
    for (const list of OWN) {
      if (list === 'wall') { for (const [from, of] of (MP.things && MP.things.wall) || []) put('wall', `${from}-${of}`, MP.sample('wall', `${from}-${of}`), from, of); continue; }
      for (const id of Object.keys(MP.samples[list] || {})) put(list, id, MP.sample(list, id), list, id);
    }
    return out;
  }
  /** Which of ours the club's studio has full size, with sound where its master had any: read once. Elsewhere there are none. */
  let fullList = null;
  const fulls = () => (fullList ||= MP.lent ? MP.url('club-gallery/own/own.json').then((u) => fetch(u)).then((r) => r.json()).catch(() => ({})) : Promise.resolve({}));
  /** A file of the club's own Gallery is fetched through the page like any of theirs; Runix's and ours are addresses already. */
  const clubPic = (x) => el('span', { class: 'face' }, MP.pic(x.stillUrl, { alt: '' }));

  G.page = (first = '') => {
    let items = []; let more = false; let why = ''; let turn = 0; let busy = false; let all = []; const wall = el('div', { class: 'gal-g' }); const said = el('p', { class: 'soft gal-s', hidden: true }); const foot = el('div', { class: 'gal-e' }); const own = el('div', { class: 'gal-g' }); const ownPart = el('section', { class: 'gal-o' }, el('h2', { text: MP.lent ? 'Made with Singularity' : 'Made by Runix' }), own);
    const seg = el('div', { class: 'segs', role: 'group', 'aria-label': 'Which ones' }, ...SHOWS.map(([id, name]) => el('button', { type: 'button', 'aria-pressed': String(show === id), text: name, on: { click: () => { show = id; for (const b of seg.children) b.setAttribute('aria-pressed', String(b.textContent === name)); read(); } } })));
    const put = el('button', { class: 'btn', type: 'button' }, glyph('up'), 'Share something'); put.addEventListener('click', MP.press(put, async () => { const got = await Pick.takes({ fits: G.can, title: 'Share which one?' }); const t = got && got[0]; if (!t) return; const done = await G.share(t); named(); if (done) await read(); }));
    const as = el('button', { class: 'btn ghost', type: 'button', hidden: true, title: 'The name your things are shown under', on: { click: async () => { await asked('Keep it'); named(); } } }); const named = () => { as.hidden = !how; as.textContent = how && how.name ? `Shown as ${how.name}` : 'Shown without a name'; };
    const node = el('div', { class: 'room gal' }, el('header', { class: 'room-h' }, el('h1', { text: 'Gallery' }), el('p', { text: MP.lent ? 'What the club shares, and everything this app came with. Press one to see it large, and go on to the next from there.' : 'What people make with Runix. Press one to see it large, and go on to the next from there.' }), el('span', { class: 'gap' }), seg, as, put), said, wall, foot, ownPart);
    const tile = (x) => {
      const b = el('button', { class: 'gal-t', type: 'button', style: { '--r': String(Math.max(0.45, Math.min(2.6, x.w / x.h))) }, 'aria-label': `${x.name}${x.shownAs ? `, by ${x.shownAs}` : ''}` }, x.club ? clubPic(x) : x.loopUrl ? win.MPPlays.face({ stillUrl: x.stillUrl, url: x.loopUrl }) : el('span', { class: 'face' }, el('img', { src: x.stillUrl, alt: '', loading: 'lazy', decoding: 'async', draggable: 'false' })), el('span', { class: 'gal-n' }, el('b', { text: x.name }), x.shownAs && !x.own ? el('small', { text: x.shownAs }) : null), x.reports ? el('span', { class: 'gal-r', text: x.hidden ? 'Reported, hidden' : 'Reported' }) : null);
      b.addEventListener('click', () => large(x.id)); return b;
    };
    const fits = (x) => show !== 'mine' && (!show || x.kind === show); let mineOwn = null;
    function draw() {
      named();
      mineOwn ||= ours(); const theirs = mineOwn.filter(fits); all = [...items, ...theirs]; wall.replaceChildren(...items.map(tile)); wall.hidden = !items.length; own.replaceChildren(...theirs.map(tile)); ownPart.hidden = !theirs.length;
      said.hidden = Boolean(items.length) && !why; said.textContent = why || (show === 'mine' ? 'Nothing of yours is here yet. Press Share on anything you made.' : 'Nobody has shared anything yet. Press Share on something you made, and it is the first.');
      foot.replaceChildren(...(more ? [el('button', { class: 'btn ghost', type: 'button', text: 'Show more', on: { click: () => read(true) } })] : []));
    }
    async function read(on = false) {
      const mine = (turn += 1); if (!on) { wall.classList.add('wait'); } busy = true;
      try { const r = await MP.read('gallery', { most: PAGE, ...(show === 'mine' ? { mine: true } : show ? { kind: show } : {}), ...(on && items.length ? { after: items[items.length - 1].id } : {}) }); if (mine !== turn) return; items = on ? [...items, ...r.items.filter((x) => !items.some((y) => y.id === x.id))] : r.items; more = r.more; why = r.why || ''; if (!r.why) linked = r.linked === true; } catch (err) { if (mine !== turn) return; if (!on) items = []; more = false; why = err.message || 'The Gallery could not be read just now.'; }
      busy = false; wall.classList.remove('wait'); draw();
    }

    // ---- one of them, large --------------------------------------------------------------------------------------------------
    let open = null;
    function large(id) {
      let i = all.findIndex((x) => x.id === id); if (i < 0) return; const before = doc.activeElement; const screen = el('div', { class: 'gv-s' }); const name = el('b'); const by = el('small'); const words = el('p', { class: 'gv-w', tabindex: '0' }); const acts = el('div', { class: 'gv-a' }); const count = el('span', { class: 'gv-c' });
      const btn = (label, g, fn, cls = '') => el('button', { class: `ic ${cls}`, type: 'button', 'aria-label': label, title: label, on: { click: fn } }, typeof g === 'string' ? glyph(g) : g); const prev = btn('The one before', icon('chevron'), () => step(-1), 'gv-p'); const next = btn('The next one', icon('chevron'), () => step(1), 'gv-n'); const shut = btn('Close', icon('x'), () => end(), 'gv-x'); const sound = btn('Sound', 'hush', () => { loud = !loud; hear(); }, 'gv-m');
      const box = el('div', { class: 'gv', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'The Gallery, large', tabindex: '-1' }, screen, prev, next, shut, el('footer', { class: 'gv-f' }, el('div', { class: 'gv-t' }, name, by, words), acts)); let ahead = null; let x = null;
      const hear = () => { const v = screen.querySelector('video'); if (v) v.muted = !loud; sound.setAttribute('aria-pressed', String(loud)); sound.replaceChildren(glyph(loud ? 'loud' : 'hush')); sound.title = loud ? 'Sound on' : 'Sound off'; sound.setAttribute('aria-label', sound.title); };
      const drop = (v) => { if (v && v.pause) { v.pause(); v.removeAttribute('src'); v.load(); } };
      const film = (y) => { const first = y.club || (y.own && !y.loopUrl) ? '' : y.url; const v = el('video', { ...(first ? { src: first } : {}), ...(y.club ? {} : { poster: y.stillUrl }), loop: true, playsInline: true, preload: 'auto' }); v.muted = true; v.runixOf = y.id;
        // The sample is small and silent: the full one, with its sound, takes its place as soon as it is here.
        if (y.full) MP.url(y.full).then((u) => { v.src = u; v.muted = !loud; if (v.isConnected && !MP.calm()) v.play().catch(() => { v.muted = true; v.play().catch(() => {}); }); }, () => {}); if (y.club) { MP.url(y.stillUrl).then((u) => { v.poster = u; }, () => {}); MP.url(y.url).then((u) => { v.src = u; if (v.isConnected && !MP.calm()) v.play().catch(() => {}); }, () => {}); } return v; };
      const still = (y) => { const im = el('img', { ...(y.club ? {} : { src: y.url, style: { backgroundImage: `url("${y.stillUrl}")` } }), alt: y.name }); if (y.club) MP.url(y.url).then((u) => { im.src = u; }, () => {}); if (y.full) MP.url(y.full).then((u) => { im.src = u; }, () => {}); return im; };
      function draw1() {
        x = all[i]; drop(screen.querySelector('video')); const shown = x.kind === 'film' ? (ahead && ahead.runixOf === x.id ? ahead : film(x)) : still(x); if (ahead && ahead !== shown) drop(ahead); ahead = null; screen.replaceChildren(shown); screen.style.setProperty('--r', String((x.fw || x.w) / (x.fh || x.h))); if (shown.play) { hear(); if (!MP.calm()) shown.play().catch(() => { shown.muted = true; shown.play().catch(() => {}); }); else shown.controls = true; shown.addEventListener('click', () => (shown.paused ? shown.play().catch(() => {}) : shown.pause())); }
        name.textContent = x.name; by.textContent = [x.shownAs, x.at ? MP.when(x.at) : ''].filter(Boolean).join(' · '); words.textContent = x.words || ''; words.hidden = !x.words; count.textContent = `${i + 1} of ${all.length}${more ? '+' : ''}`; prev.disabled = i === 0; next.disabled = i === all.length - 1 && !more;
        const like = el('button', { class: 'btn', type: 'button', text: 'Make one like it', on: { click: () => { const y = x; end(); likeIt(y); } } }); const del = el('button', { class: 'btn ghost', type: 'button', text: 'Take it down' }); del.addEventListener('click', MP.press(del, async () => { const y = x; await MP.act('takeDown', { id: y.id }); gone(y); P.toast('It is out of the Gallery. The one on your computer stays.', 'ok'); }));
        const bad = el('button', { class: 'btn ghost', type: 'button', text: 'Report' }); bad.addEventListener('click', MP.press(bad, async () => { const y = x; const v = await Pick.menu(bad, [{ id: 'It shows somebody who did not agree to it', name: 'It shows somebody who did not agree to it' }, { id: 'It is somebody else’s work', name: 'It is somebody else’s work' }, { id: 'It should not be seen by everybody', name: 'It should not be seen by everybody' }], { label: 'What is wrong with it?' }); if (!v) return; await MP.act('report', { id: y.id, why: v }); gone(y); P.toast('Thank you. You will not see it again, and it will be looked at.', 'ok'); }));
        const fine = el('button', { class: 'btn ghost', type: 'button', text: 'It is fine' }); fine.addEventListener('click', MP.press(fine, async () => { await MP.act('report', { id: x.id, fine: true }); delete x.reports; x.hidden = false; draw(); draw1(); }));
        acts.replaceChildren(count, ...(x.sound ? [sound] : []), ...(x.own ? [] : x.reports && !x.club ? [fine, del] : x.mine ? [del] : [bad]), ...(x.recipe || x.words || x.use || MP.op(x.op) ? [like] : [])); const y = all[i + 1]; if (y) setTimeout(() => { if (open !== me || all[i + 1] !== y || ahead) return; if (y.kind === 'film') { ahead = film(y); ahead.load(); } else { new Image().src = y.url; } }, 250);
      }
      const gone = (y) => { items = items.filter((z) => z !== y); draw(); if (!all.length) { end(); return; } i = Math.min(i, all.length - 1); draw1(); };
      async function step(by1) { if (i + by1 >= all.length && more && !busy) await read(true); const to = i + by1; if (to < 0 || to >= all.length) return; i = to; draw1(); if (i > all.length - 6 && more && !busy) read(true).then(() => { if (open === me) draw1s(); }); }
      const draw1s = () => { count.textContent = `${i + 1} of ${all.length}${more ? '+' : ''}`; next.disabled = i === all.length - 1 && !more; };
      const key = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(); } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); e.stopPropagation(); step(1); } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); step(-1); } else if (e.key.toLowerCase() === 'm' && x.sound) { e.stopPropagation(); loud = !loud; hear(); } else if (e.key === 'Tab') { const f = [...box.querySelectorAll('button:not([disabled])')]; const at = f.indexOf(doc.activeElement); if (e.shiftKey ? at <= 0 : at === f.length - 1) { e.preventDefault(); (e.shiftKey ? f[f.length - 1] : f[0]).focus(); } } };
      let from = null; screen.addEventListener('pointerdown', (e) => { from = { x: e.clientX, y: e.clientY }; }); screen.addEventListener('pointerup', (e) => { if (!from) return; const dx = e.clientX - from.x; const dy = e.clientY - from.y; from = null; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1); }); box.addEventListener('click', (e) => { if (e.target === box || e.target === screen) end(); });
      const end = () => { if (open !== me) return; open = null; doc.removeEventListener('keydown', guard, true); drop(screen.querySelector('video')); drop(ahead); box.remove(); if (before && before.isConnected) before.focus(); }; const guard = (e) => { if (doc.querySelector('[role="menu"]')) return; key(e); }; const me = { end }; open = me; doc.addEventListener('keydown', guard, true); doc.body.append(box); draw1(); box.focus();
    }
    function likeIt(y) { if (y.use && y.use[0] === 'tools' && MP.op(y.use[1])) { win.MPDesk.open(y.use[1]); return; } if (y.use && !y.recipe && !['reel', 'library'].includes(y.use[0]) && MP.row(y.use[0], y.use[1])) { Pick.use(y.use[0], y.use[1]); return; } if (y.recipe && MP.row('recipes', y.recipe)) { win.MPDesk.open('ready', { recipe: y.recipe, params: { recipe: y.recipe, ...(y.words ? { words: y.words } : {}) } }); return; } const op = MP.op(y.op); if (op && !op.hidden && op.takes && op.takes.words) { win.MPDesk.open(op.id, { params: { words: y.words } }); return; } win.MPHome.kept.words = y.words; MP.go('make'); }

    node.leave = () => { if (open) open.end(); turn += 1; }; node.runixRead = read; draw(); fulls().then((m) => { if (!Object.keys(m).length) return; mineOwn = ours(m); draw(); }); read().then(async () => { if (!first) return; if (!all.some((x) => x.id === first)) { P.toast('That one is not in the Gallery any more.', 'info'); return; } large(first); }); return node;
  };
}(globalThis, document));
