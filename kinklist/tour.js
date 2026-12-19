/* The Kink List's guided tour: a spotlight on each part of the page, in JARVIS's voice.
   Its steps and their words are in tour.json; scripts/bake_kinklist_voice.py bakes the voice from them.
   It starts by itself the first time, unless someone came to see a card they were sent. */
(function () {
  'use strict';
  var KEY = 'kc.tourDone';
  var root, hole, card, audio, steps = [], version = '', stepIdx = 0, active = false, muted = false;

  function $(s) { return root.querySelector(s); }
  function isDone() { try { return localStorage.getItem(KEY) === version; } catch (e) { return false; } }
  function markDone() { try { localStorage.setItem(KEY, version); } catch (e) { /* private window */ } }

  // the page has two of some things, one hidden at each width: the one you can see
  function targetOf(step) {
    var all = document.querySelectorAll(step.target);
    for (var i = 0; i < all.length; i++) {
      var r = all[i].getBoundingClientRect();
      if (r.width > 0 && r.height > 0) return all[i];
    }
    return null;
  }

  function build() {
    if (root) return;
    root = document.createElement('div');
    root.id = 'guided-tour';
    root.hidden = true;
    root.innerHTML =
      '<div class="tour-shade tour-shade-t"></div><div class="tour-shade tour-shade-r"></div>' +
      '<div class="tour-shade tour-shade-b"></div><div class="tour-shade tour-shade-l"></div>' +
      '<div class="tour-hole" aria-hidden="true"></div>' +
      '<div class="tour-card" role="dialog" aria-modal="true" aria-labelledby="tour-title" tabindex="0">' +
        '<div class="tour-card-head"><span class="tour-mark" aria-hidden="true">◈</span><span class="tour-voice">JARVIS</span>' +
        '<span class="tour-count"></span><button type="button" class="tour-mute" title="Mute voice" aria-label="Mute voice">🔊</button>' +
        '<button type="button" class="tour-skip" title="Skip tour (Esc)">Skip</button></div>' +
        '<h3 id="tour-title" class="tour-title"></h3><p class="tour-body"></p>' +
        '<div class="tour-wave" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div>' +
        '<div class="tour-actions"><button type="button" class="tour-back">Back</button><button type="button" class="tour-next">Next</button></div>' +
      '</div>';
    document.body.appendChild(root);
    hole = $('.tour-hole');
    card = $('.tour-card');
    audio = new Audio();
    audio.preload = 'auto';
    audio.addEventListener('ended', function () { root.classList.remove('speaking'); });
    audio.addEventListener('play', function () { root.classList.add('speaking'); });
    $('.tour-skip').addEventListener('click', function () { stop(true); });
    $('.tour-mute').addEventListener('click', function () {
      muted = !muted;
      audio.muted = muted;
      $('.tour-mute').textContent = muted ? '🔇' : '🔊';
      root.classList.toggle('speaking', !muted && !audio.paused);
    });
    $('.tour-back').addEventListener('click', function () { go(stepIdx - 1, -1); });
    $('.tour-next').addEventListener('click', function () { go(stepIdx + 1, 1); });
    root.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); stop(true); }
      else if (e.key === 'ArrowRight' || e.key === 'Enter') { if (e.target.tagName !== 'BUTTON' || e.key === 'ArrowRight') { e.preventDefault(); $('.tour-next').click(); } }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); $('.tour-back').click(); }
    });
  }

  function spotlight(el) {
    var pad = 8, r = el.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight;
    var x = Math.max(0, r.left - pad), y = Math.max(0, r.top - pad);
    var w = Math.min(W - x, r.width + pad * 2), h = Math.min(H - y, r.height + pad * 2);
    Object.assign(hole.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
    var shades = {
      t: { left: 0, top: 0, width: '100%', height: y + 'px' },
      l: { left: 0, top: y + 'px', width: x + 'px', height: h + 'px' },
      r: { left: (x + w) + 'px', top: y + 'px', width: Math.max(0, W - x - w) + 'px', height: h + 'px' },
      b: { left: 0, top: (y + h) + 'px', width: '100%', height: Math.max(0, H - y - h) + 'px' }
    };
    Object.keys(shades).forEach(function (k) { Object.assign($('.tour-shade-' + k).style, shades[k]); });
    placeCard({ left: x, top: y, right: x + w, bottom: y + h }, W, H);
  }

  // the card goes beside the spotlight where it fits (below, right, left, above), else inside it at the bottom
  function placeCard(r, W, H) {
    var gap = 14, m = 12, cw = card.offsetWidth, ch = card.offsetHeight;
    function cX(v) { return Math.min(Math.max(m, v), W - cw - m); }
    function cY(v) { return Math.min(Math.max(m, v), H - ch - m); }
    var cx = (r.left + r.right) / 2 - cw / 2, cy = (r.top + r.bottom) / 2 - ch / 2, x, y;
    if (H - r.bottom - gap >= ch + m) { x = cX(cx); y = r.bottom + gap; }
    else if (W - r.right - gap >= cw + m) { x = r.right + gap; y = cY(cy); }
    else if (r.left - gap >= cw + m) { x = r.left - gap - cw; y = cY(cy); }
    else if (r.top - gap >= ch + m) { x = cX(cx); y = r.top - gap - ch; }
    else { x = cX(cx); y = cY(Math.min(r.bottom, H) - ch - 24); }
    card.style.left = x + 'px';
    card.style.top = y + 'px';
  }

  function speak(step) {
    audio.pause();
    root.classList.remove('speaking');
    if (muted) return;
    audio.src = 'audio/' + step.id + '.mp3';
    audio.currentTime = 0;
    var p = audio.play();
    if (p && p.catch) p.catch(function () {     // (held back until the first click or key: then it speaks)
      function retry() {
        window.removeEventListener('pointerdown', retry, true);
        window.removeEventListener('keydown', retry, true);
        if (active && !muted && audio.paused) { var q = audio.play(); if (q && q.catch) q.catch(function () {}); }
      }
      window.addEventListener('pointerdown', retry, true);
      window.addEventListener('keydown', retry, true);
    });
  }

  // a part that isn't on the page at this size or sign-in is passed over, in the direction you were going
  function go(i, dir) {
    if (i < 0) return;
    if (i >= steps.length) { stop(true); return; }
    var step = steps[i], el = targetOf(step);
    if (!el) { go(i + (dir || 1), dir); return; }
    stepIdx = i;
    el.scrollIntoView({ block: 'center', inline: 'nearest' });
    $('.tour-title').textContent = step.title;
    $('.tour-body').textContent = step.body;
    $('.tour-count').textContent = (i + 1) + ' / ' + steps.length;
    $('.tour-back').disabled = i === 0;
    $('.tour-next').textContent = i >= steps.length - 1 ? 'Finish' : 'Next';
    spotlight(el);
    speak(step);
  }

  function relayout() {
    var el = active && targetOf(steps[stepIdx]);
    if (el) spotlight(el);
  }

  function stop(completed) {
    if (!active) return;
    active = false;
    audio.pause();
    root.hidden = true;
    root.classList.remove('speaking');
    window.removeEventListener('resize', relayout);
    window.removeEventListener('scroll', relayout, true);
    window.scrollTo(0, 0);
    if (completed) markDone();
  }

  function begin() {
    if (active) return;
    build();
    active = true;
    root.hidden = false;
    muted = false;
    audio.muted = false;
    $('.tour-mute').textContent = '🔊';
    window.addEventListener('resize', relayout);
    window.addEventListener('scroll', relayout, true);
    go(0, 1);
    card.focus({ preventScroll: true });
  }

  function load() {
    if (steps.length) return Promise.resolve();
    return fetch('tour.json').then(function (r) { return r.json(); }).then(function (j) { steps = j.steps; version = j.version; });
  }

  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'kc-tour-btn';
  btn.textContent = '◈ Tour';
  btn.title = 'JARVIS shows you round';
  btn.addEventListener('click', function () { load().then(begin); });
  document.body.appendChild(btn);

  // after the page has drawn itself
  if (!window.kcArrivedWithCard) {
    window.addEventListener('load', function () {
      setTimeout(function () { load().then(function () { if (!isDone()) begin(); }).catch(function () { /* no tour, no harm */ }); }, 700);
    });
  }
})();
