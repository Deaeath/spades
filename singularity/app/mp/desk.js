'use strict';
/*
  The desk (docs/drivers/MOVING_PICTURES.md, "The desk"): one tool at a time, with what it is given at the top, what
  it can be told under it, and one press that makes it. What it can be told is things.js's to say.

    MPDesk.open(op, { files, params, recipe })   take a tool in hand; what was set the last time is still set
    MPDesk.add(files)                            give it something more
    MPDesk.values()                              what it is set to, as the app takes it
*/
(function (win, doc) {
  const P = win.RunixPage; const { el, icon } = P; const MP = win.MP; const Pick = win.MPPick; const glyph = win.MPGlyph; const Fields = win.MPFields;
  const node = el('aside', { class: 'desk', 'aria-label': 'The tool in hand', hidden: true }); let op = null; let recipe = null; let files = []; let fields = []; const memory = new Map(); const D = win.MPDesk = { node };
  const count = (v) => (Array.isArray(v) ? v : [0, 0]);
  const KINDS = { pictures: ['picture', 'vector'], films: ['film'], sounds: ['sound'], files: ['picture', 'vector', 'film', 'sound'] };
  const ONE = { pictures: ['a picture', 'pictures'], films: ['a film', 'films'], sounds: ['a sound', 'sounds'], files: ['a picture or a film', 'pictures and films'] };
  /** What the tool in hand is given, a recipe's own when one is chosen: [kind, least, most]. */
  function wants(o = op, r = recipe) {
    if (r) { const t = r.takes; const by = { picture: [['pictures', 1, 1]], pictures: [['pictures', 1, 12]], film: [['films', 1, 1]], 'films+sound': [['films', 1, 20], ['sounds', 0, 1]], 'film+picture': [['films', 1, 1], ['pictures', 1, 1]], 'picture+words': [['pictures', 1, 1]] }; return by[t] || []; }
    return Object.entries(o.takes || {}).filter(([k, v]) => KINDS[k] && Array.isArray(v)).map(([k, v]) => [k, ...count(v)]);
  }
  /** Whether a tool can take something that was made: a film for a film tool, a drawing where a picture will do. */
  D.takes = (o, t) => wants(o, null).some(([k, , most]) => most > 0 && (KINDS[k].includes(t.kind) || (o.id === 'grade' && t.kind === 'picture')) && !(k === 'files' && t.kind === 'sound' && ['Pictures', 'Finish'].includes(o.group)));
  const most = () => wants().reduce((n, [, , m]) => n + m, 0); const least = () => wants().reduce((n, [, l]) => n + l, 0);
  const fitsNow = (t) => wants().some(([k, , m]) => m > 0 && KINDS[k].includes(t.kind));

  // ---- what it is given --------------------------------------------------------------------------------------------------
  const slot = el('div', { class: 'slot' });
  const words = () => { const w = wants().filter(([, , m]) => m > 0); if (!w.length) return ''; return w.map(([k, l, m]) => (m === 1 ? ONE[k][0] : l > 1 ? `${l} or more ${ONE[k][1]}` : ONE[k][1])).join(' and '); };
  const thumb = (t) => (t.local ? (t.kind === 'film' ? el('video', { src: `${t.local}#t=0.3`, muted: true, preload: 'metadata', tabindex: '-1' }) : t.kind === 'sound' ? glyph('voice') : el('img', { src: t.local, alt: '', draggable: 'false' })) : t.small ? MP.pic(t.small, { v: t.v }) : glyph(t.kind === 'sound' ? 'voice' : 'notes'));
  function drawSlot() {
    const n = most(); slot.hidden = !n; if (!n) return; slot.classList.toggle('one', n === 1);
    const cells = files.map((t, i) => { const c = el('div', { class: 'in', draggable: n > 1 ? 'true' : 'false', title: t.name }, thumb(t), files.length > 1 ? el('span', { class: 'in-n', text: i + 1 }) : null, el('button', { class: 'off', type: 'button', 'aria-label': `Take ${t.name} out`, on: { click: () => { files.splice(i, 1); changedFiles(); } } }, icon('x'))); c.addEventListener('dragstart', (e) => { e.dataTransfer.setData('text/x-place', String(i)); e.dataTransfer.effectAllowed = 'move'; }); c.addEventListener('dragover', (e) => { if (e.dataTransfer.types.includes('text/x-place')) e.preventDefault(); }); c.addEventListener('drop', (e) => { const from = e.dataTransfer.getData('text/x-place'); if (from === '') return; e.preventDefault(); e.stopPropagation(); const [x] = files.splice(Number(from), 1); files.splice(i, 0, x); changedFiles(); }); return c; });
    const more = files.length < n ? el('button', { class: `in add${files.length ? '' : ' first'}`, type: 'button', on: { click: ask } }, icon('plus'), el('span', { text: files.length ? 'More' : `${least() ? 'Choose' : 'Add'} ${words()}${least() ? '' : ', if you like'}` })) : null; slot.replaceChildren(...cells, ...(more ? [more] : []));
  }
  async function ask() { const got = await Pick.takes({ fits: fitsNow, title: `Choose ${words()}`, many: most() > 1, most: most() - files.length }); if (got && got.length) D.add(got); }
  function changedFiles() { drawSlot(); for (const f of fields) { if (f.files) f.files(); if (f.cleared && files[0] !== f.of) { f.of = files[0]; f.cleared(); } } changed(); }
  D.add = (list) => { const fit = list.filter(fitsNow); if (!fit.length) { if (list.length) P.toast(`${op ? op.name : 'This'} does not take that. Try another tool, or drop it on the picture.`, 'info'); return false; } for (const t of fit) { if (t.ready) t.ready.catch((err) => { files = files.filter((x) => x !== t); changedFiles(); MP.oops(err); }); } files = most() === 1 ? fit.slice(-1) : [...files, ...fit].slice(0, most()); changedFiles(); return true; };
  slot.addEventListener('dragover', (e) => { if (e.dataTransfer.types.includes('text/x-take')) { e.preventDefault(); slot.classList.add('over'); } }); slot.addEventListener('dragleave', () => slot.classList.remove('over')); slot.addEventListener('drop', (e) => { const id = e.dataTransfer.getData('text/x-take'); slot.classList.remove('over'); if (!id) return; e.preventDefault(); e.stopPropagation(); const t = MP.takes.find((x) => x.id === id); if (t) D.add([t]); });

  // ---- what it is told ---------------------------------------------------------------------------------------------------
  const body = el('div', { class: 'fields' }); const longSay = el('p', { class: 'says' }); const cost = el('p', { class: 'cost', role: 'status' }); const go = el('button', { class: 'btn go', type: 'button' }, el('span', { text: 'Make it' }), el('kbd', { text: 'Ctrl ↵' })); const tool = el('button', { class: 'desk-t', type: 'button', 'aria-haspopup': 'dialog' });
  const shutIt = el('button', { class: 'ic', type: 'button', 'aria-label': 'Put this tool down', on: { click: () => D.close() } }, icon('x')); const scroll = el('div', { class: 'desk-in' }, longSay, slot, body); node.append(el('header', { class: 'desk-h' }, tool, shutIt), scroll, el('footer', { class: 'desk-f' }, cost, go));
  const value = (id) => { const f = fields.find((x) => x.id === id); return f ? f.get() : undefined; }; const ctx = { files: () => files, value, recipe: () => recipe, changed: () => changed(), given: () => D.values() };
  /** What can be left for later stands behind one line, so what matters first is all there is to read. */
  const LATER = new Set(['seed', 'quality', 'size', 'much', 'hold', 'lang', 'fit', 'dress', 'host', 'after', 'speed', 'pitch', 'lut', 'where', 'ink', 'under', 'grade', 'lens', 'camera', 'feeling', 'palette', 'clear', 'keep', 'key', 'bpm', 'steadyIt', 'colourIn', 'effect', 'width', 'fps', 'detail', 'shadow', 'sheet']);
  function drawFields(params) {
    const list = (op.controls || []).filter((id) => !(MP.lent && id === 'maker') && !(recipe && (id === 'recipe' || (id === 'agreed' && !recipe.agreed) || (id === 'words' && !/words/.test(recipe.takes) && !recipe.ask)))).map((id) => MP.control(op, id)); if (recipe) { const w = list.find((c) => c.id === 'words'); if (w) { w.name = recipe.ask || 'Anything to add'; w.long = true; w.hint = recipe.ask || 'Anything to add, if you like'; } }
    fields = list.map((c) => Fields.build(op, c, ctx)); const first = fields.filter((f) => !LATER.has(f.id)); const later = first.length > 2 ? fields.filter((f) => LATER.has(f.id)) : []; const now = later.length ? first : fields; const rest = later.length ? el('details', { class: 'later' }, el('summary', null, el('span', { text: 'Finer settings' }), el('small', { text: later.slice(0, 3).map((f) => f.control.name.toLowerCase()).join(', ') }), icon('chevron')), el('div', null, ...later.map((f) => f.node))) : null;
    body.replaceChildren(...now.map((f) => f.node), ...(rest ? [rest] : [])); for (const f of fields) if (params[f.id] !== undefined) f.set(params[f.id]); if (rest && later.some((f) => params[f.id] !== undefined)) rest.open = true; const w = fields.find((f) => f.id === 'words' && f.control.long && f.box); if (w) helpWords(w); for (const f of fields) if (f.words) f.words();
  }
  const WRITES = new Set(['Pictures', 'Films', 'Stories', 'People', 'Ads']);
  /** Beside the box for words: written out in full from a few, and back again. */
  function helpWords(f) {
    if (!WRITES.has(op.group) || /^(remove|enlarge|cutout|book|notes)/.test(op.id)) return; let mine = null; const back = el('button', { class: 'lk', type: 'button', text: 'Back to mine', hidden: true, on: { click: () => { f.set(mine); mine = null; back.hidden = true; changed(); } } }); const w = el('button', { class: 'lk', type: 'button' }, glyph('wand'), 'Write it out');
    w.addEventListener('click', MP.press(w, async () => { const said = f.get() || ''; if (!said && !files.some((t) => t.kind === 'picture')) { f.box.focus(); P.toast('Give it a few words to start from.', 'info'); return; } w.lastChild.textContent = 'Writing…'; try { const j = await MP.run('write', { words: said, for: op.group === 'Pictures' ? 'picture' : 'film', files: await refs(files.filter((t) => t.kind === 'picture').slice(0, 1)) }); if (j.answer && j.answer.words) { mine = said; f.set(j.answer.words); back.hidden = false; changed(); f.box.focus(); } } finally { w.lastChild.textContent = 'Write it out'; } })); f.node.append(el('div', { class: 'under' }, w, back));
  }
  /** Files as the app takes them: what was made by its id, what was dropped by where it was put. */
  const refs = (list) => Promise.all(list.map(async (t) => { if (t.ready) await t.ready; return /^take-/.test(t.id || '') ? t.id : t.path; }));
  D.refs = refs;
  D.values = async () => { const out = {}; for (const f of fields) { let v = f.get(); if (v === undefined || v === '') continue; if (v && v.file && typeof v.file.then === 'function') { if (v.at != null) out[`${f.id}At`] = v.at; v = await v.file; } out[f.id] = v; } if (recipe) out.recipe = recipe.id; if (files.length) out.files = await refs(files); return out; };
  const plain = () => { const out = {}; for (const f of fields) { const v = f.get(); if (v !== undefined && !(v && v.file)) out[f.id] = v; } return out; };

  // ---- what it comes to, and who makes it (who.js) ---------------------------------------------------------------------------
  let said = null; let ceiling = 2; let priceNo = 0; const Who = () => win.MPWho; const picked = () => { const m = value('maker'); return m && m !== 'here' && m !== 'free' ? m : ''; };
  const priceSoon = P.debounce(async () => { if (!op || !(op.asks || []).length) return; const n = (priceNo += 1); let r = null; try { r = await Who().price(op.id, await D.values()); } catch (err) { r = picked() ? { cannot: true, says: String(err.message).replace(/^pictures-[a-z-]+:\s*/, '') } : null; } if (n !== priceNo || !op) return; said = r; sayCost(); }, 300);
  const verb = () => (op.id === 'notes' || op.id === 'hear' || op.id === 'palette' ? 'Do it' : 'Make it');
  /** What the button says: what a press may come to, where it may come to anything. */
  const label = () => { const c = picked() ? said : null; go.firstChild.textContent = c && c.hand && !c.cannot ? `Write it for ${c.model.split(' ')[0]}` : c && !c.free && !c.cannot && c.ready ? `${verb()} · ${c.open ? `at most $${ceiling}` : Who().usd(c.atMostUsd)}` : verb(); };
  const linkTo = (text, id, more) => el('button', { class: 'lk', type: 'button', text, on: { click: () => Who().open(id, more) } });
  const pickOne = () => { const f = fields.find((x) => x.id === 'maker'); if (f) f.node.querySelector('button').click(); };
  /** Who makes it and for how much, in one line; nothing where nobody else is asked. */
  function whoLine() {
    if (!said || !(op.asks || []).length || Who().shut) return null; if (said.cannot) return [el('span', { class: 'bad', text: said.says })];
    if (picked() && !said.free) { if (!said.ready) return [el('span', { text: `${said.model} comes through ${said.through}. ` }), linkTo('Connect it', /^comfy/.test(said.id) ? 'comfy' : /^venice/.test(said.id) ? 'venice' : 'openrouter', { go: true })]; if (said.open) { const segs = el('span', { class: 'segs', role: 'group', 'aria-label': 'The most it may cost' }, ...said.ceilings.map((n) => el('button', { type: 'button', 'aria-pressed': n === ceiling ? 'true' : 'false', text: `$${n}`, on: { click: () => { ceiling = n; sayCost(); } } }))); return [el('span', { class: 'cost-m', title: said.says }, 'At most ', segs), el('span', { class: 'dim', text: said.each ? `${said.model} is ${said.each}. What does not fit is made the free way.` : 'What does not fit is made the free way.' })]; } return [el('span', { text: said.says })]; }
    if (picked()) return [el('span', { text: said.hand ? said.says : `Free. ${said.says}` })]; const by = Object.values(said.by || {}); if (!by.length) return null; if (said.none) return [el('span', { text: `${said.says} ` }), ...(MP.lent || !said.none.model ? [] : [el('button', { class: 'lk', type: 'button', text: 'See who makes it', on: { click: pickOne } })])]; if (by.some(Boolean)) return [el('span', { text: by.every(Boolean) ? `Free. ${said.says}` : said.says })]; return [el('span', { text: 'Drawn in code for now. ' }), linkTo('Have it drawn for real, free', 'google')];
  }

  // ---- what it will take ---------------------------------------------------------------------------------------------------
  let asked = 0; const guess = P.debounce(async () => { if (!op) return; const n = (asked += 1); const p = plain(); try { const r = await MP.read('howLong', { op: op.id, seconds: p.seconds, count: p.count, quality: p.quality, size: p.size, to: p.to, recipe: recipe ? recipe.id : undefined }); if (n === asked) { took = r.seconds; sayCost(); } } catch { /* the press still works */ } }, 350); let took = 0;
  const partsWords = (ids) => { const names = ids.map((id) => (MP.set(id) || {}).name || id); const need = MP.parts ? ids.reduce((a, id) => a + ((MP.set(id) || {}).toGet || 0), 0) : 0; const said = names.map((n) => n.replace(/^[A-Z](?=[a-z])/, (x) => x.toLowerCase())); return { names: said.length > 1 ? `${said.slice(0, -1).join(', ')} and ${said[said.length - 1]}` : said.join(''), size: need ? MP.gb(need) : '' }; };
  function sayCost() {
    if (!op) return; label(); const line = whoLine(); const led = Boolean(said && !said.cannot && (picked() ? said.ready : Object.values(said.by || {}).length && Object.values(said.by).every(Boolean))); const l = MP.lacks(recipe || op, recipe ? '' : value('look')); const needs = led ? [] : l.needs; const better = line ? [] : l.better; const kids = line ? [el('span', { class: 'cost-w' }, ...line)] : [];
    if (needs.some(MP.never)) { const w = partsWords(needs.filter((id) => id !== 'engine' || needs.length === 1)); const g = Who().way('google'); const free = g && !g.ready && needs.every((s) => ['engine', 'pictures', 'film'].includes(s)); kids.push(...(free ? [el('span', { text: 'Google Flow draws this for nothing. ' }), el('button', { class: 'lk', type: 'button', text: 'Connect it', on: { click: () => Who().open('google') } })] : [el('span', null, 'Needs ', el('b', { text: w.names }), ': open models that run on a Windows PC with an NVIDIA graphics card.')])); }
    else if (needs.length) { const w = partsWords(needs); kids.push(el('span', null, 'Needs ', el('b', { text: w.names }), w.size ? `, a download of ${w.size}, once. ` : '. '), el('button', { class: 'lk', type: 'button', text: 'See what that is', on: { click: () => MP.say('go', 'parts') } })); }
    else if (!(picked() && said && said.hand)) { kids.push(el('span', { class: line ? 'dim' : '', text: took ? `${MP.about(took)[0].toUpperCase()}${MP.about(took).slice(1)} here, by the last few` : MP.lent ? '' : 'Not timed on this computer yet' })); if (better.length) kids.push(el('span', { class: 'dim', text: ' · works now, ' }), el('button', { class: 'lk', type: 'button', text: 'finer with a download', title: `${partsWords(better).names}${partsWords(better).size ? `: ${partsWords(better).size}` : ''}`, on: { click: () => MP.say('go', 'parts') } })); }
    cost.replaceChildren(...kids);
  }
  /** What a chosen kind of card has no use for is put away, and its boxes are called what they hold in it. */
  function suit() {
    const kind = fields.find((f) => f.control.list === 'cards'); const card = kind ? MP.row('cards', kind.get() || kind.control.usual) : null; const holds = card && card.needs.some((n) => /^(picture|second|pictures)$/.test(n)) && !files.some((t) => t.kind === 'film');
    for (const f of fields) {
      const when = f.control.when; if (when) f.node.hidden = when === 'files' ? !files.length || Boolean(holds) : files.length > 0; if (!card || !card.asks || !['title', 'under', 'items'].includes(f.id)) continue;
      const asks = card.asks[f.id]; f.node.hidden = !asks; if (!asks) continue; const name = f.node.querySelector('.fr-n'); if (name) name.textContent = asks[0]; if (f.box) f.box.placeholder = asks[1] || '';
    }
    const later = body.querySelector('.later'); if (!later) return; const seen = fields.filter((f) => later.contains(f.node) && !f.node.hidden); later.hidden = !seen.length; later.querySelector('summary small').textContent = seen.slice(0, 3).map((f) => (f.node.querySelector('.fr-n') || {}).textContent || f.control.name).map((t) => t.toLowerCase()).join(', ');
  }
  function changed() { if (!op) return; suit(); memory.set(op.id, { ...plain(), ...(recipe ? { recipe: recipe.id } : {}) }); for (const f of fields) if (f.words && f.kind !== 'words') f.words(); sayCost(); guess(); priceSoon(); MP.say('desk'); }

  // ---- taking a tool in hand -------------------------------------------------------------------------------------------------
  function head() { const r = recipe; tool.replaceChildren(el('span', { class: 'desk-g' }, glyph(op.id === 'ready' ? 'ready' : op.id)), el('span', { class: 'desk-n' }, el('small', { text: r ? 'Ready-made' : op.group }), el('b', { text: r ? r.name : op.name })), icon('chevron')); longSay.textContent = r ? r.says : op.says; label(); }
  D.open = (id, { files: given = null, params = null, recipe: rid = '', focus = true } = {}) => {
    const next = MP.op(id); if (!next) return; const same = op && op.id === next.id && (recipe ? recipe.id : '') === rid; op = next; recipe = rid ? MP.row('recipes', rid) : null; const kept = params || memory.get(op.id) || {}; if (!same || given) files = (given || files).filter(fitsNow).slice(0, most()); if (op.id === 'ready' && !recipe && kept.recipe) recipe = MP.row('recipes', kept.recipe); node.hidden = false; doc.body.classList.add('desk-on'); head(); drawFields(kept); suit(); drawSlot(); for (const f of fields) { f.of = files[0]; if (f.files) f.files(); } took = 0; if (!same) said = null; sayCost(); guess(); priceSoon(); scroll.scrollTo(0, 0); MP.say('desk');
    if (!focus) return; if (!node.contains(doc.activeElement) && doc.activeElement && doc.activeElement !== doc.body) from = doc.activeElement;
    // On a phone the first box would bring the keyboard up over everything, so there it is the tool's own name.
    const w = fields.find((f) => f.id === 'words' && f.box && f.control.long); (win.innerWidth > 860 ? (w && w.box) || slot.querySelector('.add') || tool : tool).focus({ preventScroll: true });
  };
  let from = null; D.close = () => { if (!op) return; const inIt = node.contains(doc.activeElement); op = null; recipe = null; node.hidden = true; doc.body.classList.remove('desk-on'); MP.say('desk'); if (inIt) { const back = from && from.isConnected && from.offsetParent ? from : doc.querySelector('.rl[aria-current]'); if (back) back.focus({ preventScroll: true }); } };
  Object.defineProperties(D, { op: { get: () => op }, recipe: { get: () => recipe }, files: { get: () => files.slice() } });
  tool.addEventListener('click', async () => { const id = await Pick.open({ list: 'tools', rows: recipe ? MP.list('recipes') : MP.list('tools').filter((o) => !o.hidden && o.id !== 'make'), title: recipe ? 'Ready-made' : 'Tools', value: recipe ? recipe.id : op.id, placeholder: 'What do you want to do?' }); if (!id) return; if (recipe) D.open('ready', { recipe: id }); else D.open(id); MP.say('tool', id); });

  /** One press. What is missing is said by the thing that is missing. */
  async function make() {
    if (!op) return; const short = wants().find(([k, l]) => l > files.filter((t) => KINDS[k].includes(t.kind)).length); if (short) { const add = slot.querySelector('.add'); if (add) { add.focus(); add.classList.add('ask'); setTimeout(() => add.classList.remove('ask'), 900); } P.toast(`It needs ${short[1] > 1 ? `${short[1]} ${ONE[short[0]][1]}` : ONE[short[0]][0]} first.`, 'info'); return; }
    if (op.takes && op.takes.words === 1 && !value('words')) { const w = fields.find((f) => f.id === 'words'); if (w && w.box) { w.box.focus(); P.toast(`${w.control.name === 'In your words' ? 'Say what it should be' : w.control.name} first.`, 'info'); } return; }
    if (op.takes && op.takes.mask === 1 && !value('mask')) { P.toast('Paint over the part to change first.', 'info'); const m = fields.find((f) => f.id === 'mask'); if (m) m.node.querySelector('button').click(); return; }
    if (recipe && recipe.agreed && value('agreed') !== true) { P.toast('Say whose face it is first: your own, or an adult’s who said yes.', 'info'); const a = fields.find((f) => f.id === 'agreed'); if (a) a.node.querySelector('button').focus(); return; }
    const params = await D.values(); let id = ''; const c = picked() ? await Who().price(op.id, params) : null; if (c && c.cannot) throw new Error(c.says); if (c && !c.free) { if (!c.ready) { Who().open(/^comfy/.test(c.id) ? 'comfy' : /^venice/.test(c.id) ? 'venice' : 'openrouter'); return; } if (c.unpriced) throw new Error(c.says); id = await MP.buy(op.id, params, { most: c.open ? ceiling : c.atMostUsd, called: c.called || c.id }); } else { if (c && c.nothing) delete params.maker; id = await MP.start(op.id, params); }
    MP.say('making', id); const lacks = MP.lacks(recipe || op, recipe ? '' : value('look')).needs; if (lacks.length) MP.say('lacks', lacks);
  }
  go.addEventListener('click', MP.press(go, make)); node.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); go.click(); } });
  MP.on('parts', sayCost); MP.on('who', () => { if (op) priceSoon(); }); MP.on('project', () => { if (op) { drawFields(plain()); suit(); } });
}(globalThis, document));
