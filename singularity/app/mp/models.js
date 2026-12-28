'use strict';
/*
  The models (docs/drivers/MOVING_PICTURES.md, "The models"): every one there is, by the name people know it by, the best
  of each name on a tile with its maker, what it can do and what it costs, and the others of the name under it. A press
  takes that one in hand, with the words that are in the box already; one that is not connected yet says so there, with
  Connect beside its price.

    MPModels.front()          those there are most of, under the box on Make
    MPModels.page()           the room: all of them, to look through and to find, and who they come through
    MPModels.read({ fresh })  the names, each with its models

  A tile shows a film or a picture that very model made, where one of our samples is its own work. Every other has a
  drawing, z(t) = e^(it) + a e^(i(1+pk)t) + b e^(i(1-qk)t), sixty-four times over while a and b change a little. Turned by
  a k-th of the way round it is itself again, so it turns for ever without a seam. The maker's name settles k and the
  colours, and the model's the rest: nobody's logo and nobody's colours, and the next version is a cousin of the last.
*/
(function (win, doc) {
  const P = win.RunixPage; const { el } = P; const MP = win.MP; const W = win.MPWho; const M = win.MPModels = { names: null, shut: '' };
  const KINDS = [['film', 'Clips'], ['picture', 'Pictures']]; const HOUR = 3600e3; const NEW = 45 * 86400e3;

  // ---- what there is -----------------------------------------------------------------------------------------------------
  let at = 0; let reading = null; /** What is known is shown at once, and asked for again while the sellers' lists are still being read. */ let again = 0; const live = new Map();
  /** Whatever is on the page draws itself again when there is news; what has left it is forgotten. */
  const redraw = () => { for (const [node, draw] of live) if (node.isConnected) draw(); else live.delete(node); };
  M.read = ({ fresh = false } = {}) => (M.names && !fresh && Date.now() - at < HOUR ? Promise.resolve(M.names) : (reading ||= MP.read('makers', { names: true }).then((r) => { M.shut = r.shut ? r.says : ''; M.names = r.names || { film: [], picture: [] }; at = Date.now(); W.know(Object.values(M.names).flatMap((l) => l.flatMap((f) => f.models))); redraw(); if (r.reading && again < 8) { again += 1; setTimeout(() => M.read({ fresh: true }).catch(() => {}), 2500); } else again = 0; return M.names; }).finally(() => { reading = null; })));
  // Somebody let in or let go of: what is ready is another thing now, and so is who is best asked.
  let stood = ''; MP.on('who', () => { const now = (W.ways || []).filter((w) => w.ready).map((w) => w.id).join(); if (now === stood) return; const first = !stood && !M.names; stood = now; if (!first && M.names) M.read({ fresh: true }).catch(() => {}); });

  // ---- what is said of one -------------------------------------------------------------------------------------------------
  const large = (s) => (/k$/i.test(s) ? parseFloat(s) * 1000 : parseFloat(s) || 0);
  const best = (m) => (m.sizes || []).slice().sort((a, b) => large(b) - large(a))[0] || '';
  const facts = (m, kind) => (kind === 'film' ? [m.seconds && m.seconds.length ? `up to ${m.seconds[1]} s` : '', best(m).replace(/k$/, 'K'), m.sound ? 'with sound' : (m.takes || []).includes('sound') ? 'speaks what you give it' : 'no sound'] : [best(m) ? `up to ${best(m).replace(/k$/, 'K')}` : '', (m.takes || []).includes('pictures') ? 'changes yours too' : '']).filter(Boolean).join(' · ');
  const price = (m) => (m.hand ? 'Free, with your own press' : m.free ? 'Free every day' : m.about || 'Its price is said once it is connected');
  /** 18+: its maker says it makes adult (NSFW) pictures. Every other one refuses them. Nobody under 18, ever. */
  const ADULT = 'Allows adult (NSFW) pictures, as its maker says. Never anyone under 18.';
  const brief = (m) => (m.free ? 'free' : Number.isFinite(m.usd) ? `$${m.usd < 0.1 ? m.usd.toFixed(3).replace(/0$/, '') : m.usd.toFixed(2)}` : '');
  /** It in hand, with whatever has been written and given in the box on Make. */
  function take(m, kind) { const said = win.MPHome.said(); const op = kind === 'film' ? 'film' : 'picture'; win.MPDesk.open(op, { ...(said.files.length ? { files: said.files } : {}), params: { maker: m.id, ...(said.words ? { words: said.words } : {}) } }); MP.say('tool', op); }

  // ---- what stands on a tile -----------------------------------------------------------------------------------------------
  /** Samples worth a large tile, the best first. Whose work each is stands in the samples themselves, as the making of it wrote it down. */
  const WORTH = ['large/happenings-ship-lands', 'happenings/great-wave', 'happenings/armour', 'happenings/city-grows', 'looks/true-to-life', 'looks/window-light', 'recipes/on-the-moon', 'recipes/chess-piece'];
  const workOf = (m, kind) => { for (const key of WORTH) { const [list, id] = key.split('/'); const s = MP.sample(list, id); if (s && s.by && s.by.length === 1 && s.by[0] === m.name && Boolean(s.stillUrl) === (kind === 'film')) return s; } return null; };
  const number = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return h >>> 0; };
  /** The same throws every time for the same name. */
  const dice = (s) => { let x = number(s) || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
  const arts = new Map(); /** Thrown so that the makers there are now land far apart round the colours. */ const SPREAD = '7eru';
  /** How one is drawn, from its maker's name and its own. */
  function art(m) {
    const by = dice(m.maker); const own = dice(`${m.maker}${m.name}`); const k = 5 + Math.floor(by() * 8); const p = 1 + Math.floor(by() * 2); const q = 1 + Math.floor(by() * 2); const hue = dice(m.maker + SPREAD)() * 360; const far = (by() < 0.5 ? -1 : 1) * (35 + by() * 75);
    const a = 0.32 + own() * 0.4; const b = 0.1 + own() * 0.25; const f = own() * 2 * Math.PI; const s = own() * 2 * Math.PI; return { k, p, q, hue, far, a: [a, a * (0.2 + own() * 0.5)], b: [b, b + 0.15 + own() * 0.35], f: [f, f + 0.5 + own() * 1.3], s: [s, s - 0.4 - own() * 1.2], turn: own() < 0.5 ? -1 : 1 };
  }
  function paint(c) {
    const d = c.runixArt; const size = Math.max(320, Math.min(1000, Math.round(c.clientWidth * Math.min(2, win.devicePixelRatio || 1)))); if (c.runixSize >= size) return; c.runixSize = size; c.width = size; c.height = size; const g = c.getContext('2d'); if (!g) return; g.globalCompositeOperation = 'lighter'; g.lineWidth = size / 600;
    const mid = (l, u) => l[0] + (l[1] - l[0]) * u; const reach = (size * 0.485) / (1 + Math.max(...d.a) + Math.max(...d.b)); const N = 64; const T = 540;
    for (let j = 0; j < N; j += 1) { const u = j / (N - 1); const a = mid(d.a, u); const b = mid(d.b, u); const f = mid(d.f, u); const s = mid(d.s, u); const R = reach * (1 - 0.18 * u); g.strokeStyle = `hsla(${d.hue + d.far * u},94%,${64 - 6 * u}%,.24)`; g.beginPath(); for (let i = 0; i <= T; i += 1) { const t = (i / T) * 2 * Math.PI; const m = (1 + d.k * d.p) * t + f; const n = (1 - d.k * d.q) * t + s; g.lineTo(size / 2 + R * (Math.cos(t) + a * Math.cos(m) + b * Math.cos(n)), size / 2 + R * (Math.sin(t) + a * Math.sin(m) + b * Math.sin(n))); } g.stroke(); } c.classList.add('in');
  }
  // One at a time, as each comes near: a drawing takes some milliseconds, and forty at once would be felt.
  const queue = []; let due = 0; const next = () => { if (due || !queue.length) return; due = win.requestAnimationFrame(() => { due = 0; const c = queue.shift(); if (c.isConnected) paint(c); next(); }); };
  const near = typeof IntersectionObserver === 'function' ? new IntersectionObserver((l) => { for (const e of l) if (e.isIntersecting) { near.unobserve(e.target); queue.push(e.target); } next(); }, { rootMargin: '260px' }) : null;
  function drawing(m) {
    let c = arts.get(m.id); if (!c || c.isConnected) { c = el('canvas', { 'aria-hidden': 'true' }); c.runixArt = art(m); c.runixSize = 0; arts.set(m.id, c); } const d = c.runixArt; if (near) near.observe(c); else { queue.push(c); next(); }
    const box = el('span', { class: 'md-a' }, c); for (const [k, v] of [['--h', d.hue.toFixed(1)], ['--h2', (d.hue + d.far).toFixed(1)], ['--turn', `${(d.turn * 360) / d.k}deg`], ['--long', `${Math.round(300 / d.k)}s`]]) box.style.setProperty(k, v); return box;
  }

  // ---- tiles --------------------------------------------------------------------------------------------------------------
  const fresh = (m) => m.since && Date.now() - m.since * 1000 < NEW;
  function tile(f, kind, { size = '' } = {}) {
    const m = f.models[0]; const own = workOf(m, kind); const face = own ? (own.stillUrl ? win.MPPlays.face(own) : el('span', { class: 'face' }, el('img', { src: own.url, alt: '', loading: 'lazy', draggable: 'false' }))) : drawing(m);
    return el('button', { class: 'md', type: 'button', dataset: { id: m.id, ...(size ? { size } : {}) }, title: [own ? `Made with ${m.name}` : '', m.nsfw ? ADULT : ''].filter(Boolean).join('. '), on: { click: () => take(m, kind) } }, face, el('span', { class: 'md-p' }, el('em', { class: m.free ? 'free' : '', text: price(m) }), m.nsfw ? el('em', { class: 'adult', text: '18+', title: ADULT }) : null, fresh(m) ? el('em', { class: 'new', text: 'New' }) : null), el('span', { class: 'md-t' }, el('small', { text: m.maker || 'Nobody has said who made it' }), el('b', null, f.line, m.rest ? el('i', { text: ` ${m.rest}` }) : null), el('span', { text: facts(m, kind) })));
  }
  /** The same one can be had for nothing and for money: that second one says so, or nobody could tell why it stands there. */
  const paid = (f, m) => !m.free && f.models[0].free && m.rest === f.models[0].rest;
  const chip = (f, m, kind) => el('button', { class: 'md-c', type: 'button', dataset: { id: m.id }, title: `${m.name}: ${[facts(m, kind), price(m), m.nsfw ? ADULT : ''].filter(Boolean).join(' · ')}`, on: { click: () => take(m, kind) } }, el('b', { text: `${m.rest || f.line}${paid(f, m) ? ', paid' : ''}` }), m.nsfw ? el('small', { class: 'adult', text: '18+' }) : null, brief(m) ? el('small', { text: brief(m) }) : null);
  /** The best known first, then the newest. One nobody has put a name to comes last. */
  const NOBODY = /^\s*(?:tbc|tba|unknown|stealth|anonymous|openrouter)?\s*$/i; const nobody = (f) => Number(NOBODY.test(f.maker || '')); const known = (l) => l.slice().sort((a, b) => nobody(a) - nobody(b) || b.known - a.known || b.since - a.since);
  const count = (names) => Object.values(names).reduce((n, l) => n + l.reduce((k, f) => k + f.models.length, 0), 0);

  // ---- on Make --------------------------------------------------------------------------------------------------------------
  M.front = () => {
    const grid = el('div', { class: 'mds' }, ...Array.from({ length: 14 }, (_, i) => el('span', { class: 'md wait', dataset: i < 2 ? { size: 'big' } : {} }))); const all = el('button', { class: 'lk', type: 'button', text: 'All of them', on: { click: () => MP.go('models') } }); const box = el('section', { class: 'shelf mdx' }, el('header', null, el('h2', { text: 'Every famous model' }), el('small', { text: 'At each maker’s own price. Runix adds nothing.' }), el('span', { class: 'gap' }), all), el('div', { class: 'mds-w' }, grid));
    const draw = () => {
      const n = M.names; if (!n || M.shut || !count(n)) { box.hidden = Boolean(n); return; } box.hidden = false; const films = known(n.film || []); const pics = known(n.picture || []); const free = films.find((f) => f.free && workOf(f.models[0], 'film')) || films.find((f) => f.free); const big = [free, films.find((f) => !f.free)].filter(Boolean); const rest = films.filter((f) => !big.includes(f)).slice(0, 8).map((f) => [f, 'film']); const more = pics.slice(0, 14 - big.length - Math.min(8, rest.length)).map((f) => [f, 'picture']);
      const mixed = []; while (rest.length || more.length) { mixed.push(...rest.splice(0, 2)); mixed.push(...more.splice(0, 1)); } grid.replaceChildren(...big.map((f) => tile(f, 'film', { size: 'big' })), ...mixed.slice(0, 12).map(([f, k]) => tile(f, k))); all.textContent = `All ${count(n)} of them`;
    }; live.set(box, draw); draw(); M.read().then(() => { if (box.isConnected) draw(); }).catch(() => { box.hidden = !M.names; }); return box;
  };

  // ---- the room ------------------------------------------------------------------------------------------------------------
  let show = '';
  /** Who they come through, how each stands, and the one press it needs. */
  function doors() {
    const box = el('div', { class: 'mdw' }); const draw = () => { const held = box.contains(doc.activeElement) && doc.activeElement.closest('[data-id]'); const id = held && held.dataset.id; box.replaceChildren(...['google', 'comfy', 'muse', 'openrouter', 'venice'].map((x) => { const w = W.way(x); if (!w) return null; const a = W.about(x); const b = !w.ready ? el('button', { class: 'btn small', type: 'button', text: w.going && w.going.state === 'waiting' ? 'Signing in…' : 'Connect', 'aria-label': `Connect ${a.name}`, on: { click: () => W.open(x, { go: true }) } }) : w.credit ? el('button', { class: 'btn small ghost', type: 'button', text: 'Add credit', 'aria-label': `Add credit at ${w.name}`, on: { click: () => P.openLink(w.credit) } }) : null; return el('div', { class: `mdw-1${w.ready ? ' on' : ''}`, dataset: { id: x } }, el('span', null, el('b', { text: a.name }), el('small', { text: w.ready ? W.stands(w) : a.tag })), b); }).filter(Boolean)); if (id) { const b = box.querySelector(`[data-id="${id}"] button`); if (b) b.focus(); } };
    MP.on('who', () => { if (box.isConnected) draw(); }); draw(); W.read({ full: true }).then(() => { if (box.isConnected) draw(); }).catch(() => {}); return box;
  }
  /** One name: its best on a tile, the others of it under that. */
  function family(f, kind) {
    const others = f.models.slice(1); const some = others.length > 7 ? 6 : 7; const row = el('div', { class: 'md-o' }, ...others.slice(0, some).map((m) => chip(f, m, kind))); if (others.length > some) { const b = el('button', { class: 'md-c lk', type: 'button', text: `${others.length - some} more`, 'aria-label': `${others.length - some} more of ${f.called}` }); b.addEventListener('click', () => { const l = others.slice(some).map((m) => chip(f, m, kind)); b.replaceWith(...l); l[0].focus(); }); row.append(b); }
    return el('article', { class: 'mdf', 'aria-label': f.called }, tile(f, kind), others.length ? row : null);
  }
  M.page = () => {
    const find = el('input', { type: 'search', class: 'pk-find', placeholder: 'Find one: a name, a maker, 4K, sound', 'aria-label': 'Find a model' }); const says = el('p', { text: 'At each maker’s own price. Runix adds nothing to it.' }); const body = el('div', { class: 'mdr-b' }, el('div', { class: 'mds-w' }, el('div', { class: 'mdf-g' }, ...Array.from({ length: 8 }, () => el('span', { class: 'md wait' })))));
    const segs = el('div', { class: 'segs', role: 'group', 'aria-label': 'Which' }, ...[['', 'All'], ['film', 'Clips'], ['picture', 'Pictures'], ['free', 'Free'], ['nsfw', '18+']].map(([v, t]) => el('button', { type: 'button', text: t, 'aria-pressed': String(v === show), on: { click: (e) => { show = v; for (const b of segs.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); draw(); } } })));
    const page = el('div', { class: 'room mdr' }, el('header', { class: 'room-h' }, el('h1', { text: 'Models' }), says, segs, find), MP.lent ? null : doors(), body);
    function draw() {
      const n = M.names; if (M.shut) { body.replaceChildren(el('p', { class: 'soft none', text: M.shut })); return; } if (!n) return; const want = find.value.toLowerCase().split(/\s+/).filter(Boolean); const total = count(n); const adult = Object.values(n).flat().some((f) => f.models.some((m) => m.nsfw)); says.textContent = total ? `${total} of them, each at its maker’s own price. Runix adds nothing to it.${adult ? ' 18+ marks the ones that allow adult (NSFW) pictures; every other one refuses them.' : ''}` : 'None of those who have them could be reached just now.';
      const fits = (f, kind) => { const l = f.models.filter((m) => (show !== 'free' || m.free) && (show !== 'nsfw' || m.nsfw) && want.every((w) => `${f.called} ${m.name} ${m.maker} ${m.through} ${(m.sizes || []).join(' ')} ${facts(m, kind)} ${price(m)}${m.nsfw ? ' 18+ nsfw adult uncensored' : ''}`.toLowerCase().includes(w))); return l.length ? { ...f, models: l } : null; };
      const parts = KINDS.filter(([k]) => !['film', 'picture'].includes(show) || show === k).map(([k, name]) => { const l = known(n[k] || []).sort((a, b) => Number(b.free) - Number(a.free)).map((f) => fits(f, k)).filter(Boolean); return l.length ? el('section', { class: 'tools' }, el('h2', { text: name }), el('div', { class: 'mds-w' }, el('div', { class: 'mdf-g' }, ...l.map((f) => family(f, k))))) : null; }).filter(Boolean);
      body.replaceChildren(...(parts.length ? parts : total ? [el('p', { class: 'soft none', text: 'None of them goes by that.' })] : []), el('p', { class: 'soft mdr-f', text: 'Sora is not among them: OpenAI switched it off for everybody on September 24, 2026.' }));
    }
    find.addEventListener('input', P.debounce(() => { draw(); P.announce(`${body.querySelectorAll('.mdf').length} names`); }, 160)); live.set(page, draw); draw(); M.read().then(() => { if (page.isConnected) draw(); }).catch((err) => { if (!M.names) body.replaceChildren(el('p', { class: 'soft none', text: err.message })); }); return page;
  };
}(globalThis, document));
