// ---------- chest labels and colours, weapon racks and armour stands (10 Dec 2026, from the developer's photo of a storage shed:
// "I like the labels and colours I also want there to be weapon displays and armour stands") ----------
// A chest (farm Chest, Big Chest, Reed Basket, the farmhouse's Acorn Chest) can carry a label, the icon of any item, shown sitting on
// its lid (o.label, new field), and a colour (o.col, new field): its wood is repainted onto that colour's ramp, metal and outline kept.
// The pictures are made once per chest picture and colour (chestTex), from the game's own chest pictures.
const CHEST_COLS = {
  red: ['#6B383B', '#943C3F', '#AB4A36', '#CB5A4A', '#E07A62', '#F0A08A'],
  orange: ['#6B4B30', '#A85F46', '#CA6A2E', '#E08A3A', '#F2A64E', '#F8C27A'],
  yellow: ['#7B5B3A', '#AA8F5A', '#D2A23A', '#F2B22B', '#F8D239', '#FAE58A'],
  green: ['#1A5249', '#17704B', '#268B49', '#49A92F', '#64B63B', '#9BC246'],
  teal: ['#244A50', '#34555D', '#2F7F86', '#3CA3B2', '#5BC9D2', '#9ADFE2'],
  blue: ['#2A3260', '#34437E', '#3F5A9E', '#5577C0', '#7A9AD8', '#A8C0EC'],
  purple: ['#3E2A52', '#56346E', '#6E428A', '#8A5AA6', '#A87AC2', '#C8A2DA'],
  pink: ['#6B3048', '#8E3E5E', '#B0507A', '#CC6E96', '#E08FB0', '#F2B8CE'],
  white: ['#6C6E85', '#8B8BAB', '#B2AECB', '#C6BDD5', '#D8D0E0', '#EBE4F2'],
  black: ['#2A2A3A', '#34344A', '#46465E', '#565972', '#6C6E85', '#7D7F99'],
};
const CHEST_COL_NAME = { red: 'Red', orange: 'Orange', yellow: 'Yellow', green: 'Green', teal: 'Teal', blue: 'Blue', purple: 'Purple', pink: 'Pink', white: 'White', black: 'Black' };
const hexRGB = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
// wood: warm browns and oranges (red above blue, not the slate outline or grey metal)
const isWood = (r, g, b) => r > b + 18 && r >= g - 4 && !(Math.abs(r - g) < 14 && Math.abs(g - b) < 14);
function chestTex(sc, base, col) {
  if (!col || !CHEST_COLS[col] || !sc.textures.exists(base)) return base; const key = base + '__' + col; if (sc.textures.exists(key)) return key;
  const F = sc.textures.getFrame(base, '__BASE'), w = F.cutWidth, h = F.cutHeight, t = sc.textures.createCanvas(key, w, h), g = t.getContext();
  g.drawImage(F.source.image, F.cutX, F.cutY, w, h, 0, 0, w, h); const im = g.getImageData(0, 0, w, h), d = im.data;
  const lum = (r, gg, b) => r * .3 + gg * .59 + b * .11, woods = new Map();
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] && isWood(d[i], d[i + 1], d[i + 2])) woods.set((d[i] << 16) | (d[i + 1] << 8) | d[i + 2], lum(d[i], d[i + 1], d[i + 2]));
  const L = [...woods.values()], lo = Math.min(...L), hi = Math.max(...L), R = CHEST_COLS[col].map(hexRGB);
  for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const c = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]; if (!woods.has(c)) continue;
    const q = hi > lo ? (woods.get(c) - lo) / (hi - lo) : .5, s = R[Math.min(R.length - 1, Math.round(q * (R.length - 1)))]; d[i] = s[0]; d[i + 1] = s[1]; d[i + 2] = s[2]; }
  g.putImageData(im, 0, 0); t.refresh(); return key;
}
// the label on the lid: the item's icon at the world's own pixel (icons are drawn at twice it), sitting on the top edge of the chest
function chestLabel(sc, o, im, cx) {
  if (!o.label || !ITEMS[o.label]) return; const key = itemIcon(o.label); if (!sc.textures.exists(key)) return;
  const top = im.y - im.height + opaqueTop(sc, im.texture.key), sz = Math.min(12, Math.max(9, Math.round(im.width * .62)));
  const lb = sc.add.image(cx, top + 5, key).setOrigin(.5, 1).setDisplaySize(sz, sz).setDepth(im.depth + .5); im.on('destroy', () => lb.destroy()); return lb;
}
const _opTop = {};
function opaqueTop(sc, key) { if (key in _opTop) return _opTop[key]; const F = sc.textures.getFrame(key, '__BASE'); if (!F) return 0;
  const c = document.createElement('canvas'); c.width = F.cutWidth; c.height = F.cutHeight; const g = c.getContext('2d'); g.drawImage(F.source.image, F.cutX, F.cutY, F.cutWidth, F.cutHeight, 0, 0, F.cutWidth, F.cutHeight);
  const d = g.getImageData(0, 0, c.width, c.height).data; let t = 0; while (t < c.height && ![...Array(c.width).keys()].some(x => d[(t * c.width + x) * 4 + 3])) t++; return _opTop[key] = t; }
// the strip at the top of a chest's window: its label (choose a stack, then "Label") and its colour
function chestStrip(o) {
  const sw = ['', ...Object.keys(CHEST_COLS)].map(c => `<button class="chsw${(o.col || '') === c ? ' on' : ''}" data-col="${c}" title="${c ? CHEST_COL_NAME[c] : 'Natural wood'}" style="background:${c ? CHEST_COLS[c][3] : '#C18452'}"></button>`).join('');
  return `<div class="chstrip"><span class="chlabel">${o.label && ITEMS[o.label] ? `<img class="px" src="${ASSETS[itemIcon(o.label)]}" alt=""><span>Label: <b>${itemName(o.label)}</b></span><button class="chclr" id="mUnlabel" title="Clear the label">×</button>` : '<span class="ch-hint">No label: choose a stack, then <b>Label</b></span>'}</span><span class="chsws">${sw}</span></div>`;
}
function chestStripBind(o, redo) {
  for (const b of document.querySelectorAll('.chsw')) b.onclick = () => { o.col = b.dataset.col || undefined; if (!o.col) delete o.col; sfx('click'); chestRedraw(); save(); redo(); };
  if ($('mUnlabel')) $('mUnlabel').onclick = () => { delete o.label; sfx('click'); chestRedraw(); save(); redo(); };
}
function chestRedraw() { const sc = scene; if (!sc) return; if (sc.drawFurn && sc.furnSpr) sc.drawFurn(); else if (sc.objSpr) for (const k of Object.keys(sc.objSpr)) { const o = S.objs[k]; if (o && (isChest(o.t) || DISP[o.t])) sc.drawObj(k); } }

// ---------- displays ----------
// The Weapon Rack (f_weapon_rack, two tiles) hangs up to three weapons by their own icons; the Armour Stand (f_armour_stand, one tile)
// wears a helm, body piece, leggings, boots and a shield, drawn on a wooden figure made from the farmer's own standing frame, so every
// worn piece fits it exactly as it fits you. Both go on the farm or in the farmhouse. What they hold is kept on the object (o.show,
// new field: an array of weapon ids for the rack, { head, body, legs, feet, hand } for the stand); they must be empty to pick up.
const DISP = { f_weapon_rack: 'rack', f_armour_stand: 'stand' };
OBJ_TEX.f_weapon_rack = 'fu_f_weapon_rack'; OBJ_TEX.f_armour_stand = 'fu_f_armour_stand';   /* OBJ_TEX is filled before the furniture items exist */
const RACK_N = 3, STAND_SL = [['head', 'Head'], ['body', 'Body'], ['legs', 'Legs'], ['feet', 'Feet'], ['hand', 'Shield']];
const dispN = o => { const s = o && o.show; if (!s) return 0; return Array.isArray(s) ? s.filter(Boolean).length : Object.values(s).filter(Boolean).length; };
const RACK_PEG = [8, 16, 24];   // the middle of each pair of pegs, in the rack picture's pixels
function dispDraw(sc, o, im, t) {
  const kind = DISP[t]; if (!kind) return; const x0 = im.x - im.width * im.originX, top = im.y - im.height * im.originY, out = [];
  if (kind === 'rack') (o.show || []).forEach((id, i) => { if (!id || !ITEMS[id] || i >= RACK_N) return; const key = itemIcon(id); if (!sc.textures.exists(key)) return;
    out.push(sc.add.image(x0 + RACK_PEG[i], top + 17, key).setDisplaySize(13, 13).setDepth(im.depth + .5)); });
  if (kind === 'stand') { const key = standTex(sc, o.show || {}); if (key) { im.setVisible(false); out.push(sc.add.image(im.x, im.y, key).setOrigin(.5, 1).setDepth(im.depth)); } }
  im.on('destroy', () => out.forEach(q => q.destroy()));
}
// the wooden figure: the farmer's standing frame turned to timber by brightness (outline kept, eyes and mouth filled with wood), on a round base
const MANNI_WOOD = ['#5C4A44', '#6B5052', '#A85F46', '#B5754D', '#C18452', '#DAA463', '#E0B870'].map(hexRGB);
let _standWait = 0;
function standTex(sc, set) {
  if (!sc.textures.exists('farmer') || !sc.anims.exists('f_idle_down')) return null;
  const sl = STAND_SL.map(([k]) => set[k] || '').join('|'), key = 'standv_' + sl; if (sc.textures.exists(key)) return key;
  const fr = +sc.anims.get('f_idle_down').frames[0].textureFrame, a = (GEAR.farmer || [])[fr], c = document.createElement('canvas'); c.width = 64; c.height = 80; const g = c.getContext('2d');
  let missing = false; const fd = (k, f, x, y) => { if (!k) return; if (!sc.textures.exists(k)) { armourLoad(k); missing = true; return; } const F = sc.textures.getFrame(k, f); if (F) g.drawImage(F.source.image, F.cutX, F.cutY, F.cutWidth, F.cutHeight, x, y, F.cutWidth, F.cutHeight); };
  fd('farmer', fr, 8, 8);
  const im = g.getImageData(0, 0, 64, 80), d = im.data, P = (x, y) => (y * 64 + x) * 4, lum = (o) => d[o] * .3 + d[o + 1] * .59 + d[o + 2] * .11;
  let bot = 0, xs = [64, 0]; for (let y = 0; y < 80; y++) for (let x = 0; x < 64; x++) if (d[P(x, y) + 3]) { bot = y; xs[0] = Math.min(xs[0], x); xs[1] = Math.max(xs[1], x); }
  const L = []; for (let i = 0; i < d.length; i += 4) if (d[i + 3]) L.push(lum(i)); const lo = Math.min(...L.filter(v => v > 75)), hi = Math.max(...L);
  const dark = o => d[o + 3] && lum(o) <= 75, edge = (x, y) => { for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = x + i, r = y + j; if (q < 0 || r < 0 || q >= 64 || r >= 80 || !d[P(q, r) + 3]) return true; } return false; };
  const W = new Uint8ClampedArray(d);
  for (let y = 0; y < 80; y++) for (let x = 0; x < 64; x++) { const o = P(x, y); if (!d[o + 3]) continue;
    if (dark(o) && edge(x, y)) { W[o] = 58; W[o + 1] = 58; W[o + 2] = 80; continue; }   /* the outline stays slate */
    const q = dark(o) ? .45 : (lum(o) - lo) / Math.max(1, hi - lo), s = MANNI_WOOD[Math.max(1, Math.min(6, Math.round(1 + q * 5)))]; W[o] = s[0]; W[o + 1] = s[1]; W[o + 2] = s[2]; }
  im.data.set(W); g.putImageData(im, 0, 0);
  const cx = Math.round((xs[0] + xs[1]) / 2); g.fillStyle = '#3A3A50'; g.fillRect(cx - 7, bot + 1, 15, 3); g.fillStyle = '#A85F46'; g.fillRect(cx - 6, bot + 1, 13, 2); g.fillStyle = '#C18452'; g.fillRect(cx - 5, bot + 1, 11, 1);
  for (const s of ['legs', 'feet', 'body']) if (set[s]) fd(wearKey(set[s], 'farmer'), fr, 8, 8);
  if (a) { const [ax, ay, dd] = a, so = [6, 18, 25, 26]; if (set.hand) fd(wearKey(set.hand, dd), '__BASE', 8 + ax + so[0] - so[2], 8 + ay + so[1] - so[3]); if (set.head) fd(wearKey(set.head, dd), '__BASE', 8 + ax - 16, 8 + ay - 14); }
  if (missing) { if (_standWait < 20) { _standWait++; setTimeout(() => chestRedraw(), 500); } return null; }   /* a worn piece is still being made: try again shortly */
  const H = bot + 5, t = sc.textures.createCanvas(key, 64, H); t.getContext().drawImage(c, 0, 0, 64, H, 0, 0, 64, H); t.refresh(); return key;
}
// the window: the rack's three hooks or the stand's five pieces, filled from your inventory; the stand can swap with what you wear
function openDisp(o) {
  const t = o.t || o.id, kind = DISP[t]; if (!kind) return; const redo = () => { chestRedraw(); save(); ui(); openDisp(o); };
  const ico = id => `<img class="px" src="${ASSETS[itemIcon(id)]}" alt="" style="width:32px;height:32px">`;
  if (kind === 'rack') { o.show = o.show || [];
    const mine = [...new Set(S.inv.filter(q => q && ITEMS[q.id] && ITEMS[q.id].weapon).map(q => q.id))];
    const rows = Array.from({ length: RACK_N }, (_, i) => { const id = o.show[i];
      return `<div class="row shop"><span style="display:flex;gap:8px;align-items:center">${id ? ico(id) : '<span style="width:32px;height:32px;display:inline-block;border:1px dashed #a08a62;border-radius:6px"></span>'}<span><b>Hook ${i + 1}</b><br><small>${id ? itemName(id) : 'Empty'}</small></span></span>${id ? `<button class="mbtn" data-take="${i}">Take down</button>` : `<button class="mbtn go" data-hang="${i}"${mine.length ? '' : ' disabled'}>Hang a weapon</button>`}</div>`; }).join('');
    modal(`<h2>Weapon Rack</h2><p>Hang up to three weapons to show them off. Take one down to use it again.</p>${rows}${mine.length ? '' : '<p class="pkw">Carry a weapon in your inventory to hang it here.</p>'}${closeBtn}`, () => {
      $('mClose').onclick = closeModal;
      for (const b of document.querySelectorAll('[data-take]')) b.onclick = () => { const i = +b.dataset.take, id = o.show[i]; if (!invRoom(id)) return toast('Your inventory is full!'); addItem(id, 1); o.show[i] = null; sfx('pick'); redo(); };
      for (const b of document.querySelectorAll('[data-hang]')) b.onclick = () => { const i = +b.dataset.hang;
        pickMenu({ title: 'Hang which weapon?', rows: mine.map(id => ({ k: id, icon: itemIcon(id), name: itemName(id), sub: WEAPONS[id] ? `Attack ${WEAPONS[id].dmg || ''}` : '', max: 1, verb: 'Hang', act: () => { if (!invCount(id)) return false; invRemove(id, 1); o.show[i] = id; sfx('pick'); setTimeout(redo, 50); return true; } })) }); }; });
    return; }
  o.show = o.show || {}; const S0 = o.show, have = sl => [...new Set(S.inv.filter(q => q && ARMOUR[q.id] && wearSlot(q.id, sl) === sl).map(q => q.id))];
  const rows = STAND_SL.map(([sl, nm]) => { const id = S0[sl];
    return `<div class="row shop"><span style="display:flex;gap:8px;align-items:center">${id ? ico(id) : '<span style="width:32px;height:32px;display:inline-block;border:1px dashed #a08a62;border-radius:6px"></span>'}<span><b>${nm}</b><br><small>${id ? itemName(id) : 'Empty'}</small></span></span>${id ? `<button class="mbtn" data-off="${sl}">Take off</button>` : `<button class="mbtn go" data-on="${sl}"${have(sl).length ? '' : ' disabled'}>Put on</button>`}</div>`; }).join('');
  const any = STAND_SL.some(([sl]) => S0[sl] || S.equip[sl]);
  modal(`<h2>Armour Stand</h2><p>Dress the stand from your inventory, or swap: it puts on what you wear and you put on what it wears.</p>${rows}<div class="row" style="justify-content:center"><button class="mbtn go" id="mSwap"${any ? '' : ' disabled'}>Swap with what I'm wearing</button></div>${closeBtn}`, () => {
    $('mClose').onclick = closeModal;
    for (const b of document.querySelectorAll('[data-off]')) b.onclick = () => { const sl = b.dataset.off, id = S0[sl]; if (!invRoom(id)) return toast('Your inventory is full!'); addItem(id, 1); delete S0[sl]; sfx('pick'); redo(); };
    for (const b of document.querySelectorAll('[data-on]')) b.onclick = () => { const sl = b.dataset.on;
      pickMenu({ title: 'Put on the stand', rows: have(sl).map(id => ({ k: id, icon: itemIcon(id), name: itemName(id), sub: ARMOUR[id].def ? `Defence ${ARMOUR[id].def}` : '', max: 1, verb: 'Put on', act: () => { if (!invCount(id)) return false; invRemove(id, 1); S0[sl] = id; sfx('pick'); setTimeout(redo, 50); return true; } })) }); };
    $('mSwap').onclick = () => { for (const [sl] of STAND_SL) { const a = S0[sl] || null, b = S.equip[sl] || null; if (a) S0[sl] = undefined; if (b) S0[sl] = b; else delete S0[sl]; S.equip[sl] = a; }
      S.hero.hp = Math.min(S.hero.hp, heroMax()); sfx('pick'); toast('Swapped your armour with the stand\'s'); redo(); };
  });
}
