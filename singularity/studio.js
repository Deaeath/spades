'use strict';
/*
  The whole of Singularity for a member who has signed in. The app is in a frame of its own (app/), shut off from this
  page: it never sees who is signed in. What it asks goes from here over one line to the studio, and the answers come back.

    Studio.start({ api, session, id, on })   on(state): 'here' | 'away'; on('day', d): what today still has
    Studio.show(frame)                        puts the app in that frame, once
    Studio.stop()
*/
window.Studio = (() => {
  const PIECE = 192 * 1024, AHEAD = 1024 * 1024, LIMIT = 200000;
  const QUIET = 'The studio is asleep just now. It wakes by itself.';
  let me = null, ws = null, here = false, ended = true, tries = 0, timer = 0, beat = 0, heard = 0, n = 0;
  let frame = null, talking = false, now = null, day = null;
  const asks = new Map();    // number → { done, fail, file }: what is being answered
  const small = new Map();   // small pictures of this visit, so that a page turned back to is there at once
  let smallBytes = 0;

  // ---- the line ----------------------------------------------------------------------------------------------------

  const send = (m) => { if (ws && ws.readyState === 1) ws.send(typeof m === 'string' || m instanceof ArrayBuffer ? m : JSON.stringify(m)); };
  function state(on) { if (here === on) return; here = on; me.on(on ? 'here' : 'away'); if (!on) for (const [k, a] of asks) { asks.delete(k); a.fail(new Error(QUIET)); } else if (talking) { tell({ type: 'changed', change: 'done' }); tell({ type: 'shown', shown: true }); } }
  function open() {
    clearTimeout(timer); if (ended) return; const s = me.session(); if (!s) return; let mine; try { mine = new WebSocket(`${me.api.replace(/^http/, 'ws')}/line?app=singularity`, ['spades', s]); } catch { again(); return; }
    mine.binaryType = 'arraybuffer'; mine.onopen = () => { ws = mine; heard = Date.now(); clearInterval(beat); beat = setInterval(() => { if (Date.now() - heard > 100000) { mine.close(); lost(mine); } else send('ping'); }, 40000); };
    mine.onmessage = (e) => { heard = Date.now(); if (typeof e.data !== 'string') { piece(e.data); return; } if (e.data === 'pong') return; let m; try { m = JSON.parse(e.data); } catch { return; } hear(m); };
    mine.onclose = (e) => { if (e.code === 4008) { ended = true; state(false); me.on('elsewhere'); return; } lost(mine); };
  }
  function lost(which) { if (ws && ws !== which) return; clearInterval(beat); ws = null; state(false); again(); }
  function again() { if (ended) return; clearTimeout(timer); timer = setTimeout(open, Math.min(30000, 1000 * 2 ** Math.min(5, tries++)) * (0.7 + Math.random() * 0.6)); }
  /** One asking, until it is answered. */
  function ask(m, { file = null, most = 0 } = {}) {
    return new Promise((done, fail) => { if (!here) { fail(new Error(QUIET)); return; } n += 1; const k = n; const t = most ? setTimeout(() => { asks.delete(k); fail(new Error('The studio took too long to answer. Try it again.')); }, most) : 0; const over = (fn) => (v) => { clearTimeout(t); fn(v); }; asks.set(k, { done: over(done), fail: over(fail), file, parts: [], got: 0, k: 0, size: -1 }); send({ ...m, n: k }); });
  }
  function hear(m) {
    if (m.t === 'here' || m.t === 'away') { if (m.t === 'away') state(false); return; }                    // the studio's own word comes next: 'ready'
    if (m.t === 'ready') { tries = 0; state(true); return; } if (m.t === 'shut') { state(false); return; }
    if (m.t === 'now') { now = m.now; return; } if (m.t === 'day') { day = m; me.on('day', m); return; } if (m.t === 'changed') { if (talking) tell({ type: 'changed', change: 'done' }); return; }
    const a = asks.get(m.n); if (!a) return;
    if (m.t === 'go') { bring(m.n, a); return; } if (m.t === 'got') { a.sent = m.k; if (a.wake) a.wake(); return; }
    if (m.t === 'end') { if (a.got === a.size) { asks.delete(m.n); a.done(new Blob(a.parts, { type: a.type })); } else { asks.delete(m.n); a.fail(new Error('That file did not come over whole. Try it again.')); } return; }
    if (m.ok && m.f) { a.size = m.f.size; a.type = m.f.type; return; }
    asks.delete(m.n); if (m.ok) a.done(m.r); else a.fail(Object.assign(new Error(m.e || 'It did not work.'), { refused: Boolean(m.refused) }));
  }
  function piece(buf) { const k = new DataView(buf).getUint32(0); const a = asks.get(k); if (!a || a.size < 0) return; const b = buf.slice(4); a.parts.push(b); a.got += b.byteLength; a.k += 1; send({ t: 'got', n: k, k: a.k }); }
  /** A file on its way there, never more than a megabyte ahead of what has arrived. */
  async function bring(k, a) {
    a.sent = 0; for (let at = 0; at < a.file.size;) {
      while (at - a.sent > AHEAD) { await new Promise((r) => { a.wake = r; setTimeout(r, 3000); }); if (!asks.has(k)) return; }
      const part = await a.file.slice(at, at + PIECE).arrayBuffer(); if (!asks.has(k)) return; const out = new Uint8Array(4 + part.byteLength); new DataView(out.buffer).setUint32(0, k); out.set(new Uint8Array(part), 4); send(out.buffer); at += part.byteLength;
    }
  }

  // ---- the app in its frame ----------------------------------------------------------------------------------------

  const LOOK = { bg: '#08060b', solid: '#120e17', text: '#f8f0de', muted: '#cbbf9f', soft: '#a1947a', line: 'rgba(255,240,200,.13)', line2: 'rgba(255,240,200,.24)', accent: '#e6b53a' };
  const store = { get key() { return `spades.movies.studio.${me.id}`; }, read() { try { return localStorage.getItem(this.key) || ''; } catch { return ''; } }, write(v) { try { localStorage.setItem(this.key, v); return true; } catch { return false; } } };
  const tell = (m) => { if (frame && frame.contentWindow) frame.contentWindow.postMessage({ runixPage: 1, ...m }, '*'); };
  const answer = (id, p) => p.then((r) => tell({ type: 'result', id, ok: true, result: r }), (e) => tell({ type: 'result', id, ok: false, error: String((e && e.message) || 'It did not work.'), ...(e && e.refused ? { refused: true } : {}) }));
  const waiting = []; let going = 0;                                                                        // files, a few at a time: what is asked for `first` goes first
  function files() { while (going < 3 && waiting.length) { going += 1; const w = waiting.shift(); w.run().then(w.done, w.fail).finally(() => { going -= 1; files(); }); } }
  function fileOf(d) {
    const key = `${d.path}|${d.v || 0}`; const had = small.get(key); if (had) return Promise.resolve(had);
    return new Promise((done, fail) => { waiting[d.first ? 'unshift' : 'push']({ done, fail, run: () => ask({ t: 'file', path: String(d.path || ''), ...(d.first ? { first: true } : {}) }).then((b) => { if (d.v && b.size < 400000) { small.set(key, b); smallBytes += b.size; for (const [k, x] of small) { if (smallBytes < 60e6) break; small.delete(k); smallBytes -= x.size; } } return b; }) }); files(); });
  }
  function api(d) {
    const path = String(d.path || ''); if (String(d.method || 'GET') === 'GET' && /^\/api\/artifacts\/raw\?path=outputs%2Fpreviews%2Fsingularity%2Fnow\.json(&|$)/.test(path)) return tell({ type: 'result', id: d.id, ok: true, status: 200, result: now || { at: Date.now(), jobs: [] } });
    tell({ type: 'result', id: d.id, ok: false, status: 404, error: 'That is not part of the club’s studio.' });
  }
  window.addEventListener('message', (e) => {
    if (!frame || e.source !== frame.contentWindow) return; const d = e.data; if (!d || d.runixPage !== 1) return;
    if (d.type === 'ready') { talking = true; tell({ type: 'theme', tone: 'dark', face: '', tokens: LOOK }); tell({ type: 'store', value: store.read(), limit: LIMIT }); tell({ type: 'shown', shown: true, pressed: true }); const part = /^#\/([\w-]+)$/.exec(location.hash); if (part) tell({ type: 'go', part: part[1] }); return; }
    if (d.type === 'store') { const v = String(d.value || ''); const fits = v.length <= LIMIT; const ok = fits && store.write(v); tell({ type: 'stored', n: d.n, ok, why: ok ? '' : fits ? 'refused' : 'large', limit: LIMIT }); return; }
    if (d.type === 'read' || d.type === 'do') { answer(d.id, ask({ t: 'act', v: d.type, a: String(d.action || ''), p: d.params || {} }, { most: 120000 })); return; }
    if (d.type === 'file') { answer(d.id, fileOf(d)); return; }
    if (d.type === 'give') { if (!(d.file instanceof Blob)) { tell({ type: 'result', id: d.id, ok: false, error: 'There is no file to give.' }); return; } answer(d.id, ask({ t: 'give', name: String(d.name || d.file.name || 'file').slice(0, 200), size: d.file.size }, { file: d.file })); return; }
    if (d.type === 'api') { api(d); return; }
    if (d.type === 'part') { history.replaceState(null, '', `${location.pathname}${location.search}${d.part ? `#/${String(d.part).replace(/[^\w-]/g, '')}` : ''}`); return; }
    if (d.type === 'open') { if (/^https:\/\//.test(String(d.url))) window.open(String(d.url), '_blank', 'noopener,noreferrer'); return; }
    if (typeof d.id === 'string') tell({ type: 'result', id: d.id, ok: false, error: 'That is not part of the club’s studio.' });
  });

  return {
    start(o) { me = o; if (!ended) return; ended = false; tries = 0; open(); },
    show(f) { if (frame) return; frame = f; f.src = 'app/'; },
    stop() { ended = true; clearTimeout(timer); clearInterval(beat); if (ws) ws.close(1000); ws = null; state(false); },
    get here() { return here; }, get day() { return day; },
  };
})();
