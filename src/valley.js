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
  sc.deco = []; sc.farmFlowers=[]; const add = (k, x, y, ox, oy, sway) => { if (!sc.textures.exists(k)) return; const im = sc.add.image(x * T + 8 + ox, (y + 1) * T - 2 + oy, k).setOrigin(.5, 1).setDepth((y + 1) * T - 3);
    sc.deco.push({ im, x, y, bx: im.x, sway: sway ? .5 + R() * .8 : 0, ph: R() * 6 }); if(k.startsWith('dc_flower_'))sc.farmFlowers.push(sc.deco[sc.deco.length-1]); };
  for (let y = 4; y < H - 4; y++) for (let x = 4; x < W - 4; x++) {
    if (!valleyTileFree(x, y)) continue;
    const r = R(), n = VG.fbm(x / 6 + 3, y / 6);
    if (nearWater(x, y)) { if (r < .55) add(pick(DECO_KIND.reed), x, y, R() * 8 - 4, 0, 1); continue; }
    if (n > .62 && r < .45) { const f = DECO_KIND.flower[Math.floor(VG.hash(x >> 2, y >> 2) * 13)]; add(f, x, y, R() * 8 - 4, R() * 4 - 2, 1); if (R() < .5) add(f, x, y, R() * 10 - 5, -6 + R() * 3, 1); continue; }
    if (nearTree(x, y)) { if (r < .14) add(pick(DECO_KIND.fern), x, y, R() * 6 - 3, 0, 1); else if (r < .19) add(pick(DECO_KIND.mush), x, y, R() * 8 - 4, 0, 0); else if (r < .21) add(pick(DECO_KIND.fox), x, y, R() * 6 - 3, 0, 1); continue; }
    if (r < .035) add(pick(DECO_KIND.sprout), x, y, R() * 8 - 4, 0, 1); else if (r < .05) add(pick(DECO_KIND.pebble), x, y, R() * 8 - 4, R() * 4, 0); else if (r < .058) add(pick(DECO_KIND.fern), x, y, 0, 0, 1);
  }
  // lily pads on the lake and pond, seeded once for the animated water layer
  sc.farmPads=[]; const LR=mulberry(99);
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    if (ter[y][x] !== 2 || [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]].some(([i, j]) => ter[y + j][x + i] !== 2) || LR() > .07) continue;
    const cx = x * T + 4 + LR() * 8, cy = y * T + 4 + LR() * 8, s = LR() < .3 ? 2 : 0;
    sc.farmPads.push({x:Math.round(cx),y:Math.round(cy),s,ph:(x*5+y*11)%8,flower:LR()<.35,kind:sc.farmPads.length%5});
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
  sc.vchk -= dt;
  if(calmBloom()){dt=0;sc.vp.length=0;}
  sc.vT += dt; const T0 = sc.vT, cam = sc.cam.worldView, g = sc.vfx, gl = sc.vglow, night = sc.nightA || 0, wet = S.rain || S.weather === 'storm' || S.weather === 'snow';
  const wind = farmBreeze(T0);
  const L = cam.x - 40, Rt = cam.right + 40, Tp = cam.y - 60, B = cam.bottom + 60, inView = (x, y) => x > L && x < Rt && y > Tp && y < B;
  const P = sc.vp, emit = p => { if (P.length < [0,40,100,190][bloomQuality(sc)]) P.push(p); };
  // plants: sway in the wind, and step aside for anything built, tilled or paved
  const check = sc.vchk <= 0; if (check) sc.vchk = .5;
  for (let i = sc.deco.length - 1; i >= 0; i--) { const o = sc.deco[i]; if (!inView(o.im.x, o.im.y)) continue;
    if (check) { const k = o.x + ',' + o.y; if (S.soil[k] || S.objs[k] || S.paths[k] || S.fences[k] || ter[o.y][o.x] || (occ[o.y][o.x] >= 0 && !DEB[occ[o.y][o.x]].gone) || dynBlock(o.x, o.y)) { o.im.destroy(); sc.deco.splice(i, 1); continue; } }
    if (o.sway) bloomBend(sc,o,T0,wet?wind*1.7:wind,o.sway); }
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
  const want = wet ? 0 : Math.round(Math.max(0, (night - .08) / .35) * [0,10,24,40][bloomQuality(sc)]);
  while (sc.vflies.length < want) sc.vflies.push({ x: rnd(cam.x, cam.right), y: rnd(cam.y, cam.bottom), vx: 0, vy: 0, ph: rnd(0, 6), sp: rnd(.6, 1.4), a: 0 });
  if (sc.vflies.length > want && Math.random() < .1) sc.vflies.pop();
  for (const f of sc.vflies) { f.vx = (f.vx + rnd(-30, 30) * dt) * .96; f.vy = (f.vy + rnd(-30, 30) * dt) * .96; f.x += f.vx * dt; f.y += f.vy * dt; f.ph += dt * f.sp * 3; f.a = Math.min(1, f.a + dt * .5);
    if (!inView(f.x, f.y)) { f.x = rnd(cam.x, cam.right); f.y = rnd(cam.y, cam.bottom); } }
  // butterflies by day
  for (const b of sc.vbugs) { if(!dt){b.vis=false;continue;} b.t += dt; const on = !wet && night < .1;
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

// Bloom visual layers. World coordinates stay independent of physics and camera scroll.
const bloomMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
function calmBloom() { return !!(opts.reduceMotion || bloomMotion?.matches); }
function bloomQuality(sc) {
  return calmBloom() ? 0 : Math.min(({low:1,medium:2,high:3})[opts.effects] || 3,sc.bloomFX?.limit ?? 3);
}
function bloomLayer(sc) {
  if (!sc?.p || !sc.add?.graphics || !sc.cam?.worldView) return null;
  if (sc.bloomFX?.top.active && sc.bloomFX.owner===sc.pspr) return sc.bloomFX;
  const layer = z => sc.add.graphics().setDepth(z);
  return sc.bloomFX={owner:sc.pspr,floor:layer(-2),top:layer(8991),light:layer(9004).setBlendMode(Phaser.BlendModes.ADD),
    pool:[],count:0,limit:3,slow:0,fast:0,now:sc.time.now,t:0,next:0,props:[],feet:new Map(),seed:729,
    rand(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296;}};
}
const bloomCap=[10,32,72,120];
function bloomDot(f,q,k,x,y,c,life,vx=0,vy=0,size=1,angle=0,ambient=false) {
  const max=bloomCap[q];
  if (ambient && f.count>=max*.55) return;
  let i=f.count;
  if (i>=max) {
    i=0; while(i<f.count && !f.pool[i].ambient) i++;
    if(i===f.count) return;
  } else f.count++;
  const d=f.pool[i] ||= {};
  d.k=k; d.x=x; d.y=y; d.c=c; d.life=life; d.age=0; d.vx=vx; d.vy=vy; d.size=size; d.angle=angle; d.ambient=ambient;
}
function bloomBurst(sc,x,y,c=0xffdb78,k='star',n=8) {
  const f=bloomLayer(sc);
  if(!f || !Number.isFinite(x+y)) return;
  const q=bloomQuality(sc);
  if(!q) return bloomDot(f,q,'still',x,y,c,.27);
  if(k==='ring'||k==='heal'||k==='crown') bloomDot(f,q,'ring',x,y,c,.46,0,0,k==='crown'?32:17);
  const count=Math.ceil(n*(q+1)/4);
  for(let i=0;i<count;i++){
    const a=6.283*(i+f.rand()*.6)/count, r=12+f.rand()*29;
    bloomDot(f,q,k==='ring'?'star':k,x,y,c,.26+f.rand()*.36,Math.cos(a)*r,Math.sin(a)*r*.55-(k==='chip'?22:12),1+Math.floor(f.rand()*2),a);
  }
}
function bloomReward(c,k='crown') {
  const sc=globalThis.scene;
  if(sc?.p && sc.pspr?.active) bloomBurst(sc,sc.p.x,sc.p.y-14,c,k,15);
}
function bloomSwing(sc,kind,dir,reach,element,heavy) {
  const f=bloomLayer(sc), q=bloomQuality(sc);
  if(!f||!q) return;
  const a=Math.atan2(dir[1],dir[0]), x=sc.p.x,y=sc.p.y-11;
  const c=EL.col[element]||({battleaxe:0xffbb77,scythe:0xa3e7cf,staff:0xc399ff,spellbook:0xffcb80,wand:0x87cdff})[kind]||0xdaf6ff;
  const tip=(r,k,n)=>bloomBurst(sc,x+dir[0]*r,y+dir[1]*r,c,k,n);
  switch(kind){
    case 'staff': case 'wand': case 'spellbook': case 'book': return tip(14,kind==='wand'?'star':kind==='staff'?'ring':'crown',7);
    case 'hammer': case 'mace': tip(18,'chip',8); return tip(18,'ring',3);
    case 'gauntlets': case 'fist': return tip(13,'spark',7);
    case 'crossbow': tip(12,'spark',4); break;
    case 'dagger': case 'katana': bloomDot(f,q,'lance',x,y+3,c,.14,0,0,reach||18,a+.16); break;
    case 'bow': case 'spear': case 'rapier': case 'trident': break;
    default:
      if(kind==='battleaxe'||kind==='greatsword') tip(19,'chip',4);
      if(kind==='scythe') bloomDot(f,q,'arc',x,y,0x87be94,.29,0,0,18,a);
      return bloomDot(f,q,'arc',x,y,c,heavy ? .28:.19,0,0,reach||22,a);
  }
  bloomDot(f,q,'lance',x,y,c,kind==='bow' ? .21:.15,0,0,reach||26,a);
}
function bloomPaint(f,dt,q) {
  const round=Math.round;
  for(let i=f.count-1;i>=0;i--){
    const d=f.pool[i],u=(d.age+=dt)/d.life,k=d.k;
    if(u>=1 || (!q && k!=='still') || i>=bloomCap[q]){
      f.pool[i]=f.pool[--f.count]; f.pool[f.count]=d; continue;
    }
    const g=k==='track'||k==='ring'?f.floor:f.top, a=1-u,s=d.size;
    const x=round(d.x+d.vx*d.age),y=round(d.y+d.vy*d.age+(k==='chip'?74*d.age*d.age:0));
    g.fillStyle(d.c,a);
    switch(k){
      case 'track': g.fillStyle(d.c,a*.38).fillRect(x,y,s,2);break;
      case 'ring': g.lineStyle(1,d.c,.76*a).strokeEllipse(x,y,4+s*u*2,2+s*u);break;
      case 'smoke': g.fillStyle(d.c,.36*a).fillRect(x,y,round(2+u*4),round(2+u*4));break;
      case 'heal': g.fillRect(x-2,y,5,1).fillRect(x,y-2,1,5);break;
      case 'heart': g.fillRect(x-2,y-1,2,2).fillRect(x+1,y-1,2,2).fillRect(x-1,y,3,2).fillRect(x,y+2,1,1);break;
      case 'arc': case 'lance':
        for(let j=0;j<16;j++){
          const b=d.angle+(k==='arc'?(u-.5)*1.7-j*.067:0),r=k==='arc'?s:s*(.3+.7*u)-j;
          if(r>0) g.fillStyle(j<4?0xfff6db:d.c,a*(1-j/17)).fillRect(round(x+Math.cos(b)*r),round(y+Math.sin(b)*r),2,2);
        }break;
      case 'Spark': case 'spark': g.lineStyle(1,d.c,a).lineBetween(x-2,y+2,x+1,y).lineBetween(x+1,y,x,y-2);break;
      case 'Tide': g.lineStyle(1,d.c,a).strokeEllipse(x,y,4,4);break;
      case 'Leaf': g.fillRect(x,y,3,1).fillRect(x+1,y-1,3,1);break;
      case 'Ember': g.fillRect(x,y,2,3).fillStyle(0xffdf89,a).fillRect(x,y+2,1,1);break;
      case 'Gale': g.fillRect(x,y,5,1).fillRect(x+4,y-1,2,1);break;
      case 'Shade': g.fillRect(x,y,1,3).fillRect(x+1,y+2,2,1);break;
      case 'Wild': g.fillRect(x,y,1,2).fillRect(x+2,y-1,1,2);break;
      case 'Stone': case 'chip': g.fillRect(x,y,s+1,s);break;
      case 'Frost': g.fillRect(x-1,y-1,3,3);break;
      default: g.fillRect(x-1,y,3,1).fillRect(x,y-1,1,3);
        if(k==='crown'||k==='Glow') f.light.fillStyle(d.c,a*.18).fillEllipse(x,y,7,7);
    }
  }
}

function bloomBend(sc,o,t,wind,amp) {
  if(!sc.bloomFX?.quality) { o.im.x=o.bx; return; }
  const x=o.bx,y=o.im.y, p=sc.p, m=sc.mon;
  const push=a=>Math.max(0,1-Math.hypot(x-a.x,y-a.y)/15)*(x<a.x?-4:4);
  const contact=push(p)+(sc.mspr.visible&&!m.rejoin?push(m):0);
  o.bend=(o.bend||0)+(contact-(o.bend||0))*(1-Math.exp(-14*(sc.bloomFX?.dt||.016)));
  o.im.x=o.bx+Math.round(Math.sin(t*1.9-x*.027+y*.01+o.ph*.15)*amp*wind+o.bend);
}
// colours drawn by the farm life keep to the game palette (palNear in src/game.js; tests load this file alone)
const palN = c => typeof palNear === 'function' ? palNear(c) : c;
// Farm life stays in scene-local state. No save fields or gameplay RNG.
function farmBreeze(t,storm=false) {
  return (.52+.42*Math.sin(t*.61)+.26*Math.sin(t*1.37))*(storm?1.65:1);
}
const farmInk={o:0x3a3a50,d:0x565972,w:0xfff5d5,a:0xf5bd4d,r:0xd97444,
  b:0x79524c,l:0xa9d750,g:0x49944a,f:0x205d52,c:0x97e9eb,m:0x4889a0,s:0x98a3ba,
  k:0x46465e,e:0x5e5051,n:0x716467,p:0x978072,h:0xb69c85,i:0xc3ac90};   /* the chimney's stone: the palette's stone ramp */
const farmArt={
  bee:['.w.w.','oaora','.ooo.'],beeUp:['..w..','.wcw.','oaora','.ooo.'],
  perch:['...ooo.','..oswoo','..ossra','oobdrr.','.oswwo.','..ooo..','..b.b..'],
  takeoff:['.oo....','ossooo.','.osdwoo','oobssra','.oswwo.','..ooo..'],
  fly:['...ooo.','..oswoo','oobssra','.oswwo.','..oso..','...oo..'],
  frog:['.oo.oo.','oloollo','ogllggo','.gwwg..','ggffgg.'],
  leap:['....oo.','..ogllo','.ggwwg.','ggff...','l..g...'],
  fish:['....ff...','f..fmmff.','.ffmmccfo','f..fffff.'],
  // a stone chimney stack standing on the right-hand roof slope beside the ridge: its cap and flue seen from above, its front face below
  chimney:['.oooooooo.','oiiiiiiiho','ohkkkkkkno','onnnnnnnno','oooooooooo','.oihpiiho.','.opppnppo.','.ohpiihpo.','.onpppnpo.','.oihpiiho.','.opppnppo.','.ohpiihpo.','.onpppnpo.','.oeneeneo.','.oooooooo.']
};
function farmStamp(g,name,x,y,flip=false,alpha=1){
  const rows=farmArt[name]; x=Math.round(x); y=Math.round(y);
  for(let j=0;j<rows.length;j++){
    const row=rows[j];
    for(let i=0;i<row.length;){
      const start=i,k=row[i++]; while(row[i]===k)i++;
      if(k!=='.')g.fillStyle(palN(farmInk[k]),alpha).fillRect(x+(flip?row.length-i:start),y+j,i-start,1);
    }
  }
}
function farmHive(f,x,y,phase) {
  const t=f.t+phase, a=t*1.95;
  farmStamp(f.top,Math.sin(t*25)>0?'beeUp':'bee',x-2+Math.sin(a)*9,y-10+Math.sin(a*2)*3,Math.cos(a)<0);
}
function farmWater(sc,f,q,wet,snow) {
  const g=f.floor,t=f.t;
  for(const p of sc.farmPads||[]){
    if(!f.inside(p.x,p.y))continue;
    const x=p.x,y=p.y+(q?Math.round(.8*Math.sin(t*2+p.ph)):0);
    g.fillStyle(palN(0x17704b)).fillEllipse(x,y+1,11+p.s*2,6+p.s);
    g.fillStyle(palN(0x49a92f)).fillEllipse(x,y,10+p.s*2,5+p.s);
    g.fillStyle(palN(0x3a93b0)).fillRect(x,y-1,4,1);
    if(p.flower)g.fillStyle(palN(0xebe4f2)).fillRect(x-2,y-2,3,2).fillStyle(palN(0xf2b22b)).fillRect(x-1,y-2,1,1);
    if(!q||snow)continue;
    const u=(t+p.ph)%8;
    if(p.kind===0){
      if(u<3)farmStamp(g,'frog',x-3,y-5);
      else if(u<3.48){
        const v=(u-3)/.48;
        farmStamp(g,'leap',x-3+v*10,y-5-9*Math.sin(v*Math.PI)+6*v);
      }else if(u<4.25||u>7.55){
        const enter=u>7.55,r=enter?(u-7.55)/.45:(u-3.48)/.77;
        g.lineStyle(1,palN(0xc2f6ef),.8*(1-r)).strokeEllipse(x+(enter?0:10),y+(enter?0:6),5+r*14,2+r*6);
      }
    }else if(p.kind===1&&!wet&&q>1){
      const dx=Math.round(x+15*Math.sin(u*Math.PI/4)),dy=Math.round(y-9+4*Math.sin(u*Math.PI/2));
      g.fillStyle(palN(0x3a3a50)).fillRect(dx-2,dy,6,1);
      const span=Math.sin(t*29)>0?3:1;
      g.fillStyle(palN(0xbceef2),.9).fillRect(dx,dy-span,2,span*2+1);
    }
  }
}
function farmLife(sc,f,q,wet,snow) {
  const t=f.t,wind=farmBreeze(t,wet),day=(sc.nightA||0)<.14&&!snow&&!wet;
  const hs=typeof HOUSE!=='undefined'?HOUSE:null,x=hs?hs.x*T:0,y=hs?hs.y*T:0;   /* the farmhouse's chimney and windows (tests load this file alone) */
  if(hs&&(f.inside(x+88,y+50)||f.inside(x+88,y+120))){
    // its shadow falls down and to the right across the tiles (17 Dec 2026, the developer: "Make the chimney fit"; it used to sit on the roof's edge, half off the tiles, flat on)
    f.top.fillStyle(palN(0x3a3a50),.34).fillRect(x+106,y+31,2,13).fillRect(x+108,y+34,1,11).fillRect(x+98,y+43,11,2);
    farmStamp(f.top,'chimney',x+96,y+28);
    if(q){
      for(let i=0;i<4;i++){
        const u=(t*.48+i*.25)%1,w=3+Math.floor(6*u);
        const px=Math.round(x+101+u*(7+wind*11)+Math.sin(u*8+t)*2-w/2),py=Math.round(y+28-32*u);
        f.top.fillStyle(palN(0xf7e7d9),.55*(1-u)).fillRect(px,py,w,w-1).fillRect(px+1,py-1,w-2,1);
      }
    }
    const night=sc.nightA||0;
    for(const [dx,dy,start] of [[26,132,.05],[39,132,.05],[78,101,.15],[90,101,.15]]){
      const alpha=Math.min(.74,Math.max(0,(night-start)*3))*(q ? .96+.04*Math.sin(t*3+dx):1);
      if(alpha)f.light.fillStyle(0xff9e34,alpha).fillRect(x+dx,y+dy,8,dy===101?7:4);
    }
  }
  farmWater(sc,f,q,wet,snow);
  if(!q){
    if(f.beds)for(const b of f.beds)if(b.im?.active){b.im.rotation=0;b.im.y=b.y;}
    f.beds=null;f.lifeAt=0;return;
  }
  if(!f.beds||t>=f.lifeAt){
    if(f.beds)for(const b of f.beds)if(b.im.active){b.im.rotation=0;b.im.y=b.y;}
    f.lifeAt=t+.22; f.beds=[]; f.blooms=[]; f.perches=[];
    const view=sc.cam.worldView;
    for(let j=Math.floor(view.y/T)-1;j<=Math.ceil(view.bottom/T)+1;j++)
      for(let i=Math.floor(view.x/T)-1;i<=Math.ceil(view.right/T)+1;i++){
        const k=i+','+j,soil=S.soil[k];if(!soil)continue;
        const o=sc.soilSpr?.[k];if(!o)continue;
        const xx=i*T+8, yy=j*T+15, im=o.crop;
        if(o.farmWasWet===false&&soil.w&&!wet)
          for(let n=-1;n<=1;n++)bloomDot(f,q,'chip',xx,yy-4,palN(0x87e2ff),.32,18*n,-16,1);
        if(o.farmRipe&&!soil.c&&Math.hypot(sc.p.x-xx,sc.p.y-yy)<50){
          for(let n=-2;n<=2;n++)bloomDot(f,q,'chip',xx,yy-7,n%2?palN(0x72b748):palN(0xf6cf64),.42,13*n,-26+Math.abs(n)*3,2);
        }
        if(o.farmEmpty&&soil.c)o.farmStart=t;
        o.farmEmpty=!soil.c;o.farmWasWet=!!soil.w;o.farmRipe=!!soil.c&&cropRipe(soil.c);
        if(im?.active)f.beds.push({im,y:yy,ripe:o.farmRipe,start:o.farmStart,phase:i*.55+j*.33});
      }
    for(const b of sc.farmFlowers||[])if(b.im?.active&&b.im.visible&&f.inside(b.im.x,b.im.y)&&b.im.texture.key.startsWith('dc_flower_')){
      f.blooms.push(b);if(f.blooms.length>=q*2)break;
    }
    for(const im of sc.fenceSpr||[])if(im.active&&im.texture.key==='fences'&&f.inside(im.x,im.y)&&!f.perches.some(p=>Math.abs(p.x-im.x)<94)){
      f.perches.push(im);if(f.perches.length>=q)break;
    }
  }
  for(const b of f.beds){
    if(!b.im.active)continue;
    const wave=Math.sin(1.9*t-b.im.x*.027+b.y*.01);
    b.im.rotation=.047*wind*wave;
    const pulse=(t+b.phase)%5.5;
    const lift=b.ripe&&pulse<.48?2*Math.sin(pulse*Math.PI/.48):0;
    const sprout=b.start!=null&&t-b.start<.4?2*Math.sin((t-b.start)*Math.PI/.4):0;
    b.im.y=b.y-Math.round(lift+sprout);
    if(b.ripe&&pulse<.25&&q>1)f.top.fillStyle(palN(0xffec9d),.9).fillRect(b.im.x+4,b.y-18,1,3).fillRect(b.im.x+3,b.y-17,3,1);
  }
  if(!day||sc.raid)return;
  for(let i=0;i<f.blooms.length;i+=2){
    const b=f.blooms[i];if(b.im.active)farmHive(f,b.im.x,b.im.y,b.ph);
  }
  for(const im of f.perches){
    if(!im.active)continue;
    const close=Math.hypot(im.x-sc.p.x,im.y-sc.p.y)<43;
    if(close&&im.flyAt==null){im.flyAt=t;im.flySign=sc.p.x<im.x?1:-1;}
    let u=im.flyAt==null?0:t-im.flyAt;
    if(u>1.25&&close){im.flyAt=t-1.26;continue;}
    if(u>1.25&&u<4)continue;
    if(u>=5.25){im.flyAt=null;u=0;}
    const travel=u>=4?5.25-u:u,sign=im.flySign||1;
    const hop=u?0:Math.max(0,Math.sin((t+im.x)%3.5*6))*((t+im.x)%3.5<.53?3:0);
    const pose=u?(Math.sin(t*22)>0?'fly':'takeoff'):'perch';
    farmStamp(f.top,pose,im.x-4+travel*48*sign,im.y-19-travel*40-hop,(u>=4?-sign:sign)<0,Math.max(0,1-travel*.8));
  }
}

function bloomShore(sc,f,v,q,wet,snow) {
  const grid=sc.room?.ter||ter,g=f.floor,t=f.t;
  // Stable world-space sampling. No reshuffling when the camera moves.
  for(let j=Math.floor(v.y/T)-1;j<=Math.ceil(v.bottom/T);j++){
    const row=grid[j]; if(!row) continue;
    for(let i=Math.floor(v.x/T)-1;i<=Math.ceil(v.right/T);i++){
      const x=i*T,y=j*T,h=Math.abs((i*2654435761 ^ j*2246822519)>>>0);
      if(row[i]===2){
        if(q>1&&sc.scene.key==='farm'&&!snow&&h%17===3&&row[i-1]===2&&row[i+1]===2&&grid[j-1]?.[i]===2&&grid[j+1]?.[i]===2){
          const angle=t*.9+h%30,sx=x+4+Math.sin(angle)*13,sy=y+5+Math.sin(angle*2)*4;
          farmStamp(g,'fish',sx,sy,Math.cos(angle)<0,.54);
          if((t+h%11)%11<.7)g.lineStyle(1,palN(0xc0ffff),.42).strokeEllipse(x+8,y+8,6+(t+h%11)%11*12,4);
        }
        const crest=Math.round(Math.sin(t*2+i*.8+j));
        if(grid[j-1]?.[i]!==2) {
          g.fillStyle(0xe4fff3,.54).fillRect(x+1,y+2+crest,11,1).fillRect(x+13,y+3+crest,2,1);
          if(q>1) for(let k=0;k<3;k++) g.fillStyle(0x375e62,.19-k*.04).fillRect(x+2+crest+k,y+5+k*3,12-k*2,2);
        }
        if(row[i-1]!==2) g.fillStyle(0xdafbf0,.42).fillRect(x+2+crest,y+3,1,8);
        if(row[i+1]!==2) g.fillStyle(0xdafbf0,.42).fillRect(x+13+crest,y+5,1,7);
        if(grid[j+1]?.[i]!==2) g.fillStyle(0xdafbf0,.42).fillRect(x+4,y+13+crest,9,1);
        if(q>1 && h%4===1) g.fillStyle(0xfff6cd,.24+.19*Math.sin(t*2+i)).fillRect(x+4+crest,y+8,6,1);
      } else if(wet && !row[i] && h%23===4 && !S.soil[i+','+j] && !S.objs[i+','+j]){
        g.fillStyle(0x517892,.32).fillEllipse(x+8,y+9,14,5).fillStyle(0xe4f2f5,.48).fillRect(x+4,y+8,6,1);
        if(q && f.rand()<f.dt*1.3) bloomDot(f,q,'ring',x+7,y+9,0xdef8ff,.35,0,0,5,0,true);
      } else if(snow && h%9===2 && !row[i]) g.fillStyle(0xebf8ff,.37).fillEllipse(x+6,y+8,9,4);
    }
  }
}
function bloomTown(sc,f,v,q,wet,snow) {
  const t=f.t,g=f.floor,gl=f.light,night=sc.nightA||0,G=sc.raid;
  if(G && sc.valleyLife?.actors) for(const id of G.crew||[]){
    const npc=sc.valleyLife.actors[id]?.v;
    if(npc?.visible && f.inside(npc.x,npc.y)) gl.fillStyle(0xffcc85,.18).fillEllipse(npc.x,npc.y-6,18,20);
  }
  farmLife(sc,f,q,wet,snow);
  const sun=Math.max(-1,Math.min(1,(S.time-780)/350));
  const wind=farmBreeze(t,wet),gust=wind*Math.sin(t*2);
  const gateX=ROOTGATE.door[0]*T+8,gateY=(ROOTGATE.door[1]+1)*T;
  const near=Math.max(0,1-Math.hypot(sc.p.x-gateX,sc.p.y-gateY)/96);
  if(near>0){
    gl.fillStyle(G?0xff6757:0x79efdd,near*(.13+.045*Math.sin(t*3))).fillEllipse(gateX,gateY-19,35,53);
    for(let j=0;j<3;j++){
      const u=(t*.6+j/3)%1;
      g.lineStyle(1,0xa6ffde,near*(1-u)*.65).strokeEllipse(gateX,gateY,16+u*52,5+u*20);
    }
  }
  if(sc.seedDrop?.active) gl.fillStyle(0xb3fff4,.32+.08*Math.sin(t*4)).fillEllipse(sc.seedDrop.x,sc.seedDrop.y,18,19);
  if(G){
    f.top.fillStyle(0x722652,.12).fillRect(v.x-8,v.y-8,v.width+16,v.height+16);
    const hp=G.hp/G.max, c=hp<.35?0xff8568:0x96f9ed;
    gl.lineStyle(1,c,.31+.13*Math.sin(t*(hp<.35?8:3))).strokeEllipse(G.x,G.y-12,33,44);
    if(f.hp>G.hp) bloomBurst(sc,G.x,G.y-13,0xff946c,'chip',6);
    f.hp=G.hp;
  } else f.hp=0;
  for(const d of sc.vtrees||[]){
    if(!d.spr?.active || d.gone || !f.inside(d.spr.x,d.spr.y)) continue;
    const x=d.spr.x,y=d.spr.y;
    d.spr.rotation=q ? .014*Math.sin(t*1.9-x*.027+y*.01)*farmBreeze(t,wet):0;
    if(q>1&&!snow&&!G){
      const u=((t+x*.13+y*.21)%9)/4;
      if(u<1){
        const lx=Math.round(x-12+u*19+Math.sin(11*u)*5+wind*4),ly=Math.round(y-51+u*49);
        f.top.fillStyle(palN(0x547934),1-u*u).fillRect(lx,ly,3,1);
        f.top.fillStyle(palN(0xd7dc58),1-u*u).fillRect(lx+(Math.sin(u*18)>0?2:0),ly-1,2,1);
      }
    }
    if(q && wet && f.rand()<f.dt*.9) bloomDot(f,q,'chip',x+f.rand()*20-10,y-28,0xabdfef,.42,-4,42,1,0,true);
    g.fillStyle(0x393758,.11).fillEllipse(x+sun*11,y-3,24+12*Math.abs(sun),9);
  }
  const roof=(x,y,width,tier,work)=>{
    if(!f.inside(x,y)) return;
    const warm=night>.06||wet;
    g.fillStyle(0x38344f,.14).fillEllipse(x+sun*12,y-3,width,14);
    if(warm || Math.hypot(sc.p.x-x,sc.p.y-y)<33){
      gl.fillStyle(0xffb85a,warm ? .16:.09).fillEllipse(x,y-6,23+tier*3,32);
      g.fillStyle(0xffca80,.21).fillTriangle(x-6,y,x+6,y,x+12,y+18).fillTriangle(x-6,y,x-12,y+18,x+12,y+18);
    }
    if(!q)return;
    if(work && f.rand()<f.dt*2) bloomDot(f,q,'smoke',x+width*.21,y-57,0xefe1cd,2,5+gust,-14,2,0,true);
    if(wet && f.rand()<f.dt*5) bloomDot(f,q,'chip',x+(f.rand()-.5)*width*.65,y-30,0xc7e5f3,.32,-4,65,1,0,true);
    if(snow) f.top.fillStyle(0xf4fafc,.46).fillRect(x-9,y-29,18,2);
  };
  roof(DOOR.x*T,(DOOR.y+1)*T,106,1,false);
  for(const id in S.res){
    const r=S.res[id],b=TOWN_B[r.b]; if(!b || r.x==null) continue;
    const x=(r.x+b.door)*T+8,y=(r.y+b.h)*T;
    roof(x,y,b.w*T,r.tier||1,r.state==='resident' && /smith|bak|work|kitchen/.test(r.b));
    if(!f.inside(x,y)) continue;
    if(r.state==='resident' && r.tier>1 && !f.shops?.has(id)){
      (f.shops ||= new Set()).add(id);
      bloomBurst(sc,x,y-20,r.tier===3?0xffd26e:0x8ef2e4,'star',6);
    }
    if(r.state==='construction'||r.up){
      if(q && f.rand()<f.dt*3) bloomDot(f,q,'chip',x,y-14,0xe5b67a,.5,12,-14,2,0,true);
    } else if(r.tier>1){
      const yy=y-29+Math.round(gust);
      f.top.fillStyle(r.tier===3?0xf4c455:0x75c6ae,.91).fillRect(x-11,yy,22,2);
      for(let i=-10;i<=10;i+=5) f.top.fillRect(x+i,yy+2,2,2);
    }
  }
  if(f.now>=f.next){
    f.next=f.now+450; f.props.length=0;
    for(const key in sc.objSpr){
      const im=sc.objSpr[key],o=S.objs[key];
      if(im?.active && o && f.inside(im.x,im.y) && (o.wear||o.out||MACH[o.t]||o.t==='beehive'||o.t==='raid_crystal'||DEFENCE[o.t])) f.props.push({im,o});
    }
  }
  for(const {im,o} of f.props){
    if(!im.active)continue;
    const x=im.x,y=im.y-im.height*.68;
    if(q&&o.t==='beehive'&&!wet&&!snow&&night<.14&&!G)farmHive(f,x,y,x*.03);
    if(MACH[o.t]){
      const working=q&&o.out&&!machReady(o);
      if(!MACH[o.t].fire&&o.t!=='beehive'){
        const base=(im.farmBaseY??=im.y);
        im.y=base-(working&&Math.sin(t*7+x)>.6?1:0);
      }else if(working&&MACH[o.t].fire){
        gl.fillStyle(0xff943a,.25+.08*Math.sin(t*13)).fillEllipse(x,y+6,19,13);
        if(f.rand()<f.dt*6)bloomDot(f,q,'chip',x,y,palN(0xffc75b),.42,f.rand()*18-9,-35,1,0,true);
      }
    }
    if(o.wear && q && f.rand()<f.dt*2) bloomDot(f,q,'smoke',x,y,0x654f54,1.5,5,-12,2,0,true);
    if(o.out && !machReady(o) && q && f.rand()<f.dt*2) bloomDot(f,q,'smoke',x,y,0xf4f0da,1,-3,-10,2,0,true);
    if(o.t==='raid_crystal'||/brazier/.test(o.t)) gl.fillStyle(o.t==='raid_crystal'?0x8effeb:0xff9e44,.13+.04*Math.sin(t*4+x)).fillEllipse(x,y,30,29);
    if(G && DEFENCE[o.t]?.kind==='bell' && G.pause>0) gl.lineStyle(1,0xffdc88,.52).strokeEllipse(x,y,9+(t*25)%24,7+(t*17)%16);
  }
  if(!wet && !snow && night<.15 && q>1){
    const bx=((t*38+S.day*73)%(W*T+80))-40,by=H*T*(.5+.31*Math.sin(Math.floor((t*38+S.day*73)/(W*T+80))*7+S.day));
    for(let i=0;i<3;i++){
      const x=Math.round(bx-i*9),y=Math.round(by+i*6+Math.sin(t*2+i)*2),wing=Math.round(Math.sin(t*9+i)*2);
      f.top.lineStyle(1,0x494563,.76).lineBetween(x-3,y+wing,x,y).lineBetween(x,y,x+3,y+wing);
      g.fillStyle(0x363a55,.15).fillEllipse(x+6,y+28,7,2);
    }
  }
}

function bloomFrame(sc) {
  const f=bloomLayer(sc); if(!f)return;
  const now=sc.time.now, delta=now-f.now,dt=f.dt=Math.min(.065,Math.max(0,delta/1000)); f.now=now;
  // Sustained slow frames lower detail. Recover slowly so settings never flicker.
  if(delta>0 && delta<150){
    f.slow=delta>35?f.slow+delta:Math.max(0,f.slow-delta);
    f.fast=delta<24?f.fast+delta:0;
    if(f.slow>1100){f.limit=Math.max(1,f.limit-1);f.slow=0;}
    if(f.fast>6000){f.limit=Math.min(3,f.limit+1);f.fast=0;}
  }
  const q=f.quality=bloomQuality(sc), v=sc.cam.worldView, farm=sc.scene.key==='farm',room=sc.scene.key==='rootwood';
  f.floor.clear(); f.top.clear(); f.light.clear();
  if(!v.width||!v.height)return;
  const t=f.t+=q?dt:0,wet=farm&&(S.rain||S.weather==='storm'),snow=farm&&S.weather==='snow',swamp=room&&rwSwamp();
  f.inside=(x,y)=>x>v.x-74&&x<v.right+74&&y>v.y-74&&y<v.bottom+90;
  if(farm||room){
    if(farm || sc.room.ter) bloomShore(sc,f,v,q,wet,snow);
    if(farm) bloomTown(sc,f,v,q,wet,snow);
    if((swamp||wet||S.weather==='fog'&&farm)&&q>=2){
      for(let i=0;i<q;i++){
        const x=v.x-70+(t*9+i*137)%(v.width+140);
        f.top.fillStyle(swamp?0xadcdb1:0xc4d6ef,.065).fillEllipse(x,v.y+v.height*(.2+i*.26),166,19);
      }
    }
    if(room && q>1 && f.rand()<dt*4){
      const x=v.x+f.rand()*v.width,y=v.y+f.rand()*v.height;
      bloomDot(f,q,swamp?'Glow':'Leaf',x,y,swamp?0xb8e776:0xabc961,2,6,swamp?-7:10,1,0,true);
    }
  } else if(S.time<1110 && S.time>340){
    f.light.fillStyle(0xffdda0,S.rain ? .025 : .064).fillTriangle(36,37,56,37,112,143).fillTriangle(36,37,70,143,112,143);
    if(q && f.rand()<dt*2) bloomDot(f,q,'Glow',52+f.rand()*23,72+f.rand()*37,0xffe7b7,2,4,4,1,0,true);
  }
  if(now>=(f.gearAt||0)){
    f.gearAt=now+240;
    const id=held()?.id;
    f.enchant=id && WEAPONS[id] && EL.col[runeOf(sockOf(id))?.el||WEAPONS[id].el];
  }
  function actor(a,s,isMon){
    const mirror=isMon?'companionMirror':'heroMirror';
    f[mirror]?.setVisible(false);
    if(!isMon && q && sc.dashTrailUntil>now && s?.visible && now>=(f.nextDash||0)){
      f.nextDash=now+32;
      bloomDot(f,q,'Gale',a.x,a.y-4,0xbcecfa,.18,0,-7);
    }
    if(!s?.visible || s.alpha<.92 || isMon && (a.rejoin||S.mon.down)|| !f.inside(a.x,a.y)){
      f.feet.delete(a);return;
    }
    const x=Math.round(a.x),y=Math.round(a.y),foot=f.feet.get(a);
    // A shallow reflection only when its whole footprint fits on water.
    if(q>=2 && (farm||room) && s.texture && s.frame && s.displayWidth){
      const map=farm?ter:sc.room.ter, row=Math.ceil(y/T), edge=row*T;
      const width=Math.min(24,s.displayWidth), left=Math.floor((x-width/2)/T),right=Math.floor((x+width/2)/T);
      if(edge-y<11 && map?.[row]?.[left]===2 && map[row][right]===2 && map[row][Math.floor(x/T)]===2){
        const im=f[mirror] ||= sc.add.image(x,edge,s.texture.key,s.frame.name).setOrigin(.5,0)
          .setFlipY(true).setTint(0x77b7c9).setDepth(-3);
        im.setTexture(s.texture.key,s.frame.name).setDisplaySize(width,13).setFlipX(!!s.flipX)
          .setPosition(x,edge+1).setAlpha(.23*(1-(edge-y)/11)*s.alpha).setVisible(true);
      }
    }
    if(!foot || Math.hypot(x-foot.x,y-foot.y)>40){
      f.feet.set(a,{x,y,side:1});
    } else if(q && (farm||room) && Math.hypot(x-foot.x,y-foot.y)>=(isMon?10:8)){
      foot.x=x;foot.y=y;foot.side*=-1;
      bloomDot(f,q,wet?'ring':'track',x+foot.side*2,y,wet?0xc9eaff:snow?0x547394:0x553f39,wet ? .36:snow?3.4:.62,0,0,wet?6:isMon?2:3,0,true);
    }
    if(q && isMon && f.rand()<dt*(a.act?5:1.6)){
      const el=SPECIES[s.sp]?.type||'Wild';
      bloomDot(f,q,el,x+f.rand()*14-7,y-6,EL.col[el]||0xeadab8,.62,3,el==='Stone'?6:-13,1,0,true);
    }
    if(farm) f.floor.fillStyle(0x383555,.15).fillEllipse(x+Math.round(Math.max(-7,Math.min(7,(S.time-780)/58))),y-1,isMon?13:16,5);
    if(q && a.st && f.rand()<dt*3) for(const id in a.st){
      const element=STATUS[id]?.el;
      if(element && a.st[id]?.t>0){
        bloomDot(f,q,element,x-5,y-13,EL.col[element],.4,3,-13,1,0,true);break;
      }
    }
    if(!isMon && f.enchant) f.light.fillStyle(f.enchant,.16+.06*Math.sin(t*4)).fillEllipse(x+(a.dir==='left'?-7:7),y-12,10,14);
  }
  actor(sc.p,sc.pspr,false); actor(sc.mon,sc.mspr,true);
  for(const w of sc.wilds||[]){
    if(w.hp<=0||!w.spr?.visible||!f.inside(w.x,w.y))continue;
    if(w.act==='wind'){
      const r=14+Math.min(1,Math.max(0,w.t||0))*18;
      f.floor.lineStyle(1,0x542a41,.96).strokeEllipse(w.x,w.y,r+2,r*.5+2)
        .lineStyle(1,0xffac64,1).strokeEllipse(w.x,w.y,r,r*.5);
    }
    if(q && w.st && f.rand()<dt*4)for(const key in w.st){
      if(!(w.st[key]?.t>0))continue;
      const el=STATUS[key]?.el;
      if(el)bloomDot(f,q,el,w.x+f.rand()*10-5,w.y-11,EL.col[el],.46,2,-15,1,0,true);
      break;
    }
  }
  bloomPaint(f,dt,q);
}
// Return camera ownership before the first guardian can attack. Never fight manual input.
function bloomFocus(sc) {
  const boss=sc.wilds.find(w=>w.en?.boss),cam=sc.cam;
  if(!boss || !bloomQuality(sc) || !cam.setFollowOffset)return;
  const z=cam.zoom, start=sc.time.now, x=Math.max(-22,Math.min(22,boss.x-sc.p.x)),
    y=Math.max(-26,Math.min(26,boss.y-sc.p.y));
  const px=sc.p.x,py=sc.p.y;
  let last=z;
  function end(){
    sc.events.off('update',tick);sc.events.off('shutdown',end);
    cam.setFollowOffset(0,0);
    if(Math.abs(cam.zoom-last)<.001)cam.setZoom(z);
  }
  function tick(){
    const u=(sc.time.now-start)/1120;
    if(u>=1 || px!==sc.p.x || py!==sc.p.y || sc.p.step || sc.p.act || sc.p.shootT>sc.time.now || calmBloom() || Math.abs(cam.zoom-last)>.001)return end();
    const a=Math.sin(Math.PI*u)**2;
    cam.setFollowOffset(-Math.round(x*a),-Math.round(y*a));
    last=z*(1+.055*a);cam.setZoom(last);
  }
  sc.events.on('update',tick);sc.events.once('shutdown',end);
}
