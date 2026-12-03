// Beneath the Bloom — Rootwood Valley (starting world prototype)
// World art: Pixel Crawler (Anokolisa), recoloured to the Art Bible palette. Farmer + creatures: existing game atlas.

const TILE = 16, MW = 80, MH = 56, WW = MW * TILE, WH = MH * TILE;
const $ = id => document.getElementById(id);
const cvs = $('c'), ctx = cvs.getContext('2d');
const atlas = new Image(); atlas.src = ATLAS_SRC;

// ---------- seeded randomness & noise ----------
let seed = 20261203;
function rnd() { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }
const rr = (a, b) => a + rnd() * (b - a);
const pick = a => a[Math.floor(rnd() * a.length)];
function hash(x, y) { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const s = t => t * t * (3 - 2 * t), u = s(xf), v = s(yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y) => vnoise(x, y) * 0.6 + vnoise(x * 2.1, y * 2.1) * 0.3 + vnoise(x * 4.3, y * 4.3) * 0.1;

// ---------- world layout ----------
const P = {
  house: { x: 232, y: 300 }, campfire: { x: 404, y: 318 }, tree: { x: 640, y: 300 }, crystal: { x: 742, y: 318 },
  town: { x: 1010, y: 372 }, start: { x: 232, y: 334 }, guide: { x: 300, y: 330 }, bridge: { x: 640, y: 0 }
};
const riverY = x => 640 + Math.sin(x / 170) * 26 + Math.sin(x / 61 + 1) * 7;
const RIVER_W = 26; // half width
P.bridge.y = riverY(640);
const PATHS = [ // [x,y] polylines, half-width
  [[[232, 304], [300, 322], [404, 336], [520, 330], [600, 316], [640, 314]], 13],
  [[[640, 314], [720, 336], [820, 352], [905, 366]], 13],
  [[[640, 314], [632, 420], [648, 520], [640, P.bridge.y - 20]], 12],
  [[[640, P.bridge.y + 20], [636, 760], [650, WH + 20]], 12],
  [[[232, 304], [210, 330], [214, 352]], 9],
  [[[404, 336], [416, 380], [452, 430], [520, 470]], 8],
];
const SQUARE = { x: 1010, y: 372, rx: 150, ry: 104 };
const FARM = { x0: 150, y0: 362, x1: 330, y1: 470 };
const PLOTS = [[872, 286, 104, 70, 'Forge'], [1042, 286, 104, 70, 'Workshop'], [872, 420, 104, 70, 'Store'], [1042, 420, 104, 70, 'Clinic']];

function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l)) : 0;
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}
function pathDist(x, y) {
  let best = 1e9;
  for (const [pts, w] of PATHS) for (let i = 0; i < pts.length - 1; i++) {
    const d = segDist(x, y, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]) - w;
    if (d < best) best = d;
  }
  return best;
}
const squareDist = (x, y) => (Math.hypot((x - SQUARE.x) / SQUARE.rx, (y - SQUARE.y) / SQUARE.ry) - 1) * Math.min(SQUARE.rx, SQUARE.ry);
const riverDist = (x, y) => Math.abs(y - riverY(x)) - RIVER_W - (fbm(x / 23, y / 23) - .5) * 8;
const onBridge = (x, y) => Math.abs(x - 640) < 22 && Math.abs(y - P.bridge.y) < RIVER_W + 18;

// ---------- sprite helpers ----------
function spr(name, k, x, y, flip, alpha) {
  const s = SPR[name]; if (!s) return;
  const f = s.f[k % s.f.length], ax = s.a[0], ay = s.a[1];
  if (alpha !== undefined) ctx.globalAlpha = alpha;
  if (flip) { ctx.save(); ctx.translate(Math.round(x), 0); ctx.scale(-1, 1); ctx.drawImage(atlas, f[0], f[1], f[2], f[3], -ax, Math.round(y - ay), f[2], f[3]); ctx.restore(); }
  else ctx.drawImage(atlas, f[0], f[1], f[2], f[3], Math.round(x - ax), Math.round(y - ay), f[2], f[3]);
  if (alpha !== undefined) ctx.globalAlpha = 1;
}
const sprSize = n => SPR[n].f[0];

// ---------- objects ----------
const objs = [], cols = [], lights = [], inter = [];
function obj(name, x, y, o = {}) { const a = { name, x, y, ...o }; objs.push(a); return a; }
function col(x0, y0, x1, y1) { cols.push([x0, y0, x1, y1]); }
const occ = new Uint8Array(MW * MH);
function block(x0, y0, x1, y1) { for (let ty = Math.max(0, y0 / TILE | 0); ty <= Math.min(MH - 1, y1 / TILE | 0); ty++) for (let tx = Math.max(0, x0 / TILE | 0); tx <= Math.min(MW - 1, x1 / TILE | 0); tx++) occ[ty * MW + tx] = 1; }
function free(x, y, pad = 0) {
  if (x < 8 || y < 8 || x > WW - 8 || y > WH - 8) return false;
  if (pathDist(x, y) < 6 + pad || squareDist(x, y) < 4 + pad || riverDist(x, y) < 6 + pad) return false;
  if (x > FARM.x0 - 24 && x < FARM.x1 + 34 && y > FARM.y0 - 14 && y < FARM.y1 + 40) return false;
  if (x > 846 && x < 1176 && y > 250 && y < 520) return false;
  return !occ[(y / TILE | 0) * MW + (x / TILE | 0)];
}

function buildWorld() {
  // Home
  obj('house', P.house.x, P.house.y, { shadow: 64 });
  col(P.house.x - 64, P.house.y - 38, P.house.x + 64, P.house.y - 2);
  block(P.house.x - 72, P.house.y - 150, P.house.x + 72, P.house.y + 6);
  for (const dx of [-38, 38]) lights.push({ x: P.house.x + dx, y: P.house.y - 28, r: 34, c: '255,190,110', night: 1, flick: .05 });
  lights.push({ x: P.house.x, y: P.house.y - 4, r: 40, c: '255,180,100', night: 1, flick: .04 });
  inter.push({ x: P.house.x, y: P.house.y + 6, r: 22, name: 'Home', verb: 'Look', mark: 70, text: ['The house you grew up in. The door still sticks in damp weather, and the porch light still hums.', 'Somewhere inside is the bed you woke up in this morning, after the knock at the door.'] });
  obj('workbench', P.house.x - 96, P.house.y + 2, { shadow: 26 }); col(P.house.x - 118, P.house.y - 18, P.house.x - 74, P.house.y + 2); block(P.house.x - 124, P.house.y - 40, P.house.x - 70, P.house.y + 6);
  inter.push({ x: P.house.x - 96, y: P.house.y + 10, r: 22, name: 'Workbench', verb: 'Look', text: ['Your old workbench. Bram the blacksmith could do a lot with a bench like this — if anyone can find him.'] });
  obj('planter', P.house.x + 82, P.house.y + 2); obj('sack', P.house.x + 98, P.house.y); obj('crate_lid', P.house.x - 70, P.house.y + 8);
  block(P.house.x + 66, P.house.y - 10, P.house.x + 108, P.house.y + 6);

  // Farm: tilled rows of crops at different stages, scarecrow, fence
  const crops = ['carrot', 'beet', 'lettuce', 'broccoli', 'onion'];
  let row = 0;
  for (let y = FARM.y0 + 14; y < FARM.y1 - 4; y += 20, row++) {
    const kind = crops[row % crops.length];
    for (let x = FARM.x0 + 16; x < FARM.x1 - 8; x += 16) {
      if (Math.abs(x - 240) < 12 && Math.abs(y - 414) < 14) continue;
      const stage = Math.min(3, Math.floor(hash(x, y) * 3 + (x > 250 ? 1 : 0.4)));
      obj(kind + '_' + stage, x, y, { sway: 1 });
    }
  }
  obj('scarecrow', 240, 418, { shadow: 12 }); col(234, 410, 246, 418);
  for (let x = FARM.x0; x <= FARM.x1; x += 32) { obj('fence_h', x + 16, FARM.y1 + 14); }
  for (let y = FARM.y0 + 8; y <= FARM.y1 + 6; y += 32) { obj('fence_post', FARM.x0 - 4, y + 32); obj('fence_post', FARM.x1 + 20, y + 32); }
  col(FARM.x0 - 8, FARM.y1 + 6, FARM.x1 + 24, FARM.y1 + 16); col(FARM.x0 - 8, FARM.y0, FARM.x0 + 0, FARM.y1 + 16); col(FARM.x1 + 16, FARM.y0, FARM.x1 + 24, FARM.y1 + 16);
  inter.push({ x: 240, y: 430, r: 26, name: 'Your farm', verb: 'Look', text: ['Carrots, beetroot, lettuce, broccoli and onions — the old family plot, coming back to life.', 'Whatever grows here feeds you before every trip beneath the tree.'] });

  // Campfire & logs
  obj('campfire', P.campfire.x, P.campfire.y, { anim: 7 }); col(P.campfire.x - 10, P.campfire.y - 8, P.campfire.x + 10, P.campfire.y + 2);
  obj('log', P.campfire.x - 26, P.campfire.y + 6); obj('log', P.campfire.x + 26, P.campfire.y - 14); obj('log_short', P.campfire.x + 2, P.campfire.y + 22);
  block(P.campfire.x - 44, P.campfire.y - 26, P.campfire.x + 44, P.campfire.y + 26);
  lights.push({ x: P.campfire.x, y: P.campfire.y - 8, r: 70, c: '255,150,70', night: .15, flick: .16 });
  inter.push({ x: P.campfire.x, y: P.campfire.y + 10, r: 26, name: 'Campfire', verb: 'Rest', text: ['You sit for a while. The fire pops, the petals drift past, and the valley feels a little less empty.'] });

  // The Ancient Tree, its root hollow and the settlement crystal
  obj('ancient_tree', P.tree.x, P.tree.y, { shadow: 120, ancient: 1 });
  col(P.tree.x - 78, P.tree.y - 58, P.tree.x + 78, P.tree.y - 10);
  block(P.tree.x - 120, P.tree.y - 260, P.tree.x + 120, P.tree.y + 4);
  lights.push({ x: P.tree.x, y: P.tree.y - 20, r: 66, c: '110,230,210', night: .35, flick: .08, pulse: 1 });
  inter.push({ x: P.tree.x, y: P.tree.y + 2, r: 30, name: 'The Ancient Tree', verb: 'Enter', mark: 50, text: ['Its roots part around a hollow full of cool green light. Far below, something breathes.', 'The Hollow is the first place the tree can reach. It will close behind you until you come back.'], go: 'Hollow-expedition.html' });
  obj('crystal', P.crystal.x, P.crystal.y, { shadow: 18 }); col(P.crystal.x - 14, P.crystal.y - 10, P.crystal.x + 14, P.crystal.y);
  block(P.crystal.x - 22, P.crystal.y - 50, P.crystal.x + 22, P.crystal.y + 6);
  lights.push({ x: P.crystal.x, y: P.crystal.y - 26, r: 46, c: '120,200,255', night: .25, flick: .03, pulse: 1 });
  inter.push({ x: P.crystal.x, y: P.crystal.y + 8, r: 22, name: 'Settlement crystal', verb: 'Look', text: ['The settlement crystal. It was here long before you were, humming beside the tree.', 'Once the guardians wake, whatever comes up through the roots at night will come for it first.'] });

  // Town site: cobbled square, marked plots, lanterns and a notice board
  for (const [x, y, w, h, name] of PLOTS) {
    obj('__plot', x + w / 2, y + h, { w, h, x0: x, y0: y, label: name, flat: 1 });
    obj('pebble_' + Math.floor(hash(x, y) * 6), x + w - 10, y + h - 6); obj('rock_a', x + 12, y + h - 4);
  }
  obj('__board', 1010, 360, {}); col(996, 350, 1024, 360);
  inter.push({ x: 1010, y: 372, r: 26, name: 'Town notice board', verb: 'Read', text: ['“PLOTS RESERVED — Forge · Workshop · Store · Clinic.” The writing is your own, from yesterday.', 'Everyone who lived here is lost somewhere beneath the tree. Each one you bring home can rebuild their trade.'] });
  for (const [x, y] of [[868, 270], [1150, 270], [868, 500], [1150, 500], [960, 372], [1060, 372]]) {
    obj('__lantern', x, y); col(x - 2, y - 3, x + 2, y);
    lights.push({ x, y: y - 22, r: 44, c: '255,200,120', night: 1, flick: .06 });
  }
  obj('bench', 1010, 476, { shadow: 26 }); col(984, 466, 1036, 476);
  obj('rock_big', 1168, 392, { shadow: 20 }); obj('log', 1150, 410); obj('log', 1162, 416);

  // River bridge
  col(616, P.bridge.y - RIVER_W - 14, 618, P.bridge.y + RIVER_W + 14); col(662, P.bridge.y - RIVER_W - 14, 664, P.bridge.y + RIVER_W + 14);

  // Guide (stand-in art) and Flickit (stand-in)
  inter.push({ npc: 1, mark: 36, x: P.guide.x, y: P.guide.y, r: 22, name: 'The guide', verb: 'Talk', text: ['There you are. Sleep well? Good — the tree has been restless all night.', 'Your farm first, your town next, then the roots. Every villager we lost is somewhere down there.', 'Take Flickit. Neither of you should go into the Hollow alone.'] });

  // Forest border: big trees along the edges (dense), lighter towards the middle
  const edge = [];
  for (let x = -20; x < WW + 40; x += 34) edge.push([x + rr(-8, 8), rr(70, 120)]);
  for (let x = -20; x < WW + 40; x += 40) edge.push([x + rr(-8, 8), rr(126, 190)]);
  for (let y = 180; y < WH; y += 40) { edge.push([rr(10, 60), y + rr(-8, 8)]); edge.push([WW - rr(10, 60), y + rr(-8, 8)]); }
  for (let x = 0; x < WW; x += 38) edge.push([x + rr(-8, 8), WH - rr(6, 40)]);
  for (const [x, y] of edge) {
    if (!free(x, y, 10)) continue;
    const n = pick(['oak_big', 'oak_big', 'oak', 'pine_big', 'pine', 'pine_dark', 'birch', 'oak_big_gold']);
    obj(n, x, y, { shadow: sprSize(n)[2] * .35, tree: 1, sway: 1 }); col(x - 7, y - 6, x + 7, y); block(x - 14, y - 26, x + 14, y + 6);
  }
  // Groves scattered across the valley
  for (let i = 0; i < 70; i++) {
    const x = rr(40, WW - 40), y = rr(170, WH - 40);
    if (!free(x, y, 18)) continue;
    const n = pick(['oak', 'pine_small', 'pine', 'oak', 'birch', 'stump', 'pine_small']);
    obj(n, x, y, { shadow: sprSize(n)[2] * .35, tree: n !== 'stump', sway: 1 }); col(x - 6, y - 5, x + 6, y); block(x - 12, y - 20, x + 12, y + 6);
  }
  // Bushes, rocks, ferns, flowers, mushrooms
  const scatter = (names, count, pad, opt = {}) => {
    for (let i = 0; i < count; i++) {
      const x = rr(20, WW - 20), y = rr(150, WH - 20);
      if (!free(x, y, pad)) continue;
      const n = pick(names); obj(n, x, y, opt);
      if (opt.solid) { const w = sprSize(n)[2]; col(x - w * .35, y - 6, x + w * .35, y); block(x - w / 2, y - 10, x + w / 2, y + 4); }
    }
  };
  scatter(['bush_a', 'bush_b', 'bush_c', 'bush_d', 'bush_big', 'bush_lime'], 120, 4, { solid: 1, shadow: 14, sway: 1 });
  scatter(['rock_big', 'rock_tall', 'rock_a', 'rock_b', 'rock_c', 'rock_d'], 34, 4, { solid: 1, shadow: 12 });
  scatter(['fern_a', 'fern_b', 'fern_c', 'fern_d', 'sprout_a', 'sprout_b', 'sprout_c', 'sprout_d'], 260, 0, { sway: 1 });
  scatter(['pebble_0', 'pebble_1', 'pebble_2', 'pebble_3', 'pebble_4', 'pebble_5'], 90, 0, { flat: 1 });
  scatter(['mushroom_big', 'mushroom_red', 'mushroom_blue', 'mushroom_red'], 26, 0, {});
  scatter(['foxglove', 'foxglove_s'], 24, 0, { sway: 1 });
  for (let k = 0; k < 40; k++) { // flower patches
    const cx = rr(60, WW - 60), cy = rr(180, WH - 60), f = Math.floor(rnd() * 13);
    for (let i = 0; i < 6; i++) { const x = cx + rr(-18, 18), y = cy + rr(-10, 10); if (free(x, y)) obj('flower_' + ((f + (i % 2)) % 13), x, y, { sway: 1, flower: 1 }); }
  }
  // Riverbank reeds
  for (let x = 10; x < WW; x += rr(14, 34)) {
    if (Math.abs(x - 640) < 40) continue;
    for (const side of [-1, 1]) { const y = riverY(x) + side * (RIVER_W + 4); if (rnd() < .6) obj(pick(['reeds', 'cattail', 'cattail_s']), x + rr(-4, 4), y + (side > 0 ? 8 : 2), { sway: 1 }); }
  }
}

// ---------- ground & water pre-render ----------
let ground, waterFrames = [], tileData = {};
function tilePixels(name) {
  const c = document.createElement('canvas'); c.width = 16; c.height = 16; const g = c.getContext('2d'); const out = [];
  for (const f of SPR[name].f) { g.clearRect(0, 0, 16, 16); g.drawImage(atlas, f[0], f[1], 16, 16, 0, 0, 16, 16); out.push(g.getImageData(0, 0, 16, 16).data); }
  return out;
}
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const C = { d0: hex('#A85F46'), d1: hex('#B5754D'), d2: hex('#C18452'), pebble: hex('#978072'), g0: hex('#37854E'), g1: hex('#479757'), g2: hex('#53A65D'), edgeDark: hex('#6B4B30'), lip: hex('#37854E'), lipLight: hex('#479757'), blade: [hex('#53A65D'), hex('#53A65D'), hex('#64B63B'), hex('#37854E')], soil: hex('#6B4B30'), soilD: hex('#5C4A44'), soilL: hex('#7B5B3A'), bank: hex('#7B5B3A'), sand: hex('#AA8F5A'), stoneEdge: hex('#565972') };

function buildGround() {
  for (const n of ['grass', 'dirt', 'cobble', 'water']) tileData[n] = tilePixels(n);
  const g = document.createElement('canvas'); g.width = WW; g.height = WH; const gc = g.getContext('2d');
  const img = gc.createImageData(WW, WH), d = img.data;
  for (let y = 0; y < WH; y++) for (let x = 0; x < WW; x++) {
    const i = (y * WW + x) * 4, tx = x >> 4, ty = y >> 4, lx = x & 15, ly = y & 15;
    const o = (ly * 16 + lx) * 4;
    // grass: Art Bible greens, clustered with noise and a soft dither at the cluster edges
    const n = fbm(x / 13, y / 13) + (hash(x, y) - .5) * .09, m = fbm(x / 70 + 9, y / 70);
    let [r, gg, b] = n < .36 ? C.g0 : n > .64 ? C.g2 : C.g1;
    if (m > .63 && n > .5 && hash(x * 7, y) > .5) [r, gg, b] = C.g2;
    if (m < .3 && n < .5 && hash(x, y * 5) > .55) [r, gg, b] = C.g0;
    // path / square / farm / river bank
    const pd = pathDist(x, y) + (fbm(x / 9, y / 9) - .5) * 7;
    const sd = squareDist(x, y) + (fbm(x / 11, y / 11) - .5) * 9;
    const rd = riverDist(x, y);
    const inFarm = x > FARM.x0 && x < FARM.x1 && y > FARM.y0 && y < FARM.y1;
    if (sd < 0) { const t = tileData.cobble[Math.floor(hash(tx + 99, ty) * 6)]; r = t[o]; gg = t[o + 1]; b = t[o + 2]; if (sd > -1.6) [r, gg, b] = C.stoneEdge; }
    else if (sd < 1.4) [r, gg, b] = C.lip;
    else if (pd < 0) { const dn = fbm(x / 7 + 40, y / 7) + (hash(x, y) - .5) * .12; [r, gg, b] = dn < .38 ? C.d0 : dn > .66 ? C.d2 : C.d1; if (hash(x * 3, y * 7) > .985) [r, gg, b] = C.pebble; if (pd > -1.5) [r, gg, b] = C.edgeDark; else if (pd > -3 && hash(x, y) > .5) [r, gg, b] = C.d0; }
    else if (pd < 1.3) [r, gg, b] = C.lip;
    if (inFarm) { const fy = (y - FARM.y0) % 20; [r, gg, b] = fy < 2 ? C.soilD : fy < 10 ? C.soil : fy < 12 ? C.soilL : C.soil; if (hash(x, y) > .93) [r, gg, b] = C.soilD; }
    if (rd < 4 && rd >= 0) [r, gg, b] = rd < 1.5 ? C.bank : C.sand;
    d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = 255;
  }
  // grass blades & tiny flowers
  for (let k = 0; k < 9000; k++) {
    const x = rr(0, WW) | 0, y = rr(0, WH) | 0;
    if (pathDist(x, y) < 3 || squareDist(x, y) < 3 || riverDist(x, y) < 5) continue;
    if (x > FARM.x0 - 2 && x < FARM.x1 + 2 && y > FARM.y0 - 2 && y < FARM.y1 + 2) continue;
    const c = pick(C.blade), h = 1 + (rnd() * 3 | 0);
    for (let j = 0; j < h; j++) { const i = ((y - j) * WW + x) * 4; if (i < 0) continue; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; }
    if (rnd() < .06) { const fc = pick([hex('#F8F8F8'), hex('#F2B22B'), hex('#D8D0E0'), hex('#B57972')]); const i = ((y - h) * WW + x) * 4; if (i >= 0) { d[i] = fc[0]; d[i + 1] = fc[1]; d[i + 2] = fc[2]; } }
  }
  gc.putImageData(img, 0, 0);
  ground = g;

  // Water: 4 animated frames of the river band
  const y0 = Math.floor(Math.min(...Array.from({ length: WW }, (_, x) => riverY(x))) - RIVER_W - 8);
  const y1 = Math.ceil(Math.max(...Array.from({ length: WW }, (_, x) => riverY(x))) + RIVER_W + 8);
  for (let f = 0; f < 4; f++) {
    const c = document.createElement('canvas'); c.width = WW; c.height = y1 - y0; const wc = c.getContext('2d');
    const im = wc.createImageData(WW, y1 - y0), wd = im.data;
    for (let y = y0; y < y1; y++) for (let x = 0; x < WW; x++) {
      const rd = riverDist(x, y); if (rd >= 0) continue;
      const wy = y + Math.round(Math.sin((x + f * 4) / 9) * 1.5), t = tileData.water[(Math.floor(hash(x >> 4, wy >> 4) * 4))];
      const o = (((wy & 15) * 16) + ((x + f * 2) & 15)) * 4, i = ((y - y0) * WW + x) * 4;
      let r = t[o], gg = t[o + 1], b = t[o + 2];
      if (rd > -3) { r = 0x5B; gg = 0xC9; b = 0xD2; }                // shallow edge
      else if (rd > -5 && ((x + f) % 5) < 3) { r = 0xEB; gg = 0xE4; b = 0xF2; } // foam line
      else if (rd < -16) { r = Math.max(0, r - 18); gg = Math.max(0, gg - 14); b = Math.max(0, b - 6); } // deeper middle
      wd[i] = r; wd[i + 1] = gg; wd[i + 2] = b; wd[i + 3] = 255;
    }
    wc.putImageData(im, 0, 0); waterFrames.push({ c, y0 });
  }
  // Lily pads
  for (let k = 0; k < 26; k++) { const x = rr(20, WW - 20); if (Math.abs(x - 640) < 50) continue; const y = riverY(x) + rr(-RIVER_W + 8, RIVER_W - 8); lilies.push({ x, y, s: rnd() < .3 ? 1 : 0, flower: rnd() < .35 }); }
}

// ---------- particles & critters ----------
const parts = [], lilies = [], flies = [], butterflies = [], clouds = [];
function emit(p) { if (parts.length < 900) parts.push(p); }
let wind = 0;

// ---------- player, companion, camera ----------
const pl = { x: P.start.x, y: P.start.y, face: 'front', moving: 0, step: 0, swing: 0 };
const fox = { x: P.start.x + 18, y: P.start.y + 10, flip: 0 };
const guide = { x: P.guide.x, y: P.guide.y };
const cam = { x: pl.x, y: pl.y };
let scale = 3, VW = 300, VH = 200, dpr = 1;
function resize() {
  dpr = Math.min(3, window.devicePixelRatio || 1);
  const W = innerWidth * dpr, H = innerHeight * dpr;
  scale = Math.max(1, Math.floor(Math.min(W, H) / 250));
  VW = Math.ceil(W / scale); VH = Math.ceil(H / scale);
  cvs.width = VW; cvs.height = VH;
  cvs.style.width = (VW * scale / dpr) + 'px'; cvs.style.height = (VH * scale / dpr) + 'px';
  ctx.imageSmoothingEnabled = false;
}
addEventListener('resize', resize);

// ---------- input: keyboard, touch stick, action button ----------
const keys = {};
addEventListener('keydown', e => { keys[e.key.toLowerCase()] = 1; if ([' ', 'e', 'enter'].includes(e.key.toLowerCase())) { e.preventDefault(); doAction(); } });
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = 0; });
const stick = { on: 0, id: null, sx: 0, sy: 0, dx: 0, dy: 0 };
cvs.addEventListener('pointerdown', e => {
  if (talking) return;
  stick.on = 1; stick.id = e.pointerId; stick.sx = e.clientX; stick.sy = e.clientY; stick.dx = stick.dy = 0;
  const s = $('stick'); s.style.display = 'block'; s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px'; s.firstChild.style.transform = '';
  $('hint').style.opacity = 0;
});
addEventListener('pointermove', e => {
  if (!stick.on || e.pointerId !== stick.id) return;
  let dx = e.clientX - stick.sx, dy = e.clientY - stick.sy; const l = Math.hypot(dx, dy), m = 44;
  if (l > m) { dx *= m / l; dy *= m / l; }
  stick.dx = dx / m; stick.dy = dy / m; $('stick').firstChild.style.transform = `translate(${dx}px,${dy}px)`;
});
const endStick = e => { if (e.pointerId === stick.id) { stick.on = 0; stick.dx = stick.dy = 0; $('stick').style.display = 'none'; } };
addEventListener('pointerup', endStick); addEventListener('pointercancel', endStick);
$('act').addEventListener('pointerdown', e => { e.stopPropagation(); doAction(); });

// ---------- dialogue ----------
let talking = null, near = null;
function doAction() {
  if (talking) { advance(); return; }
  if (near) { talking = { it: near, i: 0 }; showTalk(); }
}
function showTalk() {
  const { it, i } = talking; $('hint').style.display = 'none'; $('talk').style.display = 'block'; $('talk-name').textContent = it.name; $('talk-text').textContent = it.text[i];
  const row = $('talk-btns'); row.replaceChildren();
  const btn = (label, f, ghost) => { const b = document.createElement('button'); b.textContent = label; if (ghost) b.className = 'ghost'; b.onclick = f; row.append(b); };
  if (i < it.text.length - 1) btn('Next', advance);
  else { if (it.go) { btn('Stay here', closeTalk, 1); btn('Go into the Hollow', () => { location.href = it.go; }); } else btn('Close', closeTalk); }
  $('act').classList.remove('on');
}
function advance() { if (!talking) return; if (talking.i < talking.it.text.length - 1) { talking.i++; showTalk(); } else if (!talking.it.go) closeTalk(); }
function closeTalk() { talking = null; $('talk').style.display = 'none'; }

// ---------- collision ----------
function blocked(x, y) {
  if (x < 6 || y < 150 || x > WW - 6 || y > WH - 4) return true;
  if (riverDist(x, y) < -2 && !onBridge(x, y)) return true;
  for (const c of cols) if (x > c[0] - 4 && x < c[2] + 4 && y > c[1] - 2 && y < c[3] + 2) return true;
  if (Math.hypot(x - guide.x, y - guide.y) < 8) return true;
  return false;
}

// ---------- time of day ----------
const DAY_LEN = 360; // seconds for a full day
let tod = .36;        // 0 dawn · .25 noon · .5 dusk · .75 midnight
const STAGES = [[0, 'Dawn'], [.08, 'Morning'], [.2, 'Midday'], [.33, 'Afternoon'], [.46, 'Dusk'], [.56, 'Night'], [.92, 'Before dawn']];
$('clock').onclick = () => { tod = (tod + .125) % 1; };
function sky() {
  // returns multiply tint [r,g,b] and darkness 0..1
  const keysT = [[0, [255, 205, 190], .25], [.1, [255, 250, 240], 0], [.3, [255, 255, 255], 0], [.42, [255, 222, 180], .02], [.5, [235, 150, 140], .25], [.58, [92, 104, 170], .62], [.85, [80, 92, 160], .68], [.97, [170, 150, 190], .4], [1, [255, 205, 190], .25]];
  for (let i = 0; i < keysT.length - 1; i++) {
    const [a, ca, da] = keysT[i], [b, cb, db] = keysT[i + 1];
    if (tod >= a && tod <= b) { const t = (tod - a) / (b - a); return [ca.map((v, k) => v + (cb[k] - v) * t), da + (db - da) * t]; }
  }
  return [[255, 255, 255], 0];
}

// ---------- update ----------
let last = performance.now(), T = 0;
function update(dt) {
  T += dt; tod = (tod + dt / DAY_LEN) % 1;
  wind = Math.sin(T * .23) * .6 + Math.sin(T * .71) * .25 + .35;
  // movement
  let mx = 0, my = 0;
  if (!talking) {
    mx = (keys['arrowright'] || keys['d'] ? 1 : 0) - (keys['arrowleft'] || keys['a'] ? 1 : 0) + stick.dx;
    my = (keys['arrowdown'] || keys['s'] ? 1 : 0) - (keys['arrowup'] || keys['w'] ? 1 : 0) + stick.dy;
  }
  const l = Math.hypot(mx, my); pl.moving = l > .15;
  if (pl.moving) {
    const sp = 74 * Math.min(1, l) / Math.max(1, l);
    const nx = pl.x + mx * sp * dt, ny = pl.y + my * sp * dt;
    if (!blocked(nx, pl.y)) pl.x = nx; if (!blocked(pl.x, ny)) pl.y = ny;
    pl.face = Math.abs(mx) > Math.abs(my) ? (mx < 0 ? 'left' : 'right') : (my < 0 ? 'back' : 'front');
    pl.step += dt * 9;
    if (Math.random() < dt * 9) emit({ k: 'dust', x: pl.x + rr(-3, 3), y: pl.y, vx: -mx * 8 + rr(-4, 4), vy: rr(-6, -2), life: .5, t: 0 });
  }
  // companion follows
  const fdx = pl.x - 16 * (pl.face === 'right' ? 1 : pl.face === 'left' ? -1 : 0) - fox.x, fdy = pl.y + 8 - fox.y, fl = Math.hypot(fdx, fdy);
  if (fl > 14) { fox.x += fdx / fl * Math.min(fl - 10, 90 * dt); fox.y += fdy / fl * Math.min(fl - 10, 90 * dt); fox.flip = fdx < 0; fox.moving = 1; } else fox.moving = 0;
  // camera
  cam.x += (pl.x - cam.x) * Math.min(1, dt * 5); cam.y += (pl.y - 20 - cam.y) * Math.min(1, dt * 5);
  // nearest interactable
  near = null; let bd = 1e9;
  for (const it of inter) { const d = Math.hypot(pl.x - it.x, pl.y - it.y); if (d < it.r && d < bd) { bd = d; near = it; } }
  const act = $('act'); if (near && !talking) { act.textContent = near.verb; act.classList.add('on'); } else act.classList.remove('on');

  const [, dark] = sky(), night = Math.max(0, (dark - .2) / .5);
  // emitters
  if (Math.random() < dt * 14) { // blossom petals from the ancient tree canopy
    emit({ k: 'petal', x: P.tree.x + rr(-140, 140), y: P.tree.y - rr(120, 250), vx: rr(4, 12), vy: rr(6, 14), life: rr(6, 11), t: 0, ph: rr(0, 6), col: pick(['#EBE4F2', '#D8D0E0', '#C49D85', '#F8F8F8', '#B57972']), z: rr(20, 70) });
  }
  if (Math.random() < dt * 2.2) { // drifting petals across the whole valley
    emit({ k: 'petal', x: cam.x - VW / 2 - 10, y: cam.y + rr(-VH / 2, VH / 2) - 40, vx: rr(14, 24), vy: rr(2, 6), life: rr(8, 14), t: 0, ph: rr(0, 6), col: pick(['#EBE4F2', '#D8D0E0', '#B57972']), z: rr(30, 80) });
  }
  if (Math.random() < dt * 1.5) { // leaves from forest trees in view
    const trees = objs.filter(o => o.tree && Math.abs(o.x - cam.x) < VW / 2 + 40 && Math.abs(o.y - cam.y) < VH / 2 + 80);
    if (trees.length) { const t = pick(trees), s = sprSize(t.name); emit({ k: 'leaf', x: t.x + rr(-s[2] / 3, s[2] / 3), y: t.y - rr(s[3] * .4, s[3] * .8), vx: rr(3, 10), vy: rr(8, 14), life: rr(4, 7), t: 0, ph: rr(0, 6), col: pick(['#64B63B', '#9BC246', '#479757', '#E8BB5B']), z: rr(10, 40) }); }
  }
  if (Math.random() < dt * 3) emit({ k: 'smoke', x: P.house.x + 50, y: P.house.y - 152, vx: rr(-2, 2), vy: rr(-10, -6), life: rr(3, 4.5), t: 0, s: rr(1.5, 2.5) });
  if (Math.random() < dt * 9) emit({ k: 'ember', x: P.campfire.x + rr(-5, 5), y: P.campfire.y - 12, vx: rr(-4, 4), vy: rr(-30, -16), life: rr(.8, 1.7), t: 0 });
  if (Math.random() < dt * 2) emit({ k: 'smoke', x: P.campfire.x + rr(-2, 2), y: P.campfire.y - 18, vx: rr(-2, 2), vy: rr(-12, -8), life: rr(2, 3), t: 0, s: rr(1, 1.6), a: .25 });
  if (Math.random() < dt * 16) { const a = rr(0, Math.PI * 2), r = rr(4, 30); emit({ k: 'mote', x: P.tree.x + Math.cos(a) * r, y: P.tree.y - 10 + Math.sin(a) * r * .3, vx: rr(-3, 3), vy: rr(-18, -8), life: rr(1.5, 3), t: 0, col: pick(['#5BC9D2', '#9BC246', '#EBE4F2']) }); }
  if (Math.random() < dt * 4) emit({ k: 'twinkle', x: P.crystal.x + rr(-16, 16), y: P.crystal.y - rr(8, 50), life: rr(.5, 1.1), t: 0, col: pick(['#F8F8F8', '#5BC9D2']) });
  if (Math.random() < dt * 8) { const x = cam.x + rr(-VW / 2, VW / 2), y = riverY(x) + rr(-RIVER_W + 3, RIVER_W - 3); if (riverDist(x, y) < -4) emit({ k: 'glint', x, y, life: rr(.3, .7), t: 0 }); }
  if (Math.random() < dt * 1.4 && lilies.length) { const l = pick(lilies); emit({ k: 'ripple', x: l.x + rr(-6, 6), y: l.y + rr(-2, 2), life: 1.6, t: 0 }); }
  if (Math.random() < dt * (3 - night * 2.6)) emit({ k: 'pollen', x: cam.x + rr(-VW / 2, VW / 2), y: cam.y + rr(-VH / 2, VH / 2), vx: rr(2, 6), vy: rr(-3, 1), life: rr(3, 6), t: 0, ph: rr(0, 6) });

  // fireflies at dusk & night
  const want = Math.round(night * 70);
  while (flies.length < want) flies.push({ x: cam.x + rr(-VW, VW), y: cam.y + rr(-VH, VH), vx: 0, vy: 0, ph: rr(0, 6), sp: rr(.6, 1.4), a: 0 });
  for (const f of flies) {
    f.vx += rr(-30, 30) * dt; f.vy += rr(-30, 30) * dt; f.vx *= .96; f.vy *= .96; f.x += f.vx * dt; f.y += f.vy * dt; f.ph += dt * f.sp * 3;
    f.a = Math.min(1, f.a + dt * .5) * (flies.length > want ? .98 : 1);
    if (Math.abs(f.x - cam.x) > VW || Math.abs(f.y - cam.y) > VH) { f.x = cam.x + rr(-VW / 2, VW / 2); f.y = cam.y + rr(-VH / 2, VH / 2); }
  }
  if (flies.length > want && Math.random() < .2) flies.pop();

  // butterflies (daytime)
  for (const b of butterflies) {
    b.t += dt; if (b.t > b.next) { b.tx = b.x + rr(-60, 60); b.ty = b.y + rr(-40, 40); b.next = b.t + rr(1.5, 4); }
    b.x += (b.tx - b.x) * dt * .8 + Math.sin(b.t * 7) * .3; b.y += (b.ty - b.y) * dt * .8 + Math.cos(b.t * 9) * .3;
    b.vis = Math.max(0, Math.min(1, b.vis + (night > .3 ? -dt : dt) * .5));
  }
  for (const c of clouds) { c.x += (8 + wind * 6) * dt; if (c.x - c.r > WW + 200) { c.x = -c.r - 100; c.y = rr(0, WH); } }

  // particles
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.t += dt; if (p.t > p.life) { parts.splice(i, 1); continue; }
    if (p.k === 'petal' || p.k === 'leaf') {
      p.ph += dt * 3; p.vx += (wind * 14 - p.vx) * dt * .5;
      p.x += (p.vx + Math.sin(p.ph) * 10) * dt; p.z = Math.max(0, p.z - p.vy * dt); p.y += Math.cos(p.ph * .7) * 2 * dt;
      if (p.z <= 0) { p.vx *= .2; p.vy = 0; if (p.life - p.t > 2.5) p.life = p.t + 2.5; }
    } else if (p.k === 'smoke') { p.vx += wind * 6 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.s += dt * 1.6; }
    else if (p.k === 'ember') { p.vx += (wind * 10 + rr(-20, 20)) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy *= .99; }
    else if (p.k === 'pollen') { p.ph += dt; p.x += (p.vx + wind * 4) * dt; p.y += (p.vy + Math.sin(p.ph * 2) * 3) * dt; }
    else if (p.k === 'dust' || p.k === 'mote') { p.x += p.vx * dt; p.y += p.vy * dt; p.vy *= .97; }
  }
}

// ---------- drawing ----------
function rect(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); }
function drawPlot(o) {
  const x = o.x0, y = o.y0, w = o.w, h = o.h;
  ctx.fillStyle = '#6B4B3055'; ctx.fillRect(Math.round(x + 2), Math.round(y + 2), w - 4, h - 4);
  ctx.strokeStyle = '#C3AC90'; ctx.lineWidth = 1; ctx.setLineDash([3, 2]); ctx.strokeRect(Math.round(x) + .5, Math.round(y) + .5, w - 1, h - 1); ctx.setLineDash([]);
  for (const [sx, sy] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) { rect(sx - 1, sy - 7, 3, 8, '#5C4A44'); rect(sx - 1, sy - 7, 1, 7, '#B5754D'); }
  rect(x + w / 2 - 12, y + h / 2 - 5, 24, 10, '#C18452'); rect(x + w / 2 - 12, y + h / 2 + 5, 24, 1, '#5C4A44'); rect(x + w / 2 - 1, y + h / 2 + 5, 2, 6, '#5C4A44');
  ctx.fillStyle = '#3A3A50'; ctx.font = '7px monospace'; ctx.textAlign = 'center'; ctx.fillText(o.label.toUpperCase(), Math.round(x + w / 2), Math.round(y + h / 2 + 3));
}
function drawLantern(o) {
  const x = Math.round(o.x), y = Math.round(o.y);
  rect(x - 1, y - 22, 3, 22, '#5C4A44'); rect(x - 1, y - 22, 1, 21, '#A85F46'); rect(x - 4, y - 24, 9, 2, '#3A3A50');
  rect(x - 3, y - 22 + 3, 7, 7, '#3A3A50'); const lit = sky()[1] > .15; rect(x - 2, y - 18, 5, 5, lit ? '#F8D239' : '#C3AC90'); rect(x - 1, y - 17, 2, 2, lit ? '#F8F8F8' : '#DAA463');
}
function drawBoard(o) {
  const x = Math.round(o.x), y = Math.round(o.y);
  rect(x - 13, y - 22, 3, 22, '#5C4A44'); rect(x + 10, y - 22, 3, 22, '#5C4A44');
  rect(x - 15, y - 26, 30, 16, '#3A3A50'); rect(x - 14, y - 25, 28, 14, '#C18452'); rect(x - 14, y - 25, 28, 2, '#DAA463');
  for (const [px, py, c] of [[-11, -22, '#EBE4F2'], [-2, -21, '#D8D0E0'], [6, -23, '#EBE4F2']]) { rect(x + px, y + py, 7, 8, c); rect(x + px + 3, y + py, 1, 1, '#CB2A2A'); }
}

function draw() {
  const cx = Math.round(Math.max(VW / 2, Math.min(WW - VW / 2, cam.x))), cy = Math.round(Math.max(VH / 2 + 140, Math.min(WH - VH / 2, cam.y)));
  cam.dx = cx; cam.dy = cy;
  const ox = Math.round(VW / 2 - cx), oy = Math.round(VH / 2 - cy);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#17704B'; ctx.fillRect(0, 0, VW, VH);
  ctx.drawImage(ground, -ox, -oy, VW, VH, 0, 0, VW, VH);
  ctx.setTransform(1, 0, 0, 1, ox, oy);
  // water
  const wf = waterFrames[Math.floor(T * 3) % 4];
  ctx.drawImage(wf.c, -ox, 0, VW, wf.c.height, -ox, wf.y0, VW, wf.c.height);
  for (const l of lilies) {
    const x = Math.round(l.x), y = Math.round(l.y + Math.sin(T + l.x) * .6);
    ctx.fillStyle = '#17704B'; ctx.beginPath(); ctx.ellipse(x, y, 5 + l.s * 2, 3 + l.s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#49A92F'; ctx.beginPath(); ctx.ellipse(x, y - 1, 4 + l.s * 2, 2 + l.s, 0, 0, Math.PI * 2); ctx.fill();
    rect(x, y - 2, 4, 1, '#3A93B0'); if (l.flower) { rect(x - 1, y - 3, 3, 2, '#EBE4F2'); rect(x, y - 3, 1, 1, '#F2B22B'); }
  }
  // bridge
  { const by = P.bridge.y, top = Math.round(by - RIVER_W - 14), bot = Math.round(by + RIVER_W + 14);
    rect(616, top, 48, bot - top, '#5C4A44');
    for (let y = top; y < bot; y += 4) { rect(618, y, 44, 3, (y / 4) % 3 ? '#B5754D' : '#C18452'); rect(618, y + 3, 44, 1, '#6B5052'); }
    rect(614, top, 3, bot - top, '#6B5052'); rect(663, top, 3, bot - top, '#6B5052');
    for (let y = top; y < bot; y += 18) { rect(613, y - 6, 5, 8, '#5C4A44'); rect(662, y - 6, 5, 8, '#5C4A44'); rect(613, y - 6, 5, 2, '#C18452'); rect(662, y - 6, 5, 2, '#C18452'); }
  }
  // flat things & ripples
  for (const p of parts) if (p.k === 'ripple') { const t = p.t / p.life; ctx.strokeStyle = `rgba(235,228,242,${.6 * (1 - t)})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(Math.round(p.x), Math.round(p.y), 2 + t * 9, 1 + t * 3, 0, 0, Math.PI * 2); ctx.stroke(); }
  for (const p of parts) if (p.k === 'glint') { const a = Math.sin(p.t / p.life * Math.PI); ctx.globalAlpha = a; rect(p.x, p.y, 2, 1, '#F8F8F8'); rect(p.x + 1, p.y - 1, 1, 3, '#EBE4F2'); ctx.globalAlpha = 1; }
  const L = cx - VW / 2 - 120, R = cx + VW / 2 + 120, Tp = cy - VH / 2 - 20, B = cy + VH / 2 + 300;
  for (const o of objs) if (o.flat && o.x > L && o.x < R && o.y > Tp && o.y < B) { if (o.name === '__plot') drawPlot(o); else spr(o.name, 0, o.x, o.y); }
  // shadows
  ctx.fillStyle = 'rgba(26,36,40,.28)';
  for (const o of objs) if (o.shadow && o.x > L && o.x < R && o.y > Tp && o.y < B) { ctx.beginPath(); ctx.ellipse(Math.round(o.x), Math.round(o.y - 1), o.shadow, Math.max(3, o.shadow * .28), 0, 0, Math.PI * 2); ctx.fill(); }
  for (const e of [pl, fox, guide]) { ctx.beginPath(); ctx.ellipse(Math.round(e.x), Math.round(e.y), 7, 2.5, 0, 0, Math.PI * 2); ctx.fill(); }
  // tree hollow glow (behind trunk base)
  // y-sorted world
  const list = [];
  for (const o of objs) if (!o.flat && o.x > L && o.x < R && o.y > Tp && o.y < B) list.push(o);
  list.push({ y: pl.y, fn: drawPlayer }, { y: fox.y, fn: drawFox }, { y: guide.y, fn: drawGuide });
  list.sort((a, b) => a.y - b.y);
  for (const o of list) {
    if (o.fn) { o.fn(); continue; }
    if (o.name === '__lantern') { drawLantern(o); continue; }
    if (o.name === '__board') { drawBoard(o); continue; }
    const s = SPR[o.name], fr = o.anim ? Math.floor(T * o.anim) : 0;
    let x = o.x;
    if (o.sway) x += Math.round(Math.sin(T * 1.6 + o.x * .05) * wind * (o.tree ? .6 : 1));
    spr(o.name, fr, x, o.y);
    if (o.ancient) drawHollow(o);
  }
  // falling things above everything on the ground
  for (const p of parts) {
    if (p.k === 'petal' || p.k === 'leaf') { const y = Math.round(p.y - p.z); const fl = Math.sin(p.ph * 2) > 0; ctx.globalAlpha = Math.min(1, (p.life - p.t) / 1.5); rect(p.x, y, fl ? 2 : 1, 1, p.col); if (p.k === 'leaf') rect(p.x + 1, y + 1, 1, 1, p.col); ctx.globalAlpha = 1; }
    else if (p.k === 'smoke') { const t = p.t / p.life; ctx.fillStyle = `rgba(216,208,224,${(p.a || .45) * (1 - t)})`; ctx.beginPath(); ctx.arc(Math.round(p.x), Math.round(p.y), p.s + t * 4, 0, Math.PI * 2); ctx.fill(); }
    else if (p.k === 'dust') { ctx.globalAlpha = .6 * (1 - p.t / p.life); rect(p.x, p.y, 2, 1, '#C3AC90'); ctx.globalAlpha = 1; }
    else if (p.k === 'pollen') { ctx.globalAlpha = .7 * Math.sin(p.t / p.life * Math.PI); rect(p.x, p.y, 1, 1, '#F8D239'); ctx.globalAlpha = 1; }
  }
  for (const b of butterflies) {
    if (b.vis <= 0) continue; ctx.globalAlpha = b.vis; const open = Math.sin(b.t * 18) > 0, x = Math.round(b.x), y = Math.round(b.y - 10 - Math.sin(b.t * 3) * 3);
    if (open) { rect(x - 2, y, 2, 2, b.c); rect(x + 1, y, 2, 2, b.c); } else { rect(x - 1, y - 1, 1, 2, b.c); rect(x + 1, y - 1, 1, 2, b.c); }
    rect(x, y, 1, 2, '#3A3A50'); ctx.globalAlpha = 1;
  }
  // drifting cloud shadows
  ctx.fillStyle = 'rgba(20,40,50,.10)';
  for (const c of clouds) { ctx.beginPath(); ctx.ellipse(c.x, c.y, c.r, c.r * .45, 0, 0, Math.PI * 2); ctx.ellipse(c.x + c.r * .5, c.y + 8, c.r * .7, c.r * .35, 0, 0, Math.PI * 2); ctx.fill(); }

  // ---- lighting: colour grade, then glows ----
  const [tint, dark] = sky();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgb(${tint.map(v => v | 0).join(',')})`; ctx.fillRect(0, 0, VW, VH);
  ctx.globalCompositeOperation = 'lighter';
  for (const l of lights) {
    const s = Math.max(0, dark - (1 - l.night) * .2) * (l.night < 1 ? 1.2 : 1); const amt = Math.max(l.night < 1 ? .18 : 0, Math.min(1, s * 1.6));
    if (amt <= 0) continue;
    const [x, y] = [l.x + ox, l.y + oy]; if (x < -100 || x > VW + 100 || y < -100 || y > VH + 100) continue;
    const fl = 1 + Math.sin(T * 13 + l.x) * l.flick + Math.sin(T * 7.3 + l.y) * l.flick + (l.pulse ? Math.sin(T * 1.7) * .12 : 0);
    const r = l.r * fl, g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${l.c},${.55 * amt})`); g.addColorStop(.45, `rgba(${l.c},${.18 * amt})`); g.addColorStop(1, `rgba(${l.c},0)`);
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // glowing particles
  for (const p of parts) {
    const [x, y] = [Math.round(p.x + ox), Math.round(p.y + oy)];
    if (p.k === 'ember') { const t = p.t / p.life; ctx.fillStyle = t < .4 ? '#F8D239' : t < .75 ? '#F2B22B' : '#CB2A2A'; ctx.globalAlpha = 1 - t; ctx.fillRect(x, y, 1, 1); }
    else if (p.k === 'mote') { ctx.globalAlpha = Math.sin(p.t / p.life * Math.PI); ctx.fillStyle = p.col; ctx.fillRect(x, y, 1, 1); ctx.globalAlpha *= .35; ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); }
    else if (p.k === 'twinkle') { const a = Math.sin(p.t / p.life * Math.PI); ctx.globalAlpha = a; ctx.fillStyle = p.col; ctx.fillRect(x, y - 1, 1, 3); ctx.fillRect(x - 1, y, 3, 1); }
  }
  for (const f of flies) {
    const b = (Math.sin(f.ph) * .5 + .5) * f.a; if (b < .05) continue;
    const x = Math.round(f.x + ox), y = Math.round(f.y + oy); ctx.globalAlpha = b;
    const g = ctx.createRadialGradient(x, y, 0, x, y, 6); g.addColorStop(0, 'rgba(220,255,120,.5)'); g.addColorStop(1, 'rgba(220,255,120,0)'); ctx.fillStyle = g; ctx.fillRect(x - 6, y - 6, 12, 12);
    ctx.fillStyle = '#F8F8F8'; ctx.fillRect(x, y, 1, 1);
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  // interaction marker
  if (near && !talking) drawMark(Math.round(near.x + ox), Math.round(near.y + oy - (near.mark || 34) - Math.abs(Math.sin(T * 4)) * 3));
  // stage label
  const st = STAGES.filter(s => s[0] <= tod).pop()[1]; const icon = dark > .4 ? '☾' : '☀'; const lab = icon + ' ' + st; if ($('clock').textContent !== lab) $('clock').textContent = lab;
}
function drawMark(x, y) { rect(x - 4, y - 9, 9, 11, '#3A3A50'); rect(x - 3, y - 8, 7, 9, '#F8D239'); rect(x, y - 7, 1, 4, '#3A3A50'); rect(x, y - 2, 1, 1, '#3A3A50'); }
function drawHollow(o) {
  const x = Math.round(o.x), y = Math.round(o.y);
  // dark arch between the roots with a living glow
  ctx.fillStyle = '#1A5249'; ctx.beginPath(); ctx.ellipse(x, y - 14, 15, 18, 0, Math.PI, 0); ctx.lineTo(x + 15, y - 6); ctx.lineTo(x - 15, y - 6); ctx.fill();
  const pulse = .55 + Math.sin(T * 1.7) * .2;
  ctx.fillStyle = `rgba(91,201,210,${pulse})`; ctx.beginPath(); ctx.ellipse(x, y - 12, 11, 14, 0, Math.PI, 0); ctx.lineTo(x + 11, y - 7); ctx.lineTo(x - 11, y - 7); ctx.fill();
  ctx.fillStyle = `rgba(235,228,242,${pulse * .7})`; ctx.beginPath(); ctx.ellipse(x, y - 10, 5, 8, 0, Math.PI, 0); ctx.lineTo(x + 5, y - 7); ctx.lineTo(x - 5, y - 7); ctx.fill();
  rect(x - 17, y - 7, 34, 2, '#5C4A44'); rect(x - 19, y - 5, 6, 3, '#6B5052'); rect(x + 13, y - 5, 6, 3, '#6B5052');
}
function drawPlayer() {
  const f = SPR['farmer_' + pl.face] ? 'farmer_' + pl.face : 'farmer_front';
  const bob = pl.moving ? (Math.floor(pl.step) % 2) : 0, breathe = !pl.moving && Math.floor(T * 1.5) % 2;
  spr(f, 0, pl.x, pl.y - bob - (breathe ? 0 : 0));
}
function drawFox() { spr('fox', fox.moving ? Math.floor(T * 8) : Math.floor(T * 3), fox.x, fox.y, fox.flip); }
function drawGuide() { spr('worker', Math.floor(T * 2.5), guide.x, guide.y, pl.x < guide.x); }

// ---------- boot ----------
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  update(dt); draw(); requestAnimationFrame(frame);
}
atlas.onload = () => {
  resize(); buildGround(); buildWorld();
  for (let i = 0; i < 9; i++) butterflies.push({ x: rr(120, WW - 120), y: rr(200, WH - 120), tx: 0, ty: 0, t: rr(0, 5), next: 0, vis: 1, c: pick(['#F2B22B', '#EBE4F2', '#5BC9D2', '#B57972']) });
  for (let i = 0; i < 7; i++) clouds.push({ x: rr(-200, WW), y: rr(0, WH), r: rr(60, 120) });
  for (let i = 0; i < 400; i++) update(1 / 30); // pre-warm particles so the valley starts alive
  pl.x = P.start.x; pl.y = P.start.y; cam.x = pl.x; cam.y = pl.y - 20; fox.x = pl.x + 16; fox.y = pl.y + 10;
  setTimeout(() => { $('hint').style.opacity = 0; }, 7000);
  requestAnimationFrame(t => { last = t; frame(t); });
};
