// ---------- the valley's look: painted grass, plaza flagstones, ground plants, the Rootgate in bloom, particles and light ----------
// Purely visual: nothing here blocks movement, changes the map, or is saved. Plants step aside for anything you build or till.

const VG = (() => {   // fast value noise from fixed lattices, so the same pixel always gets the same colour
  const R = mulberry(4417), mk = n => { const a = new Float32Array(n * n); for (let i = 0; i < a.length; i++) a[i] = R(); return a; };
  const N = 256, L1 = mk(N), L2 = mk(N), L3 = mk(N);
  const s = t => t * t * (3 - 2 * t);
  const vn = (L, x, y) => { const xi = Math.floor(x), yi = Math.floor(y), u = s(x - xi), v = s(y - yi), i0 = xi & 255, j0 = yi & 255, i1 = (i0 + 1) & 255, j1 = (j0 + 1) & 255;
    const a = L[j0 * N + i0], b = L[j0 * N + i1], c = L[j1 * N + i0], d = L[j1 * N + i1]; return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const hash = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  return { vn, hash, L1, L2, L3, fbm: (x, y) => vn(L1, x, y) * .62 + vn(L2, x * 2.1 + 17, y * 2.1) * .28 + vn(L3, x * 4.3, y * 4.3 + 5) * .1 };
})();
const VC = { g0: [55, 133, 78], g1: [71, 151, 87], g2: [83, 166, 93], g3: [100, 182, 59], blade: [[83, 166, 93], [100, 182, 59], [55, 133, 78]], flower: [[248, 248, 248], [242, 178, 43], [216, 208, 224], [181, 121, 114]],
  st0: [113, 100, 103], st1: [151, 128, 114], st2: [182, 156, 133], st3: [195, 172, 144], moss: [71, 151, 87] };

// Repaint the plain grass (and the plaza) in a block of tiles with Art Bible greens: soft clusters, a light dither, grass blades and the odd tiny flower.
function valleyGround(g, x0, y0, x1, y1) {
  x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(W, x1); y1 = Math.min(H, y1);
  const X = x0 * T, Y = y0 * T, w = (x1 - x0) * T, h = (y1 - y0) * T; if (w <= 0 || h <= 0) return;
  const img = g.getImageData(X, Y, w, h), d = img.data, { fbm, vn, hash, L2 } = VG;
  const isGrass = i => d[i] === 71 && d[i + 1] === 151 && d[i + 2] === 87, isPath = i => d[i] === 170 && d[i + 1] === 143 && d[i + 2] === 90;
  const blade = (px, py) => { for (let j = 0; j < 3; j++) { const r = hash(px, py + j); if (r > .9955 && 1 + Math.floor(hash(px * 3, py + j) * 3) > j) return j === Math.floor(hash(px * 3, py + j) * 3) && r > .9993 ? 2 : 1; } return 0; };
  for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
    const i = (yy * w + xx) * 4, px = X + xx, py = Y + yy, tx = px >> 4, ty = py >> 4;
    if (isGrass(i)) {
      const n = fbm(px / 13, py / 13) + (hash(px, py) - .5) * .09, m = vn(L2, px / 70 + 9, py / 70);
      let c = n < .36 ? VC.g0 : n > .64 ? VC.g2 : VC.g1;
      if (m > .63 && n > .5 && hash(px * 7, py) > .5) c = VC.g2;
      if (m < .3 && n < .5 && hash(px, py * 5) > .55) c = VC.g0;
      const b = blade(px, py); if (b === 1) c = VC.blade[Math.floor(hash(px, py * 3) * 3)]; else if (b === 2) c = VC.flower[Math.floor(hash(px * 5, py) * 4)];
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2];
    } else if (isPath(i) && tx >= PLAZA.x && tx < PLAZA.x + PLAZA.w && ty >= PLAZA.y && ty < PLAZA.y + PLAZA.h) {
      // old flagstones on the plaza: offset rows of stones, dark mortar, worn highlights, moss in the cracks
      const row = Math.floor(py / 7), off = (row % 2) * 5, col = Math.floor((px + off) / 10), lx = (px + off) % 10, ly = py % 7, sh = hash(col, row);
      let c = sh < .33 ? VC.st1 : sh < .8 ? VC.st2 : VC.st3;
      if (lx === 0 || ly === 0) c = hash(px, py) > .8 ? VC.moss : VC.st0; else if (ly === 1 && lx > 1 && hash(col * 3, row) > .4) c = VC.st3;
      if (hash(px * 9, py * 7) > .985) c = VC.st0;
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2];
    }
  }
  g.putImageData(img, X, Y);
}

// ---------- plants on the ground ----------
const DECO_KIND = {
  fern: ['dc_sprout_a', 'dc_sprout_b', 'dc_sprout_c', 'dc_sprout_d'],   // the fern art is now the harvestable grass, so nothing that looks like it is just decoration
  sprout: ['dc_sprout_a', 'dc_sprout_b', 'dc_sprout_c', 'dc_sprout_d'],
  flower: Array.from({ length: 13 }, (_, i) => 'dc_flower_' + i), mush: ['dc_mush_big', 'dc_mush_red', 'dc_mush_blue', 'dc_mush_red'],
  pebble: ['dc_pebble_a', 'dc_pebble_b', 'dc_pebble_c', 'dc_pebble_d'], reed: ['dc_reeds', 'dc_cattail', 'dc_cattail_s'], fox: ['dc_foxglove', 'dc_foxglove_s'] };
function valleyFarmZone(x, y) { const rx = x - O.x, ry = y - O.y; return Math.hypot(rx - 29, (ry - 13) * 1.1) < 9.5 || (rx >= 25 && rx <= 32 && ry < 21 && ry > -3) || Math.hypot(rx - 19, ry - 12) < 4.5 || (rx >= 4 && rx <= 17 && ry >= 4 && ry <= 18) || (rx >= 19 && rx <= 43 && ry >= 20 && ry <= 35) || (rx >= 19 && rx <= 25 && ry >= 11 && ry <= 18); }
function valleyTileFree(x, y) {
  if (x < 4 || y < 4 || x >= W - 4 || y >= H - 4 || ter[y][x] || solid[y][x] || occ[y][x] >= 0) return false;
  const k = x + ',' + y; if (S.soil[k] || S.objs[k] || S.paths[k] || S.fences[k] || dynBlock(x, y)) return false;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (ter[y + j] && ter[y + j][x + i] === 1) return false;
  if (valleyFarmZone(x, y) || nearHome(x, y, 10)) return false;
  if (x >= TOWN.x0 && x <= TOWN.x1 && y >= TOWN.y0 && y <= TOWN.y1) return false;
  if (x >= PLAZA.x - 4 && x <= PLAZA.x + PLAZA.w + 3 && y >= ROOTGATE.y - 2 && y <= PLAZA.y + PLAZA.h + 2) return false;
  if (x >= STAND.x - 3 && x <= AST.x + 6 && y >= AST.y - 2 && y <= STAND.y + 4) return false;
  for (const st of Object.values(SITES)) { const b = siteBox(st); if (x >= b[0] - 1 && x <= b[2] + 1 && y >= b[1] - 1 && y <= b[3] + 1) return false; }
  return true;
}
function valleyDress(sc) {
  if (sc.scene.key !== 'farm') return;
  const R = mulberry(31337), pick = a => a[Math.floor(R() * a.length)], nearWater = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => ter[y + j] && ter[y + j][x + i] === 2);
  const nearTree = (x, y) => { for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const o = occ[y + j] && occ[y + j][x + i]; if (o >= 0 && DEB[o] && DEBRIS[DEB[o].k].tree && !DEB[o].gone) return true; } return Math.min(x, y, W - 1 - x, H - 1 - y) < 6; };
  sc.deco = []; const add = (k, x, y, ox, oy, sway) => { if (!sc.textures.exists(k)) return; const im = sc.add.image(x * T + 8 + ox, (y + 1) * T - 2 + oy, k).setOrigin(.5, 1).setDepth((y + 1) * T - 3);
    sc.deco.push({ im, x, y, bx: im.x, sway: sway ? .5 + R() * .8 : 0, ph: R() * 6 }); };
  for (let y = 4; y < H - 4; y++) for (let x = 4; x < W - 4; x++) {
    if (!valleyTileFree(x, y)) continue;
    const r = R(), n = VG.fbm(x / 6 + 3, y / 6);
    if (nearWater(x, y)) { if (r < .55) add(pick(DECO_KIND.reed), x, y, R() * 8 - 4, 0, 1); continue; }
    if (n > .62 && r < .45) { const f = DECO_KIND.flower[Math.floor(VG.hash(x >> 2, y >> 2) * 13)]; add(f, x, y, R() * 8 - 4, R() * 4 - 2, 1); if (R() < .5) add(f, x, y, R() * 10 - 5, -6 + R() * 3, 1); continue; }
    if (nearTree(x, y)) { if (r < .14) add(pick(DECO_KIND.fern), x, y, R() * 6 - 3, 0, 1); else if (r < .19) add(pick(DECO_KIND.mush), x, y, R() * 8 - 4, 0, 0); else if (r < .21) add(pick(DECO_KIND.fox), x, y, R() * 6 - 3, 0, 1); continue; }
    if (r < .035) add(pick(DECO_KIND.sprout), x, y, R() * 8 - 4, 0, 1); else if (r < .05) add(pick(DECO_KIND.pebble), x, y, R() * 8 - 4, R() * 4, 0); else if (r < .058) add(pick(DECO_KIND.fern), x, y, 0, 0, 1);
  }
  // lily pads on the lake and pond, drawn once just above the water
  const lg = sc.add.graphics().setDepth(-5), LR = mulberry(99);
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    if (ter[y][x] !== 2 || [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]].some(([i, j]) => ter[y + j][x + i] !== 2) || LR() > .07) continue;
    const cx = x * T + 4 + LR() * 8, cy = y * T + 4 + LR() * 8, s = LR() < .3 ? 2 : 0;
    lg.fillStyle(0x17704B, 1).fillEllipse(cx, cy + 1, 11 + s * 2, 6 + s); lg.fillStyle(0x49A92F, 1).fillEllipse(cx, cy, 10 + s * 2, 5 + s); lg.fillStyle(0x3A93B0, 1).fillRect(cx, cy - 1, 4, 1);
    if (LR() < .35) { lg.fillStyle(0xEBE4F2, 1).fillRect(cx - 2, cy - 2, 3, 2); lg.fillStyle(0xF2B22B, 1).fillRect(cx - 1, cy - 2, 1, 1); }
  }
  // light layers
  sc.vfx = sc.add.graphics().setDepth(8990); sc.vglow = sc.add.graphics().setDepth(9003).setBlendMode(Phaser.BlendModes.ADD);
  sc.vhollow = sc.add.graphics().setDepth(9003).setBlendMode(Phaser.BlendModes.ADD);
  sc.grade = sc.add.rectangle(0, 0, 10, 10, 0xffffff).setOrigin(0).setScrollFactor(0).setDepth(8999).setBlendMode(Phaser.BlendModes.MULTIPLY).setAlpha(0);
  const hx = HOUSE.x * T, hy = (HOUSE.y + 10) * T - 160;
  sc.vlights = [[hx + 94, hy + 104, 36, 0xFFC878, 1], [hx + 38, hy + 135, 36, 0xFFC878, 1], [hx + 88, hy + 150, 26, 0xFFB060, 1]];
  sc.vp = []; sc.vflies = []; sc.vbugs = Array.from({ length: 7 }, () => ({ x: 0, y: 0, tx: 0, ty: 0, t: Math.random() * 5, next: 0, c: [0xF2B22B, 0xEBE4F2, 0x5BC9D2, 0xB57972][Math.floor(Math.random() * 4)], on: false }));
  sc.vclouds = Array.from({ length: 6 }, () => ({ x: Math.random() * W * T, y: Math.random() * H * T, r: 70 + Math.random() * 70 }));
  valleySite(sc);
  sc.vT = 0; sc.vchk = 0; sc.vtrees = DEB.filter(d => DEBRIS[d.k].tree).concat(BORDER.map(([x, y]) => ({ x, y, border: 1 })));
}

// ---------- every frame ----------
function valleyTick(sc, dt) {
  if (!sc.vfx) return;
  sc.vT += dt; const T0 = sc.vT, cam = sc.cam.worldView, g = sc.vfx, gl = sc.vglow, night = sc.nightA || 0, wet = S.rain || S.weather === 'storm' || S.weather === 'snow';
  const wind = Math.sin(T0 * .23) * .6 + Math.sin(T0 * .71) * .25 + .35;
  const L = cam.x - 40, Rt = cam.right + 40, Tp = cam.y - 60, B = cam.bottom + 60, inView = (x, y) => x > L && x < Rt && y > Tp && y < B;
  const P = sc.vp, emit = p => { if (P.length < 500) P.push(p); };
  // plants: sway in the wind, and step aside for anything built, tilled or paved
  sc.vchk -= dt; const check = sc.vchk <= 0; if (check) sc.vchk = .5;
  for (let i = sc.deco.length - 1; i >= 0; i--) { const o = sc.deco[i]; if (!inView(o.im.x, o.im.y)) continue;
    if (check) { const k = o.x + ',' + o.y; if (S.soil[k] || S.objs[k] || S.paths[k] || S.fences[k] || ter[o.y][o.x] || (occ[o.y][o.x] >= 0 && !DEB[occ[o.y][o.x]].gone) || dynBlock(o.x, o.y)) { o.im.destroy(); sc.deco.splice(i, 1); continue; } }
    if (o.sway) o.im.x = o.bx + Math.round(Math.sin(T0 * 1.7 + o.ph) * wind * o.sway); }
  // grade: a warm wash at dawn and dusk, a cool one at night (the game's own night layer still darkens)
  const t = S.time % 1440, dusk = t < 360 ? 0 : t < 420 ? (420 - t) / 60 * .5 : t > 990 && t < 1110 ? (t - 990) / 120 : t >= 1110 && t < 1200 ? 1 - (t - 1110) / 90 * .6 : t >= 1200 ? .4 : 0;
  sc.grade.setSize(sc.scale.width, sc.scale.height).setFillStyle(t >= 1170 || t < 330 ? 0x9AA6E0 : 0xFFB98A).setAlpha(Math.min(.55, dusk * .55));
  // emitters
  const RG = ROOTGATE, rx = (RG.door[0] + .5) * T, ry = (RG.door[1] + 1) * T;
  if (inView(rx, ry - 100) || Math.abs(sc.pspr.y - ry) < 500) {
    if (Math.random() < dt * 12) emit({ k: 0, x: rx + rnd(-105, 105), y: ry - rnd(120, 225), vx: rnd(4, 12), vy: rnd(6, 14), z: rnd(20, 70), life: rnd(6, 11), t: 0, ph: rnd(0, 6), c: [0xEBE4F2, 0xD8D0E0, 0xC49D85, 0xB57972][Math.floor(Math.random() * 4)] });
    if (Math.random() < dt * 14) { const a = rnd(0, 6.28), r = rnd(3, 20); emit({ k: 5, x: rx + 2 + Math.cos(a) * r * .5, y: ry - 22 + Math.sin(a) * r * .4, vx: rnd(-3, 3), vy: rnd(-16, -7), life: rnd(1.4, 2.8), t: 0, c: [0x5BC9D2, 0x9BC246, 0xEBE4F2][Math.floor(Math.random() * 3)] }); }
  }
  if (Math.random() < dt * 1.6) emit({ k: 0, x: cam.x - 8, y: cam.y + rnd(-20, cam.height), vx: rnd(14, 24), vy: rnd(2, 5), z: rnd(30, 80), life: rnd(8, 13), t: 0, ph: rnd(0, 6), c: [0xEBE4F2, 0xD8D0E0, 0xB57972][Math.floor(Math.random() * 3)] });
  if (Math.random() < dt * 2) { const vis = sc.vtrees.filter(d => !d.gone && inView(d.x * T, d.y * T)); if (vis.length) { const d = vis[Math.floor(Math.random() * vis.length)];
    emit({ k: 1, x: d.x * T + 8 + rnd(-20, 20), y: (d.y + 1) * T, z: rnd(30, 70), vx: rnd(3, 10), vy: rnd(8, 14), life: rnd(4, 7), t: 0, ph: rnd(0, 6), c: [0x64B63B, 0x9BC246, 0x479757, 0xE8BB5B][Math.floor(Math.random() * 4)] }); } }
  if (!wet && Math.random() < dt * (3 - night * 5)) emit({ k: 2, x: rnd(cam.x, cam.right), y: rnd(cam.y, cam.bottom), vx: rnd(2, 6), vy: rnd(-3, 1), life: rnd(3, 6), t: 0, ph: rnd(0, 6) });
  if (sc.p.step && Math.random() < dt * 8) emit({ k: 3, x: sc.p.x + rnd(-3, 3), y: sc.p.y - 2, vx: rnd(-5, 5), vy: rnd(-6, -2), life: .5, t: 0 });
  if (Math.random() < dt * 10) { const x = rnd(cam.x, cam.right), y = rnd(cam.y, cam.bottom), tx = Math.floor(x / T), ty = Math.floor(y / T); if (ter[ty] && ter[ty][tx] === 2) emit({ k: 4, x, y, life: rnd(.3, .7), t: 0 }); }
  if (Math.random() < dt * 1.2) { const x = rnd(cam.x, cam.right), y = rnd(cam.y, cam.bottom), tx = Math.floor(x / T), ty = Math.floor(y / T); if (ter[ty] && ter[ty][tx] === 2) emit({ k: 6, x, y, life: 1.6, t: 0 }); }
  // fireflies come out at dusk
  const want = wet ? 0 : Math.round(Math.max(0, (night - .08) / .35) * 40);
  while (sc.vflies.length < want) sc.vflies.push({ x: rnd(cam.x, cam.right), y: rnd(cam.y, cam.bottom), vx: 0, vy: 0, ph: rnd(0, 6), sp: rnd(.6, 1.4), a: 0 });
  if (sc.vflies.length > want && Math.random() < .1) sc.vflies.pop();
  for (const f of sc.vflies) { f.vx = (f.vx + rnd(-30, 30) * dt) * .96; f.vy = (f.vy + rnd(-30, 30) * dt) * .96; f.x += f.vx * dt; f.y += f.vy * dt; f.ph += dt * f.sp * 3; f.a = Math.min(1, f.a + dt * .5);
    if (!inView(f.x, f.y)) { f.x = rnd(cam.x, cam.right); f.y = rnd(cam.y, cam.bottom); } }
  // butterflies by day
  for (const b of sc.vbugs) { b.t += dt; const on = !wet && night < .1;
    if (!b.on || !inView(b.x, b.y)) { b.x = rnd(cam.x, cam.right); b.y = rnd(cam.y, cam.bottom); b.tx = b.x; b.ty = b.y; b.on = true; }
    if (b.t > b.next) { b.tx = b.x + rnd(-60, 60); b.ty = b.y + rnd(-40, 40); b.next = b.t + rnd(1.5, 4); }
    b.x += (b.tx - b.x) * dt * .8 + Math.sin(b.t * 7) * .3; b.y += (b.ty - b.y) * dt * .8 + Math.cos(b.t * 9) * .3; b.vis = on; }
  for (const c of sc.vclouds) { c.x += (8 + wind * 6) * dt; if (c.x - c.r > W * T) { c.x = -c.r; c.y = rnd(0, H * T); } }
  // update particles
  for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.t += dt; if (p.t > p.life) { P.splice(i, 1); continue; }
    if (p.k <= 1) { p.ph += dt * 3; p.vx += (wind * 14 - p.vx) * dt * .5; p.x += (p.vx + Math.sin(p.ph) * 10) * dt; p.z = Math.max(0, p.z - p.vy * dt); if (!p.z && p.life - p.t > 2.5) p.life = p.t + 2.5; }
    else if (p.k === 2) { p.ph += dt; p.x += (p.vx + wind * 4) * dt; p.y += (p.vy + Math.sin(p.ph * 2) * 3) * dt; }
    else if (p.k === 3 || p.k === 5) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy *= .97; } }
  // draw
  g.clear(); gl.clear();
  if (!wet && night < .3) for (const c of sc.vclouds) { if (c.x + c.r < L || c.x - c.r > Rt || c.y + c.r < Tp || c.y - c.r > B) continue; g.fillStyle(0x14283A, .07 * (1 - night / .3)); g.fillEllipse(c.x, c.y, c.r * 2, c.r * .9); g.fillEllipse(c.x + c.r * .5, c.y + 8, c.r * 1.4, c.r * .7); }
  for (const p of P) { const x = Math.round(p.x), y = Math.round(p.y);
    if (p.k <= 1) { const yy = Math.round(p.y - p.z), fl = Math.sin(p.ph * 2) > 0; g.fillStyle(p.c, Math.min(1, (p.life - p.t) / 1.5)); g.fillRect(x, yy, fl ? 2 : 1, 1); if (p.k === 1) g.fillRect(x + 1, yy + 1, 1, 1); }
    else if (p.k === 2) { g.fillStyle(0xF8D239, .7 * Math.sin(p.t / p.life * Math.PI)); g.fillRect(x, y, 1, 1); }
    else if (p.k === 3) { g.fillStyle(0xC3AC90, .6 * (1 - p.t / p.life)); g.fillRect(x, y, 2, 1); }
    else if (p.k === 4) { const a = Math.sin(p.t / p.life * Math.PI); g.fillStyle(0xF8F8F8, a); g.fillRect(x, y, 2, 1); g.fillRect(x + 1, y - 1, 1, 3); }
    else if (p.k === 6) { const q = p.t / p.life; g.lineStyle(1, 0xEBE4F2, .55 * (1 - q)); g.strokeEllipse(x, y, 4 + q * 18, 2 + q * 6); }
    else if (p.k === 5) { gl.fillStyle(p.c, Math.sin(p.t / p.life * Math.PI)); gl.fillRect(x, y, 1, 1); gl.fillStyle(p.c, .3 * Math.sin(p.t / p.life * Math.PI)); gl.fillRect(x - 1, y, 3, 1); gl.fillRect(x, y - 1, 1, 3); } }
  for (const b of sc.vbugs) { if (!b.vis) continue; const open = Math.sin(b.t * 18) > 0, x = Math.round(b.x), y = Math.round(b.y - 10 - Math.sin(b.t * 3) * 3);
    g.fillStyle(b.c, 1); if (open) { g.fillRect(x - 2, y, 2, 2); g.fillRect(x + 1, y, 2, 2); } else { g.fillRect(x - 1, y - 1, 1, 2); g.fillRect(x + 1, y - 1, 1, 2); } g.fillStyle(0x3A3A50, 1).fillRect(x, y, 1, 2); }
  for (const f of sc.vflies) { const b = (Math.sin(f.ph) * .5 + .5) * f.a; if (b < .05) continue; const x = Math.round(f.x), y = Math.round(f.y); gl.fillStyle(0xC8F050, .22 * b); gl.fillRect(x - 1, y - 1, 3, 3); gl.fillStyle(0xC8F050, .5 * b); gl.fillRect(x - 1, y, 3, 1); gl.fillRect(x, y - 1, 1, 3); gl.fillStyle(0xF8F8C8, b); gl.fillRect(x, y, 1, 1); }
  // lights: house windows and door at night, the Rootgate's glow always (stronger after dark)
  for (const [x, y, r, c, night_only] of sc.vlights) { const amt = night_only ? Math.min(1, night * 2.2) : .25 + night * 1.2; if (amt <= .02 || !inView(x, y)) continue;
    const fl = 1 + Math.sin(T0 * 9 + x) * .04 + (night_only ? 0 : Math.sin(T0 * 1.7) * .1); for (let k = 8; k >= 1; k--) { gl.fillStyle(c, .045 * amt); gl.fillCircle(x, y, r * fl * k / 8); } }
  // the Rootgate's doorway and runes breathe with light; lanterns and rune stones glow after dark
  const h = sc.vhollow; h.clear(); if (sc.siteGlow) { const pulse = .5 + Math.sin(T0 * 1.7) * .25;
    for (const [x, y, r, c, a] of sc.siteGlow) { const amt = a ? pulse * (.35 + night) : Math.min(1, night * 2.2); if (amt < .02 || !inView(x, y)) continue;
      for (let k = 6; k >= 1; k--) { h.fillStyle(c, .05 * amt); h.fillCircle(x, y, r * k / 6); } } }
}

// ---------- the ancient site round the Rootgate (the user's art, cut to native pixels) ----------
// Lanterns stand where the old pillars were and mossy walls where the old walls were (same blocked tiles);
// stairs lead down from the plaza to the road; rune stones, bushes, flowers, vines and fallen petals all round.
function valleySite(sc) {
  if (!sc.textures.exists('site_lantern_l')) return;
  const put = (k, x, y, o = {}) => { if (!sc.textures.exists(k)) return null; const im = sc.add.image(x, y, k).setOrigin(o.ox ?? .5, o.oy ?? 1).setDepth(o.d ?? y - 1); if (o.flip) im.setFlipX(true); return im; };
  const free = (tx, ty) => !S.objs[tx + ',' + ty] && !S.soil[tx + ',' + ty];
  const solidAt = (tx, ty) => { if (free(tx, ty)) solid[ty][tx] = true; };
  const glow = sc.siteGlow = [];
  // the doorway and the rune above it (positions inside the tree picture: 140 x 115, bottom-centre on the door)
  const tx0 = (ROOTGATE.door[0] + .5) * T - 70, ty0 = (ROOTGATE.door[1] + 1) * T - 115;
  glow.push([tx0 + 73, ty0 + 94, 22, 0x5BC9D2, 1], [tx0 + 74, ty0 + 71, 10, 0x9BE8E0, 1]);
  // lanterns: on the old pillar spots, and a pair either side of the door
  for (const [x, y] of RUINS.filter(r => r[2] === 'o_pillar')) { const k = x < 71 ? 'site_lantern_l' : 'site_lantern_r'; put(k, (x + .5) * T, (y + 1) * T); glow.push([(x + .5) * T, (y + 1) * T - 21, 26, 0xFFC878, 0]); }
  for (const x of [66, 77]) { const y = 14; put(x < 71 ? 'site_lantern_l' : 'site_lantern_r', (x + .5) * T, (y + 1) * T); solidAt(x, y); glow.push([(x + .5) * T, (y + 1) * T - 21, 26, 0xFFC878, 0]); }
  // mossy walls where the old walls stood (each old wall is 4 tiles: a pair of pieces covers it)
  for (const [x, y] of RUINS.filter(r => r[2] === 'o_wall')) { const bx = x * T - 5, by = (y + 1) * T; put('site_wall_l', bx, by, { ox: 0 }); put('site_wall_r', bx + 37, by, { ox: 0 });
    if (y < PLAZA.y) put(x < 71 ? 'site_vine_flower' : 'site_vine', bx + (x < 71 ? 2 : 60), by + 6, { ox: 0, d: by + .5 }); }
  // the stairs down from the plaza onto the road
  put('site_stairs', 72 * T, (PLAZA.y + PLAZA.h) * T + 18, { d: -3.5 });
  // rune stones on the grass either side of the plaza
  for (const [k, x, y] of [['site_runestone_big', 57, 18], ['site_runestone_small', 86, 19]]) { put(k, (x + .5) * T, (y + 1) * T); solidAt(x, y); glow.push([(x + .5) * T, (y + 1) * T - 15, 12, 0x9BE8E0, 1]);
    put('site_rocks', (x + .5) * T + 18, (y + 1) * T + 4); put('site_pebbles', (x + .5) * T - 16, (y + 1) * T + 2, { d: -3.6 }); }
  // planting: bushes and flowers round the plaza and at the tree's feet, ferns in the corners
  const plants = [['site_bush_pink', 59, 15], ['site_bush_white', 59, 20], ['site_bush_green', 84, 15], ['site_bush_pink', 84, 21], ['site_fern', 58, 23], ['site_fern', 85, 23],
    ['site_flowers_pink', 68, 14], ['site_flowers_white_s', 69, 14], ['site_flowers_pink_big', 74, 14], ['site_flowers_white', 75, 14], ['site_bush_white', 63, 14], ['site_bush_green', 79, 14],
    ['site_flowers_white', 62, 23], ['site_flowers_pink', 80, 23], ['site_bush_green', 68, 24], ['site_bush_pink', 75, 24], ['site_flowers_pink_big', 56, 16], ['site_flowers_white_s', 87, 17]];
  for (const [k, x, y] of plants) if (free(x, y)) put(k, (x + .5) * T, (y + 1) * T - 1);
  // fallen petals on the flagstones
  const R = mulberry(808);
  for (let i = 0; i < 16; i++) { const x = PLAZA.x + 1 + R() * (PLAZA.w - 2), y = PLAZA.y + .5 + R() * (PLAZA.h - 1); put(R() < .5 ? 'site_petals' : 'site_petals_b', x * T, y * T, { d: -3.8, flip: R() < .5 }); }
}
