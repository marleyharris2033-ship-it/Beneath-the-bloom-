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
// Petting: press USE facing your Bloombeast (not working). Once a day it adds PET_BOND to your bond (per companion).
// Fetch: hold a Toy Ball and press USE: you throw it, your Bloombeast runs for it and brings it back (FETCH_BOND each, up to FETCH_MAX a day; per companion).
// Reactions: now and then a little bubble over your Bloombeast: z at night, ! near ripe crops, … in the rain, ♥ beside you.
// Letters: with a Mailbox placed on the farm, a villager (or Hollis) sometimes writes in the morning, with a small gift (LETTERS; o.mail, new field).
const MEAL_BOND = 6, PET_BOND = 10, FETCH_BOND = 4, FETCH_MAX = 5, LETTER_ODDS = .4, MAIL_MAX = 3;
ITEMS.toy_ball = { name: 'Toy Ball', icon: ASSETS.i_toy_ball ? 'i_toy_ball' : 'i_bobber', sell: 5, stack: 1, desc: 'Hold it and press USE to throw it for your Bloombeast to fetch. A few games a day strengthen your bond.' };
RECIPES.push({ out: 'toy_ball', n: 1, need: { fiber: 6, wood: 2 } });
{ const t = CRAFT_TABS.find(t => t[0] === 'Pets & plants') || CRAFT_TABS.find(t => t[0] === 'Farming'); if (t) t[1].push('toy_ball'); }
const partnerHere = sc => S.named && !S.mon.job && !S.mon.down && sc.mspr && sc.mspr.visible && !sc.wasFighting && !sc.sealed;
function monPet(sc) {
  sc.mon.nap = null; sc.mon.restTime = 0;
  const m = sc.mon; m.dir = sc.dirMon(sc.p.x - m.x, sc.p.y - m.y, m.dir); sc.mspr.play(sc.mspr.sp + (SPECIES[sc.mspr.sp] && SPECIES[sc.mspr.sp].idle ? '_idle_' : '_walk_') + m.dir, true);
  sc.tweens.add({ targets: sc.mspr, y: sc.mspr.y - 4, duration: 120, yoyo: true });
  for (let i = 0; i < 3; i++) sc.time.delayedCall(i * 140, () => { const h = sc.add.text(m.x + (i - 1) * 6, m.y - 26, '♥', { fontFamily: 'Fable, Georgia, serif', fontSize: '11px', color: '#E0607A', stroke: '#3A3A50', strokeThickness: 2 }).setOrigin(.5).setResolution(4).setDepth(9990);
    sc.tweens.add({ targets: h, y: h.y - 14, alpha: 0, duration: 900, onComplete: () => h.destroy() }); });
  sfx('pick');
  if (S.mon.petDay !== S.day) { S.mon.petDay = S.day; bondEarn(S.mon, PET_BOND); toast(`${S.mon.name} leans into your hand.`, 1800); save(); }
  return true;
}
function ballThrow(sc) {
  if (sc.fetch) return true; sc.mon.nap=null; sc.mon.restTime=0; const p = sc.p, d = DV[p.dir]; let tx = p.tx, ty = p.ty;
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
  F.ball.destroy(); sc.fetch = null; const f = S.mon.fetch?.day === S.day ? S.mon.fetch : (S.mon.fetch = { day: S.day, n: 0 });
  const earned = f.n < FETCH_MAX;
  if (earned) { f.n++; bondEarn(S.mon, FETCH_BOND); save(); }
  emote(sc, '♥'); if (earned && f.n === FETCH_MAX) toast(`${S.mon.name} is happily worn out. (Bond from fetch is done for today.)`, 2200);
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
  if (sc.room || sc.mon?.nap || !partnerHere(sc) || sc.fetch || sc.fish || Math.random() > .5) return; const m = sc.mon, night = S.time >= 1320 || S.time < 360;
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
  return Object.entries(DIFF).map(([k, D]) => { const open = diffOpen(k); return `<button class="jcard${k === cur ? ' on' : ''}${open ? '' : ' off'}" data-a="diff" data-k="${k}" style="display:block;width:100%;text-align:left"><b>${k === cur ? '✓ ' : ''}${D.name}</b><small style="display:block;margin-top:2px">${open ? D.say : 'Opens after the Bog Mother.'}</small></button>`; }).join(''); }

// A visit belongs to the scene. The save only needs the day, clock and placed homes.
// Pair neighbours differently each day, then swap hosts in the evening.
function valleyPlans(ids, day, minute, weather) {
  const plans = {};
  const wet = isWet(weather) || weather === 'snow';
  const lunch = minute >= 720 && minute < 840;
  const evening = minute >= 1080 && minute < 1230;
  const morning = minute >= 390 && minute < 510;
  if (weather === 'storm' || !(morning || lunch || evening)) return plans;
  const ring = ids.slice();
  if (ring.length % 2) ring.push(null);
  if (ring.length > 2) {
    const rest = ring.splice(1);
    const offset = (day - 1) % rest.length;
    ring.push(...rest.slice(offset), ...rest.slice(0, offset));
  }
  for (let i = 0; i < ring.length / 2; i++) {
    const pair = [ring[i], ring[ring.length - 1 - i]];
    if ((day + i + Number(evening)) % 2) pair.reverse();
    if (evening && pair[1] === 'hazel') pair.reverse();
    const [host, guest] = pair;
    if (!wet && !morning && host && guest) {
      plans[host] = { home:host, slot:5, peer:guest, kind:evening ? 'supper' : 'lunch' };
      plans[guest] = { home:host, slot:7, peer:host, kind:plans[host].kind };
    } else for (const id of pair) {
      if (!id || (wet && !lunch)) continue;
      plans[id] = { home:id, slot:wet ? 5 : (Math.floor(minute / 30) % 2 ? 1 : 6), kind:wet ? 'shelter' : morning ? 'morning' : 'break' };
    }
  }
  return plans;
}

const MORNING_CHAT = {
  bram: "I can tell it's going to be a good day when the bellows catch first time.",
  iris: "Morning dew on the herbs. Best time to pick them.",
  rowan: "I heard little feet running round the yard before the sun came up.",
  abel: "I've been out measuring the door. Again. The bench is a bit wider than I thought.",
  pip: "I put the apples out first. The smell brings everyone over.",
  fern: "Feel how warm the glass is already. My seedlings will love that.",
  arthur: "Saw a ripple out on the lake at dawn. Biggest one of the week.",
  hazel: "The bread's cooling. Give it a minute or you'll burn your fingers."
};
function residentGreeting(sc, id) {
  const a = sc.valleyLife?.actors[id];
  if (!a?.v.visible) return '';
  if (a.met) {
    const friend = RESIDENTS[a.plan.peer].first;
    return a.plan.kind === 'supper' ? "{happy}" + friend + " saved me a seat. Come and sit with us a while." :
      "{happy}I brought enough lunch for two. Good thing " + friend + " was hungry.";
  }
  if (a.plan?.kind === 'shelter') return S.weather === 'snow' ?
    "{happy}See those tiny prints in the snow? Something's been up early." :
    "{think}There's a dry spot under the eaves. Come on in.";
  if (a.plan?.kind === 'morning' && MORNING_CHAT[id]) return '{happy}' + MORNING_CHAT[id];
  if (a.plan?.peer && a.plan.home !== id) return "{happy}On my way to see " + RESIDENTS[a.plan.peer].first + ". What can I do for you?";
  return '';
}

function porch(id, slot) {
  const r = resRec(id), B = TOWN_B[r.b];
  return [r.x + slot, r.y + B.h];
}
function residentFrame(sc, a, moving, dir) {
  const key = RESIDENTS[a.id].anim + (moving ? 'walk_' : 'idle_') + dir;
  if (key !== a.frame && sc.anims.exists(key)) { a.v.play(key, true); a.frame = key; }
}
function placeResident(a, x, y) {
  a.v.setPosition(x, y).setDepth(y).setVisible(true);
}
function residentHome(a) {
  a.v.onWalk = false;
  a.path = null; a.met = false; a.arrived = false; a.frame = null;
  if (shopOf(a.id)) a.v.setVisible(false).setPosition(-999,-999);
  else {
    const r = resRec(a.id), B = TOWN_B[r.b];
    placeResident(a, (r.x+B.stand[0])*T+8, (r.y+B.stand[1])*T+14);
  }
}
function valleyTickLife(sc, dt) {
  if (sc.scene.key !== 'farm' || sc.sleeping || sc.picking || modalOpen() ||
      document.body.classList.contains('cine') || sc.resFollow) return;
  const life = sc.valleyLife ||= {actors:{}, next:0};
  const now = sc.time.now;
  if (now >= life.next) {
    life.next = now + 500;
    const ids = Object.keys(RESIDENTS).filter(id => {
      const r = resRec(id), v = sc[RESIDENTS[id].spr];
      return r?.state === 'resident' && r.x != null && TOWN_B[r.b] && v?.scene;
    });
    const signature = [S.day, Math.floor(S.time/30), S.weather, !!(sc.raid || sc.arena), ...ids].join('/');
    if (life.signature !== signature) {
      life.signature = signature;
      life.plans = sc.raid || sc.arena ? {} : valleyPlans(ids, S.day, S.time, S.weather);
    }
    const plans = life.plans;
    for (const id of ids) {
      const v = sc[RESIDENTS[id].spr];
      const a = life.actors[id] ||= {id,v};
      const plan = plans[id];
      const [x,y] = plan ? porch(plan.home,plan.slot) : porch(id,TOWN_B[resRec(id).b].door);
      const key = [x,y,plan?.kind,plan?.peer].join('/');
      if (key === a.key && (!(sc.raid || sc.arena) || !v.onWalk)) continue;
      Object.assign(a,{key,plan,x,y,met:false,arrived:false,path:null,retry:0,failures:0});
      if (sc.raid || sc.arena) { residentHome(a); a.arrived = true; }
      else if (!plan && !v.onWalk) a.arrived = true;
    }
  }
  // At most one search per frame. A later building, animal or player can block a route.
  let searched = false;
  for (const a of Object.values(life.actors)) {
    const v = a.v;
    if (v !== sc[RESIDENTS[a.id].spr] || !v.scene || a.retry > now) continue;
    if (a.arrived) {
      if (!a.plan) continue;
      if (a.plan.kind === 'morning' && now >= (a.nextTask || 0) && Math.hypot(v.x-sc.p.x,v.y-sc.p.y)<96) {
        a.nextTask = now + 18000;
        const sound = {bram:'mine',iris:'pick',rowan:'eat',abel:'chop',pip:'coin',fern:'water',arthur:'water',hazel:'eat'}[a.id];
        if (sound) sfx(sound, .82);
        a.workingUntil = now + 2000;
      }
      const other = life.actors[a.plan.peer];
      const together = !!(other?.arrived && other.plan?.peer === a.id && other.v.visible &&
        Math.hypot(other.v.x-v.x,other.v.y-v.y) <= 40);
      if (together && !a.met && a.plan.home === a.id && !opts.reduceMotion)
        popNum(sc,v.x,v.y-34,'♪','#F8D239',6,1150);
      a.met = together;
      residentFrame(sc,a,false,together ? (other.v.x < v.x ? 'left' : 'right') : a.workingUntil > now ? 'up' : 'down');
      continue;
    }
    if (!v.visible) {
      if (!a.plan) { a.arrived=true; continue; }
      const [x,y] = porch(a.id,TOWN_B[resRec(a.id).b].door);
      if (!sc.passable(x,y) || (x===sc.p.tx && y===sc.p.ty)) { a.retry=now+900; continue; }
      placeResident(a,x*T+8,y*T+14);
    }
    v.onWalk = true;
    if (!a.path) {
      if (searched) continue;
      searched = true;
      const x = Math.floor(v.x/T), y = Math.floor((v.y-2)/T);
      a.path = sc.passable(a.x,a.y) ? sc.findPath(x,y,new Set([a.x+','+a.y])) : null;
      if (!a.path) {
        if (++a.failures >= 3) { residentHome(a); a.arrived=true; a.plan=null; }
        else { a.retry=now+2000; residentFrame(sc,a,false,'down'); }
        continue;
      }
    }
    const [tx,ty] = a.path[0] || [a.x,a.y];
    const dx = tx*T+8-v.x, dy = ty*T+14-v.y, d = Math.hypot(dx,dy);
    if (d < .1) {
      if (a.path.length) a.path.shift();
      else {
        if (!a.plan) residentHome(a);
        a.arrived = true;
        residentFrame(sc,a,false,'down');
      }
      continue;
    }
    if (!sc.passable(tx,ty)) { a.path=null; a.retry=now+650; residentFrame(sc,a,false,'down'); continue; }
    if (tx===sc.p.tx && ty===sc.p.ty) { residentFrame(sc,a,false,'down'); continue; }
    const step = Math.min(1,dt*35/d);
    placeResident(a,v.x+dx*step,v.y+dy*step);
    residentFrame(sc,a,true,sc.dirOf(dx,dy,'down'));
  }
}

// Only the daily care record travels with a companion. A legacy shared allowance
// belongs to the active partner on the first load after upgrading.
function adoptCare(s) {
  if (!s.mon) return;
  if (s.petDay === s.day && s.mon.petDay == null) s.mon.petDay = s.day;
  if (s.fetch?.day === s.day && !s.mon.fetch) s.mon.fetch = s.fetch;
  delete s.petDay; delete s.fetch;
}
adoptCare(S);
function bondEarn(c, points) {
  const sc=globalThis.scene;
  if(c===S.mon && points>0 && sc?.mspr?.visible && sc.mon && !sc.mon.rejoin) bloomBurst(sc,sc.mon.x,sc.mon.y-18,0xff91aa,'heart',3);
  c.bond = Math.min(5 * BOND_HEART, (c.bond || 0) + points);
}
function careSummary(c) {
  const n = c.fetch?.day === S.day ? c.fetch.n : 0;
  return (c.petDay === S.day ? 'Petted today' : 'Face your companion and use the action button to pet it') +
    ' · Fetch ' + n + '/' + FETCH_MAX + ' · ' + (c.mealDay === S.day ? 'Fed today' : 'First healing meal earns bond');
}

function companionRest(sc, b, spr, dt) {
  if (b.act || !spr.visible) return false;
  const r = b.nap ||= {elapsed:0};
  r.elapsed -= dt;
  if (r.elapsed <= 0) {
    r.elapsed = 5 + Math.random()*3;
    popNum(sc,b.x,b.y-(spr.displayHeight || 32),'z z','#EBE4F2',7,1550);
  }
  // Stay on an idle pose. Never set an action lock or replace an attack animation.
  if (!r.still) {
    sc.idleMon(b,spr);
    spr.anims.stop(); r.still = true;
  }
  return true;
}
function partnerMoment(sc, dt) {
  if (sc.scene.key !== 'farm' && sc.scene.key !== 'house') return false;
  const m = sc.mon, p = sc.p;
  const quiet = partnerHere(sc) && !sc.raid && !sc.arena && !sc.fetch && !sc.fish && !m.act &&
    !p.act && !p.step && Math.hypot(p.x-m.x,p.y-m.y)<48 && !sc.sleeping && !modalOpen();
  if (!quiet || m.lastX !== p.x || m.lastY !== p.y || m.friend !== S.mon) {
    m.lastX = p.x; m.lastY = p.y; m.friend = S.mon; m.restTime = 0; m.nap = null;
    return false;
  }
  m.restTime = (m.restTime || 0) + dt;
  if (m.restTime < 4) return false;
  if (S.time >= 1320 || S.time < 360) return companionRest(sc,m,sc.mspr,dt);
  m.nap = null;
  if (m.restTime >= 14) m.restTime = 0;
  if (m.restTime === 0) {
    const type = SPECIES[monSp()]?.type;
    const neighbour = Object.values(sc.valleyLife?.actors || {}).find(a => a.v.visible && a.arrived &&
      Math.hypot(a.v.x-m.x,a.v.y-m.y) < 44);
    if (neighbour) {
      m.dir = sc.dirMon(neighbour.v.x-m.x,neighbour.v.y-m.y,m.dir);
      emote(sc,'♥');
      popNum(sc,neighbour.v.x,neighbour.v.y-34,'♥','#E0607A',7,1100);
    }
    else if (sc.scene.key === 'farm' && S.rain) emote(sc,type === 'Tide' ? '♪' : '…');
    else if (sc.scene.key === 'farm' && S.weather === 'snow') emote(sc,'❄');
    else if ((S.mon.bond || 0) >= BOND_HEART) emote(sc,'♥');
  }
  return false;
}
function offShift(sc,b,spr,dt,type) {
  if (S.time >= 360 && S.time < 1320 || type === 'Shade' || type === 'Glow' || sc.raid || sc.arena) {
    b.nap = null; return false;
  }
  return companionRest(sc,b,spr,dt);
}
// Short games of tag inside the camp fence. The runner still picks a clear
// destination using the usual camp movement rules.
function campMoment(sc,b,dt) {
  const list = sc.campBeasts, other = list[0] === b ? list[1] : list[0];
  const spr = b.spr; spr.sp = b.sp;
  if (offShift(sc,b,spr,dt,null)) { b.to = null; return true; }
  if (!other || sc.raid || sc.arena) return false;
  const phase = S.time % 30;
  if (S.rain || S.weather === 'snow') {
    if (S.weather !== 'storm' && SPECIES[b.sp]?.type === 'Tide' && S.rain) return false;
    b.to = null;
    b.dir = sc.dirOf(other.x-b.x, other.y-b.y,b.dir);
    sc.idleMon(b,spr);
    return true;
  }
  if (phase >= 10 || Math.floor(S.time/30)%2 !== list.indexOf(b)) return false;
  const dx = other.x-b.x, dy = other.y-b.y, d = Math.hypot(dx,dy);
  b.to = null;
  b.dir = sc.dirOf(dx,dy,b.dir);
  if (d < 21) {
    sc.idleMon(b,spr);
    if (b.tagMinute !== S.time && other.tagMinute !== S.time && sc.time.now >= (sc.tagReady || 0)) {
      b.tagMinute = S.time; sc.tagReady = sc.time.now + 4000;
      popNum(sc,b.x,b.y-30,'♪','#F8D239',7,850);
      other.t = 0;
    }
    return true;
  }
  const step = Math.min(d-20,42*dt)/d;
  const nx=b.x+dx*step, ny=b.y+dy*step;
  if (blocked(Math.floor(nx/T),Math.floor((ny-2)/T))) return false;
  b.x=nx; b.y=ny;
  spr.play(b.sp+'_walk_'+b.dir,true);
  spr.setPosition(Math.round(nx),Math.round(ny)).setDepth(ny);
  return true;
}

function residentWhere(sc,id,building) {
  const a = sc?.valleyLife?.actors[id];
  if (!a?.v.visible) return 'At ' + building;
  if (!a.plan) return a.arrived ? 'Outside ' + building : 'Returning to ' + building;
  const destination = TOWN_B[resRec(a.plan.home).b].name;
  if (a.met) return (a.plan.kind === 'supper' ? 'Supper with ' : 'Lunch with ') +
    RESIDENTS[a.plan.peer].first + ' at ' + destination;
  if (!a.arrived) return 'Walking to ' + destination;
  if (a.plan.kind === 'shelter') return 'Sheltering outside ' + building;
  return 'Outside ' + destination;
}
