/*
 * SBS seasonal theme: Halloween, active for the whole of October (viewer's local date).
 * Loaded by base.html and splash.html. Injects its own styles + decorations so it
 * needs no other static files, and does nothing at all outside October.
 *
 * On the desktop (splash.html loads this with data-desktop="1") it also replaces the
 * site-default wallpaper with a drawn Halloween scene, re-skins the taskbar / start
 * menu / windows / icons, adds drifting ghosts and a countdown on the landing screen.
 * A member's own personal wallpaper is always left alone, and Settings -> Your
 * Background has a picker to switch the Halloween scene off in favour of the site
 * default (localStorage 'sbs_halloween_wallpaper' = 'off').
 *
 * The flying bats can be clicked for coins (POST /api/halloween/bat - the server
 * decides the reward; this file just shows the result).
 *
 *   ?halloween=1  preview it in any month      ?halloween=0  force it off
 *   The pumpkin button toggles it per browser (localStorage 'sbs_halloween').
 */
(function () {
    'use strict';

    var STORAGE_KEY = 'sbs_halloween';
    var PERSONAL_WALLPAPER_KEY = 'sbs_personal_wallpaper';
    var SCENE_KEY = 'sbs_halloween_wallpaper';
    var script = document.currentScript;
    var isDesktop = !!(script && script.getAttribute('data-desktop') === '1');
    var params = new URLSearchParams(window.location.search);
    var forced = params.get('halloween');
    var now = new Date();
    var isOctober = now.getMonth() === 9;
    if (!isOctober && forced !== '1') return;

    function storageGet(key) {
        try { return localStorage.getItem(key); } catch (e) { return null; }
    }
    function storageSet(key, value) {
        try { localStorage.setItem(key, value); } catch (e) { /* storage blocked */ }
    }

    var enabled = forced === '1' || (forced !== '0' && storageGet(STORAGE_KEY) !== 'off');
    var root = document.documentElement;
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ------------------------------------------------------------------ wallpaper
    // Drawn as SVG so there's no image to host. Seeded PRNG keeps the stars in the
    // same place on every load.
    function buildWallpaperSvg() {
        var seed = 1031;
        function rand() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }

        var stars = '';
        for (var i = 0; i < 110; i++) {
            var x = Math.round(rand() * 1920), y = Math.round(rand() * 620);
            var r = (rand() * 1.4 + 0.4).toFixed(2), o = (rand() * 0.6 + 0.3).toFixed(2);
            stars += '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#fff" opacity="' + o + '"/>';
        }

        function pumpkin(cx, cy, s) {
            return '<g transform="translate(' + cx + ' ' + cy + ') scale(' + s + ')">' +
                '<ellipse cx="0" cy="0" rx="120" ry="95" fill="url(#hwPumpkinGlow)"/>' +
                '<ellipse cx="-26" cy="8" rx="34" ry="40" fill="#e8620c"/>' +
                '<ellipse cx="26" cy="8" rx="34" ry="40" fill="#e8620c"/>' +
                '<ellipse cx="0" cy="8" rx="30" ry="43" fill="#ff7a1a"/>' +
                '<path d="M-3 -34 q2 -16 12 -22" stroke="#3b5d1c" stroke-width="7" fill="none" stroke-linecap="round"/>' +
                '<polygon points="-30,-6 -14,-6 -22,-22" fill="#ffe08a"/>' +
                '<polygon points="30,-6 14,-6 22,-22" fill="#ffe08a"/>' +
                '<path d="M-34 16 L-22 26 L-12 16 L0 28 L12 16 L22 26 L34 16 Q20 42 0 42 Q-20 42 -34 16 Z" fill="#ffe08a"/>' +
                '</g>';
        }
        function grave(x, y, w, h, tilt) {
            return '<g transform="translate(' + x + ' ' + y + ') rotate(' + tilt + ')">' +
                '<path d="M0 0 V' + (-h + w / 2) + ' A' + (w / 2) + ' ' + (w / 2) + ' 0 0 1 ' + w + ' ' + (-h + w / 2) +
                ' V0 Z" fill="#241a33" stroke="#3a2c4f" stroke-width="3"/>' +
                '<rect x="' + (w * 0.3) + '" y="' + (-h * 0.62) + '" width="' + (w * 0.4) + '" height="6" rx="3" fill="#3a2c4f"/>' +
                '<rect x="' + (w * 0.22) + '" y="' + (-h * 0.45) + '" width="' + (w * 0.56) + '" height="6" rx="3" fill="#3a2c4f"/>' +
                '</g>';
        }
        function bat(x, y, s) {
            return '<path transform="translate(' + x + ' ' + y + ') scale(' + s + ')" fill="#0b0612" ' +
                'd="M32 9 C29 5 27 4 25 6 C20 1 10 2 0 10 C7 9 11 12 12 17 C15 13 19 14 21 18 C23 14 26 13 28 15 ' +
                'C29 18 31 20 32 22 C33 20 35 18 36 15 C38 13 41 14 43 18 C45 14 49 13 52 17 C53 12 57 9 64 10 ' +
                'C54 2 44 1 39 6 C37 4 35 5 32 9 Z"/>';
        }

        var fence = '';
        for (var f = 0; f <= 1920; f += 34) {
            fence += '<path d="M' + f + ' 1000 V912 l6 -14 l6 14 V1000" fill="#05020a"/>';
        }

        return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">' +
            '<defs>' +
            '<linearGradient id="hwSky" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0" stop-color="#07021a"/><stop offset="0.45" stop-color="#22093f"/>' +
            '<stop offset="0.75" stop-color="#4b1640"/><stop offset="1" stop-color="#8a2f1c"/></linearGradient>' +
            '<radialGradient id="hwMoonGlow"><stop offset="0" stop-color="#ffe9b0" stop-opacity="0.55"/>' +
            '<stop offset="0.35" stop-color="#ffb35c" stop-opacity="0.18"/><stop offset="1" stop-color="#ff7a1a" stop-opacity="0"/></radialGradient>' +
            '<radialGradient id="hwPumpkinGlow"><stop offset="0" stop-color="#ffb347" stop-opacity="0.55"/>' +
            '<stop offset="1" stop-color="#ff7a1a" stop-opacity="0"/></radialGradient>' +
            '<filter id="hwBlur" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="22"/></filter>' +
            '</defs>' +
            '<rect width="1920" height="1080" fill="url(#hwSky)"/>' + stars +
            // moon
            '<circle cx="1460" cy="270" r="330" fill="url(#hwMoonGlow)"/>' +
            '<circle cx="1460" cy="270" r="128" fill="#fff1cf"/>' +
            '<circle cx="1418" cy="236" r="22" fill="#f1dcae" opacity="0.7"/>' +
            '<circle cx="1500" cy="300" r="30" fill="#f1dcae" opacity="0.6"/>' +
            '<circle cx="1474" cy="214" r="11" fill="#f1dcae" opacity="0.7"/>' +
            bat(1330, 190, 1.4) + bat(1530, 330, 1.0) + bat(1420, 120, 0.8) + bat(300, 210, 1.1) + bat(820, 140, 0.7) +
            // far hills
            '<path d="M0 760 Q240 640 520 700 T1060 690 T1560 720 T1920 680 V1080 H0 Z" fill="#1c0b30"/>' +
            // haunted house on the hill
            '<g fill="#0d0518">' +
            '<path d="M240 800 Q420 560 640 610 Q790 640 900 800 Z"/>' +
            '<rect x="430" y="470" width="190" height="170"/>' +
            '<polygon points="415,474 525,390 635,474"/>' +
            '<rect x="585" y="410" width="58" height="230"/>' +
            '<polygon points="576,414 614,330 652,414"/>' +
            '<rect x="372" y="540" width="70" height="100"/>' +
            '<polygon points="362,544 407,500 452,544"/>' +
            '<rect x="500" y="400" width="14" height="34"/>' +
            '</g>' +
            '<g fill="#ffb347">' +
            '<rect x="458" y="500" width="26" height="34" rx="2"/><rect x="560" y="500" width="26" height="34" rx="2" opacity="0.55"/>' +
            '<rect x="458" y="570" width="26" height="34" rx="2" opacity="0.7"/><rect x="510" y="580" width="30" height="60" rx="14"/>' +
            '<rect x="602" y="450" width="22" height="30" rx="2"/><circle cx="525" cy="446" r="11" opacity="0.8"/>' +
            '<rect x="394" y="568" width="24" height="30" rx="2" opacity="0.6"/>' +
            '</g>' +
            // mid ground + dead tree
            '<path d="M0 860 Q300 790 700 830 T1400 820 T1920 800 V1080 H0 Z" fill="#12061f"/>' +
            '<g stroke="#07030c" stroke-linecap="round" fill="none">' +
            '<path d="M1640 880 C1630 760 1650 690 1610 600" stroke-width="30"/>' +
            '<path d="M1622 650 C1580 610 1540 600 1500 560" stroke-width="14"/>' +
            '<path d="M1530 585 C1510 560 1515 535 1490 520" stroke-width="7"/>' +
            '<path d="M1618 610 C1640 560 1690 540 1720 490" stroke-width="13"/>' +
            '<path d="M1700 515 C1730 505 1750 480 1785 470" stroke-width="7"/>' +
            '<path d="M1640 740 C1690 720 1730 690 1770 690" stroke-width="12"/>' +
            '<path d="M1612 600 C1600 560 1612 530 1596 500" stroke-width="8"/>' +
            '</g>' +
            // fog
            '<g filter="url(#hwBlur)" fill="#d9c8ff" opacity="0.16">' +
            '<ellipse cx="420" cy="880" rx="520" ry="46"/><ellipse cx="1300" cy="900" rx="620" ry="52"/>' +
            '<ellipse cx="900" cy="760" rx="480" ry="34"/></g>' +
            // foreground: ground, fence, graves, pumpkins
            fence +
            '<path d="M0 960 Q480 920 960 950 T1920 940 V1080 H0 Z" fill="#05020a"/>' +
            grave(150, 985, 70, 105, -6) + grave(270, 975, 56, 84, 4) + grave(1180, 990, 66, 96, 5) + grave(1300, 982, 52, 76, -4) +
            '<g fill="#241a33" stroke="#3a2c4f" stroke-width="3"><rect x="1080" y="880" width="18" height="100"/><rect x="1056" y="904" width="66" height="18"/></g>' +
            pumpkin(470, 1000, 0.9) + pumpkin(620, 1018, 0.65) + pumpkin(1520, 1004, 0.85) + pumpkin(1790, 1016, 0.6) +
            '</svg>';
    }

    // ------------------------------------------------------------------ styles
    var WALLPAPER_URL = 'url("data:image/svg+xml;charset=utf-8,' + encodeURIComponent(buildWallpaperSvg()) + '")';
    var ON_DESKTOP_WALLPAPER = 'html.sbs-halloween.sbs-hw-desktop:not(.sbs-hw-has-personal):not(.sbs-hw-scene-off)';

    var css = [
        'html.sbs-halloween {',
        '  --sbs-pink: #ff7a1a;',
        '  --sbs-halloween-purple: #9b5cff;',
        '  --glass-border: rgba(255, 122, 26, 0.32);',
        '  --glass-border-strong: rgba(255, 122, 26, 0.45);',
        '}',
        /* Backgrounds: purple night sky with a pumpkin glow, unless someone set a wallpaper */
        'html.sbs-halloween body:not(.has-wallpaper),',
        'html.sbs-halloween.sbs-public body:not(.has-wallpaper) {',
        '  background: radial-gradient(ellipse at 50% 115%, rgba(255, 110, 20, 0.35) 0%, transparent 45%),',
        '              radial-gradient(ellipse at top, #2b0b45 0%, #0a0410 55%, #000 100%) !important;',
        '  background-attachment: fixed !important;',
        '}',
        /* Desktop wallpaper: the Halloween scene replaces the site default (image or video) */
        ON_DESKTOP_WALLPAPER + ' body {',
        '  background: linear-gradient(rgba(5, 0, 10, 0.05), rgba(5, 0, 10, 0.25)), ' + WALLPAPER_URL + ' center / cover no-repeat fixed !important;',
        '}',
        ON_DESKTOP_WALLPAPER + ' .sbs-wallpaper-video-layer { display: none !important; }',
        /* Accents */
        'html.sbs-halloween .btn-primary, html.sbs-halloween .btn-pink {',
        '  background: #ff7a1a !important; border-color: #ff7a1a !important; color: #120600 !important;',
        '}',
        'html.sbs-halloween .btn-primary:hover, html.sbs-halloween .btn-pink:hover { filter: brightness(1.1); }',
        'html.sbs-halloween .btn-outline-primary { color: #ff9a4d !important; border-color: #ff7a1a !important; }',
        'html.sbs-halloween .btn-outline-primary:hover { background: #ff7a1a !important; color: #120600 !important; }',
        'html.sbs-halloween .badge.bg-primary { background: #ff7a1a !important; color: #120600 !important; }',
        'html.sbs-halloween .text-primary, html.sbs-halloween a:not(.btn):not(.nav-link):not(.sbs-landing-option) { color: #ff9a4d; }',
        'html.sbs-halloween .card { border-color: rgba(255, 122, 26, 0.3) !important; }',
        /* Desktop shell */
        'html.sbs-halloween .os-taskbar {',
        '  background: linear-gradient(90deg, rgba(20, 6, 32, 0.9), rgba(40, 10, 30, 0.88), rgba(20, 6, 32, 0.9)) !important;',
        '  border-top: 1px solid rgba(255, 122, 26, 0.45); box-shadow: 0 -4px 24px rgba(255, 122, 26, 0.12);',
        '}',
        'html.sbs-halloween .os-start-btn i { display: none; }',
        'html.sbs-halloween .os-start-btn::after { content: "\\1F383"; font-size: 1.25rem; line-height: 1; }',
        'html.sbs-halloween .os-start-btn:hover, html.sbs-halloween .os-start-btn.active,',
        'html.sbs-halloween .os-tray-btn:hover, html.sbs-halloween .os-task-search-btn:hover {',
        '  background: rgba(255, 122, 26, 0.18) !important; border-color: rgba(255, 122, 26, 0.4) !important;',
        '}',
        'html.sbs-halloween .os-start-menu, html.sbs-halloween .os-ctx-menu, html.sbs-halloween .os-power-menu,',
        'html.sbs-halloween .os-volume-popover {',
        '  background: rgba(16, 5, 26, 0.95) !important; border-color: rgba(255, 122, 26, 0.4) !important;',
        '}',
        'html.sbs-halloween .os-start-tile:hover, html.sbs-halloween .os-ctx-item:hover { background: rgba(255, 122, 26, 0.18) !important; }',
        'html.sbs-halloween .os-window {',
        '  background: rgba(14, 4, 22, 0.88) !important; border-color: rgba(255, 122, 26, 0.45) !important;',
        '  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.6), 0 0 28px rgba(155, 92, 255, 0.18) !important;',
        '}',
        'html.sbs-halloween .os-window-titlebar {',
        '  background: linear-gradient(90deg, rgba(255, 122, 26, 0.16), rgba(155, 92, 255, 0.14));',
        '  border-bottom-color: rgba(255, 122, 26, 0.35) !important;',
        '}',
        'html.sbs-halloween #win-gba .os-window-titlebar { background: transparent; }',
        'html.sbs-halloween .os-icon-glyph { box-shadow: 0 4px 16px rgba(0, 0, 0, 0.45), 0 0 14px rgba(255, 122, 26, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.2) !important; }',
        'html.sbs-halloween .os-icon-featured .os-icon-glyph { border-color: rgba(255, 122, 26, 0.75) !important;',
        '  box-shadow: 0 6px 22px rgba(255, 122, 26, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.25) !important; }',
        'html.sbs-halloween .os-icon.selected { background: rgba(255, 122, 26, 0.14) !important; border-color: rgba(255, 122, 26, 0.4) !important; }',
        'html.sbs-halloween .os-icon-label { color: #ffe2c4 !important; }',
        'html.sbs-halloween .os-toast { border-color: rgba(255, 122, 26, 0.45) !important; }',
        /* Landing screen */
        'html.sbs-halloween .os-lock-screen { background: rgba(10, 2, 20, 0.45) !important; }',
        'html.sbs-halloween .sbs-landing-title {',
        '  text-shadow: 0 0 28px rgba(255, 122, 26, 0.8), 0 0 70px rgba(155, 92, 255, 0.45), 0 4px 18px rgba(0, 0, 0, 0.6);',
        '}',
        'html.sbs-halloween .sbs-landing-sub, html.sbs-halloween .os-lock-brand { color: #ff9a4d !important; }',
        'html.sbs-halloween .sbs-landing-option { border-color: rgba(255, 122, 26, 0.5); background: rgba(14, 4, 22, 0.6); }',
        'html.sbs-halloween .sbs-landing-option:hover { background: rgba(255, 122, 26, 0.22); }',
        'html.sbs-halloween .sbs-landing-option i { color: #ff9a4d; }',
        '.sbs-hw-countdown { margin: -0.6rem 0 1.4rem; color: #ffd0a6; font-weight: 600; letter-spacing: 0.04em; }',
        'html:not(.sbs-halloween) .sbs-hw-countdown { display: none; }',
        /* Decorations: never intercept clicks. On the desktop they sit behind open windows
           (z 500) so cobwebs never cover window controls; on other pages, behind content. */
        '.sbs-hw-layer { position: fixed; inset: 0; pointer-events: none; z-index: -1; overflow: hidden; }',
        'html.sbs-hw-desktop .sbs-hw-layer { z-index: 450; }',
        'html:not(.sbs-halloween) .sbs-hw-layer { display: none; }',
        '.sbs-hw-web { position: absolute; width: 150px; height: 150px; opacity: 0.35; }',
        '.sbs-hw-web.tl { top: 0; left: 0; }',
        '.sbs-hw-web.tr { top: 0; right: 0; transform: scaleX(-1); }',
        '/* Bats are catchable, so they get their own layer above page content (desktop: above',
        '   the icons but still behind open windows). Only the bat itself takes clicks. */',
        '.sbs-hw-bat-layer { position: fixed; inset: 0; pointer-events: none; z-index: 1000; overflow: hidden; }',
        'html.sbs-hw-desktop .sbs-hw-bat-layer { z-index: 455; }',
        'html:not(.sbs-halloween) .sbs-hw-bat-layer { display: none; }',
        '.sbs-hw-bat { position: absolute; left: -60px; width: 46px; height: 22px; opacity: 0.85;',
        '  box-sizing: content-box; padding: 10px; margin: -10px; pointer-events: auto; cursor: pointer;',
        '  animation: sbsHwFly linear infinite; }',
        '.sbs-hw-bat:hover svg { filter: drop-shadow(0 0 6px rgba(255, 160, 60, 0.9)); }',
        '.sbs-hw-bat.caught { pointer-events: none; animation-play-state: paused; }',
        '.sbs-hw-bat.caught svg { animation: sbsHwPoof 0.45s ease-out forwards; }',
        '@keyframes sbsHwPoof { to { transform: scale(1.8) rotate(25deg); opacity: 0; } }',
        '.sbs-hw-pop { position: fixed; z-index: 3100; pointer-events: none; transform: translate(-50%, -100%);',
        '  font-weight: 800; font-size: 1.05rem; color: #ffd27a; white-space: nowrap;',
        '  text-shadow: 0 0 10px rgba(255, 122, 26, 0.9), 0 2px 4px rgba(0, 0, 0, 0.8);',
        '  animation: sbsHwPopUp 1.6s ease-out forwards; }',
        '.sbs-hw-pop.muted { color: #f1e6ff; font-size: 0.85rem; font-weight: 600; max-width: 260px; white-space: normal; text-align: center;',
        '  background: rgba(14, 4, 22, 0.9); border: 1px solid rgba(255, 122, 26, 0.45); border-radius: 10px; padding: 0.4rem 0.6rem;',
        '  animation-duration: 3.2s; }',
        '@keyframes sbsHwPopUp { 0% { opacity: 0; margin-top: 0; } 12% { opacity: 1; } 75% { opacity: 1; } 100% { opacity: 0; margin-top: -46px; } }',
        '.sbs-hw-bat svg { width: 100%; height: 100%; animation: sbsHwFlap 0.35s ease-in-out infinite alternate; transform-origin: center; }',
        '@keyframes sbsHwFly {',
        '  0% { transform: translate(0, 0); }',
        '  25% { transform: translate(28vw, -4vh); }',
        '  50% { transform: translate(55vw, 3vh); }',
        '  75% { transform: translate(80vw, -3vh); }',
        '  100% { transform: translate(calc(100vw + 120px), 2vh); }',
        '}',
        '@keyframes sbsHwFlap { from { transform: scaleY(1); } to { transform: scaleY(0.45); } }',
        '.sbs-hw-ghost { position: absolute; width: 54px; opacity: 0.42; animation: sbsHwDrift ease-in-out infinite alternate; }',
        '.sbs-hw-ghost svg { width: 100%; height: auto; animation: sbsHwBob 3.2s ease-in-out infinite alternate; }',
        '@keyframes sbsHwDrift { from { transform: translateX(0); } to { transform: translateX(var(--hw-drift, 40vw)); } }',
        '@keyframes sbsHwBob { from { transform: translateY(0); } to { transform: translateY(-14px); } }',
        '.sbs-hw-toggle { position: fixed; left: 14px; bottom: 14px; z-index: 2900; pointer-events: auto;',
        '  width: 40px; height: 40px; border-radius: 50%; border: 1px solid rgba(255, 122, 26, 0.55);',
        '  background: rgba(10, 4, 16, 0.75); font-size: 1.25rem; line-height: 1; cursor: pointer;',
        '  display: flex; align-items: center; justify-content: center; transition: transform 0.15s ease; }',
        '.sbs-hw-toggle:hover { transform: scale(1.1); }',
        'html:not(.sbs-halloween) .sbs-hw-toggle { filter: grayscale(1); opacity: 0.55; }',
        '.os-taskbar-right .sbs-hw-toggle { position: static; width: 38px; height: 38px; border-radius: 8px;',
        '  border-color: transparent; background: transparent; font-size: 1.1rem; }',
        '.os-taskbar-right .sbs-hw-toggle:hover { transform: none; background: rgba(255, 122, 26, 0.18); border-color: rgba(255, 122, 26, 0.4); }',
        '.sbs-hw-picker { display: flex; gap: 0.4rem; flex-wrap: wrap; margin-bottom: 0.6rem; }',
        '.sbs-hw-picker button { flex: 1 1 140px; padding: 0.45rem 0.6rem; border-radius: 10px; font-size: 0.82rem; color: #fff;',
        '  background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.15); cursor: pointer; }',
        '.sbs-hw-picker button.active { background: rgba(255, 122, 26, 0.25); border-color: #ff7a1a; }',
        'html:not(.sbs-halloween) .sbs-hw-picker-wrap { display: none; }',
        '@media (prefers-reduced-motion: reduce) {',
        '  .sbs-hw-ghost { display: none; }',
        '  .sbs-hw-bat, .sbs-hw-bat svg { animation: none !important; }',
        '  .sbs-hw-bat.caught { visibility: hidden; }',
        '}',
        '@media (max-width: 640px) { .sbs-hw-web { width: 90px; height: 90px; } }'
    ].join('\n');

    var WEB_SVG = '<svg viewBox="0 0 150 150" fill="none" stroke="#e8dcff" stroke-width="1.1">' +
        '<path d="M0 0 L150 150 M0 0 L150 60 M0 0 L60 150 M0 0 L150 15 M0 0 L15 150"/>' +
        '<path d="M0 35 Q18 18 35 0 M0 70 Q36 36 70 0 M0 105 Q54 54 105 0 M0 140 Q72 72 140 0"/>' +
        '<circle cx="62" cy="58" r="2.5" fill="#e8dcff"/></svg>';
    var BAT_SVG = '<svg viewBox="0 0 64 30" fill="#0d0613" stroke="#ff7a1a" stroke-width="0.8">' +
        '<path d="M32 9 C29 5 27 4 25 6 C20 1 10 2 0 10 C7 9 11 12 12 17 C15 13 19 14 21 18 ' +
        'C23 14 26 13 28 15 C29 18 31 20 32 22 C33 20 35 18 36 15 C38 13 41 14 43 18 C45 14 49 13 52 17 ' +
        'C53 12 57 9 64 10 C54 2 44 1 39 6 C37 4 35 5 32 9 Z"/></svg>';
    var GHOST_SVG = '<svg viewBox="0 0 60 72">' +
        '<path d="M30 2 C14 2 4 14 4 30 V66 L12 59 L20 66 L30 58 L40 66 L48 59 L56 66 V30 C56 14 46 2 30 2 Z" fill="#f4eeff"/>' +
        '<ellipse cx="21" cy="28" rx="5" ry="7" fill="#1a0b2e"/><ellipse cx="39" cy="28" rx="5" ry="7" fill="#1a0b2e"/>' +
        '<ellipse cx="30" cy="44" rx="6" ry="4" fill="#1a0b2e"/></svg>';

    function addStyles() {
        var style = document.createElement('style');
        style.id = 'sbs-halloween-styles';
        style.textContent = css;
        document.head.appendChild(style);
    }

    function syncPersonalWallpaperFlag() {
        root.classList.toggle('sbs-hw-has-personal', !!storageGet(PERSONAL_WALLPAPER_KEY));
        root.classList.toggle('sbs-hw-scene-off', storageGet(SCENE_KEY) === 'off');
    }

    // Settings -> Your Background: Halloween scene vs. the site's normal wallpaper.
    // (A personal wallpaper set below it still wins over both.)
    function addWallpaperPicker() {
        var mount = document.getElementById('seasonalWallpaperPicker');
        if (!mount) return;
        mount.className = 'sbs-hw-picker-wrap';
        mount.innerHTML = '<div class="sbs-hw-picker">' +
            '<button type="button" data-scene="on">\uD83C\uDF83 Halloween scene</button>' +
            '<button type="button" data-scene="off">\uD83D\uDDBC\uFE0F Site wallpaper</button>' +
            '</div>';
        var buttons = mount.querySelectorAll('[data-scene]');
        function sync() {
            var off = storageGet(SCENE_KEY) === 'off';
            buttons.forEach(function (b) { b.classList.toggle('active', (b.dataset.scene === 'off') === off); });
        }
        buttons.forEach(function (b) {
            b.addEventListener('click', function () {
                storageSet(SCENE_KEY, b.dataset.scene);
                syncPersonalWallpaperFlag();
                sync();
            });
        });
        sync();
    }

    function addDecorations() {
        var layer = document.createElement('div');
        layer.className = 'sbs-hw-layer';
        layer.setAttribute('aria-hidden', 'true');
        layer.innerHTML = '<div class="sbs-hw-web tl">' + WEB_SVG + '</div>' +
            '<div class="sbs-hw-web tr">' + WEB_SVG + '</div>';

        var narrow = window.innerWidth < 640;
        var batLayer = document.createElement('div');
        batLayer.className = 'sbs-hw-bat-layer';
        var bats = narrow ? 2 : 4;
        for (var i = 0; i < bats; i++) {
            var bat = document.createElement('div');
            bat.className = 'sbs-hw-bat';
            bat.setAttribute('role', 'button');
            bat.setAttribute('aria-label', 'Catch the bat for coins');
            bat.innerHTML = BAT_SVG;
            bat.style.top = (8 + Math.random() * 45) + 'vh';
            if (reduceMotion) bat.style.left = (10 + Math.random() * 75) + 'vw';  // perched, not flying
            bat.style.animationDuration = (16 + Math.random() * 14) + 's';
            bat.style.animationDelay = (-Math.random() * 20) + 's';
            var scale = 0.75 + Math.random() * 0.6;
            bat.style.width = (46 * scale) + 'px';
            bat.style.height = (22 * scale) + 'px';
            bat.addEventListener('click', catchBat);
            batLayer.appendChild(bat);
        }

        if (!reduceMotion) {
            if (isDesktop) {
                var ghosts = narrow ? 1 : 2;
                for (var g = 0; g < ghosts; g++) {
                    var ghost = document.createElement('div');
                    ghost.className = 'sbs-hw-ghost';
                    ghost.innerHTML = GHOST_SVG;
                    ghost.style.left = (10 + g * 45 + Math.random() * 10) + 'vw';
                    ghost.style.top = (35 + Math.random() * 30) + 'vh';
                    ghost.style.setProperty('--hw-drift', ((g % 2 ? -1 : 1) * (18 + Math.random() * 18)) + 'vw');
                    ghost.style.animationDuration = (14 + Math.random() * 10) + 's';
                    ghost.style.animationDelay = (-Math.random() * 10) + 's';
                    layer.appendChild(ghost);
                }
            }
        }
        document.body.appendChild(layer);
        document.body.appendChild(batLayer);

        if (isDesktop) addLandingCountdown();
        if (isDesktop) watchPersonalWallpaper();
        if (isDesktop) addWallpaperPicker();
        addToggle();
    }

    function addLandingCountdown() {
        var lock = document.getElementById('lockScreen');
        var title = lock && lock.querySelector('.sbs-landing-sub');
        if (!title) return;
        var halloween = new Date(now.getFullYear(), 9, 31);
        var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        var days = Math.round((halloween - today) / 86400000);
        var text;
        if (days === 0) text = '🎃 Happy Halloween! 🎃';
        else if (days === 1) text = '🎃 Halloween is tomorrow';
        else if (days > 1) text = '🎃 ' + days + ' nights until Halloween';
        else return;
        var el = document.createElement('div');
        el.className = 'sbs-hw-countdown';
        el.textContent = text;
        title.insertAdjacentElement('afterend', el);
    }

    // The Settings app sets/clears a personal wallpaper without reloading; keep the
    // Halloween wallpaper out of the way of anyone who picks their own.
    function watchPersonalWallpaper() {
        ['applyPersonalWallpaper', 'clearPersonalWallpaper'].forEach(function (name) {
            var original = window[name];
            if (typeof original !== 'function') return;
            window[name] = function () {
                var result = original.apply(this, arguments);
                syncPersonalWallpaperFlag();
                return result;
            };
        });
    }

    function showPop(x, y, text, muted) {
        var pop = document.createElement('div');
        pop.className = 'sbs-hw-pop' + (muted ? ' muted' : '');
        pop.textContent = text;
        pop.style.left = Math.max(20, Math.min(window.innerWidth - 20, x)) + 'px';
        pop.style.top = Math.max(40, y) + 'px';
        document.body.appendChild(pop);
        setTimeout(function () { pop.remove(); }, muted ? 3300 : 1700);
    }

    var catching = false;
    function catchBat(event) {
        event.preventDefault();
        event.stopPropagation();
        if (catching) return;
        catching = true;
        var bat = event.currentTarget;
        var x = event.clientX, y = event.clientY;
        fetch('/api/halloween/bat', {
            method: 'POST', credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' }, body: '{}'
        })
            .then(function (res) { return res.json().catch(function () { return {}; }); })
            .then(function (data) {
                if (data && data.success) {
                    showPop(x, y, '+' + data.reward + ' coins \uD83E\uDD87');
                    bat.classList.add('caught');
                    // It flutters off and comes back a moment later
                    setTimeout(function () { bat.classList.remove('caught'); }, 2500);
                } else {
                    showPop(x, y, (data && data.error) || 'The bat got away!', true);
                }
            })
            .catch(function () { showPop(x, y, 'The bat got away!', true); })
            .then(function () { catching = false; });
    }

    function addToggle() {
        var toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.className = 'sbs-hw-toggle';
        toggle.textContent = '🎃';  // jack-o'-lantern
        function syncLabel() {
            var on = root.classList.contains('sbs-halloween');
            toggle.title = on ? 'Turn off Halloween theme' : 'Turn on Halloween theme';
            toggle.setAttribute('aria-label', toggle.title);
        }
        toggle.addEventListener('click', function () {
            var on = !root.classList.contains('sbs-halloween');
            root.classList.toggle('sbs-halloween', on);
            storageSet(STORAGE_KEY, on ? 'on' : 'off');
            syncLabel();
        });
        syncLabel();
        var tray = document.querySelector('.os-taskbar-right');
        if (tray) tray.insertBefore(toggle, tray.firstChild);
        else document.body.appendChild(toggle);
    }

    // Classes + styles go on immediately (this script loads in <head>) so there's no
    // flash of the normal theme or wallpaper first; decorations need <body>.
    if (enabled) root.classList.add('sbs-halloween');
    if (isDesktop) {
        root.classList.add('sbs-hw-desktop');
        syncPersonalWallpaperFlag();
    }
    addStyles();
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', addDecorations);
    } else {
        addDecorations();
    }
})();
