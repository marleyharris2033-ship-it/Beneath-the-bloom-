// ---------- fishing with a rod (10 Dec 2026, the developer: "Do 1,3,4,6", 1 being real fishing) ----------
// Hold a rod, face water (the farm's ponds and river, a pond in a run's room) and press USE: you cast, the float bobs, and when it dips
// ("!") you have FISH_BITE seconds to press USE again. Then a fish's shadow swims along a bar; press USE (or tap the bar) while it's in
// the green and you reel it in a step; land enough steps before you miss too often. Rarer fish swim faster in a smaller green.
// What bites depends on the place (FISH_AT), the hour (eels and catfish at night) and rain (rare fish more often). The Willow Rod
// (Arthur's, also fits a Fishing Hut) bites sooner with a wider green; Reed Bait you carry is used up one per cast for the better of
// two bites. Every number is a starting value, the developer's to tune. Fish you catch on a run count as the run's finds.
const ROD = { fishing_rod: { wait: [2.2, 5.5], zone: 0, name: 'Fishing Rod' }, willow_rod: { wait: [1.4, 3.8], zone: .08, name: 'Willow Rod' } };
const FISH_BITE = .9, FISH_EN = 2;
const FISH_AT = {   /* a weight multiplier per fish and place; anything not named keeps FISH's own weight */
  farm: { glowfin: 0, eel: .6, catfish: .8, treasure_chest: .6 },
  rootwood: { brook_trout: 1.6, rainbow_trout: 1.6, silver_perch: 1.4, carp: .6, glowfin: .3, old_boot: .3 },
  hollows: { eel: 3, catfish: 3, pike: 1.5, carp: 1.4, glowfin: 1.2, brook_trout: .3, rainbow_trout: .3, salmon: .2, seaweed: 2 },
};
ITEMS.fishing_rod = { name: 'Fishing Rod', icon: ASSETS.i_fishing_rod ? 'i_fishing_rod' : 'i_willow_rod', sell: 10, stack: 1, rod: true, desc: 'Hold it and press USE facing water to cast. When the float dips, press USE; then press USE while the fish is in the green to reel it in.' };
if (ITEMS.willow_rod) ITEMS.willow_rod.desc = 'Arthur\'s rod. Fish with it like a Fishing Rod (bites come sooner and the green is wider), or press USE on a Fishing Hut to fit it there: the hut then catches two fish a night (up to 12).';
RECIPES.push({ out: 'fishing_rod', n: 1, need: { wood: 15, fiber: 10 } });
{ const t = CRAFT_TABS.find(t => t[0] === 'Farming'); if (t) t[1].push('fishing_rod'); }

const fishPlace = sc => sc.room ? (rwRegK() === 'hollows' ? 'hollows' : 'rootwood') : 'farm';
const fishWater = (sc, x, y) => sc.room ? !!(sc.room.ter[y] && sc.room.ter[y][x] === 2) : !!(ter[y] && ter[y][x] === 2);
const fishNight = () => S.time >= 1200 || S.time < 360;
function fishRoll(place) {
  const at = FISH_AT[place] || {}, rain = !!S.rain && !S.run, night = !S.run && fishNight();
  const L = Object.entries(FISH).map(([id, f]) => { let w = f[2] * (at[id] == null ? 1 : at[id]);
    if (night && (id === 'eel' || id === 'catfish')) w *= 2; if (rain && f[1] >= 150) w *= 1.5; return [id, w]; }).filter(q => q[1] > 0);
  let r = Math.random() * L.reduce((a, q) => a + q[1], 0); for (const [id, w] of L) if ((r -= w) <= 0) return id; return 'minnow';
}
// how hard a fish is: 0 (a boot) to about 1.5 (a treasure chest)
const fishHard = id => id === 'old_boot' || id === 'seaweed' ? 0 : Math.min(1.5, (FISH[id] ? FISH[id][1] : 50) / 300);

function fishCast(sc, fx, fy) {
  const h = held(), R = ROD[h.id]; if (!R) return;
  if (sc.room && sc.sealed) return toast('Not with foes about!');
  if (sc.fish) return;
  if (!S.run && S.energy < FISH_EN) return toast("You're exhausted. Go to bed to recover.");
  if (S.inv.every(q => q) && !S.inv.some(q => q && FISH[q.id])) return toast('Your inventory is full!');
  if (!S.run) { S.energy -= FISH_EN; ui(); }
  const p = sc.p, bait = invCount('reed_bait') > 0; if (bait) invRemove('reed_bait', 1);
  let id = fishRoll(fishPlace(sc)); if (bait) { const g = fishRoll(fishPlace(sc)); if (itemSell(g) > itemSell(id)) id = g; }
  const bx = fx * T + 8, by = fy * T + 10, F = sc.fish = { id, rod: h.id, at: [p.tx, p.ty, p.dir], bx, by, st: 'wait', bait };
  p.act = 'fish'; sc.pspr.play('f_water_' + p.dir); sc.pspr.once('animationcomplete', () => { if (p.act === 'fish') p.act = null; if (sc.fish === F) sc.pspr.play('f_idle_' + p.dir); });
  sfx('swing');
  F.line = sc.add.graphics().setDepth(by + 1);
  F.bob = sc.add.image(bx, by, 'i_bobber').setDisplaySize(9, 9).setDepth(by + 2).setAlpha(0);
  sc.tweens.add({ targets: F.bob, alpha: 1, duration: 260, delay: 220, onComplete: () => { if (sc.fish !== F) return; sfx('water'); fishRing(sc, bx, by + 2);
    F.bt = sc.tweens.add({ targets: F.bob, y: by + 1.5, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }); } });
  const [w0, w1] = R.wait, wait = (w0 + Math.random() * (w1 - w0)) * (bait ? .8 : 1) * 1000;
  F.tm = sc.time.delayedCall(wait + 480, () => fishBite(sc, F));
  F.ev = sc.time.addEvent({ delay: 60, loop: true, callback: () => fishLine(sc, F) });
  fishUi(F, 'Waiting for a bite…');
}
function fishRing(sc, x, y) { const r = sc.add.ellipse(x, y, 6, 3).setStrokeStyle(1, 0xD8E8F0, .9).setDepth(y); sc.tweens.add({ targets: r, scaleX: 3.2, scaleY: 3.2, alpha: 0, duration: 700, onComplete: () => r.destroy() }); }
// the line from the rod's tip, ahead of you at hand height, down to the float; you moving away ends it
function fishLine(sc, F) {
  if (sc.fish !== F) return; const p = sc.p; if (p.tx !== F.at[0] || p.ty !== F.at[1] || p.dir !== F.at[2] || p.step) return fishEnd(sc, 'You reeled in.');
  const s = sc.pspr, d = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[p.dir], tx = s.x + d[0] * 11, ty = s.y - 16 + d[1] * 4;
  const g = F.line; g.clear(); g.lineStyle(1, 0x7B5B3A, 1); g.lineBetween(s.x + d[0] * 3, s.y - 9, tx, ty); g.lineStyle(1, 0xEBE4F2, .8);
  const mx = (tx + F.bob.x) / 2, my = Math.max(ty, F.bob.y) + 5; g.beginPath(); g.moveTo(tx, ty); for (let i = 1; i <= 8; i++) { const t = i / 8, x = (1 - t) * (1 - t) * tx + 2 * (1 - t) * t * mx + t * t * F.bob.x, y = (1 - t) * (1 - t) * ty + 2 * (1 - t) * t * my + t * t * (F.bob.y - 3); g.lineTo(x, y); } g.strokePath();
}
function fishBite(sc, F) {
  if (sc.fish !== F || F.st !== 'wait') return; F.st = 'bite'; if (F.bt) F.bt.stop();
  sc.tweens.add({ targets: F.bob, y: F.by + 4, duration: 120, yoyo: true, repeat: 2 }); fishRing(sc, F.bx, F.by + 2); sfx('hit');
  F.mark = sc.add.text(sc.pspr.x, sc.pspr.y - 34, '!', { fontFamily: 'Fable, Georgia, serif', fontStyle: 'bold', fontSize: '14px', color: '#F2B22B', stroke: '#3A3A50', strokeThickness: 3 }).setOrigin(.5).setResolution(4).setDepth(9990);
  fishUi(F, 'A bite! Press USE now!');
  F.tm = sc.time.delayedCall(FISH_BITE * 1000 * (F.rod === 'willow_rod' ? 1.25 : 1), () => { if (sc.fish === F && F.st === 'bite') fishEnd(sc, 'Too slow: it got away.'); });
}
// USE while fishing: strike a bite, or reel while the fish is in the green
function fishTap(sc) {
  const F = sc.fish; if (!F) return false;
  if (F.st === 'wait') { fishEnd(sc, 'Too soon: you pulled the float out.'); return true; }
  if (F.st === 'bite') { if (F.tm) F.tm.remove(); if (F.mark) F.mark.destroy(); F.st = 'reel'; fishReel(sc, F); return true; }
  if (F.st === 'reel') { fishHit(sc, F); return true; }
  return true;
}
function fishReel(sc, F) {
  const hard = fishHard(F.id), R = ROD[F.rod];
  F.need = 3 + (hard >= .66 ? 1 : 0) + (hard >= 1.2 ? 1 : 0); F.got = 0; F.miss = 0; F.zone = Math.max(.14, .34 - hard * .13 + R.zone);
  F.speed = .45 + hard * .5; F.t = Math.random() * 6; F.z0 = .5 - F.zone / 2; F.pos = .5;
  fishUi(F, null); sfx('click');
  let last = performance.now(); const step = now => { if (sc.fish !== F || F.st !== 'reel') return; const dt = Math.min(.05, (now - last) / 1000); last = now;
    F.t += dt * F.speed * (1 + .35 * Math.sin(F.t * 1.7)); F.pos = .5 + .46 * Math.sin(F.t * Math.PI) * (.75 + .25 * Math.sin(F.t * .9 + 1));
    const el = $('fishFish'); if (el) el.style.left = (F.pos * 100) + '%'; F.raf = requestAnimationFrame(step); };
  F.raf = requestAnimationFrame(step);
}
function fishHit(sc, F) {
  const inZ = F.pos >= F.z0 && F.pos <= F.z0 + F.zone, ui = $('fishUI');
  if (inZ) { F.got++; sfx('get'); sc.tweens.add({ targets: F.bob, y: F.by - 3, duration: 90, yoyo: true }); fishRing(sc, F.bx, F.by + 2);
    if (ui) { ui.classList.remove('hit', 'miss'); void ui.offsetWidth; ui.classList.add('hit'); }
    if (F.got >= F.need) return fishLand(sc, F);
    F.zone = Math.max(.12, F.zone - .02); F.z0 = Math.max(.02, Math.min(.98 - F.zone, .5 + (Math.random() - .5) * .5 - F.zone / 2)); F.speed *= 1.06; }
  else { F.miss++; sfx('hurt'); if (ui) { ui.classList.remove('hit', 'miss'); void ui.offsetWidth; ui.classList.add('miss'); } if (F.miss >= 3) return fishEnd(sc, 'The line went slack: it got away.'); }
  fishUi(F, null);
}
function fishLand(sc, F) {
  const id = F.id, got = S.run ? rwGain(id, 1) : (addItem(id, 1) ? 0 : 1);
  if (!got) return fishEnd(sc, 'Your inventory is full!');
  stat('fish'); if (FISH[id] && FISH[id][1] >= 200) stat('fish_rare'); gainXP(id === 'old_boot' ? 1 : 2 + Math.round(fishHard(id) * 6));
  fishEnd(sc, null); sc.pop(Math.floor(sc.pspr.x / T), Math.floor((sc.pspr.y - 10) / T), { [id]: 1 });
  sfx(FISH[id] && FISH[id][1] >= 200 ? 'level_up' : 'coin');
  toast(id === 'old_boot' ? 'You caught… an Old Boot.' : id === 'treasure_chest' ? 'You fished up a Treasure Chest!' : `You caught a ${itemName(id)}!${FISH[id][1] >= 200 ? ' A fine one.' : ''}`, 2400);
  if (typeof bountyEv === 'function') bountyEv('fish', 1); ui(); save();
}
function fishEnd(sc, msg) {
  const F = sc.fish; if (!F) return; sc.fish = null; if (F.tm) F.tm.remove(); if (F.ev) F.ev.remove(); if (F.bt) F.bt.stop(); if (F.raf) cancelAnimationFrame(F.raf);
  if (F.mark) F.mark.destroy(); if (F.line) F.line.destroy(); if (F.bob) sc.tweens.add({ targets: F.bob, alpha: 0, duration: 200, onComplete: () => F.bob.destroy() });
  if (sc.p.act === 'fish') sc.p.act = null; if (sc.pspr && sc.pspr.active) sc.pspr.play('f_idle_' + sc.p.dir);
  const u = $('fishUI'); if (u) u.remove(); if (msg) toast(msg, 1800);
}
// the bar under the screen's middle: the hint, then the fish's shadow, the green, your catches and misses. Tapping it is pressing USE.
function fishUi(F, msg) {
  let u = $('fishUI'); if (!u) { u = document.createElement('div'); u.id = 'fishUI'; document.body.appendChild(u); u.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (scene && scene.fish) fishTap(scene); }); }
  if (F.st !== 'reel') { u.innerHTML = `<div class="fsay">${msg}</div>`; return; }
  const pip = (n, k, c) => Array.from({ length: n }, (_, i) => `<i class="${i < k ? c : ''}"></i>`).join('');
  u.innerHTML = `<div class="fsay">Press USE or tap while the fish is in the green</div><div class="fbar"><div class="fzone" style="left:${F.z0 * 100}%;width:${F.zone * 100}%"></div><img id="fishFish" class="px" src="${ASSETS[itemIcon('minnow')] || ''}" alt="" style="left:${F.pos * 100}%"></div><div class="fpips"><span>${pip(F.need, F.got, 'on')}</span><span class="fm">${pip(3, F.miss, 'x')}</span></div>`;
}
