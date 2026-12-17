// ---------- Rootwood, the first expedition (3 Dec 2026; Physical Level Design v1.0 with the v1.1 rules) ----------
// Step through the Rootgate into eight depths of forest. Each depth is a room built from a template (clearing, fallen logs,
// pond, rocky ground, ruined workshop, overgrown ruins, root corridor, crossroads, guardian arena) with random dressing,
// resources and foes. Rooms seal while you fight and open when every foe is down; resources unlock after the fight.
// Branching exits (depths 2, 4, 6) preview what lies ahead; shrines in side alcoves heal you, tell a little of the
// valley's story and can take you home; extraction stones stand at depths 4 and 7; the guardian waits at depth 8.
// Bram the blacksmith is caged in the ruined workshop at depth 3 on your first run.
// Outcomes: go home through a shrine, an extraction stone or the guardian's portal and keep everything; get knocked out and
// keep half of what you gathered and half the gold earned (gear, XP and rescues are always kept). Town time stands still while you're away, but you come home at 6 pm (rwEnd).
// Saves: S.run (the run in progress) and S.villagers (who you've rescued) are new; old saves simply don't have them.

const RWM = JSON.parse(ASSETS.ui_rw || 'null');
const RW_DEPTHS = 8, RW_EXTRACT = [4, 7], RW_BRANCH = [2, 4, 6], RW_SHRINE = [2, 6];
// iron ore and crystal (9 Dec 2026, the developer: "only spawn in the later levels of the first stage and it can be more common in the second
// stage"): by region, the first depth they appear at; shallower, an iron or crystal rock is a copper one and an elite drops copper instead.
// The second stage (Sunken Hollows, not built yet) has them from the start and swaps a copper rock for one `more` of the time.
const ORE_DEEP = { rootwood: { iron: 5, crystal: 5, more: 0 }, hollows: { iron: 1, crystal: 1, more: .35 } };
const oreOk = (k, depth, reg = (typeof S !== 'undefined' && S && S.run && S.run.reg) || 'rootwood') => !ORE_DEEP[reg] || !(k in ORE_DEEP[reg]) || depth >= ORE_DEEP[reg][k];
// enemy kinds: role as for wild Fablemon (WILD_ROLE), multipliers for hp/atk/def/speed, budget weight w
// el: each foe's element (design/Combat_Expansion_v2.0.docx): what your Fablemon's attacks are strong or weak against, and what its own
// blows are to your Fablemon. These pairings are a first proposal, taken from what each creature is; balance, to tune with the developer.
const EN = {
  en_slime: { name: 'Moss Slime', el: 'Leaf', role: 'melee', hp: .7, atk: .7, def: .5, spd: .7, fx: 'leaf_whirl', w: 1 },
  en_slime_b: { name: 'Dew Slime', el: 'Tide', role: 'magic', hp: .7, atk: .75, def: .5, spd: .7, fx: 'water_splash', w: 2 },
  en_wolf: { name: 'Briar Wolf', el: 'Shade', role: 'melee', hp: .85, atk: .95, def: .8, spd: 1.9, fx: 'shadow_puff', w: 1 },
  en_boar: { name: 'Tusk Boar', el: 'Wild', role: 'tank', hp: 1.15, atk: 1, def: 1, spd: 1.1, fx: 'rock_smash', w: 3 },
  en_stag: { name: 'Wild Stag', el: 'Gale', role: 'melee', hp: 1, atk: 1.1, def: .9, spd: 1.2, fx: 'wind_gust', w: 2 },
  en_bear: { name: 'Bramble Bear', el: 'Wild', role: 'tank', hp: 1.5, atk: 1.25, def: 1.1, spd: .9, fx: 'rock_smash', w: 3 },
  en_gob_thief: { name: 'Goblin Cutpurse', el: 'Shade', role: 'melee', hp: .8, atk: .9, def: .8, spd: 1.8, fx: 'sword_slash', w: 1 },
  en_gob_mace: { name: 'Goblin Basher', el: 'Stone', role: 'melee', hp: 1, atk: 1.05, def: 1, spd: 1, fx: 'rock_smash', w: 1 },
  en_gob_spear: { name: 'Goblin Spearman', el: 'Wild', role: 'melee', hp: 1, atk: 1.1, def: 1, spd: 1, fx: 'sword_slash', w: 2 },
  en_gob_archer: { name: 'Goblin Archer', el: 'Gale', role: 'ranged', hp: .75, atk: .95, def: .7, spd: 1, fx: 'pebble_hit', w: 2 },
  en_orc_archer: { name: 'Orc Hunter', el: 'Gale', role: 'ranged', hp: 1.05, atk: 1.15, def: .9, spd: .95, fx: 'pebble_hit', w: 2 },
  en_orc_grunt: { name: 'Orc Brute', el: 'Stone', role: 'tank', hp: 2.4, atk: 1.35, def: 1.3, spd: .95, fx: 'rock_smash', w: 5, elite: 1 },
  en_orc_chief: { name: 'The Bramble Chief', el: 'Leaf', role: 'tank', hp: 9, atk: 1.5, def: 1.4, spd: 1, fx: 'rock_smash', w: 0, boss: 1 },
  // the Sunken Hollows (10 Dec 2026): Ranitaya Studio's swamp monsters and older foes recoloured for the bog (tools/build/hollows_assets.py); starting values, the developer's to tune
  en_sh_fly: { name: 'Mire Fly', el: 'Gale', role: 'ranged', hp: .7, atk: .9, def: .6, spd: 1.5, fx: 'wind_gust', w: 1, reg: 'hollows' },
  en_sh_gob: { name: 'Drowned Goblin', el: 'Shade', role: 'melee', hp: .9, atk: 1, def: .8, spd: 1.7, fx: 'sword_slash', w: 1, reg: 'hollows' },
  en_sh_slime: { name: 'Sludge Slime', el: 'Shade', role: 'melee', hp: .85, atk: .8, def: .6, spd: .8, fx: 'shadow_puff', w: 1, reg: 'hollows' },
  en_sh_hound: { name: 'Fen Hound', el: 'Wild', role: 'melee', hp: .9, atk: 1, def: .8, spd: 1.9, fx: 'sword_slash', w: 1, reg: 'hollows' },
  en_sh_eye: { name: 'Bogeye', el: 'Tide', role: 'magic', hp: 1.1, atk: 1, def: .9, spd: .8, fx: 'water_splash', w: 2, reg: 'hollows' },
  en_sh_spear: { name: 'Drowned Spearman', el: 'Tide', role: 'melee', hp: 1, atk: 1.1, def: 1, spd: 1, fx: 'sword_slash', w: 2, reg: 'hollows' },
  en_sh_hunter: { name: 'Bog Hunter', el: 'Gale', role: 'ranged', hp: 1.05, atk: 1.15, def: .9, spd: .95, fx: 'pebble_hit', w: 2, reg: 'hollows' },
  en_sh_turtle: { name: 'Spineshell Snapper', el: 'Stone', role: 'tank', hp: 1.6, atk: 1.1, def: 1.5, spd: .8, fx: 'rock_smash', w: 3, reg: 'hollows' },
  en_sh_hydra: { name: 'Bog Hydra', el: 'Leaf', role: 'magic', hp: 1.8, atk: 1.2, def: 1, spd: .01, fx: 'leaf_whirl', w: 3, root: 1, reg: 'hollows' },   /* rooted: it never walks, and bites at anything in reach */
  en_sh_brute: { name: 'Mire Ogre', el: 'Tide', role: 'tank', hp: 2.4, atk: 1.35, def: 1.3, spd: .9, fx: 'rock_smash', w: 5, elite: 1, reg: 'hollows' },
  en_sh_chief: { name: 'The Bog Mother', el: 'Tide', role: 'tank', hp: 9, atk: 1.5, def: 1.4, spd: 1, fx: 'rock_smash', w: 0, boss: 1, reg: 'hollows' },   /* stands in for the Bog Mother until her art comes */
};
// each region's foes: levels (first room, last room before the guardian, the guardian; elites two above), the pools by depth, its elite and guardian
const RW_REG = {
  rootwood: { lv: [1, 9, 12], elite: 'en_orc_grunt', boss: 'en_orc_chief', guard: ['en_gob_spear', 'en_gob_archer', 'en_gob_spear'], short: 'the Chief' },
  hollows: { lv: [11, 20, 22], elite: 'en_sh_brute', boss: 'en_sh_chief', guard: ['en_sh_spear', 'en_sh_hunter', 'en_sh_spear'], short: 'the Bog Mother',
    pool: { 1: ['en_sh_fly', 'en_sh_gob', 'en_sh_slime', 'en_sh_fly'], 2: ['en_sh_gob', 'en_sh_slime', 'en_sh_eye', 'en_sh_hound', 'en_sh_fly'],
      3: ['en_sh_eye', 'en_sh_spear', 'en_sh_hound', 'en_sh_turtle', 'en_sh_fly'], 4: ['en_sh_spear', 'en_sh_eye', 'en_sh_hunter', 'en_sh_turtle', 'en_sh_hydra'],
      5: ['en_sh_turtle', 'en_sh_hydra', 'en_sh_hunter', 'en_sh_eye', 'en_sh_spear', 'en_sh_hound'], 6: ['en_sh_hydra', 'en_sh_hunter', 'en_sh_turtle', 'en_sh_spear', 'en_sh_eye'],
      7: ['en_sh_hunter', 'en_sh_turtle', 'en_sh_hydra', 'en_sh_eye', 'en_sh_spear', 'en_sh_hound'] } } };
const rwRegK = () => (typeof S !== 'undefined' && S && S.run && S.run.reg && RW_REG[S.run.reg] && ASSETS.en_sh_fly) ? S.run.reg : 'rootwood', rwR = () => RW_REG[rwRegK()];
const rwLv = (depth, E) => { const [a, b, g] = rwR().lv; return E && E.boss ? g : a + Math.round((depth - 1) * (b - a) / 6) + (E && E.elite ? 2 : 0); };
const RW_POOL = {
  1: ['en_slime', 'en_slime', 'en_wolf', 'en_gob_thief'], 2: ['en_slime', 'en_slime_b', 'en_wolf', 'en_gob_thief', 'en_boar'],
  3: ['en_gob_thief', 'en_gob_mace', 'en_gob_spear', 'en_gob_archer', 'en_wolf'], 4: ['en_gob_mace', 'en_gob_spear', 'en_gob_archer', 'en_stag', 'en_boar', 'en_slime_b'],
  5: ['en_boar', 'en_bear', 'en_stag', 'en_gob_mace', 'en_gob_archer', 'en_wolf'], 6: ['en_gob_spear', 'en_gob_archer', 'en_orc_archer', 'en_bear', 'en_gob_mace'],
  7: ['en_gob_spear', 'en_orc_archer', 'en_bear', 'en_stag', 'en_wolf', 'en_gob_archer'],
};
// the room each depth uses (a pair means either, chosen by the run's seed)
const RW_FLAV = { ore: { name: 'Ore', icon: 'i_copper_ore', tip: 'Rocky ground: more ore' }, forage: { name: 'Forage', icon: 'i_wild_mushroom', tip: 'Thick undergrowth: more to forage' },
  danger: { name: 'Danger', icon: 'i_amber', tip: 'Something big: tougher foes, better loot' }, wood: { name: 'Timber', icon: 'i_wood', tip: 'Old growth: more wood to cut' } };
const RW_LORE = [
  "The stone is warm under your hand. Words are cut deep into it, worn almost smooth: <i>Every root drinks from the same deep water.</i>",
  "Names ring the stone, each scratched by a different hand. The newest ones are from the valley: people who came through the Rootgate the night it went dark, and never went home.",
  "Someone has carved a small tree with a door in its trunk, and beside it a great stag with a hollow chest and branches for antlers. Underneath, freshly scratched: <i>It is waking.</i>",
];

// ---------- the route (4 Dec 2026): the whole run is planned at the Rootgate ----------
// A web of rooms, two or three side by side at most depths. A room has up to two ways on, each to a room one depth deeper; some rooms are
// dead ends, and you can always walk back the way you came and try another passage. Nothing tells you what a passage leads to.
// Every node has its own kind, reward theme, template and seed. Rescues (a villager's cage, and Fablemon when they arrive) sit at depths 6-7.
const RW_GRAPH_V = 3;   // 2: nodes name a room template (src/rooms.js); 3: a web with dead ends and ways back
const RW_KIND_NAME = { puzzle: 'An old puzzle', trap: 'A trap gauntlet', clearing: 'A clearing', logs: 'Fallen logs', pond: 'A pond', rocky: 'Rocky ground', ruins: 'Old ruins', workshop: 'A ruined workshop', crossroads: 'A crossroads', roots: 'A root tunnel', guardian: "The Guardian's glade" };
// which room kinds suit a reward theme, and which kinds can sit where (a crossroads needs two ways on; the root tunnel is too narrow for them)
const RW_THEME_KINDS = { ore: ['rocky', 'ruins', 'workshop'], forage: ['pond', 'clearing', 'logs'], wood: ['logs', 'roots', 'clearing'], danger: ['ruins', 'roots', 'rocky', 'pond'] };
const RW_SINGLE_KINDS = ['clearing', 'logs', 'pond', 'rocky', 'ruins', 'crossroads'];
const RW_RESCUE_DEPTHS = [6, 7];
function rwShuffle(a, rand) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
// trainers met on runs (7 Dec 2026): their names and the Bloombeasts they might have (only species with a sheet are sent out)
const RW_TRAINER_NAMES = ['Wren', 'Tobin', 'Mira', 'Fen', 'Cass', 'Juniper', 'Pell', 'Rook', 'Sorrel', 'Linnet'];
const SH_TRAINER_NAMES = ['Sedge', 'Bryony', 'Murk', 'Rushwick', 'Teal', 'Bracken', 'Wade', 'Peat', 'Fennick', 'Mirabel'];
// the bog's trainers carry two each, from the Hollows' own Bloombeasts
const SH_TRAINER_SP = ['lilyshell', 'snapjaw', 'bogwhisk', 'murkheron', 'glimmerfly'];   /* the Hollows' own eight (10 Dec 2026; were Rootwood grown forms standing in) */
const SH_TRAINER_SAY = { hello: ["Bog's mine. So's whatever crawls out of it, and that includes my {foe}.", "Lost, are we? My {foe} hasn't eaten since the last one wandered in.", "Mind the mud. And mind my {foe}, it bites."],
  go: ['In you go, {foe}! Drag them under!', "Don't sink on me now, {foe}. Fight!", "Get wet, {foe}! That's what I keep you for!"], next: ["Soggy little failure, {prev}. {foe}, out you come!", "{prev}'s done. {foe}, show them the deep end!"],
  lose: ["Ugh. Fished out of my own swamp.", "Mud in my boots and now this. Take your coin.", "The bog'll give me a better one. It always does."],
  after: ["Off you squelch. I've traps to check.", "Don't go thinking you're the first to walk out of here.", "Your {mon} smells of dry land. Disgusting."],
  gone: ["Take it. Plenty more where it came from, down in the reeds.", "Fine. It was always half-drowned anyway.", "Hmph. One less to fish out of the mud."] };
const RW_TRAINER_SP = ['pipsprout', 'cobbleshell', 'rippletail', 'mossgrunt', 'gloamfox', 'acorrel', 'brookdart', 'timberusk', 'joltpick', 'fernhart'];
// they treat their Bloombeasts as servants (the developer, 9 Dec 2026), so a beaten trainer's Bloombeast can come with you (trainerRecruit)
const RW_TRAINER_SAY = { hello: ["Out of my way. My {foe} does as it's told.", "Another softie with a pet? Let's see what yours is worth.", "You there with the {mon}! Mine's bred to fight. Yours is bred to cuddle."],
  go: ['Get in there, {foe}! Earn your supper!', "Move, {foe}! Don't make me ask twice.", 'Fight, {foe}! That\'s what you\'re for!'], next: ['Useless, {prev}! {foe}, do it properly!'],
  lose: ["Pathetic! All that feeding, and this is what I get?", "Beaten by a pet! Here, take your gold and go.", "Bah. I'll find a stronger one."],
  after: ["Don't look at me like that. It's only a beast.", "Go on, then. I've better things to do.", "Your {mon} is soft. Mark my words."],
  gone: ["Keep it. It never was any good to me.", "Fine. One less mouth to feed.", "Hmph. See if I care."] };
function rwGraphMake(seed, o) {   // o: { tut, rescue } -> { v, start, nodes: { id: { id, d, col, kind, flav, seed, tpl, to: [ids], dead, shrine } } }
  const rand = mulberry((seed ^ 0x51ED270B) >>> 0), nodes = {}, used = {}, usedT = {}, int = (a, b) => a + Math.floor(rand() * (b - a + 1));
  if (o && o.tut) { const mk = (id, d, kind) => nodes[id] = { id, d, col: .5, kind, flav: null, seed: Math.floor(rand() * 1e9), tpl: null, to: [] }; mk('1', 1, 'clearing'); mk('2', 2, rand() < .5 ? 'logs' : 'pond'); mk('3', 3, 'workshop'); nodes['1'].to = ['2']; nodes['2'].to = ['3']; return { v: RW_GRAPH_V, start: '1', nodes }; }
  // 1. how many rooms at each depth, and which of them are dead ends (never so many that the rooms beyond can't all be reached)
  const count = [0, 1, 2, int(2, 3), int(2, 3), int(2, 3), int(2, 3), 2, 1], rows = [null]; let deadLeft = int(1, 2) + (rand() < .35 ? 1 : 0);
  for (let d = 1; d <= RW_DEPTHS; d++) rows.push(Array.from({ length: count[d] }, (_, j) => ({ id: d === RW_DEPTHS ? '8' : d === 1 ? '1' : d + 'abc'[j], d, col: count[d] === 1 ? .5 : count[d] === 2 ? [.26, .74][j] : [.16, .5, .84][j], to: [], seed: Math.floor(rand() * 1e9) })));
  for (const d of rwShuffle([3, 4, 5, 6], rand)) { const row = rows[d], need = Math.ceil(count[d + 1] / 2); if (!deadLeft || row.length - 1 < need) continue; row[int(0, row.length - 1)].dead = true; deadLeft--; }
  // 2. passages: every room beyond has a way in, every open room has one or two ways on; neighbours only, so the map never tangles
  for (let d = 1; d < RW_DEPTHS; d++) { const A = rows[d].filter(n => !n.dead), B = rows[d + 1];
    B.forEach((q, j) => A[Math.min(A.length - 1, Math.floor(j * A.length / B.length))].to.push(q.id));
    for (const p of A) if (!p.to.length) p.to.push(B.reduce((x, y) => Math.abs(y.col - p.col) < Math.abs(x.col - p.col) ? y : x).id);
    for (const p of A) if (p.to.length === 1 && B.length > 1 && rand() < .45) { const near = B.filter(q => !p.to.includes(q.id)).sort((x, y) => Math.abs(x.col - p.col) - Math.abs(y.col - p.col))[0]; if (near && Math.abs(near.col - p.col) < .5) p.to.push(near.id); }
    for (const p of A) p.to.sort((x, y) => B.find(q => q.id === x).col - B.find(q => q.id === y).col); }
  // 3. what each room is. A villager still to be found waits in a workshop at depth 6 or 7; one shrine side room early and one late.
  const all = rows.slice(1).flat(), parents = n => all.filter(p => p.to.includes(n.id));
  const rescueAt = o && o.rescue ? (() => { const c = all.filter(n => RW_RESCUE_DEPTHS.includes(n.d) && n.to.length < 2); return c.length ? c[int(0, c.length - 1)].id : null; })() : null;
  for (const [lo, hi] of [[2, 3], [5, 6]]) { const c = all.filter(n => n.d >= lo && n.d <= hi); c[int(0, c.length - 1)].shrine = true; }
  const choose = (cands, avoid) => { const ok = rwShuffle(cands.filter(k => !avoid.includes(k)), rand); const L = ok.length ? ok : rwShuffle(cands, rand); return L.reduce((x, y) => (used[y] || 0) < (used[x] || 0) ? y : x); };
  for (const n of all) { const ex = n.to.length, before = [...parents(n).map(p => p.kind), ...rows[n.d].map(q => q.kind).filter(Boolean)];
    n.flav = n.d === 1 || n.d === RW_DEPTHS ? null : n.dead || rand() < .55 ? rwShuffle(Object.keys(RW_THEME_KINDS).filter(t => !(n.dead && t === 'danger')), rand)[0] : null;
    const pool = (n.flav ? RW_THEME_KINDS[n.flav] : RW_SINGLE_KINDS).filter(k => (k !== 'crossroads' || ex === 2) && (k !== 'roots' || ex < 2) && (k !== 'workshop' || !(o && o.rescue)));   // while a villager is still caged, the only workshop is the one they're in
    n.kind = n.d === 1 ? 'clearing' : n.d === RW_DEPTHS ? 'guardian' : n.id === rescueAt ? 'workshop' : choose(pool.length ? pool : ['clearing'], before); used[n.kind] = (used[n.kind] || 0) + 1;
    const T = rwShuffle(Object.values(RW_TPL).filter(t => t.kind === n.kind && !(t.single && ex === 2) && n.d >= (t.d0 || 1) && n.d <= (t.d1 || 9)), rand), t = T.length ? T.reduce((x, y) => (usedT[y.id] || 0) < (usedT[x.id] || 0) ? y : x) : null;
    if (t) usedT[t.id] = (usedT[t.id] || 0) + 1; n.tpl = t && !t.classic ? t.id : null; nodes[n.id] = n; }
  // 4. one trapped Fablemon every run, late on (a passage may bypass it): the species suits the depth and the kind of room, picked by weight
  { const c = all.filter(n => RW_RESCUE_DEPTHS.includes(n.d) && n.id !== rescueAt), n = c[int(0, c.length - 1)], sp = n && rwCreaturePick(n.d, n.kind, rand); if (sp) n.creature = { sp, ...(rand() < 1 / FABLED_ODDS ? { fabled: true } : {}) }; }
  // 5. surprises (7 Dec 2026, the developer's ask): a side room is a shrine, a wandering trader or (late on) a cursed shrine; a dead end
  // often hides a treasure chest; and most runs hold one Bloombeast trainer (one Bloombeast in the Rootwood, `team` can hold more later)
  for (const n of all) if (n.shrine) { const r = rand(); n.alc = n.d <= 3 ? (r < .35 ? 'trader' : 'shrine') : (r < .3 ? 'cursed' : r < .55 ? 'trader' : 'shrine'); }
  for (const n of all) if (n.dead && rand() < .65) n.ev = 'treasure';
  { const c = all.filter(n => n.d >= 3 && n.d <= 6 && !n.dead && !n.creature && n.id !== rescueAt && !n.ev && n.kind !== 'workshop'); const pick = rand(), who = int(0, 2), nm = int(0, RW_TRAINER_NAMES.length - 1), spR = rand();   /* one roll, as before, now naming a Rootwood Bloombeast for the room's depth (the developer, 9 Dec 2026: recruiting them speeds up the collection) */
    if (c.length && pick < .8) { const n = c[int(0, c.length - 1)]; n.ev = 'trainer';
      if (rwRegK() === 'hollows') { const L = SH_TRAINER_SP, a = Math.floor(spR * L.length), b0 = (a + 1 + Math.floor(spR * 7919 % 1 * (L.length - 1))) % L.length, b = L[b0] === L[a] ? (b0 + 1) % L.length : b0;   /* the bog's trainers: two Bloombeasts each, from the same roll */
        n.trainer = { who: ['sh_trainer_a', 'sh_trainer_b', 'sh_trainer_c'][who], name: SH_TRAINER_NAMES[nm % SH_TRAINER_NAMES.length], team: [L[a], L[b]] }; }
      else n.trainer = { who: ['trainer_a', 'trainer_b', 'trainer_c'][who], name: RW_TRAINER_NAMES[nm], team: [rwCreaturePick(n.d, n.kind, () => spR) || RW_TRAINER_SP[Math.floor(spR * RW_TRAINER_SP.length)]] }; } }
  if (typeof trialPlan === 'function') trialPlan(all, seed);   /* puzzle rooms, trap gauntlets and field skills' caches (src/trials.js, 17 Dec 2026), from their own random stream */
  return { v: RW_GRAPH_V, start: '1', nodes };
}
// every room can be reached from the first and the guardian can be reached (a passage may lead only to a dead end); passages only go one depth deeper;
// a villager still to be rescued is at depth 6 or 7
function rwGraphCheck(G, tut, rescue) { const N = G && G.nodes, len = tut ? 3 : RW_DEPTHS; if (!N || !N[G.start] || N[G.start].d !== 1) return 'no start';
  const seen = new Set(), walk = id => { if (seen.has(id)) return; seen.add(id); for (const t of N[id].to) if (N[t]) walk(t); }; walk(G.start);
  const memo = {}, ends = id => memo[id] != null ? memo[id] : (memo[id] = N[id].d === len ? true : N[id].to.some(t => ends(t)));
  for (const n of Object.values(N)) { if (!seen.has(n.id)) return 'cut off ' + n.id; if (!RW_KIND_NAME[n.kind]) return 'kind ' + n.id;
    if (n.to.length > 2 || new Set(n.to).size !== n.to.length) return 'exits ' + n.id; for (const t of n.to) if (!N[t] || N[t].d !== n.d + 1) return 'passage ' + n.id;
    if (n.d === len ? n.to.length : !n.dead && !n.to.length) return 'ends ' + n.id; if (n.dead && n.to.length) return 'dead ' + n.id;
    if (!tut && (n.kind === 'guardian') !== (n.d === len)) return 'guardian ' + n.id; if (n.kind === 'crossroads' && n.to.length !== 2) return 'crossroads ' + n.id;
    if (n.tpl && (!RW_TPL[n.tpl] || RW_TPL[n.tpl].kind !== n.kind || (RW_TPL[n.tpl].single && n.to.length === 2))) return 'template ' + n.id; }
  if (!ends(G.start)) return 'no way to the end'; if (!tut && Object.values(N).filter(n => n.d === len).length !== 1) return 'guardians';
  if (!tut && rescue && !Object.values(N).some(n => n.kind === 'workshop' && RW_RESCUE_DEPTHS.includes(n.d))) return 'no rescue';
  { const c = Object.values(N).filter(n => n.creature); if (tut ? c.length : c.length !== 1 || !RW_RESCUE_DEPTHS.includes(c[0].d) || !SPECIES[c[0].creature.sp] || (c[0].kind === 'workshop' && rescue) || !creaturePool().some(q => q.sp === c[0].creature.sp && c[0].d >= q.d0 && c[0].d <= q.d1)) return 'creature'; }
  if (!tut && Object.values(N).some(n => n.kind === 'workshop' && rescue && !RW_RESCUE_DEPTHS.includes(n.d))) return 'early rescue';
  return ''; }
// a known-good plan (one room at each depth, the route the game first shipped with) if a generated one ever fails its checks
function rwGraphSafe(seed, o) { const kinds = ['clearing', 'logs', 'rocky', 'crossroads', 'pond', 'ruins', o && o.rescue ? 'workshop' : 'roots', 'guardian'], nodes = {};
  kinds.forEach((kind, i) => { const d = i + 1; nodes[d] = { id: String(d), d, col: .5, kind: kind === 'crossroads' ? 'clearing' : kind, flav: null, seed: (seed + d * 977) >>> 0, tpl: null, to: d < RW_DEPTHS ? [String(d + 1)] : [], shrine: d === 2 || d === 6, ...(d === 6 ? { creature: { sp: rwCreaturePick(6, 'ruins', mulberry(seed)) } } : {}) }; });
  return { v: RW_GRAPH_V, start: '1', nodes }; }
function rwGraph(seed, o) { const tut = o && o.tut, rescue = o && o.rescue; for (let t = 0; t < 6; t++) { const G = rwGraphMake(seed + t * 7919, o); if (!rwGraphCheck(G, tut, rescue)) return G; } return tut ? rwGraphMake(1, o) : rwGraphSafe(seed, o); }
// the node you're in. A run saved before routes existed gets a plan made for it from its seed.
// Rootwood's villagers (6 Dec 2026): Bram, then Iris and Rowan, each caged in a ruined workshop deep in (one rescue a run), and Abel, the
// Bramble Chief's prisoner, freed by beating it. S.run.cage (new field) is who this run holds, chosen when it starts; rwCaged() in src/game.js decides.
const RW_CAGED_IN_WORKSHOP = ['bram', 'iris', 'rowan'];
// what each says from the cage (shout), on meeting you (met), once free (free), and the quest that starts (quest: the first value of S.vq[id])
const RW_FREE = {
  iris: { quest: 'herbs', shout: ['Is someone there? Please!', 'Careful, they have spears!', "I'm in here, behind the thorns!"],
    met: [["{worried}Oh, thank goodness. A real person!", "I'm Iris. Iris Fenwick. I was the healer in the village, before... all this."], ["{think}They took my satchel of herbs and shut me in here.", "I'd be ever so grateful if you'd open this."]],
    free: [["{happy}Free! You've no idea how good that feels.", "{worried}You came through the Rootgate? Then there's somewhere safe out there?"], ["{happy}Bram's there too? And Hollis? Then that's where I'm going.", "{idea}Find me at Hollis's camp. I'll need herbs to get started again."]] },
  rowan: { quest: 0, shout: ['Hey! Over here!', 'Watch out, they bite!', "Get me out and I'll make it worth your while!"],
    met: [["{laugh}Ha! Knew someone would turn up eventually.", "Rowan Vale. I looked after the village's Bloombeasts, back when there was a village."], ["{worried}The goblins scattered the herd when they took me. Some of them are still out there, caged like I am."]],
    free: [["{happy}That's more like it!", "{think}Hollis has a camp in the valley? I'll head there."], ["{idea}Free any Bloombeasts you find down here, then come and tell me. We'll bring the herd home."]] },
  abel: { quest: 'plans', shout: ['You there! Mind the big one!', "Its hide's thick, but it's slow!", "Beat it and I'll owe you a house!"],
    met: [["{shock}You beat it? You actually beat the Chief!", "{happy}Abel Ashgrove. I built half the houses in that village, and I'll build them again."], ["{think}The old brute kept me to mend its throne. Terrible work, and no proper tools."]],
    free: [["{happy}Fresh air! Well, forest air.", "{worried}The goblins took my building plans when they dragged me down here. They'll be in the old ruins somewhere."], ["{idea}Bring them to me at Hollis's camp, and we'll see about putting this valley back together."]] },
};
function rwCage(R) { if (R.cage === undefined) R.cage = !(S.villagers && S.villagers.bram) ? 'bram' : null; return R.cage && !(S.villagers || {})[R.cage] && ASSETS['npc_' + R.cage] ? R.cage : null; }
function rwNode(R) { if (!R.graph || !R.graph.nodes) { if (R.cage === undefined) R.cage = rwCaged(); R.graph = rwGraph(R.seed, { tut: R.tut, rescue: RW_CAGED_IN_WORKSHOP.includes(rwCage(R)) }); R.node = null; }
  if (!R.node || !R.graph.nodes[R.node]) { const at = Object.values(R.graph.nodes).filter(n => n.d === R.depth); R.node = (at[0] || R.graph.nodes[R.graph.start]).id; }
  R.path = R.path || []; if (!R.path.includes(R.node)) R.path.push(R.node); R.from = R.from || {};
  return R.graph.nodes[R.node]; }
// where this room's state is kept: by the room's own id now there can be several rooms at one depth (the shrine side room adds an 'a')
const rwKey = (R, alcove) => rwNode(R).id + (alcove ? '~a' : '');

// ---------- the run ----------
// run surprises (7 Dec 2026, numbers the developer's to tune): a trainer's Bloombeast's health, attack and defence multipliers (it fights alone);
// the trainer's reward; an elite's twists; the cursed shrine's bargain and its gift; the treasure chest; the trader's stock and prices
const RESCUE_MAX = 10;   /* a rescued or recruited Bloombeast joins at most at this level and is trained up from there (the developer, 11 Dec 2026); a starting value */
const TRAINER_MON = { hp: 2.6, atk: 1.15, def: 1.1 }, TRAINER_PAY = d => (30 + d * 15) * (rwRegK() === 'hollows' ? 2 : 1);
const RW_TWIST = { burn: { name: 'Burning', col: 0xE8862A, say: 'leaves burning ground behind it' }, shield: { name: 'Shielding', col: 0x5BA8E0, say: 'shields the foes around it' }, split: { name: 'Splitting', col: 0x9BC246, say: 'splits in two when beaten' } }, RW_TWISTS = Object.keys(RW_TWIST);
const CURSE = { rooms: 2, hp: 1.4, atk: 1.3, gold: 150 }, SHIELD_R = 70;
const CHEST = { gold: d => (rwRegK() === 'hollows' ? 120 + d * 25 : 40 + d * 15), uncommon: .25 };   /* the Hollows: 120 + 25 a room (the loot plan) */
const rwStone = (bias = 0) => runeId(rwRegK() === 'hollows' && Math.random() < bias ? 'Tide' : EL.order[Math.floor(Math.random() * EL.order.length)], 0);   /* the Hollows lean to Tide */
const TRADER = [['veg_biscuit', 240, 2], ['jacket_potato', 220, 2], ['kibble', 70, 3], ['seed_glowroot', 160, 1], ['iron_ore', 60, 3], ['rune', 450, 1]];
const aOrAn = w => (/^[AEIOU]/i.test(w) ? 'an ' : 'a ') + w;
function rwSay(kind, sc, f, prev) { const L = (rwRegK() === 'hollows' ? SH_TRAINER_SAY : RW_TRAINER_SAY)[kind]; if (!L) return ''; const t = L[Math.floor(Math.random() * L.length)], nm = w => w && SPECIES[w.sp] ? SPECIES[w.sp].name : 'Bloombeast';
  return t.replace('{mon}', S.mon.name || 'Bloombeast').replace('{foe}', f ? nm(f) : (sc.trainer && SPECIES[sc.trainer.team[0]] ? SPECIES[sc.trainer.team[0]].name : 'Bloombeast')).replace('{prev}', nm(prev)); }
function rwStart(reg, chal) {   /* chal: today's challenge (src/fun.js): a fixed seed and a twist */
  S.run = { seed: chal ? chal.seed : Math.floor(Math.random() * 1e9), depth: 1, flav: {}, rooms: {}, got: {}, gold0: S.gold, xp0: S.hero.xp, lv0: S.hero.lv, kills: 0, shrines: {}, time0: S.time };   /* time0 (new field): the clock when you left */
  // the first trip (new opening, 4 Dec 2026): three gentle rooms straight to Bram, no side paths, home as soon as he's free
  if (S.intro === 'gate' && !(S.villagers && S.villagers.bram) && reg !== 'hollows') S.run.tut = 1;
  if (!S.run.tut && !chal && S.diff && S.diff !== 'normal' && diffOpen(S.diff)) { S.run.diff = S.diff; setTimeout(() => toast(`${DIFF[S.diff].name}: ${DIFF[S.diff].say}`, 3200), 900); }   /* Hard or Nightmare (11 Dec 2026; S.run.diff, new field) */
  if (S.fed && FED[S.fed] && !S.run.tut && S.day - (S.fedDay || 0) <= 1) { const f = S.run.fed = S.fed; setTimeout(() => toast(`Well Fed (${ITEMS[f].name}): ${fedSay(f)}.`, 2600), 1400); }   /* a meal at home before you go (FED, 10 Dec 2026) */
  if (!S.run.tut) S.fed = null;
  if (chal && !S.run.tut) { S.run.chal = { day: chal.day, tw: chal.tw }; setTimeout(() => toast(`Today's challenge: ${chal.name}. ${chal.say}`, 3000), 1600); }
  if (reg === 'hollows') S.run.reg = 'hollows';   /* the region (new field, 10 Dec 2026): only the swamp preview sets it; its rooms are the Rootwood's, dressed as the swamp */
  S.run.cage = reg === 'hollows' ? shCaged() : rwCaged(); S.run.graph = rwGraph(S.run.seed, { tut: S.run.tut, rescue: RW_CAGED_IN_WORKSHOP.includes(rwCage(S.run)) }); S.run.node = S.run.graph.start; S.run.path = [S.run.node]; S.run.from = {}; if (reg === 'hollows') shFindPlan(S.run);   // shFindPlan: where this run hides a story find (src/hollows.js); new fields: the planned web of rooms, where you are, the rooms you've found, and which room you entered each one from
  S.run.relicRun = true;
  rwDiscoveries(S.run);
  if(window.scene?.scene?.key==='farm') bloomBurst(scene,ROOTGATE.door[0]*T+8,ROOTGATE.door[1]*T,0xb9ffe6,'crown',18);
  save(); fadeThen(() => { window._rwArrive = 'start'; rwScene(); });
}
function rwScene() { if (!game.scene.getScene('rootwood')) game.scene.add('rootwood', Expedition); scene.scene.start('rootwood'); }
// a run gives about a fifth fewer resources (9 Dec 2026, the developer: "a bit too many resources on runs reduce that by about 20% across the
// whole run"). Each kind of thing keeps a running fifth in S.run.cut (new field) and whole ones come off the next gains of it, so over
// a run it comes to RUN_CUT without a random roll (a lone drop is sometimes the one that goes). Not weapons, armour, Runestones, seeds or quest items; not the first trip.
const RUN_CUT = .2, rwCutOk = id => { const it = ITEMS[id]; return it && it.stack > 1 && !it.weapon && !it.armour && !it.mxp && !it.egg && !id.startsWith('rune_') && !id.startsWith('seed_') && !/_seed$|^rw_plans$/.test(id); };
function rwCut(id, n) { const R = S.run; if (!R || R.tut || !rwCutOk(id)) return n; const C = R.cut = R.cut || {}; C[id] = (C[id] || 0) + n * RUN_CUT;
  const k = Math.min(Math.floor(C[id]), n); if (k > 0) C[id] -= k; return n - k; }
function rwGain(id, n) { if (!ITEMS[id] || n <= 0) return 0; n = rwCut(id, n); const left = addItem(id, n) || 0, got = n - left; if (got && FOUND[id]) hint('found'); if (got && FOUND[id] && /epic|legend/.test(FOUND[id].r)) stat('epic'); if (S.run && got) S.run.got[id] = (S.run.got[id] || 0) + got; return got; }
function rwSummary(kind, relic = '') {
  const R = S.run, got = Object.entries(R.got).filter(([, n]) => n > 0), gold = Math.max(0, S.gold - R.gold0);
  const head = { victory: 'Region cleared!', extract: 'Back in the valley', defeat: 'Knocked out in Rootwood' }[kind];
  const lead = R.tut && R.rescued ? { extract: 'You came home through the Rootgate, and Bram came with you.' }[kind] || '' : { victory: `You beat ${EN[rwR().boss].name} and came home through the Rootgate.`, extract: `You came home from depth ${R.depth} of ${RW_DEPTHS}.`, defeat: `You woke up at home. You kept half of what you'd gathered (rounded up) and half the gold you'd earned, plus your gear and XP.${R.tut ? ' Step into the Rootgate again when you\'re ready.' : ''}` }[kind];
  const list = got.length ? got.map(([id, n]) => `<span class="rwi"><img src="${ASSETS[itemIcon(id)]}">${n} ${itemName(id)}</span>`).join('') : '<i>Nothing gathered this time.</i>';
  return `<h2>${head}</h2>${relic}<p>${lead}</p><p style="font-size:13px">Foes beaten: <b>${R.kills}</b> · Gold: <b>+${gold}g</b>${R.rescued ? ` · Rescued: <b>${VILLAGER[R.rescued === 1 ? 'bram' : R.rescued].split(' ')[0]}</b>` : ''}${(R.freed || []).length ? ` · Bloombeasts freed: <b>${R.freed.map(f => f.name).join(', ')}</b>` : ''}</p><div class="rwlist">${list}</div>`;
}
// end the run: 'victory' or 'extract' keep everything; 'defeat' keeps half the gathered things; 'lost' = the page closed mid-run
const RUN_HOME = 18 * 60, RUN_HOURS = 4;
function rwEnd(kind) {
  const R = S.run; if (!R) return; if (kind !== 'defeat') stat('runs');
  if (kind === 'defeat') { for (const [id, n] of Object.entries(R.got)) { const lose = Math.floor(n / 2); if (lose) { invRemove(id, lose); R.got[id] = n - lose; } }
    const won = S.gold - (R.gold0 || 0); if (won > 1) S.gold -= Math.floor(won / 2); }   /* a knock-out costs half the gold earned on the run too (7 Dec 2026 audit) */
  // a run takes your day (7 Dec 2026 audit, the developer's yes): the valley's clock still stands still while you're away, but you come home
  // at 6 pm, or RUN_HOURS later than you left if that's later (never past 1:30 am). Not on the first trip, which is part of the opening.
  if (!R.tut && kind !== 'lost') S.time = Math.min(25 * 60 + 30, Math.max(RUN_HOME, (R.time0 != null ? R.time0 : S.time) + RUN_HOURS * 60));
  const html = kind === 'lost' ? null : rwSummary(kind,kind === 'victory' ? relicVictory(R) : ''); S.run = null; S.hero.hp = Math.min(S.hero.hp, heroMax()); save();   /* a Well Fed health bonus ends with the run */
  return html;
}
function rwShowSummary(html) { if (html) modal(html + closeBtn, () => { $('mClose').onclick = closeModal; }); }
function rwGoHome(kind) {
  const sc = scene; if (sc.going || !S.run) return; sc.going = true;   /* once: a second tap or a stale button can't end the run twice */ if (kind === 'defeat') SND.jingle('defeat'); closeModal();
  fadeThen(() => { const html = rwEnd(kind); window._rwHtml = html; sc.going = false; rwHud(false);
    if (kind === 'defeat') { window._spawn = 'bed'; sc.scene.start('house'); } else { window._spawn = 'rootgate'; sc.scene.start('farm'); } },
    () => { rwShowSummary(window._rwHtml); window._rwHtml = null; });
}
function rwHud(on, sc) {
  const q = $('quest'); if (!q) return; document.body.classList.toggle('exped', !!on);
  if (!on) { $('boss').style.display = 'none'; if (q.dataset.rw) { q.dataset.rw = ''; q.style.display = 'none'; } if (window.scene) scene.facing = false; useBtn(); return; }
  const R = S.run, room = sc.room, left = sc.wilds.filter(w => w.hp > 0 && w.en && !w.en.ambient).length;
  const cb = sc.bram, caged = cb && !cb.free && cb.who !== 'bram' ? VILLAGER[cb.who].split(' ')[0] : '';
  const goal = sc.discovery ? discoveryHint(sc) : caged && (sc.cleared || sc.won) ? (cb.met ? `Free ${caged}` : 'Someone is in the cage') : room.kind === 'alcove' ? ({ trader: 'A wandering trader', cursed: 'A cursed shrine' }[room.alc] || 'A quiet shrine') : sc.trainer && !sc.cleared ? (sc.sealed ? `Beat ${sc.trainer.name}'s Bloombeast` : `${sc.trainer.name} wants to battle`) : sc.chest && sc.cleared && !sc.chest.open ? 'Open the treasure chest' : room.kind === 'guardian' ? (sc.won ? 'Step into the light to go home' : `Defeat ${EN[rwR().boss].name}`) : sc.cleared ? (sc.crit && !sc.crit.free ? 'Free the trapped Bloombeast' : room.dead ? 'A dead end: head back' : 'Find the way on') : room.creature && !room.creature.done ? 'Beat the captors' : sc.sealed ? 'Defeat every foe' : rwSwamp() ? 'Explore the swamp' : 'Explore the forest';
  q.dataset.rw = 1; q.style.display = 'block';
  { const tot = R.tut ? 3 : RW_DEPTHS; $('rwR').textContent = rwSwamp() ? 'SUNKEN HOLLOWS' : 'ROOTWOOD'; $('rwD').textContent = `Room ${R.depth} / ${tot}`;   /* the clock's place on a run: region, room, a pip per room */
    $('rwP').innerHTML = Array.from({ length: tot }, (_, i) => `<i class="${i + 1 < R.depth ? 'on' : i + 1 === R.depth ? 'here' : ''}"></i>`).join(''); }
  if (R.tut) { const b = sc.bram, tip = sc.cleared ? (room.rescue ? (b && b.free ? 'Bram is free!' : b && b.met ? 'Face the cage and press the button to open it' : 'Face the cage and press the button') : 'Go on through the gap to the north')
      : ['Tap to swing or hold and release for a heavy hit', 'Tap dodge to roll clear', "Someone's shouting from a cage!"][Math.min(2, R.depth - 1)];
    q.innerHTML = `<b>${sc.cleared ? (room.rescue ? (b && b.met && !b.free ? 'Free Bram' : 'The voice is coming from the cage') : 'Room clear') : room.rescue ? 'Defeat the goblins' : 'Defeat every foe'}</b>${left && !sc.cleared ? `<small>• Foes left: ${left}</small>` : ''}<small>• ${tip}</small>`; return; }
  q.innerHTML = `<b>${goal}</b>${left && !sc.cleared ? `<small>• Foes left: ${left}</small>` : ''}${sc.cleared && room.extract ? '<small class="ok">• An extraction stone can take you home</small>' : ''}`;
}

// ---------- room generation ----------
// tiles: grid[y][x] = 0 open, 1 forest wall (trees), 2 water, 3 blocked by a prop; ter[y][x] = 1 path, 2 water
// A room is built from its route node. If the node names a template (src/rooms.js) the room takes its shape, landmarks and sockets from that data;
// the result is checked (rwValid) and, after a few tries, falls back to the classic generator for that kind of room, which is known to be good.
function rwRoom(R, depth, alcove) { const N = rwNode(R), tpl = !alcove && N.tpl && RW_TPL[N.tpl] ? RW_TPL[N.tpl] : null;
  if (tpl) for (let t = 0; t < 4; t++) { const room = rwBuild(R, depth, alcove, tpl, t), bad = rwValid(room); if (!bad) return room; (window._rwBad = window._rwBad || []).push([N.seed, tpl.id, t, bad]); }
  return rwBuild(R, depth, alcove, null, 0); }
// can you walk from the way in to every way out, foe, resource, waystone and cage? is there room to fight?
function rwValid(room) { const w = room.w, h = room.h, G = room.grid, seen = new Set(), q = [], inG = room.gaps.find(g => g.role === 'in' || g.role === 'back'); if (!inG) return 'no way in';
  for (const [x, y] of inG.tiles) if (!G[y][x]) { q.push([x, y]); seen.add(x + ',' + y); }
  while (q.length) { const [x, y] = q.pop(); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + i, b = y + j, k = a + ',' + b; if (a < 0 || b < 0 || a >= w || b >= h || seen.has(k) || G[b][a]) continue; seen.add(k); q.push([a, b]); } }
  const near = (x, y) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => seen.has((Math.round(x) + i) + ',' + (Math.round(y) + j)));
  for (const g of room.gaps) if (!g.tiles.some(([x, y]) => seen.has(x + ',' + y))) return 'way ' + g.role + ' cut off';
  for (const s of room.spawns) if (!seen.has(Math.round(s.x) + ',' + Math.round(s.y)) && !near(s.x, s.y)) return 'foe cut off';
  for (const nd of room.nodes) if (!near(nd.x, nd.y)) return 'resource cut off';
  for (const k of ['extract', 'rescue']) if (room[k] && !near(room[k][0], room[k][1])) return k + ' cut off';
  if (room.creature && !near(room.creature.x, room.creature.y)) return 'creature cut off';
  if (room.kind !== 'alcove' && seen.size < 110) return 'too small (' + seen.size + ')';
  // room to dodge: most of the floor must have open floor on at least three sides
  let roomy = 0; for (const k of seen) { const [x, y] = k.split(',').map(Number); if ([[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([i, j]) => seen.has((x + i) + ',' + (y + j))).length >= 3) roomy++; }
  return roomy < seen.size * .6 ? 'too cramped' : ''; }
function rwBuild(R, depth, alcove, tpl, salt) {
  const N = rwNode(R), kind = alcove ? 'alcove' : N.kind, nz = (N.seed + salt * 131) % 997;   // nz: this room's own patch of the noise, so its edges and paths differ from run to run
  const n = kind === 'guardian' ? 28 : kind === 'alcove' ? 16 : 24, w = tpl ? tpl.w : kind === 'trap' ? 16 : n, h = tpl ? tpl.h : kind === 'trap' ? 34 : n, c = w / 2, rand = mulberry((N.seed + (alcove ? 31 : 0) + salt * 7717) >>> 0), pick = a => a[Math.floor(rand() * a.length)];
  const room = { kind, w, h, depth, alcove, node: N.id, tpl: tpl ? tpl.id : null, grid: [], ter: [], props: [], nodes: [], spawns: [], gaps: [], exits: [], flav: alcove ? null : N.flav, rand };
  for (let y = 0; y < h; y++) { room.grid.push(new Array(w).fill(0)); room.ter.push(new Array(w).fill(0)); }
  const G = room.grid, inb = (x, y) => x >= 0 && y >= 0 && x < w && y < h, K = tpl ? 'tpl' : kind;
  // a template may be mirrored left to right: mx() for a single tile, mw() for the left edge of something `len` tiles wide
  // the ways in and on sit on the side the run map draws them (17 Dec 2026, the developer: "the exits for each room don't coincide with where they
  // lead on the map so it's confusing"): a single way on leans towards the room it leads to, the way in towards the room(s) it comes from
  const GN = R.graph && R.graph.nodes, lean = cols => { if (alcove || !cols.length) return 0; const s = cols.map(q => Math.abs(q - N.col) < .15 ? 0 : Math.sign(q - N.col));
      return s.every(v => v === s[0]) ? s[0] : 0; },
    sideAt = (l, mid) => { const e = kind === 'roots' ? 7 : 4; return l < 0 ? Math.min(e, mid) : l > 0 ? Math.max(w - 4 - e, mid) : mid; };   /* roots rooms: just inside their thick walls */
  const leanOut = GN && N.to.length === 1 ? lean([GN[N.to[0]].col]) : 0, leanIn = GN ? lean(Object.values(GN).filter(q => q.to.includes(N.id)).map(q => q.col)) : 0;
  // a template's own ways in and on are mirrored, when it may be, so they lean the same way (the coin is still tossed, so nothing else moves)
  let flip = !!tpl && !tpl.noflip && rand() < .5;
  if (tpl && !tpl.noflip && (tpl.out != null || tpl.in != null)) { const want = tpl.out != null && leanOut ? [tpl.out, leanOut] : tpl.in != null && leanIn ? [tpl.in, leanIn] : null;
    if (want && want[0] + 2 !== w / 2) flip = (want[0] + 2 < w / 2) === (want[1] > 0); }
  const mx = x => flip ? w - 1 - x : x, mw = (x, len) => flip ? w - x - len : x;

  const inside = (shapes, x, y) => (shapes || []).some(q => q[0] === 'e' ? ((x - q[1]) / q[3]) ** 2 + ((y - q[2]) / q[4]) ** 2 + (VG.fbm(x / 2.3 + nz, y / 2.3 + nz) - .5) * .5 < 1 : x >= q[1] && x < q[1] + q[3] && y >= q[2] && y < q[2] + q[4]);
  const cage = tpl && tpl.cage ? [mx(tpl.cage[0]), tpl.cage[1]] : [c, 7], stone = tpl && tpl.stone ? [mx(tpl.stone[0]), tpl.stone[1]] : [c + 3, 4];
  // the forest wall: three tiles deep, bulging in and out with the noise
  const thick = kind === 'roots' ? 6 : 3;
  if (tpl) { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = Math.min(x, y, w - 1 - x, h - 1 - y), X = mx(x);
      G[y][x] = d < 3 || !inside(tpl.floor, X, y) || inside(tpl.wall, X, y) ? 1 : 0;
      if (!G[y][x] && inside(tpl.water, X, y)) { G[y][x] = 2; room.ter[y][x] = 2; room.pond = [x, y]; } }
    for (const [x0, y0] of [...(kind === 'workshop' ? [cage] : []), ...(RW_EXTRACT.includes(depth) ? [stone] : [])]) for (let j = -1; j <= 2; j++) for (let i = -1; i <= 1; i++) { const x = x0 + i, y = y0 + j; if (inb(x, y) && Math.min(x, y, w - 1 - x, h - 1 - y) >= 3) { G[y][x] = 0; room.ter[y][x] = 0; } } }
  else for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = Math.min(x, y, w - 1 - x, h - 1 - y), side = kind === 'roots' ? Math.min(x, w - 1 - x) : 99;
    const bulge = VG.fbm(x / 3.1 + depth * 7 + nz, y / 3.1 + nz) > .62 ? 1 : 0;
    if (d < 3 + bulge || side < thick + bulge) G[y][x] = 1; }
  // gaps: the way in, the way(s) on, and the side door to a shrine alcove
  const gap = (dir, at, role) => { const g = { dir, at, role, tiles: [] };
    for (let i = 0; i < 4; i++) for (let k = 0; k < (kind === 'roots' && (dir === 'e' || dir === 'w') ? 7 : 4); k++) {
      const x = dir === 'n' || dir === 's' ? at + i : dir === 'e' ? w - 1 - k : k, y = dir === 'e' || dir === 'w' ? at + i : dir === 'n' ? k : h - 1 - k;
      G[y][x] = 0; g.tiles.push([x, y]); }
    room.gaps.push(g); return g; };
  // where the ways in and out sit: a template can move them (and they mirror with it)
  const T0 = tpl || {}, gIn = T0.in != null ? mw(T0.in, 4) : sideAt(leanIn, c - 2), gOut = T0.out != null ? mw(T0.out, 4) : sideAt(leanOut, c - 2), gOuts = (T0.outs || [4, w - 8]).map(a => mw(a, 4)).sort((a, b) => a - b), gSide = T0.side != null ? T0.side : h / 2 - 2;
  if (alcove) gap('w', c - 2, 'back');
  else {
    gap('s', gIn, 'in');
    if (kind !== 'guardian') { const to = N.to.map(id => R.graph.nodes[id]);   // each way on leads to a named room; a branch shows what kind of place it is
      if (to.length === 2) { room.exits.push(gap('n', gOuts[0], 'out'), gap('n', gOuts[1], 'out')); room.exits.forEach((g, i) => { g.to = to[i].id; }); }   // nothing says where a passage goes
      else if (to.length === 1) { const g = gap('n', gOut, 'out'); g.to = to[0].id; room.exits.push(g); } }
    room.dead = !!N.dead;
    if ((R.graph.v >= 3 ? N.shrine : RW_SHRINE.includes(depth)) && !R.tut) room.side = gap('e', gSide, 'side');
  }
  // the path from the way in to every way out, wobbling through the clearing
  // In a template room the path also cuts through whatever is in its way (trees, or water as a causeway), so every way out can always be walked to.
  const path = (x0, y0, x1, y1, pw = 1) => { const steps = Math.abs(y1 - y0) + Math.abs(x1 - x0) + 8, amp = tpl ? Math.min(10, (Math.min(w, h) - 10) * .7) : 10;
    for (let i = 0; i <= steps; i++) { const t = i / steps, wob = Math.sin(t * Math.PI) * (VG.fbm(depth * 3 + t * 2.3 + nz, 5) - .5) * amp;
      const x = Math.round(x0 + (x1 - x0) * t + (y0 !== y1 ? wob : 0)), y = Math.round(y0 + (y1 - y0) * t + (y0 === y1 ? wob : 0));
      if (tpl) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) { const a = x + k, b = y + j; if (inb(a, b) && Math.min(a, b, w - 1 - a, h - 1 - b) >= 3 && G[b][a]) { if (G[b][a] === 2) { room.ter[b][a] = 1; (room.cause = room.cause || {})[a + ',' + b] = 1; } G[b][a] = 0; } }
      for (let j = -1; j < pw; j++) for (let k = -1; k < pw; k++) if (inb(x + k, y + j) && G[y + j][x + k] !== 2) room.ter[y + j][x + k] = 1; } };
  const mid = tpl && tpl.hub ? [mx(tpl.hub[0]), tpl.hub[1]] : [c - 1, h / 2 - 1], vias = (T0.via || []).map(([x, y]) => [mx(x), y]);
  for (const g of room.gaps) { const [gx, gy] = g.dir === 'n' ? [g.at + 1, 0] : g.dir === 's' ? [g.at + 1, h - 1] : g.dir === 'e' ? [w - 1, g.at + 1] : [0, g.at + 1];
    // a winding room names points the path goes through; each door joins the nearest one, and they join up in order to the hub
    const v = vias.length ? vias.reduce((a, b) => Math.hypot(b[0] - gx, b[1] - gy) < Math.hypot(a[0] - gx, a[1] - gy) ? b : a) : null;
    if (v && Math.hypot(v[0] - gx, v[1] - gy) < Math.hypot(mid[0] - gx, mid[1] - gy)) path(gx, gy, v[0], v[1]); else path(gx, gy, mid[0], mid[1]); }
  for (const v of vias) path(v[0], v[1], mid[0], mid[1]);
  if (tpl && RW_EXTRACT.includes(depth) && !alcove && !R.tut) path(stone[0] - 1, stone[1] + 1, mid[0], mid[1]);   // the waystone is always joined to the middle of the room
  // keep doorways, paths and the arrival pocket free of props
  const keep = new Set(); const nearGap = (x, y, r) => room.gaps.some(g => g.tiles.some(([a, b]) => Math.abs(a - x) <= r && Math.abs(b - y) <= r));
  const free = (x, y, r = 0) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const a = x + i, b = y + j; if (!inb(a, b) || G[b][a] || room.ter[b][a] || keep.has(a + ',' + b)) return false; } return !nearGap(x, y, 3); };
  const reserve = (x0, y0, r) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) keep.add((x0 + i) + ',' + (y0 + j)); };
  if (kind === 'workshop') reserve(cage[0], cage[1], 2); if (RW_EXTRACT.includes(depth) && !alcove) reserve(stone[0], stone[1], 1); reserve(gIn + 1, h - 4, 2);
  const block = (x, y, bw = 1, bh = 1) => { for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) if (inb(x + i, y - j)) G[y - j][x + i] = 3; };
  const prop = (k, x, y, o = {}) => { room.props.push({ k, x, y, ...o }); };   // x, y in pixels (bottom centre)
  const spot = (r = 0, tries = 80) => { for (let t = 0; t < tries; t++) { const x = 4 + Math.floor(rand() * (w - 8)), y = 4 + Math.floor(rand() * (h - 8)); if (free(x, y, r)) return [x, y]; } return null; };
  // ---- a template's own landmarks: [what, x, y, length]. Anything that would sit on a path or a doorway is left out. ----
  if (tpl) { const clear = (x, y, len, tall = 1) => { for (let j = 0; j < tall; j++) for (let i = 0; i < len; i++) if (!free(x + i, y - j)) return false; return true; };
    for (const [what, x0, y, L0] of tpl.feat || []) { const len = { log: L0 || 3, boulder: 2, wall: 4, forge: 2, anvil: 2 }[what] || 1, x = mw(x0, len);
      if (what === 'stones') { if (free(x, y)) prop(pick(['rw_stones_a', 'rw_stones_b', 'rw_stones_c', 'site_rocks', 'site_pebbles']), (x + .5) * T, (y + 1) * T - 2, { flat: 1 }); continue; }
      if (!clear(x, y, len, what === 'forge' ? 2 : 1)) continue;
      if (what === 'log') { block(x, y, len); prop('rw_log' + { 3: 0, 4: 1, 2: 2 }[len], (x + len / 2) * T + 1, (y + 1) * T - 1); if (rand() < .6) prop('dc_mush_big', (x + .3) * T, (y + 1) * T - 12, { d: 1 }); }
      else if (what === 'boulder') { block(x, y, 2); prop(pick(['rw_boulder_a', 'rw_boulder_b', 'rw_boulder_g', 'rw_boulder_h', 'rw_rock_e', 'rw_rock_f']), (x + 1) * T, (y + 1) * T); }
      else if (what === 'wall') { block(x, y, 4); prop('site_wall_l', x * T - 5, (y + 1) * T, { ox: 0 }); prop('site_wall_r', x * T + 32, (y + 1) * T, { ox: 0 }); if (rand() < .7) prop(rand() < .5 ? 'site_vine' : 'site_vine_flower', x * T + 2 + Math.floor(rand() * 40), (y + 1) * T + 6, { ox: 0, d: 1 }); }
      else if (what === 'lantern') { block(x, y); prop(rand() < .5 ? 'site_lantern_l' : 'site_lantern_r', (x + .5) * T, (y + 1) * T, { glow: [0xFFC878, 26, -21] }); }
      else if (what === 'forge') { block(x, y, 2, 2); prop('o_forge', (x + 1) * T, (y + 1) * T); }
      else if (what === 'anvil') { block(x, y, 2); prop('o_anvil', (x + 1) * T, (y + 1) * T); }
      else if (what === 'sign') { block(x, y); prop('o_signpost', (x + .5) * T, (y + 1) * T); }
      else if (what === 'crystal') { block(x, y); prop(pick(['rw_crystal_a', 'rw_crystal_b', 'rw_crystal_c']), (x + .5) * T, (y + 1) * T, { glow: [0x5BC9D2, 16, -10] }); }
      else if (what === 'rune') { block(x, y); prop('site_runestone_small', (x + .5) * T, (y + 1) * T, { glow: [0xB07BE0, 14, -12] }); } } }
  // ---- the classic layouts (rooms without a template) ----
  if (K === 'pond') { const px = c + (rand() < .5 ? -4 : 3), py = c - 2;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (((x - px) / 3.6) ** 2 + ((y - py) / 2.7) ** 2 + (VG.fbm(x / 2, y / 2) - .5) * .5 < 1 && !G[y][x]) { G[y][x] = 2; room.ter[y][x] = 2; }
    room.pond = [px, py]; }
  if (K === 'logs') for (let i = 0; i < 4; i++) { const L = [3, 4, 2][i % 3], s = spot(1); if (!s || !free(s[0] + L - 1, s[1], 1)) continue; block(s[0], s[1], L);
    prop('rw_log' + [0, 1, 2][i % 3], (s[0] + L / 2) * T + 1, (s[1] + 1) * T - 1); if (rand() < .6) prop('dc_mush_big', (s[0] + .3) * T, (s[1] + 1) * T - 12, { d: 1 }); }
  if (K === 'rocky') for (let i = 0; i < 6; i++) { const s = spot(1); if (!s) continue; block(s[0], s[1], 2, 1); prop(pick(['rw_boulder_a', 'rw_boulder_b', 'rw_boulder_g', 'rw_boulder_h', 'rw_rock_e', 'rw_rock_f']), (s[0] + 1) * T, (s[1] + 1) * T); }
  if (K === 'workshop' || K === 'ruins' || K === 'guardian') {   // broken walls of an old building
    const walls = K === 'guardian' ? [[c - 8, 5], [c + 3, 5], [c - 8, n - 9], [c + 3, n - 9]] : K === 'workshop' ? [[c - 7, 6], [c + 2, 6], [c - 7, 14]] : [[5, 7], [n - 10, 7], [c - 2, 15]];
    for (const [x, y] of walls) { if (!free(x, y) && !free(x + 3, y)) continue; block(x, y, 4); prop('site_wall_l', x * T - 5, (y + 1) * T, { ox: 0 }); prop('site_wall_r', x * T + 32, (y + 1) * T, { ox: 0 });
      if (rand() < .7) prop(rand() < .5 ? 'site_vine' : 'site_vine_flower', x * T + 2 + Math.floor(rand() * 40), (y + 1) * T + 6, { ox: 0, d: 1 }); }
    for (let i = 0; i < (kind === 'ruins' ? 4 : 2); i++) { const s = spot(1); if (!s) continue; block(s[0], s[1]); prop(rand() < .5 ? 'site_lantern_l' : 'site_lantern_r', (s[0] + .5) * T, (s[1] + 1) * T, { glow: [0xFFC878, 26, -21] }); }
    for (let i = 0; i < 5; i++) { const s = spot(); if (s) prop(pick(['rw_stones_a', 'rw_stones_b', 'rw_stones_c', 'site_rocks', 'site_pebbles']), (s[0] + .5) * T, (s[1] + 1) * T - 2, { flat: 1 }); }
  }
  if (K === 'workshop') { const s = [c + 5, 9]; if (inb(s[0], s[1])) { block(s[0], s[1], 2); prop('o_anvil', (s[0] + 1) * T, (s[1] + 1) * T); }
    const f = [c - 6, 10]; block(f[0], f[1], 2, 2); prop('o_forge', (f[0] + 1) * T, (f[1] + 1) * T); }
  if (K === 'crossroads') { block(c + 2, c - 3); prop('o_signpost', (c + 2.5) * T, (c - 2) * T); }
  if (K === 'alcove' && N.alc === 'trader') { room.trader = [c, c - 1]; block(c, c - 1); block(c + 1, c - 1, 2); prop('camp_worktable', (c + 2) * T, c * T); prop('camp_barrel', (c - 1.5) * T, c * T - 4); room.alc = 'trader'; }   /* the wandering trader and their stall */
  else if (K === 'alcove') { const cur = N.alc === 'cursed'; block(c - 1, c - 1, 2, 2); prop('site_runestone_big', c * T, c * T, { glow: cur ? [0xB07BE0, 34, -16] : [0x9BE8E0, 30, -16], shrine: 1, tint: cur ? 0xB993E8 : 0 });
    room.shrine = [c - 1, c - 1, 2, 2]; room.alc = cur ? 'cursed' : 'shrine';
    for (const [x, y] of [[c - 4, c - 3], [c + 3, c - 3]]) { block(x, y); prop(x < c ? 'site_lantern_l' : 'site_lantern_r', (x + .5) * T, (y + 1) * T, { glow: [0xFFC878, 26, -21] }); }
    for (const [k, x, y] of [['rw_crystal_a', c - 5, c + 2], ['rw_crystal_b', c + 4, c + 3], ['rw_crystal_c', c - 3, c + 4]]) { block(x, y); prop(k, (x + .5) * T, (y + 1) * T, { glow: [0x5BC9D2, 16, -10] }); }
    for (const [k, x, y] of [['site_flowers_pink', c - 2, c + 2], ['site_flowers_white', c + 1, c + 2], ['site_bush_pink', c - 6, c - 1], ['site_bush_white', c + 5, c - 1], ['site_flowers_pink_big', c + 2, c - 4], ['site_fern', c - 3, c - 5]]) prop(k, (x + .5) * T, (y + 1) * T - 1);
    for (let i = 0; i < 12; i++) prop(rand() < .5 ? 'site_petals' : 'site_petals_b', (c - 4 + rand() * 8) * T, (c - 2 + rand() * 6) * T, { flat: 1, flip: rand() < .5 }); }
  if (K === 'guardian') { for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, x = Math.round(c + Math.cos(a) * 9), y = Math.round(c + Math.sin(a) * 8); if (free(x, y)) { block(x, y); prop(i % 2 ? 'site_runestone_small' : 'rw_crystal_b', (x + .5) * T, (y + 1) * T, { glow: [i % 2 ? 0xB07BE0 : 0x5BC9D2, 14, -12] }); } } }
  if (kind === 'puzzle' || kind === 'trap') trialLayout(room, { G, w, h, c, rand, depth, N, R, keep, nearGap });   /* src/trials.js */
  else if (N.field && !alcove && !R.tut && kind !== 'guardian') fieldLayout(room, { G, w, h, c, rand: mulberry((N.seed ^ 0xF1E1D) >>> 0), depth, N, R, keep, nearGap });   /* a field skill's hidden cache, from its own random stream */
  // a trapped Fablemon: a clear spot away from the doors (worked out whether or not it's been freed, so the room never changes)
  if (N.creature && !alcove) { const q = spot(2) || spot(1) || spot(0); if (q) { room.creature = { x: q[0], y: q[1], sp: N.creature.sp, fabled: !!N.creature.fabled, done: !!N.creature.done }; reserve(q[0], q[1], 1); G[q[1]][q[0]] = 3; } }
  // inner trees and undergrowth: the forest's edge isn't a straight line
  for (let y = 3; y < h - 3; y++) for (let x = 3; x < w - 3; x++) { if (!free(x, y)) continue; const nearWall = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => G[y + j][x + i] === 1);
    if (nearWall && rand() < (kind === 'alcove' ? .5 : .32)) { block(x, y); prop(pick(['rw_bush_g0', 'rw_bush_g1', 'rw_bush_g3', 'rw_bush_g4', 'rw_bush_l0', 'rw_bush_l1', 'rw_bush_g2', ...(depth > 4 ? ['rw_bush_o0', 'rw_bush_o1'] : [])]), (x + .5) * T, (y + 1) * T + 1, { bush: 1 }); } }
  const trees = kind === 'guardian' ? ['rw_oak_dead', 'rw_tall_dead', 'rw_pine_dead', 'rw_oak_dead_s', 'rw_pine_dark'] : depth >= 6 ? ['rw_pine_dark', 'rw_tall_g', 'rw_oak_g', 'rw_pine', 'rw_oak_o', 'rw_tall_b', 'rw_oak_dead_s', 'rw_pine_dark_s']
    : ['rw_oak_g', 'rw_oak_g', 'rw_oak_g_s', 'rw_pine', 'rw_pine_s', 'rw_tall_g', 'rw_oak_y', 'rw_oak_y_s', 'rw_pine_b', 'rw_pine_c', ...(depth >= 3 ? ['rw_oak_o_s', 'rw_tall_y'] : [])];
  const vip = [...(kind === 'workshop' ? [cage] : []), ...(RW_EXTRACT.includes(depth) && !alcove ? [stone] : [])];
  const hides = (x, y) => vip.some(([a, b]) => Math.abs(x - a) <= 3 && y > b && y - b <= 6);
  if (kind !== 'alcove' && kind !== 'guardian') for (let i = 0; i < 3; i++) { const s = spot(2); if (!s || hides(s[0], s[1])) continue; block(s[0], s[1]); prop(pick(['rw_oak_g_s', 'rw_pine_s', 'rw_oak_y_s']), (s[0] + .5) * T, (s[1] + 1) * T + 2, { tall: 1 }); }
  // the wall of trees: candidate spots on the forest tiles (rwDress picks trees that won't hide the clearing)
  room.treeKinds = trees; room.wallSpots = [];
  for (let y = -3; y < h + 3; y++) for (let x = -3; x < w + 3; x++) {
    if (inb(x, y) && G[y][x] !== 1) continue;
    let dIn = 9; for (let r = 1; r < 6 && dIn === 9; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (inb(x + i, y + j) && G[y + j][x + i] !== 1 && Math.max(Math.abs(i), Math.abs(j)) === r) dIn = Math.min(dIn, r);
    if (dIn <= 5) room.wallSpots.push([x, y, dIn, rand()]); }
  room.wallSpots.sort((p, q) => p[2] - q[2] || p[3] - q[3]);
  // ground dressing: ferns, flowers, mushrooms, fallen leaves, twigs and stones
  room.deco = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (G[y][x] || keep.has(x + ',' + y)) continue; const r = rand(), edge = Math.min(x, y, w - 1 - x, h - 1 - y), pathT = room.ter[y][x] === 1;
    const near = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]].some(([i, j]) => inb(x + i, y + j) && G[y + j][x + i] === 1);
    if (pathT) { if (r < .05) room.deco.push(['dc_pebble_' + 'abcd'[Math.floor(rand() * 4)], x, y]); else if (r < .07) room.deco.push([pick(['rw_branch_a', 'rw_branch_b', 'rw_twig_d']), x, y]); continue; }
    if (near && r < .42) room.deco.push([pick(['dc_fern_a', 'dc_fern_b', 'dc_fern_c', 'dc_fern_d', 'dc_mush_red', 'dc_mush_big', 'dc_foxglove', 'rw_twig_a', 'rw_twig_b', 'dc_fern_a']), x, y, 1]);
    else if (r < .06) room.deco.push([pick(DECO_KIND.flower), x, y, 1]);
    else if (r < .085 && near) room.deco.push(['rw_leaves_' + 'abcd'[Math.floor(rand() * 4)], x, y]);
    else if (r < .13) room.deco.push([pick(['dc_sprout_a', 'dc_sprout_b', 'dc_sprout_c', 'rw_branch_a', 'rw_branch_b', 'rw_branch_c', 'dc_pebble_a', 'dc_mush_blue']), x, y, 1]);
    else if (room.pond && G[y + 1] && (G[y + 1][x] === 2 || (G[y - 1] && G[y - 1][x] === 2) || G[y][x + 1] === 2 || G[y][x - 1] === 2) && r < .6) room.deco.push([pick(['dc_reeds', 'dc_cattail', 'dc_cattail_s']), x, y, 1]);
    else if (edge < 6 && r < .2) room.deco.push(['tuft' + [1, 4, 5, 8, 9, 10, 11][Math.floor(rand() * 7)], x, y]); }
  // resources: three sockets, more on a matching branch; trees for wood, rocks for stone and ore, plants to forage
  const N0 = kind === 'alcove' || room.trial ? 0 : kind === 'guardian' ? 2 : 3, extra = room.trial ? 0 : (room.flav === 'ore' || room.flav === 'forage' || room.flav === 'wood' ? 3 : 0) + (N.dead ? 2 : 0);   // a dead end is worth the walk
  const kinds = { clearing: ['tree', 'forage', 'rock', 'forage'], logs: ['stump', 'tree', 'forage', 'forage'], pond: ['forage', 'forage', 'tree', 'rock'], workshop: ['copper', 'rock', 'copper', 'stump'],
    crossroads: ['tree', 'rock', 'forage', 'copper'], rocky: ['copper', 'rock', 'copper', 'iron', 'rock'], ruins: ['crystal', 'copper', 'forage', 'iron'], roots: ['tree', 'stump', 'forage', 'iron'], guardian: ['iron', 'crystal'] }[kind] || [];
  const socks = L => rwShuffle((L || []).map(([x, y]) => [mx(x), y]), rand), nodeS = socks(T0.nodes), foeS = socks(T0.spawns);
  const sock = (L, r) => { while (L.length) { const q = L.pop(); if (free(q[0], q[1], r)) return q; } return null; };
  for (let i = 0; i < N0 + extra; i++) { const s = sock(nodeS, 0) || spot(1); if (!s) continue; let k = kinds[i % kinds.length]; if ((k === 'tree') && hides(s[0], s[1])) k = 'stump';
    if (i >= N0) k = room.flav === 'ore' ? pick(['copper', 'copper', 'iron', 'rock']) : room.flav === 'wood' ? (hides(s[0], s[1]) ? 'stump' : pick(['tree', 'tree', 'stump'])) : pick(['forage', 'forage', 'forage', 'forage']);   /* no extra berry bushes (10 Dec 2026: runs shouldn't feed themselves) */
    if ((k === 'iron' || k === 'crystal') && !oreOk(k, depth)) k = 'copper';   /* iron and crystal only deep in the Rootwood (ORE_DEEP) */
    if (k === 'forage' && rand() < .18) k = 'berry';   /* .18 (was .35): about half as many berry bushes, 10 Dec 2026 */
    if (k === 'forage' && !R.tut && ((N.seed >>> 3) + s[0] * 31 + s[1] * 17) % RW_SEED.wild === 0) k = 'glowroot';
    else if (k === 'forage' && !R.tut && ((N.seed >>> 5) + s[0] * 13 + s[1] * 29) % EGG_NEST === 0) k = 'nest';   /* a Bloombeast nest (11 Dec 2026), also chosen by where it is */   /* decided from where it is, not by another roll, so rooms of a run already under way keep their layout */
    room.nodes.push({ k, x: s[0], y: s[1] }); if (k !== 'forage' && k !== 'glowroot' && k !== 'nest') G[s[1]][s[0]] = 3; }
  // foes: a budget that grows with depth, spread round the room away from the way in (none in a puzzle room or a trap gauntlet)
  if (kind !== 'alcove' && !room.trial) {
    const RG = rwR(), PL = RG.pool || RW_POOL, pool = PL[Math.min(7, depth)] || PL[1]; let budget = 4 + depth * 1.6 + (room.flav === 'danger' ? 3 : 0); const list = [];
    if (R.tut) list.push(...[['en_slime', 'en_slime'], ['en_slime', 'en_wolf', 'en_slime'], ['en_gob_thief', 'en_gob_mace', 'en_gob_thief']][Math.min(2, depth - 1)]);
    else if (kind === 'guardian') list.push(RG.boss, ...RG.guard);
    else if (N.ev === 'trainer' && N.trainer) { const t = [Math.round(c), 4]; for (let j = 0; j <= 2; j++) for (let i = -1; i <= 1; i++) if (inb(t[0] + i, t[1] + j)) { G[t[1] + j][t[0] + i] = 0; room.ter[t[1] + j][t[0] + i] = 0; }
      room.trainer = { x: t[0], y: t[1], ...N.trainer }; G[t[1]][t[0]] = 3; list.push('mon:' + N.trainer.team[0]); }   /* a trainer at the far side; their first Bloombeast comes out */
    else { if (room.creature) { list.push(RG.elite); budget -= 5; }   /* its captor */
      if (room.flav === 'danger' || (depth >= 6 && rand() < (depth === 6 ? .5 : .35))) { list.push(RG.elite); budget -= 5; }
      while ((budget > 0 && list.length < 10) || list.length < 4) { const k = pick(pool); list.push(k); budget -= EN[k].w; } }
    for (const k of list) { let s = null; for (let t = 0; t < 60 && !s; t++) { const q = (t < 12 && sock(foeS, 0)) || spot(0, 1); if (q && q[1] < h - 7 && !room.spawns.some(o => Math.abs(o.x - q[0]) + Math.abs(o.y - q[1]) < 2)) s = q; }
      if (!s) s = tpl ? [mid[0] + Math.floor(rand() * 3) - 1, mid[1] + Math.floor(rand() * 3) - 1] : [c + Math.floor(rand() * 6) - 3, 5 + Math.floor(rand() * 4)];
      if (room.trainer && k.startsWith('mon:')) s = [room.trainer.x, room.trainer.y + 2];
      room.spawns.push({ k, x: EN[k] && EN[k].boss ? c - .5 : s[0], y: EN[k] && EN[k].boss ? 7 : s[1] }); }
  }
  // events
  { const who = rwCage(R);
    if (kind === 'workshop' && who && who !== 'abel' && who !== 'hazel') { room.rescue = cage; room.who = who; G[cage[1]][cage[0]] = 3; }
    if (kind === 'guardian' && (who === 'abel' || who === 'hazel')) { const at = [Math.round(c) + 5, 9]; for (let j = -1; j <= 2; j++) for (let i = -1; i <= 1; i++) if (inb(at[0] + i, at[1] + j)) { G[at[1] + j][at[0] + i] = 0; room.ter[at[1] + j][at[0] + i] = 0; }
      room.rescue = at; room.who = who; G[at[1]][at[0]] = 3; } }   /* the Chief's prisoner, beside its throne */
  if (RW_EXTRACT.includes(depth) && !alcove && !R.tut) room.extract = stone;
  if (N.ev === 'treasure' && !alcove && !R.tut) { const s = spot(2) || spot(1); if (s) { room.chest = s; G[s[1]][s[0]] = 3; } }   /* a dead end's treasure, opened once the room is cleared */
  if (R.qf && R.qf.node === N.id && !R.qf.got && !alcove && !R.tut) { const s = spot(1) || spot(0, 300); if (s) { room.qfind = s; G[s[1]][s[0]] = 3; } }   /* a Sunken Hollows story find (Pip's satchels, the Glowfin, Hazel's book) */
  if (kind === 'ruins' && !R.tut && (S.vq || {}).abel === 'plans') { const s = spot(1); if (s) { room.plans = s; G[s[1]][s[0]] = 3; } }   /* Abel's building plans lie in old ruins */
  if (room.field && room.field.mouth && !fieldReach(room)) fieldUndo(room);   /* a pocket whose mouth no floor reaches is walled up again */
  return room;
}

// ---------- the scene ----------
class Expedition extends Farm {
  constructor() { super('rootwood'); }
  create() {
    window.scene = this; this.sleeping = false; this.going = false; this.redirect = false; this.won = false;
    if (this.textures.exists('ground')) this.textures.remove('ground');   // the farm's 16 MB ground isn't needed in the roots; the farm paints it again when you get home
    armourTidy(); this._fxn = 0;
    if (!S.run) { this.redirect = true; window._spawn = 'rootgate'; return this.scene.start('farm'); }
    if (!this.anims.exists('f_idle_down')) this.makeAnims();
    rwAnims(this);
    const R = S.run, arrive = window._rwArrive || 'start'; window._rwArrive = null;
    const alcove = arrive === 'alcove', room = this.room = rwRoom(R, R.depth, alcove), RW = room.w, RH = room.h, key = rwKey(R, alcove), backG = arrive === 'back' ? room.exits.find(q => q.to === window._rwFrom) : null;
    const st = R.rooms[key] = R.rooms[key] || { taken: [] }; this.roomKey = key; this.discovery = null; this.cleared = !!st.cleared || room.kind === 'alcove';
    this.cameras.main.setBackgroundColor('#0e2a22');
    rwGround(this, room); rwDress(this, room);
    this.dyn = new Set();
    // you arrive at the way in (or back at the side door from the alcove)
    this.p = { dir: 'up', act: null, step: null, turnT: 0, idleT: 1 };
    const g = alcove ? room.gaps[0] : arrive === 'side' ? room.side : room.gaps.find(q => q.role === 'in');
    if (alcove) { this.setTile(1, g.at + 1); this.p.dir = 'right'; } else if (arrive === 'side') { this.setTile(RW - 2, g.at + 1); this.p.dir = 'left'; } else if (backG) { this.setTile(backG.at + 1, 1); this.p.dir = 'down'; } else this.setTile(g.at + 1, RH - 2);
    this.pspr = this.add.sprite(0, 0, 'farmer', 0).setOrigin(.5, 1); this.makeGear(); this.trail = Array.from({ length: 20 }, () => [this.p.x, this.p.y]);
    this.mon = { x: this.p.x, y: this.p.y + 10, dir: this.p.dir, act: null, inv: 0, t: 0 };
    this.mspr = this.monSprite(); if (S.mon.job || !S.named) this.mspr.setVisible(false); if (S.mon.down) this.mspr.setAlpha(.5);
    this.animals = []; this.wilds = []; this.shots = [];
    if (!this.cleared) for (const s of room.spawns) this.addFoe(s.k, s.x, s.y);
    this.night = this.add.rectangle(0, 0, 10, 10, 0x0a1a2a).setOrigin(0).setScrollFactor(0).setDepth(9000).setAlpha(0);
    this.rainG = this.add.graphics().setScrollFactor(0).setDepth(9001); this.drops = [];
    this.cam = this.cameras.main; this.cam.setBounds(-3 * T, -3 * T, (RW + 6) * T, (RH + 6) * T); this.cam.setRoundPixels(true); this.wireTap();
    this.applyZoom(); this.cam.startFollow(this.pspr, true, .2, .2);
    this.keys = this.input.keyboard.addKeys('UP,DOWN,LEFT,RIGHT,W,A,S,D,SPACE,E');
    this.input.keyboard.on('keydown', ev => { if (modalOpen()) return; const k = '1234567890-='.indexOf(ev.key); if (k >= 0) select(k);
      if (ev.key === 'k' || ev.key === 'K' || ev.key === 'Shift') this.heroDodge(); if (ev.key === 'j' || ev.key === 'J') this.attack();
      if (ev.key === 'i' || ev.key === 'I') openBag(); if (ev.key === 'Tab') { ev.preventDefault && ev.preventDefault(); openJournal('idx'); } });
    this.makeTall(); this.sealed = false; this.roomHit = false;
    trialSetup(this);   /* a puzzle, a trap gauntlet or a field skill's cache (src/trials.js) */
    // gaps: the way in closes behind you once you're inside; ways on open when the room is clear
    for (const gp of room.gaps) { gp.open = gp.role === 'back' || gp.role === 'in' || this.cleared;   /* the way back is open until the thorns close it for a fight, and again afterwards */ if (!gp.open) this.closeGap(gp, true); }
    if (this.cleared) this.afterClear(true);
    this.clockAcc = 0; this.placeAll(); bloomBurst(this,this.p.x,this.p.y,0x92f7d9,'ring'); battleUi(false); ui(); this.light(); rwHud(true, this);
    this.cam.fadeIn(500, 0, 0, 0);
    if (R.tut && R.depth === 1 && arrive === 'start') this.time.delayedCall(700, () => this.tutCard('ROOTWOOD', ['<i>Beyond the ancient roots lies a forest reclaimed by the wild.</i>'],
      () => this.tutCard('Expedition combat', ['Defeat enemies to clear rooms and unlock the way forward.', `Your Bloombeast will fight alongside you.`, 'Use your equipped weapon to attack (hold the attack button to keep swinging as you move) and <b>dodge</b> to avoid dangerous strikes.'])));
    if (!R.tut && room.rescue && this.bram && !this.bram.free && RW_FREE[this.bram.who]) RW_FREE[this.bram.who].shout.forEach((t, i) => this.time.delayedCall(900 + i * 2300, () => this.cageSay(t)));
    if (R.tut && room.rescue && this.bram && !this.cleared) ["Hello?! Is someone out there?", "Mind the goblins!", "And if you've come to rescue me, I'd appreciate you making it quick!"].forEach((t, i) => this.time.delayedCall(900 + i * 2300, () => this.cageSay(t)));
    if (arrive === 'start' && !R.tut) toast((rwRegK()==='hollows'?'Sunken Hollows':'Rootwood')+' · depth 1', 2000); else if (!alcove && arrive !== 'side') toast(this.cleared ? `Back at depth ${R.depth}` : `Depth ${R.depth}${room.flav ? ' · ' + RW_FLAV[room.flav].name : ''}`, 1600);
    save();
  }
  addFoe(k, tx, ty) {
    if (k.startsWith('mon:')) return this.addMonFoe(k.slice(4), tx, ty);
    // Rootwood is region 1: foes go from level 1 at depth 1 to 9 at depth 7, elites two above, the guardian at 12
    const E = EN[k], depth = S.run.depth, lv = S.run.tut && !E.boss ? depth : rwLv(depth, E), RL = WILD_ROLE[E.role];   /* each region's levels: RW_REG */
    const w = { sp: k, en: E, x: tx * T + 8, y: ty * T + 12, dir: 'down', face: Math.random() < .5 ? 'left' : 'right', t: Math.random(), lv, cool: 1e9, act: null, aggro: false,
      ...foeStats(lv, RL, E), home: [tx * T + 8, ty * T + 12],
      zone: { x0: tx - 1, y0: ty - 1, x1: tx + 1, y1: ty + 1 }, slam: 4 };
    diffFoe(w, RL, E); w.hp = w.max; w.spr = this.add.sprite(w.x, w.y, k, 0).setOrigin(.5, RWM.base / RWM.cell); w.spr.sp = k; w.spr.en = true; w.spr.play(k + '_idle_down');
    if (E.elite && !E.boss) w.twist = RW_TWISTS[Math.floor(Math.random() * RW_TWISTS.length)];   /* an elite's twist (7 Dec 2026): burning ground, a shield for its friends, or splitting in two */
    if (E.boss || E.elite) { w.aura = this.add.ellipse(w.x, w.y, E.boss ? 30 : 22, E.boss ? 10 : 7, E.boss ? 0xB07BE0 : w.twist ? RW_TWIST[w.twist].col : 0xF2B22B, .35).setDepth(-2).setBlendMode(Phaser.BlendModes.ADD); }
    this.curseFoe(w); chalFoe(w); this.wilds.push(w); return w;
  }
  // a cursed shrine's bargain: foes in the next rooms are tougher (not the Chief)
  curseFoe(w) { const C = S.run && S.run.curse; if (!C || !(C.left > 0) || (w.en && w.en.boss)) return; w.max = w.hp = Math.round(w.max * CURSE.hp); w.atk *= CURSE.atk; w.cursed = 1; this.cursedRoom = true;
    w.spr.setTint(0xD6B8F2); }
  // a trainer's Bloombeast: one of the species' own sheets, a sturdy single foe at the depth's level
  addMonFoe(sp, tx, ty) { if (!SPECIES[sp] || !this.textures.exists(monTex(sp))) sp = RW_TRAINER_SP.find(q => SPECIES[q] && this.textures.exists(monTex(q))) || 'pipsprout';
    const Q = SPECIES[sp], depth = S.run.depth, lv = rwLv(depth), tr = this.trainer;
    const E = { name: (tr ? tr.name + "'s " : '') + Q.name, el: Q.type, role: Q.role || 'melee', hp: TRAINER_MON.hp, atk: TRAINER_MON.atk, def: TRAINER_MON.def, spd: 1.1, fx: Q.fx || 'leaf_whirl', w: 0, trainer: 1 };
    const w = { sp, en: E, x: tx * T + 8, y: ty * T + 12, dir: 'down', t: 1, lv, cool: 1e9, act: null, aggro: false, ...foeStats(lv, WILD_ROLE[E.role] || WILD_ROLE.melee, E), home: [tx * T + 8, ty * T + 12], zone: { x0: tx - 1, y0: ty - 1, x1: tx + 1, y1: ty + 1 } };
    diffFoe(w, WILD_ROLE[E.role] || WILD_ROLE.melee, E); w.hp = w.max; w.spr = this.add.sprite(w.x, w.y, monTex(sp), 1).setOrigin(.5, spOY(sp)); w.spr.sp = sp;
    this.wilds.push(w); return w;
  }
  // ---- collision on the room's own grid ----
  solidAt(tx, ty) { return tx < 0 || ty < 0 || tx >= this.room.w || ty >= this.room.h || this.room.grid[ty][tx] !== 0 || this.dyn.has(tx + ',' + ty); }
  passable(x, y) { return !this.solidAt(x, y); }
  freeMove() { return Farm.prototype.freeMove.call(this) || trialFree(this); }
  free(px, py) { for (const [dx, dy] of [[-5, -5], [5, -5], [-5, -1], [5, -1]]) if (this.solidAt(Math.floor((px + dx) / T), Math.floor((py + dy) / T))) return false; return true; }
  spawnWild() {} tickClock() {} drawRain() {} updateGhost() {} makeGhost() {}
  light() { this.night.setAlpha(this.room.kind === 'guardian' ? .16 : this.room.kind === 'alcove' ? .1 : .05); }
  fadeTall(dt) {
    if ((this.fadeAcc += dt) < .08) return; this.fadeAcc = 0; const px = this.p.x, py = this.p.y;
    for (const o of this.tallProps) { if (!o.active || Math.abs(o.x - px) > 120 || Math.abs(o.y - py) > 200) continue;
      const top = o.y - o.displayHeight * o.originY, left = o.x - o.displayWidth * o.originX, behind = py < o.y - 4 && py > top + 10 && px > left + 6 && px < left + o.displayWidth - 6;
      o.setAlpha(behind ? .4 : 1); }
  }
  placeAll() {
    Farm.prototype.placeAll.call(this);
    for (const w of this.wilds) { if (!RWM.en[w.sp]) continue; if (w.dir === 'left' || w.dir === 'right') w.face = w.dir; const side = RWM.en[w.sp].side;
      w.spr.setFlipX(side ? w.face === 'left' : w.dir === 'left'); if (w.aura) w.aura.setPosition(Math.round(w.x), Math.round(w.y) - 1); }
  }
  // ---- gaps: thorny roots grow across a closed way ----
  closeGap(g, instant) {
    g.open = false; g.spr = g.spr || [];
    const rowTiles = g.tiles.filter(([x, y]) => g.dir === 'n' ? y === 3 : g.dir === 's' ? y === this.room.h - 4 : g.dir === 'e' ? x === this.room.w - 4 : x === 3);
    for (const [x, y] of g.tiles) this.dyn.add(x + ',' + y);
    for (const [x, y] of rowTiles) for (const k of ['rw_twig_a', 'rw_twig_c', 'rw_branch_b']) { const im = this.add.image(x * T + 8 + rnd(-5, 5), (y + 1) * T + rnd(-2, 2), k).setOrigin(.5, 1).setDepth((y + 1) * T).setTint(0x8A6A5A);
      g.spr.push(im); if (!instant) { const y0 = im.y; im.setAlpha(0).setY(y0 + 10); this.tweens.add({ targets: im, alpha: 1, y: y0, duration: 380, delay: rnd(0, 160), ease: 'Back.out' }); } }
    g.glow = rowTiles.map(([x, y]) => [x * T + 8, (y + .6) * T]);
  }
  openGap(g) {
    g.open = true; for (const [x, y] of g.tiles) this.dyn.delete(x + ',' + y); g.glow = null;
    for (const im of g.spr || []) this.tweens.add({ targets: im, alpha: 0, y: im.y + 8, duration: 420, delay: rnd(0, 200), onComplete: () => im.destroy() }); g.spr = [];
  }
  seal() {
    this.sealed = true; const gi = this.room.gaps.find(q => q.role === 'in'); if (gi && gi.open) this.closeGap(gi);
    { const m = this.mon, p = this.p; if (this.solidAt(Math.floor(m.x / T), Math.floor((m.y - 2) / T)) || !this.free(m.x, m.y)) { m.x = p.x; m.y = p.y - 6; for (const [dx, dy] of [[14, 0], [-14, 0], [0, -16], [0, 0]]) if (this.free(p.x + dx, p.y + dy)) { m.x = p.x + dx; m.y = p.y + dy; break; } this.trail = Array.from({ length: 20 }, () => [p.x, p.y]); this.fx(m.x, m.y - 12, 'leaf_whirl'); } }
    this.cam.shake(180, .003); sfx('seal');
    const guardian = this.room.kind === 'guardian';
    if (guardian) {
      bloomFocus(this); guardianArrival(this, EN[rwR().boss].name, rwRegK() === 'hollows');
      this.time.delayedCall(250, () => sfx('growl'));
    } else toast('Thorns close the way behind you!', 2000);
    this.wilds.forEach((w, i) => this.time.delayedCall((guardian ? 1400 : 150) + i * 120, () => { if (w.hp <= 0) return; w.cool = 0; w.aggro = true; w.target = 'hero'; w.t = rnd(.6, 1.4);
      const ex = this.add.text(w.x, w.y - 34, '!', { fontFamily: 'Fable, Georgia, serif', fontStyle: 'bold', fontSize: '14px', color: '#F2B22B', stroke: '#3A3A50', strokeThickness: 3 }).setOrigin(.5).setDepth(9999).setResolution(4); this.time.delayedCall(600, () => ex.destroy()); }));
    drawWeapon(true);   /* the weapon you last fought with, or your best */
    rwHud(true, this); battleUi(true);
    { const e = this.wilds.find(w => w.twist && w.hp > 0); if (e) this.time.delayedCall(2200, () => toast(`A ${RW_TWIST[e.twist].name.toLowerCase()} ${e.en.name}! It ${RW_TWIST[e.twist].say}.`, 2600)); }
    if (this.trainer) { const f = this.wilds.find(w => w.en && w.en.trainer); this.trainerSay(rwSay('hello', this)); if (f) this.time.delayedCall(1500, () => this.trainerSay(rwSay('go', this, f))); }
    if (this.cursedRoom) this.time.delayedCall(2200, () => toast('The curse is on this room: the foes are stronger.', 2200));
  }
  afterClear(quiet) {
    if (!quiet && S.run) { bountyEv('deep', S.run.depth); if (!this.roomHit) bountyEv('clean'); }   /* run bounties (src/fun.js) */
    this.cleared = true; this.sealed = false; const R = S.run, st = R.rooms[this.roomKey]; st.cleared = true;
    for (const g of this.room.gaps) if (!g.open) this.openGap(g);
    for (const nd of this.nodes) if (nd.lock) { nd.lock = false; if (!quiet) this.chips(nd.x * T + 8, nd.y * T + 4, 0xF2B22B); }
    if (this.room.extract && !this.stone) this.makeStone();
    if (S.mon.down && !S.mon.job) { S.mon.down = false; S.mon.hp = Math.max(S.mon.hp, Math.round(monMax() * (.3 + sk('mon_revive') / 100))); this.mspr.setAlpha(1); if (this.mon) this.mon.act = null; ui();   /* a knocked-out Bloombeast gets back up once the room is clear (balance check, 5 Dec 2026) */
      if (!quiet) this.time.delayedCall(2300, () => toast(`${S.mon.name} is back on its feet.`, 2000)); }
    rwDiscover(this,st,quiet);
    if (!quiet) { bloomBurst(this,this.p.x,this.p.y-8,0xa9edac,'crown',16); if(!calmBloom()) this.cam.flash(200, 220, 255, 220); sfx('clear'); toast(this.room.kind === 'guardian' ? `${EN[rwR().boss].name} falls!` : 'Clear! The thorns pull back.', 2200); save(); }
    if (!quiet && this.cursedRoom && R.curse && R.curse.left > 0) { R.curse.left--; this.cursedRoom = false; if (!R.curse.left) this.time.delayedCall(2600, () => this.curseGift()); }
    if (this.room.kind !== 'guardian' && this.room.kind !== 'alcove' && RWM.en.wl_deer && Math.random() < .7) this.time.delayedCall(quiet ? 0 : 1500, () => rwWildlife(this));
    rwHud(true, this);
  }
  makeStone() { const [x, y] = this.room.extract; this.room.grid[y][x] = 3;
    this.stone = this.add.image((x + .5) * T, (y + 1) * T, 'site_runestone_small').setOrigin(.5, 1).setDepth((y + 1) * T - 1); this.lights.push([(x + .5) * T, (y + .2) * T, 18, 0x5BC9D2, 1]); }
  // ---- actions ----
  use() {
    if (this.p.step && !this.p.act && !this.sleeping && wpnHeld()) return this.attack();   // on the move a weapon just attacks
    if (this.p.act || this.p.step || this.sleeping) return;
    const [fx, fy] = this.front(this.p), room = this.room, at = (x, y, w = 1, h = 1) => fx >= x && fx < x + w && fy >= y && fy < y + h;
    if (trialUse(this, fx, fy)) return;
    if (room.shrine && at(...room.shrine)) return room.alc === 'cursed' ? this.cursedShrine() : this.shrine();
    if (this.trader && room.trader && at(room.trader[0], room.trader[1])) return this.openTrader();
    if (this.chest && room.chest && at(room.chest[0], room.chest[1])) return this.openChest();
    if (this.trainer && at(this.trainer.x, this.trainer.y)) return this.trainerSay(this.cleared ? rwSay('after', this) : rwSay('hello', this));
    if (this.stone && room.extract && at(room.extract[0], room.extract[1])) return this.extractAsk();
    if (this.portal && Math.hypot(this.portal[0] - (fx * T + 8), this.portal[1] - (fy * T + 8)) < 20) return this.victoryAsk();
    if (this.bram && !this.bram.free && at(room.rescue[0], room.rescue[1])) return this.freeBram();
    if (this.qfind && room.qfind && at(room.qfind[0], room.qfind[1])) return shPick(this, fx, fy);
    if (this.plans && room.plans && at(room.plans[0], room.plans[1])) { if (!this.cleared) return toast('Deal with the foes first!', 1200);
      S.vq.abel = 'got'; this.plans.destroy(); this.plans = null; if (this.plansTag) this.plansTag.destroy(); room.grid[room.plans[1]][room.plans[0]] = 0; this.fx(fx * T + 8, fy * T, 'level_up');
      save(); questUi(); return toast("Found Abel's building plans! Take them to him at Hollis's camp.", 3000); }
    if (this.crit && !this.crit.free && at(room.creature.x, room.creature.y)) return this.freeCreature();
    if (discoveryNear(this)) return discoveryUse(this);
    const nd = this.nodes.find(q => !q.gone && q.x === fx && q.y === fy);
    if (nd && this.discovery?.mode === 'fight') return this.attack();
    if (nd) { const h = held(), D = rwND(nd.k), kind = D.anim === 'chop' ? 'axe' : D.anim === 'mine' ? 'pickaxe' : null;   /* a weapon in hand: the axe or pickaxe comes out and stays out, so holding the button keeps working (the developer, 9 Dec 2026); the weapon comes back when foes close in */
      if (kind && h && ITEMS[h.id] && ITEMS[h.id].weapon && !nd.lock && !this.wasFighting) { const i = toolSlot(kind, D.need); if (i >= 0) { drawWeapon.last = h.id; drawWeapon.back = null; S.sel = i; ui(); } }
      return this.harvest(nd); }
    for (const g of room.exits) if (g.flav && fx === g.at + 4 && fy === 3) return toast(`${g.kind ? RW_KIND_NAME[g.kind] + '. ' : ''}${RW_FLAV[g.flav].tip}`, 2200);
    this.attack();
  }
  attack() { const h = held(); let wp = h && ITEMS[h.id].weapon ? h.id : null;
    if (!wp) { const i = S.inv.findIndex((q, k) => k < HOT && q && ITEMS[q.id].weapon); if (i >= 0 && this.wilds.some(w => w.aggro && w.hp > 0)) { S.sel = i; ui(); wp = S.inv[i].id; } }
    if (wp) this.heroAttack(WEAPONS[wp]); }
  bump(x, y) { if (trialBump(this, x, y)) return;
    const n = this.room.w, g = this.room.gaps.find(q => q.open && q.tiles.some(([a, b]) => (q.dir === 'n' && b === 0 && a === x && y < 0) || (q.dir === 's' && b === this.room.h - 1 && a === x && y >= this.room.h) || (q.dir === 'e' && a === n - 1 && b === y && x >= n) || (q.dir === 'w' && a === 0 && b === y && x < 0)));
    if (!g || this.going) return;
    if (g.role === 'out') return this.nextDepth(g);
    if (g.role === 'in') return this.goBack();
    if (g.role === 'side') return this.go('alcove');
    if (g.role === 'back') return this.go('side');
  }
  go(arrive) { if (this.going) return; this.going = true; save(); fadeThen(() => { window._rwArrive = arrive; this.going = false; this.scene.restart(); }); }
  nextDepth(g) { const R = S.run; if (R.tut && R.depth >= 3) return toast(this.bram && !this.bram.free ? 'Someone is calling from the cage!' : 'Time to go home', 1600);
    const N = rwNode(R), to = (g && g.to && R.graph.nodes[g.to]) ? g.to : N.to[0]; if (!to) return;
    if (rwRegK() === 'hollows' && R.graph.nodes[to].kind === 'guardian' && !shS().bell) return toast('Black water swallows the way on. It needs Marigold\'s bell. Next: ' + shBellStep(), 4200);   /* the lair opens with Marigold's bell (the story) */
    (R.from = R.from || {})[to] = N.id; R.node = to; R.depth = R.graph.nodes[to].d; if (!(R.path = R.path || []).includes(to)) R.path.push(to); save(); this.go('next'); }
  // back the way you came, to the room you entered this one from (you arrive at the passage you left it by)
  goBack() { const R = S.run, N = rwNode(R), prev = (R.from || {})[N.id]; if (R.tut) return toast('No turning back now', 1400); if (!prev || !R.graph.nodes[prev]) return toast('The Rootgate has closed behind you', 1600);
    window._rwFrom = N.id; R.node = prev; R.depth = R.graph.nodes[prev].d; save(); this.go('back'); }
  harvest(nd) {
    if (nd.lock || this.discovery?.mode === 'fight') return toast('Deal with the foes first!', 1200);
    const D = rwND(nd.k), anim = D.anim;
    if (D.need && !hasTool(D.need)) return toughWood(D.need);   /* Ironbark: the copper axe or better; Mirewillow: the iron axe */
    this.p.act = anim; this.pspr.play('f_' + anim + '_' + this.p.dir);
    this.pspr.anims.timeScale = 1 / (1 - Math.min(50, (anim === 'mine' ? sk('mine_time') : anim === 'chop' ? sk('chop_time') : 0) + sk('eff_harvest')) / 100);   // explorer skills make the swing quicker
    this.pspr.once('animationcomplete', () => { this.pspr.anims.timeScale = 1; this.p.act = null; if (nd.gone) return; sfx(anim === 'chop' || anim === 'mine' ? anim : 'pick');
      nd.hp -= anim === 'chop' || anim === 'mine' ? TOOL_POW[Math.max(0, bestTier(anim === 'chop' ? 'axe' : 'pickaxe'))] : 1; this.chips(nd.x * T + 8, nd.y * T + 6, D.chip);   /* better tools you carry hit harder */
      if (nd.hp > 0 && nd.spr) { const x0 = nd.spr.x; this.tweens.add({ targets: nd.spr, x: x0 + 1.5, duration: 45, yoyo: true, repeat: 1, onComplete: () => nd.spr && nd.spr.setX(x0) }); return; }
      const items = D.drop(this.room.flav), got = {}; if (D.need) axeDone(D.need); if (items.mirewillow_log) stat('mirewillow', items.mirewillow_log);
      { const prim = Object.keys(items)[0]; let ex = 0; if (Math.random() * 100 < sk('forage_extra') + Math.min(30, heroStat('luck'))) ex++; if ((nd.k === 'copper' || nd.k === 'iron') && Math.random() * 100 < sk('ore_extra')) ex++; if (prim) items[prim] += ex + (skHas('surge') ? 1 : 0); } for (const [id, k] of Object.entries(items)) { const n = rwGain(id, k); if (n) got[id] = n; }
      if (Object.keys(got).length) { this.pop(nd.x, nd.y, got); toast(Object.entries(got).map(([id, k]) => `+${k} ${itemName(id)}`).join('   '), 1600); }
      nd.gone = true; if (nd.mark) nd.mark.destroy(); if (nd.pin) nd.pin.destroy(); if (nd.ring) nd.ring.destroy(); S.run.rooms[this.roomKey].taken.push(nd.i); glowOff(this, nd.glowIm); if (nd.k !== 'forage' && nd.k !== 'berry' && nd.k !== 'glowroot' && nd.k !== 'nest') this.room.grid[nd.y][nd.x] = 0;
      if (nd.spr) { const s = nd.spr; this.tweens.add({ targets: s, alpha: 0, y: s.y + (D.tree ? 0 : 3), angle: D.tree ? 70 : 0, duration: 450, onComplete: () => s.destroy() }); }
      if (D.tree) this.add.image(nd.x * T + 8, (nd.y + 1) * T + 2, rwStumpOf(nd)).setOrigin(.5, 1).setDepth((nd.y + 1) * T - 1);
      ui(); save(); });
  }
  // ---- run surprises (7 Dec 2026) ----
  trainerSay(t) { const tr = this.trainer; if (!tr || !tr.spr || !tr.spr.active || !t) return; if (tr.say && tr.say.active) tr.say.destroy();
    const x = this.add.text(tr.spr.x, tr.spr.y - 40, tr.name + ': ' + t, { fontFamily: 'Fable, Georgia, serif', fontStyle: 'bold', fontSize: '8px', color: '#FCE7A8', stroke: '#3A3A50', strokeThickness: 3, align: 'center', wordWrap: { width: 130 } }).setOrigin(.5, 1).setResolution(4).setDepth(9999); tr.say = x;
    this.tweens.add({ targets: x, alpha: 0, y: x.y - 6, delay: 2300, duration: 400, onComplete: () => x.destroy() }); }
  trainerNext(w) { const tr = this.trainer;
    if (tr.left && tr.left.length) { const sp = tr.left.shift(); this.time.delayedCall(1100, () => { const f = this.addMonFoe(sp, tr.x, tr.y + 2); f.aggro = true; f.target = 'hero'; f.cool = 0; this.fx(f.x, f.y - 10, 'level_up'); this.trainerSay(rwSay('next', this, f, w)); rwHud(true, this); }); return; }
    // beaten: the trainer pays up
    const d = S.run.depth, gold = TRAINER_PAY(d), got = {}; S.gold += gold; const gift = Math.random() < .5 ? ['kibble', 2] : ['veg_biscuit', 1]; const k = rwGain(gift[0], gift[1]); if (k) got[gift[0]] = k; { const t = treatGet(0, 1); if (t) got[treatId(0)] = t; }
    if (Math.random() < .25) { const id = runeId(EL.order[Math.floor(Math.random() * EL.order.length)], 0), k2 = rwGain(id, 1); if (k2) got[id] = k2; }
    (S.run.trainers = (S.run.trainers || 0) + 1); S.trainersBeat = (S.trainersBeat || 0) + 1; bountyEv('trainer'); if (rwRegK() === 'hollows') stat('bogtrainer'); if (S.trainersBeat >= 10) learnKind('katana', 'Ten trainers beaten');
    this.time.delayedCall(900, () => { this.trainerSay(rwSay('lose', this)); if (Object.keys(got).length) this.pop(this.trainer.x, this.trainer.y + 1, got); toast(`${this.trainer.name} gave you ${gold}g.`, 2200); sfx('coin'); ui(); save(); });
    this.time.delayedCall(3000, () => this.trainerRecruit(w)); }
  // the beaten trainer's Bloombeast (the developer, 9 Dec 2026): it was treated as a servant, and it can come with you if you like.
  // Like a rescued one it joins two levels under the room's foes, counts for Rowan's missing companions and for the collection.
  trainerRecruit(w) { const tr = this.trainer, sp = w && w.sp, P = SPECIES[sp], st = S.run && S.run.rooms[this.roomKey]; if (!P || !tr || !st || st.recruit) return;
    if (modalOpen()) return this.time.delayedCall(800, () => this.trainerRecruit(w));
    st.recruit = 'asked'; save(); const lv = Math.min(RESCUE_MAX, Math.max(1, rwLv(S.run.depth) - 2)) + sk('free_lv'), at = [tr.x * T + 8, (tr.y + 2) * T + 12];
    const pet = this.add.sprite(at[0], at[1], monTex(sp), 1).setOrigin(.5, spOY(sp)).setDepth(at[1]).setAlpha(0); pet.sp = sp; this.tweens.add({ targets: pet, alpha: 1, duration: 300 });
    if (this.anims.exists(sp + '_idle_down')) pet.play(sp + '_idle_down');
    modal(`<h2>${tr.name}'s ${P.name}</h2><div style="display:flex;gap:12px;align-items:center"><div>${monPic(sp, 64)}</div><p style="margin:0">${tr.name} turns away from ${P.name} without a word. It's thin, its coat is scuffed, and it looks up at you, then at ${S.mon.name}.<br><small>${P.type} · ${ROLES[P.role].name} · Level ${lv} · Farm job: ${JOBS[P.type].name}</small></p></div>
      <div class="row" style="justify-content:flex-end"><button class="mbtn" id="rLeave">Leave it</button><button class="mbtn go" id="rTake">Take ${P.name} with you</button></div>`, () => {
      $('rLeave').onclick = () => { closeModal(); st.recruit = 'left'; save(); this.tweens.add({ targets: pet, alpha: 0, duration: 400, onComplete: () => pet.destroy() }); };
      $('rTake').onclick = () => { closeModal(); st.recruit = 'took'; SND.jingle('befriend'); const mon = monNew(sp, lv); (S.run.freed = S.run.freed || []).push({ sp, name: mon.name });
        stat('freed'); if (S.vq && typeof S.vq.rowan === 'number') { S.vq.rowan++; questUi(); } save();
        this.trainerSay(rwSay('gone', this)); this.fx(pet.x, pet.y - 14, 'level_up');
        this.tweens.add({ targets: pet, x: this.p.x + 14, y: this.p.y, duration: 700, ease: 'Sine.easeInOut', onComplete: () => this.tweens.add({ targets: pet, y: pet.y - 8, duration: 140, yoyo: true, repeat: 1, onComplete: () => this.tweens.add({ targets: pet, alpha: 0, duration: 400, onComplete: () => pet.destroy() }) }) });
        this.time.delayedCall(1400, () => monGrant(mon)); }; }); }
  splitFoe(w) { const tx = Math.round(w.x / T), ty = Math.round((w.y - 4) / T);
    for (const dx of [-1, 1]) { const f = this.addFoe(w.sp, tx + dx, ty); f.small = true; f.twist = null; if (f.aura) { f.aura.destroy(); f.aura = null; } f.max = f.hp = Math.max(10, Math.round(w.max * .35)); f.lv = w.lv; f.spr.setScale(.75); f.aggro = true; f.target = 'hero'; f.cool = 0; f.t = .6; this.fx(f.x, f.y - 8, 'leaf_whirl'); }
    toast('It split in two!', 1400); }
  openChest() { const c = this.chest; if (!c || c.open) return toast('Empty now.', 1200); if (!this.cleared) return toast(this.room.trial ? (this.room.trial.k === 'trap' ? 'Make it through the traps first!' : 'Solve the puzzle first!') : 'Deal with the foes first!', 1400);
    const d = S.run.depth, gold = Math.round(CHEST.gold(d) * (1 + sk('hidden_paths') / 100)), got = {}; c.open = true; bloomBurst(this,c.spr.x,c.spr.y-9,0xffcf70,'crown',15); stat('chest'); bountyEv('chest'); (S.run.rooms[this.roomKey] || {}).chest = 1; S.gold += gold; c.spr.setTint(0x9A8A7A); sfx('coin'); if(!calmBloom()) this.cam.flash(200, 255, 230, 160);
    const el0 = rwRegK() === 'hollows' && Math.random() < 1 / 11 ? 'Tide' : EL.order[Math.floor(Math.random() * EL.order.length)], id = runeId(el0, Math.random() < CHEST.uncommon ? 1 : 0), k = rwGain(id, 1);   /* in the Hollows Tide comes up twice as often as any other */ if (k) got[id] = k; const a = rwGain('amber', 1); if (a) got.amber = a; { const r = Math.random() < .3 ? 1 : 0, t = treatGet(r, 1); if (t) got[treatId(r)] = t; } if (Math.random() < EGG_CHEST) { const e = eggOf(), k3 = rwGain(e, 1); if (k3) got[e] = k3; } diffTreat(got);
    if (Math.random() < FOUND_ODDS.chest + sk('relic') / 100) { const f = foundPick('chest', d); if (f && rwGain(f, 1)) got[f] = 1; }   /* found gear (8 Dec 2026): a weapon from the region's metal */
    this.pop(this.room.chest[0], this.room.chest[1], got); toast(`Treasure! ${gold}g${k ? ' and ' + aOrAn(itemName(id)) : ''}.`, 2600); ui(); save(); rwHud(true, this); }
  openTrader() { const R = S.run, key = this.roomKey, stock = (R.trade = R.trade || {})[key] = R.trade[key] || TRADER.map(([id, p, n]) => [id === 'rune' ? runeId(EL.order[Math.floor(Math.random() * EL.order.length)], 0) : id, p, n]);
    const draw = () => pickMenu({ id: 'trader', title: 'A wandering trader', intro: `"Ah, a customer! Not many come this deep. Everything's fair priced, more or less." You have ${S.gold.toLocaleString()}g.`, redraw: draw,   /* a pick menu since 8 Dec 2026 */
      rows: stock.map((q, i) => { const [id, p, n] = q; return { k: i + id, icon: itemIcon(id), name: itemName(id), sub: n ? `${n} for sale` : 'Sold out', tag: `${p}g`, max: Math.min(n, Math.floor(S.gold / p)),
        why: !n ? 'Sold out' : `Needs ${p}g`, verb: 'Buy', cost: k => `${(k * p).toLocaleString()}g`,
        act: k => { let got = 0; for (; got < k && q[2] > 0 && S.gold >= p; got++) { if (!rwGain(id, 1)) break; S.gold -= p; q[2]--; } if (!got) { toast('Your inventory is full.', 1400); return false; } if (got < k) toast('Your inventory is full.', 1400); sfx('coin'); return true; } }; }) });
    draw(); }
  cursedShrine() { const R = S.run, k = rwNode(R).id + 'c', used = R.shrines[k];
    modal(`<h2>A cursed shrine</h2><p>The stone is cold, and something purple moves in the carvings. ${used ? 'Its bargain is already struck.' : `Take its curse and the foes in your next ${CURSE.rooms} rooms will be much stronger. Clear them both and it will reward you.`}</p>
      <div class="row" style="justify-content:flex-end;gap:6px">${used ? '' : '<button class="mbtn go" id="mTake">Take the curse</button>'}<button class="mbtn" id="mClose">${used ? 'OK' : 'Leave it'}</button></div>`, () => {
      $('mClose').onclick = closeModal; if (!used) $('mTake').onclick = () => { R.shrines[k] = 1; R.curse = { left: CURSE.rooms }; closeModal(); save(); if(!calmBloom()) this.cam.flash(400, 150, 80, 200); sfx('seal'); toast(`Cursed! The next ${CURSE.rooms} rooms will be harder.`, 2400); }; }); }
  curseGift() { const got = {}, id = runeId(EL.order[Math.floor(Math.random() * EL.order.length)], Math.random() < .5 ? 1 : 0), k = rwGain(id, 1); if (k) got[id] = k; if (Math.random() < FOUND_ODDS.curse) { const f = foundPick('curse', S.run.depth); if (f && rwGain(f, 1)) got[f] = 1; } const a = rwGain('amber', 2); if (a) got.amber = a; { const t = treatGet(1, 1); if (t) got[treatId(1)] = t; } const cg = CURSE.gold * (rwRegK() === 'hollows' ? 2 : 1); S.gold += cg; S.run.curse = null;
    this.pop(Math.floor(this.p.x / T), Math.floor(this.p.y / T) - 1, got); toast(`The curse lifts! The shrine pays ${cg}g${k ? ' and ' + aOrAn(itemName(id)) : ''}.`, 3000); sfx('coin'); ui(); save(); }
  shrine() {
    const R = S.run, sk0 = rwNode(R).id, used = R.shrines[sk0], lore = RW_LORE[(R.depth <= 3 ? 0 : 1) + (S.villagers && S.villagers.bram && R.depth >= 5 ? 1 : 0)];
    modal(`<h2>Shrine of the Wardens</h2><p>${lore}</p><p>${used ? 'The light has gone quiet. It already gave you its rest.' : 'A soft light gathers in the carvings, waiting.'}</p>
      <div class="row" style="justify-content:flex-end;flex-wrap:wrap;gap:6px">${used ? '' : '<button class="mbtn go" id="mRest">Rest</button>'}<button class="mbtn" id="mHome">Go home</button><button class="mbtn" id="mClose">Stay</button></div>`, () => {
      $('mClose').onclick = closeModal; $('mHome').onclick = () => this.extractAsk();
      if (!used) $('mRest').onclick = () => { R.shrines[sk0] = 1; S.hero.hp = heroMax(); S.mon.hp = monMax(); if (S.mon.down) { S.mon.down = false; this.mspr.setAlpha(1); }
        closeModal(); ui(); save(); this.fx(this.p.x, this.p.y - 14, 'heal_sparkles'); this.fx(this.mon.x, this.mon.y - 12, 'heal_sparkles'); if(!calmBloom()) this.cam.flash(300, 150, 240, 230); toast('You feel rested. Health restored.', 2000); };
    });
  }
  extractAsk() { modal(`<h2>Go home?</h2><p>The stone's light can carry you back through the Rootgate. You'll keep everything you've found${S.run.depth < RW_DEPTHS ? ', but the forest will be new next time' : ''}.</p>
      <div class="row" style="justify-content:flex-end;gap:6px"><button class="mbtn" id="mClose">Keep exploring</button><button class="mbtn go" id="mGo">Go home</button></div>`, () => { $('mClose').onclick = closeModal; $('mGo').onclick = () => rwGoHome('extract'); }); }
  victoryAsk() { modal(`<h2>The way home</h2><p>The Rootgate's light opens where ${rwR().short} fell. Step through to go back to the valley with everything you've won.</p>
      <div class="row" style="justify-content:flex-end;gap:6px"><button class="mbtn" id="mClose">Not yet</button><button class="mbtn go" id="mGo">Go home</button></div>`, () => { $('mClose').onclick = closeModal; $('mGo').onclick = () => rwGoHome('victory'); }); }
  // free a trapped Fablemon: once its captors are beaten. It's marked in the run's plan straight away, so it can never be given twice,
  // and it's yours whatever happens next (safe home, knocked out, or the game closed).
  freeCreature() { const C = this.room.creature, c = this.crit, N = rwNode(S.run), P = SPECIES[C.sp];
    bountyEv('free');
    if (!this.cleared) return toast('Deal with its captors first!', 1200); if (!N.creature || N.creature.done) return;
    c.free = true; N.creature.done = true; C.done = true; SND.jingle('befriend'); const lv = Math.min(RESCUE_MAX, Math.max(1, rwLv(S.run.depth) - 2)),   /* two levels under the foes at this depth, at most RESCUE_MAX */ mon = monNew(C.sp, lv + sk('free_lv'), C.fabled); (S.run.freed = S.run.freed || []).push({ sp: C.sp, name: mon.name, fabled: !!C.fabled }); stat('freed'); if (S.vq && typeof S.vq.rowan === 'number') { S.vq.rowan++; questUi(); }   /* Find the Missing Companions */
    for (const im of c.cage) this.tweens.add({ targets: im, alpha: 0, y: im.y + 6, duration: 400, onComplete: () => im.destroy() }); this.room.grid[C.y][C.x] = 0; this.tweens.killTweensOf(c.spr);
    this.fx(c.spr.x, c.spr.y - 14, 'level_up'); this.tweens.add({ targets: c.spr, y: c.spr.y - 8, duration: 160, yoyo: true, repeat: 2, onComplete: () => this.tweens.add({ targets: c.spr, alpha: 0, duration: 500, delay: 300, onComplete: () => c.spr.destroy() }) });
    save(); rwHud(true, this); useBtn();
    modal(`<h2>${C.fabled ? 'A Fabled ' : ''}${P.name}!</h2><div style="display:flex;gap:12px;align-items:center"><div>${monPic(C.sp, 64)}</div><p style="margin:0">You pull the thorns apart and ${P.name} tumbles out: ${P.blurb}<br><small>${P.type} · ${ROLES[P.role].name} · Level ${lv} · Farm job: ${JOBS[P.type].name}${P.standin ? ' · its walking sprite is still to come' : ''}</small></p></div>
      <div class="row" style="justify-content:flex-end"><button class="mbtn go" id="mClose">Welcome it</button></div>`, () => { $('mClose').onclick = () => { closeModal(); monGrant(mon); }; }); }
  // words from inside Bram's cage, over his head
  cageSay(t) { const b = this.bram; if (!b || b.free || !b.spr || !b.spr.active) return; if (b.say && b.say.active) b.say.destroy();
    const x = this.add.text(b.spr.x, b.spr.y + 6, t, { fontFamily: 'Fable, Georgia, serif', fontStyle: 'bold', fontSize: '8px', color: '#FCE7A8', stroke: '#3A3A50', strokeThickness: 3, align: 'center', wordWrap: { width: 112 } }).setOrigin(.5, 0).setResolution(4).setDepth(9999); b.say = x;
    this.tweens.add({ targets: x, alpha: 0, y: x.y - 6, delay: 1900, duration: 400, onComplete: () => x.destroy() }); }
  // scene 12: Bram introduces himself through the thorns; pressing again opens the cage
  freeBram() {
    const b = this.bram; if (b.who && b.who !== 'bram') return this.freeVillager();
    if (!this.cleared) return toast((rwRegK() === 'hollows' ? "Deal with the swamp's foes first!" : 'Deal with the goblins first!'), 1200);
    if (!b.met) return this.guideTalk([["{shock}Well, I'll be!", "{laugh}An actual person! I was beginning to think I'd have to teach these goblins how to hold a proper conversation."], ["{happy}Bram Ironwood. Blacksmith.", "{think}I'd shake your hand, but there's a slight problem."]],
      () => { b.met = 1; rwHud(true, this); toast('Free Bram: face the cage and press the button', 2400); }, 'Bram');
    b.free = true; for (const c of b.cage) this.tweens.add({ targets: c, alpha: 0, y: c.y + 6, duration: 400, onComplete: () => c.destroy() });
    this.room.grid[this.room.rescue[1]][this.room.rescue[0]] = 0; this.fx(b.spr.x, b.spr.y - 20, 'level_up'); rwHud(true, this);
    this.time.delayedCall(600, () => this.guideTalk([["{happy}That's better!", "{think}Now, where exactly did you come from?"], ["{happy}A fine-looking Bloombeast you've got there.", "{shock}Wait. You came through the Rootgate?", "{happy}It's open again?", "{laugh}Well, what are we standing around for? I've got a workshop to get back to!"]], () => {
        S.villagers = S.villagers || {}; S.villagers.bram = 1; S.run.rescued = 1; save(); toast('Bram Ironwood rescued!', 2400);
        b.spr.play('b_walk_up'); this.tweens.add({ targets: b.spr, y: b.spr.y - 40, alpha: 0, duration: 1600, delay: 500, onComplete: () => b.spr.destroy() }); rwHud(true, this);
        if (S.run.tut) { S.intro = 'loop'; S.quest = { i: 0, n: {} }; save(); this.time.delayedCall(2200, () => { toast('The Rootgate pulls you both home', 2000); this.time.delayedCall(900, () => rwGoHome('extract')); }); } }, 'Bram'));
  }

  // Iris, Rowan and Abel: a word through the thorns, then the cage opens and they set off for Hollis's camp
  freeVillager() { const b = this.bram, who = b.who, F = RW_FREE[who], first = VILLAGER[who].split(' ')[0];
    if (!(this.cleared || this.won)) return toast(this.room.kind === 'guardian' ? `Beat ${EN[rwR().boss].name} first!` : (rwRegK() === 'hollows' ? "Deal with the swamp's foes first!" : 'Deal with the goblins first!'), 1400);
    if (!b.met) return this.guideTalk(F.met, () => { b.met = 1; rwHud(true, this); toast(`Free ${first}: face the cage and press the button`, 2400); }, first);
    b.free = true; for (const c of b.cage) this.tweens.add({ targets: c, alpha: 0, y: c.y + 6, duration: 400, onComplete: () => c.destroy() });
    this.room.grid[this.room.rescue[1]][this.room.rescue[0]] = 0; this.fx(b.spr.x, b.spr.y - 20, 'level_up'); rwHud(true, this);
    this.time.delayedCall(600, () => this.guideTalk(F.free, () => {
      S.villagers = S.villagers || {}; S.villagers[who] = 1; S.run.rescued = who; S.vq = S.vq || {}; S.vq[who] = F.quest; save(); questUi(); toast(`${VILLAGER[who]} rescued!`, 2400);
      if (this.anims.exists(npcAnim(who) + 'walk_up')) b.spr.play(npcAnim(who) + 'walk_up'); this.tweens.add({ targets: b.spr, y: b.spr.y - 40, alpha: 0, duration: 1600, delay: 500, onComplete: () => b.spr.destroy() }); rwHud(true, this); }, first)); }

  // ---- fighting: the run's own settlement on a knock-out, drops, and the room clearing ----
  hurtHero(dmg, from, hazard = false) {
    if ((this.heroInv || 0) > this.time.now && this.dodgeAt && this.time.now - this.dodgeAt < perfMs()) this.perfectDodge();
    if ((this.heroInv || 0) > this.time.now || this.sleeping) return;
    if (!hazard && this.blocking) { dmg = shieldDamage(this, from, dmg); if (!dmg) return; }
    this.heroInv = this.time.now + 500; sfx('hurt'); if (stHas(this.p, 'exposed')) dmg *= STATUS.exposed.inc; dmg = heroTaken(dmg * armRes(wEl(from))) * (chalTw('glass') ? 1.5 : 1); this.roomHit = true;
    S.hero.hp = Math.max(0, S.hero.hp - dmg); this.floatNum(this.p.x, this.p.y - 34, dmg, '#ff8a8a'); this.cam.shake(80, .004); this.pspr.setTint(0xff9a9a); this.time.delayedCall(150, () => this.pspr.clearTint()); ui();
    if (S.hero.hp <= 0) relicRescue(S.run);
    else this.foeStatus('hero', wEl(from), dmg);
    if (S.hero.hp <= 0) { this.sleeping = true; for (const w of this.wilds) { w.aggro = false; w.cool = 1e9; }
      S.hero.hp = Math.round(heroMax() / 2); S.mon.hp = Math.max(S.mon.hp, Math.round(monMax() / 2)); S.mon.down = false; rwGoHome('defeat'); }
  }
  defeat(w) {
    Farm.prototype.defeat.call(this, w); if (!w.en) return; S.run.kills++; relicKill(S.run); if (w.aura) this.tweens.add({ targets: w.aura, alpha: 0, duration: 500, onComplete: () => w.aura.destroy() });
    const drops = {}, r = Math.random(), add = (id, n) => { if (ITEMS[id]) drops[id] = (drops[id] || 0) + n; };
    const SW = rwRegK() === 'hollows', RG = rwRegK();   /* the Sunken Hollows' loot (the loot plan, 10 Dec 2026) */
    if (w.en.boss && SW) { add('amber', 4); add('iron_ore', 8); add('crystal', 3); add('gold_ore', 2); S.gold += 300; }
    else if (w.en.boss) { add('amber', 2); add('iron_ore', 6); add('crystal', 2); add('copper_ore', 6); S.gold += 150; }
    else if (w.en.elite && !w.small && SW) { add('iron_ore', 3); if (r < .5) add('amber', 1); else add('peat', 2); if (S.run.depth >= 6 && Math.random() < .25) add('gold_ore', 1); }
    else if (w.en.elite && !w.small) { add('copper_ore', 3); if (r < .5) add('amber', 1); else if (oreOk('iron', S.run.depth)) add('iron_ore', 2); else add('copper_ore', 2); }
    else if (w.en.trainer) { }
    else if (SW) { if (r < .3) add('bog_reed', 1 + (Math.random() < .5 ? 1 : 0)); else if (r < .45) add(Math.random() < .5 ? 'herb' : 'wild_mushroom', 1); else if (r < .55) add('wild_feather', 1); else if (r < .58 || (this.room.flav === 'danger' && r < .67)) add('amber', 1); }
    else { if (r < .35) add('fiber', 1 + (Math.random() < .3 ? 1 : 0)); else if (r < .5) add(Math.random() < .5 ? 'acorn' : 'pine_cone', 1); else if (r < .6) add('wild_feather', 1); else if (r < .63 || (this.room.flav === 'danger' && r < .72)) add('amber', 1); }
    // training treats (11 Dec 2026): elites sometimes a Bud, the guardian a Bloom every win and a Blossom the first time in each region (S.treatFirst, new field)
    if (w.en.elite && !w.small && Math.random() < .3) add(treatId(1), 1);
    if (w.en.boss) { add(treatId(2), 1); { const D = diffNow(); if (D.treat >= 0) add(treatId(D.treat), 1); } const TF = S.treatFirst = S.treatFirst || {}; if (!TF[rwRegK()]) { TF[rwRegK()] = 1; add(treatId(3), 1); } }
    // Runestones: the guardian's first defeat gives one of the region's element for sure (once ever), later defeats and elites a chance
    if (w.en.boss && SW) { if (!(S.runeFirst || {}).hollows) { (S.runeFirst = S.runeFirst || {}).hollows = 1; add(runeId(RUNE_REGION.hollows, RUNE_FIRST_R), 1); this.time.delayedCall(1600, () => toast(`${EN[rwR().boss].name} dropped ${aOrAn(itemName(runeId(RUNE_REGION.hollows, RUNE_FIRST_R)))}!`, 3200)); }
      else if (Math.random() < RUNE_REPEAT) add(runeId(RUNE_REGION.hollows, 0), 1); }
    else if (w.en.boss) { if (!(S.runeFirst || {}).rootwood && !(skS().bosses.rootwood && S.runeQ)) { (S.runeFirst = S.runeFirst || {}).rootwood = 1; add(runeId(RUNE_REGION.rootwood, RUNE_FIRST_R), 1); this.time.delayedCall(1600, () => toast(`The Chief dropped a ${itemName(runeId(RUNE_REGION.rootwood, RUNE_FIRST_R))}! ${S.runeQ === 'stone' ? 'Take it to Bram.' : 'Bram might know what it is.'}`, 3200)); }
      else if (Math.random() < RUNE_REPEAT) add(runeId(RUNE_REGION.rootwood, 0), 1); }
    else if (w.en.elite && Math.random() < RUNE_ELITE) add(runeId(SW && Math.random() < .5 ? 'Tide' : EL.order[Math.floor(Math.random() * EL.order.length)], 0), 1);
    // found gear and guardian gear (8 Dec 2026): elites can drop a rare design (a Burning elite's carries an element), the guardian its set
    if (w.en.elite && !w.small && Math.random() < FOUND_ODDS.elite) { const f = foundPick('elite', S.run.depth, { el: w.twist === 'burn' }); if (f) add(f, 1); }
    if (w.en.boss) stat(SW ? 'bogmother' : 'chief');
    if (w.en.boss) for (const id of guardDrop(RG, !((S.gGot || {})[RG] || []).length)) { add(id, 1); this.time.delayedCall(2400, () => toast(`${SW ? EN[rwR().boss].name : 'The Chief'} dropped ${aOrAn(itemName(id))}!`, 3000)); }
    const got = {}; for (const [id, n] of Object.entries(drops)) { const k = rwGain(id, n); if (k) got[id] = k; }
    for (const id of GUARD_GEAR[RG] || []) if (got[id]) ((S.gGot = S.gGot || {})[RG] = S.gGot[RG] || []).push(id);
    if (Object.keys(got).length) this.pop(Math.floor(w.x / T), Math.floor((w.y - 4) / T), got);
    if (w.en.boss) { skBoss(RG); return this.time.delayedCall(900, () => this.victory()); }
    if (w.twist === 'split') this.splitFoe(w);
    if (w.en.trainer && this.trainer) this.trainerNext(w);
    this.time.delayedCall(50, () => this.checkClear());
  }
  checkClear() { if (this.sealed && !this.wilds.some(w => w.hp > 0 && w.en)) this.afterClear(); rwHud(true, this); }
  victory() { this.won = true; SND.jingle('victory'); for (const w of this.wilds) if (w.hp > 0) { w.hp = 0; this.defeat(w); } this.afterClear();
    const n = this.room.w; this.portal = [n / 2 * T, 7 * T]; if(!calmBloom()) this.cam.flash(500, 230, 255, 240); this.fx(this.portal[0], this.portal[1] - 10, 'level_up');
    toast(`The Rootgate's light opens where ${rwR().short} fell. Step into it to go home.`, 3200); rwHud(true, this); bountyEv('guardian'); chalWin(); save(); if (rwRegK() === 'hollows') shVictory(this); }
  update(t, ms) {
    if (this.redirect || this._hs) return;
    const dt = Math.min(.05, ms / 1000) * (this._slow || 1), p = this.p, n = this.room.h;
    Farm.prototype.update.call(this, t, ms);
    // the room seals once you're past the arrival pocket
    if (!this.cleared && !this.sealed && p.ty < n - 4 && this.wilds.some(w => w.hp > 0)) this.seal();
    // the guardian (7 Dec 2026, the developer's yes): it doesn't flinch; your hits fill a stagger bar that dazes it for a moment. It has three
    // telegraphed moves (bossSlam, bossRoots, bossCharge); at half health it calls wolves and turns quicker, and starts to charge.
    for (const w of this.wilds) { if (!w.en || !w.en.boss) continue;
      if (w.hp <= 0) { if (w.move) { w.move.cancel(); w.move = null; } continue; }
      if (!w.aggro) continue; const ph2 = w.hp <= w.max / 2;
      w.poise = Math.max(0, (w.poise || 0) - w.max * BOSS_POISE_FADE * dt);
      if (w.act === 'stagger') { w.stT -= dt; if (w.stT <= 0) { w.act = null; w.t = .6; w.poise = 0; this.idleMon(w, w.spr); } continue; }
      if (w.act === 'charge') { this.chargeTick(w, dt); continue; }
      w.slam -= dt;
      if (w.slam <= 0 && !w.act && !stStun(w)) { const all = ph2 ? ['slam', 'roots', 'charge'] : ['slam', 'roots'], pick = all.filter(m => m !== w.last); const mv = pick[Math.floor(Math.random() * pick.length)];
        w.last = mv; w.slam = ph2 ? rnd(3, 4.5) : rnd(4.5, 6); if (mv === 'slam') this.bossSlam(w, ph2); else if (mv === 'roots') this.bossRoots(w, ph2); else this.bossCharge(w); }
      if (!w.called && ph2 && rwRegK() === 'hollows' && shS().bell) { w.called = true; toast("Marigold's bell rings in your pack. The Bog Mother freezes... then the black takes her again.", 3200); this.bossStagger(w, 2.4, 'She remembers'); }   /* the story's beat at half health */
      if (!w.called && ph2) { w.called = true; toast(`${EN[rwR().boss].name} roars! It is angry now.`, 1800); this.cam.shake(250, .006); sfx('growl'); for (const [dx, dy] of [[-4, 2], [4, 2]]) { const f = this.addFoe(rwRegK() === 'hollows' ? 'en_sh_hound' : 'en_wolf', Math.round(w.x / T) + dx, Math.round(w.y / T) + dy); f.cool = 0; f.aggro = true; f.target = 'hero'; this.fx(f.x, f.y - 10, 'shadow_puff'); } } }
    // elite twists (7 Dec 2026): a Burning elite leaves fire on the ground behind it; a Shielding one wraps the foes near it in a blue ring
    { const now = this.time.now, g = this.twistG || (this.twistG = this.add.graphics().setDepth(-1.5)); g.clear();
      for (const w of this.wilds) { if (w.hp <= 0 || !w.twist) continue;
        if (w.twist === 'burn' && w.aggro && (w.burnT = (w.burnT || 0) - dt) <= 0) { w.burnT = .45; this.patches.push({ x: w.x, y: w.y - 1, t: 3.5 }); }
        if (w.twist === 'shield') for (const o of this.wilds) if (o !== w && o.hp > 0 && o.en && Math.hypot(o.x - w.x, o.y - w.y) < SHIELD_R) { g.lineStyle(1.5, 0x8FD3F4, .8 + .2 * Math.sin(now / 120)).strokeEllipse(o.x, o.y - 1, 22, 9); } }
      this.patches = this.patches.filter(f => (f.t -= dt) > 0);
      for (const f of this.patches) { const a = Math.min(1, f.t / 1.2); g.fillStyle(0xE8862A, .35 * a).fillEllipse(f.x, f.y, 22, 9); g.fillStyle(0xF8D239, .35 * a).fillEllipse(f.x, f.y, 11, 4);
        if (Math.hypot((p.x - f.x) / 11, (p.y - f.y) / 5) < 1 && (this.fireHurtT || 0) < now) { this.fireHurtT = now + 650; const src = this.wilds.find(w => w.twist === 'burn') || null; this.hurtHero(Math.max(2, Math.round(dmgCalc(src ? wAtk(src) * .35 : 6, heroDef()))), src, true); } } }
    // foes keep their distance from each other instead of piling onto one spot
    { const L = this.wilds.filter(w => w.hp > 0 && w.en);
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = (a.en.boss || b.en.boss) ? 22 : (a.en.elite || b.en.elite) ? 18 : 14;
        if (d >= min) continue; const k = (min - d) / 2 * Math.min(1, dt * 12), ux = d > .01 ? dx / d : Math.cos(i * 2.4 + j), uy = d > .01 ? dy / d : Math.sin(i * 2.4 + j);
        if (!a.en.boss) this.moveBy(a, -ux * k, -uy * k); if (!b.en.boss) this.moveBy(b, ux * k, uy * k); } }
    { const m = this.mon; if (!S.mon.job && S.named && !this.free(m.x, m.y) && !this.going) { m.x = p.x; m.y = p.y; } }
    discoveryTick(this,dt);
    // the main button shows a hand when you face something to use, otherwise your attack
    { const [fx, fy] = this.front(p), room = this.room, at = (b) => b && fx >= b[0] && fx < b[0] + (b[2] || 1) && fy >= b[1] && fy < b[1] + (b[3] || 1);
      const f = !!(trialFace(this, fx, fy) || discoveryNear(this) || at(room.shrine) || (this.trader && at(room.trader)) || (this.chest && !this.chest.open && at(room.chest)) || (this.trainer && at([this.trainer.x, this.trainer.y])) || (this.stone && room.extract && at(room.extract)) || (this.bram && !this.bram.free && at(room.rescue)) || (this.plans && room.plans && at(room.plans)) || (this.crit && !this.crit.free && at([room.creature.x, room.creature.y])) || (this.portal && Math.hypot(this.portal[0] - (fx * T + 8), this.portal[1] - (fy * T + 8)) < 20) || this.nodes.some(q => !q.gone && !q.lock && q.x === fx && q.y === fy));
      if (f !== this.facing) { this.facing = f; useBtn(); } }
    { const b = this.wilds.find(w => w.en && w.en.boss), el = $('boss'), show = !!b && b.aggro && b.hp > 0;
      if (show !== this.bossShown) { this.bossShown = show; el.style.display = show ? 'block' : 'none'; $('bossN').textContent = b ? b.en.name : ''; }
      if (show && b.hp !== this.bossHp) { this.bossHp = b.hp; $('bossHp').style.width = (b.hp / b.max * 100) + '%'; }
      if (show) { const dz = b.act === 'stagger', f = dz ? b.stT / BOSS_DAZE : Math.min(1, (b.poise || 0) / (b.max * BOSS_POISE)), v = Math.round(f * 100);
        if (v !== this.bossSt) { this.bossSt = v; $('bossSt').style.width = v + '%'; } el.classList.toggle('dazed', dz); } }
    trialTick(this, dt);
    rwTick(this, dt);
  }
  // ---- the guardian's moves ----
  bossHit(w, dmg, from) {   // a hit: a white flash, and the stagger bar fills (not while it's already dazed)
    const sp = w.spr; sp.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL); this.time.delayedCall(70, () => { if (sp.active) sp.setTintMode(Phaser.TintModes.MULTIPLY).clearTint(); });
    if (w.hp <= 0 || w.act === 'stagger') return; w.aggro = true; w.poise = (w.poise || 0) + dmg * (from && from !== this.p ? BOSS_POISE_MON : 1);
    if (w.poise >= w.max * BOSS_POISE) this.bossStagger(w, BOSS_DAZE, 'Staggered!'); }
  bossStagger(w, secs, say) { if (w.move) { w.move.cancel(); w.move = null; } w.act = 'stagger'; w.stT = secs; w.poise = 0; w.slam = Math.max(w.slam, 1.5);
    w.spr.anims.timeScale = 1; w.spr.play(w.sp + '_hit');   /* it holds the last frame of its hurt pose while dazed */
    this.dazeMark(w, secs); bloomBurst(this,w.x,w.y-29,0xffda6a,'spark',10); popNum(this, w.x, w.y - 46, say, '#F8D239', 9, 900); this.cam.shake(120, .005); sfx('crit'); }
  // the slam: a red ring under you fills, then bursts (quicker at half health)
  bossSlam(w, ph2) { const p = this.p, tx = p.x, ty = p.y - 4, ring = this.add.graphics().setDepth(-1), N = ph2 ? 24 : 33; let k = 0;
    const tick = this.time.addEvent({ delay: 30, repeat: N, callback: () => { k++; ring.clear(); ring.fillStyle(0xCB2A2A, .12 + k / N * .2).fillEllipse(tx, ty, 76 * k / N, 30 * k / N); ring.lineStyle(1, 0xFCE7A8, .8).strokeEllipse(tx, ty, 76, 30);
      if (k >= N) { ring.destroy(); w.move = null; this.fx(tx, ty - 6, 'rock_smash'); this.fx(tx - 18, ty - 2, 'rock_smash'); this.fx(tx + 18, ty - 2, 'rock_smash'); this.cam.shake(220, .008); sfx('boom');
        if (w.hp > 0 && Math.hypot((p.x - tx) / 38, (p.y - 4 - ty) / 15) < 1) this.hurtHero(dmgCalc(wAtk(w) * 1.4, heroDef()), w);
        if (!S.mon.down && !S.mon.job && Math.hypot((this.mon.x - tx) / 38, (this.mon.y - 4 - ty) / 15) < 1) this.hurtMon(dmgCalc(wAtk(w), monStat('def')), wEl(w)); } } });
    w.move = { cancel: () => { tick.remove(); ring.destroy(); } };
    w.spr.play(w.sp + '_atk_' + w.dir); w.act = 'strike'; w.spr.once('animationcomplete', () => { if (w.act === 'strike') w.act = null; }); }
  // thorn roots: a line of marks runs out towards you and bursts one after another (three lines at half health)
  bossRoots(w, ph2) { const p = this.p, a0 = Math.atan2(p.y - 4 - w.y, p.x - w.x), bits = [], evs = []; let hitP = false, hitM = false;
    w.act = 'cast'; w.dir = this.dirOf(p.x - w.x, p.y - w.y, w.dir); w.spr.play(w.sp + '_atk_' + w.dir); this.time.delayedCall(700, () => { if (w.act === 'cast') { w.act = null; this.idleMon(w, w.spr); } });
    const ek = elFxKey('Leaf'), lines = ph2 ? [0, -.45, .45] : [0];
    for (const da of lines) { const ux = Math.cos(a0 + da), uy = Math.sin(a0 + da);
      for (let i = 0; i < (ph2 ? 8 : 9); i++) { const x = w.x + ux * (18 + i * 15), y = w.y + uy * (18 + i * 15); if (this.solidAt(Math.floor(x / T), Math.floor((y - 2) / T))) break;
        evs.push(this.time.delayedCall(i * 90, () => { const m = this.add.graphics().setDepth(-1); m.lineStyle(1, 0xFCE7A8, .9).strokeEllipse(x, y, 20, 9); m.fillStyle(0xCB2A2A, .25).fillEllipse(x, y, 20, 9); bits.push(m);
          this.tweens.add({ targets: m, alpha: { from: .5, to: 1 }, duration: 160, yoyo: true, repeat: 1 }); }));
        evs.push(this.time.delayedCall(i * 90 + 650, () => { if (ek) this.elFx(ek, 'burst', x, y + 2); else this.fx(x, y - 6, 'rock_smash'); if (i % 3 === 0) sfx('mine');
          if (w.hp <= 0) return; if (!hitP && Math.hypot((p.x - x) / 12, (p.y - 3 - y) / 7) < 1) { hitP = true; this.hurtHero(dmgCalc(wAtk(w) * 1.1, heroDef()), w); }
          if (!hitM && !S.mon.down && !S.mon.job && Math.hypot((this.mon.x - x) / 12, (this.mon.y - 3 - y) / 7) < 1) { hitM = true; this.hurtMon(dmgCalc(wAtk(w) * .9, monStat('def')), wEl(w)); } })); } }
    const clean = () => { for (const m of bits) if (m.active) m.destroy(); }; evs.push(this.time.delayedCall(9 * 90 + 720, () => { clean(); if (w.move && w.move.roots) w.move = null; }));
    w.move = { roots: 1, cancel: () => { evs.forEach(e => e.remove()); clean(); if (w.act === 'cast') w.act = null; } }; }
  // the charge: a band on the ground shows where it will run, then it runs; a wall it runs into dazes it
  bossCharge(w) { const p = this.p, dx = p.x - w.x, dy = p.y - w.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d; let L = 0;
    while (L < 7 * T && this.free(w.x + ux * (L + 4), w.y + uy * (L + 4))) L += 4;
    w.dir = this.dirOf(ux, uy, w.dir); this.idleMon(w, w.spr); w.act = 'cast';
    const g = this.add.graphics().setDepth(-1), ang = Math.atan2(uy, ux); let k = 0;
    const draw = () => { g.clear(); g.fillStyle(0xCB2A2A, .1 + k * .25); g.lineStyle(1, 0xFCE7A8, .5 + k * .4);
      const px = -uy * 11, py = ux * 11, ex = w.x + ux * (L + 10), ey = w.y - 3 + uy * (L + 10), sx = w.x, sy = w.y - 3; g.beginPath(); g.moveTo(sx + px, sy + py); g.lineTo(ex + px, ey + py); g.lineTo(ex - px, ey - py); g.lineTo(sx - px, sy - py); g.closePath(); g.fillPath(); g.strokePath(); };
    const ex = this.add.text(w.x, w.y - 40, '!', { fontFamily: 'Fable, Georgia, serif', fontStyle: 'bold', fontSize: '16px', color: '#CB2A2A', stroke: '#3A3A50', strokeThickness: 3 }).setOrigin(.5).setDepth(9999).setResolution(4);
    const tw = this.tweens.addCounter({ from: 0, to: 1, duration: 800, onUpdate: t => { k = t.getValue(); draw(); w.spr.x = w.x + (Math.random() - .5) * 1.5; } });
    const go = this.time.delayedCall(800, () => { g.destroy(); ex.destroy(); w.spr.x = w.x; if (w.hp <= 0) return; w.act = 'charge'; w.ch = { ux, uy, left: L, hitP: false, hitM: false }; sfx('swing'); w.spr.play(w.sp + '_walk_' + w.dir, true); w.spr.anims.timeScale = 2.2; });
    w.move = { cancel: () => { tw.remove(); go.remove(); if (g.active) g.destroy(); if (ex.active) ex.destroy(); w.spr.x = w.x; w.spr.anims.timeScale = 1; w.ch = null; } }; }
  chargeTick(w, dt) { const c = w.ch, p = this.p, m = this.mon; if (!c) { w.act = null; return; }
    const st = Math.min(c.left, 290 * dt), x0 = w.x, y0 = w.y; this.moveBy(w, c.ux * st, c.uy * st); c.left -= st; const moved = Math.hypot(w.x - x0, w.y - y0);
    if ((this._dust = (this._dust || 0) + dt) > .06) { this._dust = 0; const q = this.add.ellipse(w.x, w.y, 8, 4, 0xC9B48A, .7).setDepth(-1); this.tweens.add({ targets: q, alpha: 0, scale: 1.8, duration: 300, onComplete: () => q.destroy() }); }
    if (!c.hitP && Math.hypot(p.x - w.x, p.y - w.y) < 18) { c.hitP = true; this.hurtHero(dmgCalc(wAtk(w) * 1.3, heroDef()), w); }
    if (!c.hitM && !S.mon.down && !S.mon.job && Math.hypot(m.x - w.x, m.y - w.y) < 18) { c.hitM = true; this.hurtMon(dmgCalc(wAtk(w) * 1.1, monStat('def')), wEl(w)); }
    if (c.left <= 0 || moved < st * .5) { w.spr.anims.timeScale = 1; w.ch = null; w.move = null; this.fx(w.x + c.ux * 8, w.y - 8 + c.uy * 8, 'rock_smash'); this.cam.shake(140, .006);
      if (moved < st * .5 && c.left > 8) this.bossStagger(w, 1.4, 'Thud!'); else { w.act = null; w.t = .8; this.idleMon(w, w.spr); } } }
}
// the guardian's stagger: damage worth BOSS_POISE of its health dazes it for BOSS_DAZE seconds; the bar drains BOSS_POISE_FADE of its health a second
const BOSS_POISE = .35, BOSS_DAZE = 1.8, BOSS_POISE_FADE = .02, BOSS_POISE_MON = .5;   /* 7 Dec audit: was .2 and 2.2 s; your Bloombeast's hits fill it at half rate */

// harvest nodes: what they look like, the swing, how many hits, what they give
// a felled tree leaves a stump its own size (the big rooted stump is a harvestable of its own)
const rwStumpOf = nd => { const k = nd.tex || (nd.spr && nd.spr.texture.key) || ''; return k === 'sh_willow_s' ? 'sh_stump_water' : k === 'ironbark' || (rwND(nd.k) && rwND(nd.k).need) ? 'stump_ironbark' : k.includes('pine') ? 'stump_pine' : 'stump_oak'; };
// Rootwood's expedition-only tree and crop (project doc farm-tie-in): the chance of a seed from one tree or one wild plant, and how many
// forage spots in nine are a wild Glowroot. Balance: change only with the developer's say.
const RW_SEED = { ironbark: .12, glowroot: .3, herb: .2, wild: 9 };   /* the economy check, 10 Dec 2026: ironbark .12 (was .06), glowroot .3 (was .08), herb seeds new */
const RW_NODE = {
  // the developer, 6 Dec 2026: the farm has plenty of wood and stone, so Rootwood's trees are Ironbark (logs, and they need the copper axe),
  // its stumps are lilac herb grass (Medicinal Herb, for healers), and its rocks give more copper and less stone
  tree: { tex: ['ironbark'], anim: 'chop', hp: 4, tree: 1, need: 'copper_axe', chip: 0xB5754D, drop: () => ({ ironbark_log: 2 + Math.floor(Math.random() * 2), ...(Math.random() < RW_SEED.ironbark * (1 + sk('rare_find') / 100) ? { ironbark_seed: 1 } : {}) }) },   /* now and then an Ironbark seed falls */
  stump: { tex: ['rw_herb_b', 'rw_herb_d', 'rw_herb_c'], anim: 'pick', hp: 1, chip: 0xB58AD6, drop: () => ({ herb: 2 + (Math.random() < .35 ? 1 : 0), ...(Math.random() < .3 ? { fiber: 1 } : {}), ...(Math.random() < RW_SEED.herb * (1 + sk('rare_find') / 100) ? { seed_herb: 1 } : {}) }) },   /* 2-3 herbs (was 1-2) and now and then a seed, 10 Dec 2026 */
  rock: { tex: ['rw_rock_a', 'rw_rock_b', 'rw_rock_c', 'rw_rock_d'], anim: 'mine', hp: 2, chip: 0x978072, drop: () => ({ stone: 1 + Math.floor(Math.random() * 2), ...(Math.random() < .5 ? { copper_ore: 1 + (Math.random() < .3 ? 1 : 0) } : {}) }) },
  copper: { tex: ['o_copper_rock'], anim: 'mine', hp: 3, chip: 0xCA8854, drop: f => ({ copper_ore: 2 + Math.floor(Math.random() * 2) + (f === 'ore' ? 1 : 0), stone: 1 }) },
  iron: { tex: ['o_iron_rock'], anim: 'mine', hp: 4, chip: 0x9DA3B7, drop: () => ({ iron_ore: 2 + Math.floor(Math.random() * 2), stone: 1 }) },
  crystal: { tex: ['rw_crystal_a', 'rw_crystal_c'], anim: 'mine', hp: 3, chip: 0x5BC9D2, drop: () => ({ crystal: 1 + (Math.random() < .3 ? 1 : 0) }) },
  forage: { tex: ['dc_mush_big', 'rw_mush_patch', 'dc_mush_red'], anim: 'pick', hp: 1, chip: 0xF2B22B, drop: () => (Math.random() < .55 ? { wild_mushroom: 1 + (Math.random() < .3 ? 1 : 0) } : Math.random() < .5 ? { hazelnut: 2 } : { chanterelle: 1 }) },
  glowroot: { tex: ['rw_glowroot'], anim: 'pick', hp: 1, chip: 0xFFD060, glow: 0xFFD060, drop: () => ({ glowroot: 1 + (Math.random() < .5 ? 1 : 0), ...(Math.random() < RW_SEED.glowroot * (1 + sk('rare_find') / 100) ? { seed_glowroot: 1 } : {}) }) },   /* wild Glowroot: Rootwood's own crop */
  nest: { tex: ['rw_nest'], anim: 'pick', hp: 1, chip: 0xAA8F5A, drop: () => ({ [eggOf()]: 1, ...(Math.random() < .4 ? { wild_feather: 1 } : {}) }) },   /* a Bloombeast nest: an egg to hatch at Rowan's ranch (src/training.js) */
  berry: { tex: ['o_hearthberry_bush'], anim: 'pick', hp: 1, chip: 0xCB2A2A, drop: () => ({ hearthberry: 2 + Math.floor(Math.random() * 2), ...(Math.random() < .3 ? { blackberry: 2 } : {}) }) },
};

// the Sunken Hollows' nodes (the loot plan, 10 Dec 2026): the same spots as the Rootwood's (so layouts don't change), giving the swamp's own things.
// tree = Mirewillow (needs the iron axe), stump = a reed bed, rock = a mud mound (bog iron and peat), glowroot = a wild Marshlily. Starting values.
const SH_SEED = { mirewillow: .12, bulb: .05, lily: .3 };
const SH_NODE = {
  tree: { tex: ['sh_willow_s'], anim: 'chop', hp: 5, tree: 1, need: 'iron_axe', chip: 0x9BC246, drop: () => ({ mirewillow_log: 2 + Math.floor(Math.random() * 2), ...(Math.random() < SH_SEED.mirewillow * (1 + sk('rare_find') / 100) ? { mirewillow_seed: 1 } : {}) }) },
  stump: { tex: ['sh_reeds', 'sh_cattails', 'sh_reeds'], anim: 'pick', hp: 1, chip: 0xC8D070, drop: () => ({ bog_reed: 2 + Math.floor(Math.random() * 3), ...(Math.random() < SH_SEED.bulb * (1 + sk('rare_find') / 100) ? { seed_marshlily: 1 } : {}) }) },
  rock: { tex: ['sh_rocks', 'sh_boulder'], anim: 'mine', hp: 2, chip: 0x6B4B30, drop: () => ({ iron_ore: 1 + (Math.random() < .5 ? 1 : 0), peat: 1 + (Math.random() < .5 ? 1 : 0) }) },
  forage: { tex: ['sh_mush_purple', 'sh_mush_orange'], anim: 'pick', hp: 1, chip: 0xB07BE0, drop: () => (Math.random() < .6 ? { wild_mushroom: 1 + (Math.random() < .3 ? 1 : 0) } : { herb: 1 + (Math.random() < .4 ? 1 : 0) }) },
  glowroot: { tex: ['sh_lily_white'], anim: 'pick', hp: 1, chip: 0xEBE4F2, glow: 0xEBE4F2, drop: () => ({ seed_marshlily: 1, ...(Math.random() < SH_SEED.lily ? { marshlily: 1 } : {}) }) },
};
const rwND = k => (rwRegK() === 'hollows' && SH_NODE[k] && SH_NODE[k].tex.every(t => ASSETS[t])) ? SH_NODE[k] : RW_NODE[k];

// ---------- drawing a room ----------
function rwGround(sc, room) {
  sc.wat = null; if (rwSwamp()) return shGround(sc, room);
  const w = room.w, h = room.h, key = 'rwg', tt = sc.textures; if (tt.exists(key)) tt.remove(key);
  const cv = tt.createCanvas(key, w * T, h * T), g = cv.context; g.imageSmoothingEnabled = false;
  const img = tt.get('terrain').getSourceImage(), SETS = { 1: [0, 0], 2: [16, 0] };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const tile = (tx, ty) => g.drawImage(img, tx * T, ty * T, T, T, x * T, y * T, T, T); tile(3, 2);
    const v = room.ter[y][x]; if (!v) continue;
    const same = (i, j) => i < 0 || j < 0 || i >= w || j >= h || room.ter[j][i] === v;
    const N = same(x, y - 1), S2 = same(x, y + 1), E = same(x + 1, y), Wt = same(x - 1, y); const [ox, oy] = SETS[v]; let px = 1, py = 1;
    if (!N && !Wt) [px, py] = [0, 0]; else if (!N && !E) [px, py] = [2, 0]; else if (!S2 && !Wt) [px, py] = [0, 2]; else if (!S2 && !E) [px, py] = [2, 2];
    else if (!N) [px, py] = [1, 0]; else if (!S2) [px, py] = [1, 2]; else if (!Wt) [px, py] = [0, 1]; else if (!E) [px, py] = [2, 1];
    else if (!same(x + 1, y + 1)) [px, py] = [3, 0]; else if (!same(x - 1, y + 1)) [px, py] = [4, 0]; else if (!same(x + 1, y - 1)) [px, py] = [3, 1]; else if (!same(x - 1, y - 1)) [px, py] = [4, 1];
    tile(ox + px, oy + py);
  }
  // the forest floor: deeper greens than the valley, moss, leaf litter, and shade under the trees
  const W2 = w * T, H2 = h * T, id = g.getImageData(0, 0, W2, H2), d = id.data, { fbm, vn, hash, L2 } = VG;
  const F = [[26, 82, 73], [23, 112, 75], [38, 139, 73], [55, 133, 78], [71, 151, 87]], LEAF = [[202, 136, 84], [171, 74, 54], [232, 187, 91], [181, 117, 77]];
  const DIRT = [[123, 91, 58], [158, 132, 84], [170, 143, 90], [182, 156, 113]];
  const shadeAt = (px, py) => { const tx = px >> 4, ty = py >> 4; let m = 9; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const a = tx + i, b = ty + j; if (a < 0 || b < 0 || a >= w || b >= h || room.grid[b][a] === 1) m = Math.min(m, Math.hypot(i, j)); } return m; };
  const shadeT = []; for (let y = 0; y < h; y++) { shadeT.push([]); for (let x = 0; x < w; x++) shadeT[y].push(shadeAt(x * T + 8, y * T + 8)); }
  const tone = room.kind === 'guardian' ? -1 : 0;
  for (let py = 0; py < H2; py++) for (let px = 0; px < W2; px++) {
    const i = (py * W2 + px) * 4, grass = d[i] === 71 && d[i + 1] === 151 && d[i + 2] === 87, dirt = d[i] === 170 && d[i + 1] === 143 && d[i + 2] === 90; if (!grass && !dirt) continue;
    const tx = px >> 4, ty = py >> 4, sh = shadeT[ty][tx] + ((px & 15) - 8) / 40 + (hash(px, py) - .5) * .5;
    const nz = fbm(px / 11 + room.depth * 5, py / 11) + (hash(px, py) - .5) * .1, big = vn(L2, px / 60 + room.depth, py / 60);
    let c;
    if (grass) { let k = nz < .38 ? 2 : nz > .63 ? 4 : 3; if (big > .62 && nz > .5) k = 4; if (sh < 2.2) k -= 1; if (sh < 1.3) k -= 1; k = Math.max(0, Math.min(4, k + tone)); c = F[k];
      const hh = hash(px * 3, py * 7); if (hh > .996) c = [100, 182, 59]; else if (hh > .9925 && sh < 3.5) c = LEAF[Math.floor(hash(px, py * 3) * 4)]; else if (hh < .004) c = [155, 194, 70]; }
    else { const hh = hash(px * 5, py * 3), e = hash(px >> 1, py >> 1); c = nz < .3 && e < .6 ? DIRT[1] : nz > .7 && e > .5 ? DIRT[3] : DIRT[2]; if (hh > .992) c = LEAF[Math.floor(hash(px, py) * 4)]; else if (hh < .012) c = DIRT[0]; else if (hh < .02) c = [92, 74, 68]; }
    d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2];
  }
  g.putImageData(id, 0, 0); cv.refresh();
  sc.add.image(0, 0, key).setOrigin(0).setDepth(-10);
  // the dark beyond the trees
  const out = sc.add.graphics().setDepth(-11); out.fillStyle(0x0e2a22, 1).fillRect(-200, -200, w * T + 400, h * T + 400);
}

// ---------- the Sunken Hollows' look (10 Dec 2026, the developer's swamp art, cut by tools/art/cut_swamp.py) ----------
// A swamp room is planned and built exactly like a Rootwood one (same templates, same seed); only how it is drawn changes:
// marsh grass, mud paths with ragged edges, animated water with drawn banks, boardwalks where a path crosses water, willows
// and dead trees for the wall, reeds and lilies, and a heavier, greener air. Only the preview sets S.run.reg (rwStart('hollows')).
const rwSwamp = () => !!(S.run && S.run.reg === 'hollows' && ASSETS.sh_t_marsh_0 && ASSETS.sh_e_deep_0);
const SH_PREVIEW = () => { try { if (/hollows/.test(location.hash)) localStorage.setItem('btbHollows', '1'); return localStorage.getItem('btbHollows') === '1'; } catch (e) { return false; } };
// the water pieces sit on the corners between four tiles: which corners are water (top-left 8, top-right 4, bottom-left 2, bottom-right 1) -> [piece, mirrored]
const SH_EDGE = { 3: [0, 0], 12: [1, 0], 5: [2, 0], 10: [3, 0], 7: [4, 0], 11: [4, 1], 13: [5, 0], 14: [6, 0], 8: [7, 0], 4: [7, 1], 1: [9, 0], 2: [9, 1], 6: [6, 0], 9: [4, 0] };
const shWater = room => room.kind === 'guardian' || room.kind === 'roots' ? 'poison' : room.kind === 'ruins' || (room.kind === 'pond' && room.depth % 2) ? 'deep' : 'shallow';
function shGround(sc, room) {
  const w = room.w, h = room.h, tt = sc.textures, { hash, fbm } = VG, src = k => tt.get(k).getSourceImage();
  for (const k of ['rwg', 'rwbank', 'rww0', 'rww1', 'rww2', 'rww3']) if (tt.exists(k)) tt.remove(k);
  const wt = room.wtype = shWater(room), cause = room.cause || {};
  const wet = (x, y) => x >= 0 && y >= 0 && x < w && y < h && (room.ter[y][x] === 2 || !!cause[x + ',' + y]);
  const path = (x, y) => x >= 0 && y >= 0 && x < w && y < h && room.ter[y][x] === 1 && !cause[x + ',' + y];
  // 1. the ground: marsh grass (the plainer tiles more often), mud along the paths
  const cv = tt.createCanvas('rwg', w * T, h * T), g = cv.context; g.imageSmoothingEnabled = false;
  const MARSH = ['sh_t_marsh_1', 'sh_t_marsh_3', 'sh_t_marsh_5', 'sh_t_marsh_1', 'sh_t_marsh_3', 'sh_t_grass_1', 'sh_t_grass_5', 'sh_t_marsh_0', 'sh_t_marsh_2', 'sh_t_marsh_4', 'sh_t_marsh_6', 'sh_t_grass_3'].filter(k => tt.exists(k));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const r = hash(x * 7 + room.depth, y * 13), k = MARSH[Math.floor(r * r * MARSH.length)]; g.drawImage(src(k), x * T, y * T); }
  const W2 = w * T, H2 = h * T, id = g.getImageData(0, 0, W2, H2), d = id.data;
  const mud = Array.from({ length: 8 }, (_, i) => { const c = document.createElement('canvas'); c.width = c.height = 16; const x = c.getContext('2d'); x.drawImage(src('sh_t_mud_' + i), 0, 0); return x.getImageData(0, 0, 16, 16).data; });
  // how far each tile is from the wall of trees: shade under the canopy
  const shadeT = []; for (let y = 0; y < h; y++) { shadeT.push([]); for (let x = 0; x < w; x++) { let m = 9; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const a = x + i, b = y + j; if (a < 0 || b < 0 || a >= w || b >= h || room.grid[b][a] === 1) m = Math.min(m, Math.hypot(i, j)); } shadeT[y].push(m); } }
  const sT = (x, y) => shadeT[Math.max(0, Math.min(h - 1, y))][Math.max(0, Math.min(w - 1, x))];
  const shAt = (px, py) => { const fx = px / T - .5, fy = py / T - .5, x0 = Math.floor(fx), y0 = Math.floor(fy), ax = fx - x0, ay = fy - y0; return sT(x0, y0) * (1 - ax) * (1 - ay) + sT(x0 + 1, y0) * ax * (1 - ay) + sT(x0, y0 + 1) * (1 - ax) * ay + sT(x0 + 1, y0 + 1) * ax * ay; };
  const pv = (x, y) => path(x, y) ? 1 : 0, tone = room.kind === 'guardian' ? .82 : 1;
  const mudAt = (px, py) => { const fx = px / T - .5, fy = py / T - .5, x0 = Math.floor(fx), y0 = Math.floor(fy), ax = fx - x0, ay = fy - y0;
    const v = pv(x0, y0) * (1 - ax) * (1 - ay) + pv(x0 + 1, y0) * ax * (1 - ay) + pv(x0, y0 + 1) * (1 - ax) * ay + pv(x0 + 1, y0 + 1) * ax * ay; return v + (fbm(px / 5, py / 5) - .5) * .45; };
  const isMud = new Uint8Array(W2 * H2);
  for (let py = 0; py < H2; py++) for (let px = 0; px < W2; px++) if (mudAt(px, py) > .56) isMud[py * W2 + px] = 1;
  for (let py = 0; py < H2; py++) for (let px = 0; px < W2; px++) {
    const i = (py * W2 + px) * 4, tx = px >> 4, ty = py >> 4;
    if (isMud[py * W2 + px]) { const m = mud[Math.floor(hash(tx * 3, ty * 5 + 1) * 8)], j = ((py & 15) * 16 + (px & 15)) * 4; d[i] = m[j]; d[i + 1] = m[j + 1]; d[i + 2] = m[j + 2];
      const rim = !isMud[py * W2 + Math.max(0, px - 1)] || !isMud[py * W2 + Math.min(W2 - 1, px + 1)] || !isMud[Math.max(0, py - 1) * W2 + px] || !isMud[Math.min(H2 - 1, py + 1) * W2 + px];
      if (rim) { d[i] = d[i] * .72; d[i + 1] = d[i + 1] * .7; d[i + 2] = d[i + 2] * .75; } }
    const sh = shAt(px, py) + (hash(px, py) - .5) * .35, f = Math.max(.6, Math.min(1, .5 + sh * .17)) * tone;   /* smooth shade under the canopy (whole steps showed the tiles) */
    if (f < 1) { d[i] = d[i] * f; d[i + 1] = d[i + 1] * (f + .03); d[i + 2] = d[i + 2] * (f + .05); } }
  g.putImageData(id, 0, 0); cv.refresh(); sc.add.image(0, 0, 'rwg').setOrigin(0).setDepth(-10);
  // 2. the water: four frames of the water drawn on every corner that touches it, then the banks over them, then boardwalks
  const corner = (vx, vy) => (wet(vx - 1, vy - 1) ? 8 : 0) | (wet(vx, vy - 1) ? 4 : 0) | (wet(vx - 1, vy) ? 2 : 0) | (wet(vx, vy) ? 1 : 0);
  let any = false; for (let y = 0; y < h && !any; y++) for (let x = 0; x < w; x++) if (wet(x, y)) { any = true; break; }
  sc.wat = null; sc.watF = -1;
  if (any) {
    for (let f = 0; f < 4; f++) { const c = tt.createCanvas('rww' + f, w * T, h * T), x2 = c.context, im = src(`sh_w_${wt}_${f}`);
      for (let vy = 0; vy <= h; vy++) for (let vx = 0; vx <= w; vx++) if (corner(vx, vy)) x2.drawImage(im, vx * T - 8, vy * T - 8); c.refresh(); }
    sc.wat = sc.add.image(0, 0, 'rww0').setOrigin(0).setDepth(-9.6); sc.watF = 0;
    const b = tt.createCanvas('rwbank', w * T, h * T), bx = b.context; bx.imageSmoothingEnabled = false;
    for (let vy = 0; vy <= h; vy++) for (let vx = 0; vx <= w; vx++) { const m = corner(vx, vy); if (!m || m === 15) continue; let [n, flip] = SH_EDGE[m];
      if (n === 0 && hash(vx * 5, vy * 3) < .35) n = 8;
      const im = src(`sh_e_${wt}_${n}`), X = vx * T - 8, Y = vy * T - 8;
      if (flip) { bx.save(); bx.translate(X + 16, Y); bx.scale(-1, 1); bx.drawImage(im, 0, 0); bx.restore(); } else bx.drawImage(im, X, Y); }
    for (const k of Object.keys(cause)) { const [x, y] = k.split(',').map(Number), ns = cause[x + ',' + (y - 1)] || cause[x + ',' + (y + 1)] || path(x, y - 1) || path(x, y + 1), ew = cause[(x - 1) + ',' + y] || cause[(x + 1) + ',' + y] || path(x - 1, y) || path(x + 1, y);
      bx.drawImage(src(ns && !ew ? 'sh_t_board_1' : hash(x * 9, y * 5) < .08 ? 'sh_t_board_6' : 'sh_t_board_0'), x * T, y * T); }
    // the deck's edges: a dark rim where it meets water, its front face and a shadow on the water below, posts at the corners
    const pool = (x, y) => x >= 0 && y >= 0 && x < w && y < h && room.ter[y][x] === 2 && !cause[x + ',' + y];
    for (const k of Object.keys(cause)) { const [x, y] = k.split(',').map(Number), X = x * T, Y = y * T;
      bx.fillStyle = '#3A3A50'; if (pool(x, y - 1)) bx.fillRect(X, Y, 16, 1); if (pool(x - 1, y)) bx.fillRect(X, Y, 1, 16); if (pool(x + 1, y)) bx.fillRect(X + 15, Y, 1, 16);
      if (pool(x, y + 1)) { bx.fillStyle = '#5C4A44'; bx.fillRect(X, Y + 14, 16, 2); bx.fillStyle = '#3A3A50'; bx.fillRect(X, Y + 16, 16, 1); bx.fillStyle = 'rgba(12,33,27,.35)'; bx.fillRect(X, Y + 17, 16, 2);
        for (const px of [X + 1, X + 12]) if ((px === X + 1 && !cause[(x - 1) + ',' + y]) || (px === X + 12 && !cause[(x + 1) + ',' + y]) || hash(px, Y) < .3) { bx.fillStyle = '#6B5052'; bx.fillRect(px, Y + 16, 3, 3); bx.fillStyle = '#3A3A50'; bx.fillRect(px, Y + 19, 3, 1); } } }
    b.refresh(); sc.add.image(0, 0, 'rwbank').setOrigin(0).setDepth(-9.4); }
  const out = sc.add.graphics().setDepth(-11); out.fillStyle(0x0c211b, 1).fillRect(-200, -200, w * T + 400, h * T + 400);
}
// what the Rootwood's pieces become in the swamp: a key -> a list to pick from (by place, so a room always looks the same), or null to leave it out
const SH_BUSH = ['sh_reeds', 'sh_fern', 'sh_cattails', 'sh_fern_curl', 'sh_reeds', 'sh_moss_branch'];
const SH_SKIN = { rw_log0: ['sh_log'], rw_log1: ['sh_log'], rw_log2: ['sh_log_hollow'], dc_mush_big: ['sh_mush_orange'], dc_mush_red: ['sh_mush_purple'], dc_mush_blue: ['sh_mush_purple'],
  rw_boulder_a: ['sh_boulder'], rw_boulder_b: ['sh_rocks'], rw_boulder_g: ['sh_boulder'], rw_boulder_h: ['sh_rocks'], rw_rock_e: ['sh_boulder'], rw_rock_f: ['sh_rocks'],
  site_wall_l: ['sh_arch', 'sh_hut_broken', 'sh_arch'], site_wall_r: null, site_vine: null, site_vine_flower: null, site_lantern_l: ['sh_lantern_lit'], site_lantern_r: ['sh_lantern_lit'],
  site_runestone_big: ['sh_shrine_lit'], rw_oak_g_s: ['sh_willow_s'], rw_pine_s: ['sh_deadtree'], rw_oak_y_s: ['sh_willow_s'],
  dc_foxglove: ['sh_cattails'], dc_reeds: ['sh_reeds'], dc_cattail: ['sh_cattails'], dc_cattail_s: ['sh_cattails'], dc_fern_b: ['sh_fern_curl'], dc_fern_d: ['sh_fern'],
  rw_leaves_a: null, rw_leaves_b: null, rw_leaves_c: null, rw_leaves_d: null };
for (const k of ['rw_bush_g0', 'rw_bush_g1', 'rw_bush_g2', 'rw_bush_g3', 'rw_bush_g4', 'rw_bush_g5', 'rw_bush_l0', 'rw_bush_l1', 'rw_bush_l2', 'rw_bush_l3', 'rw_bush_o0', 'rw_bush_o1', 'rw_bush_r0']) SH_SKIN[k] = SH_BUSH;
const SH_FOG = .3;   /* the share of Hollows rooms (depth 3 on, not guardian, alcove or trainer rooms) under fog: a starting value */
const shFogRoom = room => { const R = S.run; if (!R || R.tut || room.kind === 'guardian' || room.kind === 'alcove') return false; const N = rwNode(R); if (!N || N.d < 3 || N.ev === 'trainer') return false;
  return VG.hash((R.seed % 9973) + N.d * 31, String(N.id).charCodeAt(String(N.id).length - 1)) < SH_FOG; };
const shSkin = (k, x, y) => { if (!rwSwamp() || !(k in SH_SKIN)) return k; const L = SH_SKIN[k]; if (!L) return null; const c = L[Math.floor(VG.hash(Math.round(x) * 3 + 1, Math.round(y) * 7) * L.length)]; return ASSETS[c] ? c : k; };
// lily pads, and the odd flower, on open water
function shLilies(sc, room) { const R = room.rand, n = room.w, nh = room.h; if (room.wtype === 'poison') return;
  for (let y = 1; y < nh - 1; y++) for (let x = 1; x < n - 1; x++) { if (room.ter[y][x] !== 2 || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => room.ter[y + j][x + i] !== 2) || R() > .22) continue;
    const k = R() < .25 ? (R() < .5 ? 'sh_lily_flower' : 'sh_lily_white') : null, cx = x * T + 3 + R() * 10, cy = (y + 1) * T - 2 - R() * 6;
    if (k) { const im = sc.add.image(Math.round(cx), Math.round(cy), k).setOrigin(.5, 1).setDepth(-4); if (R() < .5) im.setFlipX(true); sc.lilies.push({ im, by: im.y, ph: R() * 6 }); }
    else { const f = sc.add.graphics().setDepth(-4.2), px = Math.round(cx), py = Math.round(cy) - 3; f.fillStyle(0x17704B, 1).fillEllipse(px, py + 1, 9, 5); f.fillStyle(0x49A92F, 1).fillEllipse(px, py, 8, 4); f.fillStyle(0x64B63B, 1).fillRect(px - 2, py - 1, 3, 1); f.fillStyle(0x34555D, 1).fillRect(px, py, 3, 1); sc.lilies.push({ im: f, by: 0, ph: R() * 6 }); } } }
function rwDress(sc, room) {
  const n = room.w, nh = room.h, R = room.rand; sc.crit = null; sc.bram = null; sc.stone = null; sc.portal = null; sc.plans = null; sc.plansTag = null; sc.tallProps = []; sc.trainer = null; sc.trader = null; sc.chest = null; sc.patches = []; sc.cursedRoom = false;   /* the scene object is reused room to room: nothing from the last room may linger (a leftover stone crashed USE, 6 Dec 2026) */ sc.lights = []; sc.nodes = []; sc.rwdeco = [];
  const flats = sc.add.graphics().setDepth(-4), swamp = rwSwamp(); sc.lilies = [];
  if (swamp) shLilies(sc, room);
  else if (room.pond) for (let y = 1; y < nh - 1; y++) for (let x = 1; x < n - 1; x++) { if (room.ter[y][x] !== 2 || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => room.ter[y + j][x + i] !== 2) || R() > .18) continue;
    const cx = x * T + 4 + R() * 8, cy = y * T + 4 + R() * 8; flats.fillStyle(0x17704B, 1).fillEllipse(cx, cy + 1, 11, 6); flats.fillStyle(0x49A92F, 1).fillEllipse(cx, cy, 10, 5); flats.fillStyle(0x3A93B0, 1).fillRect(cx, cy - 1, 4, 1);
    if (R() < .4) { flats.fillStyle(0xEBE4F2, 1).fillRect(cx - 2, cy - 2, 3, 2); flats.fillStyle(0xF2B22B, 1).fillRect(cx - 1, cy - 2, 1, 1); } }
  for (const [k0, x, y, sway] of room.deco) { const k = shSkin(k0, x * T, y * T); if (!k || !sc.textures.exists(k)) continue; const flat = k.startsWith('rw_leaves') || k.startsWith('tuft') || k.startsWith('dc_pebble') || k.startsWith('rw_branch');
    const im = sc.add.image(x * T + 8 + (R() - .5) * 8, (y + 1) * T - 2 + (R() - .5) * 4, k).setOrigin(.5, 1).setDepth(flat ? -5 : (y + 1) * T - 3); if (R() < .5) im.setFlipX(true);
    if (sway) sc.rwdeco.push({ im, bx: im.x, ph: R() * 6, a: .5 + R() * .8 }); }
  for (const pr0 of room.props) { const k = shSkin(pr0.k, pr0.x, pr0.y); if (!k || !sc.textures.exists(k)) continue; const pr = k === pr0.k ? pr0 : { ...pr0, k, glow: pr0.glow && k === 'sh_lantern_lit' ? [0xFFC060, 24, -15] : pr0.glow, bush: pr0.bush || SH_BUSH.includes(k) };
    const im = sc.add.image(pr.x, pr.y, pr.k).setOrigin(pr.ox ?? .5, 1).setDepth(pr.flat ? -4.5 : pr.y - 1 + (pr.d || 0)); if (pr.flip) im.setFlipX(true); if (pr.tint) im.setTint(pr.tint);
    if (pr.glow) sc.lights.push([pr.x, pr.y + pr.glow[2], pr.glow[1], pr.glow[0], 1]); if (pr.tall || im.height > 40) sc.tallProps.push(im); if (pr.bush) sc.rwdeco.push({ im, bx: im.x, ph: R() * 6, a: .25 }); }
  // trees on the forest tiles: the biggest that fits without its crown hiding more than a sliver of the clearing; undergrowth right at the edge
  const open = (x, y) => x >= 0 && y >= 0 && x < n && y < nh && room.grid[y][x] !== 1;
  const covers = (k, x, y) => { const f = sc.textures.get(k).getSourceImage(), hw = f.width / 2 / T, ht = f.height / T; let c = 0;
    for (let j = Math.floor(y - ht + 1.5); j <= y; j++) for (let i = Math.ceil(x - hw + .8); i <= Math.floor(x + hw - .8); i++) if (open(i, j)) c++; return c; };
  const kinds = (swamp ? (room.kind === 'guardian' ? ['sh_deadtree', 'sh_deadtree', 'sh_willow_s'] : ['sh_willow', 'sh_willow_s', 'sh_deadtree', 'sh_willow', 'sh_willow_s']) : room.treeKinds).filter(k => sc.textures.exists(k)),
    small = (swamp ? ['sh_reeds', 'sh_fern', 'sh_cattails', 'sh_boulder', 'sh_fern_curl', 'sh_stump_water', 'sh_rocks'] : ['rw_bush_g2', 'rw_bush_g5', 'rw_bush_l2', 'rw_bush_l3', 'rw_bush_g1', 'rw_bush_g4', 'rw_pine_dark_s']).filter(k => sc.textures.exists(k));
  const used = [];
  for (const [x, y, dIn] of room.wallSpots) {
    const gapT = room.gaps.some(g => g.tiles.some(([a, b]) => Math.abs(a - x) <= 1 && Math.abs(b - y) <= 1)); if (gapT && dIn <= 1) continue;
    const near = used.some(([a, b, r]) => Math.abs(a - x) < r && Math.abs(b - y) < r * .75); if (near) continue;
    const cands = dIn <= 1 ? small : [...kinds].sort(() => R() - .5).concat(small);
    const k = cands.find(q => covers(q, x + .5, y) <= (dIn <= 1 ? 1 : 2)); if (!k) continue;
    const px = (x + .5) * T + (R() - .5) * 6, py = (y + 1) * T + (R() - .5) * 4, im = sc.add.image(Math.round(px), Math.round(py), k).setOrigin(.5, 1).setDepth(py - 1); if (R() < .5) im.setFlipX(true);
    if (swamp && k.startsWith('sh_willow')) { const t = R(); if (t < .3) im.setTint(0xD8E8C0); else if (t < .5) im.setTint(0xB8C8A8); }   /* willows a shade apart, so the wall isn't one tree repeated */
    const wT = sc.textures.get(k).getSourceImage().width / T; used.push([x, y, Math.max(1.6, wT * .45)]); if (im.height > 40) sc.tallProps.push(im); else sc.rwdeco.push({ im, bx: im.x, ph: R() * 6, a: .2 }); }
  // resources
  const taken = new Set((S.run.rooms[sc.roomKey] || { taken: [] }).taken);
  room.nodes.forEach((nd, i) => { const D = rwND(nd.k), o = { ...nd, i, hp: D.hp, lock: !(S.run.rooms[sc.roomKey] || {}).cleared && room.kind !== 'alcove' };
    if (taken.has(i)) { if (nd.k !== 'forage' && nd.k !== 'berry' && nd.k !== 'glowroot' && nd.k !== 'nest') room.grid[nd.y][nd.x] = 0; if (D.tree) sc.add.image(nd.x * T + 8, (nd.y + 1) * T + 2, rwStumpOf(nd)).setOrigin(.5, 1).setDepth((nd.y + 1) * T - 1); return; }
    const tex = D.tex[Math.floor(R() * D.tex.length)]; if (sc.textures.exists(tex)) { o.spr = sc.add.image(nd.x * T + 8, (nd.y + 1) * T - (D.anim === 'pick' ? 1 : 0), tex).setOrigin(.5, 1).setDepth((nd.y + 1) * T - 2); if (D.tree) sc.tallProps.push(o.spr); if (D.glow) o.glowIm = softGlow(sc, nd.x * T + 8, (nd.y + 1) * T - 6, D.glow, (nd.y + 1) * T - 3); }
    if (o.spr) { const ic = Object.keys(D.drop(null)).find(id => ITEMS[id]) || 'wood', top = o.spr.y - Math.min(o.spr.height, 40) - 5;
      o.pin = sc.add.circle(nd.x * T + 8, top - 3, 8, 0xF6ECD2).setStrokeStyle(1.5, 0x3A3A50).setDepth(9399);
      o.mark = sc.add.image(nd.x * T + 8, top - 3, itemIcon(ic)).setDisplaySize(11, 11).setDepth(9400); o.markY = top - 3;
      o.ring = sc.add.ellipse(nd.x * T + 8, (nd.y + 1) * T - 2, 18, 7).setStrokeStyle(1, 0xF8D239, .9).setDepth(-3); }
    sc.nodes.push(o); });
  // signs over branching exits
  for (const g of room.exits) if (g.flav) { const x = (g.at + 2) * T, y = 4 * T, F = RW_FLAV[g.flav];
    g.sign = sc.add.image(x + 18, y + 2, 'o_signpost').setOrigin(.5, 1).setDepth(y + 1); room.grid[3][g.at + 4] = room.grid[3][g.at + 4] || 3;
    const ic = sc.add.image(x, y - 24, ASSETS[F.icon] ? F.icon : 'i_wood').setDisplaySize(12, 12).setDepth(9500); sc.tweens.add({ targets: ic, y: y - 28, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    sc.add.text(x, y - 36, F.name, { fontFamily: 'Fable, Georgia, serif', fontStyle: 'bold', fontSize: '8px', color: '#FCE7A8', stroke: '#3A3A50', strokeThickness: 3 }).setOrigin(.5).setResolution(4).setDepth(9500); }
  if (room.plans && (S.vq || {}).abel === 'plans' && sc.textures.exists('rw_plans')) { const [x, y] = room.plans; sc.plans = sc.add.image(x * T + 8, (y + 1) * T - 3, 'rw_plans').setOrigin(.5, 1).setDepth((y + 1) * T - 3);
    sc.lights.push([x * T + 8, y * T + 10, 14, 0xFFE8A8, 1]); const tag = sc.add.text(x * T + 8, y * T - 6, '!', { fontFamily: 'Fable, Georgia, serif', fontStyle: 'bold', fontSize: '12px', color: '#F2B22B', stroke: '#3A3A50', strokeThickness: 3 }).setOrigin(.5).setResolution(4).setDepth(9999);
    sc.plansTag = tag; sc.tweens.add({ targets: tag, y: tag.y - 3, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.inOut' }); }
  if (room.qfind) shFindDraw(sc, room);
  // Bram in a cage of thorns
  // run surprises (7 Dec 2026): the trainer at the far side of their room, the wandering trader at their stall, a dead end's chest
  const npcAt = (who, x, y) => { const bx = x * T + 8, by = (y + 1) * T - 1, sp = sc.add.sprite(bx, by + 1, 'npc_' + who, 75).setOrigin(.5, 1).setDepth(by); if (sc.anims.exists(npcAnim(who) + 'idle_down')) sp.play(npcAnim(who) + 'idle_down'); return sp; };
  if (room.trainer && sc.textures.exists('npc_' + room.trainer.who)) sc.trainer = { ...room.trainer, spr: npcAt(room.trainer.who, room.trainer.x, room.trainer.y), left: room.trainer.team.slice(1) };
  if (room.trader && sc.textures.exists('npc_trader')) { sc.trader = { spr: npcAt('trader', room.trader[0], room.trader[1]) }; sc.lights.push([room.trader[0] * T + 8, room.trader[1] * T, 22, 0xFFC878, 1]); }
  if (room.chest) { const [x, y] = room.chest, st = (S.run.rooms[rwKey(S.run, false)] || {}); sc.chest = { spr: sc.add.image(x * T + 8, (y + 1) * T, 'chest').setOrigin(.5, 1).setDepth((y + 1) * T - 1), open: !!st.chest };
    if (sc.chest.open) sc.chest.spr.setTint(0x9A8A7A); else sc.lights.push([x * T + 8, y * T + 4, 16, 0xF8D239, 1]); }
  if (room.rescue) { const [x, y] = room.rescue, bx = x * T + 8, by = (y + 1) * T - 1, who = room.who || 'bram'; const b = sc.bram = { free: false, cage: [], who };
    b.spr = sc.add.sprite(bx, by + 1, 'npc_' + who, 75).setOrigin(.5, 1).setDepth(by); if (sc.anims.exists(npcAnim(who) + 'idle_down')) b.spr.play(npcAnim(who) + 'idle_down');
    for (const [dx, dy, k] of [[-13, -3, 'rw_twig_a'], [13, -3, 'rw_twig_b'], [-15, 2, 'rw_twig_c'], [15, 2, 'rw_twig_a'], [-7, -7, 'rw_twig_d'], [8, -7, 'rw_twig_c']]) { const im = sc.add.image(bx + dx, by + dy, k).setOrigin(.5, 1).setDepth(by + dy - 1).setTint(0x8A6A5A); if (dx > 0) im.setFlipX(true); b.cage.push(im); }
    const tag = sc.add.text(bx, by - 34, '!', { fontFamily: 'Fable, Georgia, serif', fontStyle: 'bold', fontSize: '13px', color: '#F2B22B', stroke: '#3A3A50', strokeThickness: 3 }).setOrigin(.5).setResolution(4).setDepth(9999); b.cage.push(tag);
    sc.tweens.add({ targets: tag, y: by - 37, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.inOut' }); sc.lights.push([bx, by - 10, 20, 0xFFC878, 1]); }
  // a trapped Fablemon in a cage of thorns (already freed: nothing, and its tile is open)
  if (room.creature) { const C = room.creature; if (C.done) room.grid[C.y][C.x] = 0; else { const bx = C.x * T + 8, by = (C.y + 1) * T - 1, c = sc.crit = { free: false, cage: [] };
    c.spr = sc.add.sprite(bx, by + 1, monTex(C.sp), 1).setOrigin(.5, spOY(C.sp)).setDepth(by); if (C.fabled) c.spr.setTint(0xFFE9A8); sc.tweens.add({ targets: c.spr, y: by - 1, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    for (const [dx, dy, k] of [[-13, -3, 'rw_twig_a'], [13, -3, 'rw_twig_b'], [-15, 2, 'rw_twig_c'], [15, 2, 'rw_twig_a'], [-7, -7, 'rw_twig_d'], [8, -7, 'rw_twig_c']]) { const im = sc.add.image(bx + dx, by + dy, k).setOrigin(.5, 1).setDepth(by + dy - 1).setTint(0x8A6A5A); if (dx > 0) im.setFlipX(true); c.cage.push(im); }
    const tag = sc.add.text(bx, by - 34, '!', { fontFamily: 'Fable, Georgia, serif', fontStyle: 'bold', fontSize: '13px', color: '#F2B22B', stroke: '#3A3A50', strokeThickness: 3 }).setOrigin(.5).setResolution(4).setDepth(9999); c.cage.push(tag);
    sc.tweens.add({ targets: tag, y: by - 37, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.inOut' }); sc.lights.push([bx, by - 10, 20, 0x9BE8E0, 1]); } }
  // the forest's light: shafts, drifting shade, motes, mist, fireflies, wildlife
  sc.rwfx = sc.add.graphics().setDepth(8990); sc.rwglow = sc.add.graphics().setDepth(9002).setBlendMode(Phaser.BlendModes.ADD);
  sc.rwhud = sc.add.graphics().setScrollFactor(0).setDepth(9700);
  sc.grade = sc.add.rectangle(0, 0, 10, 10, swamp ? (room.kind === 'guardian' ? 0xA8B8A0 : room.wtype === 'poison' ? 0xD0DCB0 : 0xC4DCCC) : room.kind === 'guardian' ? 0xB8A8D8 : room.kind === 'alcove' ? 0xC8E0E8 : 0xCFE3C8).setOrigin(0).setScrollFactor(0).setDepth(8999).setBlendMode(Phaser.BlendModes.MULTIPLY).setAlpha(room.kind === 'guardian' ? .9 : .7);
  sc.shafts = Array.from({ length: room.kind === 'guardian' ? 2 : swamp ? 3 : 5 }, () => ({ x: (2 + R() * (n - 4)) * T, w: 14 + R() * 26, ph: R() * 6, a: .5 + R() * .5 }));
  sc.shade = Array.from({ length: 10 }, () => ({ x: R() * n * T, y: R() * nh * T, r: 26 + R() * 44, v: 3 + R() * 5 }));
  sc.mist = swamp ? Array.from({ length: 18 }, () => ({ x: R() * n * T, y: (1 + R() * (nh - 2)) * T, r: 40 + R() * 60, v: 2 + R() * 5 })) : Array.from({ length: 8 }, () => ({ x: R() * n * T, y: (R() < .5 ? 2 + R() * 3 : nh - 5 + R() * 3) * T, r: 40 + R() * 50, v: 2 + R() * 4 }));
  sc.drag = swamp && room.kind !== 'guardian' ? Array.from({ length: 3 }, () => ({ x: (4 + R() * (n - 8)) * T, y: (4 + R() * (nh - 8)) * T, tx: 0, ty: 0, t: R() * 5, next: 0, c: [0x3CA3B2, 0x5BC9D2, 0x941366][Math.floor(R() * 3)] })) : [];   /* dragonflies over the swamp */
  // fog rooms (11 Dec 2026, the Sunken Hollows plan): a few swamp rooms from depth 3 lie under thick fog; you see a little way round you and
  // foes loom out of it. Chosen from the run's seed and the room's id, not a new roll, so a run under way keeps its own (`SH_FOG` share).
  sc.fogIm = null; if (swamp && shFogRoom(room)) { if (!sc.textures.exists('sh_fogmask')) { const c = sc.textures.createCanvas('sh_fogmask', 512, 512), x = c.getContext(), gr = x.createRadialGradient(256, 256, 12, 256, 256, 38);
      gr.addColorStop(0, 'rgba(196,214,204,0)'); gr.addColorStop(.5, 'rgba(196,214,204,.6)'); gr.addColorStop(1, 'rgba(184,202,192,.95)'); x.fillStyle = gr; x.fillRect(0, 0, 512, 512); c.refresh(); }
    sc.fogIm = sc.add.image(0, 0, 'sh_fogmask').setScale(3.5).setDepth(8995); sc.time.delayedCall(700, () => toast('A thick fog lies over the water. Stay close to your Bloombeast.', 2600)); }
  sc.rwp = []; sc.flies = Array.from({ length: room.kind === 'alcove' || room.kind === 'guardian' || room.kind === 'ruins' ? 22 : swamp ? 16 : 8 }, () => ({ x: (3 + R() * (n - 6)) * T, y: (3 + R() * (nh - 6)) * T, vx: 0, vy: 0, ph: R() * 6, sp: .6 + R() * .8 }));
  sc.bugs = room.kind === 'guardian' ? [] : Array.from({ length: 3 }, () => ({ x: (4 + R() * (n - 8)) * T, y: (4 + R() * (nh - 8)) * T, tx: 0, ty: 0, t: R() * 5, next: 0, c: [0xF2B22B, 0xEBE4F2, 0x5BC9D2][Math.floor(R() * 3)] }));
  sc.rwT = 0; sc.wl = [];
}
function rwAnims(sc) {
  const A = sc.anims; if (!RWM) return;
  const DIR = { right: 0, up: 1, left: 2, down: 3 };
  for (const id of [...Object.keys(VILLAGER), 'trainer_a', 'trainer_b', 'trainer_c', 'trader', 'sh_trainer_a', 'sh_trainer_b', 'sh_trainer_c']) { const key = 'npc_' + id, pre = npcAnim(id); if (!sc.textures.exists(key) || A.exists(pre + 'idle_down')) continue;
    for (const d of Object.keys(DIR)) { const fr = (row, n) => Array.from({ length: n }, (_, i) => ({ key, frame: row * 56 + DIR[d] * n + i }));
      A.create({ key: pre + 'idle_' + d, frames: fr(1, 6), frameRate: 6, repeat: -1 }); A.create({ key: pre + 'walk_' + d, frames: fr(2, 6), frameRate: 11, repeat: -1 }); } }
  for (const [k, M] of Object.entries(RWM.en)) { if (!sc.textures.exists(k) || A.exists(k + '_hit')) continue; const fr = (name, rate, rep) => { const [r, n] = M.rows[name]; return { frames: Array.from({ length: n }, (_, i) => ({ key: k, frame: r * M.cols + i })), frameRate: rate, repeat: rep }; };
    for (const d of ['down', 'up', 'left', 'right']) { const s = d === 'down' ? '_d' : d === 'up' ? '_u' : '_s';
      A.create({ key: `${k}_idle_${d}`, ...fr('idle' + s, 6, -1) }); A.create({ key: `${k}_walk_${d}`, ...fr('walk' + s, 10, -1) }); A.create({ key: `${k}_atk_${d}`, ...fr('atk' + s, 14, 0) }); }
    A.create({ key: k + '_hit', ...fr('hit', 10, 0) }); A.create({ key: k + '_faint', ...fr('die', 8, 0) }); }
}
// harmless deer and rabbits come out once a room is quiet
function rwWildlife(sc) { if (!sc.scene.isActive()) return; const n = sc.room.w, nh = sc.room.h, R = Math.random;
  for (const k of R() < .5 ? ['wl_deer'] : ['wl_bunny', 'wl_bunny']) { if (!sc.textures.exists(k)) continue; let x = 0, y = 0;
    for (let t = 0; t < 30; t++) { x = 4 + Math.floor(R() * (n - 8)); y = 4 + Math.floor(R() * (nh - 8)); if (!sc.solidAt(x, y)) break; }
    const a = { k, x: x * T + 8, y: y * T + 12, t: 0, goal: null, face: 'right' }; a.spr = sc.add.sprite(a.x, a.y, k, 0).setOrigin(.5, RWM.base / RWM.cell).setAlpha(0); a.spr.play(k + '_idle_right');
    sc.tweens.add({ targets: a.spr, alpha: 1, duration: 800 }); sc.wl.push(a); } }

// ---------- every frame: the forest's light and life, the way-on markers and arrows to foes off screen ----------
function rwTick(sc, dt) {
  if (!sc.rwfx) return;
  if(calmBloom()){dt=0;sc.rwp.length=0;}
  sc.rwT += dt; const T0 = sc.rwT, cam = sc.cam.worldView, g = sc.rwfx, gl = sc.rwglow, n = sc.room.w, nh = sc.room.h, P = sc.rwp, wind = Math.sin(T0 * .3) * .6 + .4;
  const L = cam.x - 40, Rt = cam.right + 40, Tp = cam.y - 60, B = cam.bottom + 60, inView = (x, y) => x > L && x < Rt && y > Tp && y < B;
  const emit = p => { if (P.length < [0,32,84,160][bloomQuality(sc)]) P.push(p); };
  sc.grade.setSize(sc.scale.width, sc.scale.height);
  if (sc.fogIm) { const p = sc.p; sc.fogIm.setPosition(p.x + Math.sin(sc.rwT * .5) * 3, p.y - 10); sc.fogIm.setScale(3.5 + Math.sin(sc.rwT * .8) * .08); }   /* the fog breathes round you */
  const swamp = !!sc.wat || rwSwamp(), poison = sc.room.wtype === 'poison';
  if (sc.wat) { const f = Math.floor(T0 * 3) % 4; if (f !== sc.watF) { sc.watF = f; sc.wat.setTexture('rww' + f); } }   /* the swamp's water ripples */
  for (const l of sc.lilies || []) if (l.by) l.im.y = l.by + Math.round(Math.sin(T0 * 1.2 + l.ph) * .6);
  for (const o of sc.rwdeco) if (inView(o.im.x, o.im.y)) bloomBend(sc,o,T0,wind,o.a);
  // falling leaves from the canopy, pollen, motes drifting in the light shafts, dust at your feet
  if (Math.random() < dt * 5) { const tr = sc.tallProps[Math.floor(Math.random() * sc.tallProps.length)]; if (tr && inView(tr.x, tr.y)) emit({ k: 1, x: tr.x + rnd(-20, 20), y: tr.y - rnd(0, 10), z: rnd(30, 80), vx: rnd(3, 10), vy: rnd(8, 14), life: rnd(4, 7), t: 0, ph: rnd(0, 6),
    c: sc.room.kind === 'guardian' ? [0x6B5052, 0x978072, 0x5C4A44][Math.floor(Math.random() * 3)] : swamp ? [0x9BC246, 0x64B63B, 0xC8D070, 0x479757][Math.floor(Math.random() * 4)] : [0x64B63B, 0x9BC246, 0x479757, 0xE8BB5B, 0xCA8854][Math.floor(Math.random() * 5)] }); }
  if (Math.random() < dt * 4) emit({ k: 2, x: rnd(cam.x, cam.right), y: rnd(cam.y, cam.bottom), vx: rnd(2, 6), vy: rnd(-3, 1), life: rnd(3, 6), t: 0, ph: rnd(0, 6) });
  for (const s of sc.shafts) if (Math.random() < dt * 1.5) emit({ k: 5, x: s.x + rnd(0, s.w) + 20, y: rnd(3 * T, (nh - 3) * T), vx: rnd(-2, 2), vy: rnd(-4, 4), life: rnd(2, 4), t: 0, c: 0xFCE7A8 });
  if (sc.p.step && Math.random() < dt * 8) emit({ k: 3, x: sc.p.x + rnd(-3, 3), y: sc.p.y - 2, vx: rnd(-5, 5), vy: rnd(-6, -2), life: .5, t: 0 });
  if (swamp && Math.random() < dt * 14) { const x = rnd(cam.x, cam.right), y = rnd(cam.y, cam.bottom), tx = Math.floor(x / T), ty = Math.floor(y / T); if (sc.room.ter[ty] && sc.room.ter[ty][tx] === 2) emit(poison ? { k: 7, x, y, life: rnd(.9, 1.8), t: 0, r: Math.random() < .3 ? 2 : 1 } : { k: Math.random() < .25 ? 6 : 4, x, y, life: Math.random() < .25 ? 1.6 : rnd(.3, .7), t: 0 }); }   /* glints and rings on the water; on poison, bubbles that swell and pop */
  else if (sc.room.pond && Math.random() < dt * 6) { const x = rnd(cam.x, cam.right), y = rnd(cam.y, cam.bottom), tx = Math.floor(x / T), ty = Math.floor(y / T); if (sc.room.ter[ty] && sc.room.ter[ty][tx] === 2) emit({ k: Math.random() < .2 ? 6 : 4, x, y, life: Math.random() < .2 ? 1.6 : rnd(.3, .7), t: 0 }); }
  for (const nd of sc.nodes) { if (nd.gone || !nd.mark) continue; const on = !nd.lock, y = nd.markY + (on ? Math.round(Math.sin(T0 * 4 + nd.x) * 2) : 0); nd.mark.setAlpha(on ? 1 : .85).setY(y); nd.pin.setAlpha(on ? 1 : .85).setY(y).setStrokeStyle(1.5, on ? 0xF8D239 : 0x3A3A50); nd.ring.setAlpha(on ? .55 + Math.sin(T0 * 4 + nd.x) * .35 : .45); }
  for (const nd of sc.nodes) if (!nd.gone && !nd.lock && Math.random() < dt * .8) emit({ k: 5, x: nd.x * T + 8 + rnd(-6, 6), y: nd.y * T + 8, vx: 0, vy: rnd(-12, -6), life: rnd(.8, 1.4), t: 0, c: 0xF8D239 });
  for (const gp of sc.room.gaps) if (gp.open && gp.role !== 'in' && gp.role !== 'back' && Math.random() < dt * 10) { const [x, y] = gp.tiles[Math.floor(Math.random() * gp.tiles.length)]; emit({ k: 5, x: x * T + rnd(0, 16), y: y * T + rnd(0, 16), vx: 0, vy: rnd(-14, -8), life: rnd(.8, 1.6), t: 0, c: 0x9BE8E0 }); }
  if (sc.portal && Math.random() < dt * 25) { const a = rnd(0, 6.28), r = rnd(4, 22); emit({ k: 5, x: sc.portal[0] + Math.cos(a) * r, y: sc.portal[1] + Math.sin(a) * r * .4, vx: rnd(-3, 3), vy: rnd(-20, -8), life: rnd(1, 2), t: 0, c: [0x5BC9D2, 0x9BC246, 0xEBE4F2][Math.floor(Math.random() * 3)] }); }
  for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.t += dt; if (p.t > p.life) { P.splice(i, 1); continue; }
    if (p.k === 1) { p.ph += dt * 3; p.vx += (wind * 12 - p.vx) * dt * .5; p.x += (p.vx + Math.sin(p.ph) * 10) * dt; p.z = Math.max(0, p.z - p.vy * dt); if (!p.z && p.life - p.t > 2.5) p.life = p.t + 2.5; }
    else if (p.k === 2) { p.ph += dt; p.x += (p.vx + wind * 3) * dt; p.y += (p.vy + Math.sin(p.ph * 2) * 3) * dt; }
    else if (p.k === 3 || p.k === 5) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy *= .98; } }
  for (const f of sc.flies) { f.vx = (f.vx + rnd(-30, 30) * dt) * .96; f.vy = (f.vy + rnd(-30, 30) * dt) * .96; f.x = Math.max(2 * T, Math.min((n - 2) * T, f.x + f.vx * dt)); f.y = Math.max(2 * T, Math.min((nh - 2) * T, f.y + f.vy * dt)); f.ph += dt * f.sp * 3; }
  for (const b of sc.bugs) { b.t += dt; if (b.t > b.next) { b.tx = Math.max(3 * T, Math.min((n - 3) * T, b.x + rnd(-60, 60))); b.ty = Math.max(3 * T, Math.min((nh - 3) * T, b.y + rnd(-40, 40))); b.next = b.t + rnd(1.5, 4); }
    b.x += (b.tx - b.x) * dt * .8 + Math.sin(b.t * 7) * .3; b.y += (b.ty - b.y) * dt * .8 + Math.cos(b.t * 9) * .3; }
  for (const b of sc.drag || []) { b.t += dt; if (b.t > b.next) { b.tx = Math.max(3 * T, Math.min((n - 3) * T, b.x + rnd(-90, 90))); b.ty = Math.max(3 * T, Math.min((nh - 3) * T, b.y + rnd(-60, 60))); b.next = b.t + (Math.random() < .4 ? rnd(.2, .5) : rnd(1.2, 3)); }   /* a dragonfly hovers, then darts */
    b.x += (b.tx - b.x) * Math.min(1, dt * 4); b.y += (b.ty - b.y) * Math.min(1, dt * 4); }
  for (const s of sc.shade) { s.x += s.v * dt * (.6 + wind * .4); if (s.x - s.r > n * T) s.x = -s.r; }
  for (const m of sc.mist) { m.x += m.v * dt; if (m.x - m.r > n * T + 40) m.x = -m.r - 40; }
  // wildlife: wander, and bolt away from you
  for (const a of sc.wl) { a.t -= dt; const dp = Math.hypot(a.x - sc.p.x, a.y - sc.p.y);
    if (dp < 40) { a.goal = [a.x + (a.x - sc.p.x) * 2, a.y + (a.y - sc.p.y) * 2]; a.t = 1; }
    else if (a.t <= 0) { a.t = rnd(1.5, 4); a.goal = Math.random() < .5 ? [a.x + rnd(-50, 50), a.y + rnd(-40, 40)] : null; }
    if (a.goal) { const dx = a.goal[0] - a.x, dy = a.goal[1] - a.y, d = Math.hypot(dx, dy), sp = dp < 40 ? 70 : 22;
      if (d < 2) a.goal = null; else { const bx = a.x, by = a.y; sc.moveBy(a, dx / d * sp * dt, dy / d * sp * dt); if (bx === a.x && by === a.y) a.goal = null; if (Math.abs(dx) > .5) a.face = dx < 0 ? 'left' : 'right'; a.spr.play(a.k + '_walk_right', true); } }
    if (!a.goal) a.spr.play(a.k + '_idle_right', true);
    a.spr.setPosition(Math.round(a.x), Math.round(a.y)).setDepth(a.y).setFlipX(a.face === 'left'); }
  // draw: shade drifting over the floor, mist at the forest's edge, particles
  g.clear(); gl.clear();
  for (const s of sc.shade) { if (s.x + s.r < L || s.x - s.r > Rt) continue; g.fillStyle(0x0E2A22, .08); g.fillEllipse(s.x, s.y, s.r * 2, s.r * 1.1); g.fillEllipse(s.x + s.r * .6, s.y + 6, s.r * 1.2, s.r * .7); }
  for (const m of sc.mist) { if (!inView(m.x, m.y)) continue; for (let k = 3; k >= 1; k--) { g.fillStyle(swamp ? (poison ? 0xD8E8A0 : 0xD4E4D8) : 0xD8E4E0, swamp ? .035 : .025); g.fillEllipse(m.x, m.y, m.r * 2 * k / 3, m.r * .6 * k / 3); } }
  for (const p of P) { const x = Math.round(p.x), y = Math.round(p.y);
    if (p.k === 1) { const yy = Math.round(p.y - p.z), fl = Math.sin(p.ph * 2) > 0; g.fillStyle(p.c, Math.min(1, (p.life - p.t) / 1.5)); g.fillRect(x, yy, fl ? 2 : 1, 1); g.fillRect(x + 1, yy + 1, 1, 1); }
    else if (p.k === 2) { g.fillStyle(0xF8D239, .65 * Math.sin(p.t / p.life * Math.PI)); g.fillRect(x, y, 1, 1); }
    else if (p.k === 3) { g.fillStyle(0xC3AC90, .6 * (1 - p.t / p.life)); g.fillRect(x, y, 2, 1); }
    else if (p.k === 4) { const a = Math.sin(p.t / p.life * Math.PI); g.fillStyle(0xF8F8F8, a); g.fillRect(x, y, 2, 1); g.fillRect(x + 1, y - 1, 1, 3); }
    else if (p.k === 6) { const q = p.t / p.life; g.lineStyle(1, 0xEBE4F2, .55 * (1 - q)); g.strokeEllipse(x, y, 4 + q * 18, 2 + q * 6); }
    else if (p.k === 7) { const q = p.t / p.life; if (q < .85) { const r = p.r + Math.round(q * 1.5); g.fillStyle(0xC8E050, .9); g.fillRect(x - r, y - r, r * 2 + 1, r * 2 + 1); g.fillStyle(0xF0F8B0, 1); g.fillRect(x - r + 1, y - r, 1, 1); g.fillStyle(0x6B8A2A, .9); g.fillRect(x - r, y + r, r * 2 + 1, 1); }
      else { g.lineStyle(1, 0xE0F090, (1 - q) * 4); g.strokeEllipse(x, y, 6 + (q - .85) * 40, 3 + (q - .85) * 14); } }
    else if (p.k === 5) { const a = Math.sin(p.t / p.life * Math.PI); gl.fillStyle(p.c, a); gl.fillRect(x, y, 1, 1); gl.fillStyle(p.c, .3 * a); gl.fillRect(x - 1, y, 3, 1); gl.fillRect(x, y - 1, 1, 3); } }
  for (const b of sc.drag || []) { if (!inView(b.x, b.y)) continue; const x = Math.round(b.x), y = Math.round(b.y - 14 - Math.sin(b.t * 2) * 2), fl = Math.sin(b.t * 40) > 0, dx = b.tx < b.x ? -1 : 1;
    g.fillStyle(0xEBE4F2, .75); if (fl) { g.fillRect(x - 3, y - 1, 3, 1); g.fillRect(x + 1, y - 1, 3, 1); } else { g.fillRect(x - 2, y - 2, 2, 1); g.fillRect(x + 1, y - 2, 2, 1); }
    g.fillStyle(b.c, 1); g.fillRect(x - 2 * dx, y, 5, 1); g.fillRect(x + 2 * dx, y - 1, 1, 1); g.fillStyle(0x3A3A50, 1).fillRect(x + 3 * dx, y, 1, 1); }
  for (const b of sc.bugs) { const open = Math.sin(b.t * 18) > 0, x = Math.round(b.x), y = Math.round(b.y - 10 - Math.sin(b.t * 3) * 3);
    g.fillStyle(b.c, 1); if (open) { g.fillRect(x - 2, y, 2, 2); g.fillRect(x + 1, y, 2, 2); } else { g.fillRect(x - 1, y - 1, 1, 2); g.fillRect(x + 1, y - 1, 1, 2); } g.fillStyle(0x3A3A50, 1).fillRect(x, y, 1, 2); }
  // light: sun shafts through the canopy, pools where they land, lanterns, crystals, the shrine, fireflies
  const top = -3 * T, bot = nh * T;
  for (const s of sc.shafts) { const a = (.035 + Math.sin(T0 * .5 + s.ph) * .015) * s.a, sl = (bot - top) * .35;
    for (let k = 0; k < 3; k++) { const w = s.w * (1 - k * .3); gl.fillStyle(0xFCE7A8, a); gl.beginPath(); gl.moveTo(s.x + (s.w - w) / 2, top); gl.lineTo(s.x + (s.w + w) / 2, top); gl.lineTo(s.x + (s.w + w) / 2 + sl, bot); gl.lineTo(s.x + (s.w - w) / 2 + sl, bot); gl.closePath(); gl.fillPath(); } }
  for (const [x, y, r, c] of sc.lights) { if (!inView(x, y)) continue; const fl = 1 + Math.sin(T0 * 2.1 + x) * .08; for (let k = 6; k >= 1; k--) { gl.fillStyle(c, .05); gl.fillCircle(x, y, r * fl * k / 6); } }
  for (const f of sc.flies) { const b = Math.sin(f.ph) * .5 + .5; if (b < .05 || !inView(f.x, f.y)) continue; const x = Math.round(f.x), y = Math.round(f.y);
    gl.fillStyle(0xC8F050, .22 * b); gl.fillRect(x - 1, y - 1, 3, 3); gl.fillStyle(0xC8F050, .5 * b); gl.fillRect(x - 1, y, 3, 1); gl.fillRect(x, y - 1, 1, 3); gl.fillStyle(0xF8F8C8, b); gl.fillRect(x, y, 1, 1); }
  for (const gp of sc.room.gaps) if (gp.glow) for (const [x, y] of gp.glow) { gl.fillStyle(0x64B63B, .08 + Math.sin(T0 * 3 + x) * .04); gl.fillEllipse(x, y, 18, 8); }
  if (sc.portal) { const [x, y] = sc.portal, pulse = 1 + Math.sin(T0 * 2) * .1; for (let k = 8; k >= 1; k--) { gl.fillStyle(k > 4 ? 0x5BC9D2 : 0xEBE4F2, .06); gl.fillEllipse(x, y, 34 * pulse * k / 8, 46 * pulse * k / 8); } }
  // arrows at the screen's edge pointing to foes you can't see, and a soft vignette
  const h = sc.rwhud, z = sc.cam.zoom, sw = sc.scale.width, sh = sc.scale.height, cx = sw / 2, cy = sh / 2; h.clear();
  const toHud = (sx, sy) => [cx + (sx - cx) / z, cy + (sy - cy) / z];
  for (let k = 0; k < 6; k++) { const a = .05 * (6 - k) / 6, inset = k * 7; const [x0, y0] = toHud(inset, inset), [x1, y1] = toHud(sw - inset, sh - inset); h.lineStyle(7 / z, 0x061410, a); h.strokeRect(x0, y0, x1 - x0, y1 - y0); }
  if (sc.sealed) for (const w of sc.wilds) { if (w.hp <= 0 || !w.en) continue; const sx = (w.x - cam.x) * z, sy = (w.y - 12 - cam.y) * z; if (sx > 0 && sy > 0 && sx < sw && sy < sh) continue;
    const ex = Math.max(26, Math.min(sw - 26, sx)), ey = Math.max(70, Math.min(sh - 90, sy)), ang = Math.atan2(sy - ey, sx - ex), [hx, hy] = toHud(ex, ey), s = 7 / z;
    h.fillStyle(w.en.boss ? 0xB07BE0 : 0xF2B22B, .9); h.lineStyle(2 / z, 0x3A3A50, 1); h.beginPath(); h.moveTo(hx + Math.cos(ang) * s * 1.4, hy + Math.sin(ang) * s * 1.4);
    h.lineTo(hx + Math.cos(ang + 2.4) * s, hy + Math.sin(ang + 2.4) * s); h.lineTo(hx + Math.cos(ang - 2.4) * s, hy + Math.sin(ang - 2.4) * s); h.closePath(); h.fillPath(); h.strokePath(); }
}

// ---------- the valley side: the Rootgate opens, Bram waits by the camp, a run cut short is settled ----------
function rwValley(sc) {
  if (S.run) { const html = rwEnd('lost'); toast('You found your way back from Rootwood with everything you gathered.', 3200); }
  rwHud(false);
  if (window._spawn === 'rootgate') { window._spawn = null; sc.setTile(ROOTGATE.door[0], ROOTGATE.door[1] + 1); sc.p.dir = 'down'; if (sc.trail) sc.trail = Array.from({ length: 20 }, () => [sc.p.x, sc.p.y]); sc.mon.x = sc.p.x; sc.mon.y = sc.p.y + 14; }
  if (/^town:/.test(window._spawn || '')) { const r = resRec(window._spawn.slice(5)), B = r && TOWN_B[r.b]; window._spawn = null; if (B) { sc.setTile(r.x + B.door, r.y + B.h); sc.p.dir = 'down'; if (sc.trail) sc.trail = Array.from({ length: 20 }, () => [sc.p.x, sc.p.y]); sc.mon.x = sc.p.x; sc.mon.y = sc.p.y + 14; } }   /* stepping back out of a resident's building */
  if (S.villagers && S.villagers.bram && sc.textures.exists('npc_bram')) { rwAnims(sc); const [cx, cy] = GUIDE.camp, x = (cx + 2) * T, y = cy * T + 2;
    sc.bramV = sc.add.sprite(x, y, 'npc_bram', 75).setOrigin(.5, 1).setDepth(y); if (sc.anims.exists('b_idle_down')) sc.bramV.play('b_idle_down'); }
  for (const [id, [dx, dy]] of Object.entries(CAMP_SPOT)) if (S.villagers && S.villagers[id] && sc.textures.exists('npc_' + id)) { rwAnims(sc); const [cx, cy] = GUIDE.camp, x = (cx + dx) * T, y = (cy + dy) * T + 2;   /* Iris, Rowan and Abel wait at Hollis's camp */
    const v = sc['v_' + id] = sc.add.sprite(x, y, 'npc_' + id, 75).setOrigin(.5, 1).setDepth(y); if (sc.anims.exists(npcAnim(id) + 'idle_down')) v.play(npcAnim(id) + 'idle_down'); }
  townNpcs(sc);   /* anyone with a building stands at it */
  shValley(sc);   /* Marigold at Hollis's camp (src/hollows.js) */
}
function rwUse(sc, fx, fy) {
  { const at = townDoorOf(fx, fy); if (at && (enterShop(sc, at) || resTalk(sc, at))) return true; }   /* the door of a resident's building */
  if (sc.bramV && Math.hypot(sc.bramV.x - (fx * T + 8), sc.bramV.y - (fy * T + 14)) < 18) return residentTalk(sc, 'bram');
  if (sc.mari && Math.hypot(sc.mari.x - (fx * T + 8), sc.mari.y - (fy * T + 14)) < 22) return shFeed(sc);
  for (const id of Object.keys(CAMP_SPOT)) { const v = sc['v_' + id]; if (v && Math.hypot(v.x - (fx * T + 8), v.y - (fy * T + 14)) < 18) return (RESIDENTS[id] && resState(id) !== 'tutorial' && resTalk(sc, id)) || villagerTalk(sc, id); }   /* once their quest is done, they want a home */
  return false;
}
// speaking to a resident, wherever they are standing (at camp, by their building, or inside it)
function residentTalk(sc, id) {
  if (id !== 'bram') return resTalk(sc, id);
  if (keepsake(sc, 'bram')) return true;
  {
    const L = S.intro === 'loop' && S.quest && QUESTS.loop[S.quest.i];
    if (L && L.goals.some(g => g[0] === 'talk_bram')) { S.quest.shown = 1; questEv('talk_bram'); return true; }
    if (L && L.who === 'Bram') { sc.guideTalk(L.talk, null, 'Bram'); return true; }
    if (resTalk(sc, 'bram')) return true;   /* his offer to set up shop, the choice of spot, and the smithy once it stands */
    const lines = RESIDENTS.bram.chat;
    modal(`<h2>Bram Ironwood</h2><p>${lines[Math.floor(Math.random() * lines.length)].replace(/^(\{\w+\})?/, '$1"')}"</p>${closeBtn}`, () => { $('mClose').onclick = closeModal; }); return true; }
  return false;
}
function rwGateMenu() {
  const weapon = S.inv.some(q => q && ITEMS[q.id] && ITEMS[q.id].weapon);
  if (S.intro === 'start' || S.intro === 'fight' || S.intro === 'weapon') return modal(`<h2>The Rootgate</h2><p>The oldest tree in the valley. Light moves in the hollow at its foot, and from somewhere deep inside it a voice is calling for help.</p><p>${S.intro === 'weapon' ? `Hollis is right: you're not going in there empty-handed. ${weapon ? 'Hold your weapon and talk to him.' : 'Make a weapon first (journal, Crafting).'}` : 'Hollis wants a word first.'}</p>${closeBtn}`, () => { $('mClose').onclick = closeModal; });
  openJournal('gate', { btn: 'bJournal' });   /* the regions, whether you're ready, and Step through (the menu brief, 9 Dec 2026); the first trip too */
}

// Optional discoveries. Use a separate random stream so none of the original
// rooms, exits, quest placements or resource indices change for a given seed.
const RW_DISCOVERY = {
  camp: ['Abandoned camp','Camp','camp_worktable'],
  hurt: ['An injured Bloombeast','Aid','rw_nest'],
  spring: ['Hidden spring','Spring','site_runestone_small'],
  vault: ['The keeper’s vault','Vault','site_runestone_big'],
  thief: ['Treasure goblin','Goblin','chest'],
  curse: ['Whispering chest','Ambush','chest'],
  nest: ['Corrupted nest','Nest','rw_nest'],
  rubble: ['Cracked wall','Cache','rw_rock_a']
};
function rwDiscoveries(R) {
  if (R.tut || R.chal) return;
  const random = mulberry(R.seed ^ 0x3457ab1);
  const draw = list => list.splice(Math.floor(random()*list.length),1)[0];
  // One quieter discovery and one riskier one. Alternate which comes first.
  const pair = [draw(['camp','hurt','spring','vault']),draw(['thief','curse','nest','rubble'])];
  if (random()<.5) pair.reverse();
  R.discoveries = pair.map((kind,i)=>({kind,depth:(i ? 4 : 2)+Math.floor(random()*2)}));
}

// Flood from the player, never across water or sealed exits. Keep markers
// walkable and leave interaction space beside resources and waystones.
function rwDiscoveryTiles(sc,x,y) {
  const room=sc.room, queue=[[x,y,0]], tiles=[], seen=new Set([x+','+y]);
  const avoid=room.nodes.map(n=>[n.x,n.y]);
  if (room.extract) avoid.push(room.extract);
  for (let i=0;i<queue.length;i++) {
    const [tx,ty,d]=queue[i];
    if (tx>=3 && ty>=4 && tx<room.w-3 && ty<room.h-3 &&
        !avoid.some(([a,b])=>Math.abs(a-tx)+Math.abs(b-ty)<=1)) tiles.push([tx,ty,d]);
    for (const [a,b] of [[tx-1,ty],[tx+1,ty],[tx,ty-1],[tx,ty+1]]) {
      const key=a+','+b;
      if (seen.has(key) || a<1 || b<1 || a>=room.w-1 || b>=room.h-1 || !sc.passable(a,b)) continue;
      seen.add(key); queue.push([a,b,d+1]);
    }
  }
  return tiles;
}
function rwDiscover(sc,st,quiet) {
  const R=S.run;
  if (!R.discoveries || R.tut || R.chal || sc.discovery) return;
  let e=st.discovery;
  if (!e) {
    const n=rwNode(R), room=sc.room;
    if (quiet || n.ev || n.creature || room.rescue || room.plans || room.qfind ||
        ['guardian','alcove','workshop'].includes(room.kind)) return;
    const slot=R.discoveries.find(q=>!q.room && R.depth>=q.depth);
    if (!slot) return;
    const tiles=rwDiscoveryTiles(sc,sc.p.tx,sc.p.ty).filter(t=>t[2]>=3);
    if (!tiles.length) return;
    const random=mulberry(n.seed ^ 0x55b8);
    let picks=tiles.filter(t=>t[2]<=10);
    if (slot.kind==='rubble') picks=tiles.filter(([x,y])=>room.grid[y-1][x]===1 || room.grid[y][x-1]===1 || room.grid[y][x+1]===1);
    if (!picks.length) picks=tiles;
    const [x,y]=picks[Math.floor(random()*picks.length)];
    slot.room=sc.roomKey;
    e=st.discovery={kind:slot.kind,x,y,state:'waiting',gold:Math.round(CHEST.gold(R.depth)*.8)};
    if (e.kind==='hurt') {
      e.sp=rwCreaturePick(R.depth,room.kind,random);
      if (!e.sp) e.kind='camp';
    }
    if (e.kind==='vault') {
      const signs=['Rain','Seed','Bloom'];
      e.order=Array.from({length:3},()=>signs.splice(Math.floor(random()*signs.length),1)[0]);
    }
  }
  if (e.state==='done' || e.state==='lost') return;
  const x=e.x*T+8,y=e.y*T+14;
  const key=e.sp ? monTex(e.sp) : e.kind==='thief' ? (rwRegK()==='hollows' ? 'en_sh_gob' : 'en_gob_thief') : RW_DISCOVERY[e.kind][2];
  const obj=sc.add.sprite(x,y,sc.textures.exists(key)?key:'chest',0).setOrigin(.5,1).setDepth(y);
  const scale=Math.min(1,32/obj.width,32/obj.height);
  obj.setScale(scale);
  if (e.kind==='thief' && sc.anims.exists(key+'_idle_down')) obj.play(key+'_idle_down');
  if (e.kind==='curse' || e.kind==='nest') obj.setTint(0xD49BFF);
  const mark=sc.add.text(x,y-obj.displayHeight-7,e.kind==='hurt' ? '♥' : '?',
    {fontFamily:'Fable, Georgia, serif',fontSize:'13px',fontStyle:'bold',color:e.kind==='hurt'?'#FF9393':'#F8D239',stroke:'#3A3A50',strokeThickness:3})
    .setOrigin(.5).setDepth(9501).setResolution(4);
  sc.discovery={e,obj,mark,key};
}
function discoveryNear(sc) {
  const a=sc.discovery;
  if (!a || a.mode || !sc.cleared || sc.going) return false;
  const [x,y]=sc.front(sc.p);
  return (x===a.e.x && y===a.e.y) || (sc.p.tx===a.e.x && sc.p.ty===a.e.y);
}
function discoveryHint(sc) {
  const a=sc.discovery;
  if (!a) return '';
  if (a.mode==='fight') return 'Ambushers left · '+a.foes.filter(w=>w.hp>0).length;
  const dx=a.obj.x-sc.p.x, dy=a.obj.y-sc.p.y;
  const dir=Math.hypot(dx,dy)<12 ? '' : ['→','↘','↓','↙','←','↖','↑','↗'][(Math.round(Math.atan2(dy,dx)*4/Math.PI)+8)%8];
  if (a.mode==='race') return (a.e.kind==='thief'?'Catch the goblin':'Reach the cache')+' '+dir+' · '+Math.ceil(a.left)+'s';
  return (a.e.state==='prize'?'Collect your reward':RW_DISCOVERY[a.e.kind][0])+' '+(discoveryNear(sc)?'· Use':dir);
}
function discoveryFinish(sc,a,amount,message) {
  if (sc.discovery!==a) return;
  sc.discovery=null;
  if (S.run.diff==='nightmare' && ['curse','nest','thief','rubble'].includes(a.e.kind) &&
      (a.e.state==='prize' || amount>0)) S.run.relicFind=true;
  if(amount) bloomBurst(sc,a.obj.x,a.obj.y,0xf7c460,'crown');
  a.e.state='done'; a.mark.destroy(); a.obj.destroy();
  S.gold+=amount;
  if (amount) sfx('coin');
  if (message) toast(message+(amount?' +'+amount+'g':''),2300);
  ui(); rwHud(true,sc); save();
}
function discoveryChoice(sc,a,body,actions) {
  const buttons=actions.map(([label],i)=>'<button class="mbtn go" id="discover'+i+'">'+label+'</button>').join('');
  modal('<h2>'+RW_DISCOVERY[a.e.kind][0]+'</h2><p>'+body+'</p><div class="row" style="flex-direction:column;align-items:stretch;gap:6px">'+buttons+
    '<button class="mbtn" id="mClose">Leave for now</button></div>',()=>{
    actions.forEach(([,act],i)=>{
      const button=$('discover'+i);
      button.onclick=()=>{
        if (sc.discovery!==a || a.mode || $('discover'+i)!==button) return;
        closeModal(); act();
      };
    });
  });
}
function discoveryVault(sc,a,step=0,miss=false) {
  const e=a.e, clues={Rain:'falls from clouds',Seed:'sleeps in the soil',Bloom:'opens its petals'};
  const verse=e.order.map(k=>clues[k]).join(' · ');
  discoveryChoice(sc,a,(miss?'The stones reset. ':'')+'The inscription reads “'+verse+'”. Match the carvings in order for '+e.gold+'g. '+step+'/3 lit.',
    ['Bloom','Rain','Seed'].map(k=>[k,()=>{
      if (e.order[step]!==k) return discoveryVault(sc,a,0,true);
      sfx('sparkle');
      if (step===2) discoveryFinish(sc,a,e.gold,'The stone door opens.');
      else discoveryVault(sc,a,step+1);
    }]));
}
function discoveryUse(sc) {
  const a=sc.discovery,e=a.e, choose=(body,actions)=>discoveryChoice(sc,a,body,actions);
  const finish=(n,msg)=>discoveryFinish(sc,a,n,msg);
  if (e.state==='prize') {
    const id=e.kind==='nest'?eggOf():null;
    if (id && (!invRoom(id) || !rwGain(id,1))) return toast('Make space for the egg, then come back.');
    if (e.kind==='curse') { stat('chest'); bountyEv('chest'); }
    return finish(id?0:e.gold,id?'You rescued a '+itemName(id)+'.':'The curse lifts.');
  }
  switch (e.kind) {
    case 'vault': return discoveryVault(sc,a);
    case 'camp': {
      const seed=rwRegK()==='hollows'?'seed_marshlily':'seed_glowroot';
      const cash=Math.ceil(e.gold/2);
      return choose('Someone left a dry seed pouch and a purse beside a cold fire. Take one and leave the other for the next traveller.',
        [[itemName(seed)+' × 2',()=>{
          if (!invRoom(seed,2)) return toast('Make room in your pack first.');
          if (rwGain(seed,2)) finish(0,'Seeds packed for home.');
        }],['Take '+cash+'g',()=>finish(cash,'You tuck the purse away.')]]);
    }
    case 'spring': {
      const options=[];
      if (S.hero.hp<heroMax()) options.push(['Drink · restore 40% health',()=>{
        S.hero.hp=Math.min(heroMax(),S.hero.hp+Math.ceil(heroMax()*.4)); sfx('heal'); finish(0,'The spring runs dry.');
      }]);
      if (!S.mon.job && !S.mon.down && S.mon.hp<monMax()) options.push(['Let your companion drink · full health',()=>{
        S.mon.hp=monMax(); sfx('heal'); finish(0,'Your companion perks up.');
      }]);
      return choose(options.length?'A single cup of clear water wells up between the stones.':'Everyone is healthy. You can return later.',options);
    }
    case 'hurt': {
      const name=SPECIES[e.sp].name;
      const foods=['kibble','veg_biscuit','herb'].filter(id=>ITEMS[id] && invCount(id)>0);
      return choose(monPic(e.sp,56)+' A hurt '+name+' is hiding in the roots. Offer kibble, a veggie biscuit or a medicinal herb to bring it home.',
        foods.map(id=>['Give one '+itemName(id),()=>{
          if (invCount(id)<1) return toast('That item is no longer in your pack.');
          invRemove(id,1);
          const c=monNew(e.sp,Math.min(RESCUE_MAX,Math.max(1,rwLv(S.run.depth)-2)),false);
          // Complete the rescue and its cost in one save, even with a full team.
          const team=S.team ||= [], ranch=S.ranch ||= [];
          const dest=team.length+1<TEAM_MAX?team:ranch;
          dest.push(c); (S.seen ||= {})[c.sp]=1;
          SND.jingle('befriend'); finish(0,name+(dest===team?' joins your team!':' is safe at the ranch.'));
        }]));
    }
    case 'curse': case 'nest': {
      const nest=e.kind==='nest';
      return choose((nest?'A regional egg is tangled in thorns.':'Two voices whisper under the lid. The chest holds '+e.gold+'g.')+
        ' Two foes will attack. Leaving or reloading during the fight forfeits the prize.',
        [[nest?'Defend the egg':'Open the chest',()=>discoveryBegin(sc,a,true)]]);
    }
    default: {
      const chase=e.kind==='thief';
      return choose((chase?'Catch the goblin by running up to it within 12 seconds.':'Break the cracked stones and reach the exposed cache within 9 seconds before it collapses.')+
        ' Worth '+e.gold+'g. Leaving or reloading ends the attempt.',
        [[chase?'Give chase':'Break through',()=>discoveryBegin(sc,a,false)]]);
    }
  }
}

// Spend the attempt before spawning anything. A retreat cannot reroll a fight
// or farm its drops. A cleared nest stays claimable until the player has space.
function discoveryBegin(sc,a,fight) {
  if (a.mode || a.e.state!=='waiting') return;
  const e=a.e, tiles=rwDiscoveryTiles(sc,e.x,e.y);
  const far=tiles.filter(([x,y,d])=>d>=5 && d<=14 && Math.hypot(x-sc.p.tx,y-sc.p.ty)>=4);
  if (far.length<2) return toast('There is too little room here. Move to the other side and try again.');
  const last=far[far.length-1];
  if (fight) {
    const first=far.find(([x,y])=>Math.hypot(x-last[0],y-last[1])>=3) || far[0];
    const foes=rwRegK()==='hollows'?['en_sh_gob','en_sh_fly']:['en_gob_mace','en_gob_archer'];
    a.mode='fight'; e.state='lost'; save();
    a.foes=[first,last].map(([x,y],i)=>{
      const w=sc.addFoe(foes[i],x,y);
      Object.assign(w,{aggro:true,target:'hero',cool:0,t:1.2+i*.45});
      popNum(sc,w.x,w.y-28,'!','#F8D239',8,850);
      return w;
    });
    a.mark.setText('!');
    sfx('growl');
  } else {
    const chase=e.kind==='thief';
    const path=sc.findPath(e.x,e.y,new Set([last[0]+','+last[1]]));
    if (!path?.length) return toast('The trail is blocked.');
    a.mode='race'; a.start=[sc.p.x,sc.p.y]; a.left=chase?12:9; a.path=path; e.state='lost'; save();
    a.mark.setText('!');
    if (chase) {
      const [x,y]=path.shift();
      a.obj.setPosition(x*T+8,y*T+14);
      sfx('swing');
    } else {
      sc.chips(a.obj.x,a.obj.y-6,0xB69C85); sfx('mine');
      a.obj.setTexture('chest').setScale(1).setPosition(last[0]*T+8,last[1]*T+14);
    }
    a.obj.setDepth(a.obj.y);
    a.mark.setPosition(a.obj.x,a.obj.y-a.obj.displayHeight-7);
  }
  rwHud(true,sc);
}
function discoveryTick(sc,dt) {
  const a=sc.discovery;
  if (!a || sc.going || sc.sleeping || modalOpen() || !S.run) return;
  if (a.mode==='fight' && !a.foes.some(w=>w.hp>0)) {
    a.e.state='prize'; a.mode=null; a.mark.setText('★'); a.obj.clearTint();
    save(); sfx('clear'); toast('Safe now. Collect your reward at the star.');
  }
  if (a.mode==='race') {
    a.left-=dt;
    if (a.left<=0) return discoveryFinish(sc,a,0,a.e.kind==='thief'?'The goblin slipped away.':'The cache is buried.');
    const o=a.obj, e=a.e;
    if (e.kind==='thief' && a.path.length) {
      const [x,y]=a.path[0], dx=x*T+8-o.x, dy=y*T+14-o.y, d=Math.hypot(dx,dy);
      const dir=sc.dirOf(dx,dy,'down');
      o.play(a.key+'_walk_'+dir,true);
      if (dx) o.setFlipX(dx<0);
      const step=Math.min(1,dt*52/(d||1));
      o.setPosition(o.x+dx*step,o.y+dy*step).setDepth(o.y);
      a.mark.setPosition(o.x,o.y-o.displayHeight-7);
      if (step===1) {
        a.path.shift();
        if (!a.path.length) {
          const back=sc.findPath(x,y,new Set([e.x+','+e.y]));
          if (back?.length) a.path=back;
        }
      }
    }
    if (Math.hypot(sc.p.x-a.start[0],sc.p.y-a.start[1])>=22) a.moved=true;
    if (a.moved && Math.hypot(sc.p.x-o.x,sc.p.y-o.y)<17 && sc.passable(sc.p.tx,sc.p.ty))
      return discoveryFinish(sc,a,e.gold,e.kind==='thief'?'You caught the goblin!':'You saved the cache!');
  }
  // Only refresh the HUD when the clock, direction or available action changes.
  const hint=discoveryHint(sc);
  if (a.hint!==hint) { a.hint=hint; rwHud(true,sc); }
}
