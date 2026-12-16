// ---------- The Sunken Hollows story (10 Dec 2026) ----------
// The developer's decisions (Docs page "Beneath the Bloom: The Sunken Hollows Story", the Decided table): Hollis tried to hold the Rootgate
// open for his partner Marigold, a great swamp toad, on the night its light died, and it closed before she reached it. The King's seal
// drove her mad: she is the Bog Mother. Pip is lost in the fog first (one satchel, holding a black seal; three until 16 Dec 2026), then Fern (Marshlily
// bulbs), then Arthur (a Glowfin, and his story of the giant toad). Hollis tells you everything by his campfire after dark and gives you
// Marigold's bell, which opens her lair; at half health the bell makes her freeze. Beaten, she is herself again; Hollis comes through the
// roots to meet her, and Hazel, who she was hiding, is freed. Marigold lives at Hollis's camp: fed a fish once a day she makes Bog Pearls,
// which Hollis swaps for rare seeds, Runestones and Bloombeast treats. Hazel's recipe book, then the broken seal: numbered II.
// Their homes (greenhouse, fishing hut, general store, tavern) wait for the buildings' art. Raids come after (a few days after the end,
// with Hollis's tutorial and the Rootgate's crystal seed).
// S.sh (new field): open, sealShown, conf ('due' | 'done'), bell, won, reunion, end (the day), fed (the day Marigold last ate).
// S.vq gains pip (satchels found, a number, then 'done'), fern ('bulbs' | 'done'), arthur ('fish' | 'got' | 'done'), hazel ('book' | 'got' | 'done').
const shS = () => (S.sh = S.sh || {});
const shOpen = () => S.restored === 'done' && !!shS().open;
Object.assign(CAMP_SPOT, { pip: [3.4, 3.4], fern: [-7, 4.2], arthur: [4.6, 6.6], hazel: [-2.4, 8.4] });   /* where each waits at Hollis's camp, in tiles from his door */
const MARI_SPOT = [1.2, 6.2];   /* Marigold's spot at the camp, in tiles from Hollis's door */
RW_CAGED_IN_WORKSHOP.push('pip', 'fern', 'arthur');   /* Hazel is the Bog Mother's, in the lair */
const SH_NEED = { bulbs: 3 };
Object.assign(RW_FREE, {
  pip: { quest: 0, shout: ['Hello? Is that a lantern? Is it a friendly lantern?', "Don't go into the fog! I did, and look at me.", "I'm over here! By the light!"],
    met: [["{shock}A person! A real, solid person!", "{happy}Pip Thistledown. I kept the general store, back when there was a village to keep it for."], ["{worried}I came looking for my stock and got lost in the fog. Days ago. Weeks? The fog eats days."]],
    free: [["{happy}Out! Out of the fog! I could kiss a turnip.", "{worried}I dropped my satchel somewhere in the Hollows, running. Everything I own is in it."], ["{idea}Hollis has a camp in the valley? Then that's where I'll be. If you see my satchel on your travels..."], ["{worried}And tell Hollis what's in the black water at the end of the swamp. A toad, big as a barn. She looked right at me.", "{think}He'll want to know. Trust me."]] },
  fern: { quest: 'bulbs', shout: ['Over here, in the reeds!', 'Mind the boardwalk, it bites!', "Please, I can hear you! I'm in the old stilt house!"],
    met: [["{shock}Oh! You're not a goblin. You're not even soggy.", "{happy}Fern Mossley. I grew everything green in the village, once."], ["{worried}They caught me picking Marshlilies and shut me in here. I've talked to the reeds so much they've started answering."]],
    free: [["{happy}Free! And dry! Well, drier.", "{think}You came through the Rootgate? Who's keeping it now?"], ["{shock}Hollis? Keeper Hollis? He's alive?", "{worried}Everyone thought he went down with the gate. I'll go to him. Bring me some Marshlily bulbs, would you? I can't grow a thing without them."]] },
  arthur: { quest: 'fish', shout: ['Oi! Over by the water!', "Don't step on the lily pads, they're not as solid as they look!", 'Get me out and I will tell you where the big ones bite.'],
    met: [["{think}Hm. Took your time.", "{happy}Arthur Deepwell. Forty years I fished these ponds. Now look at me, fished out of them."], ["{worried}Those drowned soldiers dragged me here. Didn't even let me bring my rod."]],
    free: [["{happy}That's better. Smell that? Water. Proper water.", "{think}A camp in the valley, you say? Hollis's camp?"], ["{worried}...Hollis. I've a thing or two to tell him.", "{idea}Bring me a Glowfin from the lily ponds and I'll know my luck's turned. Bright little things. You'll see them shine."]] },
  hazel: { quest: 'book', shout: ["Is it over? Is she all right?", "Don't hurt her any more, love, she's done!", "I'm behind her, in the reeds!"],
    met: [["{shock}Oh, thank goodness. She wasn't keeping me, love.", "{worried}She was hiding me. From those drowned soldiers. Every time they came, she'd sit on top of me like an egg."], ["{happy}Hazel Copperpot. I kept the tavern. And I'll keep it again, if someone gets me out of these reeds."]],
    free: [["{happy}There. Legs still work.", "{worried}The soldiers took my recipe book. Every dish the village ever loved is in it."], ["{think}They stuff what they take into the old sunken ruins. Find it, and I'll feed this whole valley."]] },
});
Object.assign(V_CHAT, {
  pip: ["{happy}Buying, selling, swapping! Well, I will be, once I've a shop.", "{think}A good shopkeeper knows what you need before you do. I know you need a nap.", "{laugh}I counted my buttons this morning. Still eleven. Business is stable."],
  fern: ["{happy}Everything grows if you talk to it nicely. Except mint. Mint grows if you look at it.", "{think}Marshlilies like wet feet. Plant them right by the water.", "{idea}Give me glass and a bit of sun and I'll make the valley a greenhouse."],
  arthur: ["{think}Patience. That's fishing. That's everything, really.", "{laugh}Hollis once caught a boot and called it a fine trout. Ate it, too.", "{happy}The ponds out there are coming back. I can hear them."],
  hazel: ["{happy}Nobody leaves my tavern hungry. Not even Hollis, and he tries.", "{think}A good meal before a long walk. That's half of being brave.", "{laugh}Marigold ate a whole pot of my stew once. Pot and all, very nearly."],
});
Object.assign(V_REWARD, { pip: { gold: 150, reed_basket: 1 }, fern: { gold: 120, seed_marshlily: 2 }, arthur: { gold: 120, fish_stew: 2 }, hazel: { gold: 200, glow_stew: 2 } });
Object.assign(V_GIFT, { pip: "{happy}And a basket! Twelve slots, hand-woven. On the house. Don't tell the house.", fern: "{happy}Have two of the bulbs back, to start your own. They like wet feet.", arthur: "{wink}And some stew. Fish stew. You'd be surprised how much fish I know about.", hazel: "{happy}And a little something from the pot. My first stew in years." });
ITEMS.bog_pearl = { name: 'Bog Pearl', sell: 0, icon: 'i_bog_pearl', stack: 999, desc: "Marigold makes these when she's fed. Hollis swaps them for rare things at his camp." };

const SH_SATCHELS = 1;   // Pip's satchels to find (the developer, 16 Dec 2026: "3 is too many 1 is enough"); an older save part-way through counts as done
// which villager this swamp run holds
function shCaged() { const V = S.villagers || {}, q = S.vq || {}, H = shS(); if (!shOpen()) return null;
  if (!V.pip) return 'pip';
  if (H.bell && !V.hazel) return 'hazel';   /* behind the Bog Mother: the run's one cage goes to the guardian room */
  if (!V.fern) return 'fern'; if (!V.arthur) return 'arthur'; return null; }   /* since 16 Dec 2026 they don't wait on each other's errands */

// story finds on runs: one a run, in a room chosen when the run starts (S.run.qf, new field: { node, k, got })
const SH_FIND = { satchel: { icon: 'i_pips_pack', name: "Pip's satchel", likes: ['clearing', 'logs', 'pond', 'rocky'] }, glowfin: { icon: 'i_glowfin', name: 'a Glowfin', likes: ['pond'] }, book: { icon: 'bu_icon_journal', name: "Hazel's recipe book", likes: ['ruins'] } };
function shFindNeed() { const V = S.villagers || {}, q = S.vq || {};
  if (V.pip && typeof q.pip === 'number' && q.pip < SH_SATCHELS) return 'satchel'; if (q.arthur === 'fish') return 'glowfin'; if (q.hazel === 'book') return 'book'; return null; }
function shFindPlan(R) { const k = shFindNeed(); if (!k || !R.graph) return; const all = Object.values(R.graph.nodes).filter(n => n.d >= 3 && n.d < RW_DEPTHS && n.kind !== 'guardian' && n.kind !== 'workshop' && n.kind !== 'roots'), like = all.filter(n => SH_FIND[k].likes.includes(n.kind)), L = like.length ? like : all;
  if (L.length) R.qf = { node: L[R.seed % L.length].id, k }; }
function shFindDraw(sc, room) { const R = S.run; if (!R.qf || R.qf.got) return; const [x, y] = room.qfind, F = SH_FIND[R.qf.k], key = sc.textures.exists(F.icon) ? F.icon : 'i_bag';
  sc.qfind = sc.add.image(x * T + 8, (y + 1) * T - 3, key).setDisplaySize(12, 12).setOrigin(.5, 1).setDepth((y + 1) * T - 3); sc.lights.push([x * T + 8, y * T + 10, 14, 0xFFE8A8, 1]);
  const tag = sc.qfTag = sc.add.text(x * T + 8, y * T - 6, '!', { fontFamily: 'Fable, Georgia, serif', fontStyle: 'bold', fontSize: '12px', color: '#F2B22B', stroke: '#3A3A50', strokeThickness: 3 }).setOrigin(.5).setResolution(4).setDepth(9999);
  sc.tweens.add({ targets: tag, y: tag.y - 3, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.inOut' }); }
function shPick(sc, fx, fy) { const R = S.run, room = sc.room, q = S.vq = S.vq || {}; if (!sc.cleared) return toast('Deal with the foes first!', 1200);
  R.qf.got = 1; sc.qfind.destroy(); sc.qfind = null; if (sc.qfTag) sc.qfTag.destroy(); room.grid[room.qfind[1]][room.qfind[0]] = 0; sc.fx(fx * T + 8, fy * T, 'level_up'); sfx('quest');
  let msg = '';
  if (R.qf.k === 'satchel') { q.pip = (typeof q.pip === 'number' ? q.pip : 0) + 1;
    if (q.pip >= SH_SATCHELS) { shS().seal = 'got'; msg = "Pip's satchel! Tucked inside is something that isn't his: a lump of black wax, pressed with a crown. Show Hollis, and take Pip his satchel."; }
    else msg = `Found one of Pip's satchels (${q.pip}/${SH_SATCHELS}). Tell him at Hollis's camp.`; }
  if (R.qf.k === 'glowfin') { q.arthur = 'got'; msg = 'A Glowfin, shining like a lamp under the lily pads! Take it to Arthur.'; }
  if (R.qf.k === 'book') { q.hazel = 'got'; msg = "Hazel's recipe book, soggy but whole! Take it to her at Hollis's camp."; }
  save(); questUi(); return toast(msg, 3600); }

// the quest box
function shQuest() { if (S.restored !== 'done') return ''; const H = shS(), V = S.villagers || {}, q = S.vq || {}, who = shCaged();
  const box = (t, sub, ls, rw) => `<b>${t}</b><div>${sub}</div>` + ls.map(([ok, x]) => `<small class="${ok ? 'ok' : ''}">${ok ? '✓' : '•'} ${x}</small>`).join('')
    + (rw ? `<small style="opacity:.75">Reward: ${Object.entries(V_REWARD[rw]).map(([k, n]) => k === 'gold' ? n + 'g' : n + ' ' + itemName(k)).join(', ')}</small>` : '');
  if (!H.open) return box('The Southern Roots', 'A new path under the blossom', [[0, 'Talk to Hollis at his camp']]);
  if (who === 'pip') return box('Lost in the Fog', 'A lantern deep in the swamp', [[0, 'Someone is lost deep in the Sunken Hollows (room 6 or 7)'], [0, 'Find them and lead them out']]);
  if (H.conf !== 'done') return box('What the Keeper Left Behind', 'Pip saw something in the black water', [[0, "Tell Hollis at his camp what Pip saw"]]);
  if (H.bell && !H.won) return box('The Bog Mother', "Marigold's bell", [[1, "Carry Marigold's bell"], [0, 'Reach the end of the Sunken Hollows'], [0, 'Face the Bog Mother']]);
  if (H.won && !V.hazel) return box('Someone in the Reeds', "Behind the Bog Mother's pool", [[0, 'Free whoever Marigold was hiding, beside her pool at the end of the Hollows']]);
  if (!H.end) return box('Hollows Restored', 'Marigold is home', [[1, 'Hazel is free'], [0, 'Talk to Hollis']]);
  return ''; }

// the four at the camp: their quests (villagerTalk calls this first)
function shTalk(sc, id) { if (!['pip', 'fern', 'arthur', 'hazel'].includes(id)) return false; const q = S.vq = S.vq || {}, first = VILLAGER[id].split(' ')[0], talk = (ls, done) => sc.guideTalk(ls, done, first), Rw = V_REWARD[id];
  const room = () => Object.keys(Rw).every(k => k === 'gold' || invRoom(k, Rw[k])), full = () => { talk([["{think}Make a little room in your inventory first. I've something for you."]]); return true; };
  const finish = (title, ls) => { ls[ls.length - 1] = [...ls[ls.length - 1], V_GIFT[id]]; save(); ui(); questUi();
    talk(ls, () => { for (const [k, n] of Object.entries(Rw)) { if (k === 'gold') S.gold += n; else addItem(k, n); } save(); ui(); questUi(); sfx('coin');
      const got = Object.entries(Rw).map(([k, n]) => k === 'gold' ? `+${n}g` : `+${n} ${itemName(k)}`).join('   '); setTimeout(() => toast(got, 2600), 1800); setTimeout(() => toast(`Quest complete: ${title}.`, 2600), 4500); }); return true; };
  if (id === 'pip' && typeof q.pip === 'number') {
    if (q.pip >= SH_SATCHELS) { if (!room()) return full(); q.pip = 'done'; if (!shS().seal) shS().seal = 'got';   /* a save that had 1 or 2 of the old 3 gets the seal here */ return finish("Pip's Satchel", [["{shock}My satchel! My buttons, my ledger, my lucky spoon!", "{happy}You're a marvel. An absolute marvel."], ["{worried}There was something odd in it too, wasn't there? Black wax. I pried it off a lantern post in the fog.", "{think}The fog went wrong around those posts. Show it to Hollis. He knows old things."]]); }
    return talk([["{worried}My satchel's out there somewhere in the Hollows. Brown, patched, smells faintly of cheese.", "{happy}It's my whole shop in one bag!"]]), true; }
  if (id === 'fern' && q.fern === 'bulbs') { const n = invCount('seed_marshlily');
    if (n >= SH_NEED.bulbs) { if (!room()) return full(); invRemove('seed_marshlily', SH_NEED.bulbs); q.fern = 'done'; return finish('Marshlily Bulbs', [["{happy}Oh, they're lovely. Plump as anything.", "{idea}With these I can start a proper bed. And a greenhouse, one day."], ["{think}Hollis used to bring me pears when I was small. He had a great toad then, Marigold, big as a hay cart.", "{worried}I asked him about her. He went very quiet. I don't think I'll ask again."]]); }
    return talk([["{think}Marshlily bulbs come from the wild lilies and the reed beds out in the Hollows.", `{happy}Bring me ${SH_NEED.bulbs} and I'll get growing again. You've ${n} so far.`]]), true; }
  if (id === 'arthur' && (q.arthur === 'fish' || q.arthur === 'got')) {
    if (q.arthur === 'got') { if (!room()) return full(); q.arthur = 'done'; return finish('A Glowfin for Arthur', [["{happy}A Glowfin. Look at her shine.", "{think}My luck's turned, then. Now I'll tell you what I came to tell Hollis."],
      ["{worried}Night the light went out, the water came up black. Fast as a tide.", "{think}Then a toad, big as a barn, came up out of the reeds and held them apart with her own back. We ran down the gap she made. All of us that got out."],
      ["{tired}Last I saw, the water was closing over her.", "{worried}Hollis knew that toad. I saw his face, after. You should ask him. Gently."]]); }
    return talk([["{think}Glowfin live under the lily pads in the swamp's ponds. Bright little things.", "{happy}Bring me one and I'll know my luck's turned."]]), true; }
  if (id === 'hazel' && (q.hazel === 'book' || q.hazel === 'got')) {
    if (q.hazel === 'got') { if (!room()) return full(); q.hazel = 'done'; return finish('The Lost Recipes', [["{shock}My book! Soggy, but every page is there.", "{happy}Pie crust, three kinds of stew, Hollis's birthday cake. He always burns the candles."], ["{idea}Give me a kitchen and I'll feed this valley till it bursts.", "{think}Go and see Hollis, love. He's been staring at that wax all week."]]); }
    return talk([["{worried}The drowned soldiers stuff what they take into the old sunken ruins.", "{think}A thick book, brown cover, gravy on most of it. You can't miss it."]]), true; }
  return false; }

// what still stands between you and the Bog Mother (the black water says it)
function shBellStep() { return (S.villagers || {}).pip ? "Tell Hollis at his camp what Pip saw." : 'Someone is lost deep in the fog: find them first.'; }
// the Hollows' side quests (16 Dec 2026, the developer: the road to the boss was "far too convoluted"): none of these holds up the story
function shSide() { if (S.restored !== 'done' || !shS().open) return []; const H = shS(), V = S.villagers || {}, q = S.vq || {}, who = shCaged(), out = [],
    box = (t, sub, ls, rw) => `<b>${t}</b><div>${sub}</div>` + ls.map(([ok, x]) => `<small class="${ok ? 'ok' : ''}">${ok ? '✓' : '•'} ${x}</small>`).join('')
      + (rw ? `<small style="opacity:.75">Reward: ${Object.entries(V_REWARD[rw]).map(([k, n]) => k === 'gold' ? n + 'g' : n + ' ' + itemName(k)).join(', ')}</small>` : '');
  if (H.seal === 'got' && !H.sealShown) out.push(['sh_seal', box('A Black Seal', 'Wax pressed with a crown', [[1, "Found in Pip's satchel"], [0, 'Show it to Hollis']])]);
  if (V.pip && typeof q.pip === 'number') out.push(['sh_pip', box("Pip's Satchel", 'Dropped somewhere in the Hollows', [[q.pip >= SH_SATCHELS, "Find Pip's satchel on a swamp run"], [0, "Bring it to Pip at Hollis's camp"]], q.pip >= SH_SATCHELS ? 'pip' : null)]);
  if (V.pip && !V.fern) out.push(['sh_fern', box('The Stilt Village', 'Someone is calling from the reeds', [[0, who === 'fern' ? 'Someone is caged in the Sunken Hollows (room 6 or 7)' : 'Someone is caged in the Hollows (after the Bog Mother)'], [0, 'Find them and set them free']])]);
  if (V.fern && q.fern === 'bulbs') { const n = invCount('seed_marshlily'); out.push(['sh_bulbs', box('Marshlily Bulbs', "Fern's greenhouse", [[n >= SH_NEED.bulbs, `Gather Marshlily Bulbs in the Hollows (${Math.min(n, SH_NEED.bulbs)}/${SH_NEED.bulbs})`], [0, "Bring them to Fern at Hollis's camp"]], 'fern')]); }
  if (V.fern && !V.arthur) out.push(['sh_arthur', box('The Lily Pond', 'An old voice by the water', [[0, 'Someone is caged in the Sunken Hollows (room 6 or 7)'], [0, 'Find them and set them free']])]);
  if (V.arthur && (q.arthur === 'fish' || q.arthur === 'got')) out.push(['sh_fish', box('A Glowfin for Arthur', 'His luck, turned', [[q.arthur === 'got', 'Catch a Glowfin in a lily pond room'], [0, "Bring it to Arthur at Hollis's camp"]], 'arthur')]);
  if (V.hazel && (q.hazel === 'book' || q.hazel === 'got')) out.push(['sh_book', box('The Lost Recipes', "Hazel's book", [[q.hazel === 'got', 'Find the recipe book in sunken ruins'], [0, "Bring it to Hazel at Hollis's camp"]], 'hazel')]);
  return out; }

// Hollis's part (askHollis calls this first): the story's scenes in order
function shHollis(sc) { if (S.restored !== 'done') return false; const H = shS(), q = S.vq || {}, nm = S.hero.name || 'Farmer';
  const scene = (lines, then) => { sc.guideTalk(lines, () => { save(); ui(); questUi(); if (then) then(); }); return true; };
  if (!H.open) { H.open = 1; return scene([
    ["{happy}There's the new path. Under all that blossom, if you can believe it.", "{think}The Sunken Hollows. Reed beds, boardwalks, and fog you could spread on toast."],
    ["{idea}The Rootgate will take you there now. Step through and choose the swamp.", "{worried}Mind the fog, and mind the water. Some of it is deeper than it looks."],
    ["{worried}I... won't come further than the gate. Not yet.", "{happy}You'll tell me what you find?"]], () => toast('The Sunken Hollows are open: step through the Rootgate.', 3000)); }
  if (H.seal === 'got' && !H.sealShown) { H.sealShown = 1; return scene([
    ["{shock}Where did you get that?", "{worried}A crown, pressed in black wax. Like the one on the Chief's throne."],
    ["{think}On the lantern posts, Pip says. And the fog went wrong around them.", "{worried}I've seen this mark before. A long time ago."],
    ["{tired}Put it away for now, would you? I need to think.", `{happy}You've done well, ${nm}. Better than well.`]]); }
  if ((S.villagers || {}).pip && H.conf !== 'done') {   /* since 16 Dec 2026 straight after Pip, at any hour (was: after Arthur's Glowfin, after 8 pm) */
    H.conf = 'done'; H.bell = 1; return scene([
      ["{tired}Sit down. The fire's warm.", "{think}I was the Keeper, you know. It was my job to keep the gate. I'm not much good with a stick, but I was good at that."],
      ["{worried}That night, something came up the roots. Black, like that wax. The light was going out, and everyone on the other side was running for home.", "{think}Marigold was holding the swamp path open so the last of them could get through. My partner. A great swamp toad, the best friend I ever had."],
      ["{worried}I held the gate. I held it as long as I could. My hands were bleeding on the bark.", "{tired}It closed anyway. She was ten steps away. I saw her face."],
      ["{think}A toad, Pip says. Big as a barn, in the black water. I knew the moment he said it.", "{worried}Whatever came up the roots that night is in her. That's why she's like this."],
      ["{idea}This was her bell. She'd come to it from anywhere in the Hollows. Take it. The black water at the end of the swamp will let you through with it.", "{tired}If any of her is still in there, she'll know it."],
      ["{worried}I can't ask you to save her.", `{tired}But I'm asking you not to give up on her, ${nm}.`]],
      () => { sfx('quest'); toast("Marigold's bell. The way to the Bog Mother is open.", 3200); }); }
  if ((S.villagers || {}).hazel && !H.end) { H.end = S.day; return scene([
    ["{happy}Look at us. More neighbours every week, and Hazel's already arguing with Bram about pastry.", "{laugh}And Marigold has eaten every fish in the valley. Twice."],
    ["{think}I took a proper look at the seal. The one that broke off her shell. Turn it over. See the mark? Two strokes.", "{worried}The Chief's was the first. This is the second. If there's a second, there's a third. And a land for every one."],
    ["{think}The roots past the Hollows run east, towards the Dustfall Canyon. Whatever's marked out there is waiting.", "{worried}And whoever set those seals will know one's been broken. Keep a light in your windows at night."],
    ["{happy}But not tonight. Tonight, Hazel's cooking.", `{laugh}Thank you, ${nm}. For all of it.`]],
    () => { sfx('quest'); stat('hollows'); setTimeout(() => toast('Quest complete: Hollows Restored.', 3000), 600); }); }
  return false; }

// after the Bog Mother falls: the seal cracks, she is Marigold again, and Hollis comes through the roots
function shVictory(sc) { const H = shS(); stat('bog'); if (H.reunion) return; H.won = 1; H.reunion = 1; save(); questUi();   /* set now, so leaving mid-scene can't lose Marigold */
  const boss = sc.wilds.find(w => w.en && EN[w.sp] && EN[w.sp].boss) || null, bx = boss ? boss.x : sc.room.w / 2 * T, by = boss ? boss.y : 8 * T;
  sc.time.delayedCall(1600, () => {
    if (boss && boss.spr) boss.spr.setVisible(false);
    const m = sc.mariV = sc.add.sprite(bx, by, 'wl_marigold', 0).setOrigin(.5, 56 / 64).setDepth(by).setAlpha(0); mariAnims(sc);
    m.play('mari_idle'); sc.tweens.add({ targets: m, alpha: 1, duration: 900 }); sc.fx(bx, by - 16, 'level_up'); bloomBurst(sc,bx,by-12,0xbff3c4,'Leaf',20); if(!calmBloom()) sc.cam.flash(400, 200, 255, 200);
    toast('The black wax cracks off her shell and sinks. The water clears.', 3000);
    const ex = sc.room.w / 2 * T, ey = (sc.room.h - 3) * T, g = sc.textures.exists('npc_guide') ? sc.add.sprite(ex, ey, 'npc_guide', 112 + 6).setOrigin(.5, 1).setDepth(ey) : null;
    sc.time.delayedCall(2600, () => {
      if (g) { if (sc.anims.exists('g_walk_up')) g.play('g_walk_up'); sc.tweens.add({ targets: g, x: bx - 18, y: by + 14, duration: 2600, onUpdate: () => g.setDepth(g.y), onComplete: () => { if (sc.anims.exists('g_idle_right')) g.play('g_idle_right'); } }); }
      sc.time.delayedCall(2900, () => talkSeq(sc, [
        ['Hollis', ["{shock}I heard the bell. I couldn't wait on the other side again."]],
        ['Hollis', ["{tired}Hello, old girl.", "{worried}I'm sorry. I'm so sorry. I held it as long as I could."]],
        cont => { toast('Marigold leans her whole head against his chest, and he nearly falls over.', 3000); sc.tweens.add({ targets: m, x: m.x - 6, duration: 400, yoyo: true }); sc.time.delayedCall(2600, cont); },
        ['Hollis', ["{laugh}Still heavier than a cart of turnips. Good. Good.", "{happy}Come home, Marigold. There's a whole valley that owes you supper."]],
        ['Hollis', ["{think}Someone's in the reeds behind her pool. Go on. I've got her."]]],
        () => { sfx('quest'); toast('Marigold will be waiting at Hollis\'s camp.', 2800); })); }); }); }

// Marigold at Hollis's camp: fed a fish once a day, she makes Bog Pearls
const PEARL_FISH = Object.keys(typeof FISH === 'object' ? FISH : {});
/* Marigold's own sheet (wl_marigold, the developer's drawing, 10 Dec 2026): rows of four, idle 0-3, walk 4-7, eating a fish 8-11,
   falling asleep 12-15, side idle 16-19; feet on y = 56 of the 64 px cell. She sleeps at the camp from 10 pm to 6 am. */
function mariAnims(sc) { const mk = (key, a, rate, rep) => { if (!sc.anims.exists(key)) sc.anims.create({ key, frames: [0, 1, 2, 3].map(i => ({ key: 'wl_marigold', frame: a + i })), frameRate: rate, repeat: rep }); };
  mk('mari_idle', 0, 3, -1); mk('mari_eat', 8, 5, 1); mk('mari_sleep', 12, 2, 0); }
const mariNight = () => S.time >= 1320 || S.time < 360;
function mariRest(m) { if (!m || !m.scene) return; if (mariNight()) { m.play('mari_sleep'); } else m.play('mari_idle'); }
function shValley(sc) { if (!shS().reunion || !sc.textures.exists('wl_marigold')) return; const [cx, cy] = GUIDE.camp, x = (cx + MARI_SPOT[0]) * T, y = (cy + MARI_SPOT[1]) * T;
  mariAnims(sc); sc.mari = sc.add.sprite(x, y, 'wl_marigold', 0).setOrigin(.5, 56 / 64).setDepth(y); mariRest(sc.mari);
  sc.time.addEvent({ delay: 20000, loop: true, callback: () => { const m = sc.mari; if (m && m.scene && !m._eat && (m.anims.currentAnim || {}).key !== (mariNight() ? 'mari_sleep' : 'mari_idle')) mariRest(m); } }); }
function shFeed(sc) { const H = shS();
  if (H.fed === S.day) { toast("Marigold is dozing, full of fish. Come back tomorrow.", 2200); return true; }
  const fish = PEARL_FISH.filter(id => ITEMS[id] && invCount(id) > 0).sort((a, b) => itemSell(a) - itemSell(b))[0];
  if (!fish) { toast('Marigold blinks at you hopefully. She would love a fish (from a fishing hut or net).', 2600); return true; }
  if (!invRoom('bog_pearl', 2)) { toast('Make room in your inventory first.', 1800); return true; }
  invRemove(fish, 1); const n = 1 + (itemSell(fish) >= 100 ? 1 : 0) + (Math.random() < .3 ? 1 : 0); addItem('bog_pearl', n); H.fed = S.day; save(); ui(); sfx('coin');
  if (sc.mari) { const m = sc.mari; m._eat = 1; m.play('mari_eat'); m.once('animationcomplete', () => { m._eat = 0; mariRest(m); }); }
  toast(`Marigold gulps down the ${itemName(fish)}... and coughs up ${n} Bog Pearl${n > 1 ? 's' : ''}! Hollis swaps them for rare things.`, 3200); return true; }
// Hollis's pearl swaps (starting values, the developer's to tune)
const PEARL_SHOP = [['seed_marshlily', 2], ['mirewillow_seed', 3], ['seed_glowroot', 3], ['ironbark_seed', 2], ['glow_treat', 2], ['veg_biscuit', 1], ['rune:Tide', 5], ['rune:any', 4]];
function openPearls() { const have = () => invCount('bog_pearl');
  pickMenu({ id: 'pearls', title: 'Pearl swaps', redraw: openPearls, intro: `"Marigold's pearls! I'll swap you something good for those." You have ${have()} Bog Pearl${have() === 1 ? '' : 's'}.`,
    rows: PEARL_SHOP.filter(([id]) => id.startsWith('rune:') || ITEMS[id]).map(([id, p]) => { const rune = id.startsWith('rune:'), give = rune ? (id === 'rune:Tide' ? runeId('Tide', 0) : null) : id, show = give || runeId('Ember', 0);
      return { k: id, icon: itemIcon(show), name: rune ? (id === 'rune:Tide' ? itemName(give) : 'A Common Runestone (any element)') : itemName(id), sub: `${p} pearl${p > 1 ? 's' : ''} each`, tag: `${p}`, max: Math.min(Math.floor(have() / p), rune ? 9 : roomFor(id)),
        why: have() < p ? 'Not enough pearls: feed Marigold a fish each day' : 'No room in your inventory', verb: 'Swap', cost: n => `${n * p} pearls`,
        act: n => { n = Math.min(n, Math.floor(have() / p)); if (!n) return false; let got = 0;
          for (let i = 0; i < n; i++) { const it = rune ? (give || runeId(EL.order[Math.floor(Math.random() * EL.order.length)], 0)) : id; if (!invRoom(it, 1)) break; addItem(it, 1); got++; }
          if (!got) return false; invRemove('bog_pearl', got * p); sfx('coin'); toast(`Swapped ${got * p} pearls`, 1600); save(); ui(); return true; } }; }) }); }
// ---------- The Hollows villagers move into town (11 Dec 2026, the developer: "add everything ... up until we finish chapter 2") ----------
// Once their own quest is done, each wants a home on the town ground, exactly like the Rootwood's four (RESIDENTS, TOWN_B; resTalk does the
// offer, following and placing). Their buildings are stand-ins (tools/build/hollows_homes.py: a Rootwood building with its roof recoloured)
// until drawn ones come, so nobody works indoors yet. Trades (every number a starting value, the developer's to tune):
// Pip's General Store (everyday goods and a daily special), Fern's Greenhouse (rare seeds), Arthur's Angler's Hut (buys fish above the bin,
// sells tackle, tells you what's biting), Hazel's Tavern (today's dishes, and she buys yours above the bin).
Object.assign(TOWN_B, {
  store: { name: "Pip's General Store", img: 'tb_store', w: 8, h: 4, door: 3, stand: [5, 4], cost: { gold: 650, wood: 80, stone: 40, bog_reed: 20, iron_bar: 2 }, glyph: 'workshop',
    /* the room inside (the developer's picture, 14 Dec 2026, tools/art/cut_town_building.py store_inside): the owner stands on the rug */
    inside: { img: 'ti_store', w: 12, h: 13, in: [5, 11], npc: [4, 7], npcAt: [65, 127], talk: [], glow: [[15, 60, 12, 0xffc070], [65, 40, 12, 0xffc070], [32, 125, 12, 0xffc070]], map: ['............', '............', '............', '............', '............', '............', '..WWWWWW....', '..WWWWWW....', '....WW......', '....WW......', '...WWW......', '.....WW.....', '............'] } },
  greenhouse: { name: "Fern's Greenhouse", img: 'tb_greenhouse', w: 8, h: 4, door: 3, stand: [5, 4], cost: { gold: 600, wood: 60, stone: 30, mirewillow_log: 10, bog_reed: 15 }, glyph: 'clinic',
    /* the room inside (the developer's picture, 14 Dec 2026, tools/art/cut_town_building.py greenhouse_inside): the owner stands on the rug */
    inside: { img: 'ti_greenhouse', w: 12, h: 14, in: [5, 12], npc: [4, 8], npcAt: [76, 140], talk: [], glow: [[17, 65, 12, 0xffc070], [175, 65, 12, 0xffc070], [151, 47, 10, 0xffc070]], map: ['............', '............', '............', '............', '............', '............', '...WWWW.....', '...WWW......', '...WWWW.....', '.....WW.....', '.....WW.....', '..WWWWWWWW..', '.....WW.....', '............'] } },
  angler: { name: "Arthur's Angler's Hut", img: 'tb_angler', w: 8, h: 4, door: 3, stand: [5, 4], cost: { gold: 550, wood: 60, stone: 20, bog_reed: 20, mirewillow_log: 8 }, glyph: 'workshop',
    /* the room inside (the developer's picture, 14 Dec 2026, tools/art/cut_town_building.py angler_inside): the owner stands on the rug */
    inside: { img: 'ti_angler', w: 12, h: 14, in: [5, 12], npc: [4, 8], npcAt: [66, 138], talk: [], glow: [[14, 71, 12, 0xffc070], [66, 50, 12, 0xffc070], [34, 141, 12, 0xffc070], [125, 72, 10, 0xffc070], [78, 84, 16, 0xff8a3a]], map: ['............', '............', '............', '............', '............', '............', '..WWWWW.....', '..WWWWW.....', '..WWWWW.....', '....WW......', '....WW......', '...WWWWWWW..', '.....WW.....', '............'] } },
  tavern: { name: "Hazel's Tavern", img: 'tb_tavern', w: 8, h: 4, door: 3, stand: [5, 4], cost: { gold: 700, wood: 80, stone: 50, mirewillow_log: 15, iron_bar: 2 }, glyph: 'blacksmith',
    /* the room inside (the developer's picture, 14 Dec 2026, tools/art/cut_town_building.py tavern_inside): the owner stands on the rug */
    inside: { img: 'ti_tavern', w: 12, h: 13, in: [5, 11], npc: [5, 8], npcAt: [92, 145], talk: [], glow: [[139, 72, 26, 0xff8a3a], [14, 60, 12, 0xffc070], [66, 38, 12, 0xffc070], [46, 108, 8, 0xffc070], [139, 108, 8, 0xffc070], [50, 148, 8, 0xffc070], [135, 144, 8, 0xffc070]], map: ['............', '............', '............', '............', '............', '............', '....WWWW....', '....WWWW....', '....WWWW....', '....WWWW....', '...WWWWWW...', '.....WW.....', '............'] } },
});
const SH_HOME = {
  pip: { b: 'store', what: 'shopkeeper', place: 'shop', service: ['Shop', () => openPipShop()],
    offer: "{happy}A proper shop! Shelves, a counter, a bell on the door. Find me a spot on the town ground and I'll stock it.",
    lines: ["{happy}Welcome, welcome! If I haven't got it, I know someone who nearly has.", "{laugh}I've stopped dropping my satchels. Mostly.", "{idea}Today's special is special. Probably."] },
  fern: { b: 'greenhouse', what: 'gardener', place: 'greenhouse', service: ['Seeds', () => openFernSeeds()],
    offer: "{idea}Glass and good soil, that's all I ask. Find me some sunny ground in town and I'll grow you a greenhouse.",
    lines: ["{happy}Marshlilies like wet feet. Glowroot likes to be left alone. So do I, before breakfast.", "{think}Every seed's a promise. Some just take longer to keep."] },
  arthur: { b: 'angler', what: 'angler', place: 'hut', service: ['Fish market', () => openArthurFish()],
    offer: "{think}A hut near the road, a bench out front, a barrel for the catch. Find me a spot and I'll buy every fish you land.",
    lines: ["{think}Patience. That's fishing. That's everything, really.", "{wink}Rain on the water brings the big ones up. Remember that."] },
  hazel: { b: 'tavern', what: 'cook', place: 'tavern', service: ['Kitchen', () => openHazel()],
    offer: "{happy}A kitchen again! Find me a spot on the town ground and I'll open a tavern. Nobody adventures on an empty stomach.",
    lines: ["{happy}Sit, eat, then go and save the world. In that order.", "{laugh}My recipe book survived the swamp. My patience did not."] },
};
for (const [id, H] of Object.entries(SH_HOME)) { const first = VILLAGER[id] ? VILLAGER[id].split(' ')[0] : id;
  RESIDENTS[id] = { name: VILLAGER[id] || first, first, b: H.b, spr: 'v_' + id, anim: npcAnim(id), what: H.what, place: H.place, ready: () => (S.vq || {})[id] === 'done',
    offerSeq: [[first, [H.offer]]], offer: H.offer, placed: [["{happy}Here? Oh, yes. This will do nicely.", "{idea}It'll be standing by morning."]],
    chat: H.lines, tell: [[H.lines[0]]], lead: "{happy}Lead on! Talk to me when you've found the spot.", here: '{think}Here, you reckon?', away: "{think}This isn't the town ground. It's east of your farm.",
    building: "{happy}By morning! I'll try not to get under the builders' feet.", open: () => H.lines[Math.floor(Math.random() * H.lines.length)], service: H.service, extra: [] }; }
Object.assign(B_UP_FX, { pip: ['Shop: everyday goods and one daily special', 'Two daily specials', 'Everything 10% cheaper'],
  fern: ['Seeds: rare seeds, a few a day', 'Three fertiliser each morning', 'And a Glowroot seed each morning'],
  arthur: ['Fish market: fish bought at a third over the bin', 'Two Reed Bait each morning', 'Fish bought at half over the bin'],
  hazel: ['Kitchen: three dishes a day, and she buys yours', 'A dish of the day each morning', 'Your dishes bought at half over the bin'] });
Object.assign(GIFT2, { fern: { fertiliser: 3 }, arthur: { reed_bait: 2 } });
RESIDENTS.fern.gift = { fertiliser: 3, seed_glowroot: 1 }; RESIDENTS.fern.giftSay = '{happy}I potted these up for you this morning.';
RESIDENTS.arthur.gift = { reed_bait: 2 }; RESIDENTS.arthur.giftSay = "{wink}Fresh bait. Don't eat it.";
RESIDENTS.hazel.gift = null;
// shared: a day's stock with per-item limits, kept per shop (S.shop2, new field: shop -> { day, n: { id: bought } })
function shop2(key) { const all = S.shop2 = S.shop2 || {}; if (!all[key] || all[key].day !== S.day) all[key] = { day: S.day, n: {} }; return all[key]; }
function shopRows(key, list, disc = 1) { const D = shop2(key);
  return list.filter(([id]) => ITEMS[id]).map(([id, price0, per]) => { const price = Math.max(1, Math.round(price0 * disc)), left = per - (D.n[id] || 0), max = Math.max(0, Math.min(left, Math.floor(S.gold / price), roomFor(id)));
    return { k: id, icon: itemIcon(id), name: itemName(id), sub: `${left} left today${invCount(id) ? ` · you have ${invCount(id)}` : ''}`, tag: `${price}g`, max, why: !left ? 'Sold out today' : S.gold < price ? `Needs ${price}g` : 'Your inventory is full',
      verb: 'Buy', cost: n => `${(n * price).toLocaleString()}g`, act: n => { if (S.gold < n * price) return false; S.gold -= n * price; D.n[id] = (D.n[id] || 0) + n; addItem(id, n); sfx('coin'); return true; } }; }); }
const daySeed = k => mulberry((S.day * 7919 + k.length * 131) >>> 0);
// Pip: everyday goods and a daily special (a rare thing at a mark-up)
const PIP_STOCK = [['kibble', 60, 10], ['veg_biscuit', 180, 5], ['fertiliser', 40, 10], ['reed_bait', 35, 10], ['fishing_rod', 400, 1], ['toy_ball', 60, 2], ['chest', 250, 2], ['xp_treat_0', 160, 3]];
const PIP_SPECIAL = [['seed_glowroot', 260], ['ironbark_seed', 240], ['seed_marshlily', 280], ['mirewillow_seed', 320], ['amber', 220], ['crystal', 300], ['egg_rootwood', 900], ['xp_treat_1', 520]];
function openPipShop() { const t = bTier('pip'), r = daySeed('pip'), sp = []; const pool = PIP_SPECIAL.filter(([id]) => ITEMS[id]);
  for (let i = 0; i < (t >= 2 ? 2 : 1) && pool.length; i++) sp.push([...pool.splice(Math.floor(r() * pool.length), 1)[0], 1]);
  pickMenu({ id: 'pip_shop', title: "Pip's General Store", intro: `You have ${S.gold.toLocaleString()}g. "Today's special${sp.length > 1 ? 's are' : ' is'} at the top. Don't tell Hollis the prices."`, redraw: openPipShop,
    rows: shopRows('pip', [...sp, ...PIP_STOCK], t >= 3 ? .9 : 1) }); }
// Fern: rare seeds, a few a day
const FERN_STOCK = [['seed_glowroot', 160, 3], ['ironbark_seed', 140, 3], ['seed_marshlily', 180, 3], ['mirewillow_seed', 220, 2], ['seed_herb', 15, 10]];
function openFernSeeds() { pickMenu({ id: 'fern_seeds', title: "Fern's Greenhouse", intro: `You have ${S.gold.toLocaleString()}g. "Rare ones today. Plant them somewhere they'll be loved."`, redraw: openFernSeeds, rows: shopRows('fern', FERN_STOCK) }); }
// Arthur: buys fish above the bin, sells tackle, and says what's biting now
const fishPay = () => bTier('arthur') >= 3 ? 1.5 : 1.33;
function openArthurFish(tab = 'sell') { const ids = [...new Set(S.inv.filter(q => q && FISH[q.id]).map(q => q.id))];
  const sell = ids.map(id => { const p = Math.round(ITEMS[id].sell * fishPay()), n = invCount(id);
    return { k: id, icon: itemIcon(id), name: itemName(id), sub: `You have ${n}`, tag: `${p}g`, max: n, why: 'None left', verb: 'Sell', cost: m => `+${(m * p).toLocaleString()}g`, act: m => { if (invCount(id) < m) return false; invRemove(id, m); S.gold += m * p; stat('fishsold'); sfx('coin'); return true; } }; });
  const bite = Object.entries(FISH).sort((a, b) => b[1][2] - a[1][2]).slice(0, 3).map(([id]) => itemName(id)).join(', ');
  pickMenu({ id: 'arthur', title: "Arthur's Angler's Hut", tabs: [['sell', 'Sell fish'], ['buy', 'Tackle']], tab, onTab: k => openArthurFish(k), redraw: () => openArthurFish(tab),
    intro: tab === 'sell' ? `"I pay a fair bit over the bin. Mostly biting today: ${bite}${S.rain || S.weather === 'rain' ? ', and the rain is bringing up the rare ones' : ''}."` : `You have ${S.gold.toLocaleString()}g.`,
    rows: tab === 'sell' ? (sell.length ? sell : []) : shopRows('arthur', [['reed_bait', 30, 10], ['fishing_rod', 380, 1], ['willow_rod', 900, 1]]), empty: "You've no fish on you. Go and catch some!" }); }
// Hazel: three dishes a day to buy (a dish eaten at home is Well Fed for the next trip), and she buys your dishes above the bin
const hazelPay = () => bTier('hazel') >= 3 ? 1.5 : 1.25;
function openHazel(tab = 'buy') { const r = daySeed('hazel'), pool = COOKING.map(c => c.out).filter(id => ITEMS[id] && ITEMS[id].eat), menu = [];
  for (let i = 0; i < 3 && pool.length; i++) { const id = pool.splice(Math.floor(r() * pool.length), 1)[0]; menu.push([id, Math.round(ITEMS[id].sell * 1.2), 2]); }
  const mine = [...new Set(S.inv.filter(q => q && ITEMS[q.id] && ITEMS[q.id].meal).map(q => q.id))].map(id => { const p = Math.round(ITEMS[id].sell * hazelPay()), n = invCount(id);
    return { k: id, icon: itemIcon(id), name: itemName(id), sub: `You have ${n}`, tag: `${p}g`, max: n, why: 'None left', verb: 'Sell', cost: m => `+${(m * p).toLocaleString()}g`, act: m => { if (invCount(id) < m) return false; invRemove(id, m); S.gold += m * p; sfx('coin'); return true; } }; });
  pickMenu({ id: 'hazel', title: "Hazel's Tavern", tabs: [['buy', "Today's menu"], ['sell', 'Sell dishes']], tab, onTab: k => openHazel(k), redraw: () => openHazel(tab),
    intro: tab === 'buy' ? `You have ${S.gold.toLocaleString()}g. "Eat one at home before a trip and you'll go out Well Fed."` : '"I\'ll take good cooking off your hands. Better than the bin pays."', rows: tab === 'buy' ? shopRows('hazel', menu) : mine, empty: 'No dishes on you. Cook some at your pot!' }); }
// Hazel's dish of the day at tier 2 and up (handed over when you talk to her, like the other morning gifts)
{ const g = Object.getOwnPropertyDescriptor(RESIDENTS.hazel, 'gift'); RESIDENTS.hazel.giftSay = "{happy}Dish of the day. On the house."; Object.defineProperty(RESIDENTS.hazel, 'gift', { get: () => { const r = daySeed('hazelgift'), pool = COOKING.map(c => c.out).filter(id => ITEMS[id] && ITEMS[id].eat); return { [pool[Math.floor(r() * pool.length)]]: 1 }; } }); }
Object.defineProperty(GIFT2, 'hazel', { get: () => RESIDENTS.hazel.gift, enumerable: true });
