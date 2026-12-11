// ---------- run bounties, the daily challenge, and small farm moments (10 Dec 2026, the developer: "Do 1,3,4,6") ----------
// Every number here is a starting value, the developer's to tune.

// ---- run bounties: three goals pinned to the notice board each morning, done on runs (or with a rod), claimed at the board ----
// S.bounty (new field): { day, list: [{ k, n, got, pay, done, claimed }] }. They need the notice board (a villager living in town).
const BOUNTY_KIND = [
  ['kill', [20, 30], n => `Defeat ${n} foes on runs`, n => 6 * n],
  ['elite', [2, 3], n => `Beat ${n} elites`, n => 110 * n],
  ['twist', 1, () => '', () => 220],   /* a particular twist: filled in from RW_TWIST below */
  ['clean', [2, 4], n => `Clear ${n} rooms without being hit`, n => 90 * n],
  ['chest', 1, () => 'Open a treasure chest on a run', () => 180],
  ['trainer', 1, () => 'Beat a Bloombeast trainer', () => 200],
  ['fish', [3, 5], n => `Catch ${n} fish with a rod`, n => 45 * n],
  ['free', 1, () => 'Free a caged Bloombeast', () => 200],
  ['deep', [5, 7], n => `Reach room ${n} of a run`, n => 45 * n],
  ['guardian', 1, () => "Beat a region's guardian", () => 350],
];
const BOUNTY_N = 3, BOUNTY_RUNE = 200;   /* a bounty paying BOUNTY_RUNE or more also gives a Common Runestone */
const bountyOn = () => typeof boardOn === 'function' && boardOn() && S.intro !== 'gate';
function bountyToday() {
  if (!bountyOn()) return null; const B = S.bounty; if (B && B.day === S.day) return B;
  const R = mulberry((S.day * 7919 + 31) >>> 0), pool = BOUNTY_KIND.slice(), list = [];
  while (list.length < BOUNTY_N && pool.length) { const [k, rng, , pay] = pool.splice(Math.floor(R() * pool.length), 1)[0];
    const n = Array.isArray(rng) ? rng[0] + Math.floor(R() * (rng[1] - rng[0] + 1)) : rng, b = { k, n, got: 0, pay: pay(n) };
    if (k === 'twist') b.tw = RW_TWISTS[Math.floor(R() * RW_TWISTS.length)]; list.push(b); }
  return S.bounty = { day: S.day, list };
}
const bountyName = b => b.k === 'twist' ? `Beat a ${RW_TWIST[b.tw].name} elite` : BOUNTY_KIND.find(q => q[0] === b.k)[2](b.n);
const bountyRune = () => { const els = Object.keys(RUNE_GEM); return runeId(els[Math.floor(Math.random() * els.length)], 0); };
function bountyEv(k, v = 1, tw) {
  const B = bountyToday(); if (!B) return;
  for (const b of B.list) { if (b.done || b.k !== k || (k === 'twist' && b.tw !== tw)) continue;
    b.got = k === 'deep' ? Math.max(b.got, v) : b.got + v;
    if (b.got >= b.n) { b.done = 1; sfx('quest'); setTimeout(() => toast(`Bounty done: ${bountyName(b)}. Claim it at the notice board.`, 2800), 600); } }
  save();
}
function bountyHtml() { const B = bountyToday(); if (!B) return '';
  return `<h3 style="margin:10px 0 4px">Run bounties</h3><p style="margin:0 0 4px;font-size:13px">Today's goals beyond the Rootgate. New ones every morning.</p>` + B.list.map((b, i) => `<div class="row shop"><span><b>${bountyName(b)}</b><br><small>${b.claimed ? '✓ Claimed' : `${Math.min(b.got, b.n)} of ${b.n} · pays ${b.pay}g${b.pay >= BOUNTY_RUNE ? ' and a Runestone' : ''}`}</small></span>${b.claimed ? '' : `<button class="mbtn${b.done ? ' go' : ''}" data-bty="${i}"${b.done ? '' : ' disabled'}>${b.done ? 'Claim' : 'Under way'}</button>`}</div>`).join(''); }
function bountyBind(redraw) { const B = bountyToday(); if (!B) return;
  document.querySelectorAll('#modal [data-bty]').forEach(el => el.onclick = () => { const b = B.list[+el.dataset.bty]; if (!b || !b.done || b.claimed) return;
    const rune = b.pay >= BOUNTY_RUNE ? bountyRune() : null; if (rune && !invRoom(rune)) return toast('Your inventory is full!');
    b.claimed = 1; S.gold += b.pay; if (rune) addItem(rune, 1); const tr = treatGet(1, 1); stat('bounty'); sfx('coin'); toast(`Bounty paid: +${b.pay}g${rune ? ', a ' + itemName(rune) : ''}${tr ? ' and a Bud Treat' : ''}.`, 2400); ui(); save(); redraw(); }); }
function bountyQuest() { const B = bountyToday(); if (!B || B.list.every(b => b.claimed)) return '';
  return `<b>Run Bounties</b><div>From the notice board</div>` + B.list.map(b => `<small class="${b.done ? 'ok' : ''}">${b.done ? '✓' : '•'} ${bountyName(b)}${b.n > 1 && !b.done ? ` (${Math.min(b.got, b.n)}/${b.n})` : ''}${b.done && !b.claimed ? ': claim it' : ''}</small>`).join(''); }

// ---- the daily challenge: one fixed run a day (the same rooms for everyone that day) with a twist, and a prize the first time you beat its guardian ----
// S.run.chal (new field) { day, tw }; S.chal (new field) { day, won }. Always the Rootwood.
const CHAL = [
  ['tough', 'Tough Foes', 'Foes have 40% more health and hit 20% harder.'],
  ['swift', 'Swift Foes', 'Foes move a quarter faster.'],
  ['glass', 'Glass Blades', 'You hit half again as hard, and take half again as much.'],
  ['hungry', 'No Snacks', 'No eating or feeding on this run.'],
];
const CHAL_PRIZE = { gold: 500, rune: 1 };   /* an Uncommon Runestone of any element */
const chalToday = () => { const c = CHAL[S.day % CHAL.length]; return { day: S.day, tw: c[0], name: c[1], say: c[2], seed: ((S.day * 2654435761) ^ 0x2545F491) >>> 0 }; };
const chalTw = k => !!(S.run && S.run.chal && S.run.chal.tw === k);
const chalWonToday = () => !!(S.chal && S.chal.day === S.day && S.chal.won);
function chalStart() { const c = chalToday(); rwStart(undefined, c); }
function chalFoe(w) { if (!S.run || !S.run.chal) return;
  if (chalTw('tough')) { w.max = w.hp = Math.round(w.max * 1.4); w.atk *= 1.2; }
  if (chalTw('swift')) w.fast = 1.25; }
function chalWin() { const R = S.run; if (!R || !R.chal || R.chal.day !== S.day || chalWonToday()) return;
  S.chal = { day: S.day, won: 1 }; stat('chal'); S.gold += CHAL_PRIZE.gold; const els = Object.keys(RUNE_GEM), rune = runeId(els[Math.floor(Math.random() * els.length)], CHAL_PRIZE.rune);
  const got = rwGain(rune, 1), tr = treatGet(2, 1); setTimeout(() => toast(`Daily challenge beaten! +${CHAL_PRIZE.gold}g${got ? ', a ' + itemName(rune) : ''}${tr ? ' and a Bloom Treat' : ''}.`, 3200), 1800); save(); }
const chalHungry = () => { if (!chalTw('hungry')) return false; toast("No snacks on today's challenge!", 1600); return true; };
function chalCard() { const c = chalToday(), won = chalWonToday();
  return `<div class="jcard${gateOpen() ? ' on' : ' off'}"><b>Today's challenge: ${c.name}</b><small>${c.say} The same Rootwood rooms for everyone today.</small><small class="${won ? 'ok' : ''}">${won ? '✓ Beaten today' : `Beat its guardian: ${CHAL_PRIZE.gold}g and an Uncommon Runestone, the first time today`}</small>${gateOpen() && !gateBlock() && S.intro !== 'gate' ? '<button class="jbtn" data-a="chal">Take the challenge</button>' : ''}</div>`; }

// ---- small farm moments ----
// Petting: press USE facing your Bloombeast (not working). Once a day it adds PET_BOND to your bond (S.petDay, new field).
// Fetch: hold a Toy Ball and press USE: you throw it, your Bloombeast runs for it and brings it back (FETCH_BOND each, up to FETCH_MAX a day; S.fetch, new field).
// Reactions: now and then a little bubble over your Bloombeast: z at night, ! near ripe crops, … in the rain, ♥ beside you.
// Letters: with a Mailbox placed on the farm, a villager (or Hollis) sometimes writes in the morning, with a small gift (LETTERS; o.mail, new field).
const PET_BOND = 10, FETCH_BOND = 4, FETCH_MAX = 5, LETTER_ODDS = .4, MAIL_MAX = 3;
ITEMS.toy_ball = { name: 'Toy Ball', icon: ASSETS.i_toy_ball ? 'i_toy_ball' : 'i_bobber', sell: 5, stack: 1, desc: 'Hold it and press USE to throw it for your Bloombeast to fetch. A few games a day strengthen your bond.' };
RECIPES.push({ out: 'toy_ball', n: 1, need: { fiber: 6, wood: 2 } });
{ const t = CRAFT_TABS.find(t => t[0] === 'Pets & plants') || CRAFT_TABS.find(t => t[0] === 'Farming'); if (t) t[1].push('toy_ball'); }
const partnerHere = sc => S.named && !S.mon.job && !S.mon.down && sc.mspr && sc.mspr.visible && !sc.wasFighting && !sc.sealed;
function monPet(sc) {
  const m = sc.mon; m.dir = sc.dirMon(sc.p.x - m.x, sc.p.y - m.y, m.dir); sc.mspr.play(sc.mspr.sp + (SPECIES[sc.mspr.sp] && SPECIES[sc.mspr.sp].idle ? '_idle_' : '_walk_') + m.dir, true);
  sc.tweens.add({ targets: sc.mspr, y: sc.mspr.y - 4, duration: 120, yoyo: true });
  for (let i = 0; i < 3; i++) sc.time.delayedCall(i * 140, () => { const h = sc.add.text(m.x + (i - 1) * 6, m.y - 26, '♥', { fontFamily: 'Fable, Georgia, serif', fontSize: '11px', color: '#E0607A', stroke: '#3A3A50', strokeThickness: 2 }).setOrigin(.5).setResolution(4).setDepth(9990);
    sc.tweens.add({ targets: h, y: h.y - 14, alpha: 0, duration: 900, onComplete: () => h.destroy() }); });
  sfx('pick');
  if (S.petDay !== S.day) { S.petDay = S.day; S.mon.bond = (S.mon.bond || 0) + PET_BOND; toast(`${S.mon.name} leans into your hand.`, 1800); save(); }
  return true;
}
function ballThrow(sc) {
  if (sc.fetch) return true; const p = sc.p, d = DV[p.dir]; let tx = p.tx, ty = p.ty;
  for (let i = 0; i < 5; i++) { const nx = tx + d[0], ny = ty + d[1]; if (!sc.passable(nx, ny)) break; tx = nx; ty = ny; }
  if (tx === p.tx && ty === p.ty) return toast('No room to throw it there.', 1400), true;
  const ball = sc.add.circle(p.x, p.y - 14, 2.5, 0xCB2A2A).setStrokeStyle(1, 0x3A3A50).setDepth(9000), ex = tx * T + 8, ey = ty * T + 12;
  sfx('swing'); sc.tweens.add({ targets: ball, x: ex, duration: 420 }); sc.tweens.add({ targets: ball, y: { from: p.y - 14, to: ey }, duration: 420, ease: q => q - Math.sin(q * Math.PI) * .9 });
  sc.fetch = { ball, x: ex, y: ey, st: 'go', t: 0 }; return true;
}
// drives your Bloombeast while a ball is out: run to it, pick it up, bring it back. Returns true while it's busy.
function fetchTick(sc, dt) {
  const F = sc.fetch; if (!F) return false; const m = sc.mon; F.t += dt; if (F.t > 9 || !partnerHere(sc)) { F.ball.destroy(); sc.fetch = null; return false; }
  const goal = F.st === 'go' ? [F.x, F.y] : [sc.p.x, sc.p.y + 10], dx = goal[0] - m.x, dy = goal[1] - m.y, dd = Math.hypot(dx, dy);
  if (F.t < .35) return true;   /* watches the ball fly */
  if (dd > 3) { const st = Math.min(dd, 140 * dt); m.x += dx / dd * st; m.y += dy / dd * st; m.dir = sc.dirMon(dx, dy, m.dir); sc.mspr.play(sc.mspr.sp + '_walk_' + m.dir, true); if (F.st === 'back') F.ball.setPosition(m.x, m.y - 10); return true; }
  if (F.st === 'go') { F.st = 'back'; sfx('pick'); return true; }
  F.ball.destroy(); sc.fetch = null; const f = S.fetch && S.fetch.day === S.day ? S.fetch : (S.fetch = { day: S.day, n: 0 });
  if (f.n < FETCH_MAX) { f.n++; S.mon.bond = (S.mon.bond || 0) + FETCH_BOND; save(); }
  emote(sc, '♥'); if (f.n === FETCH_MAX) toast(`${S.mon.name} is happily worn out. (Bond from fetch is done for today.)`, 2200);
  return false;
}
// a little thought bubble over your Bloombeast
function emote(sc, g) { const m = sc.mon; if (!sc.mspr || !sc.mspr.visible) return; const y = m.y - (sc.mspr.displayHeight || 30) + 2;
  const b = sc.add.container(m.x, y).setDepth(9985), bg = sc.add.graphics(); bg.fillStyle(0xF2E8D0, 1); bg.lineStyle(1, 0x3A3A50, 1); bg.fillRoundedRect(-6, -10, 12, 10, 3); bg.strokeRoundedRect(-6, -10, 12, 10, 3); bg.fillTriangle(-2, 0, 2, 0, 0, 3);
  const t = sc.add.text(0, -5, g, { fontFamily: 'Fable, Georgia, serif', fontStyle: 'bold', fontSize: '8px', color: g === '♥' ? '#CB2A2A' : g === '!' ? '#B07A12' : '#3A3A50' }).setOrigin(.5).setResolution(6);
  b.add([bg, t]); b.setScale(.2); sc.tweens.add({ targets: b, scale: 1, duration: 160, ease: 'Back.easeOut' });
  const follow = sc.time.addEvent({ delay: 30, loop: true, callback: () => b.setPosition(m.x, m.y - (sc.mspr.displayHeight || 30) + 2) });
  sc.time.delayedCall(1700, () => { follow.remove(); sc.tweens.add({ targets: b, alpha: 0, y: b.y - 4, duration: 260, onComplete: () => b.destroy() }); }); }
function emoteTick(sc) {
  if (sc.room || !partnerHere(sc) || sc.fetch || sc.fish || Math.random() > .5) return; const m = sc.mon, night = S.time >= 1320 || S.time < 360;
  if (night) return emote(sc, 'z');
  const tx = Math.floor(m.x / T), ty = Math.floor(m.y / T); for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const s = S.soil[(tx + i) + ',' + (ty + j)]; if (s && s.c && cropRipe(s.c)) return emote(sc, '!'); }
  if (S.rain) return emote(sc, '…');
  if (Math.hypot(sc.p.x - m.x, sc.p.y - m.y) < 40 && Math.random() < .6) return emote(sc, '♥');
}
const LETTERS = {
  hollis: [['Saw your fields from the road this morning. Greener every week. Here, a few seeds from my patch.', ['seed_glowroot', 1]], ['Found this in my satchel and thought of you. Don\'t ask me how long it\'s been in there.', ['veg_biscuit', 2]]],
  bram: [['Had a bit of copper left on the anvil. Thought you\'d put it to better use than me.', ['copper_bar', 2]], ['The forge was hot and the coal was spare. Don\'t waste it.', ['coal', 3]]],
  iris: [['A little something for long days. Eat it before you go through the Rootgate.', ['veg_soup', 1]], ['Picked too many herbs again. Keep them; you\'ll find a use.', ['herb', 3]]],
  rowan: [['The herd say hello. Well, one of them chewed this letter, so they say something. A treat for yours.', ['glow_treat', 1]], ['Spare kibble from the ranch. Yours looks like it eats well, but still.', ['kibble', 3]]],
  abel: [['Offcuts from the workshop. Good wood, just short.', ['ironbark_log', 2]], ['Had planks to spare. A farm always needs planks.', ['wood', 10]]],
};
function letterMorning() {
  const mb = Object.values(S.objs || {}).find(o => o && o.t === 'mailbox'); if (!mb) return; mb.mail = mb.mail || [];
  if (mb.mail.length >= MAIL_MAX || Math.random() > LETTER_ODDS) return;
  const who = ['hollis', ...Object.keys(LETTERS).filter(id => id !== 'hollis' && bTier(id))].filter(id => LETTERS[id]); const id = who[Math.floor(Math.random() * who.length)];
  const L = LETTERS[id][Math.floor(Math.random() * LETTERS[id].length)]; if (!ITEMS[L[1][0]]) return; mb.mail.push({ from: id, text: L[0], gift: L[1] });
}
function openMail(o, k) {
  const m = (o.mail || [])[0]; if (!m) return toast('The mailbox is empty.', 1400);
  const [id, n] = m.gift;
  modal(`<h2>A letter from ${BOARD_WHO(m.from)}</h2><p style="font-style:italic">“${m.text}”</p><div class="row shop"><span style="display:flex;gap:8px;align-items:center"><img class="px" src="${ASSETS[itemIcon(id)] || ''}" style="width:32px;height:32px" alt=""><span><b>${n > 1 ? n + ' ' : ''}${itemName(id)}</b><br><small>Tucked in with the letter</small></span></span><button class="mbtn go" id="mTake">Take it</button></div>${o.mail.length > 1 ? `<p><small>${o.mail.length - 1} more waiting.</small></p>` : ''}<div class="row" style="justify-content:flex-end"><button class="mbtn" id="mClose">Close</button></div>`, () => {
    $('mTake').onclick = () => { if (!invRoom(id, n)) return toast('Your inventory is full!'); addItem(id, n); o.mail.shift(); sfx('coin'); save(); ui(); closeModal(); if (scene && scene.drawObj) scene.drawObj(k); if (o.mail.length) setTimeout(() => openMail(o, k), 200); }; });
}

// ---------- Hard and Nightmare (11 Dec 2026, the game plan: "Hard and Nightmare for regions 1 and 2", open after the Bog Mother) ----------
// Chosen on the Rootgate page (S.diff, new field) and carried into a run (S.run.diff); not for the first trip or the daily challenge.
// Foes are lv levels higher and hp/atk times tougher; kills pay gold and XP times more; chests and the guardian add a treat (Hard a Bud,
// Nightmare a Bloom). Starting values, the developer's to tune.
const DIFF = { normal: { name: 'Normal', lv: 0, hp: 1, atk: 1, gold: 1, xp: 1, treat: -1, say: 'The forest as it is.' },
  hard: { name: 'Hard', lv: 3, hp: 1.4, atk: 1.25, gold: 1.5, xp: 1.3, treat: 1, say: 'Foes 3 levels higher and tougher. Half again the gold, more XP, a Bud Treat in every chest.' },
  nightmare: { name: 'Nightmare', lv: 6, hp: 1.9, atk: 1.55, gold: 2, xp: 1.6, treat: 2, say: 'Foes 6 levels higher and far tougher. Double gold, much more XP, a Bloom Treat in every chest.' } };
const diffOpen = k => k === 'normal' || (cnt('bog') || 0) > 0 || !!(S.sh && S.sh.won);
const diffNow = () => DIFF[(S.run && S.run.diff) || 'normal'] || DIFF.normal;
function diffFoe(w, RL, E) { const D = diffNow(); if (!D.lv) return; w.lv += D.lv; Object.assign(w, foeStats(w.lv, RL, E)); w.max = Math.round(w.max * D.hp); w.atk *= D.atk; }
function diffTreat(got) { const D = diffNow(); if (D.treat < 0) return; const t = treatGet(D.treat, 1); if (t && got) got[treatId(D.treat)] = (got[treatId(D.treat)] || 0) + t; }
function diffHtml() { const cur = diffOpen(S.diff || 'normal') ? S.diff || 'normal' : 'normal';
  return Object.entries(DIFF).map(([k, D]) => { const open = diffOpen(k); return `<button class="jcard${k === cur ? ' on' : ''}${open ? '' : ' off'}" data-a="diff" data-k="${k}" style="display:block;width:100%;text-align:left"><b>${k === cur ? '✓ ' : ''}${D.name}</b><small>${open ? D.say : 'Opens after the Bog Mother.'}</small></button>`; }).join(''); }
