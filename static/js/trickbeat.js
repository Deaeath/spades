/*
 * Trick-or-Treat Beat - SBS Edition
 *
 * An original homage to Cartoon Network's 2004 Flash game "Trick or Treat Beat!":
 * a top-down trick-or-treating maze game. Walk the neighborhood, collect enough
 * candy to open the exit, knock on doors for more, and swap costumes at the floating
 * tokens to get past obstacles:
 *
 *   Skeleton     opens locked gates          Frankenstein  smashes boulders + trash cans
 *   Gill-Man     swims through water         Vampire       flies over trees + tombstones as a bat
 *   Witch        turns ghosts into frogs     (ghosts otherwise spook you and steal candy)
 *
 * 100 worlds x 4 levels (the first 5 worlds hand-tuned). Maps are generated from a fixed seed per stage, so
 * every stage is the same every time, and every stage is checked solvable by solve()
 * (each zone holds the token for the obstacle leading out of it, so you can never
 * soft-lock going forward). No Cartoon Network characters or art - everything here is
 * drawn with canvas primitives.
 *
 * Online by default: every logged-in player on the same level shares it, synced ~8/s
 * against handlers/trickbeat_world.py (the server referees first-claim on candy, coins
 * and tokens - which respawn - keeps gates/rocks/frogs open for everyone, and pays real
 * coins on a clear). 100 worlds x 4 levels.
 *
 * Costume tokens work like the original: a power lasts until you take another token,
 * but the token that gave it is gone for good - plan the order you take them in, or
 * restart (R). Tokens are personal (each player has their own set) so one player can't
 * use up another's. Each zone holds the token for its way out plus any treasure room's
 * token, so a correct order always exists.
 *
 * Loaded by splash.html; mounts into #trickbeatRoot when the desktop window opens.
 * Pure parts (generateStage / solve) are exported for node so the stage set can be
 * verified offline.
 */
(function (global) {
    'use strict';

    var TILE = 32, COLS = 24, ROWS = 16;
    var W = TILE * COLS, H = TILE * ROWS;

    // ------------------------------------------------------------------ data
    var COSTUMES = {
        kid:      { name: 'Trick-or-Treater', short: 'Kid', color: '#f59e0b', hint: '' },
        skeleton: { name: 'Skeleton', short: 'Skeleton', color: '#e5e7eb', hint: 'Opens locked gates' },
        frank:    { name: 'Frankenstein', short: 'Frank', color: '#4ade80', hint: 'Smashes boulders and trash cans' },
        gill:     { name: 'Gill-Man', short: 'Gill-Man', color: '#22d3ee', hint: 'Swims through water' },
        vampire:  { name: 'Vampire', short: 'Vampire', color: '#ef4444', hint: 'Flies over trees and tombstones as a bat' },
        witch:    { name: 'Witch', short: 'Witch', color: '#a855f7', hint: 'Turns ghosts into frogs' }
    };
    var TOKEN_COSTUME = { '1': 'skeleton', '2': 'frank', '3': 'gill', '4': 'vampire', '5': 'witch' };
    var BARRIER_TOKEN = { gate: '1', smash: '2', water: '3', trees: '4', ghosts: '5' };

    var NEIGHBORHOODS = [
        { name: 'Pumpkin Patch Lane', blurb: 'A quiet street of porch lights and jack-o\'-lanterns. Some yards are locked up tight - a Skeleton can rattle those gates open.',
          grass: '#2d5a27', grass2: '#336630', wall: 'hedge', deco: 'p', sky: '#1a0b2e', newCostume: 'skeleton' },
        { name: 'Graveyard Grove', blurb: 'Rocks, trash cans and the restless dead. Frankenstein can smash a path through - and watch out for wandering ghosts.',
          grass: '#2a3d2a', grass2: '#2f452f', wall: 'stone', deco: 't', sky: '#0f0a1e', newCostume: 'frank' },
        { name: 'Bayou Boulevard', blurb: 'Half the neighborhood is under swamp water. Only the Gill-Man can swim it.',
          grass: '#24452f', grass2: '#284d34', wall: 'hedge', deco: 'p', sky: '#081a1e', newCostume: 'gill' },
        { name: 'Cliffside Heights', blurb: 'Thick dead woods and crooked tombstones. Become a Vampire and flap right over them.',
          grass: '#3a3328', grass2: '#40392c', wall: 'rock', deco: 't', sky: '#1e0a0a', newCostume: 'vampire' },
        { name: 'Haunted Hollow', blurb: 'The ghosts here won\'t budge. Good thing a Witch can turn them into frogs.',
          grass: '#2b2238', grass2: '#30263f', wall: 'stone', deco: 't', sky: '#0a0614', newCostume: 'witch' }
    ];

    // barriers: obstacle lines between zones (left to right); pockets: small walled
    // treasure rooms opened with that costume; ghosts: wandering ghosts.
    var STAGES = [
        { n: 0, barriers: [], pockets: [], ghosts: 0 },
        { n: 0, barriers: ['gate'], pockets: [], ghosts: 0 },
        { n: 0, barriers: ['gate', 'gate'], pockets: ['gate'], ghosts: 0 },
        { n: 0, barriers: ['gate', 'gate', 'gate'], pockets: ['gate'], ghosts: 0 },
        { n: 1, barriers: ['smash'], pockets: [], ghosts: 1 },
        { n: 1, barriers: ['gate', 'smash'], pockets: ['smash'], ghosts: 1 },
        { n: 1, barriers: ['smash', 'gate'], pockets: ['gate'], ghosts: 2 },
        { n: 1, barriers: ['smash', 'gate', 'smash'], pockets: ['smash', 'gate'], ghosts: 2 },
        { n: 2, barriers: ['water'], pockets: [], ghosts: 1 },
        { n: 2, barriers: ['water', 'smash'], pockets: ['water'], ghosts: 2 },
        { n: 2, barriers: ['gate', 'water'], pockets: ['smash'], ghosts: 2 },
        { n: 2, barriers: ['water', 'gate', 'water'], pockets: ['water', 'smash'], ghosts: 3 },
        { n: 3, barriers: ['trees'], pockets: [], ghosts: 2 },
        { n: 3, barriers: ['trees', 'water'], pockets: ['trees'], ghosts: 2 },
        { n: 3, barriers: ['smash', 'trees'], pockets: ['water'], ghosts: 3 },
        { n: 3, barriers: ['trees', 'gate', 'trees'], pockets: ['trees', 'smash'], ghosts: 3 },
        { n: 4, barriers: ['ghosts'], pockets: [], ghosts: 2 },
        { n: 4, barriers: ['ghosts', 'trees'], pockets: ['ghosts'], ghosts: 3 },
        { n: 4, barriers: ['water', 'ghosts', 'smash'], pockets: ['trees'], ghosts: 3 },
        { n: 4, barriers: ['gate', 'ghosts', 'water', 'trees'], pockets: ['ghosts', 'smash'], ghosts: 4 }
    ];

    // Worlds 6-100: every costume is known by now, so each level mixes obstacle types,
    // with more zones, treasure rooms and ghosts as the worlds go on. Seeded, so level
    // N is always the same level for everyone.
    var WORLD_COUNT = 100, LEVELS_PER_WORLD = 4;
    (function () {
        var TYPES = ['gate', 'smash', 'water', 'trees', 'ghosts'];
        for (var i = STAGES.length; i < WORLD_COUNT * LEVELS_PER_WORLD; i++) {
            var rng = mulberry32(9001 + i * 31);
            var w = Math.floor(i / 4), s = i % 4, tier = Math.min(1, (w - 5) / 90);
            var nb = [1 + (rng() < tier ? 1 : 0), 2, 2 + (rng() < 0.3 + tier * 0.5 ? 1 : 0), 3 + (rng() < tier ? 1 : 0)][s];
            var barriers = [], last = null;
            while (barriers.length < nb) {
                var t = TYPES[Math.floor(rng() * TYPES.length)];
                if (t === last && rng() < 0.7) continue;
                barriers.push(t); last = t;
            }
            var pockets = [];
            var np = Math.min(2, Math.floor(s / 2 + rng() * (1 + tier * 1.5)));
            for (var k = 0; k < np; k++) pockets.push(TYPES[Math.floor(rng() * TYPES.length)]);
            STAGES.push({ n: w % 5, barriers: barriers, pockets: pockets, ghosts: Math.min(7, 1 + Math.floor(s / 2) + Math.floor(tier * 4 + rng())) });
        }
    })();

    var WORLD_ADJ = ['Moonlit', 'Foggy', 'Crooked', 'Whispering', 'Shadowy', 'Howling', 'Cobweb', 'Ghoulish', 'Midnight', 'Rattling',
                     'Creaking', 'Murky', 'Wicked', 'Grim', 'Hollow', 'Spooky', 'Eerie', 'Batty', 'Lantern', 'Bone-Chill'];
    var WORLD_NOUN = [['Lane', 'Patch', 'Court', 'Way'], ['Grove', 'Cemetery', 'Churchyard', 'Crypts'],
                      ['Boulevard', 'Bayou', 'Marsh', 'Swamp'], ['Heights', 'Cliffs', 'Woods', 'Ridge'], ['Hollow', 'Manor', 'Glen', 'Vale']];
    function worldName(w) {
        if (w < NEIGHBORHOODS.length) return NEIGHBORHOODS[w].name;
        var theme = w % 5, cycle = Math.floor(w / 5);
        return WORLD_ADJ[(cycle * 7 + theme * 3) % WORLD_ADJ.length] + ' ' + WORLD_NOUN[theme][cycle % 4];
    }
    function levelLabel(i) { return (Math.floor(i / 4) + 1) + '-' + (i % 4 + 1); }

    var NPC_LINES = [
        'Nice costume! Did you make it in Arts & Crafts 101?',
        'The Dean gives out full-size bars. Allegedly.',
        'I came as a sorority girl. Nobody can tell.',
        'Rumor has it the ghosts are just pledges in sheets.',
        'Psst - tokens don\'t vanish. Swap back any time.',
        'Knock on every door. Some porches are stingy, some are loaded.',
        'I\'ve been dared to stay in the graveyard till midnight. It\'s 8:15.',
        'Candy now, regret at the 8am lecture later.',
        'If a ghost touches you, it swipes some of your candy. Rude.',
        'This neighborhood gives out raisins. I\'m filing a complaint.',
        'My frat bro went as a Vampire and flew straight into a tree.',
        'Coin boxes are worth a whole dollar. That\'s like... a dollar!'
    ];
    var TRICK_LINES = [
        'A hand pops out of the mail slot... and it\'s holding a toothbrush. TRICK!',
        'Nobody home - just a recording of evil laughter. TRICK!',
        'They hand you a single raisin. That counts as a trick.',
        'Silly string! You\'re fine, just sticky. TRICK!',
        'A skeleton on the porch says "No candy, only calcium." TRICK!'
    ];
    var TREAT_LINES = [
        'Treat! A handful of fun-size bars.', 'Treat! They insist you take three.',
        'Treat! "Ooh, scary costume!" - +3 candy.', 'Treat! Full-size?! No... but close.',
        'Treat! The porch bowl was unguarded.'
    ];

    // ------------------------------------------------------------------ rng
    function mulberry32(seed) {
        return function () {
            seed |= 0; seed = seed + 0x6D2B79F5 | 0;
            var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
            t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
            return ((t ^ t >>> 14) >>> 0) / 4294967296;
        };
    }
    function randInt(rng, a, b) { return a + Math.floor(rng() * (b - a + 1)); }
    function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }

    // ------------------------------------------------------------------ tiles
    // Plain walker can stand on these.
    var FLOOR = { '.': 1, 'c': 1, '$': 1, 'U': 1, '1': 1, '2': 1, '3': 1, '4': 1, '5': 1, 'S': 1, 'X': 1 };
    function walkable(ch, costume, opened, key) {
        if (FLOOR[ch]) return true;
        if (ch === '~') return costume === 'gill';
        if (ch === 'T' || ch === 't' || ch === 'p') return costume === 'vampire';
        if (ch === 'G' || ch === 'B' || ch === 'g' || ch === 'O') return !!opened[key];
        return false;
    }
    function opens(ch, costume) {
        return (ch === 'G' && costume === 'skeleton') ||
               ((ch === 'B' || ch === 'g') && costume === 'frank') ||
               (ch === 'O' && costume === 'witch');
    }

    // ------------------------------------------------------------------ generator
    // Some seeds can't fit everything; try the next one until the solver is happy.
    // Attempt 0 is the original seed, so the first 20 levels are unchanged.
    function generateStage(index) {
        var st = null;
        for (var attempt = 0; attempt < 30; attempt++) {
            st = generateStageAttempt(index, attempt);
            var r = solve(st);
            if (r.exitReachable && r.candy >= st.quota) return st;
        }
        return st;
    }

    function generateStageAttempt(index, attempt) {
        var def = STAGES[index];
        var w = Math.floor(index / 4);
        var hood = Object.assign({}, NEIGHBORHOODS[def.n], { name: worldName(w), world: w });
        var rng = mulberry32(0x5B5 + index * 7919 + attempt * 104729);
        var grid = [], y, x;
        for (y = 0; y < ROWS; y++) {
            grid.push([]);
            for (x = 0; x < COLS; x++) grid[y].push((x === 0 || y === 0 || x === COLS - 1 || y === ROWS - 1) ? '#' : '.');
        }
        var reserved = {};          // tiles that must stay walkable floor
        var pocketTiles = {};       // interior of pockets (excluded from zone connectivity)
        function k(x, y) { return x + ',' + y; }

        // --- zones + barrier columns
        var widths = def.barriers.map(function (b) { return b === 'water' ? 2 : 1; });
        var inner = COLS - 2 - widths.reduce(function (a, b) { return a + b; }, 0);
        var zoneCount = def.barriers.length + 1;
        var zones = [], cursor = 1;
        for (var z = 0; z < zoneCount; z++) {
            var zw = Math.floor(inner / zoneCount) + (z < inner % zoneCount ? 1 : 0);
            zones.push({ x0: cursor, x1: cursor + zw - 1 });
            cursor += zw;
            if (z < def.barriers.length) {
                var type = def.barriers[z], bw = widths[z];
                zones[z].barrier = { type: type, x0: cursor, x1: cursor + bw - 1 };
                for (var bx = cursor; bx < cursor + bw; bx++) {
                    for (y = 1; y < ROWS - 1; y++) {
                        grid[y][bx] = type === 'water' ? '~' : type === 'trees' ? 'T' : '#';
                    }
                }
                if (type === 'gate' || type === 'smash' || type === 'ghosts') {
                    var gaps = type === 'smash' ? 2 : 1, used = [];
                    for (var gi = 0; gi < gaps; gi++) {
                        var gy;
                        do { gy = randInt(rng, 2, ROWS - 3); } while (used.some(function (u) { return Math.abs(u - gy) < 3; }));
                        used.push(gy);
                        grid[gy][cursor] = type === 'gate' ? 'G' : type === 'ghosts' ? 'O' : (rng() < 0.5 ? 'B' : 'g');
                        reserved[k(cursor - 1, gy)] = 1; reserved[k(cursor + 1, gy)] = 1;
                    }
                } else {
                    // water/trees: keep the banks walkable along a few rows
                    for (y = 2; y < ROWS - 2; y += 4) { reserved[k(cursor - 1, y)] = 1; reserved[k(cursor + bw, y)] = 1; }
                }
                cursor += bw;
            }
        }

        function inZone(z, x) { return x >= zones[z].x0 && x <= zones[z].x1; }
        function zoneFree(z) {
            var out = [];
            for (var yy = 1; yy < ROWS - 1; yy++) for (var xx = zones[z].x0; xx <= zones[z].x1; xx++) {
                if (grid[yy][xx] === '.' && !reserved[k(xx, yy)] && !pocketTiles[k(xx, yy)]) out.push([xx, yy]);
            }
            return out;
        }
        // Every non-pocket walkable tile in the zone must stay connected to each other.
        function zoneConnected(z) {
            var tiles = [], seen = {}, xx, yy;
            for (yy = 1; yy < ROWS - 1; yy++) for (xx = zones[z].x0; xx <= zones[z].x1; xx++) {
                if (FLOOR[grid[yy][xx]] && !pocketTiles[k(xx, yy)]) tiles.push([xx, yy]);
            }
            if (!tiles.length) return true;
            var q = [tiles[0]]; seen[k(tiles[0][0], tiles[0][1])] = 1;
            var count = 0;
            while (q.length) {
                var c = q.shift(); count++;
                [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
                    var nx = c[0] + d[0], ny = c[1] + d[1], nk = k(nx, ny);
                    if (!seen[nk] && inZone(z, nx) && FLOOR[grid[ny][nx]] && !pocketTiles[nk]) { seen[nk] = 1; q.push([nx, ny]); }
                });
            }
            if (count !== tiles.length) return false;
            for (var rk in reserved) {
                var p = rk.split(','), rx = +p[0], ry = +p[1];
                if (inZone(z, rx) && !FLOOR[grid[ry][rx]]) return false;
            }
            return true;
        }
        function tryPlace(z, cells) {
            for (var i = 0; i < cells.length; i++) {
                var c = cells[i];
                if (!inZone(z, c[0]) || c[1] < 1 || c[1] > ROWS - 2) return false;
                if (grid[c[1]][c[0]] !== '.' || reserved[k(c[0], c[1])] || pocketTiles[k(c[0], c[1])]) return false;
            }
            var prev = cells.map(function (c) { return grid[c[1]][c[0]]; });
            cells.forEach(function (c) { grid[c[1]][c[0]] = c[2]; });
            if (zoneConnected(z)) return true;
            cells.forEach(function (c, i) { grid[c[1]][c[0]] = prev[i]; });
            return false;
        }

        // --- start + exit
        var sy = randInt(rng, 2, ROWS - 3);
        grid[sy][1] = 'S'; reserved[k(2, sy)] = 1;
        var last = zones[zoneCount - 1];
        var ey = randInt(rng, 2, ROWS - 3);
        grid[ey][COLS - 2] = 'X'; reserved[k(COLS - 3, ey)] = 1;

        // --- pockets (5x4 outer, 3x2 interior), each in a zone with its token
        var houses = [], pocketList = [];
        def.pockets.forEach(function (ptype, pi) {
            // preferred zone first, then any other zone that has room
            var preferred = zoneCount > 1 ? 1 + (pi % (zoneCount - 1)) : 0;
            var order = [preferred];
            for (var oz = zoneCount - 1; oz >= 0; oz--) if (oz !== preferred) order.push(oz);
            var placedPocket = false;
            order.forEach(function (z) { if (!placedPocket) placedPocket = placePocket(z, ptype); });
        });
        function placePocket(z, ptype) {
            for (var attempt = 0; attempt < 80; attempt++) {
                var px = randInt(rng, zones[z].x0, zones[z].x1 - 4), py = randInt(rng, 1, ROWS - 5);
                var cells = [], okp = true, xx, yy;
                for (yy = py; yy < py + 4 && okp; yy++) for (xx = px; xx < px + 5; xx++) {
                    if (!inZone(z, xx) || grid[yy][xx] !== '.' || reserved[k(xx, yy)]) { okp = false; break; }
                }
                if (!okp) continue;
                // entrance on the bottom or top edge middle
                var top = py > ROWS / 2;
                var ex = px + 2, eyy = top ? py : py + 3;
                var ringCh = ptype === 'water' ? '~' : ptype === 'trees' ? 'T' : '#';
                for (yy = py; yy < py + 4; yy++) for (xx = px; xx < px + 5; xx++) {
                    var edge = yy === py || yy === py + 3 || xx === px || xx === px + 4;
                    if (edge) {
                        var ch = ringCh;
                        if (xx === ex && yy === eyy && (ptype === 'gate' || ptype === 'smash' || ptype === 'ghosts')) {
                            ch = ptype === 'gate' ? 'G' : ptype === 'ghosts' ? 'O' : 'B';
                        }
                        cells.push([xx, yy, ch]);
                    } else {
                        pocketTiles[k(xx, yy)] = 1;
                    }
                }
                var outside = top ? [ex, py - 1] : [ex, py + 4];
                if (outside[1] < 1 || outside[1] > ROWS - 2 || grid[outside[1]][outside[0]] !== '.') {
                    for (yy = py + 1; yy < py + 3; yy++) for (xx = px + 1; xx < px + 4; xx++) delete pocketTiles[k(xx, yy)];
                    continue;
                }
                reserved[k(outside[0], outside[1])] = 1;
                if (!tryPlace(z, cells)) {
                    delete reserved[k(outside[0], outside[1])];
                    for (yy = py + 1; yy < py + 3; yy++) for (xx = px + 1; xx < px + 4; xx++) delete pocketTiles[k(xx, yy)];
                    continue;
                }
                // treasure inside
                var interior = [];
                for (yy = py + 1; yy < py + 3; yy++) for (xx = px + 1; xx < px + 4; xx++) interior.push([xx, yy]);
                interior.forEach(function (c, i) { grid[c[1]][c[0]] = i === 4 ? 'U' : (i % 2 === 0 ? 'c' : '$'); });
                pocketList.push({ z: z, type: ptype });
                return true;
            }
            return false;
        }

        // --- tokens: zone z holds the token for its outgoing barrier + its pockets
        function placeToken(z, ch) {
            for (var attempt = 0; attempt < 200; attempt++) {
                var free = zoneFree(z);
                if (!free.length) break;
                var c = pick(rng, free);
                grid[c[1]][c[0]] = ch;
                reserved[k(c[0], c[1])] = 1;
                return true;
            }
            return false;
        }
        zones.forEach(function (zone, z) {
            var needed = {};
            if (zone.barrier) needed[BARRIER_TOKEN[zone.barrier.type]] = 1;
            pocketList.forEach(function (p) { if (p.z === z) needed[BARRIER_TOKEN[p.type]] = 1; });
            Object.keys(needed).forEach(function (ch) { placeToken(z, ch); });
        });

        // --- houses (3x2 + door below centre) and decoration, connectivity-checked
        zones.forEach(function (zone, z) {
            var width = zone.x1 - zone.x0 + 1;
            var wanted = Math.max(1, Math.min(3, Math.floor(width / 4)));
            for (var attempt = 0, placed = 0; attempt < 60 && placed < wanted; attempt++) {
                var hx = randInt(rng, zone.x0, zone.x1 - 2), hy = randInt(rng, 1, ROWS - 4);
                var door = rng() < 0.22 ? 'd' : 'D';
                var cells = [[hx, hy, 'h'], [hx + 1, hy, 'h'], [hx + 2, hy, 'h'], [hx, hy + 1, 'h'], [hx + 1, hy + 1, door], [hx + 2, hy + 1, 'h']];
                if (hy + 2 > ROWS - 2 || grid[hy + 2][hx + 1] !== '.') continue;
                reserved[k(hx + 1, hy + 2)] = 1;
                if (tryPlace(z, cells)) { houses.push({ x: hx, y: hy, door: door }); placed++; }
                else delete reserved[k(hx + 1, hy + 2)];
            }
            // hedges / fences
            var segs = Math.floor(width * 0.9);
            for (var s = 0; s < segs; s++) {
                var len = randInt(rng, 2, 4), horiz = rng() < 0.5;
                var sx = randInt(rng, zone.x0, zone.x1), syy = randInt(rng, 1, ROWS - 2), seg = [];
                for (var i = 0; i < len; i++) seg.push([sx + (horiz ? i : 0), syy + (horiz ? 0 : i), '#']);
                tryPlace(z, seg);
            }
            // pumpkins / tombstones - obstacles a bat can fly over
            for (var d = 0; d < Math.floor(width / 2); d++) {
                var dc = pick(rng, zoneFree(z) || [[0, 0]]);
                if (dc) tryPlace(z, [[dc[0], dc[1], hood.deco]]);
            }
        });

        // --- NPC
        var npcZone = randInt(rng, 0, zoneCount - 1), npcSpot = pick(rng, zoneFree(npcZone));
        var npc = null;
        if (npcSpot && tryPlace(npcZone, [[npcSpot[0], npcSpot[1], 'N']])) npc = { x: npcSpot[0], y: npcSpot[1], line: pick(rng, NPC_LINES) };

        // --- candy, coins, coin box
        zones.forEach(function (zone, z) {
            var free = zoneFree(z);
            var candies = Math.min(free.length, 5 + Math.floor((zone.x1 - zone.x0 + 1) * 0.9));
            for (var i = 0; i < candies; i++) {
                var idx = Math.floor(rng() * free.length);
                var c = free.splice(idx, 1)[0];
                if (c) grid[c[1]][c[0]] = 'c';
            }
            for (var j = 0; j < 2 && free.length; j++) {
                var c2 = free.splice(Math.floor(rng() * free.length), 1)[0];
                grid[c2[1]][c2[0]] = '$';
            }
        });
        if (!def.pockets.length) {
            var fz = pick(rng, zoneFree(zoneCount - 1));
            if (fz) grid[fz[1]][fz[0]] = 'U';
        }

        // --- wandering ghosts (not in the start zone when there's a choice)
        var ghosts = [];
        for (var g = 0; g < def.ghosts; g++) {
            var gz = zoneCount > 1 ? 1 + (g % (zoneCount - 1)) : 0;
            var spots = zoneFree(gz).filter(function (c) { return Math.abs(c[0] - 1) + Math.abs(c[1] - sy) > 6; });
            var gs = pick(rng, spots);
            if (gs) ghosts.push({ x: gs[0], y: gs[1], zone: gz });
        }

        // --- totals + quota
        var candyTotal = 0, moneyTotal = 0;
        for (y = 0; y < ROWS; y++) for (x = 0; x < COLS; x++) {
            var t = grid[y][x];
            if (t === 'c') candyTotal++;
            else if (t === '$') moneyTotal += 25;
            else if (t === 'U') moneyTotal += 100;
        }
        houses.forEach(function (h) { if (h.door === 'D') candyTotal += 3; });
        var quota = Math.max(5, Math.round(candyTotal * Math.min(0.85, 0.55 + index * 0.016)));

        return {
            index: index, def: def, hood: hood,
            grid: grid.map(function (r) { return r.join(''); }),
            zones: zones, houses: houses, npc: npc, ghosts: ghosts,
            start: { x: 1, y: sy }, exit: { x: COLS - 2, y: ey },
            candyTotal: candyTotal, moneyTotal: moneyTotal, quota: quota,
            parSeconds: 40 + zoneCount * 25 + def.pockets.length * 10
        };
    }

    // ------------------------------------------------------------------ solver
    // Monotone fixed point: opening a gate/boulder/ghost never hurts, so BFS over
    // (x, y, costume) and re-run whenever something new can be opened.
    function solve(stage) {
        var g = stage.grid.map(function (r) { return r.split(''); });
        var opened = {}, visited, changed = true, rounds = 0;
        while (changed && rounds++ < 50) {
            changed = false;
            visited = {};
            var q = [[stage.start.x, stage.start.y, 'kid']];
            visited[stage.start.x + ',' + stage.start.y + ',kid'] = 1;
            while (q.length) {
                var s = q.shift(), x = s[0], y = s[1], costume = s[2];
                var here = g[y][x];
                if (TOKEN_COSTUME[here] && TOKEN_COSTUME[here] !== costume) {
                    var nk0 = x + ',' + y + ',' + TOKEN_COSTUME[here];
                    if (!visited[nk0]) { visited[nk0] = 1; q.push([x, y, TOKEN_COSTUME[here]]); }
                    continue;
                }
                [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
                    var nx = x + d[0], ny = y + d[1];
                    if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) return;
                    var ch = g[ny][nx], key = nx + ',' + ny;
                    if (!opened[key] && opens(ch, costume)) { opened[key] = 1; changed = true; }
                    if (walkable(ch, costume, opened, key)) {
                        var nk = key + ',' + costume;
                        if (!visited[nk]) { visited[nk] = 1; q.push([nx, ny, costume]); }
                    }
                });
            }
        }
        var tiles = {};
        Object.keys(visited).forEach(function (v) { var p = v.split(','); tiles[p[0] + ',' + p[1]] = 1; });
        var candy = 0, money = 0;
        for (var y2 = 0; y2 < ROWS; y2++) for (var x2 = 0; x2 < COLS; x2++) {
            if (!tiles[x2 + ',' + y2]) continue;
            var c = g[y2][x2];
            if (c === 'c') candy++; else if (c === '$') money += 25; else if (c === 'U') money += 100;
        }
        stage.houses.forEach(function (h) { if (h.door === 'D' && tiles[(h.x + 1) + ',' + (h.y + 2)]) candy += 3; });
        return {
            exitReachable: !!tiles[stage.exit.x + ',' + stage.exit.y],
            candy: candy, money: money, allCandy: candy === stage.candyTotal, allMoney: money === stage.moneyTotal
        };
    }

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = { generateStage: generateStage, solve: solve, STAGES: STAGES, NEIGHBORHOODS: NEIGHBORHOODS, worldName: worldName };
        return;
    }

    // ================================================================== browser game
    var SAVE_KEY = 'sbs_trickbeat_save';
    function loadSave() {
        try { return JSON.parse(localStorage.getItem(SAVE_KEY)) || {}; } catch (e) { return {}; }
    }
    function writeSave(s) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch (e) { /* blocked */ } }

    // ------------------------------------------------------------------ audio
    var Audio = (function () {
        var ctx = null, master = null, musicGain = null, musicTimer = null, step = 0;
        var muted = false;
        try { muted = localStorage.getItem('sbs_trickbeat_muted') === '1'; } catch (e) { /* blocked */ }
        function ensure() {
            if (ctx) return true;
            var AC = global.AudioContext || global.webkitAudioContext;
            if (!AC) return false;
            ctx = new AC();
            master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ctx.destination);
            musicGain = ctx.createGain(); musicGain.gain.value = 0.35; musicGain.connect(master);
            return true;
        }
        function tone(freq, dur, type, vol, when, dest) {
            if (!ensure()) return;
            var t = ctx.currentTime + (when || 0);
            var o = ctx.createOscillator(), g = ctx.createGain();
            o.type = type || 'square'; o.frequency.setValueAtTime(freq, t);
            g.gain.setValueAtTime(vol || 0.12, t);
            g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
            o.connect(g); g.connect(dest || master); o.start(t); o.stop(t + dur + 0.02);
        }
        function noise(dur, vol, when) {
            if (!ensure()) return;
            var t = ctx.currentTime + (when || 0);
            var buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate), data = buf.getChannelData(0);
            for (var i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
            var src = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter();
            f.type = 'highpass'; f.frequency.value = 6000;
            src.buffer = buf; g.gain.value = vol;
            src.connect(f); f.connect(g); g.connect(musicGain); src.start(t);
        }
        // a little spooky beat: minor bassline + hats + a wandering lead
        var BASS = [55, 55, 65.4, 55, 49, 49, 58.3, 61.7];
        var LEAD = [220, 0, 261.6, 0, 246.9, 220, 0, 196, 220, 0, 293.7, 261.6, 0, 246.9, 0, 0];
        function tick() {
            if (!ctx) return;
            var s = step++ % 16;
            if (s % 2 === 0) tone(BASS[(s / 2) % 8], 0.32, 'triangle', 0.22, 0, musicGain);
            noise(0.04, s % 4 === 2 ? 0.18 : 0.07);
            if (LEAD[s]) tone(LEAD[s], 0.22, 'square', 0.035, 0, musicGain);
        }
        return {
            unlock: function () { if (ensure() && ctx.state === 'suspended') ctx.resume(); },
            pickup: function () { tone(988, 0.07, 'square', 0.1); tone(1319, 0.09, 'square', 0.08, 0.06); },
            coin: function () { tone(1568, 0.06, 'square', 0.08); tone(2093, 0.12, 'square', 0.07, 0.05); },
            door: function () { tone(523, 0.12, 'triangle', 0.15); tone(392, 0.18, 'triangle', 0.15, 0.13); },
            treat: function () { [523, 659, 784].forEach(function (f, i) { tone(f, 0.1, 'square', 0.08, 0.25 + i * 0.07); }); },
            trick: function () { tone(311, 0.3, 'sawtooth', 0.07, 0.25); tone(233, 0.4, 'sawtooth', 0.07, 0.45); },
            token: function () { for (var i = 0; i < 6; i++) tone(400 + i * 120, 0.06, 'sine', 0.08, i * 0.03); },
            smash: function () { noise(0.25, 0.4); tone(90, 0.25, 'sawtooth', 0.15); },
            gate: function () { tone(180, 0.08, 'square', 0.1); tone(140, 0.2, 'square', 0.1, 0.08); },
            frog: function () { tone(300, 0.08, 'square', 0.1); tone(180, 0.12, 'square', 0.1, 0.09); },
            spook: function () { for (var i = 0; i < 5; i++) tone(700 - i * 110, 0.12, 'sawtooth', 0.07, i * 0.07); },
            bump: function () { tone(110, 0.06, 'square', 0.06); },
            clear: function () { [523, 659, 784, 1047, 784, 1047].forEach(function (f, i) { tone(f, 0.14, 'square', 0.09, i * 0.1); }); },
            startMusic: function () {
                if (!ensure() || musicTimer) return;
                musicTimer = setInterval(tick, 190);
            },
            stopMusic: function () { if (musicTimer) { clearInterval(musicTimer); musicTimer = null; } },
            isMuted: function () { return muted; },
            toggleMute: function () {
                muted = !muted;
                try { localStorage.setItem('sbs_trickbeat_muted', muted ? '1' : '0'); } catch (e) { /* blocked */ }
                if (master) master.gain.value = muted ? 0 : 0.5;
                return muted;
            }
        };
    })();

    // ------------------------------------------------------------------ drawing helpers
    // Chunky cartoon pixel style: every shape gets a dark outline, characters are
    // big-headed, the world is drawn y-sorted so things overlap properly.
    var INK = '#120a18';
    var PIXEL_FONT = "'Press Start 2P', 'Courier New', monospace";
    var GROUND = [
        { base: '#2e5468', dark: '#264759', light: '#3b6a80' },   // Pumpkin Patch Lane - blue night lawn
        { base: '#2b3348', dark: '#232a3c', light: '#384260' },   // Graveyard Grove
        { base: '#24515a', dark: '#1d434b', light: '#2f6672' },   // Bayou Boulevard
        { base: '#3d3542', dark: '#322b37', light: '#4d4454' },   // Cliffside Heights
        { base: '#2a2440', dark: '#221d35', light: '#383057' }    // Haunted Hollow
    ];
    var DARKNESS = [0.38, 0.48, 0.45, 0.55, 0.62];

    function shade(hex, amt) {
        var n = parseInt(hex.slice(1), 16);
        var r = Math.max(0, Math.min(255, (n >> 16) + amt)), g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt)), b = Math.max(0, Math.min(255, (n & 255) + amt));
        return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
    }
    function hash(x, y, s) { return (((x * 73856093) ^ (y * 19349663) ^ ((s || 0) * 83492791)) >>> 0); }
    function rect(c, x, y, w, h, color) { c.fillStyle = color; c.fillRect(x, y, w, h); }
    function blob(c, x, y, r, fill, line) {
        c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
        c.fillStyle = fill; c.fill();
        if (line !== false) { c.lineWidth = 2; c.strokeStyle = line || INK; c.stroke(); }
    }
    function ell(c, x, y, rx, ry, fill, line) {
        c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
        c.fillStyle = fill; c.fill();
        if (line) { c.lineWidth = 2; c.strokeStyle = line; c.stroke(); }
    }
    function roundRect(c, x, y, w, h, r, fill, line, lw) {
        c.beginPath();
        c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
        c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
        if (fill) { c.fillStyle = fill; c.fill(); }
        if (line) { c.lineWidth = lw || 2; c.strokeStyle = line; c.stroke(); }
    }
    function shadow(c, x, y, rx) { ell(c, x, y, rx, rx * 0.38, 'rgba(0,0,0,0.35)'); }

    function drawGround(c, n, x, y) {
        var pal = GROUND[n], px = x * TILE, py = y * TILE, h = hash(x, y, n);
        rect(c, px, py, TILE, TILE, pal.base);
        for (var i = 0; i < 7; i++) {
            var v = h >> (i * 4);
            c.fillStyle = i % 3 === 0 ? pal.light : pal.dark;
            c.fillRect(px + (v % 31), py + ((v >> 3) % 31), i % 3 === 0 ? 2 : 1, i % 3 === 0 ? 1 : 2);
        }
    }
    function drawWater(c, x, y, t, grid) {
        var px = x * TILE, py = y * TILE;
        rect(c, px, py, TILE, TILE, '#1b5f8f');
        var w = Math.sin(t * 2 + x * 0.8 + y * 0.5) * 3;
        c.fillStyle = '#2a7ab0';
        c.fillRect(px + 3 + w, py + 8, 10, 2); c.fillRect(px + 17 - w, py + 20, 11, 2);
        c.fillStyle = 'rgba(200,235,255,0.55)';
        c.fillRect(px + 6 + w, py + 7, 4, 1); c.fillRect(px + 20 - w, py + 19, 4, 1);
        // foam where water meets land
        c.fillStyle = 'rgba(220,240,255,0.5)';
        if (y > 0 && grid[y - 1][x] !== '~') c.fillRect(px, py, TILE, 2);
        if (x > 0 && grid[y][x - 1] !== '~') c.fillRect(px, py, 2, TILE);
        if (x < COLS - 1 && grid[y][x + 1] !== '~') c.fillRect(px + TILE - 2, py, 2, TILE);
    }
    function drawBush(c, x, y) {
        var px = x * TILE + 16, py = y * TILE + 14, h = hash(x, y);
        var base = ['#2f6b45', '#2b6340', '#33724a'][h % 3];
        blob(c, px, py + 2, 17, shade(base, -18));
        blob(c, px - 6, py - 3, 10, base, false); blob(c, px + 6, py - 2, 10, base, false); blob(c, px, py - 8, 9, base, false);
        blob(c, px - 7, py - 7, 4, shade(base, 28), false); blob(c, px + 5, py - 11, 3, shade(base, 36), false);
        c.lineWidth = 2; c.strokeStyle = INK; c.beginPath(); c.arc(px, py + 2, 17, 0, Math.PI * 2); c.stroke();
        c.fillStyle = shade(base, -40);
        c.beginPath(); c.arc(px, py + 2, 15, 0.15 * Math.PI, 0.85 * Math.PI); c.fill();
    }
    function drawStone(c, x, y, warm) {
        var px = x * TILE, py = y * TILE, h = hash(x, y);
        var base = warm ? '#7a6550' : '#7d7c8c';
        roundRect(c, px + 1, py + 4, 18, 16, 6, base, INK);
        roundRect(c, px + 13, py + 10, 18, 18, 7, shade(base, -10), INK);
        roundRect(c, px + 3, py + 18, 14, 12, 5, shade(base, -18), INK);
        c.fillStyle = shade(base, 30);
        c.fillRect(px + 5, py + 7, 6, 2); c.fillRect(px + 17, py + 13, 6, 2);
        if (h % 2) { c.fillStyle = '#4a7a3a'; c.fillRect(px + 22, py + 26, 4, 2); }
    }
    function drawTree(c, x, y, spooky, t) {
        var px = x * TILE + 16, py = y * TILE;
        shadow(c, px, py + 29, 11);
        if (spooky) {
            c.lineCap = 'round';
            c.strokeStyle = INK; c.lineWidth = 8; c.beginPath(); c.moveTo(px, py + 30); c.lineTo(px - 1, py + 8); c.stroke();
            c.strokeStyle = '#3a2618'; c.lineWidth = 5; c.beginPath(); c.moveTo(px, py + 30); c.lineTo(px - 1, py + 8); c.stroke();
            var sway = Math.sin(t * 1.5 + x) * 1.5;
            [[-1, 12, -13, 0 + sway], [-1, 9, 12, -4 - sway], [-1, 17, 13, 10], [-1, 20, -12, 14]].forEach(function (b) {
                c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(px + b[0], py + b[1]); c.lineTo(px + b[2], py + b[3]); c.stroke();
                c.strokeStyle = '#3a2618'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(px + b[0], py + b[1]); c.lineTo(px + b[2], py + b[3]); c.stroke();
            });
        } else {
            roundRect(c, px - 4, py + 18, 8, 12, 2, '#5a3a22', INK);
            blob(c, px, py + 10, 15, '#1f5a3a');
            blob(c, px - 5, py + 6, 7, '#2a7048', false); blob(c, px + 6, py + 4, 5, '#2f7a50', false);
            blob(c, px - 6, py + 3, 2.5, '#4a9a6a', false);
        }
    }
    function drawTomb(c, x, y) {
        var px = x * TILE, py = y * TILE;
        shadow(c, px + 16, py + 29, 10);
        c.beginPath(); c.moveTo(px + 7, py + 29); c.lineTo(px + 7, py + 12); c.arc(px + 16, py + 12, 9, Math.PI, 0); c.lineTo(px + 25, py + 29); c.closePath();
        c.fillStyle = '#8d8a9c'; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke();
        rect(c, px + 10, py + 9, 4, 18, '#a6a3b5');
        rect(c, px + 12, py + 15, 9, 2, '#5d5a6c'); rect(c, px + 11, py + 20, 11, 2, '#5d5a6c');
    }
    function drawJackOLantern(c, cx, cy, s, t, lit) {
        shadow(c, cx, cy + 9 * s, 10 * s);
        ell(c, cx - 6 * s, cy, 7 * s, 9 * s, '#d4570a', INK);
        ell(c, cx + 6 * s, cy, 7 * s, 9 * s, '#d4570a', INK);
        ell(c, cx, cy, 7 * s, 10 * s, '#f07a1a', INK);
        roundRect(c, cx - 1.5 * s, cy - 14 * s, 3 * s, 5 * s, 1, '#3f6b1f', INK, 1.5);
        if (lit) {
            var f = 0.75 + Math.sin(t * 9 + cx) * 0.25;
            c.fillStyle = 'rgba(255,' + Math.floor(200 + 40 * f) + ',90,1)';
            c.beginPath(); c.moveTo(cx - 8 * s, cy - 1 * s); c.lineTo(cx - 3 * s, cy - 1 * s); c.lineTo(cx - 5.5 * s, cy - 6 * s); c.fill();
            c.beginPath(); c.moveTo(cx + 8 * s, cy - 1 * s); c.lineTo(cx + 3 * s, cy - 1 * s); c.lineTo(cx + 5.5 * s, cy - 6 * s); c.fill();
            c.beginPath(); c.moveTo(cx - 7 * s, cy + 3 * s); c.lineTo(cx - 4 * s, cy + 6 * s); c.lineTo(cx - 1 * s, cy + 3.5 * s);
            c.lineTo(cx + 1 * s, cy + 6.5 * s); c.lineTo(cx + 4 * s, cy + 3.5 * s); c.lineTo(cx + 7 * s, cy + 3 * s); c.lineTo(cx + 4 * s, cy + 8 * s); c.lineTo(cx - 4 * s, cy + 8 * s); c.closePath(); c.fill();
        }
    }
    function drawHouse(c, h, visited, t) {
        var px = h.x * TILE, py = h.y * TILE;
        // roof
        c.beginPath(); c.moveTo(px - 4, py + 14); c.lineTo(px + 48, py - 22); c.lineTo(px + 100, py + 14); c.closePath();
        c.fillStyle = '#2b2140'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = INK; c.stroke();
        c.strokeStyle = '#3d3058'; c.lineWidth = 1;
        for (var r = 0; r < 4; r++) { c.beginPath(); c.moveTo(px + 8 + r * 4, py + 8 - r * 7); c.lineTo(px + 88 - r * 4, py + 8 - r * 7); c.stroke(); }
        roundRect(c, px + 68, py - 16, 10, 18, 1, '#3a2c50', INK);
        // walls
        roundRect(c, px + 2, py + 12, 92, 50, 2, '#5c4a6e', INK, 2.5);
        c.fillStyle = '#4e3e60';
        for (var b = 0; b < 6; b++) c.fillRect(px + 4, py + 18 + b * 7, 88, 1);
        // windows
        var lit = !visited;
        [[10, 22], [70, 22]].forEach(function (w) {
            roundRect(c, px + w[0], py + w[1], 16, 14, 2, lit ? '#ffd36b' : '#2b2238', INK);
            rect(c, px + w[0] + 7, py + w[1] + 1, 2, 12, '#5c4a6e'); rect(c, px + w[0] + 1, py + w[1] + 6, 14, 2, '#5c4a6e');
            if (lit) { c.fillStyle = 'rgba(255,211,107,0.18)'; c.fillRect(px + w[0] - 4, py + w[1] + 14, 24, 10); }
        });
        // porch + railing
        rect(c, px + 2, py + 50, 92, 12, '#4a3a2c');
        c.fillStyle = '#8a7660';
        for (var s = 0; s < 12; s++) if (s < 4 || s > 7) c.fillRect(px + 5 + s * 8, py + 44, 2, 12);
        rect(c, px + 3, py + 43, 34, 2, '#a08a72'); rect(c, px + 59, py + 43, 34, 2, '#a08a72');
        // door + steps
        roundRect(c, px + 38, py + 30, 20, 30, 3, visited ? '#2a1a24' : '#7a3b1e', INK);
        blob(c, px + 53, py + 46, 1.5, '#ffd36b', false);
        rect(c, px + 34, py + 60, 28, 3, '#6b5a48'); rect(c, px + 36, py + 63, 24, 2, '#57493a');
        if (!visited) {
            blob(c, px + 48, py + 26, 3, h.door === 'D' ? '#fff3b0' : '#c4b5fd', false);
            drawJackOLantern(c, px + 26, py + 58, 0.6, t, true);
            drawJackOLantern(c, px + 70, py + 58, 0.6, t, true);
        }
    }
    function drawGate(c, x, y) {
        var px = x * TILE, py = y * TILE;
        rect(c, px - 1, py + 6, TILE + 2, 4, INK); rect(c, px - 1, py + 24, TILE + 2, 4, INK);
        rect(c, px, py + 7, TILE, 2, '#5a5a6a'); rect(c, px, py + 25, TILE, 2, '#5a5a6a');
        for (var i = 0; i < 5; i++) {
            rect(c, px + 2 + i * 6, py, 4, 32, INK); rect(c, px + 3 + i * 6, py + 1, 2, 30, '#6a6a7c');
            c.fillStyle = INK; c.beginPath(); c.moveTo(px + 1 + i * 6, py + 2); c.lineTo(px + 4 + i * 6, py - 3); c.lineTo(px + 7 + i * 6, py + 2); c.fill();
        }
        roundRect(c, px + 10, py + 12, 12, 11, 2, '#e3b52c', INK);
        rect(c, px + 15, py + 15, 2, 5, '#3d2c00');
    }
    function drawBoulder(c, x, y) {
        var px = x * TILE + 16, py = y * TILE + 18;
        shadow(c, px, py + 10, 13);
        c.beginPath(); c.moveTo(px - 14, py + 8); c.lineTo(px - 12, py - 6); c.lineTo(px - 2, py - 13); c.lineTo(px + 10, py - 10); c.lineTo(px + 15, py + 2); c.lineTo(px + 12, py + 9); c.closePath();
        c.fillStyle = '#8a8378'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = INK; c.stroke();
        c.fillStyle = '#a9a296'; c.beginPath(); c.moveTo(px - 9, py - 5); c.lineTo(px - 2, py - 10); c.lineTo(px + 5, py - 8); c.lineTo(px - 3, py - 3); c.fill();
        c.strokeStyle = '#5d574e'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(px + 2, py - 4); c.lineTo(px + 5, py + 3); c.lineTo(px + 10, py + 5); c.stroke();
    }
    function drawTrash(c, x, y) {
        var px = x * TILE, py = y * TILE;
        shadow(c, px + 16, py + 30, 10);
        roundRect(c, px + 8, py + 10, 16, 20, 2, '#6b7a86', INK);
        roundRect(c, px + 5, py + 6, 22, 6, 2, '#8796a2', INK);
        roundRect(c, px + 13, py + 2, 6, 5, 1, '#8796a2', INK, 1.5);
        for (var i = 0; i < 3; i++) rect(c, px + 11 + i * 4, py + 13, 2, 14, '#556370');
        c.fillStyle = '#9acd32'; c.fillRect(px + 22, py + 9, 3, 2);
    }
    var CANDY_COLORS = ['#ff4f9a', '#ff9f1c', '#a855f7', '#2ecc71', '#38bdf8', '#facc15'];
    function drawCandy(c, x, y, t) {
        var px = x * TILE + 16, base = y * TILE + 22, bob = Math.sin(t * 3 + x * 1.3 + y) * 2.5;
        var col = CANDY_COLORS[hash(x, y) % CANDY_COLORS.length], py = base - 6 + bob;
        ell(c, px, base + 5, 8 - bob * 0.4, 2.5, 'rgba(0,0,0,0.4)');
        c.lineWidth = 2; c.strokeStyle = INK; c.fillStyle = shade(col, -25);
        c.beginPath(); c.moveTo(px - 6, py); c.lineTo(px - 12, py - 5); c.lineTo(px - 11, py + 5); c.closePath(); c.fill(); c.stroke();
        c.beginPath(); c.moveTo(px + 6, py); c.lineTo(px + 12, py - 5); c.lineTo(px + 11, py + 5); c.closePath(); c.fill(); c.stroke();
        ell(c, px, py, 7, 6, col, INK);
        c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 1.5;
        c.beginPath(); c.moveTo(px - 3, py - 4); c.lineTo(px + 1, py + 4); c.stroke();
        blob(c, px - 3, py - 2, 1.5, 'rgba(255,255,255,0.85)', false);
    }
    function drawCoin(c, x, y, t) {
        var px = x * TILE + 16, base = y * TILE + 22, bob = Math.sin(t * 3 + x) * 2, py = base - 7 + bob;
        var w = Math.max(1.5, Math.abs(Math.cos(t * 3 + x)) * 8);
        ell(c, px, base + 5, 6, 2, 'rgba(0,0,0,0.4)');
        ell(c, px, py, w, 8, '#f5b70a', INK);
        if (w > 4) { ell(c, px, py, w - 3, 5, '#ffd84a'); rect(c, px - 1, py - 4, 2, 8, '#c98a00'); }
    }
    function drawCoinBox(c, x, y, t) {
        var px = x * TILE, py = y * TILE + Math.sin(t * 2) * 1.5;
        shadow(c, px + 16, y * TILE + 29, 11);
        roundRect(c, px + 5, py + 8, 22, 19, 3, '#f97316', INK);
        rect(c, px + 7, py + 10, 18, 4, '#fdba74');
        rect(c, px + 11, py + 9, 10, 2, '#7c2d12');
        c.fillStyle = '#fff7ed'; c.font = '7px ' + PIXEL_FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('$1', px + 16, py + 20);
    }
    function drawToken(c, x, y, ch, t) {
        var costume = COSTUMES[TOKEN_COSTUME[ch]];
        var px = x * TILE + 16, base = y * TILE + 26, bob = Math.sin(t * 2.5 + x) * 3, py = base - 12 + bob;
        ell(c, px, base + 2, 8 - bob * 0.5, 2.5, 'rgba(0,0,0,0.4)');
        c.fillStyle = 'rgba(255,255,255,0.12)'; c.beginPath(); c.arc(px, py, 16 + Math.sin(t * 4) * 1.5, 0, Math.PI * 2); c.fill();
        blob(c, px, py, 12, costume.color);
        blob(c, px, py, 8, shade(costume.color, 30), false);
        drawCostumeFace(c, px, py + 1, TOKEN_COSTUME[ch], 0.55);
        blob(c, px - 5, py - 6, 2.5, 'rgba(255,255,255,0.8)', false);
    }
    function drawExit(c, x, y, open, t) {
        var px = x * TILE, py = y * TILE;
        roundRect(c, px + 3, py + 1, 26, 30, 12, open ? '#1d6b3a' : '#2b2838', INK, 2.5);
        roundRect(c, px + 7, py + 5, 18, 24, 9, open ? '#36c46b' : '#1a1826');
        if (open) {
            for (var i = 0; i < 4; i++) blob(c, px + 16 + Math.cos(t * 3 + i * 1.6) * 7, py + 17 + Math.sin(t * 3 + i * 1.6) * 9, 1.8, '#d1fae5', false);
        } else {
            roundRect(c, px + 11, py + 14, 10, 9, 2, '#e3b52c', INK, 1.5);
        }
    }
    function drawGhost(c, px, py, t, guard) {
        var bob = Math.sin(t * 4 + px * 0.05) * 2.5;
        ell(c, px, py + 13, 8, 2.5, 'rgba(0,0,0,0.3)');
        c.beginPath(); c.moveTo(px - 12, py + 9 + bob); c.lineTo(px - 12, py - 3 + bob);
        c.arc(px, py - 3 + bob, 12, Math.PI, 0); c.lineTo(px + 12, py + 9 + bob);
        for (var i = 0; i < 4; i++) c.lineTo(px + 12 - (i + 0.5) * 6, py + (i % 2 ? 9 : 5) + bob + Math.sin(t * 8 + i) * 1);
        c.lineTo(px - 12, py + 9 + bob); c.closePath();
        c.fillStyle = guard ? '#e9d5ff' : '#f4f2ff'; c.globalAlpha = 0.93; c.fill(); c.globalAlpha = 1;
        c.lineWidth = 2; c.strokeStyle = INK; c.stroke();
        ell(c, px - 4.5, py - 4 + bob, 2.5, 3.5, INK); ell(c, px + 4.5, py - 4 + bob, 2.5, 3.5, INK);
        ell(c, px, py + 3 + bob, 2.5, 3, INK);
        if (guard) { c.fillStyle = '#a855f7'; c.font = '6px ' + PIXEL_FONT; c.textAlign = 'center'; c.fillText('!', px + 12, py - 14 + bob); }
    }
    function drawFrog(c, px, py, t) {
        var hop = Math.max(0, Math.sin(t * 5 + px)) * 4;
        ell(c, px, py + 12, 9, 2.5, 'rgba(0,0,0,0.3)');
        ell(c, px, py + 5 - hop, 11, 8, '#2fb857', INK);
        blob(c, px - 6, py - 2 - hop, 4.5, '#3ad46a'); blob(c, px + 6, py - 2 - hop, 4.5, '#3ad46a');
        blob(c, px - 6, py - 2 - hop, 1.8, INK, false); blob(c, px + 6, py - 2 - hop, 1.8, INK, false);
        c.strokeStyle = INK; c.lineWidth = 1.5; c.beginPath(); c.arc(px, py + 5 - hop, 4, 0.2, Math.PI - 0.2); c.stroke();
    }

    // Big chibi heads. s = scale (1 = in-world size).
    function drawCostumeFace(c, x, y, costume, s) {
        var r = 10 * s;
        var skin = { kid: '#f6c896', skeleton: '#f4f4f0', frank: '#8fd17a', gill: '#5fc8b8', vampire: '#ecebf5', witch: '#9be08a' }[costume];
        if (costume === 'witch') {
            blob(c, x, y, r, skin);
            c.beginPath(); c.moveTo(x - 14 * s, y - 5 * s); c.lineTo(x + 14 * s, y - 5 * s); c.lineTo(x + 9 * s, y - 9 * s); c.lineTo(x + 2 * s, y - 26 * s); c.lineTo(x - 7 * s, y - 9 * s); c.closePath();
            c.fillStyle = '#5b21b6'; c.fill(); c.lineWidth = 2 * Math.max(0.6, s); c.strokeStyle = INK; c.stroke();
            rect(c, x - 7 * s, y - 10 * s, 14 * s, 3 * s, '#f472b6');
        } else if (costume === 'frank') {
            roundRect(c, x - r, y - r, r * 2, r * 2, 4 * s, skin, INK, 2 * Math.max(0.6, s));
            rect(c, x - r, y - r, r * 2, 6 * s, '#1f1f24');
            rect(c, x - r - 3 * s, y + 1 * s, 3 * s, 4 * s, '#9ca3af'); rect(c, x + r, y + 1 * s, 3 * s, 4 * s, '#9ca3af');
            rect(c, x - 5 * s, y + 6 * s, 10 * s, 1.5 * s, INK);
        } else if (costume === 'gill') {
            c.fillStyle = '#2a8f80';
            c.beginPath(); c.moveTo(x - r, y - 2 * s); c.lineTo(x - r - 6 * s, y - 8 * s); c.lineTo(x - r + 1 * s, y + 5 * s); c.fill();
            c.beginPath(); c.moveTo(x + r, y - 2 * s); c.lineTo(x + r + 6 * s, y - 8 * s); c.lineTo(x + r - 1 * s, y + 5 * s); c.fill();
            blob(c, x, y, r, skin);
            c.fillStyle = '#2a8f80'; c.beginPath(); c.moveTo(x - 4 * s, y - r); c.lineTo(x, y - r - 7 * s); c.lineTo(x + 4 * s, y - r); c.fill();
            rect(c, x - 5 * s, y + 5 * s, 10 * s, 1.5 * s, '#1d5f55');
        } else if (costume === 'vampire') {
            blob(c, x, y, r, skin);
            c.fillStyle = '#16121e'; c.beginPath(); c.moveTo(x - r - 1 * s, y - 1 * s); c.lineTo(x - r, y - r + 2 * s); c.lineTo(x, y - r - 2 * s);
            c.lineTo(x + r, y - r + 2 * s); c.lineTo(x + r + 1 * s, y - 1 * s); c.lineTo(x + 3 * s, y - 6 * s); c.lineTo(x, y - 3 * s); c.lineTo(x - 3 * s, y - 6 * s); c.closePath(); c.fill();
            rect(c, x - 3 * s, y + 5 * s, 1.5 * s, 3 * s, '#fff'); rect(c, x + 1.5 * s, y + 5 * s, 1.5 * s, 3 * s, '#fff');
        } else if (costume === 'skeleton') {
            blob(c, x, y, r, skin);
            rect(c, x - 3 * s, y + 6 * s, 6 * s, 3 * s, '#d6d6cc');
            for (var i = 0; i < 3; i++) rect(c, x - 2.5 * s + i * 2 * s, y + 6 * s, 0.8 * s, 3 * s, INK);
        } else {
            blob(c, x, y, r, skin);
            c.fillStyle = '#7c3aed'; c.beginPath(); c.arc(x, y - 2 * s, r + 0.5, Math.PI, 0); c.fill();
            rect(c, x - r, y - 3 * s, r * 2 + 5 * s, 3 * s, '#6d28d9');
            c.lineWidth = 2 * Math.max(0.6, s); c.strokeStyle = INK; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke();
        }
        // eyes
        if (costume === 'skeleton') { ell(c, x - 4 * s, y, 3 * s, 3.5 * s, INK); ell(c, x + 4 * s, y, 3 * s, 3.5 * s, INK); }
        else if (costume === 'witch') { ell(c, x - 4 * s, y + 1 * s, 2.6 * s, 3 * s, '#fff'); ell(c, x + 4 * s, y + 1 * s, 2.6 * s, 3 * s, '#fff');
            ell(c, x - 3.5 * s, y + 1.5 * s, 1.3 * s, 1.8 * s, INK); ell(c, x + 4.5 * s, y + 1.5 * s, 1.3 * s, 1.8 * s, INK); }
        else {
            var eye = costume === 'vampire' ? '#c81e3a' : INK;
            ell(c, x - 4 * s, y + 1 * s, 1.6 * s, 2.2 * s, eye); ell(c, x + 4 * s, y + 1 * s, 1.6 * s, 2.2 * s, eye);
            blob(c, x - 4.5 * s, y + 0.3 * s, 0.6 * s, '#fff', false); blob(c, x + 3.5 * s, y + 0.3 * s, 0.6 * s, '#fff', false);
        }
    }

    function drawPlayer(c, px, py, costume, facing, t, onTile, flash, moving) {
        if (flash && Math.floor(t * 12) % 2) return;
        if (costume === 'vampire' && (onTile === 'T' || onTile === 't' || onTile === 'p')) {
            var flap = Math.sin(t * 22) * 7, hover = Math.sin(t * 6) * 2;
            ell(c, px, py + 13, 7, 2.5, 'rgba(0,0,0,0.3)');
            c.beginPath(); c.moveTo(px, py - 8 + hover); c.lineTo(px - 18, py - 14 + flap + hover); c.lineTo(px - 12, py - 2 + hover); c.lineTo(px - 6, py - 5 + hover);
            c.lineTo(px, py + 3 + hover); c.lineTo(px + 6, py - 5 + hover); c.lineTo(px + 12, py - 2 + hover); c.lineTo(px + 18, py - 14 + flap + hover); c.closePath();
            c.fillStyle = '#2a1840'; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke();
            blob(c, px, py - 5 + hover, 5, '#3a2456');
            blob(c, px - 2, py - 6 + hover, 1.2, '#ff3355', false); blob(c, px + 2, py - 6 + hover, 1.2, '#ff3355', false);
            return;
        }
        var swim = costume === 'gill' && onTile === '~';
        var step = moving ? Math.sin(t * 16) : 0;
        var bob = moving ? Math.abs(Math.sin(t * 16)) * -1.5 : 0;
        if (!swim) shadow(c, px, py + 14, 9);
        var body = { kid: '#f59e0b', skeleton: '#1c1b24', frank: '#3f3a4a', gill: '#1f8a7c', vampire: '#1c1b24', witch: '#4c1d95' }[costume];
        // cape behind
        if (costume === 'vampire') {
            c.beginPath(); c.moveTo(px - 8, py - 3 + bob); c.lineTo(px - 12, py + 12); c.lineTo(px + 12, py + 12); c.lineTo(px + 8, py - 3 + bob); c.closePath();
            c.fillStyle = '#9b1c31'; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke();
        }
        if (!swim) {
            roundRect(c, px - 6, py + 7 + bob, 5, 7 + step * 1.5, 2, '#1f2433', INK, 1.5);
            roundRect(c, px + 1, py + 7 + bob, 5, 7 - step * 1.5, 2, '#1f2433', INK, 1.5);
        }
        roundRect(c, px - 8, py - 3 + bob, 16, 12, 4, body, INK);
        if (costume === 'skeleton') for (var r = 0; r < 3; r++) rect(c, px - 5, py - 1 + r * 3 + bob, 10, 1.5, '#e8e8e0');
        if (costume === 'kid') rect(c, px - 7, py + 2 + bob, 14, 2, '#c2410c');
        if (costume === 'witch') rect(c, px - 7, py + 4 + bob, 14, 2, '#f472b6');
        // candy pail
        var side = facing === 'left' ? -1 : 1;
        c.strokeStyle = INK; c.lineWidth = 1.5; c.beginPath(); c.arc(px + side * 11, py + 4 + bob, 4, Math.PI, 0); c.stroke();
        ell(c, px + side * 11, py + 7 + bob, 4.5, 4, '#f07a1a', INK);
        rect(c, px + side * 11 - 2, py + 6 + bob, 4, 1, '#ffd36b');
        drawCostumeFace(c, px, py - 12 + bob, costume, 1);
        if (swim) {
            c.fillStyle = 'rgba(42,122,176,0.85)'; c.fillRect(px - 14, py + 2, 28, 12);
            c.strokeStyle = 'rgba(220,240,255,0.85)'; c.lineWidth = 2;
            c.beginPath(); c.ellipse(px, py + 3, 14, 4, 0, 0, Math.PI * 2); c.stroke();
        }
    }

    function drawNpc(c, x, y, t) {
        var px = x * TILE + 16, py = y * TILE + 18;
        shadow(c, px, py + 12, 9);
        c.beginPath(); c.moveTo(px - 10, py + 12); c.lineTo(px, py - 6); c.lineTo(px + 10, py + 12); c.closePath();
        c.fillStyle = '#ec4899'; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke();
        blob(c, px, py - 10, 8, '#f6c896');
        roundRect(c, px - 9, py - 20, 18, 5, 2, '#facc15', INK, 1.5);
        ell(c, px - 3, py - 9, 1.3, 1.8, INK); ell(c, px + 3, py - 9, 1.3, 1.8, INK);
        var a = 0.6 + Math.sin(t * 4) * 0.4;
        roundRect(c, px + 7, py - 32, 12, 11, 3, 'rgba(255,255,255,' + a + ')', INK, 1.5);
        c.fillStyle = INK; c.font = '6px ' + PIXEL_FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', px + 13, py - 26);
    }

    // ------------------------------------------------------------------ the game
    var VIEW_ROWS = 9;
    var TOTAL_LEVELS = STAGES.length;
    var RESPAWN_LOCAL = { c: 40, $: 60, U: 90 };     // offline mirror of the server's timers (tokens never respawn)
    var PLAYER_COLORS = ['#38bdf8', '#4ade80', '#f472b6', '#facc15', '#a78bfa', '#fb7185', '#2dd4bf', '#fdba74'];
    function colorFor(id) { var h = 0; String(id).split('').forEach(function (ch) { h = (h * 31 + ch.charCodeAt(0)) >>> 0; }); return PLAYER_COLORS[h % PLAYER_COLORS.length]; }
    function esc(str) { var d = document.createElement('div'); d.textContent = str == null ? '' : String(str); return d.innerHTML; }

    function Game(root) {
        this.root = root;
        this.save = loadSave();
        if (!this.save.unlocked) this.save.unlocked = 1;
        if (!this.save.stars) this.save.stars = {};
        if (!this.save.best) this.save.best = {};
        this.keys = {};
        this.viewCols = 12; this.viewRows = VIEW_ROWS;
        this.cam = { x: 0, y: 0 };
        this.online = [];            // everyone online + which level they're on
        this.others = {};
        this.buildDom();
        this.screen = 'title';
        this.showTitle();
        this.last = 0;
        this.t = 0;
        var self = this;
        this.raf = function (ts) { self.frame(ts); };
        requestAnimationFrame(this.raf);
        this.netLoop();
    }

    Game.prototype.isOnline = function () { return !!global.SBS_LOGGED_IN && !this.netDown; };

    Game.prototype.buildDom = function () {
        var self = this;
        this.root.innerHTML =
            '<div class="tb-stagewrap"><canvas class="tb-canvas" tabindex="0"></canvas>' +
            '  <div class="tb-msg"></div>' +
            '  <div class="tb-corner">' +
            '    <button type="button" data-act="mute" title="Mute (M)"></button>' +
            '    <button type="button" data-act="restart" title="Restart level (R)"><i class="fas fa-rotate-left"></i></button>' +
            '    <button type="button" data-act="menu" title="Level select (Esc)"><i class="fas fa-bars"></i></button>' +
            '  </div>' +
            '  <div class="tb-overlay"></div></div>' +
            '<div class="tb-touch">' +
            '  <div class="tb-dpad"><button data-dir="up">&#9650;</button><button data-dir="left">&#9664;</button><button data-dir="down">&#9660;</button><button data-dir="right">&#9654;</button></div>' +
            '</div>';
        this.canvas = this.root.querySelector('.tb-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.overlay = this.root.querySelector('.tb-overlay');
        this.msgEl = this.root.querySelector('.tb-msg');
        this.muteBtn = this.root.querySelector('[data-act="mute"]');
        this.updateMuteIcon();
        this.root.querySelector('.tb-corner').addEventListener('click', function (e) {
            var b = e.target.closest('button'); if (!b) return;
            if (b.dataset.act === 'mute') { Audio.toggleMute(); self.updateMuteIcon(); }
            if (b.dataset.act === 'restart' && self.stage) self.startStage(self.stage.index);
            if (b.dataset.act === 'menu') self.showSelect();
            self.canvas.focus();
        });
        // offsetParent is always null for the position:fixed desktop window itself, so
        // check the game root (inside it) for visibility instead.
        this.isActive = function () {
            var w = self.root.closest('.os-window');
            return self.root.offsetParent !== null && (!w || w.classList.contains('active'));
        };
        var KEYMAP = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right' };
        document.addEventListener('keydown', function (e) {
            if (!self.isActive()) return;
            var tag = (e.target && e.target.tagName) || '';
            if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
            var dir = KEYMAP[e.key];
            if (dir) { self.keys[dir] = true; self.lastDir = dir; e.preventDefault(); Audio.unlock(); }
            if (e.key === 'r' || e.key === 'R') { if (self.screen === 'play') self.startStage(self.stage.index); }
            if (e.key === 'm' || e.key === 'M') { Audio.toggleMute(); self.updateMuteIcon(); }
            if (e.key === 'Escape' && self.screen === 'play') { self.showSelect(); e.stopPropagation(); }
            if ((e.key === 'Enter' || e.key === ' ') && self.overlayDefault) { e.preventDefault(); self.overlayDefault(); }
        });
        document.addEventListener('keyup', function (e) {
            var dir = KEYMAP[e.key];
            if (dir) self.keys[dir] = false;
        });
        global.addEventListener('blur', function () { self.keys = {}; });
        global.addEventListener('pagehide', function () {
            if (global.SBS_LOGGED_IN && navigator.sendBeacon) navigator.sendBeacon('/api/trickbeat/leave');
        });
        this.root.querySelectorAll('.tb-dpad button').forEach(function (b) {
            var on = function (e) { e.preventDefault(); Audio.unlock(); self.keys[b.dataset.dir] = true; self.lastDir = b.dataset.dir; };
            var off = function (e) { e.preventDefault(); self.keys[b.dataset.dir] = false; };
            b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off);
            b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
        });
        this.canvas.addEventListener('pointerdown', function () { self.canvas.focus(); Audio.unlock(); });

        // The view is VIEW_ROWS tiles tall and as many tiles wide as the window's shape
        // allows (up to the whole map), rendered at the real pixel size so it stays sharp.
        this.scale = 1;
        var wrap = this.root.querySelector('.tb-stagewrap');
        this.fit = function () {
            var ww = wrap.clientWidth, wh = wrap.clientHeight;
            if (!ww || !wh) return;
            var aspect = ww / wh;
            var rows = VIEW_ROWS, cols = Math.round(rows * aspect);
            if (aspect < 1) { cols = 9; rows = Math.max(9, Math.min(ROWS, Math.round(cols / aspect))); }
            cols = Math.max(9, Math.min(COLS, cols));
            self.viewCols = cols; self.viewRows = rows;
            self.vw = cols * TILE; self.vh = rows * TILE;
            var avail = Math.min(ww / self.vw, wh / self.vh);
            var dpr = global.devicePixelRatio || 1;
            self.canvas.style.width = Math.floor(self.vw * avail) + 'px';
            self.canvas.style.height = Math.floor(self.vh * avail) + 'px';
            var k = Math.max(1, Math.min(5, avail * dpr));
            self.scale = k;
            self.canvas.width = Math.round(self.vw * k);
            self.canvas.height = Math.round(self.vh * k);
            if (self.stage && self.player) { self.snapCamera(); self.render(); } else self.drawBackdrop();
        };
        if (global.ResizeObserver) new ResizeObserver(this.fit).observe(wrap);
        global.addEventListener('resize', this.fit);
        setTimeout(this.fit, 0);
    };

    Game.prototype.updateMuteIcon = function () {
        this.muteBtn.innerHTML = Audio.isMuted() ? '<i class="fas fa-volume-xmark"></i>' : '<i class="fas fa-volume-high"></i>';
    };

    Game.prototype.setOverlay = function (html, onDefault) {
        this.overlay.innerHTML = html;
        this.overlay.style.display = html ? 'flex' : 'none';
        this.overlayDefault = onDefault || null;
    };

    Game.prototype.totalStars = function () {
        var s = 0, self = this;
        Object.keys(this.save.stars).forEach(function (k) { s += self.save.stars[k] || 0; });
        return s;
    };

    // ------------------------------------------------------------------ menus
    Game.prototype.onlineListHtml = function (max) {
        var list = (this.online || []).filter(function (p) { return !p.me; });
        if (!global.SBS_LOGGED_IN) return '<div class="tb-small">Log in to play with other members - everyone on the same level shares it.</div>';
        if (!list.length) return '<div class="tb-small">Nobody else is trick-or-treating right now.</div>';
        return '<div class="tb-online">' + list.slice(0, max || 8).map(function (p) {
            return '<div class="tb-onl"><span class="tb-dot" style="background:' + colorFor(p.id) + '"></span><b>' + esc(p.name) + '</b>' +
                (p.stage == null ? '<span class="tb-small">in the menus</span>' :
                    '<span class="tb-small">' + levelLabel(p.stage) + ' ' + esc(worldName(Math.floor(p.stage / 4))) + '</span>' +
                    '<button type="button" class="tb-btn tb-join" data-level="' + p.stage + '">Join</button>') + '</div>';
        }).join('') + (list.length > (max || 8) ? '<div class="tb-small">+' + (list.length - (max || 8)) + ' more</div>' : '') + '</div>';
    };

    Game.prototype.bindJoins = function () {
        var self = this;
        this.overlay.querySelectorAll('[data-level]').forEach(function (b) {
            b.addEventListener('click', function () { Audio.unlock(); self.startStage(+b.dataset.level); });
        });
    };

    Game.prototype.showTitle = function () {
        var self = this;
        this.screen = 'title';
        Audio.stopMusic();
        var cont = this.save.unlocked > 1;
        var others = (this.online || []).filter(function (p) { return !p.me; }).length;
        this.setOverlay(
            '<div class="tb-panel tb-title">' +
            '  <div class="tb-logo">TRICK-OR-TREAT<br><span>BEAT</span></div>' +
            '  <div class="tb-sub">Covenant Edition &middot; 100 worlds &middot; 400 levels &middot; online</div>' +
            '  <p class="tb-story">It\'s Halloween night in the Covenant. Everyone on the same level shares it - grab the candy before they do, and swap costumes to reach the good stuff.</p>' +
            '  <div class="tb-btnrow">' +
            '    <button type="button" class="tb-btn tb-primary" data-go="play">' + (cont ? 'Continue ' + levelLabel(Math.min(TOTAL_LEVELS - 1, this.save.unlocked - 1)) : 'Start') + '</button>' +
            '    <button type="button" class="tb-btn" data-go="select">Level select</button>' +
            '    <button type="button" class="tb-btn" data-go="howto">How to play</button>' +
            '  </div>' +
            '  <div class="tb-hood-name tb-online-head"><i class="fas fa-users"></i> Online now' + (others ? ' (' + others + ')' : '') + '</div>' +
            '  <div class="tb-online-slot">' + this.onlineListHtml(6) + '</div>' +
            '  <div class="tb-small">&#9733; ' + this.totalStars() + ' / ' + TOTAL_LEVELS * 3 + ' stars</div>' +
            '</div>', function () { self.startStage(Math.min(TOTAL_LEVELS - 1, self.save.unlocked - 1)); });
        this.overlay.querySelectorAll('[data-go]').forEach(function (b) {
            b.addEventListener('click', function () {
                Audio.unlock();
                if (b.dataset.go === 'play') self.startStage(Math.min(TOTAL_LEVELS - 1, self.save.unlocked - 1));
                if (b.dataset.go === 'select') self.showSelect();
                if (b.dataset.go === 'howto') self.showHowTo();
            });
        });
        this.bindJoins();
        this.drawBackdrop();
    };

    // Refresh just the "online now" bits of whatever menu is showing.
    Game.prototype.refreshOnlineUi = function () {
        var slot = this.overlay.querySelector('.tb-online-slot');
        if (slot && this.screen === 'title') { slot.innerHTML = this.onlineListHtml(6); this.bindJoins(); }
        if (this.screen === 'select') this.paintSelectBadges();
    };

    Game.prototype.showHowTo = function () {
        var self = this;
        var rows = ['skeleton', 'frank', 'gill', 'vampire', 'witch'].map(function (id) {
            var c = COSTUMES[id];
            return '<div class="tb-cos"><span class="tb-dot" style="background:' + c.color + '">' + c.short[0] + '</span><b>' + c.name + '</b> - ' + c.hint + '</div>';
        }).join('');
        this.setOverlay(
            '<div class="tb-panel">' +
            '  <h3>How to play</h3>' +
            '  <p><b>Arrow keys / WASD</b> to walk. Fill your bag to the level\'s candy quota, then reach the <b>EXIT</b>.</p>' +
            '  <p>Walk into a <b>door</b> to trick-or-treat (+3 candy... or a trick). Walk into people to chat.</p>' +
            '  <p>Grab a floating <b>token</b> to change costume. You keep that power as long as you like, but the token is gone for good - take them in the wrong order and you may have to restart (<b>R</b>). Each costume has one power:</p>' + rows +
            '  <p><b>Ghosts</b> swipe 3 candy and send you back to where you entered that area - unless you\'re the Witch.</p>' +
            '  <p><b>Online:</b> everyone on the same level shares it. Candy and coins are first come, first served (they respawn); gates, smashed rocks and frogged ghosts stay done for everyone. Your bag and your tokens are your own.</p>' +
            '  <p><b>Real coins:</b> every level you clear pays 10 coins per candy plus the coins you picked up, straight into your balance.</p>' +
            '  <p class="tb-small">Stars: all candy &middot; all coins &middot; finish before the TIME bar runs out. <b>R</b> restarts, <b>M</b> mutes, <b>Esc</b> opens level select.</p>' +
            '  <div class="tb-btnrow"><button type="button" class="tb-btn tb-primary" data-go="back">Got it</button></div>' +
            '</div>', function () { self.showTitle(); });
        this.overlay.querySelector('[data-go="back"]').addEventListener('click', function () { self.showTitle(); });
    };

    Game.prototype.levelCounts = function () {
        var counts = {};
        (this.online || []).forEach(function (p) { if (!p.me && p.stage != null) counts[p.stage] = (counts[p.stage] || 0) + 1; });
        return counts;
    };

    // 100 worlds as a grid; picking one shows its 4 levels.
    Game.prototype.showSelect = function (world) {
        var self = this;
        this.screen = 'select';
        Audio.stopMusic();
        var unlockedWorld = Math.floor((this.save.unlocked - 1) / 4);
        if (world == null) world = this.selectWorld != null ? this.selectWorld : unlockedWorld;
        this.selectWorld = world;
        var html = '<div class="tb-panel tb-select"><h3>Level select <span class="tb-small">&#9733; ' + this.totalStars() + ' / ' + TOTAL_LEVELS * 3 + '</span></h3>';
        html += '<div class="tb-worlds">';
        for (var w = 0; w < WORLD_COUNT; w++) {
            var locked = w > unlockedWorld, stars = 0;
            for (var s = 0; s < 4; s++) stars += this.save.stars[w * 4 + s] || 0;
            html += '<button type="button" class="tb-world' + (locked ? ' locked' : '') + (w === world ? ' sel' : '') + '" data-world="' + w + '"' + (locked ? ' disabled' : '') + ' title="' + esc(worldName(w)) + '">' +
                (w + 1) + '<span class="tb-wstars">' + (locked ? '' : stars + '&#9733;') + '</span><span class="tb-badge" data-wbadge="' + w + '"></span></button>';
        }
        html += '</div>';
        html += '<div class="tb-hood"><div class="tb-hood-name">World ' + (world + 1) + ': ' + esc(worldName(world)) + '</div><div class="tb-hood-stages">';
        for (var l = 0; l < 4; l++) {
            var i = world * 4 + l, lk = i >= this.save.unlocked, st = this.save.stars[i] || 0;
            html += '<button type="button" class="tb-stagebtn' + (lk ? ' locked' : '') + '" data-stage="' + i + '"' + (lk ? ' disabled' : '') + '>' +
                (lk ? '<i class="fas fa-lock"></i>' : levelLabel(i)) +
                '<span class="tb-stars">' + (lk ? '' : '&#9733;'.repeat(st) + '<i>' + '&#9733;'.repeat(3 - st) + '</i>') + '</span>' +
                '<span class="tb-badge" data-lbadge="' + i + '"></span></button>';
        }
        html += '</div></div>';
        html += '<div class="tb-hood-name"><i class="fas fa-users"></i> Online now</div><div class="tb-online-slot">' + this.onlineListHtml(5) + '</div>';
        html += '<div class="tb-btnrow"><button type="button" class="tb-btn" data-go="title">Back</button></div></div>';
        this.setOverlay(html, function () { self.showTitle(); });
        this.overlay.querySelectorAll('[data-world]').forEach(function (b) {
            b.addEventListener('click', function () { self.showSelect(+b.dataset.world); });
        });
        this.overlay.querySelectorAll('[data-stage]').forEach(function (b) {
            b.addEventListener('click', function () { Audio.unlock(); self.startStage(+b.dataset.stage); });
        });
        this.overlay.querySelector('[data-go="title"]').addEventListener('click', function () { self.showTitle(); });
        this.bindJoins();
        var sel = this.overlay.querySelector('.tb-world.sel');
        if (sel && sel.scrollIntoView) sel.scrollIntoView({ block: 'nearest' });
        this.paintSelectBadges();
        this.drawBackdrop();
    };

    // "N players here" badges on worlds and levels, refreshed live.
    Game.prototype.paintSelectBadges = function () {
        var counts = this.levelCounts(), worlds = {};
        Object.keys(counts).forEach(function (lv) { var w = Math.floor(lv / 4); worlds[w] = (worlds[w] || 0) + counts[lv]; });
        this.overlay.querySelectorAll('[data-wbadge]').forEach(function (b) { var n = worlds[b.dataset.wbadge]; b.textContent = n ? n : ''; b.style.display = n ? '' : 'none'; });
        this.overlay.querySelectorAll('[data-lbadge]').forEach(function (b) { var n = counts[b.dataset.lbadge]; b.innerHTML = n ? '<i class="fas fa-user"></i> ' + n : ''; b.style.display = n ? '' : 'none'; });
        var slot = this.overlay.querySelector('.tb-online-slot');
        if (slot) { slot.innerHTML = this.onlineListHtml(5); this.bindJoins(); }
    };

    Game.prototype.drawBackdrop = function () {
        var c = this.ctx, k = this.scale, vw = this.vw || 384, vh = this.vh || 288;
        c.setTransform(k, 0, 0, k, 0, 0);
        var grad = c.createLinearGradient(0, 0, 0, vh);
        grad.addColorStop(0, '#07021a'); grad.addColorStop(0.6, '#2a0d47'); grad.addColorStop(1, '#5a1f2a');
        c.fillStyle = grad; c.fillRect(0, 0, vw, vh);
        var rng = mulberry32(42);
        for (var i = 0; i < 70; i++) blob(c, rng() * vw, rng() * vh * 0.7, rng() * 1.1 + 0.3, 'rgba(255,255,255,' + (0.3 + rng() * 0.6) + ')', false);
        blob(c, vw - 60, 50, 34, 'rgba(255,233,176,0.12)', false); blob(c, vw - 60, 50, 24, '#fff1cf', false);
        for (var x = 0; x < vw / 26; x++) drawJackOLantern(c, 13 + x * 26, vh - 14, 0.9, this.t, true);
    };

    // ------------------------------------------------------------------ level lifecycle
    Game.prototype.startStage = function (index) {
        var self = this;
        index = Math.max(0, Math.min(TOTAL_LEVELS - 1, index));
        var stage = generateStage(index);
        this.stage = stage;
        this.base = stage.grid.map(function (r) { return r.split(''); });     // pristine copy, for respawns
        this.grid = stage.grid.map(function (r) { return r.split(''); });
        this.opened = {};
        this.visitedDoors = {};
        this.taken = {};          // 'x,y' -> seconds until it respawns (server-fed online, local offline)
        this.player = { x: stage.start.x, y: stage.start.y, px: stage.start.x, py: stage.start.y, from: null, to: null, prog: 0,
                        costume: 'kid', facing: 'right', invuln: 0, checkpoint: { x: stage.start.x, y: stage.start.y } };
        this.ghosts = stage.ghosts.map(function (g) { return { x: g.x, y: g.y, px: g.x, py: g.y, zone: g.zone, frog: false, cd: Math.random() * 0.5 }; });
        this.guards = {};
        this.coinsTotal = 0;
        for (var y = 0; y < ROWS; y++) for (var x = 0; x < COLS; x++) {
            var ch = this.grid[y][x];
            if (ch === 'O') this.guards[x + ',' + y] = 'ghost';
            if (ch === '$' || ch === 'U') this.coinsTotal++;
        }
        this.candy = 0; this.money = 0; this.coins = 0; this.score = 0; this.elapsed = 0; this.popups = []; this.hinted = {};
        this.exitOpen = false; this.lastZone = undefined; this.others = {}; this.exitPending = false;
        this.collectedKeys = {};   // for the all-candy / all-coins stars
        this.usedTokens = {};      // tokens this player has used up this run
        this.attempt = Math.random().toString(36).slice(2, 10);
        this.netDown = false; this.netFailures = 0;
        // sync right away instead of waiting out the slow menu presence timer
        if (global.SBS_LOGGED_IN && !this.netInflight) { clearTimeout(this.netTimer); var self2 = this; setTimeout(function () { self2.netLoop(); }, 0); }
        this.net = { claims: [], opens: [], frogs: [], spooked: false, exit: false };
        this.screen = 'play';
        this.setOverlay('');
        this.keys = {};
        this.snapCamera();
        Audio.unlock(); Audio.startMusic();
        this.canvas.focus();
        var here = (this.online || []).filter(function (p) { return !p.me && p.stage === index; }).length;
        var isFirst = index % 4 === 0 && index < 20 && index > 0;
        var newC = isFirst ? COSTUMES[stage.hood.newCostume] : null;
        this.say(levelLabel(index) + ' ' + stage.hood.name + ' - collect ' + stage.quota + ' candy, then find the exit.' +
            (newC ? ' New costume: ' + newC.name + ' (' + newC.hint.toLowerCase() + ').' : '') +
            (here ? ' ' + here + ' other' + (here === 1 ? '' : 's') + ' here!' : ''), 4200);
    };

    Game.prototype.zoneOf = function (x) {
        var zones = this.stage.zones;
        for (var i = 0; i < zones.length; i++) if (x >= zones[i].x0 && x <= zones[i].x1) return i;
        return -1;
    };

    Game.prototype.passable = function (x, y) {
        var ch = this.grid[y][x], key = x + ',' + y;
        if (ch === 'O') return this.guards[key] === 'frog';
        return walkable(ch, this.player.costume, this.opened, key);
    };

    Game.prototype.say = function (text, ms) {
        var el = this.msgEl;
        el.textContent = text;
        el.classList.add('show');
        clearTimeout(this.msgTimer);
        this.msgTimer = setTimeout(function () { el.classList.remove('show'); }, ms || 2600);
    };
    Game.prototype.popup = function (x, y, text, color) {
        this.popups.push({ x: x * TILE + 16, y: y * TILE - 2, text: text, color: color || '#fde68a', life: 1 });
    };

    // Item / token taken: hide it and (offline) start its respawn timer.
    Game.prototype.takeItem = function (x, y, kind) {
        var key = x + ',' + y;
        this.grid[y][x] = '.';
        if (this.isOnline()) this.net.claims.push({ t: kind, x: x, y: y });
        else this.taken[key] = RESPAWN_LOCAL[kind];
    };

    Game.prototype.tryMove = function (dir) {
        var p = this.player;
        var d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir];
        p.facing = dir;
        var nx = p.x + d[0], ny = p.y + d[1];
        if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) return;
        var ch = this.grid[ny][nx], key = nx + ',' + ny;
        if (ch === 'D' || ch === 'd') { this.knock(nx, ny, ch); return; }
        if (ch === 'N') { this.say('"' + (this.stage.npc ? this.stage.npc.line : 'Happy Halloween!') + '"', 3600); Audio.bump(); this.keys[dir] = false; return; }
        if (!this.opened[key] && opens(ch, p.costume)) {
            this.opened[key] = 1;
            var online = this.isOnline();
            if (ch === 'O') { this.guards[key] = 'frog'; Audio.frog(); this.popup(nx, ny, 'RIBBIT', '#86efac'); if (online) this.net.frogs.push(key); else this.score += 200; }
            else {
                if (ch === 'G') { Audio.gate(); this.popup(nx, ny, 'UNLOCKED', '#e5e7eb'); }
                else { Audio.smash(); this.popup(nx, ny, 'SMASH', '#fca5a5'); this.shake = 0.25; }
                this.grid[ny][nx] = '.';
                if (online) this.net.opens.push(key); else this.score += 50;
            }
            return;
        }
        if (!this.passable(nx, ny)) {
            Audio.bump();
            var need = { G: 'skeleton', B: 'frank', g: 'frank', '~': 'gill', T: 'vampire', t: 'vampire', p: 'vampire', O: 'witch' }[ch];
            if (need && !this.hinted[need]) {
                this.hinted[need] = 1;
                var left = false;
                for (var yy = 0; yy < ROWS && !left; yy++) for (var xx = 0; xx < COLS; xx++) if (TOKEN_COSTUME[this.grid[yy][xx]] === need) { left = true; break; }
                this.say(left ? 'You need the ' + COSTUMES[need].name + ' costume for that. Find its token!'
                              : 'You need the ' + COSTUMES[need].name + ' costume, and its token is used up. Press R to restart the level.', 3800);
            }
            this.keys[dir] = false;
            return;
        }
        p.from = { x: p.x, y: p.y }; p.to = { x: nx, y: ny }; p.prog = 0;
        p.x = nx; p.y = ny;
    };

    Game.prototype.knock = function (x, y, ch) {
        var key = x + ',' + y;
        this.keys[this.player.facing] = false;
        if (this.visitedDoors[key]) { this.say('Lights are off. You already hit this house.'); Audio.bump(); return; }
        this.visitedDoors[key] = 1;
        Audio.door();
        if (this.isOnline()) this.net.claims.push({ t: 'door', x: x, y: y, treat: ch === 'D' });
        if (ch === 'D') {
            if (!this.isOnline()) { this.candy += 3; this.score += 150; this.checkExit(); }
            Audio.treat();
            this.popup(x, y, '+3 CANDY', '#fde68a');
            this.say(pick(Math.random, TREAT_LINES));
        } else {
            Audio.trick();
            this.popup(x, y, 'TRICK!', '#c4b5fd');
            this.say(pick(Math.random, TRICK_LINES), 3400);
        }
    };

    Game.prototype.arrive = function () {
        var p = this.player, ch = this.grid[p.y][p.x], key = p.x + ',' + p.y;
        var zone = this.zoneOf(p.x);
        if (zone !== this.lastZone) { this.lastZone = zone; if (zone >= 0) p.checkpoint = { x: p.x, y: p.y }; }
        var online = this.isOnline();
        if (ch === 'c' || ch === '$' || ch === 'U') {
            this.takeItem(p.x, p.y, ch);
            this.collectedKeys[key] = 1;
            if (ch === 'c') { Audio.pickup(); this.popup(p.x, p.y, '+50', '#fde68a'); if (!online) { this.candy++; this.score += 50; this.checkExit(); } }
            else {
                var cents = ch === 'U' ? 100 : 25;
                Audio.coin(); this.popup(p.x, p.y, ch === 'U' ? '+$1' : '+25', '#fde047');
                if (!online) { this.money += cents; this.coins++; this.score += cents; }
            }
        } else if (TOKEN_COSTUME[ch]) {
            // single-use like the original: the power is yours until you take another
            // token, but this token is gone for good (personal - other players keep theirs)
            var costume = TOKEN_COSTUME[ch];
            this.grid[p.y][p.x] = '.';
            this.usedTokens[key] = 1;
            this.poof = { x: p.x, y: p.y, t: 0.5 };
            Audio.token();
            if (costume !== p.costume) {
                var was = p.costume;
                p.costume = costume;
                this.popup(p.x, p.y, COSTUMES[costume].short.toUpperCase(), COSTUMES[costume].color);
                this.say(COSTUMES[costume].name + ': ' + COSTUMES[costume].hint + '.' +
                    (was !== 'kid' ? ' (' + COSTUMES[was].name + ' is gone - plan ahead, or R to restart.)' : ''), 3600);
            }
        } else if (ch === 'X') {
            if (!this.exitOpen) this.say('The exit is locked. ' + (this.stage.quota - this.candy) + ' more candy!');
            else if (online) { if (!this.exitPending) { this.exitPending = true; this.net.exit = true; this.say('Through the exit!'); } }
            else this.clearStage(null);
        }
    };

    Game.prototype.checkExit = function () {
        var open = this.candy >= this.stage.quota;
        if (open && !this.exitOpen) { this.say('Bag\'s full enough - the EXIT is open! (Keep going for stars.)', 3200); Audio.treat(); }
        this.exitOpen = open;
    };

    Game.prototype.spooked = function () {
        var p = this.player;
        var lost = Math.min(3, this.candy);
        if (this.isOnline()) this.net.spooked = true;
        else { this.candy -= lost; this.checkExit(); }
        Audio.spook();
        this.shake = 0.35;
        this.popup(p.x, p.y, lost ? '-' + lost + ' CANDY' : 'BOO!', '#c4b5fd');
        this.say('A ghost spooked you' + (lost ? ' and swiped ' + lost + ' candy' : '') + '!');
        p.x = p.checkpoint.x; p.y = p.checkpoint.y; p.px = p.x; p.py = p.y; p.from = null; p.to = null;
        p.invuln = 2;
        this.keys = {};
    };

    // cleared: the server's result when online (score + coin payout), null offline
    Game.prototype.clearStage = function (cleared) {
        var self = this, st = this.stage;
        this.screen = 'clear';
        Audio.stopMusic(); Audio.clear();
        var allCandy = true, allMoney = true;
        for (var y = 0; y < ROWS; y++) for (var x = 0; x < COLS; x++) {
            var b = this.base[y][x], k = x + ',' + y;
            if (b === 'c' && !this.collectedKeys[k]) allCandy = false;
            if ((b === '$' || b === 'U') && !this.collectedKeys[k]) allMoney = false;
        }
        st.houses.forEach(function (h) { if (h.door === 'D' && !self.visitedDoors[(h.x + 1) + ',' + (h.y + 1)]) allCandy = false; });
        var fast = this.elapsed <= st.parSeconds;
        var timeBonus = Math.max(0, Math.round((st.parSeconds - this.elapsed) * 10));
        if (cleared) { this.score = cleared.score; this.candy = cleared.candy; this.coins = cleared.coins; }
        else this.score += timeBonus;
        var stars = (allCandy ? 1 : 0) + (allMoney ? 1 : 0) + (fast ? 1 : 0);
        this.save.stars[st.index] = Math.max(this.save.stars[st.index] || 0, stars);
        var newBest = this.score > (this.save.best[st.index] || 0);
        if (newBest) this.save.best[st.index] = this.score;
        this.save.unlocked = Math.max(this.save.unlocked, Math.min(TOTAL_LEVELS, st.index + 2));
        writeSave(this.save);
        var last = st.index === TOTAL_LEVELS - 1;
        var row = function (ok, label) { return '<div class="tb-star-row' + (ok ? ' got' : '') + '">&#9733; ' + label + '</div>'; };
        var payout = '';
        if (cleared) payout = cleared.no_profile ? 'Use /profile in Discord to start earning real coins.' : '<b class="tb-paid">+' + cleared.payout + ' coins</b> added to your balance!';
        else if (!global.SBS_LOGGED_IN) payout = 'Log in to earn real coins for every level you clear.';
        this.setOverlay(
            '<div class="tb-panel tb-clear">' +
            '  <h3>' + (last ? 'Happy Halloween!' : levelLabel(st.index) + ' clear!') + '</h3>' +
            (last ? '<p>All 100 worlds trick-or-treated. Legendary haul.</p>' : '') +
            '  <div class="tb-results"><div><b>' + this.score + '</b>score' + (newBest ? ' <span class="tb-ok">BEST</span>' : '') + '</div>' +
            '<div><b>' + this.candy + '</b>candy</div><div><b>' + this.coins + '/' + this.coinsTotal + '</b>coins</div><div><b>' + this.formatTime(this.elapsed) + '</b>time</div></div>' +
            (timeBonus ? '<div class="tb-small">Time bonus +' + timeBonus + '</div>' : '') +
            row(allCandy, 'All candy') + row(allMoney, 'All coins') + row(fast, 'Beat the clock (' + this.formatTime(st.parSeconds) + ')') +
            '  <div class="tb-reward">' + payout + '</div>' +
            '  <div class="tb-btnrow">' +
            (last ? '' : '<button type="button" class="tb-btn tb-primary" data-go="next">Next level</button>') +
            '    <button type="button" class="tb-btn" data-go="retry">Retry</button>' +
            '    <button type="button" class="tb-btn" data-go="select">Level select</button>' +
            '  </div>' +
            '</div>', function () { last ? self.showSelect() : self.startStage(st.index + 1); });
        var next = this.overlay.querySelector('[data-go="next"]');
        if (next) next.addEventListener('click', function () { self.startStage(st.index + 1); });
        this.overlay.querySelector('[data-go="retry"]').addEventListener('click', function () { self.startStage(st.index); });
        this.overlay.querySelector('[data-go="select"]').addEventListener('click', function () { self.showSelect(Math.floor(st.index / 4)); });
        this.claimDailyCredits();
    };

    // Same once-a-day credit reward as the other desktop "Steam" games.
    Game.prototype.claimDailyCredits = function () {
        var el = this.overlay.querySelector('.tb-reward');
        if (!global.SBS_LOGGED_IN) return;
        fetch('/api/sbs/games/complete', {
            method: 'POST', credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ game_id: 'trickbeat' })
        }).then(function (r) { return r.json().catch(function () { return {}; }); }).then(function (data) {
            if (el && data && data.credits_awarded) el.innerHTML += '<br>+' + data.credits_awarded + ' credits earned today!';
        }).catch(function () { /* offline */ });
    };

    Game.prototype.formatTime = function (s) {
        s = Math.floor(s);
        return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
    };

    // ------------------------------------------------------------------ online sync
    // Always running when logged in: ~8/s while playing a level (shared world), a
    // presence check every few seconds in the menus.
    Game.prototype.netLoop = function () {
        var self = this;
        var next = function (ms) { clearTimeout(self.netTimer); self.netTimer = setTimeout(function () { self.netLoop(); }, ms); };
        if (!global.SBS_LOGGED_IN) { next(5000); return; }
        if (this.netInflight) { next(100); return; }
        // once a level has gone offline it stays offline (local counts take over)
        var playing = this.screen === 'play' && this.stage && this.root.offsetParent !== null && !this.netDown;
        this.netInflight = true;
        var req;
        if (playing) {
            var p = this.player, n = this.net, st = this.stage;
            var body = {
                stage: st.index, quota: st.quota, attempt: this.attempt,
                x: p.x, y: p.y, costume: p.costume, facing: p.facing, moving: !!p.to,
                claims: n.claims, opens: n.opens, frogs: n.frogs, spooked: n.spooked
            };
            if (n.exit) { body.exit = true; body.time_bonus = Math.max(0, Math.round((st.parSeconds - this.elapsed) * 10)); }
            if (this.isHost) body.ghosts = this.ghosts.map(function (g) { return [g.x, g.y, g.frog ? 1 : 0]; });
            var sent = n;
            this.net = { claims: [], opens: [], frogs: [], spooked: false, exit: false };
            var attempt = this.attempt;
            req = fetch('/api/trickbeat/sync', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
                .then(function (r) { if (!r.ok) throw r; return r.json(); })
                .then(function (data) { self.netDown = false; if (attempt === self.attempt) self.applyShared(data); else if (data.online) self.online = data.online; },
                      function () {
                          // keep what we did so it's sent next time
                          if (attempt === self.attempt) {
                              self.net.claims = sent.claims.concat(self.net.claims); self.net.opens = sent.opens.concat(self.net.opens);
                              self.net.frogs = sent.frogs.concat(self.net.frogs); self.net.spooked = self.net.spooked || sent.spooked;
                              self.net.exit = self.net.exit || sent.exit;
                          }
                          self.netFailures = (self.netFailures || 0) + 1;
                          if (self.netFailures >= 8 && attempt === self.attempt && !self.netDown) {
                              self.netDown = true;
                              self.say('Lost the connection - finishing this level offline (no coins for it).', 4000);
                          }
                      });
        } else {
            req = fetch('/api/trickbeat/presence', { credentials: 'same-origin' })
                .then(function (r) { return r.json(); })
                .then(function (data) { self.online = data.online || []; self.refreshOnlineUi(); }, function () { /* try again later */ });
        }
        req.then(function () { self.netInflight = false; next(playing ? 125 : 3000); });
    };

    Game.prototype.applyShared = function (data) {
        var self = this;
        this.netFailures = 0;
        this.online = data.online || this.online;
        this.isHost = data.host === data.me;
        var mine = data.mine || {};
        // shared, respawning items (tokens are personal and never come back)
        this.taken = data.taken || {};
        for (var y = 0; y < ROWS; y++) for (var x = 0; x < COLS; x++) {
            var b = this.base[y][x];
            if (b === 'c' || b === '$' || b === 'U') {
                var gone = (x + ',' + y) in this.taken;
                var pendingMine = this.net.claims.some(function (c) { return c.x === x && c.y === y; });
                this.grid[y][x] = gone || pendingMine ? '.' : b;
            }
        }
        // shared, lasting
        (data.opened || []).forEach(function (k) { var c = k.split(','), x = +c[0], y = +c[1]; self.opened[k] = 1; if ('GBg'.indexOf(self.grid[y][x]) >= 0) self.grid[y][x] = '.'; });
        (data.frogs || []).forEach(function (k) {
            if (k.charAt(0) === 'g') { var g = self.ghosts[+k.slice(1)]; if (g) g.frog = true; }
            else { self.guards[k] = 'frog'; self.opened[k] = 1; }
        });
        if (!this.isHost) (data.ghosts || []).forEach(function (gd, i) { var g = self.ghosts[i]; if (g && !g.frog) { g.x = gd[0]; g.y = gd[1]; if (gd[2]) g.frog = true; } });
        // my bag (server is the referee)
        if (!data.cleared) {
            this.exitPending = false;    // server didn't accept the exit (yet) - let them try again
            this.candy = mine.candy || 0; this.score = mine.score || 0; this.coins = mine.coins || 0; this.money = mine.cents || 0;
            this.checkExit();
        }
        // other players on this level
        var seen = {};
        Object.keys(data.players || {}).forEach(function (uid) {
            var pl = data.players[uid], o = self.others[uid];
            if (!o) { o = self.others[uid] = { px: pl.x, py: pl.y }; self.say(pl.name + ' is on this level too!', 2200); }
            o.x = pl.x; o.y = pl.y; o.costume = pl.costume || 'kid'; o.facing = pl.facing; o.moving = pl.moving; o.name = pl.name; o.score = pl.score; o.candy = pl.candy; o.color = colorFor(uid);
            seen[uid] = 1;
        });
        Object.keys(this.others).forEach(function (uid) { if (!seen[uid]) delete self.others[uid]; });
        if (data.cleared && this.screen === 'play') this.clearStage(data.cleared);
    };

    // ------------------------------------------------------------------ camera
    Game.prototype.cameraTarget = function () {
        var p = this.player, vw = this.vw || 384, vh = this.vh || 288;
        var tx = p.px * TILE + 16 - vw / 2, ty = p.py * TILE + 16 - vh / 2 - 8;
        tx = W <= vw ? (W - vw) / 2 : Math.max(0, Math.min(W - vw, tx));
        ty = H <= vh ? (H - vh) / 2 : Math.max(-26, Math.min(H - vh, ty));   // -26: room under the HUD
        return { x: tx, y: ty };
    };
    Game.prototype.snapCamera = function () { if (this.player) { var t = this.cameraTarget(); this.cam.x = t.x; this.cam.y = t.y; } };

    Game.prototype.frame = function (ts) {
        requestAnimationFrame(this.raf);
        var visible = this.root.offsetParent !== null;
        var dt = Math.min(0.05, (ts - (this.last || ts)) / 1000);
        this.last = ts;
        if (!visible) { if (this.screen === 'play') Audio.stopMusic(); this.wasHidden = true; return; }
        if (this.wasHidden) { this.wasHidden = false; this.fit(); if (this.screen === 'play') Audio.startMusic(); }
        this.t += dt;
        if (this.screen === 'play') this.update(dt);
        if (this.stage && this.player && (this.screen === 'play' || this.screen === 'clear')) this.render(dt);
        else if (this.screen === 'title' || this.screen === 'select') this.drawBackdrop();
    };

    Game.prototype.update = function (dt) {
        var p = this.player, self = this;
        this.elapsed += dt;
        if (p.invuln > 0) p.invuln -= dt;
        if (this.shake > 0) this.shake -= dt;
        if (this.poof) { this.poof.t -= dt; if (this.poof.t <= 0) this.poof = null; }
        // respawn timers (offline drives them; online they're display-only countdowns)
        var online = this.isOnline();
        Object.keys(this.taken).forEach(function (k) {
            self.taken[k] -= dt;
            if (!online && self.taken[k] <= 0) {
                delete self.taken[k];
                var c = k.split(','), x = +c[0], y = +c[1];
                if (!(p.x === x && p.y === y)) self.grid[y][x] = self.base[y][x];
                else self.taken[k] = 0.5;   // don't respawn under the player
            }
        });
        var SPEED = p.costume === 'gill' && this.grid[p.y][p.x] === '~' ? 6 : 7.5;
        if (p.to) {
            p.prog += dt * SPEED;
            if (p.prog >= 1) { p.px = p.to.x; p.py = p.to.y; p.from = null; p.to = null; this.arrive(); }
            else { p.px = p.from.x + (p.to.x - p.from.x) * p.prog; p.py = p.from.y + (p.to.y - p.from.y) * p.prog; }
        }
        if (!p.to && this.screen === 'play') {
            var dir = (this.lastDir && this.keys[this.lastDir]) ? this.lastDir :
                this.keys.up ? 'up' : this.keys.down ? 'down' : this.keys.left ? 'left' : this.keys.right ? 'right' : null;
            if (dir) this.tryMove(dir);
        }
        var simulate = !online || this.isHost;
        this.ghosts.forEach(function (g, gi) {
            if (g.frog) return;
            if (!simulate) {
                var e = Math.min(1, dt * 10);
                g.px += (g.x - g.px) * e; g.py += (g.y - g.py) * e;
            } else {
                g.cd -= dt;
                if (g.moving) {
                    g.prog += dt * 2.6;
                    if (g.prog >= 1) { g.moving = false; g.px = g.x; g.py = g.y; }
                    else { g.px = g.fx + (g.x - g.fx) * g.prog; g.py = g.fy + (g.y - g.fy) * g.prog; }
                } else if (g.cd <= 0) {
                    g.cd = 0.15 + Math.random() * 0.25;
                    var zone = self.stage.zones[g.zone];
                    var opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(function (d) {
                        var nx = g.x + d[0], ny = g.y + d[1];
                        if (nx < zone.x0 || nx > zone.x1) return false;
                        return FLOOR[self.grid[ny][nx]] || self.base[ny][nx] === 'c' || self.opened[nx + ',' + ny];
                    });
                    if (opts.length) {
                        var chase = self.zoneOf(p.x) === g.zone && Math.abs(p.x - g.x) + Math.abs(p.y - g.y) <= 6 && p.invuln <= 0;
                        var d;
                        if (chase && Math.random() < 0.7) {
                            opts.sort(function (a, b) {
                                return (Math.abs(p.x - g.x - a[0]) + Math.abs(p.y - g.y - a[1])) - (Math.abs(p.x - g.x - b[0]) + Math.abs(p.y - g.y - b[1]));
                            });
                            d = opts[0];
                        } else d = pick(Math.random, opts);
                        g.fx = g.x; g.fy = g.y; g.x += d[0]; g.y += d[1]; g.prog = 0; g.moving = true;
                    }
                }
            }
            if (Math.abs(g.px - p.px) < 0.6 && Math.abs(g.py - p.py) < 0.6) {
                if (p.costume === 'witch') {
                    g.frog = true; Audio.frog(); self.popup(Math.round(g.px), Math.round(g.py), 'RIBBIT', '#86efac');
                    if (online) self.net.frogs.push('g' + gi); else self.score += 200;
                } else if (p.invuln <= 0) self.spooked();
            }
        });
        var oe = Math.min(1, dt * 12);
        Object.keys(this.others).forEach(function (uid) {
            var o = self.others[uid];
            if (Math.abs(o.x - o.px) > 2.5 || Math.abs(o.y - o.py) > 2.5) { o.px = o.x; o.py = o.y; }
            o.px += (o.x - o.px) * oe; o.py += (o.y - o.py) * oe;
        });
        this.popups = this.popups.filter(function (pp) { pp.life -= dt * 0.9; pp.y -= dt * 26; return pp.life > 0; });
        var target = this.cameraTarget(), ease = Math.min(1, dt * 8);
        this.cam.x += (target.x - this.cam.x) * ease;
        this.cam.y += (target.y - this.cam.y) * ease;
    };

    // ------------------------------------------------------------------ render
    Game.prototype.render = function () {
        var c = this.ctx, t = this.t, st = this.stage, p = this.player, self = this, k = this.scale;
        var vw = this.vw || 384, vh = this.vh || 288;
        var sx = 0, sy = 0;
        if (this.shake > 0) { sx = (Math.random() - 0.5) * 6; sy = (Math.random() - 0.5) * 6; }
        var camX = Math.round((this.cam.x + sx) * k) / k, camY = Math.round((this.cam.y + sy) * k) / k;
        c.setTransform(k, 0, 0, k, 0, 0);
        c.fillStyle = st.hood.sky; c.fillRect(0, 0, vw, vh);
        c.setTransform(k, 0, 0, k, -camX * k, -camY * k);

        var x0 = Math.max(0, Math.floor(camX / TILE) - 1), x1 = Math.min(COLS - 1, Math.ceil((camX + vw) / TILE) + 1);
        var y0 = Math.max(0, Math.floor(camY / TILE) - 1), y1 = Math.min(ROWS - 1, Math.ceil((camY + vh) / TILE) + 2);
        var n = st.def.n, x, y;
        for (y = y0; y <= y1; y++) for (x = x0; x <= x1; x++) {
            if (this.grid[y][x] === '~') drawWater(c, x, y, t, this.grid); else drawGround(c, n, x, y);
        }
        var entities = [];
        this.ghosts.forEach(function (g) { entities.push({ y: g.py, draw: function () { (g.frog ? drawFrog : drawGhost)(c, g.px * TILE + 16, g.py * TILE + 16, t, false); } }); });
        Object.keys(this.others).forEach(function (uid) {
            var o = self.others[uid];
            entities.push({ y: o.py, draw: function () {
                var ox = o.px * TILE + 16, oy = o.py * TILE + 16;
                ell(c, ox, oy + 14, 11, 4, 'rgba(0,0,0,0)', o.color);
                var row = self.grid[Math.round(o.py)];
                drawPlayer(c, ox, oy, o.costume, o.facing, t, row ? row[Math.round(o.px)] : '.', false, o.moving);
                c.font = '6px ' + PIXEL_FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
                var w = c.measureText(o.name).width + 8;
                roundRect(c, ox - w / 2, oy - 40, w, 10, 3, 'rgba(26,16,58,0.85)', o.color, 1.5);
                c.fillStyle = '#fff'; c.fillText(o.name, ox, oy - 35);
            } });
        });
        entities.push({ y: p.py, draw: function () {
            var under = self.grid[Math.round(p.py)][Math.round(p.px)];
            drawPlayer(c, p.px * TILE + 16, p.py * TILE + 16, p.costume, p.facing, t, under, p.invuln > 0, !!p.to);
        } });
        var spooky = n >= 3, warmRock = st.hood.wall === 'rock';
        for (y = y0; y <= y1; y++) {
            for (x = x0; x <= x1; x++) {
                var ch = this.grid[y][x];
                switch (ch) {
                    case '#': if (st.hood.wall === 'hedge') drawBush(c, x, y); else drawStone(c, x, y, warmRock); break;
                    case 'T': drawTree(c, x, y, spooky, t); break;
                    case 't': drawTomb(c, x, y); break;
                    case 'p': drawJackOLantern(c, x * TILE + 16, y * TILE + 18, 1, t, true); break;
                    case 'c': drawCandy(c, x, y, t); break;
                    case '$': drawCoin(c, x, y, t); break;
                    case 'U': drawCoinBox(c, x, y, t); break;
                    case 'G': drawGate(c, x, y); break;
                    case 'B': drawBoulder(c, x, y); break;
                    case 'g': drawTrash(c, x, y); break;
                    case 'X': drawExit(c, x, y, this.exitOpen, t); break;
                    case 'N': drawNpc(c, x, y, t); break;
                    case 'O':
                        if (this.guards[x + ',' + y] === 'frog') drawFrog(c, x * TILE + 16, y * TILE + 16, t);
                        else drawGhost(c, x * TILE + 16, y * TILE + 16, t, true);
                        break;
                    default:
                        if (TOKEN_COSTUME[ch]) drawToken(c, x, y, ch, t);
                }
            }
            st.houses.forEach(function (h) { if (h.y + 1 === y) drawHouse(c, h, !!self.visitedDoors[(h.x + 1) + ',' + (h.y + 1)], t); });
            entities.forEach(function (e) { if (Math.round(e.y) === y) e.draw(); });
        }
        if (this.poof) {
            var a = this.poof.t / 0.5;
            for (var i = 0; i < 8; i++) {
                var ang = i / 8 * Math.PI * 2, r = (1 - a) * 22;
                blob(c, this.poof.x * TILE + 16 + Math.cos(ang) * r, this.poof.y * TILE + 8 + Math.sin(ang) * r, 5 * a + 1, 'rgba(255,255,255,' + a + ')', false);
            }
        }
        this.renderLighting(camX, camY, vw, vh, x0, x1, y0, y1);
        c.setTransform(k, 0, 0, k, -camX * k, -camY * k);
        c.font = '8px ' + PIXEL_FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
        this.popups.forEach(function (pp) {
            c.globalAlpha = Math.max(0, Math.min(1, pp.life * 1.5));
            c.fillStyle = INK; c.fillText(pp.text, pp.x + 1, pp.y + 1); c.fillText(pp.text, pp.x - 1, pp.y + 1);
            c.fillStyle = pp.color; c.fillText(pp.text, pp.x, pp.y);
            c.globalAlpha = 1;
        });
        c.setTransform(k, 0, 0, k, 0, 0);
        this.renderHud(vw, vh);
    };

    Game.prototype.renderLighting = function (camX, camY, vw, vh, x0, x1, y0, y1) {
        var k = this.scale, st = this.stage, self = this;
        if (!this.lightCanvas) this.lightCanvas = document.createElement('canvas');
        var lc = this.lightCanvas;
        if (lc.width !== this.canvas.width || lc.height !== this.canvas.height) { lc.width = this.canvas.width; lc.height = this.canvas.height; }
        var l = lc.getContext('2d');
        l.setTransform(1, 0, 0, 1, 0, 0);
        l.globalCompositeOperation = 'source-over';
        l.clearRect(0, 0, lc.width, lc.height);
        l.fillStyle = 'rgba(6,4,24,' + DARKNESS[st.def.n] + ')';
        l.fillRect(0, 0, lc.width, lc.height);
        l.setTransform(k, 0, 0, k, -camX * k, -camY * k);
        l.globalCompositeOperation = 'destination-out';
        function light(x, y, r, strength) {
            var g = l.createRadialGradient(x, y, 0, x, y, r);
            g.addColorStop(0, 'rgba(0,0,0,' + strength + ')'); g.addColorStop(1, 'rgba(0,0,0,0)');
            l.fillStyle = g; l.fillRect(x - r, y - r, r * 2, r * 2);
        }
        var p = this.player;
        light(p.px * TILE + 16, p.py * TILE + 10, 120, 1);
        Object.keys(this.others).forEach(function (uid) { var o = self.others[uid]; light(o.px * TILE + 16, o.py * TILE + 10, 70, 0.7); });
        var flick = 0.85 + Math.sin(this.t * 9) * 0.1;
        for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) {
            var ch = this.grid[y][x];
            if (ch === 'p') light(x * TILE + 16, y * TILE + 16, 46, 0.8 * flick);
            else if (TOKEN_COSTUME[ch]) light(x * TILE + 16, y * TILE + 14, 34, 0.6);
            else if (ch === 'X' && this.exitOpen) light(x * TILE + 16, y * TILE + 16, 56, 0.9);
            else if (ch === 'c') light(x * TILE + 16, y * TILE + 16, 14, 0.35);
        }
        st.houses.forEach(function (h) {
            if (self.visitedDoors[(h.x + 1) + ',' + (h.y + 1)]) return;
            light(h.x * TILE + 48, h.y * TILE + 40, 70, 0.75 * flick);
        });
        this.ctx.setTransform(1, 0, 0, 1, 0, 0);
        this.ctx.drawImage(lc, 0, 0);
    };

    // In-canvas HUD in the style of the original: costume portrait, SCORE, a draining
    // TIME bar, coin and candy counters - plus who else is on this level.
    Game.prototype.renderHud = function (vw, vh) {
        var c = this.ctx, st = this.stage, p = this.player, self = this;
        var y = 5, h = 18, x = 5;
        function panel(px, w) {
            roundRect(c, px, y, w, h, 4, 'rgba(26,16,58,0.88)', '#9b8cff', 2);
            roundRect(c, px + 2.5, y + 2.5, w - 5, h - 5, 2, null, 'rgba(70,52,140,0.9)', 1);
        }
        function label(text, px, py, color, align) {
            c.font = '7px ' + PIXEL_FONT; c.textAlign = align || 'left'; c.textBaseline = 'middle';
            c.fillStyle = INK; c.fillText(text, px + 1, py + 1);
            c.fillStyle = color; c.fillText(text, px, py);
        }
        panel(x, 22);
        drawCostumeFace(c, x + 11, y + 10, p.costume, 0.62);
        x += 26;
        var scoreW = vw >= 400 ? 92 : 74;
        panel(x, scoreW);
        label('SCORE', x + 7, y + 9.5, '#c9b8ff');
        label(String(this.score), x + scoreW - 7, y + 9.5, '#ffffff', 'right');
        x += scoreW + 4;
        var right = vw - 5;
        var candyText = this.candy + '/' + st.quota, coinText = this.coins + '/' + this.coinsTotal;
        c.font = '7px ' + PIXEL_FONT;
        var candyW = c.measureText(candyText).width + 26, coinW = c.measureText(coinText).width + 22;
        var candyX = right - candyW, coinX = candyX - coinW - 2;
        roundRect(c, coinX, y, coinW, h, 4, 'rgba(10,6,24,0.55)');
        ell(c, coinX + 8, y + 9, 4, 5.5, '#f5b70a', INK); ell(c, coinX + 8, y + 9, 2, 3.5, '#ffd84a');
        label(coinText, coinX + 15, y + 9.5, '#ffe9a8');
        roundRect(c, candyX, y, candyW, h, 4, this.exitOpen ? 'rgba(22,101,52,0.75)' : 'rgba(10,6,24,0.55)');
        var cx = candyX + 10, cy = y + 9;
        c.fillStyle = '#ff4f9a'; c.strokeStyle = INK; c.lineWidth = 1.5;
        c.beginPath(); c.moveTo(cx - 4, cy); c.lineTo(cx - 8, cy - 3); c.lineTo(cx - 8, cy + 3); c.closePath(); c.fill(); c.stroke();
        c.beginPath(); c.moveTo(cx + 4, cy); c.lineTo(cx + 8, cy - 3); c.lineTo(cx + 8, cy + 3); c.closePath(); c.fill(); c.stroke();
        ell(c, cx, cy, 4.5, 4, '#ff7ab8', INK);
        label(candyText, candyX + 20, y + 9.5, this.exitOpen ? '#bbf7d0' : '#ffd1e8');
        var timeW = coinX - 4 - x;
        if (timeW > 50) {
            panel(x, timeW);
            label('TIME', x + 7, y + 9.5, '#c9b8ff');
            var bx = x + 40, bw = timeW - 47, frac = Math.max(0, 1 - this.elapsed / st.parSeconds);
            rect(c, bx, y + 6, bw, 6, 'rgba(10,6,24,0.9)');
            var col = frac > 0.4 ? '#d9cfff' : frac > 0.15 ? '#fbbf24' : '#f43f5e';
            rect(c, bx, y + 6, bw * frac, 6, col);
            c.fillStyle = 'rgba(26,16,58,0.55)';
            for (var i = bx + 3; i < bx + bw * frac; i += 4) c.fillRect(i, y + 6, 1, 6);
            if (frac <= 0) label('OVERTIME', bx + bw / 2, y + 9.5, '#fda4af', 'center');
        }
        // who's here (this level) + how many are elsewhere
        if (global.SBS_LOGGED_IN) {
            var here = Object.keys(this.others).map(function (uid) { return self.others[uid]; }).sort(function (a, b) { return b.score - a.score; });
            var elsewhere = (this.online || []).filter(function (o) { return !o.me && o.stage !== st.index; }).length;
            var ry = y + h + 5, rw = 110, rx = vw - 5 - rw;
            c.font = '6px ' + PIXEL_FONT; c.textBaseline = 'middle';
            roundRect(c, rx, ry, rw, 11, 3, 'rgba(26,16,58,0.8)', '#9b8cff', 1.5);
            c.textAlign = 'left'; c.fillStyle = '#c9b8ff'; c.fillText(this.isOnline() ? (here.length ? 'HERE: ' + (here.length + 1) : 'ONLINE') : 'OFFLINE', rx + 4, ry + 6);
            c.textAlign = 'right'; c.fillStyle = '#e6dcff'; c.fillText(elsewhere ? '+' + elsewhere + ' ELSEWHERE' : '', rx + rw - 4, ry + 6);
            here.slice(0, 5).forEach(function (o, i) {
                var yy = ry + 13 + i * 12;
                roundRect(c, rx, yy, rw, 11, 3, 'rgba(26,16,58,0.75)', o.color, 1.5);
                c.textAlign = 'left'; c.fillStyle = '#fff'; c.fillText(o.name.slice(0, 10), rx + 4, yy + 6);
                c.textAlign = 'right'; c.fillStyle = '#fde047'; c.fillText(o.candy + ' CANDY', rx + rw - 4, yy + 6);
            });
        }
        label(levelLabel(st.index) + '  ' + st.hood.name.toUpperCase(), 7, (vh || 288) - 9, 'rgba(230,220,255,0.75)');
    };

    // ------------------------------------------------------------------ mount
    var instance = null;
    global.TrickBeat = {
        mount: function (root) {
            if (instance || !root) return instance;
            instance = new Game(root);
            return instance;
        }
    };
})(typeof window !== 'undefined' ? window : globalThis);
