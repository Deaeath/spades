'use strict';
/*
  With your own press (docs/drivers/MOVING_PICTURES.md, "With your own press"): Muse makes films and pictures for nothing,
  for a person on Meta's own page and for nobody's program. The request is written here; they paste it, press Create and
  download what comes; and it is seen as it arrives and brought in with one press.

    MPPress.view(job)      the steps, on the stage: { node, media: null, end() }
    MPPress.line()         under the box on Make, while one is still waited for: a way back to it
    MPPress.left()         the one that is waited for, { id, maker, title, project }, or null
*/
(function (win, doc) {
  const P = win.RunixPage; const { el, icon } = P; const MP = win.MP; const glyph = win.MPGlyph; const X = win.MPPress = {}; const DAY = 86400e3; let kept = null;
  P.recall('press', (v) => { if (v && v.id && Date.now() - v.at < DAY) { kept = v; MP.say('press'); } });
  const keep = (v) => { kept = v; P.keep('press', v || null); MP.say('press'); }; X.left = () => (kept && Date.now() - kept.at < DAY ? kept : null);

  X.view = (job) => {
    const b = job.byHand; const film = b.kind === 'film'; const thing = film ? 'clip' : 'picture'; const site = b.maker.split(' ')[0]; const no = new Set(); let open = true; let timer = 0; let busy = false; keep({ id: job.id, maker: b.maker, title: job.title, project: job.project, at: b.at });
    const step = (n, title, ...kids) => el('li', {}, el('i', { class: 'pr-n', 'aria-hidden': 'true', text: n }), el('div', { class: 'pr-s' }, el('b', { text: title }), ...kids.filter(Boolean)));
    const words = el('pre', { text: b.request, tabindex: '0', 'aria-label': `What to ask ${site} for` }); const go = el('button', { class: 'btn', type: 'button' }, icon('copy'), `Copy it and open ${site}`); const again = el('button', { class: 'lk', type: 'button', text: 'Only copy it', on: { click: () => copy() } });
    const copy = async () => { if (await P.copy(b.request)) { P.toast(`Copied. Paste it into ${site}.`, 'ok', 5200); return; } win.getSelection().selectAllChildren(words); P.toast('It is marked: press Ctrl and C to copy it.', 'info', 6000); }; go.addEventListener('click', async () => { await copy(); P.openLink(b.where); });
    const save = async (a, btn) => MP.press(btn, async () => { P.download(await MP.blob(a.file, { v: b.at }), a.name); })();
    const gives = b.attach.map((a) => { const pic = /\.(jpe?g|png|webp)$/i.test(a.file); const s = el('button', { class: 'btn ghost small', type: 'button', 'aria-label': `Save ${a.what}`, on: { click: (e) => save(a, e.currentTarget) } }, icon('download'), 'Save it'); return el('div', { class: 'pr-a' }, pic ? MP.pic(a.file, { v: b.at, alt: '' }) : el('span', { class: 'pr-g' }, glyph(/\.(mp4|webm|mov)$/i.test(a.file) ? 'film' : 'voice')), el('span', { text: a.what }), s); });
    const came = el('div', { class: 'pr-c', role: 'status' }); const input = el('input', { type: 'file', accept: film ? 'video/*' : 'image/*', 'aria-label': `The ${thing} you downloaded`, on: { change: () => { const f = input.files[0]; input.value = ''; if (f) mine(f); } } }); const choose = el('button', { class: 'lk', type: 'button', text: 'Choose the file yourself', on: { click: () => input.click() } });
    /** In it comes, under the name it was asked by, and on to the stage. */
    const take = async (ref) => { busy = true; try { const j = await MP.run('bring', { files: [ref], by: b.maker, name: job.title, words: ((job.asked || {}).words || b.request).slice(0, 1900) }, { title: job.title, project: job.project || MP.project.id }); const made = (j.made || [])[0]; keep(null); await MP.refresh().catch(() => {}); P.toast(`Here it is, from ${b.maker}.`, 'ok'); if (made) MP.go(made.id); } finally { busy = false; } };
    async function mine(file) { came.replaceChildren(el('p', { text: 'Bringing it in' })); try { await take(await MP.give(file)); } catch (err) { MP.oops(err); wait(); } }
    const wait = () => { came.dataset.has = ''; came.replaceChildren(el('p', { class: 'pr-w' }, el('i', { class: 'dot' }), `Waiting for your download. It shows up here by itself.`)); };
    const ask = (f) => { if (came.dataset.has === f.file) return; came.dataset.has = f.file; const yes = el('button', { class: 'btn small', type: 'button', text: 'Bring it in' }); yes.addEventListener('click', MP.press(yes, () => take(f.file))); came.replaceChildren(el('p', {}, 'Is this it? ', el('b', { text: f.name }), el('small', { text: `${MP.gb(f.bytes)}, ${MP.when(f.at)}` })), el('div', { class: 'btns' }, yes, el('button', { class: 'btn ghost small', type: 'button', text: 'No, not that one', on: { click: () => { no.add(f.file); wait(); look(); } } }))); };
    async function look() { clearTimeout(timer); if (!open) return; if (!busy && !doc.hidden) try { const r = await MP.read('arrived', { id: job.id }); if (!open || busy) return; const f = r.found.find((x) => !no.has(x.file)); if (f) ask(f); else if (came.dataset.has) wait(); if (r.over) return; } catch { /* asked again in a moment */ } timer = setTimeout(look, 2500); }
    const back = () => { if (!doc.hidden) look(); }; doc.addEventListener('visibilitychange', back); wait(); look(); let n = 0; const next = () => String((n += 1));
    const node = el('div', { class: 'view paper press' }, el('h2', { text: `Make it in ${site}` }), el('p', { text: `${b.maker} is free there, up to an amount Meta sets, and only for a person: so the last press is yours.` }), el('ol', {}, step(next(), `Ask ${site} for it`, words, el('div', { class: 'btns' }, go, again)), b.attach.length ? step(next(), b.attach.length > 1 ? 'Attach these to it, in this order' : 'Attach this to it', el('div', { class: 'pr-l' }, ...gives)) : null, step(next(), 'Press Create there, then download what it makes', came, el('div', { class: 'pr-o' }, choose, input, el('span', { class: 'soft', text: 'or drop it anywhere here' })))));
    node.addEventListener('dragover', (e) => { if ([...e.dataTransfer.types].includes('Files')) { e.preventDefault(); e.stopPropagation(); node.classList.add('over'); } }); node.addEventListener('dragleave', () => node.classList.remove('over')); node.addEventListener('drop', (e) => { const f = e.dataTransfer.files[0]; if (!f) return; e.preventDefault(); e.stopPropagation(); node.classList.remove('over'); mine(f); });
    return { node, media: null, end() { open = false; clearTimeout(timer); doc.removeEventListener('visibilitychange', back); } };
  };

  X.line = () => {
    const box = el('div', { class: 'pr-back' }); let open = true;
    const draw = () => { const w = X.left(); box.hidden = !w; if (!w) { box.replaceChildren(); return; } const go = el('button', { class: 'lk', type: 'button', text: 'Go on with it' }); go.addEventListener('click', MP.press(go, () => MP.go(w.id))); box.replaceChildren(el('p', { class: 'who-q' }, el('i', { class: 'dot' }), el('span', { text: `${w.maker} waits for your press on Create` }), go, el('button', { class: 'ic small', type: 'button', 'aria-label': 'Leave it', title: 'Leave it', on: { click: () => keep(null) } }, icon('x')))); };
    MP.on('press', () => { if (open) draw(); }); draw(); box.end = () => { open = false; }; return box;
  };
}(globalThis, document));
