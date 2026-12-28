'use strict';
/*
  What every part of the Singularity page shares (docs/drivers/MOVING_PICTURES.md, "The page"): what there is to
  choose from (things.js), the project that is open and what was made in it, what is being made now, the pictures and
  films themselves, and a few small words. The parts speak to each other through `on` and `say`, never directly.

    MP.on(name, fn), MP.say(name, data)   'ready' 'project' 'takes' 'jobs' 'ended' 'library' 'parts' 'view' 'theme'
    MP.read, MP.act                       the app's own reads and writes; they throw what went wrong, in words
    MP.start(op, params), MP.run(…)       something made: its job's id at once, or what came of it
    MP.buy(op, params, { most })          the same with a model that has a price, under a ceiling the person says yes to
    MP.url(path, { v }), MP.pic(path)     one of the person's files, as an address this page can show
*/
(function (win, doc) {
  const P = win.RunixPage; const { el, icon } = P;
  /**
   * Set where this page is lent (docs/drivers/MOVING_PICTURES.md, "Lent to a club"): the people who use it are not the ones whose
   * Runix it is, and another page answers for the app. What is the owner's to settle is then not on it. { by, at }
   */
  const lent = win.MPLent || null; const AT = (lent && lent.at) || '/driver-pages/singularity-driver/mp/';
  const hooks = new Map();
  const MP = win.MP = { AT, lent, things: null, samples: {}, project: { id: 'main', name: 'Everything else' }, projects: [], takes: [], jobs: [], library: { kinds: [], list: [] }, parts: null, have: new Set() };

  MP.on = (name, fn) => { if (!hooks.has(name)) hooks.set(name, []); hooks.get(name).push(fn); };
  MP.say = (name, data) => { for (const fn of hooks.get(name) || []) { try { fn(data); } catch (err) { console.error(err); } } };
  /** What only the dashboard can do for this page, sent as the kit sends its own (assets/runix-app-pages.js). */
  MP.tell = (type, more) => { if (P.framed) win.parent.postMessage({ runixPage: 1, type, ...more }, '*'); };

  // ---- what there is to choose from ----------------------------------------------------------------------------------
  const rows = new Map();
  MP.list = (id) => { const t = MP.things; return id === 'recipes' ? t.recipes : id === 'tools' ? t.ops : t.lists[id] || []; };
  MP.row = (list, id) => { if (!rows.has(list)) rows.set(list, new Map(MP.list(list).map((x) => [x.id, x]))); const m = rows.get(list); if (!id || m.has(id)) return m.get(id); const said = String(id).toLowerCase(); return MP.list(list).find((x) => String(x.name || '').toLowerCase() === said); };
  /** How far the whole of a job is, from 0 to 1; null for the first of its kind, whose steps nobody has timed yet. */
  MP.far = (j) => (typeof j.whole === 'number' ? Math.min(1, Math.max(0, j.whole)) : null); MP.farSays = (j) => (j.state === 'waiting' ? '…' : MP.far(j) == null ? '' : `${Math.round(MP.far(j) * 100)}%`);
  MP.op = (id) => MP.row('tools', id);
  MP.control = (op, id) => ({ id, ...(MP.things.own[`${op.id}.${id}`] || MP.things.controls[id]) });
  /** A sample of ours, made by the app itself (lib/write-samples.js): { url, w, h, seconds }, with `stillUrl` for one that plays, or null. */
  MP.sample = (list, id) => { const s = (MP.samples[list] || {})[id]; return s ? { ...s, url: `${AT}samples/${s.file}`, ...(s.still ? { stillUrl: `${AT}samples/${s.still}` } : {}) } : null; };

  // ---- asking the app ------------------------------------------------------------------------------------------------
  const settled = (r) => { if (r && r.ok) return r.result; throw Object.assign(new Error((r && r.error) || 'It did not work.'), { refused: r && r.refused, alone: r && r.alone, quiet: Boolean(r && r.declined) }); };
  MP.read = async (action, params) => settled(await P.read(action, params));
  /** One press carries 4,000 characters, and a whole script is longer: what is too long goes in as a file, and the press says where it is. */
  const sent = async (params) => { const text = JSON.stringify(params || {}); return text.length < 3600 ? params : { sentIn: settled(await P.give(new File([text], 'sent.json', { type: 'application/json' }))).path }; };
  MP.act = async (action, params, o) => settled(await P.act(action, await sent(params), o));
  /** Something that failed, said once where the person is looking. */
  MP.oops = (err) => { if (err && err.quiet) return; P.toast((err && err.message) || String(err), 'bad'); };
  /** A press that waits: the button says so, and an error is said in words. */
  MP.press = (btn, fn) => async (e) => { if (btn.disabled) return; btn.disabled = true; btn.setAttribute('aria-busy', 'true'); try { await fn(e); } catch (err) { MP.oops(err); } finally { btn.disabled = false; btn.removeAttribute('aria-busy'); } };

  // ---- the person's files --------------------------------------------------------------------------------------------
  const held = new Map(); let bytes = 0; const MOST = 800e6;
  /** Films are let go, the longest unseen first, once they are over 800 MB together; small pictures stay. */
  function letGo() { if (bytes < MOST) return; for (const [key, one] of [...held].slice(0, -6)) { if (one.bytes < 1e6) continue; held.delete(key); bytes -= one.bytes; one.at.then((u) => URL.revokeObjectURL(u)); if (bytes < MOST * 0.7) return; } }
  MP.url = (path, { v = 0, w = 0, first = false } = {}) => {
    const key = `${path}|${v}|${w}`; const was = held.get(key); if (was) { held.delete(key); held.set(key, was); return was.at; } const one = { bytes: 0 };
    one.at = P.file(path, { v: Math.round(v), w, first }).then((r) => { const blob = settled(r); one.bytes = blob.size; bytes += blob.size; one.blob = blob; const u = URL.createObjectURL(blob); setTimeout(letGo, 0); return u; });
    one.at.catch(() => held.delete(key)); held.set(key, one); return one.at;
  };
  MP.blob = async (path, o = {}) => { await MP.url(path, o); const one = held.get(`${path}|${o.v || 0}|${o.w || 0}`); return one && one.blob; };
  /** What a take is, as bytes: one just given is here already. */
  MP.bytes = (t) => (t.blob instanceof Blob ? Promise.resolve(t.blob) : MP.blob(t.path, { v: t.v }));
  const seer = typeof IntersectionObserver === 'function' ? new IntersectionObserver((list) => { for (const e of list) if (e.isIntersecting) { seer.unobserve(e.target); const f = e.target.runixLoad; if (f) f(); } }, { rootMargin: '400px' }) : null;
  MP.lazy = (node, load) => { if (!seer) { load(); return node; } node.runixLoad = load; seer.observe(node); return node; };
  /** A sound's small picture is its wave, drawn in white; `a-wave` turns it to ink where the page is light. */
  MP.pic = (path, { v = 0, alt = '', cls = 'pic' } = {}) => { const i = el('img', { class: /\/small\/[\w-]+\.png$/.test(String(path)) ? `${cls} a-wave` : cls, alt, decoding: 'async', draggable: 'false' }); return MP.lazy(i, () => MP.url(path, { v }).then((u) => { i.src = u; i.classList.add('in'); }, () => i.classList.add('gone'))); };
  const pathIn = (link) => { const m = /[?&]path=([^&]+)/.exec(link || ''); return m ? decodeURIComponent(m[1]) : ''; };
  /** A take as this page holds it: its file under Runix's folder, and its small pictures. */
  const asTake = (t) => ({ ...t, path: pathIn(t.link), v: t.at || 0, ratio: t.width && t.height ? t.width / t.height : 0 });

  // ---- words ---------------------------------------------------------------------------------------------------------
  MP.clock = (s) => { const n = Math.max(0, Number(s) || 0); const m = Math.floor(n / 60); return `${m}:${String(Math.floor(n % 60)).padStart(2, '0')}`; };
  MP.about = (s) => { const n = Number(s) || 0; if (n < 8) return 'a few seconds'; if (n < 55) return `about ${Math.round(n / 5) * 5} seconds`; if (n < 100) return 'about a minute'; if (n < 5400) return `about ${Math.round(n / 60)} minutes`; return `about ${Math.round(n / 360) / 10} hours`; };
  MP.when = (at) => { const s = (Date.now() - at) / 1000; if (!(at > 0)) return ''; if (s < 60) return 'just now'; if (s < 3600) return `${Math.round(s / 60)} min ago`; const d = new Date(at); return d.toDateString() === new Date().toDateString() ? `today, ${d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : d.toLocaleDateString([], { day: 'numeric', month: 'short' }); };
  MP.gb = (b) => (b >= 1e9 ? `${(b / 1e9).toFixed(b >= 1e10 ? 0 : 1)} GB` : `${Math.max(1, Math.round(b / 1e6))} MB`);
  MP.kinds = { picture: 'picture', film: 'film', sound: 'recording', vector: 'drawing', file: 'file' };
  MP.sizeOf = (t) => [t.width ? `${t.width} × ${t.height}` : '', t.seconds ? MP.clock(t.seconds) : ''].filter(Boolean).join(' · ');
  /** Whether nothing should move by itself: less motion asked for on this device, or everything held still here (plays.js). */
  MP.calm = () => Boolean(win.MPPlays && win.MPPlays.held) || (win.matchMedia ? win.matchMedia('(prefers-reduced-motion: reduce)').matches : false);

  // ---- the project and what was made in it ---------------------------------------------------------------------------
  let asked = 0;
  MP.refresh = async () => {
    const mine = (asked += 1); const id = MP.project.id; const [r, all] = await Promise.all([MP.read('takes', { project: id, most: 400 }), MP.read('takes', {})]); if (mine !== asked) return;
    MP.projects = all.projects || []; const about = MP.projects.find((p) => p.id === id); MP.project = { ...r.project, id, name: r.project.name || (about && about.name) || (id === 'main' ? 'Everything else' : id) }; MP.takes = (r.takes || []).map(asTake); MP.say('takes');
  };
  const soonAgain = P.debounce(() => MP.refresh().catch(() => {}), 250);
  MP.open = async (id) => { MP.project = { id, name: (MP.projects.find((p) => p.id === id) || {}).name || id }; P.keep('project', id); MP.takes = []; MP.say('project'); await MP.refresh(); MP.say('project'); };
  MP.take = async (id) => { const here = MP.takes.find((t) => t.id === id); if (here && here.made) return here; const t = asTake(await MP.read('takes', { id })); if (here) Object.assign(here, { made: t.made || {} }); return here || t; };
  /** What a take was made from and with, from the job that made it: { asked, answer }. */
  const jobsSeen = new Map();
  MP.madeWith = async (t) => { if (!t || !t.job) return null; if (!jobsSeen.has(t.job)) jobsSeen.set(t.job, MP.read('job', { id: t.job, wait: false }).then((r) => r.job || null).catch(() => null)); return jobsSeen.get(t.job); };

  // ---- what is being made --------------------------------------------------------------------------------------------
  const mine = new Map(); const waiters = new Map(); let shown = true; let timer = 0; let poked = 0; let last = [];
  const NOW = `/api/artifacts/raw?path=${encodeURIComponent('outputs/previews/singularity/now.json')}`;
  async function over(id) {
    let j = null; for (let i = 0; i < 6 && !j; i++) { try { j = (await MP.read('job', { id, wait: false })).job; } catch { j = null; } if (!j) await new Promise((r) => setTimeout(r, 400)); }
    if (j && (j.state === 'waiting' || j.state === 'working')) return false; mine.delete(id); MP.jobs = MP.jobs.filter((x) => x.id !== id); MP.say('jobs'); const w = waiters.get(id); waiters.delete(id);
    if (w) { if (j && j.state === 'done') w.resolve(j); else w.reject(Object.assign(new Error((j && j.error) || 'It was stopped.'), { quiet: Boolean(j && j.state === 'stopped'), job: j })); }
    MP.say('ended', { job: j || { id, state: 'gone' }, awaited: Boolean(w) }); soonAgain(); return true;
  }
  async function look() {
    clearTimeout(timer); if (!shown) return; let jobs = [];
    try { const r = await P.runix.get(`${NOW}&t=${Date.now()}`); const now = r.ok ? (typeof r.result === 'string' ? JSON.parse(r.result) : r.result) : null; jobs = now && Array.isArray(now.jobs) ? now.jobs : []; } catch { jobs = []; }
    const here = new Set(jobs.map((j) => j.id)); for (const j of jobs) if (mine.has(j.id)) mine.get(j.id).seen = true;
    // What was asked for here and is not on the maker's list is asked about, and stays on the page until the app says it is
    // over: the first maker takes some seconds to wake, and what it was to make was gone from the page meanwhile (2026-12-26).
    const asked = [...mine.values()].filter((j) => !here.has(j.id) && (last.some((x) => x.id === j.id) || Date.now() - Math.max(j.at, j.looked || 0) > 1500)); for (const j of asked) j.looked = Date.now();
    const ended = [...last.filter((j) => !here.has(j.id) && !mine.has(j.id)).map((j) => j.id), ...asked.map((j) => j.id)];
    last = jobs; const next = [...jobs, ...[...mine.values()].filter((j) => !here.has(j.id))].sort((a, b) => a.at - b.at);
    const plain = (l) => JSON.stringify(l.map(({ looked, seen, ...j }) => j)); const was = plain(MP.jobs); MP.jobs = next; if (plain(next) !== was) MP.say('jobs'); for (const id of new Set(ended)) over(id).catch(() => {});
    // A maker that ended in the middle is started again by asking what is open.
    if (next.length && Date.now() - poked > 20000) { poked = Date.now(); MP.read('jobs', { open: true, most: 200 }).catch(() => {}); }
    timer = setTimeout(look, next.length ? 700 : 5000);
  }
  MP.look = look;
  /** Something asked for: its job's id, at once. It goes on whatever becomes of this page. */
  MP.start = async (op, params = {}, { title = '', project = MP.project.id } = {}) => begun(op, await MP.act('start', { op, project, ...(title ? { title } : {}), ...params }));
  /** Bought: which model, and the most it may come to, are said beside whatever else goes along, for the dashboard's own dialog to show. */
  MP.buy = async (op, { maker, words, ...rest } = {}, { most, called = maker, title = '', project = MP.project.id } = {}) => { const first = { maker: called, atMostUsd: most, make: op }; const all = { ...first, ...(words ? { words } : {}), ...rest, ...(project && project !== 'main' ? { project } : {}), ...(title ? { title } : {}) }; const { sentIn } = await sent(all); return begun(op, await MP.act('buy', sentIn ? { ...first, sentIn } : all)); };
  const begun = (op, r) => {
    const j = r.job; mine.set(j.id, { id: j.id, op, title: j.title, project: j.project, state: 'waiting', said: '', step: '', pct: 0, at: Date.now() }); MP.jobs = [...MP.jobs.filter((x) => x.id !== j.id), mine.get(j.id)]; MP.say('jobs'); clearTimeout(timer); timer = setTimeout(look, 350); return j.id;
  };
  MP.run = async (op, params, o) => { const id = await MP.start(op, params, o); return new Promise((resolve, reject) => waiters.set(id, { resolve, reject })); };
  MP.stop = async (id) => { await MP.act('stop', { id }); clearTimeout(timer); timer = setTimeout(look, 200); };

  // ---- parts and the library -----------------------------------------------------------------------------------------
  MP.readParts = async () => { const p = await MP.read('parts', {}); MP.parts = p; MP.have = new Set(p.sets.filter((s) => s.here).map((s) => s.id)); MP.say('parts'); return p; };
  MP.readLibrary = async () => { const l = await MP.read('library', {}); MP.library = l; MP.say('library'); return l; };
  /** The sets of parts something still lacks: those it cannot do without, and those it is better with. */
  MP.lacks = (op, look = '') => {
    if (MP.lent) return { needs: [], better: [] };
    const kinds = op.asks || (op.op ? (MP.row('tools', op.op) || {}).asks : null) || []; const g = win.MPWho && win.MPWho.way('google'); const drawn = Boolean(g && g.ready);
    // What somebody else draws or films for nothing needs no download here.
    const led = (l) => { if (!drawn) return l; const left = l.filter((s) => !((s === 'pictures' && kinds.includes('picture')) || (s === 'film' && kinds.includes('film')))); return left.length < l.length && left.every((s) => s === 'engine' || s === 'talk') ? [] : left; }; const away = (l) => led((l || []).filter((s) => !MP.have.has(s))); const row = look ? MP.row('looks', look) : null; const needs = away(op.needs);
    // A look that is not made on this computer by sums is drawn by the parts, whatever else the tool can do without them.
    return { needs: needs.length || !op.forLook || !look || (row ? row.here : op.group !== 'Films') ? needs : away(op.forLook), better: away(op.better).filter((s) => !MP.never(s)) };
  };
  MP.set = (id) => (MP.parts ? MP.parts.sets.find((s) => s.id === id) || (MP.parts.elsewhere || []).find((s) => s.id === id) : null);
  /** Whether a set of parts can never be here: its makers ship it for another kind of computer. */
  MP.never = (id) => Boolean(MP.parts && (MP.parts.elsewhere || []).some((s) => s.id === id));

  // ---- files the person gives ----------------------------------------------------------------------------------------
  const KIND = [[/^image\/svg/, 'vector'], [/^image\//, 'picture'], [/^video\//, 'film'], [/^audio\//, 'sound']];
  const EXT = { png: 'picture', jpg: 'picture', jpeg: 'picture', webp: 'picture', avif: 'picture', gif: 'picture', heic: 'picture', tif: 'picture', tiff: 'picture', bmp: 'picture', svg: 'vector', mp4: 'film', mov: 'film', mkv: 'film', webm: 'film', avi: 'film', m4v: 'film', mp3: 'sound', wav: 'sound', m4a: 'sound', flac: 'sound', ogg: 'sound', opus: 'sound', aac: 'sound' };
  MP.kindOfFile = (f) => { const by = KIND.find(([re]) => re.test(f.type || '')); return by ? by[1] : EXT[P.ext(f.name)] || 'file'; };
  /** One file handed to Runix: where it lies there. */
  MP.give = async (file) => settled(await P.give(file)).path;
  /** A file dropped or chosen: shown at once from here, sent to Runix, and put with what is in the project. */
  MP.bring = (file) => {
    const one = { id: `in-${Math.random().toString(36).slice(2, 10)}`, kind: MP.kindOfFile(file), name: P.baseName(file.name), local: URL.createObjectURL(file), blob: file, given: true, path: '', bytes: file.size };
    one.ready = P.give(file).then((r) => { const g = settled(r); one.path = g.path; MP.start('bring', { files: [g.path] }).catch(() => {}); return one; }); one.ready.catch(() => {}); return one;
  };

  // ---- starting ------------------------------------------------------------------------------------------------------
  P.onTheme(() => MP.say('theme')); P.onChange(() => { soonAgain(); clearTimeout(timer); timer = setTimeout(look, 150); }); P.onShown((on) => { shown = on; if (on) { look(); soonAgain(); } });
  MP.begin = async () => {
    if (!win.MPThings) throw new Error('This page did not load whole. Open it again.'); MP.things = win.MPThings; MP.samples = win.MPSamples || {}; MP.say('things');
    let start = 'main'; await new Promise((done) => { P.recall('project', (id) => { if (typeof id === 'string' && id) start = id; done(); }); setTimeout(done, 600); });
    MP.project = { id: start, name: '' }; await Promise.all([MP.refresh(), MP.readParts(), MP.readLibrary()]); MP.say('ready'); look();
  };
  MP.icon = icon; MP.doc = doc;
}(globalThis, document));
