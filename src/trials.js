// ---------- Trials: puzzle rooms, trap gauntlets and Bloombeast field skills (17 Dec 2026) ----------
// The developer: "I want puzzle rooms and trap rooms where you have to solve it or avoid the traps to progress", then "I want the field skills and
// the puzzle/trap rooms in this update". After Monster Sanctuary's exploration abilities, Hades' and Dead Cells' challenge rooms and Hades' traps.
// - Puzzle rooms and trap gauntlets are rooms of their own on the route (n.kind 'puzzle' / 'trap', chosen by trialPlan from their own random stream,
//   so nothing else in a run moves). Their ways on stay shut until it's solved or crossed; a chest waits for you.
// - Field skills: a few rooms a run hide a cache behind something only a Bloombeast of one element can deal with (n.field). Never needed to go on.
// Every number here is a starting value, the developer's to tune. The pictures drawn here are stand-ins until drawn ones come (Art Bible).

const TRIAL_PUZ = ['blocks', 'lanterns', 'channels'];
const TRAP_KIND = { rootwood: ['spikes', 'swing', 'roll', 'spit'], hollows: ['vents', 'swing', 'roll', 'spit'] };
const TRAP_HIT = .12, TRAP_INV = 1100;   // a trap takes 12% of your health (never the last of it) and you're safe for a moment after
const FIELD_EL = ['Ember', 'Tide', 'Leaf', 'Wild', 'Spark', 'Shade', 'Glow'];   // the elements the demo has a Bloombeast of
const FIELD = {
  Ember: { what: 'A knot of brambles', need: 'An Ember Bloombeast could burn it away.', done: 'burns the brambles away' },
  Tide: { what: 'Deep water', need: 'A Tide Bloombeast could raise lily pads across it.', done: 'raises lily pads across the water' },
  Leaf: { what: 'Dead, thorny roots', need: 'A Leaf Bloombeast could bring them back to life.', done: 'grows the roots into an arch' },
  Wild: { what: 'A fallen log', need: 'A Wild Bloombeast could shove it aside.', done: 'shoves the log aside' },
  Spark: { what: 'An old lantern gate', need: 'A Spark Bloombeast could wake it.', done: 'sparks the old gate open' },
  Shade: { what: 'A shadow that shouldn\'t be there', need: 'A Shade Bloombeast could see what it hides.', done: 'pulls a cache out of the shadow' },
  Glow: { what: 'A pitch-dark burrow', need: 'A Glow Bloombeast could light it.', done: 'lights up the burrow' } };
const TRIAL_SAY = { blocks: 'Push the mossy stones onto the plates. The rune stone puts them back.', lanterns: 'Touch the rune stone to see the order, then light the lanterns the same way.',
  channels: 'Turn the roots so water runs from the spring to the dead tree.', trap: 'Get across the traps to reach the way on. Dodge through, and mind the rhythm.' };
const TR_K = (x, y) => x + ',' + y, TR_P = s => s.split(',').map(Number), TR_D = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// ---- the route: which rooms are trials, and which hide a field skill's cache (called at the end of rwGraphMake) ----
function trialPlan(all, seed) {
  const r = mulberry((seed ^ 0x7E1A15) >>> 0), shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const want = r() < .45 ? 2 : 1, used = new Set();
  for (const n of shuf(all.filter(n => n.d >= 2 && n.d <= 6 && !n.dead && !n.creature && !n.ev && n.kind !== 'workshop' && n.kind !== 'guardian'))) {
    if (used.size >= want || used.has(n.d)) continue; used.add(n.d);
    const trap = r() < .7 && n.to.length === 1 && !n.shrine;   // a gauntlet is a long narrow room: one way on, no side door
    n.kind = trap ? 'trap' : 'puzzle'; n.tpl = null; n.flav = null; if (!trap) n.puz = TRIAL_PUZ[Math.floor(r() * TRIAL_PUZ.length)]; }
  let own = []; try { own = [...new Set(monAll().filter(Boolean).map(c => wType(c)))].filter(e => FIELD_EL.includes(e)); } catch (e) { own = []; }
  const nf = 2 + (r() < .4 ? 1 : 0);
  for (const n of shuf(all.filter(n => n.d <= 7 && !['guardian', 'puzzle', 'trap', 'roots'].includes(n.kind))).slice(0, nf))   /* not a root tunnel: its walls are too thick for a pocket */   // mostly an element you have, sometimes one to come back for
    n.field = own.length && r() < .75 ? own[Math.floor(r() * own.length)] : FIELD_EL[Math.floor(r() * FIELD_EL.length)];
}

// ---- building the rooms (called from rwBuild) ----
function trialLayout(room, B) { const { G, w, h, c, rand, depth, N } = B; if (room.kind === 'trap') return trapLayout(room, B);
  const ax = Math.round(c) - 4, ay = Math.round(h / 2) - 4, AW = 9, AH = 7, A = new Set(), Wk = new Set(), k = N.puz || 'blocks';
  for (let y = ay - 2; y <= ay + AH + 1; y++) for (let x = ax - 2; x <= ax + AW + 1; x++) { G[y][x] = 0; room.ter[y][x] = 0; B.keep.add(TR_K(x, y)); }
  for (let y = ay; y < ay + AH; y++) for (let x = ax; x < ax + AW; x++) A.add(TR_K(x, y));
  for (let y = ay - 1; y <= ay + AH; y++) for (let x = ax - 1; x <= ax + AW; x++) Wk.add(TR_K(x, y));
  const T0 = room.trial = { k, ax, ay, AW, AH }, solid = (x, y) => { G[y][x] = 3; Wk.delete(TR_K(x, y)); };
  room.chest = [ax - 2, ay - 2]; G[ay - 2][ax - 2] = 3;   // the prize, by the arena's top corner
  if (k === 'blocks') {
    for (let t = 0; t < 30; t++) {
      const pil = [], free = [...A].filter(q => Wk.has(q)); for (let i = 0, n = 2 + Math.floor(rand() * 3); i < n; i++) pil.push(free[Math.floor(rand() * free.length)]);
      const Wp = new Set([...Wk].filter(q => !pil.includes(q))), got = blocksGen(rand, A, Wp, depth <= 3 ? 2 : 3);
      if (got) { for (const q of pil) { const [x, y] = TR_P(q); solid(x, y); } T0.pil = [...new Set(pil)].map(TR_P); T0.plates = got.plates.map(TR_P); T0.start = got.blocks.map(TR_P); break; } }
    if (!T0.start) { const g = blocksGen(rand, A, Wk, 2) || { plates: [TR_K(ax + 2, ay + 2), TR_K(ax + 6, ay + 4)], blocks: [TR_K(ax + 2, ay + 4), TR_K(ax + 6, ay + 2)] }; T0.pil = []; T0.plates = g.plates.map(TR_P); T0.start = g.blocks.map(TR_P); }
    for (const [x, y] of T0.start) G[y][x] = 3;
    T0.reset = [ax - 2, ay + AH + 1]; G[ay + AH + 1][ax - 2] = 3;
  } else if (k === 'lanterns') {
    const cx = ax + 4, cy = ay + 3, ring = [[-3, -2], [0, -3], [3, -2], [3, 2], [0, 3], [-3, 2]], L = depth <= 3 ? 4 : 5;
    const pick = ring.map((q, i) => [q, rand() + i * 0]).sort((a, b) => a[1] - b[1]).slice(0, L).map(q => q[0]).sort((a, b) => Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]));
    T0.lamps = pick.map(([dx, dy]) => [cx + dx, cy + dy]); T0.rune = [cx, cy]; solid(cx, cy); for (const [x, y] of T0.lamps) solid(x, y);
    const n = Math.min(6, 3 + Math.floor(depth / 2)); T0.seq = []; while (T0.seq.length < n) { const i = Math.floor(rand() * L); if (i !== T0.seq[T0.seq.length - 1]) T0.seq.push(i); }
  } else {   // channels: a 5 x 4 grid of root pieces from a spring to a dead tree
    const CW = 5, CH = 4, gx = ax + 2, gy = ay + 1, sy = Math.floor(rand() * CH), ty = Math.floor(rand() * CH), path = chanPath(rand, CW, CH, sy, ty);
    const mask = {}; path.forEach(([x, y], i) => { let m = 0; const link = (q) => { if (!q) return; m |= chanBit(q[0] - x, q[1] - y); };
      link(path[i - 1] || [-1, y]); link(path[i + 1] || [CW, y]); mask[TR_K(x, y)] = m; });
    T0.cells = []; for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) { const want = mask[TR_K(x, y)], base = want != null ? (want === 5 || want === 10 ? 5 : 3) : [5, 3, 7, 3][Math.floor(rand() * 4)];
      let sol = 0; if (want != null) while (chanRot(base, sol) !== want) sol++;
      T0.cells.push({ x, y, base, sol: want != null ? sol : -1, rot: Math.floor(rand() * 4) }); }
    T0.cw = CW; T0.ch = CH; T0.gx = gx; T0.gy = gy; T0.spring = [gx - 1, gy + sy]; T0.tree = [gx + CW, gy + ty]; solid(gx - 1, gy + sy); solid(gx + CW, gy + ty);
    if (chanFlow(T0).ok) { const q = T0.cells.find(q => q.sol >= 0); q.rot = (q.rot + 1) % 4; }   // never solved before you start
  }
}
// pressure-plate stones: worked out backwards from the finished puzzle (pulling the stones off their plates), so every puzzle can be solved
function blocksGen(rand, A, Wk, np) {
  const free = [...A].filter(q => Wk.has(q)), ring = [...Wk].filter(q => !A.has(q));
  const reachFrom = (starts, bs) => { const seen = new Set(starts), q = starts.slice(); while (q.length) { const [x, y] = TR_P(q.pop()); for (const [i, j] of TR_D) { const n = TR_K(x + i, y + j); if (Wk.has(n) && !bs.has(n) && !seen.has(n)) { seen.add(n); q.push(n); } } } return seen; };
  for (let tr = 0; tr < 40; tr++) {
    const pool = free.slice(), plates = []; while (plates.length < np && pool.length) plates.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
    const blocks = plates.slice(); let pl = ring[Math.floor(rand() * ring.length)], pulls = 0;
    for (let it = 0; it < 160; it++) { const bs = new Set(blocks), reach = reachFrom([pl], bs), opts = [];
      blocks.forEach((b, bi) => { const [x, y] = TR_P(b); for (const [i, j] of TR_D) { const p1 = TR_K(x + i, y + j), p2 = TR_K(x + 2 * i, y + 2 * j); if (reach.has(p1) && A.has(p1) && Wk.has(p2) && !bs.has(p2)) opts.push([bi, p1, p2]); } });
      if (!opts.length) break; const [bi, p1, p2] = opts[Math.floor(rand() * opts.length)]; blocks[bi] = p1; pl = p2; pulls++; }
    const ok = blocks.every((b, i) => { const [x, y] = TR_P(b), [px, py] = TR_P(plates[i]); return !plates.includes(b) && Math.abs(x - px) + Math.abs(y - py) >= 2; });
    if (!ok || pulls < 10) continue;
    if (!reachFrom(ring.filter(q => !blocks.includes(q)), new Set(blocks)).has(pl)) continue;   // you walk in from the edge: the pulls must end somewhere you can reach
    return { plates, blocks }; }
  return null; }
// root channels: bits N 1, E 2, S 4, W 8; a piece turns clockwise
const chanBit = (dx, dy) => dx > 0 ? 2 : dx < 0 ? 8 : dy > 0 ? 4 : 1;
const chanRot = (m, r) => { for (let i = 0; i < r; i++) m = ((m << 1) | (m >> 3)) & 15; return m; };
function chanPath(rand, CW, CH, sy, ty) { const seen = new Set(), path = [];
  const go = (x, y) => { seen.add(TR_K(x, y)); path.push([x, y]); if (x === CW - 1 && y === ty) return true;
    const ds = TR_D.map(d => [d, rand()]).sort((a, b) => a[1] - b[1]).map(q => q[0]); if (rand() < .5) ds.sort((a, b) => (b[0] > 0) - (a[0] > 0));   // half the time east first, so the pipes wander but don't take forever
    for (const [i, j] of ds) { const a = x + i, b = y + j; if (a < 0 || b < 0 || a >= CW || b >= CH || seen.has(TR_K(a, b))) continue; if (go(a, b)) return true; }
    path.pop(); return false; };
  go(0, sy); return path; }
function chanFlow(T0) { const at = (x, y) => T0.cells.find(q => q.x === x && q.y === y), m = q => chanRot(q.base, q.rot), wet = new Set();
  const s = at(0, T0.spring[1] - T0.gy); if (!s || !(m(s) & 8)) return { wet, ok: false };
  const q = [s]; wet.add(s);
  while (q.length) { const c = q.pop(), cm = m(c); for (const [i, j] of TR_D) { if (!(cm & chanBit(i, j))) continue; const n = at(c.x + i, c.y + j); if (!n || wet.has(n)) continue; if (m(n) & chanBit(-i, -j)) { wet.add(n); q.push(n); } } }
  const e = at(T0.cw - 1, T0.tree[1] - T0.gy); return { wet, ok: !!e && wet.has(e) && !!(m(e) & 2) }; }

// a trap gauntlet: a long corridor (16 x 34), three sections of traps with safe stones between, the way on at the top
function trapLayout(room, B) { const { G, w, h, rand } = B, x0 = 3, x1 = w - 4;
  for (let y = 3; y <= h - 4; y++) for (let x = x0; x <= x1; x++) { G[y][x] = 0; room.ter[y][x] = 0; B.keep.add(TR_K(x, y)); }
  const pool = (TRAP_KIND[rwRegK()] || TRAP_KIND.rootwood).map(k => [k, rand()]).sort((a, b) => a[1] - b[1]).map(q => q[0]);
  room.trial = { k: 'trap', x0, x1, goal: 6, secs: [0, 1, 2].map(i => ({ k: pool[i], y0: 7 + i * 7, y1: 12 + i * 7, ph: rand() * 6 })), safe: [13, 20, 27] };
  for (const q of room.trial.secs) if (q.k === 'spit') for (let r = 0; r < 6; r++) { const x = r % 2 === 0 ? x0 : x1; G[q.y0 + r][x] = 3; }   // the statues stand at the corridor's edges
  room.chest = [x0, 4]; G[4][x0] = 3; }

// a field skill's hidden pocket, cut into the forest wall beside the floor (or, for Shade, a cache in a shadow on the ground)
function fieldLayout(room, B) { const { G, w, h, rand, N } = B, el = N.field;
  const sideRows = room.side ? new Set(room.side.tiles.map(([x, y]) => y)) : new Set();
  if (el === 'Shade') { for (let t = 0; t < 120; t++) { const x = 5 + Math.floor(rand() * (w - 10)), y = 5 + Math.floor(rand() * (h - 10)), k = TR_K(x, y);
      if (G[y][x] || B.keep.has(k) || B.nearGap(x, y, 3) || [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([i, j]) => !G[y + j][x + i]).length < 3) continue;
      room.field = { el, shadow: [x, y], cache: [x, y] }; B.keep.add(k); return; } return; }
  for (let t = 0; t < 160; t++) { const west = rand() < .5, y = 5 + Math.floor(rand() * (h - 12)), mx = west ? 3 : w - 4, dx = west ? -1 : 1;
    if (sideRows.has(y) || B.nearGap(mx, y, 2)) continue;
    const pocket = [[mx + dx, y], [mx + 2 * dx, y]], inward = [mx - dx, y];
    if (G[y][mx] !== 0 && G[y][mx] !== 1) continue; if (G[y][inward[0]] !== 0 || B.keep.has(TR_K(...inward))) continue;
    if (pocket.some(([x, yy]) => x < 0 || x >= w)) continue;
    for (const [x, yy] of pocket) { G[yy][x] = 0; room.ter[yy][x] = 0; B.keep.add(TR_K(x, yy)); }
    for (const [x, yy] of [[mx, y], inward, [inward[0] - dx, y]]) B.keep.add(TR_K(x, yy));
    G[y][mx] = el === 'Tide' ? 2 : 3; room.ter[y][mx] = el === 'Tide' ? 2 : 0;   // the mouth: water for Tide, something solid for the rest
    const cache = pocket[1]; G[cache[1]][cache[0]] = 3;
    room.field = { el, mouth: [mx, y], cache, west }; return; } }

// a pocket's mouth must sit beside floor you can walk to from the way in
function fieldReach(room) { const G = room.grid, g = room.gaps.find(q => q.role === 'in') || room.gaps[0]; if (!g) return true;
  const seen = new Set(), q = g.tiles.filter(([x, y]) => !G[y][x]).map(t => { seen.add(TR_K(...t)); return t; });
  while (q.length) { const [x, y] = q.pop(); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + i, b = y + j;
    if (a < 0 || b < 0 || a >= room.w || b >= room.h || G[b][a] || seen.has(TR_K(a, b))) continue; seen.add(TR_K(a, b)); q.push([a, b]); } }
  const [mx, my] = room.field.mouth; return seen.has(TR_K(mx + 1, my)) || seen.has(TR_K(mx - 1, my)); }
function fieldUndo(room) { const F = room.field, dx = F.west ? -1 : 1, [mx, my] = F.mouth;
  for (const x of [mx, mx + dx, mx + 2 * dx]) { room.grid[my][x] = 1; room.ter[my][x] = 0; } room.field = null; }

// ---- the scene ----
function trialTex(sc) { const tx = sc.textures; if (tx.exists('tr_block')) return;
  const mk = (k, w, h, f) => { const c = tx.createCanvas(k, w, h), x = c.getContext(); f(x); c.refresh(); };
  const px = (x, col, a, b, w = 1, h = 1) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  mk('tr_block', 16, 20, x => { px(x, '#3A3A50', 0, 3, 16, 17); px(x, '#B4B2BF', 1, 4, 14, 5); px(x, '#8C8A9A', 1, 9, 14, 10); px(x, '#6C6E85', 1, 16, 14, 3);
    px(x, '#9BC246', 2, 4, 5, 2); px(x, '#6F9A3C', 3, 6, 3, 1); px(x, '#9BC246', 10, 5, 3, 1); px(x, '#6F9A3C', 12, 10, 2, 4); px(x, '#6C6E85', 5, 12, 4, 1); px(x, '#D4D2DC', 2, 4, 1, 1); });
  mk('tr_cache', 14, 12, x => { px(x, '#3A3A50', 0, 1, 14, 11); px(x, '#8A5A3A', 1, 2, 12, 9); px(x, '#B7864E', 1, 2, 12, 3); px(x, '#F2B22B', 6, 5, 2, 3); px(x, '#5C4A44', 1, 5, 12, 1); });
  mk('tr_statue', 16, 22, x => { px(x, '#3A3A50', 3, 0, 10, 22); px(x, '#8C8A9A', 4, 1, 8, 20); px(x, '#6C6E85', 4, 15, 8, 6); px(x, '#3A3A50', 6, 6, 4, 3); px(x, '#A34E46', 7, 7, 2, 1); px(x, '#6F9A3C', 4, 1, 3, 2); }); }

function trialSetup(sc) { const room = sc.room, R = S.run, st = R.rooms[sc.roomKey] || {}; sc.trial = null; trialTex(sc); fieldSetup(sc, st);
  const T0 = room.trial; if (!T0) return; const done = !!st.cleared, G = room.grid;
  const tr = sc.trial = { ...T0, done, t: 0, fl: sc.add.graphics().setDepth(-1.3), top: sc.add.graphics().setDepth(9970), sprs: [] };
  if (T0.k === 'trap') return trapSetup(sc, tr);
  // the arena's floor: old flagstones
  { const g = sc.add.graphics().setDepth(-1.35); for (let y = T0.ay; y < T0.ay + T0.AH; y++) for (let x = T0.ax; x < T0.ax + T0.AW; x++) { g.fillStyle((x + y) % 2 ? 0xA39F95 : 0x958F84, .55).fillRect(x * T + 1, y * T + 1, T - 2, T - 2); }
    g.lineStyle(2, 0x6C6E85, .7).strokeRect(T0.ax * T - 1, T0.ay * T - 1, T0.AW * T + 2, T0.AH * T + 2); tr.floor = g; }
  if (T0.k === 'blocks') { tr.at = done ? T0.plates.map(q => q.slice()) : T0.start.map(q => q.slice());
    if (done) { for (const [x, y] of T0.start) G[y][x] = 0; for (const [x, y] of T0.plates) G[y][x] = 3; }
    tr.blocks = tr.at.map(([x, y]) => ({ x, y, spr: sc.add.image(x * T + 8, (y + 1) * T, 'tr_block').setOrigin(.5, 1).setDepth((y + 1) * T) }));
    for (const [x, y] of T0.pil) sc.add.image(x * T + 8, (y + 1) * T, 'rw_rock_e').setOrigin(.5, 1).setDepth((y + 1) * T);
    tr.resetSpr = sc.add.image(T0.reset[0] * T + 8, (T0.reset[1] + 1) * T, 'site_runestone_small').setOrigin(.5, 1).setDepth((T0.reset[1] + 1) * T);
    tr.arena = new Set(); for (let y = T0.ay; y < T0.ay + T0.AH; y++) for (let x = T0.ax; x < T0.ax + T0.AW; x++) tr.arena.add(TR_K(x, y)); }
  if (T0.k === 'lanterns') { tr.pos = 0;
    tr.lampSpr = T0.lamps.map(([x, y], i) => ({ spr: sc.add.image(x * T + 8, (y + 1) * T, i % 2 ? 'site_lantern_r' : 'site_lantern_l').setOrigin(.5, 1).setDepth((y + 1) * T),
      glow: sc.add.circle(x * T + 8, y * T - 4, 12, 0xFFC878, .55).setBlendMode(Phaser.BlendModes.ADD).setDepth(9960).setVisible(done) }));
    tr.runeSpr = sc.add.image(T0.rune[0] * T + 8, (T0.rune[1] + 1) * T, 'site_runestone_small').setOrigin(.5, 1).setDepth((T0.rune[1] + 1) * T).setTint(0xD9C6F2); }
  if (T0.k === 'channels') { if (done) for (const q of T0.cells) if (q.sol >= 0) q.rot = q.sol; tr.cells = T0.cells.map(q => ({ ...q, rot: done && q.sol >= 0 ? q.sol : q.rot }));
    tr.treeSpr = sc.add.image(T0.tree[0] * T + 8, (T0.tree[1] + 1) * T + 2, done ? 'rw_oak_g_s' : 'rw_oak_dead_s').setOrigin(.5, 1).setDepth((T0.tree[1] + 1) * T);
    chanDraw(sc); }
  if (!done) sc.time.delayedCall(1600, () => toast(TRIAL_SAY[T0.k], 4200));
}
function trialFree(sc) { return !!(sc.trial && sc.trial.k === 'trap' && !sc.trial.done); }   // a gauntlet is crossed in free movement, so you can weave
function trialSolve(sc) { const tr = sc.trial; if (!tr || tr.done) return; tr.done = true; stat(tr.k === 'trap' ? 'trap' : 'puzzle');
  sc.afterClear(); sc.time.delayedCall(1200, () => toast(tr.k === 'trap' ? 'Through! A chest waits by the way on.' : 'Solved! The way on opens, and a chest waits for you.', 2800)); save(); }

// what you're facing: something a trial or field skill can use (the main button shows a hand)
function trialFace(sc, fx, fy) { const tr = sc.trial, F = sc.field, eq = q => q && q[0] === fx && q[1] === fy;
  if (F && !F.cacheTaken && F.open && eq(F.cache)) return true;
  if (F && !F.open && (eq(F.mouth) || eq(F.shadow))) return true;
  if (!tr || tr.done) return false;
  if (tr.k === 'blocks') return eq(tr.reset);
  if (tr.k === 'lanterns') return eq(tr.rune) || tr.lamps.some(eq);
  if (tr.k === 'channels') return !!tr.cells.find(q => q.x + tr.gx === fx && q.y + tr.gy === fy);
  return false; }
function trialUse(sc, fx, fy) { const tr = sc.trial, F = sc.field, eq = q => q && q[0] === fx && q[1] === fy;
  if (F && F.open && !F.cacheTaken && eq(F.cache)) { fieldCache(sc); return true; }
  if (F && !F.open && (eq(F.mouth) || eq(F.shadow))) { fieldAct(sc); return true; }
  if (!tr || tr.done) return false;
  if (tr.k === 'blocks' && eq(tr.reset)) { blocksReset(sc); return true; }
  if (tr.k === 'lanterns') { if (eq(tr.rune)) { lampShow(sc); return true; } const i = tr.lamps.findIndex(eq); if (i >= 0) { lampLight(sc, i); return true; } }
  if (tr.k === 'channels') { const c = tr.cells.find(q => q.x + tr.gx === fx && q.y + tr.gy === fy); if (c) { c.rot = (c.rot + 1) % 4; sfx('click'); chanDraw(sc); if (chanFlow(tr).ok) chanBloom(sc); return true; } }
  return false; }

// mossy stones: walk into one and keep pushing for a moment to slide it a tile (inside the flagstones only)
function trialBump(sc, x, y) { const tr = sc.trial; if (!tr || tr.k !== 'blocks' || tr.done) return false;
  const b = tr.blocks.find(q => q.x === x && q.y === y); if (!b) return false; const p = sc.p; if (tr.moving || (p.blockT || 0) < .15) return true;
  const dx = x - p.tx, dy = y - p.ty; if (Math.abs(dx) + Math.abs(dy) !== 1) return true;
  const nx = x + dx, ny = y + dy, G = sc.room.grid;
  if (!tr.arena.has(TR_K(nx, ny)) || G[ny][nx] !== 0 || sc.dyn.has(TR_K(nx, ny))) { if (!tr.bonk) { tr.bonk = 1; toast("It won't go that way.", 1200); } p.blockT = 0; return true; }
  G[y][x] = 0; G[ny][nx] = 3; b.x = nx; b.y = ny; tr.moving = true; p.blockT = 0; sfx('dig');
  sc.tweens.add({ targets: b.spr, x: nx * T + 8, y: (ny + 1) * T, duration: 170, onUpdate: () => b.spr.setDepth(b.spr.y), onComplete: () => { tr.moving = false;
    const on = tr.blocks.filter(q => tr.plates.some(([a, c]) => a === q.x && c === q.y)).length; if (on === tr.plates.length) trialSolve(sc); else if (tr.plates.some(([a, c]) => a === nx && c === ny)) sfx('blip'); } });
  return true; }
function blocksReset(sc) { const tr = sc.trial, G = sc.room.grid, p = sc.p;
  if (tr.start.some(([x, y]) => p.tx === x && p.ty === y)) return toast('Step off the flagstones first.', 1400);
  for (const b of tr.blocks) G[b.y][b.x] = 0; tr.blocks.forEach((b, i) => { const [x, y] = tr.start[i]; b.x = x; b.y = y; G[y][x] = 3; b.spr.setPosition(x * T + 8, (y + 1) * T).setDepth((y + 1) * T); });
  sc.fx(tr.reset[0] * T + 8, tr.reset[1] * T, 'level_up'); sfx('sparkle'); toast('The stones slide back where they started.', 1600); }

// lanterns: the rune stone shows the order; light them the same way
function lampShow(sc) { const tr = sc.trial; if (tr.busy) return; tr.busy = true; tr.pos = 0; for (const L of tr.lampSpr) L.glow.setVisible(false);
  tr.seq.forEach((i, n) => { sc.time.delayedCall(400 + n * 700, () => { const L = tr.lampSpr[i]; L.glow.setVisible(true).setAlpha(.8); sfx('blip'); sc.time.delayedCall(450, () => L.glow.setVisible(false)); }); });
  sc.time.delayedCall(400 + tr.seq.length * 700, () => { tr.busy = false; toast('Now light them in that order.', 1800); }); }
function lampLight(sc, i) { const tr = sc.trial; if (tr.busy) return; const L = tr.lampSpr[i];
  if (tr.seq[tr.pos] === i) { tr.pos++; L.glow.setVisible(true).setAlpha(.55); sfx('blip'); sc.tweens.add({ targets: L.glow, scale: { from: 1.5, to: 1 }, duration: 260 });
    if (tr.pos >= tr.seq.length) { for (const q of tr.lampSpr) q.glow.setVisible(true); trialSolve(sc); } return; }
  sfx('no'); tr.pos = 0; tr.busy = true; L.glow.setVisible(true).setFillStyle(0xFF6A5A, .7);
  sc.time.delayedCall(450, () => { for (const q of tr.lampSpr) q.glow.setVisible(false).setFillStyle(0xFFC878, .55); tr.busy = false; }); toast('The lanterns gutter out. Read the stone again.', 1800); }

// root channels
function chanDraw(sc) { const tr = sc.trial, wet = chanFlow(tr).wet;
  const g = tr.fl; g.clear();
  const sx = tr.spring[0] * T + 8, sy = tr.spring[1] * T + 8; g.fillStyle(0x3A3A50, 1).fillEllipse(sx, sy, 16, 12); g.fillStyle(0x4E86C6, 1).fillEllipse(sx, sy, 13, 9); g.fillStyle(0x9FD1F0, 1).fillEllipse(sx - 2, sy - 1, 4, 2);
  for (const q of tr.cells) { const x = (q.x + tr.gx) * T, y = (q.y + tr.gy) * T;   /* a stone slab for every piece you can turn */
    g.fillStyle(0x3A3A50, 1).fillRect(x, y, T, T); g.fillStyle(0x958F84, 1).fillRect(x + 1, y + 1, T - 2, T - 2); g.fillStyle(0xB4B2BF, 1).fillRect(x + 1, y + 1, T - 2, 1); g.fillStyle(0x6C6E85, 1).fillRect(x + 1, y + T - 2, T - 2, 1); }
  for (const q of tr.cells) { const x = (q.x + tr.gx) * T, y = (q.y + tr.gy) * T, m = chanRot(q.base, q.rot), w = wet.has(q), col = w ? 0x4E86C6 : 0x6B4A32, cx = x + 8, cy = y + 8;
    for (const [i, j] of TR_D) if (m & chanBit(i, j)) { const ex = cx + i * 7, ey = cy + j * 7; g.lineStyle(6, 0x3A3A50, 1).lineBetween(cx, cy, ex, ey); }
    for (const [i, j] of TR_D) if (m & chanBit(i, j)) { const ex = cx + i * 7, ey = cy + j * 7; g.lineStyle(4, col, 1).lineBetween(cx, cy, ex, ey); }
    g.fillStyle(col, 1).fillRect(cx - 2, cy - 2, 4, 4); if (w) g.fillStyle(0x9FD1F0, 1).fillRect(cx - 1, cy - 2, 2, 1); } }
function chanBloom(sc) { const tr = sc.trial;
  tr.treeSpr.setTexture('rw_oak_g_s'); sc.fx(tr.tree[0] * T + 8, tr.tree[1] * T - 10, 'level_up'); sfx('sparkle');
  bloomBurst(sc, tr.tree[0] * T + 8, tr.tree[1] * T, 0xa9edac, 'crown', 14); trialSolve(sc); }

// ---- trap gauntlets ----
function trapSetup(sc, tr) { const g = sc.add.graphics().setDepth(-1.3); tr.cp = [Math.round((tr.x0 + tr.x1) / 2), sc.room.h - 5]; tr.logs = []; tr.rolls = []; tr.thorns = []; tr.statues = [];
  for (const y of [...tr.safe, tr.goal]) for (let x = tr.x0; x <= tr.x1; x++) if ((x + y) % 2 === 0) g.fillStyle(0x8C8A9A, .5).fillEllipse(x * T + 8, y * T + 9, 12, 7);   // the safe stones
  tr.sg = g; const hol = rwRegK() === 'hollows';
  for (const s of tr.secs) { s.hol = hol;
    if (s.k === 'swing') s.logs = [1, 4].map((r, i) => ({ r, ph: i * Math.PI, spr: sc.add.image(0, 0, 'rw_log0').setOrigin(.5, 1) }));
    if (s.k === 'spit') for (let r = 0; r < 6; r++) { const left = r % 2 === 0, x = left ? tr.x0 : tr.x1, y = s.y0 + r;
      tr.statues.push(sc.add.image(x * T + 8, (y + 1) * T, 'tr_statue').setOrigin(.5, 1).setDepth((y + 1) * T).setFlipX(!left)); s.next = s.next || []; s.next[r] = s.ph * .3 + r * .28; }
    if (s.k === 'roll') { s.lanes = [[tr.x0, tr.x0 + 3], [tr.x0 + 4, tr.x0 + 6], [tr.x0 + 7, tr.x1]]; s.nextT = .6; s.lane = Math.floor(s.ph) % 3; } }
  if (tr.done) return;
  sc.time.delayedCall(1600, () => toast(TRIAL_SAY.trap, 4200)); }
const trapSpeed = () => 1 + Math.max(0, (S.run.depth - 2)) * .06 + (rwRegK() === 'hollows' ? .1 : 0);
function trapTick(sc, tr, dt) { if (tr.done) { tr.fl.clear(); return; } const g = tr.fl, top = tr.top, p = sc.p, sp = trapSpeed(); tr.t += dt; g.clear(); top.clear();
  if (!tr.cp) tr.cp = [Math.max(tr.x0, Math.min(tr.x1, p.tx)), Math.min(p.ty, sc.room.h - 5)];   // where you came in, until you reach a safe row
  for (const y of tr.safe) if (p.ty === y) tr.cp = [Math.max(tr.x0, Math.min(tr.x1, p.tx)), y];
  if (p.ty <= tr.goal) return trialSolve(sc);
  let hit = null;
  for (const s of tr.secs) { const t = tr.t * sp + s.ph, inS = p.ty >= s.y0 && p.ty <= s.y1;
    if (s.k === 'spikes' || s.k === 'vents') {   // rows rise in turn (one row in three is up); a shiver warns you just before
      const per = 1.15, k = Math.floor(t / per) % 3, warn = (t % per) > per - .35, kn = (k + 1) % 3;
      for (let r = 0; r < 6; r++) { const y = s.y0 + r, up = r % 3 === k, sh = warn && r % 3 === kn;
        for (let x = tr.x0; x <= tr.x1; x++) { const cx = x * T + 8, cy = y * T + 9;
          if (s.k === 'vents') { if (up) { g.fillStyle(0x7BBF6A, .55).fillCircle(cx, cy - 2, 7); g.fillStyle(0xC8E8A0, .5).fillCircle(cx - 2, cy - 5, 3); } else { g.fillStyle(0x3A3A50, .45).fillEllipse(cx, cy + 2, 8, 4); if (sh) g.fillStyle(0xC8E8A0, .8).fillCircle(cx + ((x * 7) % 3) - 1, cy - 1, 1.5); } }
          else { g.fillStyle(0x3A3A50, .35).fillEllipse(cx, cy + 3, 12, 5);
            if (up) for (const o of [-4, 0, 4]) g.fillStyle(0x3A3A50, 1).fillTriangle(cx + o - 2, cy + 4, cx + o + 2, cy + 4, cx + o, cy - 5), g.fillStyle(0x8A5A3A, 1).fillTriangle(cx + o - 1, cy + 3, cx + o + 1, cy + 3, cx + o, cy - 3);
            else if (sh) for (const o of [-4, 0, 4]) g.fillStyle(0x8A5A3A, 1).fillRect(cx + o - .5, cy, 1, 2); } }
        if (up && p.ty === y && p.tx >= tr.x0 && p.tx <= tr.x1) hit = s; } }
    if (s.k === 'swing') { const cx = (tr.x0 + tr.x1 + 1) / 2 * T, A = ((tr.x1 - tr.x0 + 1) / 2 - 1.5) * T;
      for (const L of s.logs) { const lx = cx + A * Math.sin(t * 1.9 + L.ph), y = (s.y0 + L.r) * T + 14, py = y - 46;
        top.lineStyle(1, 0x3A3A50, .9).lineBetween(cx, py, lx - 10, y - 6).lineBetween(cx, py, lx + 10, y - 6);
        g.fillStyle(0x3A3A50, .3).fillEllipse(lx, y + 1, 44, 7); L.spr.setPosition(lx, y).setDepth(y + 2);
        if (Math.abs(p.y - y) < 9 && Math.abs(p.x - lx) < 25) hit = s; } }
    if (s.k === 'roll') { s.nextT -= dt * sp; if (s.nextT <= 0) { s.nextT = .85 + Math.random() * .3; const L = s.lanes[s.lane]; s.lane = (s.lane + 1 + Math.floor(Math.random() * 2)) % 3;
        const w = L[1] - L[0] + 1; tr.rolls.push({ s, x: (L[0] + w / 2) * T, w, y: s.y0 * T - 6, warn: .45, spr: null }); }
    }
    if (s.k === 'spit') for (let r = 0; r < 6; r++) { s.next[r] -= dt * sp; if (s.next[r] <= 0) { s.next[r] = 1.7; const left = r % 2 === 0, y = (s.y0 + r) * T + 8;
        tr.thorns.push({ x: left ? (tr.x0 + 1) * T : tr.x1 * T, y, v: (left ? 1 : -1) * 120 }); } } }
  // rolling logs: a shiver at the top of the lane, then the log rolls down it
  for (const L of tr.rolls) { if (L.warn > 0) { L.warn -= dt; top.fillStyle(0xF2E6CA, .7).fillCircle(L.x + Math.sin(tr.t * 40) * 3, L.y + 10, 2); continue; }
    if (!L.spr) L.spr = sc.add.image(L.x, L.y, L.w >= 4 ? 'rw_log1' : 'rw_log0').setOrigin(.5, 1);
    L.y += dt * 95 * sp; L.spr.setPosition(L.x, L.y).setDepth(L.y).setAngle(Math.sin(L.y / 6) * 3); g.fillStyle(0x3A3A50, .3).fillEllipse(L.x, L.y + 1, L.w * T, 6);
    if (Math.abs(p.y - L.y) < 9 && Math.abs(p.x - L.x) < L.w * T / 2 + 2) hit = L.s;
    if (L.y > (L.s.y1 + 1) * T + 8) { L.spr.destroy(); L.dead = true; } }
  tr.rolls = tr.rolls.filter(L => !L.dead);
  // thorns spat across the corridor: dodge them, or block one with a shield
  for (const q of tr.thorns) { q.x += q.v * dt * sp; top.lineStyle(3, 0x3A3A50, 1).lineBetween(q.x - 4, q.y, q.x + 4, q.y); top.lineStyle(1.5, 0x9BC246, 1).lineBetween(q.x - 3, q.y, q.x + 3, q.y);
    if (Math.abs(p.y - 6 - q.y) < 8 && Math.abs(p.x - q.x) < 7) { if (sc.blocking) { q.dead = true; sfx('guard'); sc.chips(q.x, q.y, 0x9BC246); } else { hit = hit || { k: 'spit' }; q.dead = true; } }
    if (q.x < tr.x0 * T - 4 || q.x > (tr.x1 + 1) * T + 4) q.dead = true; }
  tr.thorns = tr.thorns.filter(q => !q.dead);
  if (hit) trapHurt(sc, tr); }
function trapHurt(sc, tr) { const now = sc.time.now; if ((sc.heroInv || 0) > now || sc.sleeping || tr.back) return;
  const dmg = Math.min(Math.max(4, Math.round(heroMax() * TRAP_HIT)), S.hero.hp - 1);   // a trap never knocks you out: it costs health you'll miss in the next fight
  sc.heroInv = now + TRAP_INV; sc.roomHit = true; stat('traphit'); sfx('hurt'); sc.cam.shake(90, .004); sc.pspr.setTint(0xff9a9a); sc.time.delayedCall(150, () => sc.pspr.clearTint());
  if (dmg > 0) { S.hero.hp -= dmg; sc.floatNum(sc.p.x, sc.p.y - 34, dmg, '#ff8a8a'); ui(); }
  const cp = tr.cp || [Math.round((tr.x0 + tr.x1) / 2), sc.room.h - 5]; tr.back = true;
  sc.time.delayedCall(260, () => { const p = sc.p; bloomBurst(sc, p.x, p.y, 0xa0d8ea, 'ring', 8); p.step = null; p.x = cp[0] * T + 8; p.y = cp[1] * T + 14; sc.tileSync(); sc.mon.x = p.x; sc.mon.y = p.y + 8; tr.back = false; }); }

function trialTick(sc, dt) { const tr = sc.trial; if (!tr || modalOpen()) return;
  if (tr.k === 'trap') return trapTick(sc, tr, dt);
  if (tr.k === 'channels' && tr.treeSpr) { const p = sc.p, under = p.tx >= tr.gx - 1 && p.tx <= tr.gx + tr.cw + 2 && p.ty >= tr.gy - 1 && p.ty <= tr.gy + tr.ch;   // see the pieces through the dead tree's branches
    tr.treeSpr.setAlpha(Phaser.Math.Linear(tr.treeSpr.alpha, under ? .45 : 1, Math.min(1, dt * 8))); }
  if (tr.k === 'blocks' && !tr.done) { const g = tr.fl; g.clear(); for (const [x, y] of tr.plates) { const on = tr.blocks.some(b => b.x === x && b.y === y);
      g.fillStyle(0x3A3A50, 1).fillRect(x * T + 2, y * T + 3, 12, 11); g.fillStyle(on ? 0x9BC246 : 0xB7864E, 1).fillRect(x * T + 3, y * T + 4, 10, 9); g.fillStyle(on ? 0xD7F09A : 0xE0C08A, 1).fillRect(x * T + 5, y * T + 6, 6, 1); } }
  if (tr.k === 'blocks' && tr.done && !tr.drawnDone) { tr.drawnDone = true; const g = tr.fl; g.clear(); for (const [x, y] of tr.plates) { g.fillStyle(0x9BC246, 1).fillRect(x * T + 3, y * T + 4, 10, 9); } } }

// ---- field skills ----
function fieldSetup(sc, st) { const F0 = sc.room.field; sc.field = null; if (!F0) return;
  const F = sc.field = { ...F0, open: !!st.field, cacheTaken: !!st.cache, sprs: [] }, G = sc.room.grid;
  const at = (x, y) => [x * T + 8, (y + 1) * T];
  if (F.open) { fieldOpened(sc, true); return; }
  if (F.el === 'Shade') { const [x, y] = F.shadow, g = sc.add.graphics().setDepth(-1.3); F.sprs.push(g);
    sc.tweens.addCounter({ from: 0, to: 1, duration: 2400, repeat: -1, onUpdate: tw => { if (!g.active) return; const v = tw.getValue(); g.clear(); g.fillStyle(0x2A2440, .35 + .1 * Math.sin(v * Math.PI * 2)).fillEllipse(x * T + 8, y * T + 10, 18, 9); g.fillStyle(0x7E5AA8, .25).fillEllipse(x * T + 8 + Math.cos(v * 6.28) * 3, y * T + 10, 6, 3); } });
    return; }
  const [mx, my] = F.mouth, [px, py] = at(mx, my);
  if (F.el === 'Ember') for (const [k, ox] of [['rw_bush_o0', -2], ['rw_bush_o1', 3]]) F.sprs.push(sc.add.image(px + ox, py + 1, k).setOrigin(.5, 1).setDepth(py).setTint(0x8E5A44));
  if (F.el === 'Leaf') for (const k of ['rw_twig_a', 'rw_twig_c', 'rw_branch_b', 'rw_twig_a']) F.sprs.push(sc.add.image(px + rnd(-5, 5), py + rnd(-3, 2), k).setOrigin(.5, 1).setDepth(py).setTint(0x5A4636));
  if (F.el === 'Wild') F.sprs.push(sc.add.image(px, py, 'rw_log2').setOrigin(.5, 1).setDepth(py).setAngle(90));
  if (F.el === 'Spark') { for (const ox of [-6, 6]) F.sprs.push(sc.add.image(px + ox, py, ox < 0 ? 'site_lantern_l' : 'site_lantern_r').setOrigin(.5, 1).setDepth(py).setScale(.8).setTint(0x8C8A9A));
    const g = sc.add.graphics().setDepth(py + 1); F.sprs.push(g); sc.tweens.addCounter({ from: 0, to: 1, duration: 900, repeat: -1, onUpdate: tw => { if (!g.active) return; g.clear(); g.lineStyle(2, 0x5BC9D2, .25 + .25 * Math.sin(tw.getValue() * 6.28)).lineBetween(px - 5, py - 9, px + 5, py - 9).lineBetween(px - 5, py - 5, px + 5, py - 5); } }); }
  if (F.el === 'Glow') { const [cx, cy] = F.cache, d = sc.add.graphics().setDepth(9950); F.sprs.push(d); const x0 = Math.min(mx, cx) * T - 2, w = (Math.abs(mx - cx) + 1) * T + 4;
    d.fillStyle(0x05080A, .92).fillRoundedRect(x0, my * T - 8, w, T + 10, 6); }
  if (F.el === 'Tide') F.sprs.push(sc.add.image(px, py - 4, 'rw_twig_c').setOrigin(.5, 1).setDepth(py).setAlpha(0));   // the water is drawn by the room
  const [cx, cy] = F.cache; F.cacheSpr = sc.add.image(cx * T + 8, (cy + 1) * T - 1, 'tr_cache').setOrigin(.5, 1).setDepth((cy + 1) * T - 2).setVisible(F.el !== 'Glow' || F.open);
}
// the cache behind it, the pocket's mouth now open (quiet: when you come back to the room)
function fieldOpened(sc, quiet) { const F = sc.field, G = sc.room.grid; F.open = true;
  for (const s of F.sprs) { if (quiet || !s.active) { s.destroy(); continue; } sc.tweens.add({ targets: s, alpha: 0, y: (s.y || 0) + 4, duration: 450, onComplete: () => s.destroy() }); } F.sprs = [];
  if (F.mouth) { const [mx, my] = F.mouth; G[my][mx] = 0; if (F.el === 'Tide') { const g = sc.add.graphics().setDepth(-1.2); for (const o of [-4, 4]) { g.fillStyle(0x3A3A50, 1).fillEllipse(mx * T + 8 + o, my * T + 8 + o / 2, 9, 7); g.fillStyle(0x6F9A3C, 1).fillEllipse(mx * T + 8 + o, my * T + 8 + o / 2, 7, 5); g.fillStyle(0xE0A0C0, 1).fillCircle(mx * T + 9 + o, my * T + 7 + o / 2, 1); } }
    if (F.el === 'Leaf') { const g = sc.add.graphics().setDepth((my + 1) * T); g.lineStyle(3, 0x4F7A5C, 1).beginPath(); g.arc(mx * T + 8, (my + 1) * T - 2, 9, Math.PI, 0); g.strokePath(); g.fillStyle(0xE0A0C0, 1).fillCircle(mx * T + 3, (my + 1) * T - 9, 1.5).fillCircle(mx * T + 12, (my + 1) * T - 10, 1.5); } }
  const [cx, cy] = F.cache; if (F.shadow) G[cy][cx] = 3;
  if (!F.cacheSpr) F.cacheSpr = sc.add.image(cx * T + 8, (cy + 1) * T - 1, 'tr_cache').setOrigin(.5, 1).setDepth((cy + 1) * T - 2);
  F.cacheSpr.setVisible(!F.cacheTaken).setAlpha(F.cacheTaken ? 0 : 1);
  if (!F.cacheTaken && !F.glint) { const g = F.glint = sc.add.graphics().setDepth(9960), gx = cx * T + 8, gy = cy * T - 4;   // a glint over the cache, above any leaves in the way
    sc.tweens.addCounter({ from: 0, to: 1, duration: 1100, repeat: -1, onUpdate: tw => { if (!g.active) return; const v = tw.getValue(), a = .45 + .45 * Math.sin(v * 6.28), r = 2 + 1.5 * Math.sin(v * 6.28);
      g.clear(); g.fillStyle(0xFFF1B0, a).fillRect(gx - .5, gy - r - 2, 1, 2 * r + 4).fillRect(gx - r - 2, gy - .5, 2 * r + 4, 1); g.fillStyle(0xFFFFFF, a).fillRect(gx - 1, gy - 1, 2, 2); } }); }
  if (F.cacheTaken && F.shadow) G[cy][cx] = 0; }
// one of your party with the right element comes and does it
function fieldAct(sc) { const F = sc.field, el = F.el, D = FIELD[el];
  const c = [S.mon, ...(S.team || [])].find(q => q && !(q === S.mon && (S.mon.down || S.mon.job)) && wType(q) === el);
  if (!c) { stat('fieldmiss'); return toast(`${D.what}. ${D.need}`, 3400); }
  if (sc.fieldBusy) return; sc.fieldBusy = true;
  const sp = wSp(c), tgt = F.mouth || F.shadow, tx = tgt[0] * T + 8, ty = tgt[1] * T + 10, p = sc.p, d = DV[p.dir], perp = d[0] ? [0, 1] : [1, 0];
  const sx = p.x + perp[0] * 14, sy = p.y + perp[1] * 10, dir = sc.dirOf(tx - sx, ty - sy, 'down'), mine = c === S.mon && sc.mspr && sc.mspr.visible;
  if (mine) sc.mspr.setVisible(false);
  const s = sc.add.sprite(sx, sy, monTex(sp), 0).setOrigin(.5, spOY(sp)).setDepth(sy + 1).setAlpha(0);
  sc.tweens.add({ targets: s, alpha: 1, duration: 180 }); bloomBurst(sc, sx, sy, 0xa0d8ea, 'ring', 6);
  const atk = sp + '_atk_' + dir, idle = sp + '_idle_' + dir;
  sc.time.delayedCall(250, () => { if (sc.anims.exists(atk)) s.play(atk); const ek = elFxKey(el); if (ek) sc.elFx(ek, 'burst', tx, ty); else sc.fx(tx, ty - 8, 'level_up'); sfx('magic'); });
  sc.time.delayedCall(800, () => { (S.run.rooms[sc.roomKey] = S.run.rooms[sc.roomKey] || { taken: [] }).field = 1; fieldOpened(sc, false); sfx('sparkle'); toast(`${c.name} ${D.done}!`, 2200); save();
    if (sc.anims.exists(idle)) s.play(idle); });
  sc.time.delayedCall(1500, () => sc.tweens.add({ targets: s, alpha: 0, duration: 260, onComplete: () => { s.destroy(); if (mine) sc.mspr.setVisible(true); sc.fieldBusy = false; } })); }
// what a cache holds: gold, a find from the region, sometimes a treat, a Runestone of the element that found it, or an egg
function fieldCache(sc) { if (sc.field.glint) { sc.field.glint.destroy(); sc.field.glint = null; } const F = sc.field, d = S.run.depth, hol = rwRegK() === 'hollows', got = {}, add = (id, n) => { const k = rwGain(id, n); if (k) got[id] = (got[id] || 0) + k; };
  const gold = Math.round((30 + 12 * d) * (hol ? 1.5 : 1)); S.gold += gold;
  const finds = hol ? [['amber', 1], ['peat', 2], ['bog_reed', 3], ['iron_ore', 2]] : [['amber', 1], ['copper_ore', 3], ['ironbark_seed', 1], ['herb', 3]];
  const fl = finds.filter(q => ITEMS[q[0]]), f = fl[Math.floor(Math.random() * fl.length)]; if (f) add(f[0], f[1]);
  if (Math.random() < .3) add(treatId(1), 1);
  if (Math.random() < .15 && EL.order.includes(F.el)) add(runeId(F.el, 0), 1);
  if (Math.random() < .08) { const e = hol ? 'egg_hollows' : 'egg_rootwood'; if (ITEMS[e]) add(e, 1); }
  F.cacheTaken = true; (S.run.rooms[sc.roomKey] = S.run.rooms[sc.roomKey] || { taken: [] }).cache = 1; stat('secret');
  const [cx, cy] = F.cache; bloomBurst(sc, cx * T + 8, cy * T, 0xffcf70, 'crown', 12); sfx('coin'); sc.tweens.add({ targets: F.cacheSpr, alpha: 0, duration: 400 });
  if (F.shadow) sc.room.grid[cy][cx] = 0;
  sc.pop(cx, cy, got); toast(`A hidden cache! ${gold}g${Object.keys(got).length ? ' and ' + Object.entries(got).map(([id, k]) => `${k} ${itemName(id)}`).join(', ') : ''}.`, 3000); ui(); save(); rwHud(true, sc); }

// awards (shown with the rest on the journal's Awards tab)
ACH.push(['secret5', 'Hidden Places', 'Open 5 hidden caches with your Bloombeasts\' field skills.', () => cnt('secret') >= 5],
  ['puzzle5', 'Puzzle Solver', 'Solve 5 puzzle rooms on runs.', () => cnt('puzzle') >= 5],
  ['trap5', 'Light Feet', 'Cross 5 trap gauntlets.', () => cnt('trap') >= 5]);
