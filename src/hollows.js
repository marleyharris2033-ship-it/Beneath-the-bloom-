// ---------- The Sunken Hollows story (10 Dec 2026) ----------
// The developer's decisions (Docs page "Beneath the Bloom: The Sunken Hollows Story", the Decided table): Hollis tried to hold the Rootgate
// open for his partner Marigold, a great swamp toad, on the night its light died, and it closed before she reached it. The King's seal
// drove her mad: she is the Bog Mother. Pip is lost in the fog first (three satchels, the last holding a black seal), then Fern (Marshlily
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
    free: [["{happy}Out! Out of the fog! I could kiss a turnip.", "{worried}I dropped my satchels all over the Hollows, running. Three of them. Everything I own is in them."], ["{idea}Hollis has a camp in the valley? Then that's where I'll be. If you see my satchels on your travels..."]] },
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

// which villager this swamp run holds
function shCaged() { const V = S.villagers || {}, q = S.vq || {}, H = shS(); if (!shOpen()) return null;
  if (!V.pip) return 'pip'; if (q.pip !== 'done') return null;
  if (!V.fern) return 'fern'; if (q.fern !== 'done') return null;
  if (!V.arthur) return 'arthur'; if (q.arthur !== 'done') return null;
  if (!H.bell) return null; return V.hazel ? null : 'hazel'; }

// story finds on runs: one a run, in a room chosen when the run starts (S.run.qf, new field: { node, k, got })
const SH_FIND = { satchel: { icon: 'i_pips_pack', name: "Pip's satchel", likes: ['clearing', 'logs', 'pond', 'rocky'] }, glowfin: { icon: 'i_glowfin', name: 'a Glowfin', likes: ['pond'] }, book: { icon: 'bu_icon_journal', name: "Hazel's recipe book", likes: ['ruins'] } };
function shFindNeed() { const V = S.villagers || {}, q = S.vq || {};
  if (V.pip && typeof q.pip === 'number' && q.pip < 3) return 'satchel'; if (q.arthur === 'fish') return 'glowfin'; if (q.hazel === 'book') return 'book'; return null; }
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
    if (q.pip >= 3) { shS().seal = 'got'; msg = "Pip's last satchel! Tucked inside is something that isn't his: a lump of black wax, pressed with a crown. Show Hollis."; }
    else msg = `Found one of Pip's satchels (${q.pip}/3). Tell him at Hollis's camp.`; }
  if (R.qf.k === 'glowfin') { q.arthur = 'got'; msg = 'A Glowfin, shining like a lamp under the lily pads! Take it to Arthur.'; }
  if (R.qf.k === 'book') { q.hazel = 'got'; msg = "Hazel's recipe book, soggy but whole! Take it to her at Hollis's camp."; }
  save(); questUi(); return toast(msg, 3600); }

// the quest box
function shQuest() { if (S.restored !== 'done') return ''; const H = shS(), V = S.villagers || {}, q = S.vq || {}, who = shCaged();
  const box = (t, sub, ls, rw) => `<b>${t}</b><div>${sub}</div>` + ls.map(([ok, x]) => `<small class="${ok ? 'ok' : ''}">${ok ? '✓' : '•'} ${x}</small>`).join('')
    + (rw ? `<small style="opacity:.75">Reward: ${Object.entries(V_REWARD[rw]).map(([k, n]) => k === 'gold' ? n + 'g' : n + ' ' + itemName(k)).join(', ')}</small>` : '');
  if (!H.open) return box('The Southern Roots', 'A new path under the blossom', [[0, 'Talk to Hollis at his camp']]);
  if (H.seal === 'got' && !H.sealShown) return box('A Black Seal', 'Wax pressed with a crown', [[1, "Found in Pip's last satchel"], [0, 'Show it to Hollis']]);
  if (who === 'pip') return box('Lost in the Fog', 'A lantern deep in the swamp', [[0, 'Someone is lost deep in the Sunken Hollows (room 6 or 7)'], [0, 'Find them and lead them out']]);
  if (V.pip && typeof q.pip === 'number') return box("Pip's Satchels", 'Dropped all over the Hollows', [[q.pip >= 3, `Find Pip's satchels on swamp runs (${Math.min(q.pip, 3)}/3)`], [0, "Tell Pip at Hollis's camp"]], q.pip >= 3 ? 'pip' : null);
  if (who === 'fern') return box('The Stilt Village', 'Someone is calling from the reeds', [[0, 'Someone is caged in the Sunken Hollows (room 6 or 7)'], [0, 'Find them and set them free']]);
  if (V.fern && q.fern === 'bulbs') { const n = invCount('seed_marshlily'); return box('Marshlily Bulbs', "Fern's greenhouse", [[n >= SH_NEED.bulbs, `Gather Marshlily Bulbs in the Hollows (${Math.min(n, SH_NEED.bulbs)}/${SH_NEED.bulbs})`], [0, "Bring them to Fern at Hollis's camp"]], 'fern'); }
  if (who === 'arthur') return box('The Lily Pond', 'An old voice by the water', [[0, 'Someone is caged in the Sunken Hollows (room 6 or 7)'], [0, 'Find them and set them free']]);
  if (V.arthur && (q.arthur === 'fish' || q.arthur === 'got')) return box('A Glowfin for Arthur', 'His luck, turned', [[q.arthur === 'got', 'Catch a Glowfin in a lily pond room'], [0, "Bring it to Arthur at Hollis's camp"]], 'arthur');
  if (q.arthur === 'done' && H.conf !== 'done') return box('What the Keeper Left Behind', 'Hollis wants to talk', [[0, `Meet Hollis at his camp after dark (8 pm or later)${S.time >= 20 * 60 ? ': it is dark now' : ''}`]]);
  if (H.bell && !H.won) return box('The Bog Mother', "Marigold's bell", [[1, "Carry Marigold's bell"], [0, 'Reach the end of the Sunken Hollows'], [0, 'Face the Bog Mother']]);
  if (H.won && !V.hazel) return box('Someone in the Reeds', "Behind the Bog Mother's pool", [[0, 'Free whoever Marigold was hiding, beside her pool at the end of the Hollows']]);
  if (V.hazel && (q.hazel === 'book' || q.hazel === 'got')) return box('The Lost Recipes', "Hazel's book", [[q.hazel === 'got', 'Find the recipe book in sunken ruins'], [0, "Bring it to Hazel at Hollis's camp"]], 'hazel');
  if (q.hazel === 'done' && !H.end) return box('Hollows Restored', 'Four more neighbours', [[1, 'Pip, Fern, Arthur and Hazel are home'], [0, 'Talk to Hollis']]);
  return ''; }

// the four at the camp: their quests (villagerTalk calls this first)
function shTalk(sc, id) { if (!['pip', 'fern', 'arthur', 'hazel'].includes(id)) return false; const q = S.vq = S.vq || {}, first = VILLAGER[id].split(' ')[0], talk = (ls, done) => sc.guideTalk(ls, done, first), Rw = V_REWARD[id];
  const room = () => Object.keys(Rw).every(k => k === 'gold' || invRoom(k, Rw[k])), full = () => { talk([["{think}Make a little room in your inventory first. I've something for you."]]); return true; };
  const finish = (title, ls) => { ls[ls.length - 1] = [...ls[ls.length - 1], V_GIFT[id]]; save(); ui(); questUi();
    talk(ls, () => { for (const [k, n] of Object.entries(Rw)) { if (k === 'gold') S.gold += n; else addItem(k, n); } save(); ui(); questUi(); sfx('coin');
      const got = Object.entries(Rw).map(([k, n]) => k === 'gold' ? `+${n}g` : `+${n} ${itemName(k)}`).join('   '); setTimeout(() => toast(got, 2600), 1800); setTimeout(() => toast(`Quest complete: ${title}.`, 2600), 4500); }); return true; };
  if (id === 'pip' && typeof q.pip === 'number') {
    if (q.pip >= 3) { if (!room()) return full(); q.pip = 'done'; return finish("Pip's Satchels", [["{shock}All three! My buttons, my ledger, my lucky spoon!", "{happy}You're a marvel. An absolute marvel."], ["{worried}The last one had something odd in it, didn't it? Black wax. I pried it off a lantern post in the fog.", "{think}The fog went wrong around those posts. Show it to Hollis. He knows old things."]]); }
    return talk([["{worried}Three satchels, scattered all over the Hollows. Brown, patched, smell faintly of cheese.", `{happy}You've found ${q.pip} so far. Every one's a little piece of my shop!`]]), true; }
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
  if (q.arthur === 'done' && H.conf !== 'done') { const dark = S.time >= 20 * 60;
    if (!dark) { H.conf = 'due'; return scene([["{worried}Arthur came to see me.", "{tired}Come back after dark, would you? There's something I should have told you a long time ago.", "{think}By the fire. After eight."]]); }
    H.conf = 'done'; H.bell = 1; return scene([
      ["{tired}Sit down. The fire's warm.", "{think}I was the Keeper, you know. It was my job to keep the gate. I'm not much good with a stick, but I was good at that."],
      ["{worried}That night, something came up the roots. Black, like that wax. The light was going out, and everyone on the other side was running for home.", "{think}Marigold was holding the swamp path open so the last of them could get through. My partner. A great swamp toad, the best friend I ever had."],
      ["{worried}I held the gate. I held it as long as I could. My hands were bleeding on the bark.", "{tired}It closed anyway. She was ten steps away. I saw her face."],
      ["{think}The Bog Mother, the villagers call her now. Arthur's giant toad. I've known since you brought Fern home.", "{worried}Whatever that seal is, it's in her. That's why she's like this."],
      ["{idea}This was her bell. She'd come to it from anywhere in the Hollows. Take it. The black water at the end of the swamp will let you through with it.", "{tired}If any of her is still in there, she'll know it."],
      ["{worried}I can't ask you to save her.", `{tired}But I'm asking you not to give up on her, ${nm}.`]],
      () => { sfx('quest'); toast("Marigold's bell. The way to the Bog Mother is open.", 3200); }); }
  if (q.hazel === 'done' && !H.end) { H.end = S.day; return scene([
    ["{happy}Look at us. Four more neighbours, and Hazel's already arguing with Bram about pastry.", "{laugh}And Marigold has eaten every fish in the valley. Twice."],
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
    m.play('mari_idle'); sc.tweens.add({ targets: m, alpha: 1, duration: 900 }); sc.fx(bx, by - 16, 'level_up'); sc.cam.flash(400, 200, 255, 200);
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
