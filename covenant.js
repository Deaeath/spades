// The Blacked Covenant's own apps on the desktop ported from SBS: Rick's Lab, the member card and Spade Panic.
// Their windows are in index.html (win-lab, win-card, win-panic); every id here starts with cov- so nothing of
// the desktop's own is touched.
(function () {
  const NAME = 'The Blacked Covenant';
  const $ = (id) => document.getElementById(id);
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const DASH = 'https://sbsbot.my.pebble.host';

  // The full dashboard opens there, in a tab of its own: framed inside another site, a browser keeps its
  // sign-in from it. The Kink List, Hyperreal and Velvet are our own copies and open in their windows.
  const ON_DASHBOARD = { browser: '/dashboard' };
  const openHere = window.openWindow;
  window.openWindow = function (id) {
    if (ON_DASHBOARD[id]) { if (away) toast(AWAY); else window.open(DASH + ON_DASHBOARD[id], '_blank', 'noopener'); return; }
    const w = $('win-' + id);
    if (away && w && id !== 'account' && w.querySelector(`[src^="${DASH}"],[href^="${DASH}"]`)) toast(AWAY);
    return openHere.apply(this, arguments);
  };

  // Is the dashboard there at all? Asked quietly once the page is up. While it is away the page says so, instead of
  // sending anybody to a page that never opens.
  const AWAY = 'The dashboard is away just now. Moving Pictures still works.';
  let away = false;
  const atDoor = document.createElement('div'); atDoor.id = 'cov-toasts'; atDoor.className = 'os-toast-stack'; document.body.append(atDoor);   // in front of the front door, which covers the desktop's own notes
  function toast(text) { const t = document.createElement('div'); t.className = 'os-toast'; t.setAttribute('role', 'status'); t.textContent = text; ($('lockScreen').classList.contains('unlocked') ? $('toastStack') : atDoor).append(t); requestAnimationFrame(() => t.classList.add('show')); setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 250); }, 5000); }
  async function lookAtDashboard() {
    const was = away; try { away = (await (await fetch(LAB + '/health?dashboard=1')).json()).dashboard === false; } catch { away = false; }   // the lab looks: a browser does not tell a page whether another site answered
    if (away !== was) drawAccount(); if (away) setTimeout(lookAtDashboard, 120000);
  }
  document.addEventListener('click', (e) => { if (away && e.target.closest && e.target.closest(`a[href^="${DASH}"]`)) { e.preventDefault(); e.stopPropagation(); toast(AWAY); } }, true);

  // The club's own sign-in, by Discord, through the same door as Moving Pictures and the Workbench: signing in at one
  // of them signs you in at all. The dashboard has a sign-in of its own, for what only it keeps.
  const DOOR = 'https://3dx-ai-relay.pathmoor.workers.dev', LAB = 'https://spades-workbench.pathmoor.workers.dev', KEY = 'spades.workbench.session';
  let who = null, note = '', unsure = 0, again = 0, held = '';
  const session = () => { try { return localStorage.getItem(KEY) || held; } catch { return held; } };
  const forget = () => { held = ''; try { localStorage.removeItem(KEY); } catch {} };
  const signIn = () => { location.href = DOOR + '/auth/discord?return_to=' + encodeURIComponent(location.origin + location.pathname); };
  async function signOut() { const s = session(); forget(); who = null; note = ''; drawAccount(); try { await fetch(DOOR + '/auth/logout', { method: 'POST', headers: { 'x-api-key': s } }); } catch {} }
  const make = (tag, set, ...inside) => { const n = Object.assign(document.createElement(tag), set || {}); n.append(...inside); return n; };
  const sign = (kind, cls) => make('i', { className: `${cls || 'fas'} ${kind}`, ariaHidden: 'true' });
  function drawAccount() {
    const box = document.querySelector('#win-account .os-window-body'); if (!box) return;
    const parts = [];
    if (who) {
      const left = (kind) => { const m = who.movies; if (!m) return 0; const p = m.presets.find((x) => x.id === 'movies:' + kind), t = m.today[kind] || { mine: 0, all: 0 }; return p ? Math.max(0, Math.min(p.each - t.mine, p.all - t.all)) : 0; };
      const count = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
      const me = make('div', { className: 'cov-me' }); if (who.avatar) me.append(make('img', { src: who.avatar, alt: '' })); me.append(make('div', null, make('b', { textContent: who.name }), make('span', { textContent: 'Signed in with Discord' }))); parts.push(me);
      parts.push(make('p', { className: 'text-white-50', textContent: !who.member ? 'Making films and pictures is for members of The Blacked Covenant.' : who.admin || !who.movies ? 'Make a film or a picture for the club.' : `${count(left('film'), 'film')} and ${count(left('picture'), 'picture')} left for you today.` }));
      const doors = make('div', { className: 'cov-doors' }); if (who.member) { const b = make('button', { type: 'button', className: 'btn btn-pink' }, sign('fa-clapperboard'), ' Moving Pictures'); b.onclick = () => window.openWindow('movies'); doors.append(b); } if (who.seat) doors.append(make('a', { className: 'btn btn-ghost', href: 'workbench/' }, sign('fa-palette'), ' Workbench'));
      const out = make('button', { type: 'button', className: 'btn btn-ghost' }, 'Sign out'); out.onclick = signOut; doors.append(out); parts.push(doors);
    } else {
      parts.push(make('p', { className: 'text-white-50', textContent: 'Sign in with Discord to make films and pictures with the club. It only tells us your Discord name and picture.' }));
      const b = make('button', { type: 'button', className: 'btn btn-pink', disabled: Boolean(unsure) }, sign('fa-discord', 'fab'), unsure ? ' Signing you in' : ' Log in with Discord'); b.onclick = signIn; parts.push(b);
    }
    const said = unsure ? 'Discord let you in, but the lab cannot check who you are just now. It keeps trying: no need to sign in again.' : note; if (said) parts.push(make('p', { className: 'cov-note', role: 'status', textContent: said }));
    parts.push(make('p', { className: 'cov-dash' }, ...(away ? ['The dashboard, with your tasks, your progress and your creator page, is away just now.'] : ['Your tasks, your progress and your creator page are on ', make('a', { href: DASH + '/login', textContent: 'the dashboard' }), ', which has a sign-in of its own.'])));
    box.replaceChildren(...parts);
    window.SBS_LOGGED_IN = Boolean(who); const door = document.querySelector('#startAccountBtn span'); if (door) door.textContent = who ? who.name : 'Log in';
    if (who) for (const b of document.querySelectorAll('.os-task-btn.needs-login[title="Account"]')) b.classList.remove('needs-login');
  }
  async function hello() {
    clearTimeout(again); if (!session()) { who = null; unsure = 0; return drawAccount(); }
    let r = null; try { r = await fetch(LAB + '/me', { headers: { 'x-session': session() } }); } catch {}
    if (r && r.ok) { who = await r.json().catch(() => null); unsure = 0; note = ''; }
    else if (r && r.status === 401) { forget(); who = null; unsure = 0; note = 'Your sign-in has run out. Log in again.'; }
    else if (!who) { unsure += 1; again = setTimeout(hello, Math.min(30000, 3000 * unsure)); }
    drawAccount(); return who;
  }
  document.head.append(make('style', { textContent: '#cov-toasts{z-index:3100}.cov-me{display:flex;align-items:center;gap:12px;margin-bottom:.8rem}.cov-me img{width:52px;height:52px;border-radius:50%;border:2px solid var(--sbs-pink)}.cov-me b{display:block;font-size:1.15rem}.cov-me span{color:rgba(255,255,255,.6);font-size:.85rem}.cov-doors{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:1rem}.cov-note{margin:.8rem 0 0;color:#ffd98a}.cov-dash{margin:1rem 0 0;font-size:.85rem;color:rgba(255,255,255,.6)}.cov-dash a{color:var(--sbs-pink)}' }));
  $('startAccountBtn').parentNode.addEventListener('click', (e) => { if (!who && e.target.closest('#startAccountBtn')) { e.preventDefault(); e.stopPropagation(); if (!unsure) signIn(); } }, true);
  { const on = $('events-body'); if (on) new MutationObserver(() => { const a = on.querySelector(`a[href="${DASH}/login"]`), p = on.querySelector('p'); if (a && p) { p.textContent = 'What is on is kept on the dashboard.'; a.textContent = 'Open the dashboard'; } }).observe(on, { childList: true }); }
  const back = location.hash.match(/session=(sess_[A-Za-z0-9_-]+)/), no = location.hash.match(/signin_error=([^&]*)/);
  if (back) { held = back[1]; try { localStorage.setItem(KEY, held); } catch {} }
  if (no) { try { note = decodeURIComponent(no[1]); } catch {} note = note || 'Discord did not let you in. Try again.'; }
  drawAccount();
  if (back || no) { history.replaceState(null, '', location.pathname + location.search); const inside = document.querySelector('[data-landing="desktop"]'); if (inside) inside.click(); window.openWindow('account'); }   // back where they pressed it
  hello(); window.addEventListener('storage', (e) => { if (e.key === KEY) hello(); });
  setTimeout(lookAtDashboard, 1500);

  // Rick's Lab
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const LINES = {
    hello: "Welcome to the lab! *burp* Touch anything you like. Except the green one. And the other green one.",
    any: ["Fascinating. *burp* I've written that down on a napkin and eaten the napkin.", "I ran that through the quantum toaster. It says yes, and also toast.", "In 9 out of 10 dimensions, that's a great idea. The tenth one is on fire. *burp*", "Bold hypothesis! I'll test it right after my nap. Science naps. *burp*"],
    web: "Built this whole site because somebody said \"website\" out loud. *burp* Be careful what you say near me.",
    name: "The Blacked Covenant. Democracy took its sweet time, but it got there by ONE vote. *burp* Slowest machine I've ever worked with, but it's got heart.",
    hi: "Hey hey! *burp* Goggles are on the left, snacks are on the right, and please don't mix them up.",
    press: ["You pressed it. Of COURSE you pressed it. *burp*", "Again?! That's the button that makes gravity nervous!", "Okay, now Tuesday's missing. Happy? *burp*", "Good news: the button works. Bad news: the button works."],
  };
  function say(text, me) { const p = document.createElement('p'); if (me) p.className = 'me'; p.textContent = (me ? 'you> ' : 'rick> ') + text; $('cov-log').append(p); $('cov-log').scrollTop = 1e6; }
  say(LINES.hello);
  $('cov-ask').onsubmit = (e) => {
    e.preventDefault(); const q = $('cov-q').value.trim(); if (!q) return; $('cov-q').value = ''; say(q, true);
    say(/website|site|html/i.test(q) ? LINES.web : /name|vote/i.test(q) ? LINES.name : /^(hi|hey|hello|yo)\b/i.test(q) ? LINES.hi : pick(LINES.any));
  };
  let presses = 0;
  $('cov-danger').onclick = () => { say(LINES.press[presses++ % LINES.press.length]); if (!calm) document.body.animate([{ filter: 'hue-rotate(0)' }, { filter: 'hue-rotate(360deg)' }], { duration: 1800, easing: 'ease-in-out' }); };

  // The member card: the crest, a photo of their own, their name, title and when they joined.
  const LOOKS = {
    gold: { bg: ['#0b090d', '#17101c'], metal: ['#fff3b0', '#f1c40f', '#a8780a'], ink: '#fff8e6', soft: '#c9bb92', glow: '#9b4de6' },
    amethyst: { bg: ['#1a0a2a', '#3a1660'], metal: ['#fff3b0', '#e6b53a', '#a8780a'], ink: '#fff8e6', soft: '#d8c4f0', glow: '#c08cff' },
    night: { bg: ['#05060a', '#141826'], metal: ['#ffffff', '#c9d1e0', '#7c8698'], ink: '#f2f5fa', soft: '#a9b2c3', glow: '#6c7cff' },
  };
  const crest = new Image(); crest.src = 'crest.png'; crest.onload = () => draw();
  let photo = null;
  const monthName = (v) => { const [y, m] = String(v || '').split('-').map(Number); return y && m ? new Date(y, m - 1, 1).toLocaleString('en-US', { month: 'long', year: 'numeric' }) : ''; };
  // A member number from the name and the date, so the same card always gets the same one.
  const numberOf = (s) => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.codePointAt(0), 16777619) >>> 0; return String(h % 10000).padStart(4, '0'); };
  function rounded(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function draw() {
    const c = $('cov-cv').getContext('2d'), L = LOOKS[$('cov-look').value] || LOOKS.gold;
    const name = $('cov-nm').value.trim() || 'Your name here', title = $('cov-tt').value.trim() || 'Member', since = monthName($('cov-since').value), motto = $('cov-mt').value.trim();
    const bg = c.createLinearGradient(0, 0, 1012, 638); bg.addColorStop(0, L.bg[0]); bg.addColorStop(1, L.bg[1]);
    const metal = c.createLinearGradient(0, 0, 1012, 638); L.metal.forEach((s, i) => metal.addColorStop(i / (L.metal.length - 1), s));
    c.clearRect(0, 0, 1012, 638); rounded(c, 0, 0, 1012, 638, 34); c.fillStyle = bg; c.fill();
    const glow = c.createRadialGradient(820, 140, 10, 820, 140, 420); glow.addColorStop(0, L.glow + '55'); glow.addColorStop(1, L.glow + '00'); c.fillStyle = glow; c.fillRect(0, 0, 1012, 638);
    c.strokeStyle = metal; c.lineWidth = 8; rounded(c, 18, 18, 976, 602, 24); c.stroke(); c.lineWidth = 1.5; rounded(c, 34, 34, 944, 570, 16); c.stroke();
    if (crest.complete && crest.naturalWidth) c.drawImage(crest, 52, 44, 104, 104);
    c.fillStyle = metal; c.font = 'bold 40px Georgia, serif'; c.textBaseline = 'alphabetic'; c.fillText(NAME.toUpperCase(), 172, 104, 780);
    c.fillStyle = L.soft; c.font = '20px "Segoe UI", sans-serif'; c.fillText('MEMBER CARD  ·  Nº ' + numberOf(name + '|' + since), 174, 136);
    const px = 60, py = 182, pw = 270, ph = 340;
    c.save(); rounded(c, px, py, pw, ph, 18); c.clip(); c.fillStyle = '#000'; c.fillRect(px, py, pw, ph);
    if (photo) { const s = Math.max(pw / photo.width, ph / photo.height), w = photo.width * s, h = photo.height * s; c.drawImage(photo, px + (pw - w) / 2, py + (ph - h) / 2, w, h); }
    else { c.fillStyle = metal; c.font = '220px Georgia, serif'; c.textAlign = 'center'; c.fillText('♠', px + pw / 2, py + ph / 2 + 80); c.textAlign = 'left'; }
    c.restore(); c.strokeStyle = metal; c.lineWidth = 4; rounded(c, px, py, pw, ph, 18); c.stroke();
    const tx = 370;
    c.fillStyle = L.ink; c.font = 'bold 62px Georgia, serif'; c.fillText(name, tx, 262, 590);
    c.fillStyle = metal; c.font = 'italic 34px Georgia, serif'; c.fillText(title, tx, 312, 590);
    c.fillStyle = metal; c.fillRect(tx, 340, 560, 2);
    c.fillStyle = L.soft; c.font = '20px "Segoe UI", sans-serif'; c.fillText('MEMBER SINCE', tx, 384);
    c.fillStyle = L.ink; c.font = '30px Georgia, serif'; c.fillText(since || '—', tx, 420, 560);
    if (motto) { c.fillStyle = L.soft; c.font = 'italic 26px Georgia, serif'; c.fillText('“' + motto + '”', tx, 480, 580); }
    c.fillStyle = L.soft; c.font = '17px Consolas, monospace'; c.fillText("Issued by Rick's Lab · valid wherever the Covenant gathers", tx, 560, 590);
  }
  ['cov-nm', 'cov-tt', 'cov-since', 'cov-mt'].forEach((id) => { $(id).oninput = draw; });
  $('cov-look').onchange = draw;
  $('cov-ph').onchange = () => {
    const f = $('cov-ph').files[0]; if (!f) return;
    const url = URL.createObjectURL(f), img = new Image();
    img.onload = () => { photo = img; draw(); }; img.onerror = () => { URL.revokeObjectURL(url); }; img.src = url;
  };
  $('cov-clearph').onclick = () => { photo = null; $('cov-ph').value = ''; draw(); };
  { const now = new Date(); $('cov-since').value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`; }
  $('cov-save').onclick = () => { draw(); const a = document.createElement('a'); a.download = ($('cov-nm').value.trim() || 'member').replace(/[^\w-]+/g, '-') + '-covenant-card.png'; a.href = $('cov-cv').toDataURL('image/png'); a.click(); };
  draw();

  // Spade Panic
  let timer = 0;
  $('cov-play').onclick = () => {
    clearInterval(timer); let score = 0; const end = Date.now() + 20000, arena = $('cov-arena'); $('cov-play').disabled = true;
    const spade = document.createElement('button'); spade.type = 'button'; spade.textContent = '♠'; spade.setAttribute('aria-label', 'Catch the spade');
    const move = () => { spade.style.left = Math.random() * (arena.clientWidth - 56) + 'px'; spade.style.top = Math.random() * (arena.clientHeight - 56) + 'px'; };
    const show = () => { $('cov-score').textContent = `Score: ${score} · ${Math.max(0, Math.ceil((end - Date.now()) / 1000))}s`; };
    spade.onclick = () => { score++; move(); show(); };
    arena.replaceChildren(spade); move(); show(); let n = 0;
    timer = setInterval(() => {
      if (Date.now() >= end) { clearInterval(timer); arena.replaceChildren(); $('cov-play').disabled = false; $('cov-score').textContent = `Final score: ${score}. ${score > 18 ? 'Are you even human?' : score > 8 ? 'The lab is impressed!' : 'The spades are laughing.'}`; return; }
      if (++n % 5 === 0) move(); show();
    }, 220);
  };
})();
