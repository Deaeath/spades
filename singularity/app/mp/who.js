'use strict';
/*
  Who makes it (docs/drivers/MOVING_PICTURES.md, "Who makes it"): Google Flow for nothing every day, any known model at
  its maker's own price, or this computer. Each is connected with one press, what is left there is said, and whoever is
  picked for a tool says what it comes to before anything is pressed.

    MPWho.ways, MPWho.read({ full }) who there is, and how each stands; full asks what is left at those that are paid
    MPWho.draws(kind)               whether a 'picture' or a 'film' can be made by somebody now, for nothing
    MPWho.line()                    under the box on Make: three ways to begin, or, once there is one, who makes it today
    MPWho.open(first, { go })       all of them, to connect or let go of; go connects the first at once
    MPWho.pick({ op, value, given })  one to make this, from a list with every price; undefined when it is left
    MPWho.price(op, params)         what it comes to, in words and numbers
    MPWho.about(id), MPWho.stands(way)  its name and what it is, and how it stands now, in words

  Where the page is lent, who makes it is not theirs to settle: the line under the box says what they have left, in the
  words of whoever lends it (`says`).
*/
(function (win, doc) {
  const P = win.RunixPage; const { el, icon } = P; const MP = win.MP; const Pick = win.MPPick; const glyph = win.MPGlyph;
  const W = win.MPWho = { ways: null, shut: '' }; const way = (id) => (W.ways || []).find((w) => w.id === id) || null; W.way = way;
  const usd = (n) => `$${(Number(n) || 0).toFixed(2)}`;

  // ---- how they stand --------------------------------------------------------------------------------------------------
  const reading = {}; let timer = 0; let until = 0;
  /** What was last said of the credit at one, and of what it sells, stands until it is asked again: asking takes a moment. */
  const kept = (w) => { const o = way(w.id) || {}; return { ...w, ...(!w.sells && o.sells ? { sells: o.sells } : {}), ...(w.ready && w.usd === undefined && o.usd !== undefined ? { usd: o.usd } : {}) }; };
  W.read = ({ full = false } = {}) => (reading[full] ||= MP.read('makers', { light: true, ...(full ? { credit: true } : {}) }).then((r) => { const was = JSON.stringify(W.ways); W.shut = r.shut ? r.says : ''; W.ways = (r.ways || []).map(kept); if (JSON.stringify(W.ways) !== was) { MP.say('who'); MP.say('parts'); } return W.ways; }).finally(() => { delete reading[full]; }));
  W.draws = (kind) => { const g = way('google'); const h = way('here'); return Boolean((g && g.ready) || (h && (kind === 'film' ? h.films : h.pictures))); };
  /** Looked at again every two seconds while somebody is signing in somewhere. */
  function watch() { clearTimeout(timer); timer = setTimeout(async () => { await W.read().catch(() => {}); if (Date.now() < until && (W.ways || []).some((w) => w.going && w.going.state === 'waiting')) watch(); }, 2000); }

  // ---- connecting ------------------------------------------------------------------------------------------------------
  const hostOf = (address) => { try { return new URL(address).hostname; } catch { return 'their page'; } };
  /** What somebody sells, as its own list says it. */
  const sold = (w) => (w.sells && w.sells.names.length ? `${w.sells.names.join(', ')}: ${w.sells.count} models` : 'The famous video and picture models');
  const ABOUT = {
    google: { name: 'Google Flow', tag: 'Free every day', says: 'Pictures with Nano Banana, and film with sound, every day, for nothing, on the Google account Runix already has. Nobody needs one of their own.', goes: 'What you write, and the pictures you give, go to Google.' },
    muse: { name: 'Muse, from Meta', tag: 'Free, with your own press', says: 'Clips of up to 30 seconds with sound, and pictures. Meta makes them only for a person on its own page: Runix writes what to ask for, you press Create there, and what you download comes in here.', goes: 'It is free up to an amount Meta sets. Pick Muse Video 2 on any clip, or Muse Image 2 on a picture.' },
    comfy: { name: 'Every famous model', tag: 'At its maker’s own price', says: (w) => `${sold(w)}, all from the Comfy credit Runix already has. Nobody needs an account of their own. You see the price, and say yes, every time.`, goes: 'Comfy sells credit at the makers’ prices, and Runix adds nothing. What you write, and the pictures you give, go to whoever makes it.' },
    openrouter: { name: 'More of them, through OpenRouter', tag: 'At its maker’s own price', says: (w) => `${sold(w)}, from your own credit there. You see the price, and say yes, every time.`, goes: 'OpenRouter keeps 5.5% when you add credit, so Runix asks Comfy first for what both have.' },
    venice: { name: 'Venice', tag: 'At Venice’s own price', says: (w) => `${sold(w)}, from your own credit at Venice: Nano Banana, GPT Image, Seedream, Flux, Grok Imagine, Qwen, Lustify and the rest, with nothing held back. You see the price, and say yes, every time.`, goes: 'It uses the Venice key Runix already has. What you write, and the pictures you give, go to Venice.' },
    here: { name: 'This computer', tag: 'Free, with no limit', says: 'Open models on your own graphics card. Nothing leaves this computer.', goes: '' },
  };
  const away = () => !/^(localhost|127\.0\.0\.1|\[?::1\]?)$/.test(win.location.hostname);
  W.connect = async (id) => {
    if (id === 'here') { MP.go('parts'); return null; } const r = await MP.act('connect', { who: id, page: true, ...(away() ? { away: true } : {}) });
    if (r.state === 'key') { P.runix.show(`settings/${r.setting}`); return r; } if (r.open) P.openLink(r.open); until = Date.now() + 16 * 60000; await W.read().catch(() => {}); watch(); return r;
  };
  W.about = (id) => ABOUT[id] || {}; W.stands = (w) => stands(w);
  W.plan = (p) => p.charAt(0).toUpperCase() + p.slice(1); /** When a plan's credits come again, where there are few of them left. */ const more = (w) => (w.more && w.left < 100 ? `. More come ${w.more}` : '');
  const stands = (w) => { if (!w.ready) return w.going && w.going.says ? w.going.says : w.refused ? 'It asks you to connect once more.' : ''; if (w.id === 'here' || w.hand) return 'Ready'; if (w.left != null) return w.plan ? `${w.left || 'No'} film credits left in your Google AI ${W.plan(w.plan)} plan${more(w)}` : `${w.left} of today’s ${w.most} free credits left${w.comes ? `. New ones come ${w.comes}` : ''}`; return w.usd === undefined ? 'Connected' : w.usd >= 0.01 ? `Connected. ${usd(w.usd)} of credit left there` : 'Connected. There is no credit there yet: add some, and make anything.'; };

  /** All of them in one panel. It keeps itself up to date, and shuts by itself on nothing but the person's word. `go` connects the first at once: the person has just pressed for that. */
  W.open = (first = '', { go: now = false } = {}) => {
    if (MP.lent) return Promise.resolve();
    if (W.shut) { P.toast(W.shut, 'info', 7000); return Promise.resolve(); } const p = Pick.panel({ title: 'Who makes it', cls: 'whom' }); const list = el('div', { class: 'wh-l' }); p.body.append(el('p', { class: 'soft', text: 'Drawn films, comics, cutting, colour, captions, voices and music need nobody. These draw and film whatever you can say.' }), list); let typed = '';
    const one = (id) => {
      const w = way(id); if (!w) return null; const a = ABOUT[id]; const wait = w.going && w.going.state === 'waiting'; const kids = [];
      if (w.ready && w.credit) kids.push(el('button', { class: `btn small${w.usd !== undefined && w.usd < 1 ? '' : ' ghost'}`, type: 'button', text: 'Add credit', title: `Opens ${hostOf(w.credit)}, where you add it yourself`, on: { click: () => P.openLink(w.credit) } }));
      if (w.ready) { if (id !== 'here' && !w.hand) { const off = el('button', { class: 'lk', type: 'button', text: 'Let go of it' }); off.addEventListener('click', MP.press(off, async () => { const r = await MP.act('disconnect', { who: id }); P.toast(r.says, 'info', 7000); await W.read(); })); kids.push(off); } }
      else if (id === 'here') kids.push(el('button', { class: 'btn ghost small', type: 'button', text: w.toGet ? `See the download, ${w.toGet}` : 'See what it needs', on: { click: () => { p.done(); MP.go('parts'); } } }));
      else if (w.going && w.going.state === 'done') { /* let in this moment: how it stands is being asked */ } else { const go = el('button', { class: `btn small${wait ? ' ghost' : ''}`, type: 'button', text: wait ? (id === 'google' ? 'Show me the page' : 'Open the page again') : 'Connect' }); go.addEventListener('click', MP.press(go, async () => { if (wait && id === 'google') { await MP.act('connect', { who: id, see: true }); return; } const r = await W.connect(id); if (r && r.state === 'key') p.done(); })); kids.push(go); }
      if (wait && id === 'openrouter' && away()) { const box = el('input', { type: 'text', autocomplete: 'off', spellcheck: 'false', value: typed, 'aria-label': 'The word on OpenRouter’s page', placeholder: 'The word on its page' }); box.addEventListener('input', () => { typed = box.value; }); const ok = el('button', { class: 'btn small', type: 'button', text: 'That is it' }); ok.addEventListener('click', MP.press(ok, async () => { await MP.act('connect', { who: id, word: box.value.trim() }); typed = ''; await W.read(); })); kids.push(box, ok); }
      return el('article', { class: `wh${w.ready ? ' on' : ''}`, dataset: { id } }, el('div', { class: 'wh-t' }, el('b', { text: a.name }), el('em', { text: a.tag }), el('p', { text: typeof a.says === 'function' ? a.says(w) : a.says }), a.goes ? el('small', { text: a.goes }) : null, stands(w) ? el('p', { class: 'wh-s', role: 'status', text: stands(w) }) : null), el('div', { class: 'wh-b' }, ...kids));
    };
    const draw = () => { const held = doc.activeElement && list.contains(doc.activeElement) && doc.activeElement.closest('.wh'); const id = held && held.dataset.id; const text = held && doc.activeElement.tagName === 'INPUT'; if (text) return; list.replaceChildren(...['google', 'muse', 'comfy', 'openrouter', 'here'].map(one).filter(Boolean)); if (id) { const b = list.querySelector(`[data-id="${id}"] button`); if (b) b.focus(); } };
    // What is left there is asked as the panel opens, as somebody is let in, and as the person comes back from adding to it.
    const asked = new Set((W.ways || []).filter((w) => w.ready).map((w) => w.id)); const full = () => W.read({ full: true }).catch(() => {}); const back = () => { if (doc.visibilityState === 'visible') full(); }; doc.addEventListener('visibilitychange', back);
    let open = true; MP.on('who', () => { if (!open) return; draw(); const news = W.ways.filter((w) => w.ready && w.credit && !asked.has(w.id)); news.forEach((w) => asked.add(w.id)); if (news.length) full(); }); p.over.then(() => { open = false; doc.removeEventListener('visibilitychange', back); }); draw();
    W.read().then(() => { if (!open) return; draw(); const b = list.querySelector(`[data-id="${first || 'google'}"] button`); const w = way(first); if (b && !list.contains(doc.activeElement)) b.focus(); if (b && now && w && !w.ready && !(w.going && w.going.state === 'waiting')) b.click(); full(); }).catch(MP.oops); return p.over;
  };

  // ---- under the box, for the first minute -------------------------------------------------------------------------------
  /** The green dot and its words are one thing in the row: long words wrap beside the dot, not under it. */
  const beside = (said) => el('span', { class: 'who-s' }, el('i', { class: 'dot' }), el('span', { text: said }));
  W.line = () => {
    const box = el('div', { class: 'who-in' }); let open = true;
    const draw = () => {
      const g = way('google'); if (MP.lent) { const said = g ? g.says || '' : ''; box.hidden = !said; box.replaceChildren(...(said ? [el('p', { class: 'who-q' }, beside(said))] : [])); return; } if (!W.ways || W.shut) { box.hidden = !W.shut; box.replaceChildren(...(W.shut ? [el('p', { class: 'who-q', text: W.shut })] : [])); return; } box.hidden = false; const change = el('button', { class: 'lk', type: 'button', text: 'Change', on: { click: () => W.open() } });
      if (g && g.ready) { box.replaceChildren(el('p', { class: 'who-q' }, beside(g.plan ? `Made with Google Flow, on your Google AI ${W.plan(g.plan)} plan: ${g.left || 'no film'} credits left${more(g)}. Pictures cost none.` : g.left ? `Made with Google Flow, free: ${g.left} of today’s ${g.most} credits left. Pictures cost none.` : `Made with Google Flow. Pictures are free; more film comes ${g.comes || 'tomorrow'}.`), change)); return; }
      if (W.draws('picture')) { box.replaceChildren(el('p', { class: 'who-q' }, beside('Made on this computer, free.'), change)); return; }
      const wait = g && g.going && g.going.state === 'waiting'; const said = g && g.going && g.going.says && !g.ready ? g.going.says : ''; const go = el('button', { class: 'btn', type: 'button', text: wait ? 'Show me the page' : 'Connect Google, free' }); go.addEventListener('click', MP.press(go, async () => { if (wait) { await MP.act('connect', { who: 'google', see: true }); return; } await W.connect('google'); }));
      box.replaceChildren(el('div', { class: 'who-c' }, el('div', null, el('b', { text: 'One press, and it draws and films anything' }), el('p', { role: 'status', text: said || 'Google gives everybody free pictures and about sixteen seconds of film a day. Sign in once; Runix does the rest.' })), el('div', { class: 'who-b' }, go, el('button', { class: 'lk', type: 'button', text: 'Other ways', on: { click: () => W.open() } }))));
    };
    MP.on('who', () => { if (open) draw(); }); draw(); W.read().catch(() => {}); box.end = () => { open = false; }; return box;
  };

  // ---- one of them for this tool -------------------------------------------------------------------------------------------
  /** One that is out under no maker's name yet stands after those that say who made them. */
  const NOBODY = /^\s*(tbc|tba|unknown|stealth|anonymous|openrouter)?\s*$/i;
  const list = new Map(); W.know = (rows) => { for (const m of rows) list.set(m.id, m.name); };
  /** What the price turns on, and no more: a read carries four thousand characters. */
  const asked = (p) => { const out = {}; for (const [k, v] of Object.entries(p || {})) { if (v === undefined || v === null || v === '' || k === 'title' || (v && v.file)) continue; out[k] = typeof v === 'string' ? v.slice(0, 1500) : v; } const { files, ...rest } = out; return JSON.stringify(rest).length > 3000 ? { ...rest, words: String(rest.words || '').slice(0, 600), ...(files ? { files } : {}) } : out; };
  W.price = (op, params) => MP.read('price', { op, ...asked(params) });
  W.nameOf = (v) => (!v || v === 'free' ? '' : v === 'here' ? 'This computer' : list.get(v) || String(v).split(/[:/]/).pop());
  W.pick = async ({ op, value = '', given = {} } = {}) => {
    const r = await MP.read('makers', { op: op.id, ...asked({ ...given, maker: undefined }) }); if (r.shut) { P.toast(r.says, 'info', 7000); return undefined; } const h = r.ways.find((w) => w.id === 'here') || {}; const all = [...(r.films || []).map((m) => ({ ...m, group: 'Clips' })), ...(r.pictures || []).map((m) => ({ ...m, group: 'Pictures' }))]; W.know(all);
    const p = Pick.panel({ title: 'Who makes it', cls: 'whom' }); const find = el('input', { type: 'search', class: 'pk-find', placeholder: `Find one of ${all.length} models`, 'aria-label': 'Find a model' }); p.head.after(el('div', { class: 'pk-tools' }, find)); const box = el('div', { class: 'wm-l' }); p.body.append(box);
    const row = (m, { about = '', says = '', off = false } = {}) => { const b = el('button', { class: 'wm', type: 'button', 'aria-pressed': m.id === value ? 'true' : 'false', disabled: off, on: { click: () => p.done(m.id) } }, el('span', { class: 'wm-t' }, el('b', { text: m.name }), says ? el('small', { text: says }) : null), about ? el('span', { class: 'wm-p', text: about }) : null); return b; };
    const line = (m) => row(m, { about: m.cannot ? '' : m.about || (m.free ? 'free' : m.ready ? '' : 'price once connected'), says: m.cannot || [m.maker, m.seconds && m.seconds.length ? (m.seconds[0] === m.seconds[1] ? `${m.seconds[0]} s` : `${m.seconds[0]} to ${m.seconds[1]} s`) : '', (m.sizes || []).slice(-1)[0], m.sound ? 'with sound' : '', m.hand ? 'you press Create on its page' : '', m.nsfw ? '18+ allowed' : '', m.today != null ? `${m.today} left today` : '', m.ready ? '' : `needs ${m.through}`].filter(Boolean).join(' · '), off: Boolean(m.cannot) });
    const draw = () => { const want = find.value.trim().toLowerCase(); const hit = (m) => !want || `${m.name} ${m.maker} ${m.through}`.toLowerCase().includes(want); const part = (name, rows) => (rows.length ? [el('h3', { text: name }), ...rows] : []); const free = all.filter((m) => m.free && hit(m)); const paid = (g) => all.filter((m) => !m.free && m.group === g && hit(m)).sort((a, b) => Number(Boolean(a.cannot)) - Number(Boolean(b.cannot)) || Number(NOBODY.test(a.maker)) - Number(NOBODY.test(b.maker)) || (b.since || 0) - (a.since || 0));
      box.replaceChildren(...(want ? [] : [row({ id: '', name: 'The best that is free' }, { says: 'Picked each time, by what is left of today' })]), ...part('Free', [...free.map(line), ...(!want && (h.ready || h.toGet) ? [row({ id: 'here', name: 'This computer' }, { about: 'free', says: h.ready ? 'Open models on your own card' : 'Drawn in code until its parts are here' })] : [])]), ...part('Clips, each at its maker’s own price', paid('Clips').map(line)), ...part('Pictures, each at its maker’s own price', paid('Pictures').map(line)), ...(all.some(hit) ? [] : [el('p', { class: 'soft', text: 'No model goes by that.' })])); };
    find.addEventListener('input', P.debounce(draw, 90)); draw(); find.focus(); const v = await p.over; if (v === undefined) return undefined; const m = all.find((x) => x.id === v); if (m && !m.ready) { P.toast(`${m.name} comes through ${m.through}. Connect it first.`, 'info', 5200); W.open(m.free ? 'google' : /^comfy/.test(m.id) ? 'comfy' : /^venice/.test(m.id) ? 'venice' : 'openrouter'); } return v;
  };
  /** The setting on the desk. */
  win.MPFields.kinds.maker = (c, ctx, op) => {
    let value; const text = el('span', { class: 'fr-t' }); const wipe = el('button', { class: 'ic small', type: 'button', 'aria-label': 'Leave it to the best that is free', on: { click: () => { value = undefined; paint(); ctx.changed(); } } }, icon('x')); const b = el('button', { class: 'fr-b', type: 'button', 'aria-haspopup': 'dialog' }, el('span', { class: 'fr-n', text: c.name }), text, icon('chevron'));
    function paint() { text.textContent = W.nameOf(value) || 'The best that is free'; b.classList.toggle('set', value !== undefined); wipe.hidden = value === undefined; }
    b.addEventListener('click', MP.press(b, async () => { const v = await W.pick({ op, value: value || '', given: ctx.given ? await ctx.given() : {} }); if (v === undefined) return; value = v || undefined; paint(); ctx.changed(); }));
    paint(); return { node: el('div', { class: 'fr', dataset: { kind: 'maker', id: c.id } }, b, wipe), get: () => value, set: (v) => { value = v || undefined; paint(); } };
  };

  W.usd = usd; MP.on('ready', () => { W.read().catch(() => {}); }); MP.on('ended', ({ job }) => { if (job && job.state !== 'gone' && !['bring', 'write', 'parts'].includes(job.doing)) W.read().catch(() => {}); }); void glyph;
}(globalThis, document));
