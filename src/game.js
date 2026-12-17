// Fablemon: Wild Roots — the starting farm in the Modern Farm art direction (rebuild, 30 Nov 2026).
// Rules carried over from the original game: 6am start, 0.7s per game minute, pass out at 2am (wake on 75% energy),
// 270 energy with 2 per tool swing (scythe free), no seasons (crops grow all year), crops grow one day per watered night, and
// season, the watering can holds 40 and refills at water, the shipping bin pays the next morning, debris HP and drops,
// Ember Fablemon warm crops in their 7x7 work area (half a day of extra growth per day). Built by tools/demo/build_demo.py.
'use strict';
// three save slots, all kept on this device. Slot 1 uses the original key, so a save made before slots existed is simply slot 1.
const SLOT_KEYS = ['fmFarm2', 'fmFarm2_s2', 'fmFarm2_s3'];
const SLOT = (() => { try { return Math.min(2, Math.max(0, +(localStorage.getItem('bloomSlot') || 0) || 0)); } catch (e) { return 0; } })();
const T = 16, W = 170, OW = 144, H = 112, SAVE = SLOT_KEYS[SLOT], BUILD = '__BUILD__';
// the valley (1 Dec 2026): the farmstead sits at O inside a big open valley with the Rootgate, room for a town, wilds, a river and a lake
const O = { x: 20, y: 52 };
const $ = id => document.getElementById(id);
const DPR = () => { let d = Math.max(1, Math.min(3, Math.round(window.devicePixelRatio || 1))); while (d > 1 && innerWidth * innerHeight * d * d > 6e6) d--; return d; };
const rnd = (a, b) => a + Math.random() * (b - a);
const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
// no seasons (1 Dec 2026): every crop grows all year. Weather: the first day is fair, then sun, rain and the odd storm
function rollWeather(day) {
  const r = Math.random(); if (day <= 1) return 'sun';
  return r < .06 ? 'storm' : r < .22 ? 'rain' : 'sun';
}
const WX = { sun: { icon: '☀', name: 'Sunny' }, rain: { icon: '🌧', name: 'Rain' }, storm: { icon: '⛈', name: 'Storm' }, snow: { icon: '❄', name: 'Snow' } };
const isWet = w => w === 'rain' || w === 'storm';
// crop: growth sheet row, days, seed price, sell price (the original game's numbers)
const CROPS = {
  turnip: { row: 0, name: 'Turnip', days: 4, seed: 20, sell: 45 },
  carrot: { row: 1, name: 'Carrot', days: 5, seed: 35, sell: 80 },
  tomato: { row: 2, name: 'Tomato', days: 7, seed: 50, sell: 125 },
  corn: { row: 3, name: 'Corn', days: 10, seed: 80, sell: 220 },
  pumpkin: { row: 4, name: 'Pumpkin', days: 10, seed: 100, sell: 280 },
  potato: { row: 5, name: 'Potato', days: 6, seed: 50, sell: 110, sf: [0, 1, 3, 4] },
  cabbage: { row: 6, name: 'Cabbage', days: 8, seed: 60, sell: 160, sf: [0, 1, 3, 4] },
  strawberry: { row: 7, name: 'Strawberry', days: 8, seed: 100, sell: 240, sf: [0, 1, 3, 4] },
  // Expedition-only crops (the developer, 4 Dec 2026; design in the project doc farm-tie-in): never sold by the trader (rare). The seed comes
  // from a wild plant on a run; at home a harvest only sometimes gives a seed back (back), so the line can run out. Their pictures are
  // their own sheet (tex: one row of four 16x32 stages each, cut by tools/art/cut_farm_rootwood.py). glow: a ripe one gives off a soft light.
  glowroot: { tex: 'crops_rw', row: 0, sf: [0, 1, 2, 3], name: 'Glowroot', days: 9, seed: 0, sell: 150, rare: 'Rootwood', back: .5, glow: 0xFFD060 },   /* back .5 (was .3): the economy check, 10 Dec 2026, so one lucky seed can become a patch */
  // Medicinal Herb as a farm crop (10 Dec 2026, the economy check): its seeds fall from herb grass on runs and Iris sells them (shop: never in the seed shop).
  // Not a money crop (it sells for 12): it's for the clinic, Herb Broth, Iris's requests and her quest. Pictures are stand-ins (crops_herb, tools/art/treat_icons.py herb_art).
  herb: { tex: 'crops_herb', row: 0, sf: [0, 1, 2, 3], name: 'Medicinal Herb', days: 4, seed: 10, sell: 12, shop: 'iris' },
  // the Sunken Hollows' crop (the loot plan, 10 Dec 2026): bulbs from swamp runs; grows only on dug soil within 2 tiles of water (water: 1). Stand-in pictures (crops_marsh).
  marshlily: { tex: 'crops_marsh', row: 0, sf: [0, 1, 2, 3], name: 'Marshlily', days: 6, seed: 0, sell: 220, rare: 'the Sunken Hollows', back: .5, water: 1 },
};
// every item, with the original game's sell prices (placeables have no sell price and can't be shipped)
const ITEMS = {
  herb: { name: 'Medicinal Herb', sell: 12, icon: 'i_herb', desc: 'A lilac herb that grows in the Rootwood. Healers know what to do with it.' },
  wood: { name: 'Wood', sell: 2, icon: 'i_wood' }, stone: { name: 'Stone', sell: 2, icon: 'i_stone' }, fiber: { name: 'Fiber', sell: 1, icon: 'i_fiber' },
  hay: { name: 'Hay', sell: 15, icon: 'i_hay', desc: 'Animals eat one a day from the manger.' },
  egg: { name: 'Egg', sell: 50, icon: 'i_egg' }, milk: { name: 'Milk', sell: 150, icon: 'i_milk' }, large_milk: { name: 'Large Milk', sell: 230, icon: 'i_milk_can' },
  honey: { name: 'Honey', sell: 80, icon: 'i_honey', desc: 'Sweet golden honey. Sells for 80g, or cook with it.' },
  fertiliser: { name: 'Fertiliser', sell: 5, icon: 'i_fertiliser', use: 1, desc: 'Use it on dug soil. The next crop there grows a day faster.' },
  minnow: { name: 'Minnow', sell: 30, icon: 'i_minnow' }, brook_trout: { name: 'Brook Trout', sell: 90, icon: 'i_brook_trout' }, silver_perch: { name: 'Silver Perch', sell: 170, icon: 'i_silver_perch' },
  fence: { name: 'Wood Fence', icon: 'i_fence', place: 'fence', desc: 'Place it on the farm. Hit it with the axe to pick it up.' },
  path: { name: 'Cobble Path', icon: 'i_cpath', place: 'path', ter: 3, desc: 'A cobbled track, one tile a piece; its edges join up neatly in any shape. You walk faster on paths.' },
  dirt_path: { name: 'Dirt Path', icon: 'i_path', place: 'path', ter: 1, desc: 'A packed-earth track, one tile a piece; its edges join up neatly in any shape. You walk faster on paths.' },
  gate: { name: 'Gate', icon: 'gate_c', place: 'gate', desc: 'A fence you can open. Face it and press USE.' },
  lantern: { name: 'Lantern Post', icon: 'o_lantern', place: 'obj', light: 1, desc: 'Glows warmly after dark.' },
  lamp: { name: 'Street Lamp', icon: 'o_lamp', place: 'obj', light: 1, desc: 'A tall iron lamp that lights up after dark.' },
  barrel: { name: 'Barrel', icon: 'o_barrel', place: 'obj', desc: 'Decoration.' },
  bench: { name: 'Garden Bench', icon: 'o_bench', place: 'obj', w: 3, desc: 'A wooden bench, 3 tiles wide.' },
  planter: { name: 'Planter Box', icon: 'o_planter', place: 'obj', w: 3, flower: 1, desc: 'A stone trough of flowers, 3 tiles wide.' },
  flowerbed: { name: 'Flower Bed', icon: 'o_flowerbed', place: 'obj', w: 3, flower: 1, desc: 'A round stone bed of flowers, 3 tiles wide.' },
  hedge: { name: 'Hedge', icon: 'o_hedge', place: 'obj', w: 2, desc: 'A neatly trimmed hedge, 2 tiles wide.' },
  gbush: { name: 'Garden Bush', icon: 'o_gbush', place: 'obj', desc: 'A round little shrub.' },
  wildflowers: { name: 'Wildflowers', icon: 'o_wildflowers', place: 'obj', flower: 1, desc: 'A patch of wildflowers.' },
  rockery: { name: 'Garden Rocks', icon: 'rockery', place: 'obj', desc: 'Decorative stones.' },
  wall: { name: 'Stone Wall', icon: 'o_wall', place: 'obj', w: 4, desc: 'A low stone wall, 4 tiles wide.' },
  pillar: { name: 'Stone Pillar', icon: 'o_pillar', place: 'obj', desc: 'A stone gatepost. Good for wall ends.' },
  farmstand: { name: 'Farm Stand', icon: 'farmstand', place: 'obj', w: 3, desc: 'A striped market stall, 3 tiles wide. Put up to 10 crops, dishes or farm goods on it and they sell each morning for a quarter more than the shipping bin pays.' },
  pot: { name: 'Cooking Pot', icon: 'o_pot', place: 'obj', desc: 'A pot over a little fire. Press USE on it to cook meals from your crops. Each meal uses 1 wood for the fire.' },
  mine: { name: 'Mine', icon: 'o_mine', place: 'obj', w: 3, desc: 'A small quarry, 3 tiles wide, that never runs out: 2 pickaxe hits per stone, and now and then a lump of coal.' },
  well: { name: 'Well', icon: 'well_stone', place: 'obj', desc: 'Face it with your watering can and press USE to fill the can. Saves a trip to the pond.' },
  trough: { name: 'Feeding Trough', icon: 'trough_f', place: 'obj', w: 2, desc: 'Fill it with crops. Each night your Bloombeast eats one (if it is on the farm) and grows closer to you: every heart of bond gives it 2% more damage and health. 2 tiles wide.' },
  apple_sapling: { name: 'Apple Sapling', icon: 'sap_apple', place: 'obj', grows: 'apple', desc: 'Plant it on grass. Grows into an apple tree in 7 days.' },
  roast_turnip: { name: 'Roasted Turnip', icon: 'i_roast_turnip', eat: 45, sell: 105, desc: 'Crispy and golden. Restores 45 energy.' },
  glazed_carrots: { name: 'Honey Carrots', icon: 'i_glazed_carrots', eat: 80, sell: 280, desc: 'Sweet, sticky and shiny. Restores 80 energy.' },
  tomato_salad: { name: 'Tomato Salad', icon: 'i_tomato_salad', eat: 60, sell: 290, desc: 'Fresh summer tomatoes. Restores 60 energy.' },
  jacket_potato: { name: 'Jacket Potato', icon: 'i_jacket_potato', eat: 70, sell: 135, desc: 'Fluffy inside, crisp outside. Restores 70 energy.' },
  veg_soup: { name: 'Garden Soup', icon: 'i_veg_soup', eat: 100, sell: 280, desc: 'A warming bowl of turnip, carrot and potato. Restores 100 energy.' },
  corn_chowder: { name: 'Corn Chowder', icon: 'i_corn_chowder', eat: 140, sell: 630, desc: 'Creamy and filling. Restores 140 energy.' },
  // Bloombeast food (the developer, 5 Dec 2026): mfood is the health it gives back to your Bloombeast; you can't eat it yourself. Cooked in the
  // pot like meals. Icons are stand-ins (the ingredient with a paw, made at build time by tools/art/treat_icons.py) until drawn ones come.
  kibble: { name: 'Crunchy Kibble', icon: 'i_kibble', mfood: 40, sell: 40, desc: 'Bloombeast food. Heals your Bloombeast 40 health.' },
  veg_biscuit: { name: 'Veggie Biscuit', icon: 'i_veg_biscuit', mfood: 90, sell: 150, desc: 'Bloombeast food. Heals your Bloombeast 90 health.' },
  glow_treat: { name: 'Glowroot Treat', icon: 'i_glow_treat', mfood: 160, sell: 260, desc: 'Bloombeast food, from a Rootwood crop. Heals your Bloombeast 160 health.' },
  // farm dishes (7 Dec 2026, from the farm-tie-in doc): a Rootwood stew and fish meals. Numbers are starting values, the developer's to tune;
  // icons are stand-ins made at build time by tools/art/treat_icons.py until drawn ones come.
  glow_stew: { name: 'Glowroot Stew', icon: 'i_glow_stew', eat: 180, sell: 520, desc: 'A Rootwood stew that glows faintly in the bowl. Restores 180 energy.' },
  fish_stew: { name: 'Fish Stew', icon: 'i_fish_stew', eat: 110, sell: 260, desc: 'Carp and potato in a creamy broth. Restores 110 energy.' },
  grilled_trout: { name: 'Grilled Trout', icon: 'i_grilled_trout', eat: 70, sell: 150, desc: 'Smoky and crisp-skinned. Restores 70 energy.' },
  fish_bites: { name: 'Fish Bites', icon: 'i_fish_bites', mfood: 70, sell: 90, desc: 'Bloombeast food. Heals your Bloombeast 70 health.' },
  // a dish for every crop (10 Dec 2026, the developer: "check if there's food for every crop"); icons are stand-ins from tools/art/treat_icons.py herb_art
  cabbage_rolls: { name: 'Cabbage Rolls', icon: 'i_cabbage_rolls', eat: 90, sell: 0, desc: 'Cabbage leaves wrapped round a carrot filling. Restores 90 energy.' },
  berry_tart: { name: 'Strawberry Tart', icon: 'i_berry_tart', eat: 120, sell: 0, desc: 'Sweet strawberries on a crisp, buttery crust. Restores 120 energy.' },
  herb_broth: { name: 'Herb Broth', icon: 'i_herb_broth', eat: 60, sell: 0, desc: "Iris's remedy: Medicinal Herb simmered with potato. Restores 60 energy." },
  // the apple tree gives apples (10 Dec 2026, the farm items check: it only ever gave wood): a windfall now and then under each grown tree (APPLE_DROP), for Apple Crumble
  apple: { name: 'Apple', icon: 'i_apple', eat: 25, sell: 45, desc: 'A crisp apple from your own tree. Restores 25 energy, or bake it into a crumble.' },
  apple_crumble: { name: 'Apple Crumble', icon: 'i_apple_crumble', eat: 110, sell: 0, desc: 'Baked apples under a golden crumble, sweetened with honey. Restores 110 energy.' },
  pumpkin_pie: { name: 'Pumpkin Pie', icon: 'i_pumpkin_pie', eat: 220, sell: 650, desc: 'A proper autumn treat. Restores 220 energy.' },
  chest: { name: 'Chest', icon: 'chest_s', place: 'obj', desc: 'Stores your things: 24 slots. One tile. Hit it with the axe to pick it up (empty it first).' },
  big_chest: { name: 'Big Chest', icon: 'chest2', place: 'obj', w: 2, desc: 'A long trunk with double the room of a chest: 48 slots. 2 tiles wide. Hit it with the axe to pick it up (empty it first).' },
  sprinkler: { name: 'Sprinkler', icon: 'sprinkler', place: 'obj', desc: 'Waters the 8 soil tiles all around it every morning, corners included.' },
  scarecrow: { name: 'Scarecrow', icon: 'scarecrow', place: 'obj', desc: 'A cheerful straw friend for your fields. No weeds spring up within 4 tiles of it.' },
  crate: { name: 'Crate', icon: 'crate', place: 'obj', desc: 'Decoration.' },
  compost: { name: 'Compost Bin', icon: 'compost', place: 'obj', desc: 'Put in 10 fiber. Three days later it gives 3 Fertiliser.' },
  beehive: { name: 'Beehive', icon: 'beehive', place: 'obj', desc: 'Makes honey every 3 days.' },
  fishing_hut: { name: 'Fishing Hut', icon: 'fishhut', place: 'obj', water: 1, desc: 'Place it within 2 tiles of water. Catches a fish each night (up to 8).' },
  oak_sapling: { name: 'Oak Sapling', icon: 'sap_oak', place: 'obj', grows: 'oak', desc: 'Plant it on grass. Grows into an oak tree in 7 days.' },
  pine_sapling: { name: 'Pine Sapling', icon: 'sap_pine', place: 'obj', grows: 'pine', desc: 'Plant it on grass. Grows into a pine tree in 7 days.' },
  // Rootwood's tree (expedition-only): the seed sometimes falls when you chop a tree on a run; at home it grows in 10 days, and chopping it gives the logs and sometimes a seed back
  ironbark_seed: { name: 'Ironbark Seed', icon: 'i_ironbark_seed', place: 'obj', grows: 'ironbark', days: 10, desc: 'From the trees of Rootwood. Plant it on grass: it grows into an Ironbark tree in 10 days. Chopping the tree sometimes gives a seed back.' },
  ironbark_log: { name: 'Ironbark Log', sell: 15, icon: 'i_ironbark_log', desc: 'Dark, heavy timber from an Ironbark tree. For stronger gear and bigger buildings.' },
  // the Sunken Hollows' materials (the loot plan, 10 Dec 2026; numbers starting values, the developer's to tune). Icons are stand-ins (tools/build/hollows_assets.py ITEM_ART)
  mirewillow_seed: { name: 'Mirewillow Sapling', icon: 'i_mirewillow_seed', place: 'obj', grows: 'mirewillow', days: 12, desc: 'From the swamp trees of the Sunken Hollows. Plant it on grass: it grows into a Mirewillow in 12 days.' },
  mirewillow_log: { name: 'Mirewillow Log', sell: 30, icon: 'i_mirewillow_log', desc: 'Pale, springy timber from a Mirewillow. It needs an iron axe. For swamp gear, furniture and fishing gear.' },
  bog_reed: { name: 'Bog Reed', sell: 6, icon: 'i_bog_reed', desc: 'Tough reeds from the swamp\'s reed beds. Baskets, thatch, bait, nets and bedding.' },
  peat: { name: 'Peat', sell: 10, icon: 'i_peat', desc: 'Dried bog. Two peat burn like one coal in the forge.' },
  willow_rod: { name: 'Willow Rod', sell: 0, icon: 'i_willow_rod', desc: 'Hold it and press USE on a Fishing Hut to fit it: the hut then catches two fish a night (up to 12).' },
  reed_bait: { name: 'Reed Bait', sell: 4, icon: 'i_reed_bait', desc: 'Hold it and press USE on a Fishing Hut: each night with bait, the hut keeps the better of two catches.' },
  reed_bedding: { name: 'Reed Bedding', sell: 0, icon: 'i_reed_bedding', desc: 'Hold it and press USE on your Bloombeast Den: workers there learn their jobs a quarter faster.' },
  reed_net: { name: 'Reed Net', icon: 'i_reed_net', place: 'obj', water: 1, desc: 'Place it within 2 tiles of water. Catches a small fish each night (up to 4).' },
  reed_basket: { name: 'Reed Basket', icon: 'o_reed_basket', place: 'obj', desc: 'A small chest of woven reeds: 12 slots.' },
};
for (const [k, c] of Object.entries(CROPS)) { ITEMS[k] = { name: c.name, sell: c.sell, icon: 'i_' + k, desc: `Sells for ${c.sell}g.` };
  ITEMS['seed_' + k] = { name: c.name + ' Seeds', icon: 'i_s_' + k, seed: k, desc: `Plant on dug soil. Ready in ${c.days} days.` }; }
Object.assign(ITEMS, {
  hoe: { name: 'Hoe', icon: ASSETS.i_hoe ? 'i_hoe' : 'i_shovel', tool: 1, desc: 'Digs grass into soil for planting.' },
  can: { name: 'Watering Can', icon: 'i_can', tool: 1, desc: 'Waters dug soil. Holds 40; fill it at the pond or the well.' },
  axe: { name: 'Axe', icon: 'i_axe', tool: 1, desc: 'Chops trees, stumps and bushes for wood. Picks up things you have placed. Too blunt for Ironbark.' },
  copper_axe: { name: 'Copper Axe', icon: 'i_copper_axe', tool: 1, as: 'axe', desc: "A sharper axe from Bram's smithy. Does all your old axe did, and cuts Ironbark." },   /* as: works as the axe everywhere (6 Dec 2026) */
  pickaxe: { name: 'Pickaxe', icon: 'i_pickaxe', tool: 1, desc: 'Breaks rocks for stone, and breaks up soil and paths.' },
  scythe: { name: 'Scythe', icon: 'i_scythe', tool: 1, desc: 'Cuts weeds for fiber. Uses no energy.' },
});
Object.assign(ITEMS.herb, { desc: 'A lilac herb from the Rootwood, and now your own fields. Healers know what to do with it.' }); ITEMS.seed_herb.desc = 'Plant on dug soil. Ready in 4 days. Sold by Iris at her clinic; now and then one falls from herb grass in the Rootwood.';
for (const [k, c] of Object.entries(CROPS)) if (c.rare) { ITEMS[k].desc = `A rare crop from ${c.rare}. Sells for ${c.sell}g, but it is worth more cooked.`; ITEMS['seed_' + k].desc = `Found on expeditions to ${c.rare}. Plant on dug soil. Ready in ${c.days} days; a harvest sometimes gives a seed back.`; }
Object.assign(ITEMS.seed_marshlily, { name: 'Marshlily Bulb', sell: 60, desc: 'From the swamps of the Sunken Hollows. Plant it on dug soil within 2 tiles of water: a Marshlily in 6 days.' }); ITEMS.marshlily.desc = 'A rare pale lily from the Sunken Hollows. Sells for 220g.';
for (const it of Object.values(ITEMS)) it.stack = it.tool ? 1 : it.place === 'obj' ? 99 : 999;
const itemName = id => ITEMS[id].name + (typeof S !== 'undefined' && S && S.gup && S.gup[id] ? ' +' + S.gup[id] : ''), itemSell = id => ITEMS[id].sell || 0, itemIcon = id => ITEMS[id].icon;
// the original game's recipes for these items
const RECIPES = [
  { out: 'copper_axe', n: 1, need: { axe: 1, copper_bar: 2, wood: 5 }, smith: 1 },   /* at Bram's smithy only; your old axe goes into it */
  { out: 'fence', n: 1, need: { wood: 2 } }, { out: 'gate', n: 1, need: { wood: 10 } }, { out: 'path', n: 2, need: { stone: 1 } }, { out: 'dirt_path', n: 4, need: { fiber: 1 } },
  { out: 'chest', n: 1, need: { wood: 40 } }, { out: 'big_chest', n: 1, need: { wood: 80, copper_bar: 1 } }, { out: 'sprinkler', n: 1, need: { stone: 15, wood: 5 } }, { out: 'scarecrow', n: 1, need: { wood: 15, fiber: 15 } },
  { out: 'lantern', n: 1, need: { wood: 8, stone: 4 } }, { out: 'barrel', n: 1, need: { wood: 10 } }, { out: 'crate', n: 1, need: { wood: 6 } }, { out: 'bench', n: 1, need: { wood: 20 } },
  { out: 'planter', n: 1, need: { stone: 15, fiber: 5 } }, { out: 'flowerbed', n: 1, need: { stone: 10, fiber: 10 } }, { out: 'hedge', n: 1, need: { fiber: 10, wood: 4 } },
  { out: 'gbush', n: 1, need: { fiber: 8 } }, { out: 'wildflowers', n: 1, need: { fiber: 3 } }, { out: 'rockery', n: 1, need: { stone: 5 } }, { out: 'lamp', n: 1, need: { stone: 10, wood: 4 } },
  { out: 'wall', n: 1, need: { stone: 20 } }, { out: 'pillar', n: 1, need: { stone: 6 } }, { out: 'farmstand', n: 1, need: { wood: 30, fiber: 10 } },
  { out: 'pot', n: 1, need: { stone: 20, wood: 10 } }, { out: 'mine', n: 1, need: { stone: 50, wood: 40 } }, { out: 'well', n: 1, need: { stone: 60, wood: 20 } },
  { out: 'compost', n: 1, need: { wood: 20 } }, { out: 'beehive', n: 1, need: { wood: 15, fiber: 20 } }, { out: 'trough', n: 1, need: { wood: 25 } },
  { out: 'oak_sapling', n: 1, need: { acorn: 1, fiber: 2 } }, { out: 'pine_sapling', n: 1, need: { pine_cone: 1, fiber: 2 } },   /* from an acorn or a pine cone (10 Dec 2026: gives them a use) */ { out: 'apple_sapling', n: 1, need: { wood: 10, fiber: 10 } },
  { out: 'fishing_hut', n: 1, need: { wood: 60, fiber: 30, stone: 10 } },
];
const CRAFT_TABS = [
  ['Farm', ['pot', 'mine', 'well', 'compost', 'beehive', 'trough', 'chest', 'big_chest', 'sprinkler', 'scarecrow', 'oak_sapling', 'pine_sapling', 'apple_sapling', 'farmstand', 'fishing_hut']],
  ['Paths & fences', ['fence', 'gate', 'path', 'dirt_path', 'wall', 'pillar']],
  ['Garden', ['bench', 'planter', 'flowerbed', 'hedge', 'gbush', 'wildflowers', 'rockery']],
  ['Lights & decor', ['lantern', 'lamp', 'barrel', 'crate']],
];
const COOKING = [
  { out: 'roast_turnip', need: { turnip: 2 } }, { out: 'glazed_carrots', need: { carrot: 2, honey: 1 } }, { out: 'tomato_salad', need: { tomato: 2 } },
  { out: 'corn_chowder', need: { corn: 2, potato: 1 } }, { out: 'jacket_potato', need: { potato: 1, fiber: 1 } }, { out: 'veg_soup', need: { turnip: 1, carrot: 1, potato: 1 } }, { out: 'pumpkin_pie', need: { pumpkin: 1, honey: 1 } },
  { out: 'kibble', need: { turnip: 1, fiber: 2 } }, { out: 'veg_biscuit', need: { carrot: 1, potato: 1 } }, { out: 'glow_treat', need: { glowroot: 1, turnip: 1 } },
  { out: 'glow_stew', need: { glowroot: 1, potato: 1, carrot: 1 } }, { out: 'fish_stew', need: { carp: 1, potato: 1 } }, { out: 'grilled_trout', need: { brook_trout: 1 } }, { out: 'fish_bites', need: { minnow: 2 } },
  { out: 'cabbage_rolls', need: { cabbage: 1, carrot: 1 } }, { out: 'berry_tart', need: { strawberry: 2, hazelnut: 1 } }, { out: 'herb_broth', need: { herb: 2, potato: 1 } }, { out: 'apple_crumble', need: { apple: 2, honey: 1 } },
];
// coop and barn: the original prices, capacity 4; built overnight once paid for
const SITES = {
  coop: { name: 'Coop', x: 9, y: 6, w: 4, h: 5, img: 'coop', solid: [9, 8, 4, 3], pen: { x0: 6, y0: 11, x1: 15, y1: 16 }, gate: [[10, 16], [11, 16]], manger: [7, 12], sign: [14, 9], cost: { gold: 2000, wood: 120, stone: 50 }, cap: 4 },
  barn: { name: 'Barn', x: 22, y: 22, w: 8, h: 10, img: 'barn', solid: [22, 25, 8, 7], pen: { x0: 30, y0: 24, x1: 41, y1: 33 }, gate: [[35, 24], [36, 24]], manger: [31, 25], sign: [21, 30], cost: { gold: 5000, wood: 250, stone: 120 }, cap: 4 },
};
for (const st of Object.values(SITES)) { st.x += O.x; st.y += O.y; st.solid[0] += O.x; st.solid[1] += O.y; st.pen.x0 += O.x; st.pen.x1 += O.x; st.pen.y0 += O.y; st.pen.y1 += O.y;
  for (const g of st.gate) { g[0] += O.x; g[1] += O.y; } st.manger[0] += O.x; st.manger[1] += O.y; st.sign[0] += O.x; st.sign[1] += O.y; }
// the original game's animals: prices, days to grow up, how often they make something, and the tool it takes
const LV = {
  hen: { name: 'Hen', baby: 'chick', bname: 'Chick', home: 'coop', price: 1200, grow: 3, every: 1, out: 'egg', tex: ['henW', 'henB'], about: 'Lays an egg most mornings. A happy hen sometimes lays a golden one.', names: ['Henrietta', 'Pip', 'Nugget', 'Clucky', 'Marigold'] },
  duck: { name: 'Duck', baby: 'duckling', bname: 'Duckling', home: 'coop', price: 1400, grow: 4, every: 2, out: 'duck_egg', tex: ['an_duck'], about: 'Lays a duck egg every other day, and drops a feather when she loves you.', names: ['Puddle', 'Dabble', 'Waddle', 'Bramble', 'Nell'] },
  goat: { name: 'Goat', baby: 'kid', bname: 'Kid', home: 'barn', price: 1600, grow: 5, every: 2, out: 'goat_milk', tool: 'milk_pail', tex: ['an_goat'], about: 'Gives goat milk every other day. Bring a milk pail.', names: ['Billy', 'Juniper', 'Nibbles', 'Tansy', 'Hazel'] },
  sheep: { name: 'Sheep', baby: 'lamb', bname: 'Lamb', home: 'barn', price: 1800, grow: 5, every: 3, out: 'wool', tool: 'shears', tex: ['an_sheep'], about: 'Grows a fleece every three days. Bring shears.', names: ['Woolly', 'Clover', 'Bramble', 'Fluff', 'Dot'] },
  cow: { name: 'Cow', baby: 'calf', bname: 'Calf', home: 'barn', price: 2400, grow: 5, every: 1, out: 'milk', big: 'large_milk', tool: 'milk_pail', tex: ['cow'], about: 'Gives milk every day. A cow who loves you gives large milk.', names: ['Daisy', 'Bluebell', 'Buttercup', 'Moss', 'Willow'] },
};
const AN_SIZE = { cow: 48, an_sheep: 32, an_goat: 32, an_lamb: 32, an_kid: 32, an_calf: 32, henW: 16, henB: 16, an_duck: 16, an_chick: 16, an_duckling: 16 };
const AN_TINT = {};
const AN_MOOD = { hen: ['clucks softly', 'fluffs up her feathers', 'pecks your boot'], duck: ['quacks happily', 'waggles her tail', 'nibbles your sleeve'], goat: ['bleats at you', 'nibbles your sleeve', 'headbutts your hand gently'],
  sheep: ['baas contentedly', 'leans against your legs', 'closes its eyes'], cow: ['moos happily', 'nuzzles your hand', 'swishes her tail'] };
const animalTex = a => a.baby ? 'an_' + LV[a.kind].baby : a.tex;
const nowMin = () => S.day * 1440 + S.time;
// Fablemon farm jobs from the original game (one per type; Emberkin is the only Fablemon so far, so only Cook works yet)
const JOBS = {
  Tide: { name: 'Waterer', desc: 'Each morning it waters all the dug soil in its area, which is a tile bigger than other workers\' patches.' },
  Leaf: { name: 'Gardener', desc: 'Each morning it plants seeds from a chest in its area onto empty dug soil there and clears the weeds, and crops in its area sometimes give a bumper harvest (one in four gives two).' },
  Wild: { name: 'Lumberjack', desc: 'Each morning it chops a few trees and stumps in its area (more as its skill grows) and puts the wood in a chest there.' },
  Stone: { name: 'Rock Collector', desc: 'Each morning it breaks a few rocks in its area (more as its skill grows), and digs 3 stone from any Mine there, into a chest there.' },
  Ember: { name: 'Cook', desc: "Each day it warms the growing crops in its area so they grow about a third faster, and it keeps any forge in its area hot, so smelting there takes a third less time. With a Cooking Pot and a chest in its area, it also cooks the best meal it can from the chest's ingredients (1 wood each) and puts the dish back in the chest." },
  Gale: { name: 'Harvester', desc: 'Each morning it picks the ripe crops in its area and empties any finished machines there, into a chest in its area.' },
  Spark: { name: 'Charger', desc: 'Keeps the machines in its area charged, so a batch loaded there takes a quarter less time.' },
  Glow: { name: 'Lamplighter', desc: 'Keeps watch over its patch by night. Animals whose coop or barn is in its area gain friendship faster and sometimes give twice as much; rare crops there (Glowroot, Marshlily) ripen a day sooner and give their seed back more often.' },   // 10 Dec 2026, the developer's pick of both ideas
  Shade: { name: 'Night Forager', desc: 'Works through the night, leaving berries (and now and then a mushroom) in a chest in its area each morning; more as its skill grows.' },
};
// the five jobs that were described but never ran (10 Dec 2026, the developer: "look at the bloombeasts jobs"). Starting values, the developer's to tune:
// JOB_N is how many trees, rocks or handfuls of berries a morning at skill 0 (plus one a skill level); SPARK_CHARGE the time a charged batch takes.
// the Lamplighter (Glow, 10 Dec 2026; starting values, the developer's to tune): GLOW_MORE the chance an animal in its patch gives two, plus GLOW_MORE_LV a
// job skill level; GLOW_LOVE extra friendship a night; GLOW_BACK added to a rare crop's chance of its seed back; a rare crop there ripens GLOW_DAYS sooner
const GLOW_MORE = .25, GLOW_MORE_LV = .02, GLOW_LOVE = 3, GLOW_BACK = .25, GLOW_DAYS = 1;
const glowWorker = (x, y) => workers().find(w => wType(w) === 'Glow' && inJob(w.job, x, y, w));
const glowSite = id => { const st = SITES[id]; if (!st) return null; for (let j = st.y; j < st.y + st.h; j++) for (let i = st.x; i < st.x + st.w; i++) { const w = glowWorker(i, j); if (w) return w; }
  for (let j = st.pen.y0; j <= st.pen.y1; j++) for (let i = st.pen.x0; i <= st.pen.x1; i++) { const w = glowWorker(i, j); if (w) return w; } return null; };
const seedBack = (C, x, y) => C.back ? C.back + (C.rare && glowWorker(x, y) ? GLOW_BACK : 0) : 0;
const JOB_N = 2, SPARK_CHARGE = .75, sparkCharge = (x, y) => workers().some(w => wType(w) === 'Spark' && [0, 1].some(i => inJob(w.job, x + i, y, w)));
// who works the farm (10 Dec 2026, the developer's yes to the job check): your partner if you've given it a job, and once Rowan's ranch stands, Bloombeasts from the
// herd at home (S.ranch, each with its own .job and .jobXP: a ranch record's new fields), RANCH_WORK by the ranch's tier. EMBER_WARM is how much a day the Cook's
// warmth adds to a crop's growth (.35, was .5); LEAF_BUMPER the chance the Gardener's patch gives an extra crop at harvest; a Waterer's patch is a tile bigger.
const RANCH_WORK = [0, 1, 1, 2], EMBER_WARM = .35, LEAF_BUMPER = .25;
const herdWork = () => (RANCH_WORK[Math.min(3, typeof bTier === 'function' ? bTier('rowan') : 0)] || 0) + (typeof denLv === 'function' ? DEN_WORK[denLv()] || 0 : 0);   /* the ranch's own plus the Den's (10 Dec 2026) */
const herdJobs = () => (S.ranch || []).filter(c => c && c.job).slice(0, herdWork());
const workers = () => [...(S.mon && S.mon.job ? [S.mon] : []), ...herdJobs()];
const wSp = w => w === S.mon ? monSp() : formAt(w.sp || 'emberkin', w.lv || 1), wType = w => (SPECIES[wSp(w)] || {}).type;
const bumper = (x, y) => workers().some(w => wType(w) === 'Leaf' && inJob(w.job, x, y, w)) && Math.random() < LEAF_BUMPER;
// put n of id into the chests in a list (the stack it already has first, then a new slot), each kept to its slots; returns how many didn't fit
function chestPut(chests, id, n) { const st = ITEMS[id] ? ITEMS[id].stack : 999;
  for (const c of chests) { if (n <= 0) break; c.items = c.items || {}; const have = c.items[id] || 0, room = (Math.ceil(have / st) * st - have) + (chestCap(c) - chestUsed(c)) * st, k = Math.min(n, room); if (k > 0) { c.items[id] = have + k; n -= k; } }
  return n; }
const jobLv = (w = S.mon) => Math.min(5, Math.floor(Math.sqrt((w.jobXP || 0) / 20)));
// work area: first forms 7x7, second forms 9x9, third forms 12x12 (lo..hi tiles from where it stands)
// a tile more every 2 skill levels, and one more for a Waterer (10 Dec 2026)
const jobBox = (w = S.mon) => { const st = (SPECIES[wSp(w)] || {}).stage || 1, b = st >= 3 ? [-5, 6] : st === 2 ? [-4, 4] : [-3, 3], ex = Math.floor(jobLv(w) / 2) + (wType(w) === 'Tide' ? 1 : 0); return [b[0] - Math.floor(ex / 2), b[1] + Math.ceil(ex / 2)]; }, jobSize = (w = S.mon) => jobBox(w)[1] - jobBox(w)[0] + 1;
// an Ember worker keeps a fire machine (a forge, flagged fire in MACH) in its work area hot: batches take EMBER_FIRE of the time (the developer, 5 Dec 2026; the same boost it gives crops)
const EMBER_FIRE = 2 / 3, emberFire = (t, x, y) => !!(MACH[t] && MACH[t].fire && workers().some(w => wType(w) === 'Ember' && [0, 1].some(i => inJob(w.job, x + i, y, w))));
const inJob = (j, i, k, w = S.mon) => { const [lo, hi] = jobBox(w); return i - j.x >= lo && i - j.x <= hi && k - j.y >= lo && k - j.y <= hi; };
const jobR = () => 3;
// machines (from the original game): what goes in, what comes out, how many minutes it takes
const MACH = {
  churn: { name: 'Butter Churn', tex: 'churn_m', need: { wood: 20, stone: 10 }, verb: 'Churn', ins: { milk: ['butter', 1, 180], large_milk: ['butter', 2, 180] }, desc: 'Turns milk into butter in 3 hours.' },
  cheese_press: { name: 'Cheese Press', tex: 'cheese_m', need: { wood: 25, stone: 20 }, verb: 'Press', ins: { milk: ['cheese', 1, 300], large_milk: ['cheese', 2, 300], goat_milk: ['goat_cheese', 1, 300] }, desc: 'Turns milk into cheese in 5 hours.' },
  mayo_machine: { name: 'Mayonnaise Machine', tex: 'mayo_m', need: { wood: 15, stone: 15 }, verb: 'Whisk', ins: { egg: ['mayonnaise', 1, 180], brown_egg: ['mayonnaise', 1, 180], duck_egg: ['mayonnaise', 2, 180], golden_egg: ['mayonnaise', 3, 180] }, desc: 'Turns eggs into mayonnaise in 3 hours.' },
  preserves_jar: { name: 'Preserves Jar', tex: 'jar_m', need: { wood: 10, stone: 10, fiber: 10 }, verb: 'Preserve', ins: {}, desc: 'Turns any crop into preserves overnight. Worth twice the crop, plus a bit.' },
  spinning_wheel: { name: 'Spinning Wheel', tex: 'spinner_m', need: { wood: 30, fiber: 20 }, verb: 'Spin', ins: { wool: ['yarn', 1, 240] }, desc: 'Spins wool into yarn in 4 hours.' },
  weaving_loom: { name: 'Weaving Loom', tex: 'loom_m', need: { wood: 40, fiber: 30 }, verb: 'Weave', ins: { yarn: ['cloth', 1, 1440, 2] }, desc: 'Weaves two yarn into cloth overnight.' },
  incubator: { name: 'Incubator', tex: 'incubator', need: { wood: 20, stone: 20, fiber: 10 }, verb: 'Incubate', ins: { egg: ['@hen', 1, 4320], brown_egg: ['@hen', 1, 4320], duck_egg: ['@duck', 1, 5760] }, desc: 'Hatches an egg in a few days.' },
};
Object.assign(ITEMS, {
  grain: { name: 'Grain', sell: 10, icon: 'i_hay', desc: 'Mixed grain. Hens and ducks eat it from the coop manger, like hay.' },
  brown_egg: { name: 'Brown Egg', sell: 50, icon: 'i_egg_brown', desc: 'A fresh brown egg. Sells for 50g, or make mayonnaise.' },
  duck_egg: { name: 'Duck Egg', sell: 95, icon: 'i_duck_egg', desc: 'A big pale-blue egg. Sells for 95g.' },
  golden_egg: { name: 'Golden Egg', sell: 400, icon: 'i_egg_golden', desc: 'Laid by a very happy hen. Sells for 400g.' },
  feather: { name: 'Duck Feather', sell: 120, icon: 'i_feather', desc: 'A soft, shimmering feather from a duck who loves you.' },
  goat_milk: { name: 'Goat Milk', sell: 225, icon: 'i_goat_milk', desc: "Rich goat's milk. Sells for 225g, or press it into goat cheese." },
  wool: { name: 'Wool', sell: 340, icon: 'i_wool', desc: 'A soft fleece. Spin it into yarn.' },
  butter: { name: 'Butter', sell: 280, icon: 'i_butter', desc: 'Golden churned butter. Sells for 280g.' },
  cheese: { name: 'Cheese', sell: 230, icon: 'i_cheese', desc: 'A wheel of farmhouse cheese. Sells for 230g.' },
  goat_cheese: { name: 'Goat Cheese', sell: 420, icon: 'i_cheese_wheel', desc: 'Tangy and crumbly. Sells for 420g.' },
  mayonnaise: { name: 'Mayonnaise', sell: 190, icon: 'i_mayonnaise', desc: 'Thick and creamy. Sells for 190g.' },
  yarn: { name: 'Yarn', sell: 480, icon: 'i_yarn', desc: 'Spun wool. Weave two into cloth.' },
  cloth: { name: 'Cloth', sell: 1200, icon: 'i_cloth', desc: 'Woven farm cloth. Sells for 1,200g.' },
  milk_pail: { name: 'Milk Pail', icon: 'i_pail', tool: 1, stack: 1, desc: 'Hold it and use it on a cow or goat that has milk.' },
  shears: { name: 'Shears', icon: 'i_shears', tool: 1, stack: 1, desc: 'Hold them and use them on a sheep with a full fleece.' },
  brush: { name: 'Animal Brush', icon: 'i_brush', tool: 1, stack: 1, desc: 'Hold it and use it on any animal once a day. They love it.' },
});
ITEMS.milk.icon = 'i_milk_can'; ITEMS.large_milk.icon = 'i_milk2'; ITEMS.milk.desc = "Fresh cow's milk. Sells for 150g, or churn it into butter or press it into cheese."; ITEMS.large_milk.desc = 'A big jug from a cow who loves you. Makes two butters or two cheeses.';
ITEMS.egg.desc = 'A fresh white egg. Sells for 50g, or make mayonnaise.';
for (const [id, c] of Object.entries(CROPS)) { const pid = 'preserved_' + id; ITEMS[pid] = { name: 'Preserved ' + c.name, sell: Math.round(c.sell * 2 + 40), icon: 'i_jar', desc: `A jar of ${c.name.toLowerCase()} put up for the winter.` }; MACH.preserves_jar.ins[id] = [pid, 1, 1200]; }
for (const [id, M] of Object.entries(MACH)) { ITEMS[id] = { name: M.name, icon: M.tex, place: 'obj', mach: 1, desc: M.desc }; RECIPES.push({ out: id, n: 1, need: M.need }); }
CRAFT_TABS.push(['Animals & machines', Object.keys(MACH)]);

for (const it of Object.values(ITEMS)) if (!it.stack) it.stack = it.tool ? 1 : it.place === 'obj' ? 99 : 999;
const machReady = o => MACH[o.t] && o.out && nowMin() >= o.done;
// time left in a machine, in game time (4 Dec 2026: exact hours and minutes, not "about"), when it will be ready, and how far along it is
const fmtMins = m => { m = Math.max(0, Math.ceil(m)); const d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60), mi = m % 60; return [d ? `${d} day${d > 1 ? 's' : ''}` : '', h ? `${h} h` : '', mi && !d ? `${mi} min` : ''].filter(Boolean).join(' ') || 'a moment'; };
// a machine can be loaded with several batches (4 Dec 2026): they finish one after another, o.per minutes each. o.q = batches still inside
// (finished ones waiting to be taken out count too), o.q0 = how many were loaded.
const machDone = o => !o.out || nowMin() < o.done ? 0 : Math.min(o.q || 1, 1 + Math.floor((nowMin() - o.done) / (o.per || 1e9)));
const machBusy = o => !!o.out && machDone(o) < (o.q || 1);
const machLeft = o => fmtMins(o.done + ((o.q || 1) - 1) * (o.per || 0) - nowMin());
const clockAt = t => { const dd = Math.floor(t / 1440) - S.day, m = ((t % 1440) + 1440) % 1440, h = Math.floor(m / 60); return `${(h + 11) % 12 + 1}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}${dd === 1 ? ' tomorrow' : dd > 1 ? ` in ${dd} days` : ''}`; };
const machT0 = o => o.t0 != null ? o.t0 : o.done - (Object.values(MACH[o.t].ins).find(r => r[0] === o.out.id) || [0, 0, 120])[2];   // machines loaded before t0 was saved
const machFrac = o => { const f = machDone(o), per = o.per || o.done - machT0(o), t0 = f ? o.done + (f - 1) * per : machT0(o); return Math.max(0, Math.min(1, (nowMin() - t0) / Math.max(1, per))); };   // of the batch being made now
const machOutName = o => o.out.id[0] === '@' ? `a ${LV[o.out.id.slice(1)].bname.toLowerCase()}` : `${o.out.n > 1 ? o.out.n + ' ' : ''}${itemName(o.out.id)}`;
// coop and barn sizes: room for 4, then 8 after the upgrade (the original prices)
const SITE_UP = { coop: { gold: 6000, wood: 150, stone: 80 }, barn: { gold: 10000, wood: 300, stone: 150 } };
const siteCap = k => S[k] ? (S[k].lv === 2 ? 8 : 4) : 0;
const AST = { x: 80, y: 93 };   // the travelling trader's animal pen, by the valley road
const STAGE_FRAME = [0, 2, 4, 6];
const cropStage = c => c.g >= CROPS[c.t].days ? 3 : Math.min(2, Math.floor(c.g * 3 / CROPS[c.t].days));
const cropRipe = c => c && c.g >= CROPS[c.t].days;
// a soft pulsing light (ripe Glowroot on the farm, wild Glowroot on a run): a round glow drawn once, tinted, added on top of the scene
function softGlow(sc, x, y, tint, depth) {   /* a wide halo just behind the thing and a small bright heart on it; both swell and fade together */
  if (!sc.textures.exists('soft_glow')) { const cv = sc.textures.createCanvas('soft_glow', 32, 32), c = cv.getContext(), g = c.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.35, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 32, 32); cv.refresh(); }
  const mk = (dy, dz, s0, s1, a0, a1) => { const im = sc.add.image(x, y + dy, 'soft_glow').setBlendMode(Phaser.BlendModes.ADD).setTint(tint).setDepth(depth + dz).setScale(s0).setAlpha(a0); sc.tweens.add({ targets: im, alpha: a1, scale: s1, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }); return im; };
  const halo = mk(0, 0, 1, 1.35, .75, 1); halo.heart = mk(3, 2, .28, .42, .55, 1);
  if (sc.glows) { const n = halo.night = mk(1, 0, .9, 1.2, .5, .8).setDepth(9002).setVisible((sc.nightA || 0) > .05); sc.glows.push(n); }   /* after dark it shines over the night, like the lanterns */
  return halo;
}
const glowOff = (sc, im) => { if (!im) return; if (im.night && sc.glows) sc.glows = sc.glows.filter(o => o !== im.night); for (const o of [im.night, im.heart, im]) if (o) { sc.tweens.killTweensOf(o); o.destroy(); } };

const DEBRIS = {
  weeds: { tex: ASSETS.dc_fern_a ? ['dc_fern_a', 'dc_fern_b', 'dc_fern_c', 'dc_fern_d'] : ['tuft2', 'tuft3', 'tuft6', 'tuft7'], hp: 1, tool: 'scythe', drop: () => ({ fiber: Math.random() < .3 ? 2 : 1 }) },
  pebble: { tex: ['pebble'], hp: 1, tool: 'pickaxe', drop: () => ({ stone: 1 }) },
  rocks: { tex: ['rocks'], hp: 2, tool: 'pickaxe', drop: () => ({ stone: 2 }) },
  boulder: { tex: ['boulder'], hp: 6, tool: 'pickaxe', drop: () => ({ stone: 8 }) },
  bush: { tex: ['bush'], hp: 3, tool: 'axe', drop: () => ({ wood: 3 }) },   /* a young tree: logs only (14 Dec 2026, the developer: "All trees at the farm should give only logs no fiber"; it gave 2 fibre and 1 wood) */
  stump: { tex: ['stump'], hp: 4, tool: 'axe', drop: () => ({ wood: 4 }) },
  oak: { tex: ['oak'], hp: 8, tool: 'axe', tree: 'stump_oak', drop: () => ({ wood: 10 }) },
  pine: { tex: ['pine'], hp: 8, tool: 'axe', tree: 'stump_pine', drop: () => ({ wood: 10 }) },
  birch: { tex: ['birch'], hp: 8, tool: 'axe', tree: 'stump_birch', drop: () => ({ wood: 8 }) },
  apple: { tex: ['apple_tree'], hp: 8, tool: 'axe', tree: 'stump_apple', drop: () => ({ wood: 8 }) },
  /* old trees (14 Dec 2026, the developer: "there should be trees that are harder to cut and give more wood"): the big oaks and pine of the valley's
     edge, about one oak or pine in seven on the land (OLD_TREE). Starting values, the developer's to tune: OLD_TREE_HP hits, OLD_TREE_WOOD wood. */
  old_oak: { tex: ['treeA', 'treeC'], hp: 20, tool: 'axe', tree: 'stump_oak', old: 1, drop: () => ({ wood: 22 + Math.floor(Math.random() * 5) }) },
  great_pine: { tex: ['treeP'], hp: 20, tool: 'axe', tree: 'stump_pine', old: 1, drop: () => ({ wood: 22 + Math.floor(Math.random() * 5) }) },
  f_apple: { tex: [ASSETS.w_apple ? 'w_apple' : 'i_apple'], hp: 1, forage: 1, drop: () => ({ apple: 1 }) },   /* a windfall under an apple tree (10 Dec 2026) */
  ironbark: { tex: ['ironbark'], hp: 12, tool: 'axe', need: 'copper_axe', tree: 'stump_ironbark', drop: () => ({ ironbark_log: 4, ...(Math.random() < .25 ? { ironbark_seed: 1 } : {}) }) },
  mirewillow: { tex: ['sh_willow_s'], hp: 14, tool: 'axe', need: 'iron_axe', tree: 'stump_ironbark', drop: () => ({ mirewillow_log: 4, ...(Math.random() < .25 ? { mirewillow_seed: 1 } : {}) }) },   /* grown from a sapling (the loot plan) */
};
const MAX_EN = 270, CAN_MAX = 40;
// ---------- RPG (1 Dec 2026): you fight with weapons, wear armour, and spend stat points; Fablemon fight on their own by role ----------
// ---------- elements and status effects (design/Combat_Expansion_v2.0.docx, 5 Dec 2026): THE one table. The fight, the journal's guide and
// every menu read it; nothing else may write a strength down. Ten elements; each is strong against exactly two. What an element is weak
// to, and what it resists, are worked out from the strengths: an attack is strong (1.5x) if its element is strong against the
// defender's; otherwise it is resisted (0.75x) if it is the same element, or the defender's element is strong against it; otherwise 1x.
// (Shade and Glow are strong against each other: strong wins.) Only elemental damage is touched: a plain weapon blow is always 1x.
// Every number here and in STATUS is the brief's starting proposal: balance, to be tuned with the developer.
const EL = {
  order: ['Ember', 'Tide', 'Leaf', 'Stone', 'Gale', 'Spark', 'Frost', 'Shade', 'Glow', 'Wild'], STRONG: 1.5, RESIST: .75,
  strong: { Ember: ['Leaf', 'Frost'], Tide: ['Ember', 'Stone'], Leaf: ['Tide', 'Stone'], Stone: ['Spark', 'Ember'], Gale: ['Leaf', 'Wild'], Spark: ['Tide', 'Gale'], Frost: ['Gale', 'Wild'], Shade: ['Spark', 'Glow'], Glow: ['Frost', 'Shade'], Wild: ['Shade', 'Glow'] },
  status: { Ember: 'burn', Tide: 'soaked', Leaf: 'rooted', Stone: 'fractured', Gale: 'offbalance', Spark: 'shock', Frost: 'chilled', Shade: 'withered', Glow: 'exposed', Wild: 'bleeding' },
  col: { Ember: 0xF2702B, Tide: 0x4A9BD8, Leaf: 0x64B63B, Stone: 0xA08C78, Gale: 0x7FD0C0, Spark: 0xF8D239, Frost: 0x9FD8F0, Shade: 0x8A6AB8, Glow: 0xFCE7A8, Wild: 0xCB2A2A },
};
const elMult = (att, def) => !att || !def || !EL.strong[att] || !EL.strong[def] ? 1 : EL.strong[att].includes(def) ? EL.STRONG : att === def || EL.strong[def].includes(att) ? EL.RESIST : 1;
const elWeakTo = el => EL.order.filter(a => elMult(a, el) > 1), elResists = el => EL.order.filter(a => elMult(a, el) < 1);
// status effects: one per element, each useful by itself. dur in seconds; move/aspd/out/def multiply; inc multiplies what the target takes;
// dot is damage every second as a share of the blow that caused it ('el' is elemental, 'phys' is not); stun stops it acting; ctl marks the
// ones that take control away (halved on elites and guardians, who then can't be controlled again for a while).
const STATUS = {
  burn: { el: 'Ember', name: 'Burn', dur: 5, dot: .08, kind: 'el', text: 'Burns for elemental damage each second.' },
  soaked: { el: 'Tide', name: 'Soaked', dur: 6, move: .85, dodge: .7, text: 'Moves 15% slower and dodges 30% less far.' },
  rooted: { el: 'Leaf', name: 'Rooted', dur: 1.5, move: 0, ctl: 1, text: 'Cannot move, but can still attack.' },
  fractured: { el: 'Stone', name: 'Fractured', dur: 5, def: .8, text: 'Defence is 20% lower.' },
  offbalance: { el: 'Gale', name: 'Off-balance', dur: 4, aspd: .8, text: 'Attacks 20% less often.' },
  shock: { el: 'Spark', name: 'Shock', dur: .6, stun: 1, ctl: 1, text: 'Interrupted and stunned for a moment.' },
  chilled: { el: 'Frost', name: 'Chilled', dur: 4, move: .6, ctl: 1, text: 'Moves 40% slower.' },
  withered: { el: 'Shade', name: 'Withered', dur: 5, out: .8, text: 'Deals 20% less damage.' },
  exposed: { el: 'Glow', name: 'Exposed', dur: 4, inc: 1.15, text: 'Takes 15% more damage.' },
  bleeding: { el: 'Wild', name: 'Bleeding', dur: 5, dot: .08, kind: 'phys', text: 'Bleeds for physical damage each second.' },
};
STATUS.frozen = { el: 'Frost', name: 'Frozen', dur: 1.2, move: 0, stun: 1, ctl: 1, text: 'Frozen solid: cannot move or act. Only made by the Freeze reaction.' };
const stIcon = id => id === 'frozen' ? 'st_chilled' : 'st_' + id;   /* Frozen has no picture of its own yet: it shows Chilled's */
// a Bloombeast's blow by role, as a share of its power (balance check, 5 Dec 2026: melee was 1.3, magic 1.3 with splash, ranged 1.1); a melee
// Bloombeast also takes MELEE_GUARD of what hits it, since it has to stand in the fight
const MON_ROLE_MUL = { melee: 1.5, magic: 1.0, ranged: 1.25 }, MELEE_GUARD = .85;
const LUNGE = 32;   /* how far a melee foe lunges at you as it strikes (combat, 7 Dec 2026 audit) */
// how fights feel (7 Dec 2026, the developer's ask): hold attack to charge a heavy blow (HEAVY: damage x mul, charging starts after `after`
// seconds held and fills in `charge` seconds); melee swings chain three, the third x COMBO_MUL; a tap just before you're ready is kept
// (BUFFER_MS); a hit you land freezes the moment (HITSTOP_MS, longer on a crit or heavy); a dodge just before a blow lands (PERFECT_MS)
// slows the world to SLOWMO for SLOWMO_MS.
// how foes take a blow (11 Dec 2026, the developer: "I have a lot of knockback so I can just stand still and attack and nothing can get near me";
// after looking at Hades' armour, poise in Souls-likes and Hyper Light Drifter): a light blow nudges a foe (KB_PX.hit) instead of throwing it
// back; it staggers a foe (stopping it and cancelling its wind-up) only once every STAGGER_GAP seconds, and never mid wind-up or strike, when
// a foe is armoured (ARMOUR_KB of the push) and comes on through your blows: dodge the "!" or break it with a chain finisher or a charged blow,
// which always stagger. Big foes (tanks) and elites are heavy (FOE_WEIGHT). A staggered foe strikes back soon after (STAGGER_BACK). Starting values.
const KB_PX = { hit: 4, finisher: 10, heavy: 16, weapon: 4 }, STAGGER_GAP = .9, ARMOUR_KB = .25, STAGGER_BACK = .4, FOE_WEIGHT = { tank: .5, elite: .5 };
const HEAVY = { mul: 2.2, after: .3, charge: .8 }, COMBO_MUL = 1.6, COMBO_GAP = 450, BUFFER_MS = 280, HITSTOP_MS = [40, 85], PERFECT_MS = 230, SLOWMO = .35, SLOWMO_MS = 700;
const ST_CHANCE = .3, ST_CTL_REST = 6, ST_FOE_REST = 2;   // a Fablemon's attack has this chance to leave its element's status; seconds an elite or guardian can't be controlled again
// how tall a sprite's drawing really is above its feet (its cell has empty space over it): measured once per sheet from its first frame
const SPR_TALL = {};
function sprTall(sc, spr) { const k = spr && spr.texture && spr.texture.key; if (!k) return 24; if (SPR_TALL[k] != null) return SPR_TALL[k];
  try { const F = sc.textures.getFrame(k, spr.frame.name), c = document.createElement('canvas'); c.width = F.cutWidth; c.height = F.cutHeight; const x = c.getContext('2d'); x.drawImage(F.source.image, F.cutX, F.cutY, F.cutWidth, F.cutHeight, 0, 0, F.cutWidth, F.cutHeight);
    const d = x.getImageData(0, 0, c.width, c.height).data; let top = 0; scan: for (; top < c.height; top++) for (let i = 0; i < c.width; i++) if (d[(top * c.width + i) * 4 + 3] > 40) break scan;
    return SPR_TALL[k] = Math.max(8, Math.round(c.height * spr.originY - top)); } catch (e) { return SPR_TALL[k] = 24; } }
// statuses on you and your Fablemon (combat phase 2, 5 Dec 2026): a foe's blow has this chance to leave its element's status on whoever it
// hits; after anything that takes control away (rooted, shock, chilled, frozen) you can't be controlled again for this many seconds.
const ST_FOE_CHANCE = .2, ST_SELF_REST = 4;
const stStun = w => Object.entries((w && w.st) || {}).some(([id, s]) => s.t > 0 && STATUS[id].stun);
// the six reactions (the brief's section 02): a status already on a foe, then a blow of the trigger element. One reaction per blow, each
// on its own cooldown per foe, and reaction damage never sets off another reaction or leaves a status of its own. k: extra damage as a
// share of the blow; 'eat': the setup status is used up.
const REACT = [
  { set: 'soaked', by: 'Spark', name: 'Conduct', k: .25, text: 'Soaked, then Spark: the Spark blow does 25% more.' },
  { set: 'soaked', by: 'Frost', name: 'Freeze', eat: 1, text: 'Soaked, then Frost: frozen solid for a moment.' },
  { set: 'rooted', by: 'Ember', name: 'Ignite', k: .6, eat: 1, text: 'Rooted, then Ember: the roots burn up in a burst of fire.' },
  { set: 'burn', by: 'Gale', name: 'Wildfire', text: 'Burning, then Gale: the fire spreads to foes nearby.' },
  { set: 'frozen', by: 'Stone', name: 'Shatter', k: .8, eat: 1, text: 'Frozen, then Stone: the ice shatters for big damage.' },
  { set: 'withered', by: 'Glow', name: 'Purify', k: .5, eat: 1, text: 'Withered, then Glow: a burst of light that also hits foes nearby.' },
];
const RX_CD = 3;   // seconds before the same reaction can happen again on the same foe
// Runestones (the brief's section 03): one socket per weapon, set at Bram's smithy. A stone adds a share of the weapon's hit as its element
// (kept apart from the physical part, and the only part the type chart touches) and a chance of its status. Three of a kind and a fee
// make one of the next rarity. Every number here is the brief's starting proposal.
const RUNE_GEM = { Ember: 'Cinderstone', Tide: 'Tidalstone', Leaf: 'Verdantstone', Stone: 'Bedrockstone', Gale: 'Windstone', Spark: 'Stormstone', Frost: 'Rimestone', Shade: 'Hollowstone', Glow: 'Dawnstone', Wild: 'Fangstone' };
const RUNE_RAR = [{ name: 'Common', pct: .1, ch: .1, fee: 100 }, { name: 'Uncommon', pct: .2, ch: .15, fee: 250 }, { name: 'Rare', pct: .3, ch: .2, fee: 500 },
  { name: 'Epic', pct: .4, ch: .25, fee: 1000 }, { name: 'Legendary', pct: .5, ch: .3, fee: 0 }];
const RUNE_REGION = { rootwood: 'Leaf', hollows: 'Tide' }, RUNE_FIRST_R = 1, RUNE_REPEAT = .5, RUNE_ELITE = .15;   // first guardian win: an Uncommon stone of the region's element; later wins and elites: a chance of a Common
const runeId = (el, r) => `rune_${el.toLowerCase()}_${r}`;
const runeOf = id => { const m = /^rune_([a-z]+)_(\d)$/.exec(id || ''), el = m && EL.order.find(e => e.toLowerCase() === m[1]); return el ? { el, r: +m[2], ...RUNE_RAR[+m[2]] } : null; };
for (const el of EL.order) for (let r = 0; r < 5; r++) { const R = RUNE_RAR[r]; ITEMS[runeId(el, r)] = { name: `${R.name} ${RUNE_GEM[el]}`, sell: 0, icon: 'i_' + runeId(el, r), rune: 1, stack: 99,
  desc: `${el} Runestone. Set in a weapon at Bram's smithy: +${R.pct * 100}% of each hit as ${el} damage, and a ${R.ch * 100}% chance to leave ${STATUS[EL.status[el]].name}. Runestones can't be sold.` }; }   /* unsellable (5 Dec 2026, the developer left it to me): they're for weapons, and a stone that took 81 Commons should never go in the bin by mistake */
const sockOf = wid => (S.sock || {})[wid] || null;   // S.sock (new save field): weapon id -> the Runestone set in it
const wpnId = Wp => Wp.id || Object.keys(WEAPONS).find(k => WEAPONS[k] === Wp);
const hasRune = () => S.inv.some(q => q && runeOf(q.id)) || Object.keys(S.sock || {}).length > 0;
const stHas = (w, id) => !!(w.st && w.st[id] && w.st[id].t > 0);
const stMul = (w, k) => { let m = 1; for (const [id, s] of Object.entries(w.st || {})) if (s.t > 0 && STATUS[id][k] != null) m = Math.min(m, STATUS[id][k]); return m; };
const wEl = w => w ? (w.en ? w.en.el : (SPECIES[w.sp] || {}).type) || null : null;   // a foe's element
const wDef = w => w.def * stMul(w, 'def'), wAtk = w => w.atk * stMul(w, 'out');
const ROLES = {
  tank: { name: 'Tank', desc: 'Gets in close and draws enemies onto itself, soaking up hits so you can attack.' },
  melee: { name: 'Melee', desc: 'Runs in and strikes up close.' },
  ranged: { name: 'Ranged', desc: 'Keeps its distance and fires shots at one enemy.' },
  magic: { name: 'Magic', desc: 'Hangs back and casts spells that hit everything around the target.' },
};
// Fablemon: cell = frame size of the master sheet (art/fablemon), base = feet line; evo = [next form, level]
const SPECIES = {
  emberkin: { name: 'Emberkin', type: 'Ember', role: 'melee', move: 'Flame Swipe', fx: 'fire_claw', cell: 32, base: 30, stage: 1, evo: ['cinderclaw', 20], blurb: 'a fire fighter: it rushes in and slashes with burning claws.' },
  cinderclaw: { name: 'Cinderclaw', type: 'Ember', role: 'melee', move: 'Cinder Slash', fx: 'fire_claw', cell: 40, stage: 2, evo: ['blazeback', 40], blurb: 'a bigger, braver fire fighter with claws like hot coals.' },
  blazeback: { name: 'Blazeback', type: 'Ember', role: 'melee', move: 'Blaze Rush', fx: 'fire_claw', cell: 40, stage: 3, blurb: 'a fierce fire fighter with a back of burning spikes.' },
  whirlsprig: { name: 'Whirlsprig', type: 'Leaf', role: 'ranged', move: 'Seed Shot', fx: 'leaf_whirl', cell: 40, stage: 1, evo: ['leafskiff', 20], blurb: 'a leaf sprite that hovers on its spinning seed and spits seeds from a safe distance.' },
  leafskiff: { name: 'Leafskiff', type: 'Leaf', role: 'ranged', move: 'Seed Volley', fx: 'leaf_whirl', cell: 40, stage: 2, evo: ['bladebloom', 40], blurb: 'a leaf rider that skims along on a leaf board, firing seeds as it goes.' },
  bladebloom: { name: 'Bladebloom', type: 'Leaf', role: 'ranged', move: 'Petal Storm', fx: 'leaf_whirl', cell: 48, stage: 3, blurb: 'a fierce leaf warrior riding spinning flower blades, raining seeds from afar.' },
  ribbonfin: { name: 'Ribbonfin', type: 'Tide', role: 'magic', move: 'Bubble Burst', fx: 'water_splash', cell: 40, stage: 1, evo: ['sailray', 20], blurb: 'a ribbon-like water spirit that hangs back and bursts water over everything near its target.' },
  sailray: { name: 'Sailray', type: 'Tide', role: 'magic', move: 'Tidal Burst', fx: 'water_splash', cell: 40, stage: 2, evo: ['tidewyrm', 40], blurb: 'a gliding sea ray that casts bursting waves from a distance.' },
  tidewyrm: { name: 'Tidewyrm', type: 'Tide', role: 'magic', move: 'Tidal Wave', fx: 'water_splash', cell: 40, stage: 3, blurb: 'a great tide dragon whose waves crash over everything around its target.' },
  cobbleshell: { name: 'Cobbleshell', type: 'Stone', role: 'tank', move: 'Shell Slam', fx: 'rock_smash', cell: 40, stage: 1, blurb: 'a stone tortoise that shrugs off hits and slams back.' },
  rippletail: { name: 'Rippletail', type: 'Tide', role: 'magic', move: 'Ripple Burst', fx: 'water_splash', cell: 48, stage: 1, blurb: 'a water lizard that hangs back and bursts water over everything nearby.' },
  mossgrunt: { name: 'Mossgrunt', type: 'Wild', role: 'tank', move: 'Mossy Charge', fx: 'leaf_whirl', cell: 48, stage: 1, blurb: 'a mossy boar that charges head first and takes a beating.' },
  pipsprout: { name: 'Pipsprout', type: 'Leaf', role: 'ranged', move: 'Seed Shot', fx: 'leaf_whirl', cell: 40, stage: 1, blurb: 'a little sprout that spits seeds from a safe distance.' },
  gloamfox: { name: 'Gloamfox', type: 'Shade', role: 'melee', move: 'Shade Bite', fx: 'shadow_puff', cell: 40, stage: 1, blurb: 'a shadowy fox that darts in and bites.' },
};
const GEAR = JSON.parse(ASSETS.ui_gear || '{}');
// pieces of the UI kit (art/ui_bloom) at their own size: u = CSS length of one art pixel
const BL = JSON.parse(ASSETS.ui_bl || '{}');
const bl = (n, u = 'var(--u)', cls = '') => BL[n] ? `<img class="bli ${cls}" src="${ASSETS['bl_' + n]}" style="width:calc(${BL[n][0]}*${u});height:calc(${BL[n][1]}*${u})" alt="">` : '';
// the starters (user's designs, 2 Dec 2026). Their grown forms (14 Dec 2026) are in GROWN, below the Sunken Hollows lines.
Object.assign(SPECIES, {
  flickit: { name: 'Flickit', type: 'Ember', role: 'melee', move: 'Ember Pounce', fx: 'fire_claw', cell: 32, base: 29, idle: 10, glow: { color: 0xFFB030, r: 11, at: { down: [0, -25], left: [9, -21], right: [-9, -21], up: [0, -17] } }, stage: 1, evo: ['cinderclaw', 20], blurb: 'a fox cub whose ember tail flicks up just before it pounces.', spec: 'Cooking', pick: 'An adventurous fox cub with a fiery tail and more courage than common sense. Flickit loves to leap into action and defend those it trusts.' },
  knellum: { name: 'Knellum', type: 'Leaf', role: 'magic', move: 'Root Knock', fx: 'leaf_whirl', cell: 40, base: 37, idle: 10, stage: 1, evo: ['leafskiff', 20], blurb: 'a little elm spirit: it knocks on the ground and roots burst up under its target and everything near it.', spec: 'Gardening', pick: 'A stubborn little woodland spirit with a surprisingly gentle heart. Knellum channels its elemental power through the roots beneath its feet.' },
  skimble: { name: 'Skimble', type: 'Tide', role: 'ranged', move: 'Skipping Stone', fx: 'water_splash', cell: 40, base: 37, idle: 10, toy: { tex: 'toy_skimble', hop: 11, at: { down: [9, -11], left: [10, -12], right: [-11, -12] } }, stage: 1, evo: ['sailray', 20], blurb: 'an otter pup that skips stones with its tail, hitting foes from a long way off.', spec: 'Watering', pick: 'A confident otter pup with a talent for skipping stones. Skimble uses its powerful tail to launch attacks from a distance.' },
});
// ---------- the ten Rootwood Fablemon you can rescue (design/Rootwood_Fablemon_v1.0, 4 Dec 2026) ----------
// [base, Lv 20 form, Lv 40 form], type, role, the three signature attacks, effect, the sprite standing in until its own art is drawn, what it is
const RW_LINES = [
  [['Cragbadger', 'Flintburrow', 'Bastionclaw'], 'Stone', 'tank', ['Shellbreaker', 'Stoneguard', 'Faultline Slam'], 'rock_smash', 'cobbleshell', 'a badger armoured in slate that stands its ground and soaks up hits.'],
  [['Acorrel', 'Oakwhisk', 'Canopyrr'], 'Leaf', 'ranged', ['Acorn Shot', 'Twinseed', 'Canopy Barrage'], 'leaf_whirl', 'pipsprout', 'a red squirrel with a leafy tail that fires acorns from a distance.'],
  [['Brookdart', 'Riverlance', 'Torrentwing'], 'Tide', 'ranged', ['Water Dart', 'Piercing Current', 'Torrent Lance'], 'water_splash', 'rippletail', 'a kingfisher that spits darts of water from far off.'],
  [['Fernhart', 'Briarhart', 'Elderhart'], 'Leaf', 'magic', ['Root Snare', 'Briar Circle', 'Ancient Grove'], 'leaf_whirl', 'whirlsprig', 'a gentle fawn with fern shoots for antlers; roots burst up under its foes.'],
  [['Sootander', 'Cindermander', 'Pyrocrest'], 'Ember', 'magic', ['Cinder Spit', 'Searing Pool', 'Furnace Eruption'], 'fire_claw', 'emberkin', 'a lazy charcoal salamander whose embers burst over everything near its target.'],
  [['Joltpick', 'Voltdrum', 'Thunderknock'], 'Spark', 'melee', ['Static Peck', 'Volt Drill', 'Thunder Drum'], 'rock_smash', 'gloamfox', 'an impatient woodpecker with a copper beak that darts in with rapid pecks.'],
  [['Timberusk', 'Barkboar', 'Ironroot'], 'Wild', 'tank', ['Tusk Bash', 'Timber Charge', 'Stampede'], 'leaf_whirl', 'mossgrunt', 'a brave woodland piglet with wooden tusks that charges in first.'],
  [['Duskowl', 'Gloamwing', 'Nocturnox'], 'Shade', 'magic', ['Shadow Orb', 'Midnight Veil', 'Eclipse'], 'shadow_puff', 'gloamfox', 'a small violet owl that bursts spheres of shadow over its foes.'],
  [['Whisperlynx', 'Mistpounce', 'Tempestlyx'], 'Gale', 'magic', ['Whisper Gust', 'Vortex Claw', 'Silent Tempest'], 'leaf_whirl', 'ribbonfin', 'a quiet lynx cub with cloud-marked paws that casts bursts of wind.'],
  [['Quartzstag', 'Geodestag', 'Crystitan'], 'Stone', 'melee', ['Quartz Snap', 'Crystal Crush', 'Shatterhorn'], 'rock_smash', 'cobbleshell', 'a proud stag beetle with quartz pincers that snaps at close range.'],
];
// A form whose sheet has been cut from the user's ChatGPT animation sheet (tools/art/cut_rootwood_sheets.py) uses it: 40 px cells for the
// base forms, 48 for the level 20 forms (8 Dec 2026), feet 3 px above the bottom, with idle rows. A grown form with no sheet of its own yet
// borrows the one below it (a level 40 form its level 20 form's, if drawn, else the base form's); the rest still use a stand-in (standin).
const RW_CELL = { flintburrow: 48, oakwhisk: 48, riverlance: 48, briarhart: 48, cindermander: 48, voltdrum: 48, barkboar: 48, gloamwing: 48, mistpounce: 48, geodestag: 48, canopyrr: 56, torrentwing: 56, elderhart: 56, thunderknock: 56, ironroot: 56 };   // sheets cut at a bigger cell than the usual 40 (CELLS in tools/art/cut_rootwood_sheets.py)
for (const [names, type, role, moves, fx, art, blurb] of RW_LINES) names.forEach((name, i) => { const id = name.toLowerCase(), b0 = names[0].toLowerCase(), b1 = names[1].toLowerCase(), up = i === 2 && !!ASSETS['mon_' + b1], mine = !!ASSETS['mon_' + id], own = up || !!ASSETS['mon_' + b0], A = SPECIES[art], k = mine ? id : up ? b1 : b0;
  SPECIES[id] = { name, type, role, move: moves[i], fx, ...(mine || own ? { cell: RW_CELL[k] || 40, base: (RW_CELL[k] || 40) - 3, idle: 10 } : { cell: A.cell, ...(A.base ? { base: A.base } : {}) }), stage: i + 1, ...(i < 2 ? { evo: [names[i + 1].toLowerCase(), i ? 40 : 20] } : {}),
    ...(mine ? {} : own ? { art: up ? b1 : b0, standin: true } : { art, standin: true }), line: b0, blurb: i ? `${blurb.replace(/^an? /, 'the grown form of the ').replace(/\.$/, '')}.` : blurb }; });
// which sheet a species is drawn from: its own, or a stand-in while its art is still to come
const monTex = sp => 'mon_' + (SPECIES[sp].art || sp);
// ---------- the eight Sunken Hollows Bloombeasts (the developer's animation sheets, 10 Dec 2026; types, roles and moves from the sheets' own notes) ----------
// Their grown forms (14 Dec 2026) are made in GROWN below.
// [name, type, role, signature move, effect, the stand-in if its sheet is missing, what it is]
const SH_LINES = [
  ['Lilyshell', 'Tide', 'magic', 'Lily Wave', 'water_splash', 'ribbonfin', 'a turtle hatchling whose shell is a raft of lily pads with a pink bud on top; it washes waves over everything near its target.'],
  ['Croakle', 'Ember', 'ranged', 'Fireball', 'fire_claw', 'emberkin', 'a round red frog with a belly full of fire that spits fireballs from a distance.'],
  ['Snapjaw', 'Wild', 'melee', 'Snap Bite', 'leaf_whirl', 'mossgrunt', 'a cheeky baby crocodile with orange ridges that charges in jaws first.'],
  ['Eelspark', 'Spark', 'ranged', 'Lightning Bolt', 'rock_smash', 'rippletail', 'a stubby eel with a crackling yellow crest that shoots bolts of lightning.'],
  ['Glimmerfly', 'Glow', 'magic', 'Lantern Burst', 'leaf_whirl', 'pipsprout', 'a sleepy moth with a lantern belly whose glow bursts over everything near its target.'],
  ['Skimwing', 'Gale', 'melee', 'Wind Dash', 'leaf_whirl', 'ribbonfin', 'a dragonfly with big green eyes that darts in on a gust of wind.'],
  ['Murkheron', 'Shade', 'ranged', 'Shadow Feather', 'shadow_puff', 'gloamfox', 'a sulky violet heron that flicks feathers of shadow from afar.'],
  ['Bogwhisk', 'Leaf', 'magic', 'Leaf Swirl', 'leaf_whirl', 'whirlsprig', 'a cheerful newt with a leafy frill that whirls leaves round its foes.'],
];
const SH_GLOW = { glimmerfly: { color: 0xFFC840, r: 9, at: { down: [0, -9], left: [6, -9], right: [-6, -9], up: [0, -11] } } };   /* Glimmerfly's lantern belly glows (monGlow) */
for (const [name, type, role, move, fx, art, blurb] of SH_LINES) { const id = name.toLowerCase(), mine = !!ASSETS['mon_' + id], A = SPECIES[art];
  SPECIES[id] = { name, type, role, move, fx, ...(SH_GLOW[id] ? { glow: SH_GLOW[id] } : {}), ...(mine ? { cell: 40, base: 37, idle: 10 } : { cell: A.cell, ...(A.base ? { base: A.base } : {}), art, standin: true }), stage: 1, line: id, reg: 'hollows', blurb }; }
// ---------- grown forms from the developer's Bloom_Artwork.zip (14 Dec 2026): the three starters' and five of the Sunken Hollows' ----------
// Names are the zip's; the moves and the words are starting ones, the developer's to change. Level 20 forms are cut at a 48 px cell and
// level 40 at 56 (CELLS in tools/art/cut_rootwood_sheets.py). A form whose sheet isn't in the build borrows the one below it. The starters
// used to grow into the old lines' forms (Cinderclaw, Leafskiff, Sailray); a save keeps its base species and level, so it simply shows the new form.
const GROWN = {
  flickit: [['Flarekit', 'Flare Pounce'], ['Pyrevixen', 'Pyre Tails']], knellum: [['Boughbell', 'Bough Toll'], ['Elderchime', 'Elder Chime']],
  skimble: [['Rillter', 'Rill Skip'], ['Crestide', 'Crest Tide']], lilyshell: [['Lotushell', 'Lotus Wave'], ['Reefbloom', 'Reef Surge']],
  snapjaw: [['Ridgejaw', 'Ridge Bite'], ['Cragjaw', 'Crag Crunch']], bogwhisk: [['Reedwhisk', 'Reed Swirl'], ['Fencrest', 'Fen Tempest']],
  murkheron: [['Dusquill', 'Dusk Quill'], ['Nightplume', 'Night Plume']], glimmerfly: [['Lamplume', 'Lamp Burst'], ['Beaconmoth', 'Beacon Flare']],
};
for (const [b0, forms] of Object.entries(GROWN)) { const B = SPECIES[b0]; let prev = b0; if (!B) continue;
  forms.forEach(([name, move], i) => { const id = name.toLowerCase(), cell = i ? 56 : 48, mine = !!ASSETS['mon_' + id], f1 = forms[0][0].toLowerCase(),
      art = mine ? null : i && ASSETS['mon_' + f1] ? f1 : b0, A = art && SPECIES[art];
    SPECIES[prev].evo = [id, i ? 40 : 20];
    SPECIES[id] = { name, type: B.type, role: B.role, move, fx: B.fx, ...(mine ? { cell, base: cell - 3, idle: 10 } : { cell: A.cell, ...(A.base ? { base: A.base } : {}), ...(A.idle ? { idle: A.idle } : {}), art: A.art || art, standin: true }),
      stage: i + 2, line: B.line || b0, ...(B.reg ? { reg: B.reg } : {}), blurb: `${B.blurb.replace(/^an? /, 'the grown form of the ').replace(/\.$/, '')}.` };
    prev = id; }); }
// where each can be rescued: rarity, weight (out of 100 across the whole pool), depths, and the kinds of room it likes
// Five a region (11 Dec 2026, the developer: "only have 5 per region 10 was a bit much"; the plan is the Docs page "Beneath the Bloom:
// Bloombeasts by Region"). The eight that moved on (Cragbadger, Sootander, Croakle, Duskowl, Whisperlynx, Eelspark, Skimwing, Quartzstag)
// wait in DEX_LATER until their regions are built; any already rescued stay yours. Weights out of 100, starting values.
const RW_CREATURES = [
  { sp: 'acorrel', rarity: 'Common', w: 26, d0: 2, d1: 7, kinds: ['logs', 'clearing', 'crossroads'] }, { sp: 'timberusk', rarity: 'Common', w: 24, d0: 2, d1: 7, kinds: ['logs', 'roots', 'rocky'] },
  { sp: 'brookdart', rarity: 'Common', w: 22, d0: 2, d1: 7, kinds: ['pond', 'clearing'] }, { sp: 'joltpick', rarity: 'Uncommon', w: 17, d0: 3, d1: 7, kinds: ['roots', 'logs', 'ruins'] },
  { sp: 'fernhart', rarity: 'Rare', w: 11, d0: 4, d1: 7, kinds: ['ruins', 'clearing', 'workshop'] },
];
// the Hollows' own, rescued from the swamp's runs the same way (a swamp room is planned like a Rootwood one, so the same kinds)
const SH_CREATURES = [
  { sp: 'lilyshell', rarity: 'Common', w: 26, d0: 2, d1: 7, kinds: ['pond', 'clearing'] }, { sp: 'snapjaw', rarity: 'Common', w: 25, d0: 2, d1: 7, kinds: ['pond', 'logs', 'rocky'] },
  { sp: 'bogwhisk', rarity: 'Uncommon', w: 20, d0: 3, d1: 7, kinds: ['logs', 'roots', 'clearing', 'crossroads'] }, { sp: 'murkheron', rarity: 'Uncommon', w: 17, d0: 3, d1: 7, kinds: ['roots', 'ruins', 'rocky'] },
  { sp: 'glimmerfly', rarity: 'Rare', w: 12, d0: 4, d1: 7, kinds: ['ruins', 'roots', 'clearing', 'workshop'] },
];
// the regions still to build, five each: a drawn one by its species (sp), a new one by name and element only (its look waits for its art)
const DEX_LATER = [
  ['dustfall', 'Dustfall Canyon', [{ sp: 'cragbadger' }, { name: 'Prickpup', el: 'Leaf' }, { name: 'Dunefin', el: 'Stone' }, { name: 'Zephennec', el: 'Gale' }, { name: 'Sunscarab', el: 'Glow' }]],
  ['emberdeep', 'Emberdeep', [{ sp: 'croakle' }, { name: 'Magmole', el: 'Ember' }, { sp: 'sootander' }, { name: 'Wickrat', el: 'Spark' }, { name: 'Ashwing', el: 'Shade' }]],
  ['frostveil', 'Frostveil', [{ name: 'Pengloo', el: 'Frost' }, { name: 'Rimehare', el: 'Frost' }, { name: 'Snowlark', el: 'Frost' }, { name: 'Sleetseal', el: 'Tide' }, { name: 'Aurorine', el: 'Glow' }]],
  ['gloamreach', 'Gloamreach', [{ name: 'Lumicap', el: 'Glow' }, { name: 'Mossloth', el: 'Leaf' }, { name: 'Silkshade', el: 'Shade' }, { name: 'Echobat', el: 'Gale' }, { sp: 'duskowl' }]],
  ['stormspire', 'Stormspire', [{ sp: 'skimwing' }, { sp: 'eelspark' }, { name: 'Thundram', el: 'Spark' }, { name: 'Hailhawk', el: 'Frost' }, { sp: 'whisperlynx' }]],
  ['deeproots', 'Deep Roots', [{ name: 'Burrowyrm', el: 'Wild' }, { name: 'Lumiworm', el: 'Glow' }, { name: 'Geodillo', el: 'Stone' }, { name: 'Rimecrawler', el: 'Frost' }, { sp: 'quartzstag' }]],
  ['kingdom', 'Forgotten Kingdom', [{ name: 'Squirekit', el: 'Wild' }, { name: 'Regalbee', el: 'Spark' }, { name: 'Turretoise', el: 'Stone' }, { name: 'Bannerwisp', el: 'Gale' }, { name: 'Wraithhound', el: 'Shade' }]],
  ['heart', 'Hollow Heart', [{ name: 'Hearthound', el: 'Ember' }, { name: 'Springlet', el: 'Tide' }, { name: 'Gnarlbear', el: 'Wild' }, { name: 'Sapray', el: 'Tide' }, { name: 'Kindlewing', el: 'Ember' }]],
];
// the pool for the run being planned or played: the swamp's when the run is in the Sunken Hollows
const creaturePool = () => (typeof rwRegK === 'function' && rwRegK() === 'hollows') ? SH_CREATURES.filter(q => SPECIES[q.sp]) : RW_CREATURES;
const FABLED_ODDS = 500;   // one rescue in 500 is a Fabled colour
// filter by depth and room kind, then pick by weight; if nothing likes this kind of room, anything that lives at this depth
function rwCreaturePick(d, kind, rand) { const at = creaturePool().filter(q => d >= q.d0 && d <= q.d1), fit = at.filter(q => q.kinds.includes(kind)), L = fit.length ? fit : at; if (!L.length) return null;
  let r = rand() * L.reduce((a, q) => a + q.w, 0); for (const q of L) { r -= q.w; if (r < 0) return q.sp; } return L[L.length - 1].sp; }
// ---------- your Fablemon: one beside you (S.mon), up to two more travelling with you (S.team), the rest at home (S.ranch) ----------
const TEAM_MAX = 3;
const monAll = () => [S.mon, ...(S.team || []), ...(S.ranch || [])];
function monNew(sp, lv, fabled, potMin = 0) { S.monSeq = (S.monSeq || 1) + 1; const P = SPECIES[sp], pot = potRoll(Math.random, potMin); return { id: S.monSeq, sp, name: P.name, lv, xp: 0, pot, hp: monMaxOf({ sp, lv, pot }), st: {}, pts: (lv - 1) * 3, bond: 0, ...(fabled ? { fabled: true } : {}) }; }
// a rescued Fablemon joins the team if there's room; otherwise you choose who goes home (called once per rescue)
function monGrant(c, done) { S.team = S.team || []; S.ranch = S.ranch || []; const newRW = !(S.seen || {})[c.sp] && [...RW_CREATURES, ...SH_CREATURES].some(q => q.sp === c.sp); (S.seen = S.seen || {})[c.sp] = 1;
  if (newRW) setTimeout(() => toast(`New in your collection: ${dexAll()[0]} of ${dexAll()[1]} Bloombeasts${dexDue() ? '. A reward is waiting in your journal' : ''}.`, 3200), 2600);
  if (1 + S.team.length < TEAM_MAX) { S.team.push(c); save(); toast(`${c.name} joins your team!`, 2400); return done && done(); }
  modal(`<h2>${c.name} wants to come along</h2><p>Your team is full. Who goes back to the valley? They'll be waiting at home, and you can change your team from the journal.</p>
    <div class="row" style="flex-direction:column;align-items:stretch;gap:6px"><button class="mbtn go" data-w="-1">Send ${c.name} home</button>${S.team.map((t, i) => `<button class="mbtn" data-w="${i}">Keep ${c.name}; send ${t.name} home</button>`).join('')}</div>`, () => {
    for (const b of document.querySelectorAll('#mbox [data-w]')) b.onclick = () => { const i = +b.dataset.w; if (i < 0) S.ranch.push(c); else { S.ranch.push(S.team[i]); S.team[i] = c; } save(); closeModal(); toast(i < 0 ? `${c.name} heads for the valley` : `${c.name} joins your team!`, 2200); done && done(); }; }); }
// send a team-mate out in your partner's place
function monSwap(i) { const t = (S.team || [])[i]; if (!t) return; if (S.mon.job) return toast(`${S.mon.name} is working on the farm. Bring it back first.`, 2200); if (window.scene && scene.wasFighting) return toast('Not in the middle of a fight!', 1400);
  const { job, ...out } = S.mon; if (!out.id) { S.monSeq = (S.monSeq || 1) + 1; out.id = S.monSeq; } S.team[i] = out; S.mon = { ...t, job: null }; S.mon.st = S.mon.st || {}; S.mon.hp = Math.min(S.mon.hp == null ? monMax() : S.mon.hp, monMax());
  const sc = window.scene; if (sc && sc.mspr) { const sp = monSp(); sc.mspr.anims.stop(); sc.mon.route=null; sc.mon.rejoin=sc.mon.fadeIn=false; sc.mon.nap=null; sc.mspr.setTexture(monTex(sp), 1).setOrigin(.5, spOY(sp)); sc.mspr.sp = sp; if (S.mon.down) sc.mspr.setFrame(9*(SPECIES[sp].cols||4)+3); sc.mspr.setAlpha(S.mon.down ? .5 : 1); sc.mon.act = null; sc.fx(sc.mon.x, sc.mon.y - 14, 'leaf_whirl'); }
  save(); ui(); toast(`${S.mon.name}, with me!`, 1600); }
const STARTERS = ['flickit', 'knellum', 'skimble'];
const starterOf = () => S.starter || (STARTERS.includes(S.mon.sp) ? S.mon.sp : ((typeof monAll === 'function' ? monAll() : []).map(m => m && m.sp).find(sp => STARTERS.includes(sp))) || 'flickit');   /* S.starter (new field, 5 Dec 2026) */
const WILD_SP = ['cobbleshell', 'rippletail', 'mossgrunt', 'pipsprout', 'gloamfox'];
// wild Fablemon by role: health, attack and defence multipliers, walking speed, how far away they like to fight
const WILD_ROLE = { tank: { hp: 1.5, atk: .8, def: 1.6, spd: 34, want: 18 }, melee: { hp: 1, atk: 1.1, def: 1, spd: 50, want: 18 }, ranged: { hp: .8, atk: .9, def: .7, spd: 44, want: 64 }, magic: { hp: .8, atk: 1, def: .7, spd: 40, want: 58 } };
const spOY = sp => (SPECIES[sp].base || SPECIES[sp].cell - 3) / SPECIES[sp].cell;
// your Fablemon's form comes from its line and level (Emberkin -> Cinderclaw at 20 -> Blazeback at 40)
const formAt = (sp, lv) => { while (SPECIES[sp].evo && lv >= SPECIES[sp].evo[1]) sp = SPECIES[sp].evo[0]; return sp; };
const HERO_STATS = { str: ['Strength', 'More damage with melee weapons.'], dex: ['Dexterity', 'More damage with bows and slings; attack and dodge more often.'], int: ['Intelligence', 'More damage with staffs.'], vit: ['Vitality', 'More health.'], end: ['Endurance', 'Take less damage.'], luck: ['Luck', 'A chance of extra finds on expeditions.'], aff: ['Companion Affinity', 'Your companion hits harder.'] };
const MON_STATS = { pow: ['Power', 'Stronger attacks and spells.'], vit: ['Vitality', 'More health.'], def: ['Defence', 'Takes less damage.'], spd: ['Speed', 'Attacks more often.'] };
const HSK = { str: 'st_strength', dex: 'st_agility', int: 'st_magic', vit: 'st_vitality', end: 'st_defence', luck: 'ic_bloom', aff: 'st_bond' }, MSK = { pow: 'power', vit: 'vitality', def: 'defence', spd: 'speed' };
const HERO_BASE = { str: 5, dex: 5, int: 5, vit: 5, end: 5, luck: 0, aff: 0 }, MON_BASE = { pow: 6, vit: 5, def: 4, spd: 5 }, PTS_PER_LV = 3;
// Each species grows its own way (11 Dec 2026, the developer: "different stats for different species, they should all feel unique and have
// their roles to play"). A profile is how much of each stat it gains a level (always 4 in all, as every Bloombeast had before) and sets its
// starting stats in the same shape; points you spend come on top. Kept by the base form (a record's sp), so grown forms keep it. A species
// with no profile of its own uses its role's. Every number a starting value, the developer's to tune.
const MON_ROLE_GROW = { tank: { pow: .7, vit: 1.3, def: 1.4, spd: .6 }, melee: { pow: 1.2, vit: 1, def: 1, spd: .8 }, ranged: { pow: 1.1, vit: .8, def: .7, spd: 1.4 }, magic: { pow: 1.4, vit: .9, def: .7, spd: 1 } };
const MON_GROW = {
  flickit: [1.3, .9, .7, 1.1, 'Hits hard and quick, but goes down easily.'], knellum: [1.2, 1.1, 1, .7, 'Slow and steady: sturdy for a spell-caster.'],
  skimble: [.9, .9, .7, 1.5, 'Skips a stone very often; each one stings a little.'],
  acorrel: [.9, .8, .6, 1.7, 'The quickest shot in the Rootwood, but fragile.'], timberusk: [1.1, 1.3, 1.1, .5, 'A tank that bites back: charges in and hits harder than most guards.'],
  brookdart: [1.5, .7, .6, 1.2, 'A sharpshooter: fewer darts, each one heavy.'], joltpick: [.9, .8, .6, 1.7, 'Pecks so fast its foes barely see it.'],
  fernhart: [1.2, 1.2, .9, .7, 'Gentle and hardy: outlasts the fights it starts.'], cragbadger: [.8, 1.3, 1.4, .5, 'The hardest shell of all. Hits like a pillow.'],
  sootander: [1.6, .9, .7, .8, 'Lazy and slow, but its bursts are the biggest.'], duskowl: [1.4, .8, .6, 1.2, 'Quick shadow bursts from a fragile little owl.'],
  whisperlynx: [1.2, .8, .7, 1.3, 'Fast gusts that never let up.'], quartzstag: [1.3, .9, 1.1, .7, 'Heavy pincers and a tough shell, but slow to swing.'],
  lilyshell: [1, 1.3, 1.2, .5, 'A spell-caster with a shell: hard to knock down.'], croakle: [1.4, 1, .7, .9, 'Big fireballs and a round, sturdy body.'],
  snapjaw: [1.6, 1, .9, .5, 'Its bite is the hardest-hitting in the swamp.'], eelspark: [1.1, .7, .6, 1.6, 'Crackles off bolt after bolt.'],
  glimmerfly: [1.1, 1, .8, 1.1, 'Even all round: a steady glow.'], skimwing: [1, .7, .6, 1.7, 'Darts in and out faster than anything.'],
  murkheron: [1.5, .8, .7, 1, 'Each shadow feather lands hard.'], bogwhisk: [1.2, 1, .8, 1, 'Cheerful and dependable, with a strong swirl.'],
};
const monGrow = sp => { const g = MON_GROW[sp]; if (g) return { pow: g[0], vit: g[1], def: g[2], spd: g[3] }; const P = SPECIES[sp] || SPECIES.emberkin; return MON_ROLE_GROW[P.role] || MON_ROLE_GROW.melee; };
const monNote = sp => (MON_GROW[sp] || [])[4] || '';
// a stat of any Bloombeast record (the partner, the party, the herd): its species' start and growth, plus the points spent on it
// Potential (11 Dec 2026, the developer: "a version of ivs ... like Pokemon where each monster we catch can have its own potential"): every
// Bloombeast has 0-5 stars in each stat (c.pot, new field on every record), rolled when it joins; 0 stars grows that stat at 0.8 of its
// species' rate, 5 stars at 1.2 (2.5 stars, the average, is the rate it always had). An older one gets its stars once, from its id, so
// they never change. Eggs hatch with at least 2 stars in every stat. Starting values, the developer's to tune.
const POT_MAX = 5, POT_STEP = .08, POT_STATS = ['pow', 'vit', 'def', 'spd'];
const potRoll = (rng = Math.random, min = 0) => { const o = {}; for (const k of POT_STATS) o[k] = Math.max(min, Math.min(POT_MAX, Math.floor((rng() + rng()) * 3))); return o; };
function monPot(c) { if (!c.pot) c.pot = potRoll(mulberry(((c.id || 1) * 9973 + POT_STATS.length) >>> 0)); return c.pot; }
const potSum = c => POT_STATS.reduce((a, k) => a + (monPot(c)[k] || 0), 0);
const potWord = c => { const n = potSum(c); return n >= 19 ? 'Perfect' : n >= 15 ? 'Outstanding' : n >= 11 ? 'Great' : n >= 7 ? 'Good' : 'Modest'; };
const monStatOf = (c, k) => { const g = monGrow(c.sp || 'emberkin')[k], p = monPot(c)[k]; return Math.round(MON_BASE[k] * g) + ((c.st || {})[k] || 0) + Math.floor((c.lv - 1) * g * (1 + POT_STEP * (p - 2.5))); };
const potHtml = c => `<div class="jgrow"><small><b>${potWord(c)}</b> potential (${potSum(c)} of ${POT_MAX * 4} stars)</small><span class="pots">${POT_STATS.map(k => `<small>${MON_STATS[k][0]} <span class="pstar">${'★'.repeat(monPot(c)[k])}<i>${'★'.repeat(POT_MAX - monPot(c)[k])}</i></span></small>`).join('')}</span></div>`;
const monMaxOf = c => Math.round(20 + monStatOf(c, 'vit') * 6);
// time between its attacks in ms: Speed now keeps counting at every level (11 Dec 2026; it used to stop at 600 ms by about level 15, which
// would have wasted the fast species' growth). A starting value, the developer's to tune.
const monCd = (role, spd = monStat('spd')) => Math.max(250, 1100 * 45 / (45 + spd));   /* balance check 11 Dec 2026: levels off slowly (the first version, x16/(16+Speed), made every Bloombeast 1.5-2x stronger); tanks now swing at the normal speed */
// how it grows, for the journal: a grade a stat (A fastest) and the species' one line
const monGrade = g => g >= 1.5 ? 'A' : g >= 1.2 ? 'B' : g >= .9 ? 'C' : g >= .6 ? 'D' : 'E';
const monGrowHtml = sp => { const g = monGrow(sp), n = monNote(sp); return `<div class="jgrow"><small>${Object.keys(MON_STATS).map(k => `${MON_STATS[k][0]} <b>${monGrade(g[k])}</b>`).join(' · ')}</small>${n ? `<small class="dim">${n}</small>` : ''}</div>`; };
const WEAPONS = {
  wood_sword: { name: 'Wooden Sword', atk: 6, kind: 'melee', cd: .45, reach: 22, need: { wood: 15 }, desc: 'A sturdy practice sword.' },
  stone_sword: { name: 'Stone Sword', atk: 12, kind: 'melee', cd: .5, reach: 22, need: { stone: 20, wood: 5 }, desc: 'A heavy blade of sharpened stone.' },
  slingshot: { name: 'Slingshot', atk: 9, kind: 'ranged', cd: .7, need: { wood: 8, fiber: 6 }, desc: 'Fires pebbles at range.' },
  oak_staff: { name: 'Oak Staff', atk: 11, kind: 'magic', cd: 1, need: { wood: 20, fiber: 10 }, desc: 'Casts a slow bolt that bursts on everything nearby.' },
  wooden_club: { name: 'Wooden Club', atk: 10, kind: 'melee', cd: .75, reach: 22, need: { wood: 25 }, desc: 'Slow, but it thumps.' },
  dagger: { name: 'Copper Dagger', atk: 8, kind: 'melee', cd: .3, reach: 18, need: { copper_bar: 1, wood: 3 }, desc: 'Short and very quick.' },
  spear: { name: 'Copper Spear', atk: 12, kind: 'melee', cd: .6, reach: 30, need: { wood: 15, stone: 10, copper_bar: 1 }, desc: 'Reaches further than a sword.' },
  copper_sword: { name: 'Copper Sword', atk: 16, kind: 'melee', cd: .5, reach: 22, need: { copper_bar: 3, wood: 5 }, desc: 'A bright copper blade.' },
  iron_sword: { name: 'Iron Sword', atk: 22, kind: 'melee', cd: .5, reach: 22, need: { iron_bar: 3, wood: 5 }, desc: 'A proper sword.' },
  hammer: { name: 'War Hammer', atk: 27, kind: 'melee', cd: 1, reach: 24, need: { iron_bar: 2, wood: 10, stone: 20 }, desc: 'Very slow, very heavy.' },
  golden_sword: { name: 'Golden Sword', atk: 32, kind: 'melee', cd: .45, reach: 22, need: { gold_bar: 3, crystal: 1 }, desc: 'Light, sharp and shining.' },
  bow: { name: 'Bow', atk: 15, kind: 'ranged', cd: .8, need: { wood: 20, fiber: 15 }, desc: 'Fires arrows at range.' },
  iron_slingshot: { name: 'Iron Slingshot', atk: 19, kind: 'ranged', cd: .6, need: { iron_bar: 2, fiber: 6 }, desc: 'A stronger slingshot.' },
  crystal_staff: { name: 'Crystal Staff', atk: 21, kind: 'magic', cd: .95, need: { crystal: 3, wood: 10 }, fx: 'spark_zap', desc: 'Its bolts burst into sparks.' },
  ember_staff: { name: 'Ember Staff', atk: 26, kind: 'magic', cd: .95, need: { crystal: 2, copper_bar: 2, wood: 10 }, fx: 'fire_claw', desc: 'Its bolts burst into flame.' },
  // every kind of weapon at every metal tier (7 Dec 2026, the developer: "tools of every tier and armour and weapons as well"): copper, iron
  // and gold each have a sword, dagger, spear, mace or hammer, a ranged weapon and a staff. Starting numbers on the same curve, the developer's to tune.
  copper_mace: { name: 'Copper Mace', atk: 15, kind: 'melee', cd: .75, reach: 22, need: { copper_bar: 3, wood: 10 }, desc: 'A copper head on a stout handle.' },
  copper_bow: { name: 'Copper Bow', atk: 19, kind: 'ranged', cd: .8, need: { copper_bar: 2, wood: 15, fiber: 10 }, desc: 'A bow with copper-capped limbs.' },
  copper_staff: { name: 'Copper Staff', atk: 16, kind: 'magic', cd: 1, need: { copper_bar: 2, wood: 15 }, desc: 'A staff bound in copper.' },
  iron_dagger: { name: 'Iron Dagger', atk: 12, kind: 'melee', cd: .3, reach: 18, need: { iron_bar: 2, wood: 3 }, desc: 'Short, quick and iron.' },
  iron_spear: { name: 'Iron Spear', atk: 18, kind: 'melee', cd: .6, reach: 30, need: { iron_bar: 2, wood: 15 }, desc: 'An iron-tipped spear.' },
  gold_dagger: { name: 'Golden Dagger', atk: 17, kind: 'melee', cd: .3, reach: 18, need: { gold_bar: 2, crystal: 1 }, desc: 'A gleaming dagger.' },
  gold_spear: { name: 'Golden Spear', atk: 26, kind: 'melee', cd: .6, reach: 30, need: { gold_bar: 2, crystal: 1, wood: 15 }, desc: 'A golden spear.' },
  gold_hammer: { name: 'Golden Hammer', atk: 39, kind: 'melee', cd: 1, reach: 24, need: { gold_bar: 3, crystal: 1, wood: 10 }, desc: 'Heavy gold.' },
  gold_bow: { name: 'Golden Bow', atk: 28, kind: 'ranged', cd: .75, need: { gold_bar: 2, crystal: 1, wood: 15 }, desc: 'A golden bow.' },
  sun_staff: { name: 'Sunstone Staff', atk: 31, kind: 'magic', cd: .95, need: { gold_bar: 2, crystal: 3, wood: 10 }, fx: 'spark_zap', desc: 'Crowned with a sunstone.' },
};
const ARMOUR = {
  straw_hat: { name: 'Straw Hat', slot: 'head', def: 1, need: { fiber: 10 }, desc: 'Better than nothing.' },
  stone_helm: { name: 'Stone Helm', slot: 'head', def: 3, need: { stone: 25 }, desc: 'Heavy, but it works.' },
  fiber_tunic: { name: 'Fiber Tunic', slot: 'body', def: 2, need: { fiber: 20 }, desc: 'A woven tunic.' },
  bark_armour: { name: 'Bark Armour', slot: 'body', def: 4, need: { wood: 30, fiber: 10 }, desc: 'Plates of hardened bark.' },
  fiber_boots: { name: 'Fiber Boots', slot: 'feet', def: 1, agi: 1, need: { fiber: 12 }, desc: 'Light boots. +1 Dexterity.' },
  leather_cap: { name: 'Leather Cap', slot: 'head', def: 2, need: { wool: 1, fiber: 10 }, desc: 'A snug cap.' },
  iron_helm: { name: 'Iron Helm', slot: 'head', def: 5, need: { iron_bar: 4 }, desc: 'Solid iron.' },
  flower_crown: { name: 'Flower Crown', slot: 'head', def: 0, vit: 2, need: { daffodil: 2, dandelion: 2, fiber: 5 }, desc: 'Pretty, and somehow healthy. +2 Vitality.' },
  leather_vest: { name: 'Leather Vest', slot: 'body', def: 3, need: { wool: 2, fiber: 10 }, desc: 'Tough and light.' },
  wool_cloak: { name: 'Wool Cloak', slot: 'body', def: 2, agi: 2, need: { cloth: 1 }, desc: 'Warm and easy to move in. +2 Dexterity.' },
  iron_chestplate: { name: 'Iron Chestplate', slot: 'body', def: 7, need: { iron_bar: 6 }, desc: 'Heavy iron plate.' },
  leather_boots: { name: 'Leather Boots', slot: 'feet', def: 2, agi: 1, need: { wool: 1, fiber: 10 }, desc: 'Good boots. +1 Dexterity.' },
  iron_boots: { name: 'Iron Boots', slot: 'feet', def: 3, need: { iron_bar: 3 }, desc: 'Clank, clank.' },
  // leggings (6 Dec 2026, the developer: "No leg armour"): one a tier, beside the boots; numbers are starting proposals for the developer's yes
  fiber_leggings: { name: 'Fiber Leggings', slot: 'legs', def: 1, need: { fiber: 15 }, desc: 'Woven leggings.' },
  leather_leggings: { name: 'Leather Leggings', slot: 'legs', def: 2, need: { wool: 1, fiber: 12 }, desc: 'Soft and hard-wearing.' },
  bark_greaves: { name: 'Bark Greaves', slot: 'legs', def: 3, need: { wood: 25, fiber: 8 }, desc: 'Bark plates strapped over the shins.' },
  iron_greaves: { name: 'Iron Greaves', slot: 'legs', def: 5, need: { iron_bar: 5 }, desc: 'Iron from hip to ankle.' },
  wooden_shield: { name: 'Wooden Shield', slot: 'hand', def: 3, need: { wood: 25 }, desc: 'Carried in your other hand.' },
  // the farm's gear (farm-tie-in, 8 Dec 2026: wool and cloth make armour, Ironbark makes gear; starting values, the developer's to tune)
  padded_cap: { name: 'Padded Cap', slot: 'head', def: 3, vit: 1, need: { yarn: 1, wool: 1 }, desc: 'Quilted wool from your own flock. +1 Vitality.' },
  padded_jacket: { name: 'Padded Jacket', slot: 'body', def: 4, vit: 2, need: { cloth: 1, wool: 2 }, desc: 'Layers of farm cloth, warm and tough. +2 Vitality.' },
  padded_trousers: { name: 'Padded Trousers', slot: 'legs', def: 3, vit: 1, need: { yarn: 1, wool: 2 }, desc: 'Quilted and comfortable. +1 Vitality.' },
  ironbark_shield: { name: 'Ironbark Shield', slot: 'hand', def: 6, need: { ironbark_log: 12, fiber: 10 }, desc: 'A round of Ironbark, light and very hard. Carried in your other hand.' },
  // a full copper and gold set, and metal shields (7 Dec 2026, the developer's ask; starting numbers between the tiers either side)
  copper_helm: { name: 'Copper Helm', slot: 'head', def: 4, need: { copper_bar: 3 }, desc: 'A bright copper helm.' },
  copper_chestplate: { name: 'Copper Chestplate', slot: 'body', def: 5, need: { copper_bar: 5 }, desc: 'Copper plate, lighter than iron.' },
  copper_boots: { name: 'Copper Boots', slot: 'feet', def: 2, agi: 2, need: { copper_bar: 2 }, desc: 'Light copper boots. +2 Dexterity.' },
  copper_greaves: { name: 'Copper Greaves', slot: 'legs', def: 4, need: { copper_bar: 4 }, desc: 'Copper from knee to ankle.' },
  copper_shield: { name: 'Copper Shield', slot: 'hand', def: 5, need: { copper_bar: 3, wood: 10 }, desc: 'Carried in your other hand.' },
  iron_shield: { name: 'Iron Shield', slot: 'hand', def: 7, need: { iron_bar: 4, wood: 10 }, desc: 'Carried in your other hand.' },
  gold_helm: { name: 'Golden Helm', slot: 'head', def: 7, need: { gold_bar: 3, crystal: 1 }, desc: 'A shining golden helm.' },
  gold_chestplate: { name: 'Golden Chestplate', slot: 'body', def: 10, need: { gold_bar: 5, crystal: 1 }, desc: 'Gold plate set with a crystal.' },
  gold_boots: { name: 'Golden Boots', slot: 'feet', def: 5, agi: 1, need: { gold_bar: 2, crystal: 1 }, desc: 'Golden boots. +1 Dexterity.' },
  gold_greaves: { name: 'Golden Greaves', slot: 'legs', def: 7, need: { gold_bar: 4, crystal: 1 }, desc: 'Gold from hip to ankle.' },
  gold_shield: { name: 'Golden Shield', slot: 'hand', def: 10, need: { gold_bar: 3, crystal: 1, wood: 10 }, desc: 'Carried in your other hand.' },
  lucky_charm: { name: 'Lucky Charm', slot: 'charm', def: 0, agi: 3, need: { wild_feather: 1, amber: 1 }, desc: '+3 Agility.' },
  ember_amulet: { name: 'Ember Amulet', slot: 'charm', def: 0, str: 3, need: { amber: 1, copper_bar: 2 }, desc: '+3 Strength.' },
  leaf_ring: { name: 'Leaf Ring', slot: 'ring', def: 1, vit: 2, need: { copper_bar: 1, hazelnut: 2 }, desc: '+2 Vitality.' },
};
// ---- how each weapon plays (4 Dec 2026). Attack numbers and speeds are unchanged; these add the feel.
// melee style: sweep (swords: everything in an arc), stab (dagger: quick, more critical hits), thrust (spear: a long line that
// goes through everything on it), smash (club: knocks foes back and dazes them), slam (hammer: a shockwave all round where it lands).
// ranged: proj pebble/iron/arrow, splash (hurts foes beside the one hit, at half strength), pierce (how many more foes it flies on through).
// magic: proj leaf/shard/fire, splash (full strength to all in it), chain (jumps to this many more foes), burn (keeps burning after).
const WSTYLE = {
  wood_sword: { style: 'sweep' }, stone_sword: { style: 'sweep', kb: 1 }, copper_sword: { style: 'sweep' }, iron_sword: { style: 'sweep' }, golden_sword: { style: 'sweep', crit: .1 },
  dagger: { style: 'stab', crit: .25 }, spear: { style: 'thrust' }, wooden_club: { style: 'smash', kb: 3, daze: .6 }, hammer: { style: 'slam', kb: 2, daze: .9 },
  slingshot: { proj: 'pebble', splash: 14 }, iron_slingshot: { proj: 'iron', splash: 18, pspd: 230, kb: 2 }, bow: { proj: 'arrow', pierce: 2, pspd: 270, range: 1.9 },
  oak_staff: { proj: 'leaf', splash: 22, fx: 'leaf_whirl' }, crystal_staff: { proj: 'shard', splash: 0, chain: 2, pspd: 170 }, ember_staff: { proj: 'fire', splash: 26, burn: 3 },
  copper_mace: { style: 'smash', kb: 3, daze: .6 }, copper_bow: { proj: 'arrow', pierce: 2, pspd: 270, range: 1.9 }, copper_staff: { proj: 'leaf', splash: 24, fx: 'leaf_whirl' },
  iron_dagger: { style: 'stab', crit: .25 }, iron_spear: { style: 'thrust' }, gold_dagger: { style: 'stab', crit: .3 }, gold_spear: { style: 'thrust', crit: .1 },
  gold_hammer: { style: 'slam', kb: 2, daze: .9 }, gold_bow: { proj: 'arrow', pierce: 3, pspd: 290, range: 2 }, sun_staff: { proj: 'shard', splash: 0, chain: 3, pspd: 190 } };
const WTRAIT = { wood_sword: 'Sweeps everything in front of you.', stone_sword: 'Sweeps in front of you and shoves foes back.', copper_sword: 'Sweeps everything in front of you.', iron_sword: 'Sweeps everything in front of you.', golden_sword: 'Sweeps in front of you, with more critical hits.',
  dagger: 'Very fast, short reach, many critical hits.', spear: 'A long thrust that goes through every foe in its line.', wooden_club: 'Slow. Knocks foes back and dazes them.', hammer: 'Very slow. Slams the ground: a shockwave hits and dazes everything round it.',
  slingshot: 'Pebbles burst a little: foes beside the one you hit are hurt too.', iron_slingshot: 'Heavy iron shot: a bigger burst that knocks foes back.', bow: 'Fast arrows fly a long way and go through up to three foes.',
  oak_staff: 'A slow bolt that bursts over everything near it.', crystal_staff: 'A quick shard: lightning jumps from the foe it hits to two more.', ember_staff: 'A fireball with a wide burst that leaves foes burning.',
  copper_mace: 'Slow. Knocks foes back and dazes them.', copper_bow: 'Arrows fly a long way and go through up to three foes.', copper_staff: 'A slow bolt that bursts over everything near it.',
  iron_dagger: 'Very fast, short reach, many critical hits.', iron_spear: 'A long thrust that goes through every foe in its line.', gold_dagger: 'Very fast, short reach, even more critical hits.',
  gold_spear: 'A long thrust through every foe in its line, with more critical hits.', gold_hammer: 'Very slow. Slams the ground: a shockwave hits and dazes everything round it.',
  gold_bow: 'Fast arrows fly very far and go through up to four foes.', sun_staff: 'A quick shard: lightning jumps from the foe it hits to three more.' };
for (const [id, t] of Object.entries(WSTYLE)) if (WEAPONS[id]) { Object.assign(WEAPONS[id], t); WEAPONS[id].desc = WTRAIT[id]; }
for (const id of ['wooden_club', 'hammer', 'copper_mace', 'gold_hammer']) WEAPONS[id].anim = 'hammer';
for (const id of ['spear', 'iron_spear', 'gold_spear']) WEAPONS[id].anim = 'spear'; for (const id of ['bow', 'copper_bow', 'gold_bow']) WEAPONS[id].anim = 'bow';
// ---------- the gear catalogue (8 Dec 2026, the developer: "I want more weapons though and armour a lot more"; asked: elemental gear,
// armour for each way of fighting, new weapon types, and the later metals in the game but hidden) ----------
// Every metal tier has every weapon type (GEAR_W) and three armour lines: heavy plate (+Strength), light leather (+Dexterity) and robes
// (+Intelligence). Steel, mithril, adamantite and rootsteel are in the game but stay off Bram's anvil until his smithy reaches tier 4-7
// (recipe `st`; Abel's building work stops at 3 for now), and their bars come from nowhere yet (the developer: "don't reveal them until we
// upgrade the blacksmith and don't add any material until later runs"). Elemental gear (GEAR_EL) is gold tier and needs a Common Runestone:
// its weapons strike half again as their element (`el`, `elp`, `ech`; they take no Runestone), its armour takes less from that element (`res`).
// Pieces already in the game keep their numbers (heavy plate gains its Strength); every number here is a starting value, the developer's to tune.
const GEAR_T = [
  { id: 'copper', n: 'Copper', bar: 'copper_bar', sw: 16, b: 1, rank: 1 }, { id: 'iron', n: 'Iron', bar: 'iron_bar', sw: 22, b: 1, rank: 2 },
  { id: 'gold', n: 'Golden', bar: 'gold_bar', sw: 32, b: 2, rank: 3, add: { crystal: 1 } },
  { id: 'steel', n: 'Steel', bar: 'steel_bar', sw: 43, b: 2, rank: 4, st: 4 }, { id: 'mithril', n: 'Mithril', bar: 'mithril_bar', sw: 56, b: 3, rank: 5, st: 5 },
  { id: 'adamantite', n: 'Adamantite', bar: 'adamantite_bar', sw: 73, b: 3, rank: 6, st: 6 }, { id: 'rootsteel', n: 'Rootsteel', bar: 'rootsteel_bar', sw: 95, b: 4, rank: 7, st: 7 }];
const GEAR_BARS = { steel_bar: ['Steel Bar', 250], mithril_bar: ['Mithril Bar', 420], adamantite_bar: ['Adamantite Bar', 700], rootsteel_bar: ['Rootsteel Bar', 1100] };
for (const [id, [name, sell]] of Object.entries(GEAR_BARS)) ITEMS[id] = { name, sell, icon: 'i_' + id, desc: 'Worked at a master smithy.' };
// weapon types: m = attack against the tier's sword, then how it plays (as in WSTYLE), what it costs (bars, then extras) and what it says
const GEAR_W = {
  sword: { n: 'Sword', m: 1, kind: 'melee', cd: .5, reach: 22, style: 'sweep', bars: 3, x: { wood: 5 }, t: 'Sweeps everything in front of you.' },
  dagger: { n: 'Dagger', m: .53, kind: 'melee', cd: .3, reach: 18, style: 'stab', crit: .25, bars: 2, x: { wood: 3 }, t: 'Very fast, short reach, many critical hits.' },
  spear: { n: 'Spear', m: .81, kind: 'melee', cd: .6, reach: 30, style: 'thrust', anim: 'spear', bars: 2, x: { wood: 15 }, t: 'A long thrust that goes through every foe in its line.' },
  hammer: { n: 'Hammer', m: 1.22, kind: 'melee', cd: 1, reach: 24, style: 'slam', kb: 2, daze: .9, anim: 'hammer', bars: 3, x: { wood: 10 }, t: 'Very slow. Slams the ground: a shockwave hits and dazes everything round it.' },
  battleaxe: { n: 'Battle Axe', m: 1.1, kind: 'melee', cd: .8, reach: 26, style: 'sweep', kb: 2, bars: 4, x: { wood: 10 }, t: 'A heavy two-handed sweep that shoves everything in front of you back.' },
  bow: { n: 'Bow', m: .88, kind: 'ranged', cd: .78, proj: 'arrow', pierce: 3, pspd: 290, range: 2, anim: 'bow', bars: 2, x: { wood: 15, fiber: 10 }, t: 'Fast arrows fly very far and go through up to four foes.' },
  crossbow: { n: 'Crossbow', m: 1.25, kind: 'ranged', cd: 1.15, proj: 'arrow', pierce: 4, pspd: 380, range: 2.3, kb: 2, anim: 'bow', bars: 3, x: { wood: 10, fiber: 10 }, t: 'Slow to reload. Heavy bolts fly straight through up to five foes and knock them back.' },
  staff: { n: 'Staff', m: .97, kind: 'magic', cd: .95, proj: 'shard', splash: 0, chain: 2, pspd: 180, bars: 2, x: { crystal: 1, wood: 10 }, t: 'A quick shard: lightning jumps from the foe it hits to two more.' },
  wand: { n: 'Wand', m: .55, kind: 'magic', cd: .45, proj: 'shard', splash: 0, pspd: 260, anim: 'wand', bars: 2, x: { wood: 5 }, t: 'Small, quick bolts, one after another.' },
  // six more kinds (8 Dec 2026, the developer: all six in; balance check the same day, the developer's "Balance everything": greatsword m 1.3 -> 1.6,
  // katana cd .42 -> .5, rapier m .75 -> .6 and cd .32 -> .35, so none out-damages the sword by much or falls far behind it; plan "Beneath the Bloom: New Gear and Where It Comes From"). Bram only makes them once
  // they're learned (`learn`): by weapon mastery (MAST_LEARN) or a blueprint. Numbers are starting values, the developer's to tune.
  greatsword: { n: 'Greatsword', m: 1.6, kind: 'melee', cd: .85, reach: 30, style: 'sweep', kb: 3, bars: 4, x: { wood: 10 }, learn: 'greatsword', t: 'A slow, very wide sweep that shoves everything back.' },
  katana: { n: 'Katana', m: 1, kind: 'melee', cd: .5, reach: 24, style: 'sweep', chainCrit: 1, bars: 3, x: { wood: 5 }, learn: 'katana', t: 'A fast sweep. The third blow of a chain is always a critical hit.' },
  rapier: { n: 'Rapier', m: .6, kind: 'melee', cd: .35, reach: 30, style: 'thrust', crit: .3, anim: 'spear', bars: 2, x: { wood: 3 }, learn: 'rapier', t: 'A long, quick thrust with many critical hits.' },
  halberd: { n: 'Halberd', m: 1.05, kind: 'melee', cd: .75, reach: 32, style: 'sweep', kb: 2, anim: 'spear', bars: 3, x: { wood: 15 }, learn: 'halberd', t: 'A wide sweep at the end of a long haft.' },
  trident: { n: 'Trident', m: .9, kind: 'melee', cd: .6, reach: 30, style: 'thrust', pull: 1, anim: 'spear', bars: 3, x: { wood: 15 }, learn: 'trident', t: 'A thrust through every foe in its line that drags them a step closer.' },
  scythe: { n: 'Scythe', m: 1.05, kind: 'melee', cd: .7, reach: 28, style: 'sweep', bleed: .25, bars: 3, x: { wood: 10 }, learn: 'scythe', t: 'A wide sweep that can leave foes bleeding.' } };
const GEAR_HAVE = { copper: { dagger: 'dagger', spear: 'spear', hammer: 'copper_mace' }, iron: { hammer: 'hammer', bow: 'iron_slingshot', staff: 'crystal_staff' }, gold: { sword: 'golden_sword', staff: 'sun_staff' } };
// armour: [piece, slot, name, bars] for each line; HEAVY_DEF by tier is head, body, legs, feet, hand. Light pieces have 0.6 of the plate's
// defence and +1 more of their attribute, robes 0.35 and +2 more, so each line pays for its attribute with defence.
const HEAVY_DEF = { copper: [4, 5, 4, 2, 5], iron: [5, 7, 5, 3, 7], gold: [7, 10, 7, 5, 10], steel: [9, 13, 9, 6, 13], mithril: [12, 17, 12, 8, 17], adamantite: [15, 22, 15, 10, 22], rootsteel: [20, 29, 20, 13, 29] };
const GEAR_A = {
  heavy: { st: 'str', more: 0, df: 1, pc: [['helm', 'head', 'Helm', 3], ['chestplate', 'body', 'Chestplate', 5], ['greaves', 'legs', 'Greaves', 4], ['boots', 'feet', 'Boots', 2], ['shield', 'hand', 'Shield', 3]] },
  light: { st: 'dex', more: 1, df: .6, names: ['Hunter', 'Ranger', 'Pathfinder', 'Stalker', 'Windrunner', 'Nightstalker', 'Rootwarden'], x: { wool: 1 },
    pc: [['hood', 'head', 'Hood', 1], ['jerkin', 'body', 'Jerkin', 2], ['trousers', 'legs', 'Trousers', 1], ['boots', 'feet', 'Boots', 1]] },
  robe: { st: 'int', more: 2, df: .35, names: ['Apprentice', 'Scholar', 'Magus', 'Sage', 'Starweaver', 'Archmage', 'Rootmage'], x: { yarn: 1 },
    pc: [['hat', 'head', 'Hat', 1], ['robe', 'body', 'Robe', 1], ['breeches', 'legs', 'Breeches', 1], ['slippers', 'feet', 'Slippers', 1]] } };
const ST_NAME = { str: 'Strength', dex: 'Dexterity', int: 'Intelligence' };
const GEAR_ST = {}, GEAR_ORD = {};   // a recipe's smithy tier (hidden below it) and its place on the anvil
for (const [ti, T] of GEAR_T.entries()) {
  const extra = T.add || {}, need = (bars, x) => ({ [T.bar]: bars, ...x, ...extra });
  for (const [wi, [k, G]] of Object.entries(GEAR_W).entries()) {
    const id = (GEAR_HAVE[T.id] || {})[k] || `${T.id}_${k}`; GEAR_ORD[id] = T.rank * 100 + wi; if (T.st) GEAR_ST[id] = T.st;
    if (WEAPONS[id]) continue;
    const { n, m, bars, x, t, ...play } = G;
    WEAPONS[id] = { name: `${T.n} ${n}`, atk: Math.round(T.sw * m), need: need(bars, x), ...play, desc: t };
  }
  for (const [li, [line, L]] of Object.entries(GEAR_A).entries()) L.pc.forEach(([pc, slot, pn, bars], pi) => {
    if (line !== 'heavy' && slot === 'hand') return;
    const id = line === 'heavy' ? `${T.id}_${pc}` : `${L.names[ti].toLowerCase()}_${pc}`, si = ['head', 'body', 'legs', 'feet', 'hand'].indexOf(slot);
    GEAR_ORD[id] = T.rank * 100 + li * 10 + pi; if (T.st) GEAR_ST[id] = T.st;
    const bonus = slot === 'hand' ? 0 : T.b + L.more;
    if (ARMOUR[id]) { if (bonus && line === 'heavy' && !ARMOUR[id].str) { ARMOUR[id].str = bonus; ARMOUR[id].desc += ` +${bonus} Strength.`; } return; }
    ARMOUR[id] = { name: line === 'heavy' ? `${T.n} ${pn}` : `${L.names[ti]}'s ${pn}`, slot, def: Math.max(1, Math.round(HEAVY_DEF[T.id][si] * L.df)), ...(bonus ? { [L.st]: bonus } : {}),
      need: need(bars, line === 'heavy' ? (slot === 'hand' ? { wood: 10 } : {}) : Object.fromEntries(Object.entries(L.x).map(([k, v]) => [k, v * Math.max(1, bars)]))),
      desc: `${{ heavy: 'Heavy plate.', light: 'Light leather, easy to move in.', robe: 'Soft robes that sharpen the mind.' }[line]}${bonus ? ` +${bonus} ${ST_NAME[L.st]}.` : ''}` };
  });
}
// elemental gear: the pack's fire, ice, nature and shadow sets
const GEAR_EL = {
  Ember: { w: { sword: 'Flameblade', spear: 'Cinder Spear', bow: 'Blaze Bow', staff: 'Inferno Staff', battleaxe: 'Magma Axe' }, a: 'Emberguard', st: 'A fireball with a wide burst that leaves foes burning.', proj: { proj: 'fire', splash: 26, burn: 3 } },
  Frost: { w: { sword: 'Frostbrand', spear: 'Icicle Spear', bow: 'Rime Bow', staff: 'Glacier Staff', battleaxe: 'Frostcleaver' }, a: 'Frostguard', st: 'A quick ice shard that jumps from the foe it hits to two more.', proj: { proj: 'shard', splash: 0, chain: 2, pspd: 180 } },
  Leaf: { w: { sword: 'Thornblade', spear: 'Bramble Spear', bow: 'Verdant Bow', staff: 'Bloom Staff', battleaxe: 'Rootcleaver' }, a: 'Leafguard', st: 'A slow bolt of leaves that bursts over everything near it.', proj: { proj: 'leaf', splash: 26, fx: 'leaf_whirl' } },
  Shade: { w: { sword: 'Duskblade', spear: 'Shadow Spear', bow: 'Gloom Bow', staff: 'Void Staff', battleaxe: 'Nightcleaver' }, a: 'Shadeguard', st: 'A quick shadow shard that jumps from the foe it hits to two more.', proj: { proj: 'shard', splash: 0, chain: 2, pspd: 180 } } };
const EL_ARM = [['helm', 'head', 'Helm', 2], ['chestplate', 'body', 'Chestplate', 3], ['greaves', 'legs', 'Greaves', 2], ['boots', 'feet', 'Boots', 1]], EL_RES = .1;
for (const [ei, [El, E]] of Object.entries(GEAR_EL).entries()) {
  const rune = runeId(El, 0), stn = STATUS[EL.status[El]].name;
  for (const [wi, [k, nm]] of Object.entries(E.w).entries()) {
    const id = `elm_${El.toLowerCase()}_${k}`, { n, m, bars, x, t, ...play } = GEAR_W[k]; GEAR_ORD[id] = 380 + ei * 20 + wi;
    WEAPONS[id] = { name: nm, atk: Math.round(32 * m * .9), need: { gold_bar: 2, crystal: 2, [rune]: 1 }, ...play, ...(k === 'staff' ? E.proj : {}), el: El, elp: .5, ech: .2, learn: 'el_' + k,
      desc: `${k === 'staff' ? E.st : t} Half again of each blow strikes as ${El}, and can leave ${stn}. Takes no Runestone.` };
  }
  EL_ARM.forEach(([pc, slot, pn, bars], pi) => { const id = `elm_${El.toLowerCase()}_${pc}`; GEAR_ORD[id] = 380 + ei * 20 + 10 + pi;
    ARMOUR[id] = { name: `${E.a} ${pn}`, slot, def: HEAVY_DEF.iron[pi], res: El, need: { gold_bar: bars, crystal: 1, [rune]: 1 }, desc: `Takes ${EL_RES * 100}% less from ${El} foes.` }; });
}
// how much of a blow from a foe of element el you take: each worn piece that resists it takes off EL_RES
const armRes = el => !el ? 1 : Math.max(.4, 1 - EL_RES * Object.values(S.equip || {}).filter(id => id && ARMOUR[id] && ARMOUR[id].res === el).length);
WEAPONS.ironbark_bow = { ...WEAPONS.copper_bow, name: 'Ironbark Bow', atk: 22, need: { ironbark_log: 8, fiber: 12 }, desc: 'Ironbark bends and never breaks. Fast arrows fly far and go through up to four foes.' };
WEAPONS.ironbark_staff = { ...WEAPONS.copper_staff, name: 'Ironbark Staff', atk: 19, need: { ironbark_log: 6, glowroot: 2 }, desc: 'Glowroot sap set in Ironbark: a quick shard that jumps from the foe it hits to two more.' };
for (const id of ['ironbark_bow', 'ironbark_staff']) { delete WEAPONS[id].learn; delete WEAPONS[id].st; }
// Mirewillow gear (the loot plan, 10 Dec 2026): between iron and gold, as Ironbark's is between copper and iron. Starting values, the developer's to tune.
WEAPONS.mirewillow_bow = { ...WEAPONS.copper_bow, name: 'Mirewillow Bow', atk: 24, pierce: 4, need: { mirewillow_log: 8, bog_reed: 6, iron_bar: 1 }, desc: 'Springy swamp willow: fast arrows that go through up to four foes.' };
WEAPONS.mirewillow_staff = { ...WEAPONS.copper_staff, name: 'Mirewillow Staff', atk: 25, proj: 'shard', splash: 0, chain: 3, pspd: 180, need: { mirewillow_log: 6, marshlily: 2 }, desc: 'Marshlily sap set in willow: a quick shard that jumps from the foe it hits to three more.' };
for (const id of ['mirewillow_bow', 'mirewillow_staff']) { delete WEAPONS[id].learn; delete WEAPONS[id].st; }
ARMOUR.mirewillow_shield = { name: 'Mirewillow Shield', slot: 'hand', def: 8, need: { mirewillow_log: 12, iron_bar: 2 }, desc: 'Willow staves bent round an iron rim. Carried in your other hand.' };
for (const [id, Wp] of Object.entries(WEAPONS)) { ITEMS[id] = { name: Wp.name, icon: 'i_' + id, weapon: 1, tool: 1, stack: 1, desc: `${Wp.desc} Attack ${Wp.atk}. Hold it and press USE.` }; RECIPES.push({ out: id, n: 1, need: Wp.need, ...(GEAR_ST[id] ? { st: GEAR_ST[id] } : {}), ...(Wp.learn ? { learn: Wp.learn } : {}) }); }
for (const [id, Ar] of Object.entries(ARMOUR)) { ITEMS[id] = { name: Ar.name, icon: 'i_' + id, armour: Ar.slot, stack: 1, desc: `${Ar.desc} Defence +${Ar.def}. Wear it from your inventory or your page.` }; RECIPES.push({ out: id, n: 1, need: Ar.need, ...(GEAR_ST[id] ? { st: GEAR_ST[id] } : {}) }); }
// stand-in icons for the farm's gear until drawn ones come (the nearest piece's own picture)
for (const [id, ic] of [['ironbark_bow', 'i_bow'], ['ironbark_staff', 'i_oak_staff'], ['ironbark_shield', 'i_wooden_shield'], ['padded_cap', 'i_hunter_hood'], ['padded_jacket', 'i_hunter_jerkin'], ['padded_trousers', 'i_hunter_trousers']]) if (ITEMS[id] && !ASSETS['i_' + id]) ITEMS[id].icon = ic;
CRAFT_TABS.push(['Weapons', Object.keys(WEAPONS)], ['Armour', Object.keys(ARMOUR)]);   /* two tabs since 8 Dec 2026 (was 'Weapons & armour') */
// Decent gear is made at Bram's smithy, not in your journal (the developer, 5 Dec 2026: "Only make simple items be craftable in our crafting
// menu we should have to go here to craft anything decent"). A recipe that needs a bar or a crystal is smith-only, apart from the two
// copper pieces Bram's own lesson has you make before he has a smithy (SMITH_FREE).
// tool tiers (7 Dec 2026, the developer: "tools of every tier"): each of the five tools comes in copper, iron and gold, made at Bram's smithy
// from the one a tier below (which goes into it and whose hotbar place it takes). By tier (0 = the one you start with): axes and pickaxes hit
// harder (TOOL_POW) and tire you less (TOOL_EN); hoes, cans and scythes work an area in front of you (AREA: [across, ahead] from the tile you
// face); cans hold more (CAN_CAP). On a run the best axe and pickaxe you carry count. Starting numbers, the developer's to tune.
const TOOL_KIND = { axe: 'Axe', pickaxe: 'Pickaxe', hoe: 'Hoe', can: 'Watering Can', scythe: 'Scythe' }, TOOL_TIER = ['', 'Copper', 'Iron', 'Golden', 'Steel', 'Mithril', 'Adamantite', 'Rootsteel'], TIER_ID = ['', 'copper', 'iron', 'gold', 'steel', 'mithril', 'adamantite', 'rootsteel'];
const TOOL_POW = [1, 2, 3, 4, 5, 6, 7, 8], TOOL_EN = [2, 2, 1, 1, 1, 1, 1, 1], CAN_CAP = [40, 60, 90, 140, 200, 270, 350, 450];   /* tiers 4-7 (steel to rootsteel) are hidden until the smithy reaches them */
const box = (w, d) => { const o = []; for (let b = 0; b < d; b++) for (let a = -(w >> 1); a <= w >> 1; a++) o.push([a, b]); return o; };
const AREA = [[[0, 0]], [[0, 0], [0, 1], [0, 2]], box(3, 2), box(3, 3), box(3, 4), box(5, 3), box(5, 4), box(5, 5)];
const TOOL_UP = [null, { copper_bar: 2, wood: 5 }, { iron_bar: 3, wood: 5 }, { gold_bar: 3, crystal: 1 }, { steel_bar: 3, wood: 5 }, { mithril_bar: 3, wood: 5 }, { adamantite_bar: 3, crystal: 1 }, { rootsteel_bar: 3, crystal: 1 }];
const TOOL_AREA_TXT = ['', 'three tiles in a line', 'a patch two deep and three wide', 'a patch three by three', 'a patch three wide and four deep', 'a patch five wide and three deep', 'a patch five wide and four deep', 'a patch five by five'];
const TIMES = t => t === 1 ? 'twice' : `${['', '', 'three', 'four', 'five', 'six', 'seven', 'eight'][t]} times`;
const TOOL_DESC = { axe: t => `Chops trees, stumps and bushes ${TIMES(t)} as hard${t >= 2 ? ', for less energy' : ''}. Cuts Ironbark.`,
  pickaxe: t => `Breaks rocks ${TIMES(t)} as hard${t >= 2 ? ', for less energy' : ''}, and breaks up soil and paths.`,
  hoe: t => `Digs ${TOOL_AREA_TXT[t]} at once.`, can: t => `Waters ${TOOL_AREA_TXT[t]} at once. Holds ${CAN_CAP[t]}; fill it at the pond or the well.`, scythe: t => `Cuts the weeds in ${TOOL_AREA_TXT[t]} at once. Uses no energy.` };
const toolId = (k, t) => t ? TIER_ID[t] + '_' + k : k;
for (const k of Object.keys(TOOL_KIND)) for (let t = 1; t < TOOL_TIER.length; t++) { const id = toolId(k, t); GEAR_ORD[id] = t * 100 + Object.keys(TOOL_KIND).indexOf(k); if (t >= 4) GEAR_ST[id] = t;
  ITEMS[id] = Object.assign(ITEMS[id] || {}, { name: `${TOOL_TIER[t]} ${TOOL_KIND[k]}`, icon: 'i_' + id, tool: 1, as: k, tier: t, desc: TOOL_DESC[k](t) });
  if (!RECIPES.some(r => r.out === id)) RECIPES.push({ out: id, n: 1, need: { [toolId(k, t - 1)]: 1, ...TOOL_UP[t] }, smith: 1, ...(t >= 4 ? { st: t } : {}) }); }
const toolKind = id => ITEMS[id] ? ITEMS[id].as || (TOOL_KIND[id] ? id : null) : null, toolTier = id => (ITEMS[id] && ITEMS[id].tier) || 0;
const toolOk = (id, need) => !!id && toolKind(id) === toolKind(need) && toolTier(id) >= toolTier(need);   /* Ironbark asks for the copper axe or better */
const hasTool = need => S.inv.some(q => q && toolOk(q.id, need));
const bestTier = k => S.inv.reduce((a, q) => q && toolKind(q.id) === k ? Math.max(a, toolTier(q.id)) : a, -1);
const canMax = () => CAN_CAP[Math.max(0, bestTier('can'))];
const SMITH_MATS = ['copper_bar', 'iron_bar', 'gold_bar', 'crystal', ...Object.keys(GEAR_BARS)], SMITH_FREE = ['dagger', 'spear'];
for (const r of RECIPES) if ((WEAPONS[r.out] || ARMOUR[r.out]) && !SMITH_FREE.includes(r.out) && Object.keys(r.need).some(id => SMITH_MATS.includes(id))) r.smith = 1;

// ---------- found gear, guardian gear, blueprints and weapon mastery (8 Dec 2026, the developer's yes to the plan "Beneath the Bloom: New
// Gear and Where It Comes From"; every number a starting value, the developer's to tune) ----------
// Bram makes design 1 of each kind. Designs 2-10 are only found: chests 2-5, elites 6-9, guardians 10 (FOUND_D: each design's name, fixed
// bonus and rarity; the developer chose fixed bonuses). Ids are f<design>_<tier>_<kind>; icons are Shade's designs (CC0) recoloured onto the
// tier's metal by tools/build/gear_packs.py, falling back to the crafted piece's icon when the private pack isn't on the machine.
const FOUND_KINDS = ['sword', 'dagger', 'spear', 'hammer', 'battleaxe', 'bow', 'greatsword', 'katana', 'rapier', 'halberd', 'trident', 'scythe'];
const FOUND_D = { 2: ['Keen', ['keen'], 'uncommon'], 3: ['Heavy', ['heavy'], 'uncommon'], 4: ['Swift', ['swift'], 'rare'], 5: ['Long', ['long'], 'rare'],
  6: ['Brutal', ['keen', 'heavy'], 'rare'], 7: ["Duellist's", ['swift', 'keen'], 'rare'], 8: ['Runed', ['el'], 'epic'], 9: ["Warlord's", ['heavy', 'long'], 'epic'], 10: ['Heirloom', ['keen', 'el'], 'legend'] };
const FOUND_MUL = { uncommon: 1, rare: 1.02, epic: 1.05, legend: 1.1 },   /* loot check 10 Dec 2026 (the developer's yes: found iron gear "completely invalidated" crafted gear); were 1.04, 1.07, 1.13, 1.2, and before 9 Dec 1.08, 1.12, 1.2, 1.3 */
  TIER_EL = { copper: 'Ember', iron: 'Frost', gold: 'Glow', steel: 'Spark', mithril: 'Gale', adamantite: 'Shade', rootsteel: 'Leaf' };
// Keen +6% critical hits (was +10%) and Swift 8% faster (was 15%): loot check 10 Dec 2026, so the best found copper weapon stays under crafted iron
const FOUND_B = { keen: Wp => ({ crit: (Wp.crit || 0) + .06 }), heavy: Wp => ({ kb: (Wp.kb || 0) + 2, atk: Wp.atk * 1.05 }), swift: Wp => ({ cd: +(Wp.cd * .92).toFixed(3) }),
  long: Wp => Wp.kind === 'melee' ? { reach: Math.round(Wp.reach * 1.15) } : { range: (Wp.range || 1) * 1.2, pspd: (Wp.pspd || 200) * 1.1 }, el: (Wp, t) => ({ el: TIER_EL[t], elp: .35, ech: .15 }) };
const FOUND_T = { keen: 'Keen: more critical hits.', heavy: 'Heavy: hits harder and knocks foes back further.', swift: 'Swift: swings faster.', long: 'Long: reaches further.' };
const FOUND = {};
for (const T of GEAR_T) for (const k of FOUND_KINDS) { const bid = (GEAR_HAVE[T.id] || {})[k] || `${T.id}_${k}`, base = WEAPONS[bid]; if (!base) continue;
  for (let d = 2; d <= 10; d++) { const [pre, bon, r] = FOUND_D[d], id = `f${d}_${T.id}_${k}`, Wp = { ...base, atk: base.atk * FOUND_MUL[r] }; delete Wp.need; delete Wp.learn;
    for (const b of bon) Object.assign(Wp, FOUND_B[b](Wp, T.id)); Wp.atk = Math.round(Wp.atk); Wp.name = `${pre} ${T.n} ${GEAR_W[k].n}`; Wp.found = d;
    Wp.desc = `${GEAR_W[k].t} ${bon.map(b => b === 'el' ? `Runed: part of each blow strikes as ${TIER_EL[T.id]}.` : FOUND_T[b]).join(' ')} Found, not forged.`;
    WEAPONS[id] = Wp; FOUND[id] = { kind: k, tier: T.id, d, r, base: bid };
    ITEMS[id] = { name: Wp.name, icon: ASSETS['i_' + id] ? 'i_' + id : 'i_' + bid, weapon: 1, tool: 1, stack: 1, desc: `${Wp.desc} Attack ${Wp.atk}. Hold it and press USE.` }; } }
// found weapons sell (balance check 8 Dec 2026, the developer's yes): by rarity, half as much again a metal up, so spare finds can go in the bin
const FOUND_SELL = { uncommon: 40, rare: 80, epic: 150, legend: 300 };
for (const [id, F] of Object.entries(FOUND)) ITEMS[id].sell = Math.round(FOUND_SELL[F.r] * 1.5 ** (GEAR_T.findIndex(T => T.id === F.tier)) / 5) * 5;
// guardian gear: the Bramble Chief's (plan: IvoryRed's forest set, items.zip's crown and Brambleheart); later guardians add theirs here
const GUARD_GEAR = { rootwood: ['bw_helm', 'bw_chest', 'bw_boots', 'bramble_crown', 'brambleheart'], hollows: ['bm_helm', 'bm_boots', 'mire_fang', 'bogvine_trident'] };
Object.assign(ARMOUR, {
  bw_helm: { name: 'Bramblewarden Helm', slot: 'head', def: 6, str: 2, res: 'Leaf', desc: 'Grown, not forged, from the Chief\'s own thorns. +2 Strength.' },
  bw_chest: { name: 'Bramblewarden Plate', slot: 'body', def: 9, str: 2, res: 'Leaf', desc: 'Bark plates bound with living briar. +2 Strength.' },
  bw_boots: { name: 'Bramblewarden Boots', slot: 'feet', def: 4, agi: 1, res: 'Leaf', desc: 'Roots that grip the ground. +1 Dexterity.' },
  bramble_crown: { name: 'Bramble Crown', slot: 'head', def: 4, vit: 3, desc: 'The Chief\'s crown of thorns, bent to fit you. +3 Vitality.' } });
for (const id of ['bw_helm', 'bw_chest', 'bw_boots', 'bramble_crown']) { const Ar = ARMOUR[id]; ITEMS[id] = { name: Ar.name, icon: 'i_' + id, armour: Ar.slot, stack: 1, desc: `${Ar.desc}${Ar.res ? ` Takes ${EL_RES * 100}% less from ${Ar.res} foes.` : ''} Defence +${Ar.def}. Wear it from your inventory or your page.` }; }
WEAPONS.brambleheart = { ...WEAPONS.iron_sword, name: 'Brambleheart', atk: Math.round(WEAPONS.iron_sword.atk * 1.08), crit: .08, el: 'Leaf', elp: .35, ech: .2, desc: 'The Bramble Chief\'s thorned blade. Part of each blow strikes as Leaf, and can root foes.' };   /* attack x1.15 and 35% Leaf (was x1.3 and 50%): balance check 8 Dec 2026, the developer's yes */
delete WEAPONS.brambleheart.need;
ITEMS.brambleheart = { name: 'Brambleheart', icon: 'i_brambleheart', weapon: 1, tool: 1, stack: 1, desc: `${WEAPONS.brambleheart.desc} Attack ${WEAPONS.brambleheart.atk}. Hold it and press USE.` };
// the Bog Mother's set (the loot plan, 10 Dec 2026): crafted iron and a small step, with a swamp trick; like the Chief's, never upgraded. Icons are stand-ins.
Object.assign(ARMOUR, {
  bm_helm: { name: "Diver's Helm", slot: 'head', def: 6, vit: 2, res: 'Tide', desc: 'A brass-ringed helm the Bog Mother had swallowed whole. +2 Vitality.' },
  bm_boots: { name: 'Mirehopper Boots', slot: 'feet', def: 4, agi: 1, dash: .15, desc: 'Webbed and springy. Your dodge goes 15% further. +1 Dexterity.' } });
for (const id of ['bm_helm', 'bm_boots']) { const Ar = ARMOUR[id]; ITEMS[id] = { name: Ar.name, icon: 'i_' + id, armour: Ar.slot, stack: 1, desc: `${Ar.desc}${Ar.res ? ` Takes ${EL_RES * 100}% less from ${Ar.res} foes.` : ''} Defence +${Ar.def}. Wear it from your inventory or your page.` }; }
for (const [id, base, extra, desc] of [['mire_fang', 'iron_dagger', { crit: (WEAPONS.iron_dagger.crit || 0) + .08 }, 'A fang from the Bog Mother\'s jaw. Part of each blow strikes as Tide, and more of them are critical.'],
  ['bogvine_trident', 'iron_trident', { pull: 1.5 }, 'Bog-vine bound to three iron tines. Part of each blow strikes as Tide, and its pull drags foes further.']]) {
  const B = WEAPONS[base]; if (!B) continue; WEAPONS[id] = { ...B, ...extra, name: { mire_fang: 'Mire Fang', bogvine_trident: 'Bogvine Trident' }[id], atk: Math.round(B.atk * 1.08), el: 'Tide', elp: .35, ech: .2, desc }; delete WEAPONS[id].need; delete WEAPONS[id].learn; delete WEAPONS[id].st;
  ITEMS[id] = { name: WEAPONS[id].name, icon: 'i_' + id, weapon: 1, tool: 1, stack: 1, desc: `${desc} Attack ${WEAPONS[id].atk}. Hold it and press USE.` }; }
const eqDash = () => Object.values(S.equip || {}).reduce((a, id) => a + ((ARMOUR[id] || {}).dash || 0), 0);   /* Mirehopper Boots */
// keepsakes (8 Dec 2026, the plan's rewards map, approved): each early villager gives you something of theirs once their own quest is done,
// handed over the next time you talk to them (so saves that finished those quests long ago get theirs too). S.keep (new field): id -> 1.
// Hollis gives his coat once the opening is over. Numbers are starting values, the developer's to tune.
// Copper strength (8 Dec 2026, the developer: they came "too powerful for barely having to do anything"): each matches the copper weapon of
// its kind and keeps only its trick (knock-back, mending, crits, a longer daze); Bram's upgrades can still raise them.
const KEEP_W = { bram_axe: ['Bram\'s Masterwork Axe', 'copper_battleaxe', 1, { kb: 3 }, 'Bram\'s finest work: a heavy sweep that throws foes back.'],
  iris_staff: ['Mending Staff', 'copper_staff', 1, { mend: .1 }, 'Iris\'s staff. Every blow you land sends a little health back to your Bloombeast.'],
  rowan_crossbow: ['Ranger\'s Crossbow', 'copper_crossbow', 1, { crit: .1 }, 'Rowan\'s old crossbow: heavy bolts that pierce, with more critical hits.'],
  abel_mallet: ['Builder\'s Mallet', 'copper_mace', 1, { daze: 1.2 }, 'Made from the first Ironbark you brought Abel. Its slam dazes for longer.'] };
for (const [id, [name, base, m, extra, desc]] of Object.entries(KEEP_W)) { const B = WEAPONS[base]; WEAPONS[id] = { ...B, ...extra, name, atk: Math.round(B.atk * m), desc }; delete WEAPONS[id].need; delete WEAPONS[id].learn;
  ITEMS[id] = { name, icon: 'i_' + id, weapon: 1, tool: 1, stack: 1, desc: `${desc} Attack ${WEAPONS[id].atk}. Hold it and press USE.` }; }
// the Hollows villagers' keepsakes (the loot plan): ready for when Fern, Arthur, Pip and Hazel come home (KEEPSAKE below)
if (WEAPONS.iron_trident) { WEAPONS.angler_trident = { ...WEAPONS.iron_trident, pull: 1, angler: 1, name: "Angler's Trident", desc: "Arthur's trident. Held while you empty a Fishing Hut or a Reed Net, it brings in one more fish." }; delete WEAPONS.angler_trident.need; delete WEAPONS.angler_trident.learn; delete WEAPONS.angler_trident.st;
  ITEMS.angler_trident = { name: "Angler's Trident", icon: 'i_angler_trident', weapon: 1, tool: 1, stack: 1, desc: `${WEAPONS.angler_trident.desc} Attack ${WEAPONS.angler_trident.atk}. Hold it and press USE.` }; }
ARMOUR.chef_hat = { name: "Chef's Hat", slot: 'head', def: 2, chef: .15, desc: "Hazel's spare hat. Food heals you 15% more." };
ITEMS.chef_hat = { name: "Chef's Hat", icon: 'i_chef_hat', armour: 'head', stack: 1, desc: `${ARMOUR.chef_hat.desc} Defence +2. Wear it from your inventory or your page.` };
ITEMS.vine_hoe = { name: 'Vine Hoe', icon: 'i_vine_hoe', tool: 1, stack: 1, as: 'hoe', tier: 2, waters: 1, desc: "Fern's hoe: works like an iron hoe, and the soil it turns is watered as well." };
ITEMS.pips_pack = { name: "Pip's Pack", icon: 'i_pips_pack', stack: 1, desc: "Pip's old satchel, patched and oiled. It will give you 4 more inventory slots once Pip's story is in the game." };
const eqChef = () => Object.values(S.equip || {}).reduce((a, id) => a + ((ARMOUR[id] || {}).chef || 0), 0);
ARMOUR.hollis_coat = { name: 'Hollis\'s Field Coat', slot: 'body', def: 4, vit: 2, desc: 'It has kept Hollis dry through worse than rain. +2 Vitality.' };
ITEMS.hollis_coat = { name: ARMOUR.hollis_coat.name, icon: 'i_hollis_coat', armour: 'body', stack: 1, desc: `${ARMOUR.hollis_coat.desc} Defence +4. Wear it from your inventory or your page.` };
const KEEPSAKE = {
  hollis: ['hollis_coat', () => S.intro === 'done', ["{happy}You've done more for this valley in a season than I managed in ten years.", "{wink}Here: my old field coat. It's kept me dry through worse than rain. Go on, it suits you better."]],
  bram: ['bram_axe', () => S.runeQ === 'done', ["{happy}You did that stone work proper. I've been at something every night since.", "{happy}My masterwork. Don't you dare use it on firewood."]],
  iris: ['iris_staff', () => (S.vq || {}).iris === 'done', ["{happy}I made you something. Every blow with this staff sends a little strength back to your Bloombeast.", "{wink}Healer's orders: use it."]],
  rowan: ['rowan_crossbow', () => (S.vq || {}).rowan === 'done', ["{happy}The beasts like you, so I reckon you can be trusted with this.", "{wink}My old crossbow. Look after it and it'll look after you."]],
  abel: ['abel_mallet', () => (S.vq || {}).abel === 'done', ["{happy}A mallet, made from the first Ironbark you brought me.", "{wink}Builds a house, cracks a skull. Mind which is which."]],
  // the Hollows villagers (not in the game yet: their sprites, faces and homes wait on art)
  fern: ['vine_hoe', () => (S.vq || {}).fern === 'done', ["{happy}A hoe that waters as it turns. I grew the handle myself.", "{wink}Mind the vine, it bites if you're rough with it."]],
  arthur: ['angler_trident', () => (S.vq || {}).arthur === 'done', ["{happy}Forty years of fish on these tines.", "{wink}Hold it when you check your nets. They'll know."]],
  pip: ['pips_pack', () => (S.vq || {}).pip === 'done', ["{happy}You found my satchel! Have my old pack.", "{wink}It's bigger on the inside. Probably."]],
  hazel: ['chef_hat', () => (S.vq || {}).hazel === 'done', ["{happy}My recipe book, home at last.", "{wink}Wear the hat. Food tastes better in it. That's science."]] };
// ---------- achievements (8 Dec 2026, the plan: 100 in the journal, rare ones give a prize; the first set, for the Rootwood) ----------
// cnt(k) and S.cnt (new field) count things the game didn't count before; ACH holds each achievement's name, what it asks, a test and an
// optional prize (the rewards map's medals, wreath, horns and boots; the Rootwood Crest for beating the Chief 5 times). achCheck runs from
// ui(); S.ach (new field): id -> the day it was earned. Prize numbers are starting values, the developer's to tune.
const cnt = k => ((S && S.cnt) || {})[k] || 0;
function stat(k, n = 1) { (S.cnt = S.cnt || {})[k] = (S.cnt[k] || 0) + n; }
Object.assign(ARMOUR, {
  bronze_medal: { name: 'Bronze Medal', slot: 'charm', def: 1, str: 1, desc: 'For beating 3 Bloombeast trainers. +1 Strength.' },
  silver_medal: { name: 'Silver Medal', slot: 'charm', def: 1, str: 2, agi: 1, desc: 'For beating 10 Bloombeast trainers. +2 Strength, +1 Dexterity.' },
  gold_medal: { name: 'Gold Medal', slot: 'charm', def: 2, str: 3, agi: 2, desc: 'For beating 25 Bloombeast trainers. +3 Strength, +2 Dexterity.' },
  diamond_medal: { name: 'Diamond Medal', slot: 'charm', def: 2, vit: 3, aff: 3, desc: 'For finding every Rootwood Bloombeast. +3 Vitality, +3 Companion Affinity.' },
  champion_horns: { name: 'Champion\'s Horns', slot: 'head', def: 5, str: 2, desc: 'For beating 10 trainers in the Rootwood. +2 Strength.' },
  laurel_wreath: { name: 'Laurel Wreath', slot: 'head', def: 1, vit: 2, luck: 2, desc: 'For 20 notice board requests. +2 Vitality, +2 Luck.' },
  swiftstep_boots: { name: 'Swiftstep Boots', slot: 'feet', def: 3, agi: 3, desc: 'For 50 perfect dodges. +3 Dexterity.' },
  rootwood_crest: { name: 'Rootwood Crest', slot: 'hand', def: 8, res: 'Leaf', desc: 'For beating the Bramble Chief 5 times. Carried in your other hand.' } });
for (const id of ['bronze_medal', 'silver_medal', 'gold_medal', 'diamond_medal', 'champion_horns', 'laurel_wreath', 'swiftstep_boots', 'rootwood_crest']) { const Ar = ARMOUR[id];
  ITEMS[id] = { name: Ar.name, icon: 'i_' + id, armour: Ar.slot, stack: 1, desc: `${Ar.desc}${Ar.res ? ` Takes ${EL_RES * 100}% less from ${Ar.res} foes.` : ''} Defence +${Ar.def}. Wear it from your inventory or your page.` }; }
// Guardian relics are registered after the recipe and shop lists. Only the Rootgate grants them.
const RELICS = {
  thorn_oath: {name:'Thornsworn Signet', slot:'ring', def:2, icon:'leaf_ring', desc:'Land a parry counter to recover 5% health.'},
  reed_echo: {name:'Stillwater Band', slot:'ring', def:2, icon:'lucky_charm', desc:'A perfect dodge halves the remaining dodge cooldown.'},
  hollow_star: {name:'Hollow Star', slot:'charm', def:3, icon:'ember_amulet', desc:'Every sixth expedition kill restores 10% health.'},
  dawn_bell: {name:'Marigold’s Last Bell', slot:'charm', def:4, icon:'diamond_medal', desc:'Survive one fatal expedition hit per run with 30% health.'}
};
for (const [id,A] of Object.entries(RELICS)) {
  ARMOUR[id]=A;
  ITEMS[id]={name:A.name,icon:ITEMS[A.icon].icon,armour:A.slot,stack:1,desc:A.desc+' Defence +'+A.def+'.'};
}
function relicWorn(id) {
  return S.relics?.claimed?.[id] && Object.values(S.equip || {}).includes(id);
}
function relicHeal(fraction) {
  const max=heroMax();
  S.hero.hp=Math.min(max,S.hero.hp+Math.ceil(max*fraction));
  ui();
}
function relicStrike() {
  if (relicWorn('thorn_oath') && S.hero.hp>0) relicHeal(.05);
}
function relicDodge(sc) {
  if (relicWorn('reed_echo') && sc.dodgeCd>sc.time.now)
    sc.dodgeCd=(sc.dodgeCd+sc.time.now)/2;
}
function relicKill(R) {
  if (relicWorn('hollow_star') && S.hero.hp>0 && (R.starKills=(R.starKills||0)+1)%6===0) relicHeal(.1);
}
function relicRescue(R) {
  if (S.hero.hp>0 || !R || R.bellUsed || !relicWorn('dawn_bell')) return;
  R.bellUsed=true;
  S.hero.hp=Math.ceil(heroMax()*.3);
  sfx('sparkle'); toast('Marigold’s bell rings. You’re still standing!',2400);
}
// Pairs always count Rootwood first and the Sunken Hollows second.
function relicLedger() {
  return S.relics ||= {hard:[0,0],find:[0,0],final:[0,0],claimed:{}};
}
function relicReady(L) {
  const root=L.hard[0]>=2, bog=L.hard[1]>=2, star=root && bog && L.find.every(n=>n>=1);
  return {thorn_oath:root,reed_echo:bog,hollow_star:star,dawn_bell:star && L.final.every(n=>n>=2)};
}
function relicVictory(R) {
  if (!R.relicRun || R.relicScored || R.tut || R.chal || !diffOpen('hard') ||
      !['hard','nightmare'].includes(R.diff)) return '';
  const region=rwRegK();
  if (!['rootwood','hollows'].includes(region)) return '';
  R.relicScored=true;
  const i=region==='rootwood'?0:1, L=relicLedger(), before=relicReady(L);
  let note='';
  if (!before.thorn_oath || !before.reed_echo) {
    if (L.hard[i]<2) note='Guardian victories here · '+(++L.hard[i])+'/2';
  } else if (R.diff==='nightmare') {
    if (!before.hollow_star) {
      if (R.relicFind && !L.find[i]) {
        L.find[i]=1; note='Star fragment recovered · '+(L.find[0]+L.find[1])+'/2';
      }
    } else if (L.final[i]<2) note='Bell victories here · '+(++L.final[i])+'/2';
  }
  const unlocked=Object.keys(RELICS).find(id=>!before[id] && relicReady(L)[id]);
  if (!unlocked) return note?'<p>✦ '+note+'</p>':'';
  const A=RELICS[unlocked];
  return `<div style="border:2px solid #c58a36;padding:10px;text-align:center;border-radius:10px;background:#fff1c9;color:#493148">
    <b>✦ LEGENDARY ✦</b><br><img width="40" style="image-rendering:pixelated" src="${ASSETS[itemIcon(unlocked)]}"><br>
    <b>${A.name}</b><br>${A.desc}<br>Claim at the Rootgate.</div>`;
}
function relicClaim(id) {
  const L=relicLedger();
  if (S.run || !Object.hasOwn(RELICS,id) || !relicReady(L)[id] || L.claimed[id]) return;
  if (invAdd(id,1)) return toast('Make a free slot. Your relic will wait here.');
  L.claimed[id]=true;
  save(); ui(); sfx('sparkle'); toast(RELICS[id].name+' claimed!');
}
function relicCards() {
  const L=relicLedger(), ready=relicReady(L);
  const goals={
    thorn_oath:'Bramble Chief · Hard or higher '+L.hard[0]+'/2',
    reed_echo:'Bog Mother · Hard or higher '+L.hard[1]+'/2',
    hollow_star:'After both rings unlock, finish a cursed chest, guarded nest, goblin chase or collapsing passage and win on Nightmare in the same run in each region. Rootwood '+L.find[0]+'/1 · Hollows '+L.find[1]+'/1',
    dawn_bell:'After the Star unlocks, win twice more on Nightmare in each region. Rootwood '+L.final[0]+'/2 · Hollows '+L.final[1]+'/2'
  };
  return '<h3 class="jh3">Guardian relics</h3><p class="jhint">Only new victories through the guardian portal count. Hard opens after the Bog Mother.</p>'+
    Object.entries(RELICS).map(([id,A])=>{
      const claim=ready[id] && !L.claimed[id];
      return `<div class="jcard"><b>${L.claimed[id]?'✓ ':claim?'✦ ':'Locked · '}${A.name}</b><small>${ready[id]?A.desc:goals[id]}</small>
        ${claim?'<button class="jbtn go" data-a="relic" data-k="'+id+'">Claim legendary</button>':''}</div>`;
    }).join('');
}
// End guardian relics
const ACH = [
  ['home', 'Home Again', 'Finish Hollis\'s first lessons.', () => S.intro === 'done'],
  ['smithy', 'The Forge Is Lit', 'Build Bram\'s smithy.', () => bTier('bram') > 0],
  ['homes4', 'Neighbours', 'Build all four Rootwood homes.', () => ['bram', 'iris', 'rowan', 'abel'].every(id => bTier(id) > 0)],
  ['run1', 'Into the Rootwood', 'Come home from a run.', () => cnt('runs') >= 1],
  ['run10', 'Pathfinder', 'Come home from 10 runs.', () => cnt('runs') >= 10],
  ['chief', 'Bramble Chief', 'Beat the Bramble Chief.', () => cnt('chief') >= 1 || !!skS().bosses.rootwood],
  ['chief5', 'Thorn in Its Side', 'Beat the Bramble Chief 5 times.', () => cnt('chief') >= 5, 'rootwood_crest'],
  ['tr3', 'Challenger', 'Beat 3 Bloombeast trainers.', () => (S.trainersBeat || 0) >= 3, 'bronze_medal'],
  ['tr10', 'Rival', 'Beat 10 Bloombeast trainers.', () => (S.trainersBeat || 0) >= 10, 'silver_medal'],
  ['tr10rw', 'Champion of the Rootwood', 'Beat 15 trainers in the Rootwood.', () => (S.trainersBeat || 0) >= 15, 'champion_horns'],   /* 15, not 10 like Rival (balance check 8 Dec 2026) */
  ['tr25', 'Champion', 'Beat 25 Bloombeast trainers.', () => (S.trainersBeat || 0) >= 25, 'gold_medal'],
  ['dex5', 'Rescuer', 'Find 3 of the Rootwood\'s Bloombeasts.', () => typeof dexFound === 'function' && dexFound().length >= 3],   /* ids kept from when the Rootwood had ten (11 Dec 2026) */
  ['dex10', 'Every Last One', 'Find all 5 of the Rootwood\'s Bloombeasts.', () => typeof dexFound === 'function' && dexFound().length >= RW_CREATURES.length, 'diamond_medal'],
  ['perfect', 'Not Even Close', 'Make a perfect dodge.', () => cnt('perfect') >= 1],
  ['perfect50', 'Untouchable', 'Make 50 perfect dodges.', () => cnt('perfect') >= 50, 'swiftstep_boots'],
  ['chest10', 'Treasure Hunter', 'Open 10 treasure chests on runs.', () => cnt('chest') >= 10],
  ['epic', 'Fortune Favours', 'Find an Epic or Legendary weapon.', () => cnt('epic') >= 1],
  ['board20', 'Good Neighbour', 'Fill 20 notice board requests.', () => cnt('board') >= 20, 'laurel_wreath'],
  ['cook50', 'Kitchen Regular', 'Cook 50 dishes.', () => cnt('cook') >= 50],
  ['crop100', 'Green Thumb', 'Harvest 100 crops.', () => cnt('harvest') >= 100],
  ['mast10', 'Practised', 'Reach mastery 10 with any weapon.', () => Object.keys(MAST_NAME).some(k => mastLv(k) >= 10)],
  ['mast25', 'Weapon Master', 'Reach mastery 25 with any weapon.', () => Object.keys(MAST_NAME).some(k => mastLv(k) >= 25)],
  ['rune', 'Power Within the Stone', 'Set a Runestone in a weapon.', () => S.runeQ === 'done' || Object.keys(S.sock || {}).length > 0],
  ['gold10k', 'Well Off', 'Have 10,000 gold at once.', () => S.gold >= 10000],
  ['restored', 'Rootwood Restored', 'Bring the Rootwood back to life.', () => S.restored === 'done'],
  // the Sunken Hollows (the loot plan, 10 Dec 2026): prizes to choose later
  ['bogmother', 'Out of the Mire', 'Beat the Sunken Hollows\' guardian.', () => cnt('bogmother') >= 1],
  ['willow50', 'Willow Worker', 'Gather 50 Mirewillow logs.', () => cnt('mirewillow') >= 50],
  ['lily10', 'Lily Grower', 'Harvest 10 Marshlilies.', () => cnt('marshlily') >= 10],
  ['bogtr5', 'Bog Champion', 'Beat 5 bog trainers.', () => cnt('bogtrainer') >= 5],
  ['shdex', 'Swamp Naturalist', 'Find all 5 of the Sunken Hollows\' Bloombeasts.', () => typeof dexIn === 'function' && dexIn(SH_CREATURES) >= SH_CREATURES.length],
  ['shhomes', 'Swamp Neighbours', 'Build all four Sunken Hollows homes.', () => ['pip', 'fern', 'arthur', 'hazel'].every(id => bTier(id) > 0)],
  // chapter 2's end and the places beyond (11 Dec 2026; src/raids.js, src/places.js)
  ['raid1', 'Hold the Line', 'Beat your first night raid.', () => (S.raidsWon || 0) >= 1],
  ['raid5', 'Night Watch', 'Beat 5 night raids.', () => (S.raidsWon || 0) >= 5],
  ['ladder10', 'Top of the Ladder', 'Clear rung 10 at the Proving Grounds.', () => ((S.pg || {}).top || 0) >= 10],
  ['crab10', 'Pots and Pincers', 'Pull up 10 crab pots at the Lakeshore.', () => cnt('crab') >= 10],
  ['bred', 'New Life', 'Find an egg in the Sanctuary\'s nesting grove.', () => cnt('bred') >= 1],
  ['befriend', 'Wild at Heart', 'Befriend a wild Bloombeast visiting the Sanctuary.', () => cnt('befriend') >= 1] ];
const ACH_SH = ['bogmother', 'willow50', 'lily10', 'bogtr5', 'shdex', 'shhomes', 'raid1', 'raid5', 'ladder10', 'crab10', 'bred', 'befriend'];   /* the Hollows' and raids' awards (since 17 Dec 2026 the demo's "every award" counts them too) */
let _achBusy = false;
// one-time hints for the systems added on 8 Dec 2026 (polish pass): queued, then shown as a tutorial card when no fight, talk or window is on
const HINTS = {
  awards: ['Awards', ['You earned your first award. Every award is listed in your journal under <b>Character › Awards</b>.', 'Some come with a prize: a medal, a piece of gear or a shield.']],
  mastery: ['Weapon mastery', ['Every blow you land with a kind of weapon makes you better with it: each level adds 1% damage.', 'Every 5 levels brings a perk, and some levels teach Bram new kinds of weapon. Your progress is in the journal under <b>Character › Attributes</b>.']],
  ultimate: ['Ultimate learned', ['Its button sits beside your action buttons. It has a long wait before you can use it again.', 'Some ultimates need a particular kind of weapon in your hand.']],
  regular: ['Becoming a regular', ['Fill 5 of someone\'s notice-board requests and they\'ll thank you with a Runestone.', 'Fill 10 and you\'re their regular: a lasting bonus and a rare gift.']],
  found: ['A found weapon', ['Weapons found on runs are a little better than the ones Bram makes, and each has a bonus of its own.', 'Spares can go in the shipping bin.']],
  // the economy check (10 Dec 2026): point new players at Well Fed and, once the gold piles up, at animals
  wellfed: ['Well Fed', ['Eat a cooked meal at home before you step through the Rootgate and you go Well Fed: each dish gives its own bonus for the whole run, like more damage, more health or more gold.', 'Cooked meals also heal twice as much in a fight as they do at home. The Rootgate page in your journal shows which bonus you have.']],
  animals: ['Time for animals?', ['You have gold to spare. Build a coop or a barn from your journal (<b>Recipes › Farm › Storage & buildings</b>), then buy animals from Hollis (<b>Animals and feed</b>): hens, cows and sheep make something every day or two.', 'Run it through a machine (mayonnaise, butter, cloth) and it sells for far more. A barn of cows soon pays for itself.']] };
function hint(id) { const H = S && (S.hints = S.hints || {}); if (!H || H[id] || !HINTS[id]) return; H[id] = 'due'; save(); }
function hintTick() { const H = S && S.hints; if (!H || modalOpen() || document.body.classList.contains('picking') || document.body.classList.contains('cine') || document.body.classList.contains('talking')) return;
  const sc = window.scene; if (sc && (sc.wasFighting || sc.sealed || sc.sleeping)) return; const id = Object.keys(H).find(k => H[k] === 'due'); if (!id) return;
  H[id] = 1; save(); const [t, ls] = HINTS[id]; modal(`<h2>${t}</h2>${ls.map(x => `<p>${x}</p>`).join('')}<div class="row" style="justify-content:flex-end"><button class="mbtn go" id="mNext">OK</button></div>`, () => { $('modal').classList.add('tbm'); $('mNext').onclick = closeModal; }); }
setInterval(() => { try { if (typeof S !== 'undefined' && S && S.named && typeof game !== 'undefined' && game) { if (S.gold >= 3000 && !(S.animals || []).length && !S.run && S.intro === 'done') hint('animals'); hintTick(); } } catch (e) {} }, 1500);
function achCheck() { if (!S || _achBusy || !S.named) return; _achBusy = true; try { const first = !S.ach; S.ach = S.ach || {}; let quiet = 0;   /* a save from before awards: one summary, not a burst of messages */
  for (const [id, name, , test, prize] of ACH) { if (S.ach[id]) continue; let ok = false; try { ok = test(); } catch (e) {} if (!ok) continue;
    S.ach[id] = S.day || 1; if (prize) { if (invRoom(prize, 1)) addItem(prize, 1); else S.ach[id + '_p'] = 1; }
    if (first) quiet++; else setTimeout(() => { sfx('level'); bloomReward(0xffdb76); toast(`Achievement: ${name}${prize ? ` · ${itemName(prize)}` : ''}`, 3000); hint('awards'); }, 300); save(); }
  if (quiet) setTimeout(() => { sfx('level'); toast(`${quiet} award${quiet > 1 ? 's' : ''} already earned: see your journal, Character › Awards`, 3600); hint('awards'); }, 1200);
  for (const [id, , , , prize] of ACH) if (S.ach[id + '_p'] && invRoom(prize, 1)) { addItem(prize, 1); delete S.ach[id + '_p']; toast(`+ ${itemName(prize)}`, 2200); }
  } finally { _achBusy = false; } }
function keepsake(sc, who) { const K = KEEPSAKE[who]; if (!K || (S.keep || {})[who] || !K[1]()) return false;
  if (!invRoom(K[0], 1)) { toast('They have something for you: make room in your inventory first.', 2600); return false; }
  const first = who === 'hollis' ? 'Hollis' : VILLAGER[who] ? VILLAGER[who].split(' ')[0] : RESIDENTS[who].first;
  sc.guideTalk([K[2]], () => { if ((S.keep || {})[who]) return; (S.keep = S.keep || {})[who] = 1; addItem(K[0], 1); sfx('quest'); toast(`+ ${itemName(K[0])}`, 2400); save(); ui(); }, who === 'hollis' ? undefined : first); return true; }
for (const [id, W] of Object.entries(WEAPONS)) W.id = id;   // every weapon knows its own id (wpnId, mastery)
// what kind a weapon is, for mastery (old ids by their look, found ones by their record)
function wKind(id) { if (!WEAPONS[id]) return null; if (FOUND[id]) return FOUND[id].kind; if (id === 'brambleheart') return 'sword'; if (KEEP_W[id]) return { bram_axe: 'battleaxe', iris_staff: 'staff', rowan_crossbow: 'crossbow', abel_mallet: 'hammer' }[id];
  const o = { wood_sword: 'sword', stone_sword: 'sword', golden_sword: 'sword', slingshot: 'bow', iron_slingshot: 'bow', wooden_club: 'mace', copper_mace: 'mace', oak_staff: 'staff', crystal_staff: 'staff', ember_staff: 'staff', sun_staff: 'staff', copper_staff: 'staff' }[id];
  if (o) return o; if (GEAR_W[id]) return id; const x = /^(?:elm_)?[a-z]+_([a-z]+)$/.exec(id); return x ? x[1] : null; }
// weapon mastery (agreed 8 Dec): every hit you land with a kind counts; +1% damage a level up to 50; level 10 and 25 teach new kinds
// (MAST_LEARN) and 25 also that kind's elemental versions. S.mast (new field): kind -> hits. The perk at 50 is still the developer's to name.
const MAST_MAX = 50, MAST_NEED = L => 15 + 5 * L;   // hits from level L to L+1
const MAST_NAME = { sword: 'Sword', dagger: 'Dagger', spear: 'Spear', hammer: 'Hammer', mace: 'Mace and club', battleaxe: 'Battle axe', bow: 'Bow and sling', crossbow: 'Crossbow', staff: 'Staff', wand: 'Wand',
  greatsword: 'Greatsword', katana: 'Katana', rapier: 'Rapier', halberd: 'Halberd', trident: 'Trident', scythe: 'Scythe' };
// mastery perks (8 Dec 2026, the plan: a perk at 10, 25 and 50; names and numbers are starting values, the developer's to rename and tune)
// a perk every 5 levels (9 Dec 2026, the developer: "We need a perk every 5 levels for the mastery"): 10, 25 and 50 as before, the new ones
// small and stacking (each adds to the ones before). Fields: dmg % damage, crit % critical chance, cm critical damage, pen % armour ignored,
// cut % less damage taken while that kind is in your hand, heavy % on charged blows, charge = charge time ×. New names and numbers are starting values.
const MAST_PERK = { 5: { name: 'Novice', dmg: 3, t: '+3% damage' }, 10: { name: 'Apprentice', crit: 5, t: '+5% critical hits' },
  15: { name: 'Adept', cm: .15, t: 'critical hits do 15% more' }, 20: { name: 'Veteran', pen: 10, t: 'ignore 10% of a foe\'s armour' },
  25: { name: 'Journeyman', charge: .8, t: 'charged blows charge 20% faster' }, 30: { name: 'Expert', crit: 5, t: '+5% more critical hits' },
  35: { name: 'Stalwart', cut: 5, t: 'take 5% less damage while you hold it' }, 40: { name: 'Elite', heavy: 15, t: 'charged blows do 15% more' },
  45: { name: 'Virtuoso', dmg: 5, t: '+5% more damage' }, 50: { name: 'Master', t: 'every fifth attack is a critical hit' } };
const MAST_STEPS = Object.keys(MAST_PERK).map(Number);
const mastFx = (k, f) => { const L = mastLv(k); return MAST_STEPS.reduce((a, l) => a + (l <= L ? MAST_PERK[l][f] || 0 : 0), 0); };
const MAST_LEARN = { sword: [[10, 'greatsword'], [25, 'katana']], dagger: [[10, 'rapier']], spear: [[10, 'trident'], [25, 'halberd']], battleaxe: [[10, 'scythe']] };
// family mastery (balance check 8 Dec 2026, the developer's yes): a kind that mastery teaches shares the mastery of the kind that taught it, so
// switching to it costs nothing. S.mast keeps counting by family; hits saved under a taught kind's own name still count towards its family.
const MAST_FAM = { greatsword: 'sword', katana: 'sword', rapier: 'dagger', trident: 'spear', halberd: 'spear', scythe: 'battleaxe' }, mastFam = k => MAST_FAM[k] || k;
const mastFamOf = f => Object.keys(MAST_FAM).filter(k => MAST_FAM[k] === f);
function mastInfo(k) { k = mastFam(k); const M = (S && S.mast) || {}; let xp = (M[k] || 0) + mastFamOf(k).reduce((a, m) => a + (M[m] || 0), 0), L = 0; while (L < MAST_MAX && xp >= MAST_NEED(L)) { xp -= MAST_NEED(L); L++; } return { lv: L, xp, need: L < MAST_MAX ? MAST_NEED(L) : 0 }; }
const mastLv = k => k ? mastInfo(k).lv : 0;
const learned = k => !!((S && S.learn) || {})[k];
const KIND_NAME = k => k.startsWith('el_') ? `elemental ${GEAR_W[k.slice(3)].n.toLowerCase()}s` : GEAR_W[k] ? GEAR_W[k].n.toLowerCase() + 's' : k;
function learnKind(k, how) { if (learned(k)) return false; (S.learn = S.learn || {})[k] = 1; save();
  setTimeout(() => { sfx('quest'); toast(`${how || 'Blueprint'}: Bram can make ${KIND_NAME(k)} now!`, 3400); }, 400); return true; }
function mastHit(id) { const k = mastFam(wKind(id)); if (!k) return; S.mast = S.mast || {}; const was = mastLv(k); S.mast[k] = (S.mast[k] || 0) + 1; const now = mastLv(k); if (now === was) return;
  if (now === 1) hint('mastery');
  toast(`${MAST_NAME[k] || k} mastery ${now}: +${now}% damage${MAST_PERK[now] ? ` · ${MAST_PERK[now].name}: ${MAST_PERK[now].t}` : ''}`, MAST_PERK[now] ? 3400 : 2200);
  if (MAST_PERK[now]) sfx('level');
  for (const [L, nk] of MAST_LEARN[k] || []) if (now >= L) learnKind(nk, `${MAST_NAME[k]} mastery ${L}`);
  if (now >= 25 && GEAR_EL.Ember.w[k]) learnKind('el_' + k, `${MAST_NAME[k]} mastery 25`); }
// drops: what a chest, an elite, a cursed shrine or a guardian gives (region -> its metal; deeper rooms reach the next one)
const FOUND_ODDS = { chest: .2, elite: .15, curse: .5, guard: .4, d10: .25, bp: .5 };   /* chest .3 -> .2, elite .25 -> .15 (loot check 10 Dec 2026): about one found weapon every two runs */
const REGION_FOUND = { rootwood: { tier: 'copper', next: 'iron', lean: ['sword', 'dagger', 'spear', 'bow'], kind: 'greatsword', bp: 'greatsword' },
  hollows: { tier: 'iron', next: 'gold', lean: ['trident', 'spear', 'bow', 'crossbow'], kind: 'trident', bp: 'trident' } };   /* the loot plan, 10 Dec 2026 */
function foundPick(src, depth = 1, o = {}) { const R = REGION_FOUND[typeof rwRegK === 'function' ? rwRegK() : 'rootwood'] || REGION_FOUND.rootwood, deep = depth >= 6;
  const tier = src === 'curse' ? R.next : (src === 'elite' ? depth >= 5 && Math.random() < .5 : deep && Math.random() < .35) ? R.next : R.tier;
  const pool = FOUND_KINDS.flatMap(k => R.lean.includes(k) ? [k, k, k] : [k]), k = src === 'guard' ? R.kind : pool[Math.floor(Math.random() * pool.length)];
  const d = src === 'guard' ? 10 : src === 'elite' ? (o.el ? 8 : [6, 7, 9][Math.floor(Math.random() * 3)]) : deep ? 3 + Math.floor(Math.random() * 3) : 2 + Math.floor(Math.random() * 3);
  const id = `f${d}_${tier}_${k}`; return WEAPONS[id] ? id : null; }
// the guardian's set: the first win always gives a piece (agreed 8 Dec); later wins a chance of another, of its design 10 weapon, or of its blueprint.
// S.gGot (new field): region -> set pieces already given (marked once they reach your inventory), so the set comes one new piece at a time
function guardDrop(region, first) { const have = id => S.inv.some(q => q && q.id === id) || Object.values(S.equip || {}).includes(id) || ((S.gGot || {})[region] || []).includes(id);
  const left = (GUARD_GEAR[region] || []).filter(id => !have(id)), out = [];
  if (left.length && (first || Math.random() < FOUND_ODDS.guard)) { out.push(left[Math.floor(Math.random() * left.length)]); }
  else if (!first && Math.random() < FOUND_ODDS.d10) { const f = foundPick('guard'); if (f) out.push(f); }
  const bp = (REGION_FOUND[region] || {}).bp; if (!first && bp && !learned(bp) && Math.random() < FOUND_ODDS.bp) learnKind(bp, region === 'hollows' ? 'The guardian dropped a blueprint' : 'The Chief dropped a blueprint');
  return out; }
const smithOpen = () => !!window._smith;
// ---------- mining, foraging, fishing and village decor (batch 2 art, 1 Dec 2026) ----------
Object.assign(ITEMS, {
  copper_ore: { name: 'Copper Ore', sell: 15, icon: 'i_copper_ore', desc: 'Smelt 3 in a forge for a copper bar.' }, iron_ore: { name: 'Iron Ore', sell: 25, icon: 'i_iron_ore', desc: 'Smelt 3 in a forge for an iron bar.' },
  gold_ore: { name: 'Gold Ore', sell: 50, icon: 'i_gold_ore', desc: 'Smelt 3 in a forge for a gold bar.' }, crystal: { name: 'Crystal', sell: 120, icon: 'i_crystal', desc: 'A glowing crystal. Used for staffs.' },
  coal: { name: 'Coal', sell: 15, icon: 'i_coal', desc: 'Dug up with stone. The forge burns it to smelt iron (1 a bar) and gold (2 a bar); copper needs none.' },
  copper_bar: { name: 'Copper Bar', sell: 60, icon: 'i_copper_bar' }, iron_bar: { name: 'Iron Bar', sell: 120, icon: 'i_iron_bar' }, gold_bar: { name: 'Gold Bar', sell: 250, icon: 'i_gold_bar' },
});
const ROCKS = { copper_rock: ['copper_ore', 3, .55], iron_rock: ['iron_ore', 4, .3], gold_rock: ['gold_ore', 5, .1], crystal_rock: ['crystal', 6, .05] };
const FORAGE = {
  daffodil: ['Daffodil', 30, 0, [0]], dandelion: ['Dandelion', 25, 5, [0]], wild_leek: ['Wild Leek', 60, 15, [0]], wild_mushroom: ['Wild Mushroom', 40, 10, [0, 2]],
  hearthberry: ['Hearthberry', 30, 15, [1]], blackberry: ['Blackberry', 20, 10, [1, 2]], wild_feather: ['Feather', 25, 0, [1]],
  hazelnut: ['Hazelnut', 40, 10, [2]], chanterelle: ['Chanterelle', 160, 30, [2]], acorn: ['Acorn', 10, 0, [2, 3]], pine_cone: ['Pine Cone', 15, 0, [2, 3]],
  holly: ['Holly', 50, 0, [3]], snowdrop: ['Snowdrop', 40, 0, [3]], amber: ['Amber', 80, 0, [0, 1, 2, 3], .15],   /* 200 before the 7 Dec audit */
  clam: ['Clam', 50, 0, [0, 1, 2], 0, 1], sea_shell: ['Sea Shell', 30, 0, [0, 1, 2, 3], 0, 1],
};
for (const [id, [name, sell, eat]] of Object.entries(FORAGE)) ITEMS[id] = { name, sell, icon: 'i_' + id, stack: 999, ...(eat ? { eat } : {}), desc: `Found growing wild.${eat ? ` Restores ${eat} energy.` : ''} Sells for ${sell}g.` };
// once Bram's smithy is tier 2, iron rocks turn up at home more often (10 Dec 2026, the economy check: iron stays rare on runs, so mining at home is the steady way)
const ROCK_IRON2 = { copper_rock: .4, iron_rock: .45 }, rockOdds = k => (typeof bTier === 'function' && bTier('bram') >= 2 && ROCK_IRON2[k]) || ROCKS[k][2];
for (const [k, [ore, hp]] of Object.entries(ROCKS)) DEBRIS[k] = { tex: ['o_' + k], hp, tool: 'pickaxe', drop: () => Object.assign({ [ore]: k === 'crystal_rock' ? 1 : 1 + Math.floor(Math.random() * 2), stone: 1 }, Math.random() < .25 ? { coal: 1 } : {}) };
DEBRIS.hearthberry_bush = { tex: ['o_hearthberry_bush'], hp: 1, forage: 1, drop: () => ({ hearthberry: 2 + Math.floor(Math.random() * 2) }) };
for (const id of Object.keys(FORAGE)) DEBRIS['f_' + id] = { tex: ['i_' + id], hp: 1, forage: 1, drop: () => ({ [id]: 1 }) };
const FISH = { minnow: ['Minnow', 30, 60], brook_trout: ['Brook Trout', 90, 30], silver_perch: ['Silver Perch', 170, 12], carp: ['Carp', 60, 30], sunfish: ['Sunfish', 70, 20, [0, 1]],
  pike: ['Pike', 220, 8], salmon: ['Salmon', 260, 8, [2]], eel: ['Eel', 180, 8, [1, 2]], catfish: ['Catfish', 200, 8, [0, 2]], rainbow_trout: ['Rainbow Trout', 160, 10, [1]],
  glowfin: ['Glowfin', 600, 1.5], seaweed: ['Seaweed', 15, 6], old_boot: ['Old Boot', 1, 4], treasure_chest: ['Treasure Chest', 750, .6] };
for (const [id, [name, sell]] of Object.entries(FISH)) ITEMS[id] = Object.assign(ITEMS[id] || {}, { name, sell, icon: 'i_' + id, stack: 999, desc: id === 'treasure_chest' ? 'A little chest of old coins. Sell it for 750g.' : id === 'old_boot' ? 'Somebody lost this.' : `Sells for ${sell}g.` });
if (ITEMS.acorn) ITEMS.acorn.desc = 'Found growing wild. Make it into an Oak Sapling (with 2 fibre) in your journal, or sell it for 10g.'; if (ITEMS.pine_cone) ITEMS.pine_cone.desc = 'Found growing wild. Make it into a Pine Sapling (with 2 fibre) in your journal, or sell it for 15g.';
// Cooking pays (10 Dec 2026, the economy check): every dish sells for at least COOK_MUL times what its ingredients sell for (and the wood
// for the fire), rounded to 5; a dish already priced higher keeps its price. Cooked meals are marked meal: they heal double in a fight
// (eatHeld) and give a Well Fed bonus for a run (FED). Starting values, the developer's to tune.
const COOK_MUL = 1.5;
for (const r of COOKING) { const it = ITEMS[r.out]; if (!it) continue; const v = Object.entries({ ...r.need, wood: 1 }).reduce((a, [id, n]) => a + (ITEMS[id] ? ITEMS[id].sell || 0 : 0) * n, 0);
  it.sell = Math.max(it.sell || 0, Math.round(v * COOK_MUL / 5) * 5); if (it.eat) it.meal = 1; }
MACH.forge = { name: 'Forge', tex: 'o_forge', fire: 1, need: { stone: 40, copper_ore: 10, coal: 5 }, verb: 'Smelt', ins: { copper_ore: ['copper_bar', 1, 60, 3], iron_ore: ['iron_bar', 1, 90, 3, { coal: 1 }], gold_ore: ['gold_bar', 1, 120, 3, { coal: 2 }] }, desc: 'Smelts 3 ore into a bar: copper takes 1 hour and burns no coal; iron takes an hour and a half and 1 coal, gold 2 hours and 2 coal.' };
// a machine input's fifth entry is what else each batch burns (9 Dec 2026, the developer: "copper you can smelt freely but the higher the ore the more coal you need"; the amounts are starting values)   /* halved, 8 Dec 2026 (the developer: "it's too long") */
ITEMS.forge = { name: 'Forge', icon: 'o_forge', place: 'obj', mach: 1, w: 2, stack: 99, desc: MACH.forge.desc + ' More forges smelt side by side.' };
// Bram gives the first forge; more cost FORGE_COST (10 Dec 2026, the developer: "make them quite expensive but achievable"; starting values, the developer's to tune)
const FORGE_COST = { need: { stone: 80, copper_bar: 8, coal: 10, ironbark_log: 10 }, gold: 1500 };
RECIPES.push({ out: 'forge', n: 1, need: FORGE_COST.need, gold: FORGE_COST.gold });
// the Bloombeast Den (10 Dec 2026, the developer: "more bloombeasts working at our farm and have a building we can manage all of this"): Rowan gives it
// once his ranch stands, like Bram's forge. Placed on the farm, it lets DEN_WORK more of your herd work (on top of the ranch's RANCH_WORK) and is where
// you manage every worker (openDen). Its level is S.denLv (new field; kept when it's picked up), raised there for DEN_UP; at level 3 herd workers learn
// their job half again as fast. Its picture is the developer's drawn den (farm_den, 8 tiles wide since 10 Dec 2026 (was 4), cut by tools/art/cut_extras_detail.py; art/extras, 10 Dec 2026). Starting values, the developer's to tune.
const DEN_WORK = [0, 3, 5, 8], DEN_UP = { 2: { gold: 1500, wood: 80, stone: 40, ironbark_log: 15, copper_bar: 4 }, 3: { gold: 3500, wood: 120, stone: 60, ironbark_log: 30, iron_bar: 4 } };
ITEMS.den = { name: 'Bloombeast Den', icon: ASSETS.farm_den ? 'farm_den' : 'camp_den', place: 'obj', w: ASSETS.farm_den ? 6 : 2, stack: 1, desc: 'Rowan\'s gift: a home base for the Bloombeasts who work your farm. Place it on the farm, then use it to give your herd jobs, move their patches and build it up so more can work.' };
const denAt = () => Object.keys(S.objs).find(k => S.objs[k] && S.objs[k].t === 'den'), denLv = () => denAt() ? Math.max(1, S.denLv || 1) : 0;
// the farm items check (10 Dec 2026, the developer: "make sure they all have a purpose and they're all usable and viable"). Starting values, the developer's to tune.
const APPLE_DROP = .5, SCARE_R = 4, STAND_N = 10, STAND_PAY = 1.25, DRILL_CAP = 30, MINE_HITS = 2, MINE_COAL = .2;
const scared = (x, y) => Object.entries(S.objs).some(([k, o]) => o.t === 'scarecrow' && (([a, b]) => Math.abs(a - x) <= SCARE_R && Math.abs(b - y) <= SCARE_R)(k.split(',').map(Number)));
// the coop and the barn from Recipes (10 Dec 2026, the developer: "I don't want to have to go up to a sign"): a recipe with site: makes nothing,
// it opens the build window (buildAsk), which asks for the gold too and lets you choose the spot. Hidden once that home exists.
ITEMS.site_coop = { name: 'Coop', icon: 'i_egg', noInv: 1, desc: `A home for up to 4 hens or ducks, with a fenced pen and a manger. ${SITES.coop.cost.gold.toLocaleString()}g as well; you choose where it goes and it's built overnight.` };
ITEMS.site_barn = { name: 'Barn', icon: 'i_milk', noInv: 1, desc: `A home for up to 4 cows, goats or sheep, with a fenced pen and a manger. ${SITES.barn.cost.gold.toLocaleString()}g as well; you choose where it goes and it's built overnight.` };
RECIPES.push({ out: 'site_coop', n: 1, need: { wood: SITES.coop.cost.wood, stone: SITES.coop.cost.stone }, gold: SITES.coop.cost.gold, site: 'coop' }, { out: 'site_barn', n: 1, need: { wood: SITES.barn.cost.wood, stone: SITES.barn.cost.stone }, gold: SITES.barn.cost.gold, site: 'barn' });
const DECOR = { mailbox: ['Mailbox', 1, { wood: 8, stone: 2 }], signpost: ['Signpost', 1, { wood: 6 }], noticeboard: ['Noticeboard', 2, { wood: 15 }], well_bucket: ['Bucket', 1, { wood: 4 }],
  bunting: ['Bunting', 3, { fiber: 10, wood: 4 }], market_umbrella: ['Market Umbrella', 2, { wood: 10, fiber: 15 }], produce_crates: ['Produce Crates', 2, { wood: 15 }], shop_counter: ['Shop Counter', 3, { wood: 25 }],
  anvil: ['Anvil', 2, { copper_bar: 2, stone: 10 }], training_dummy: ['Training Dummy', 1, { wood: 10, fiber: 10 }], archery_target: ['Archery Target', 1, { wood: 10, fiber: 6 }],
  // swamp decor (the loot plan, 10 Dec 2026; pictures are stand-ins from the swamp props and the house furniture)
  willow_chair: ['Willow Chair', 1, { mirewillow_log: 6 }], willow_bench: ['Willow Bench', 3, { mirewillow_log: 10 }], swamp_lantern: ['Hanging Swamp Lantern', 1, { mirewillow_log: 4, iron_bar: 1 }],
  reed_thatch: ['Reed Thatch', 1, { bog_reed: 6 }], reed_screen: ['Reed Screen', 3, { bog_reed: 6, mirewillow_log: 2 }] };
for (const [id, [name, w, need]] of Object.entries(DECOR)) { ITEMS[id] = { name, icon: 'o_' + id, place: 'obj', w, stack: 99, desc: `Decoration, ${w} tile${w > 1 ? 's' : ''} wide. Hit it with the axe to pick it up.` }; RECIPES.push({ out: id, n: 1, need }); }
ITEMS.swamp_lantern.light = 1; ITEMS.swamp_lantern.desc = 'A lantern on a mossy post. It glows at night. Hit it with the axe to pick it up.';
RECIPES.push({ out: 'reed_basket', n: 1, need: { bog_reed: 10 } }, { out: 'reed_net', n: 1, need: { bog_reed: 12, mirewillow_log: 2 } }, { out: 'willow_rod', n: 1, need: { mirewillow_log: 8, bog_reed: 4, iron_bar: 1 } },
  { out: 'reed_bait', n: 5, need: { bog_reed: 4, herb: 1 } }, { out: 'reed_bedding', n: 1, need: { bog_reed: 20 } });   /* the loot plan: Arthur's fishing gear is made here until Arthur comes */
ITEMS.training_dummy.desc = `Practice: face it with a sword, dagger, spear, axe or hammer and press USE. Each blow counts towards that weapon's mastery, up to ${DRILL_CAP} a day.`;
ITEMS.archery_target.desc = `Practice: face it with a bow, crossbow, staff or wand and press USE. Each shot counts towards that weapon's mastery, up to ${DRILL_CAP} a day.`;
CRAFT_TABS.push(['Village', Object.keys(DECOR)]);
for (const it of Object.values(ITEMS)) if (!it.stack) it.stack = it.tool ? 1 : it.place === 'obj' ? 99 : 999; CRAFT_TABS.find(t => t[0] === 'Animals & machines')[1].push('forge');
// an element's own attack effects for Fablemon: a slash (melee and tank), a shot (ranged) and a burst from the ground (magic). An element without a sheet keeps the old sparks.
const EL_FX = Object.fromEntries(EL.order.map(e => [e, 'fxs_' + e.toLowerCase()]));   /* one sheet an element; a sheet that isn't in the build is simply not used */
const elFxKey = el => { const k = EL_FX[el]; return k && window.scene && window.scene.textures.exists(k) ? k : null; };
const FX_ROWS = ['sword_slash', null, 'pebble_hit', 'magic_bolt', 'magic_burst', 'fire_claw', 'water_splash', 'leaf_whirl', 'rock_smash', 'wind_gust', 'spark_zap', 'shadow_puff', 'heal_sparkles', 'level_up', 'shield_taunt'];
const DV = { right: [1, 0], left: [-1, 0], up: [0, -1], down: [0, 1] };
let actHeld = false, aimPad = null;
const wpnHeld = () => { const h = held(); return !!(h && ITEMS[h.id] && ITEMS[h.id].weapon); };   // aimPad: a drag on the attack button, as a unit vector

// ---------- save (the older test-farm save carries its Fablemon across) ----------
const fresh = () => ({ v: 2, mapV: 2, objs: {}, fences: {}, paths: {}, coop: null, barn: null, animals: [], inv: null, sel: 0, day: 1, time: 360, energy: MAX_EN, gold: 500, water: CAN_MAX, rain: false, ship: {}, soil: {}, cleared: {}, extra: [], mon: { name: 'Emberkin', lv: 5, xp: 0, hp: 50, job: null }, named: false, intro: 'wake' });
let S = fresh();
try {
  const s = JSON.parse(localStorage.getItem(SAVE));
  if (s && s.v === 2) { S = Object.assign(fresh(), s); S.mon = Object.assign(fresh().mon, s.mon);
    if (!s.mapV) { // the farm moved into the valley: shift everything placed, let the wild regrow
      const mv = o => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => { const [x, y] = k.split(',').map(Number); return [(x + O.x) + ',' + (y + O.y), v]; }));
      S.objs = mv(S.objs); S.fences = mv(S.fences); S.paths = mv(S.paths); S.soil = mv(S.soil); S.cleared = {}; S.extra = [];
      if (S.mon.job) S.mon.job = { x: S.mon.job.x + O.x, y: S.mon.job.y + O.y }; S.mapV = 2; } }
  else { const o = JSON.parse(localStorage.getItem('fmTestFarm1')); if (o && o.mon) { Object.assign(S.mon, { name: o.mon.name || 'Emberkin', lv: o.mon.lv || 5, xp: o.mon.xp || 0 }); S.named = !!o.named; } }
} catch (e) {}
if (!localStorage.getItem(SAVE)) { S.mon.sp = 'flickit'; S.mon.name = 'Flickit'; }   // a new game starts with the new starters (old saves keep theirs)
// A Bloombeast still called by a species' name takes the name of the form it is now (14 Dec 2026: the starters now grow into Flarekit,
// Boughbell and Rillter rather than Cinderclaw, Leafskiff and Sailray, and treats level Bloombeasts that aren't beside you, which never renamed them).
// A name you gave it yourself is kept.
const monRename = c => { const sp = c && (c.sp || (c === S.mon ? 'emberkin' : null)); if (!sp || !SPECIES[sp]) return; const now = SPECIES[formAt(sp, c.lv || 1)].name;
  if (c.name !== now && Object.values(SPECIES).some(Q => Q.name === c.name)) c.name = now; };
monAll().forEach(monRename);
// ---------- inventory: 36 fixed slots like the original game; the hotbar is slots 0-11 ----------
const INV = 36, HOT = 12;
function invAdd(id, n = 1) {
  let left = n; const max = ITEMS[id].stack;
  for (const s of S.inv) if (s && s.id === id && s.n < max && left > 0) { const k = Math.min(left, max - s.n); s.n += k; left -= k; }
  for (let i = 0; i < INV && left > 0; i++) if (!S.inv[i]) { const k = Math.min(left, max); S.inv[i] = { id, n: k }; left -= k; }
  return left;
}
const FREE_MATS = ['wood', 'stone', 'fiber'], freeMat = id => S.freeMats && FREE_MATS.includes(id);
const invCount = id => freeMat(id) ? 999 : S.inv.reduce((a, s) => a + (s && s.id === id ? s.n : 0), 0);
function invRemove(id, n) { if (freeMat(id)) return; for (let i = INV - 1; i >= 0 && n > 0; i--) { const s = S.inv[i]; if (s && s.id === id) { const k = Math.min(n, s.n); s.n -= k; n -= k; if (!s.n) S.inv[i] = null; } } }
// shared storage: crafting, cooking, building, upgrading, loading machines, the notice board and the trough count what is in your chests
// (on the farm and in the house) as well as your inventory, and take from the inventory first. Since 9 Dec 2026 (the developer: "use
// anything in your chest anywhere on your farm") it is always on at home, wherever you stand; only on a run do your chests stay home.
// (It used to wait for Abel's workshop at tier 2.) matHave/matTake are for using things; selling and handing in quests count the inventory alone.
const storeOn = () => !(S.run && window.scene && window.scene.scene && window.scene.scene.key === 'rootwood');
// chests (9 Dec 2026, the developer: the chest "should be the same size as the cooking pot and take up 1 space", "keep the bigger chest to have
// double the space"): the Chest is one tile, 24 slots; the Big Chest is the old trunk, 2 tiles, 48. A slot holds one stack (ITEMS[id].stack).
// Storage is still o.items (id -> count). Older, fuller chests keep everything; they just take nothing new until there is room.
const CHEST_CAP = { chest: 24, big_chest: 48, reed_basket: 12 }, isChest = t => !!CHEST_CAP[t];
const chestCap = o => o.t ? CHEST_CAP[o.t] || 24 : (FURN[o.id] && FURN[o.id].w > 1 ? 48 : 24);
const chestUsed = o => Object.entries(o.items || {}).reduce((a, [id, n]) => a + (n > 0 && ITEMS[id] ? Math.ceil(n / ITEMS[id].stack) : 0), 0);
const storeBoxes = () => [...Object.values(S.objs || {}).filter(o => o && isChest(o.t)), ...(S.furn || []).filter(f => FURN[f.id] && FURN[f.id].use === 'chest')].filter(o => o.items);
const matHave = id => freeMat(id) ? 999 : invCount(id) + (storeOn() ? storeBoxes().reduce((a, o) => a + (o.items[id] || 0), 0) : 0);
function matTake(id, n) { if (freeMat(id)) return; const a = Math.min(n, invCount(id)); invRemove(id, a); n -= a; if (n <= 0 || !storeOn()) return;
  for (const o of storeBoxes()) { const k = Math.min(n, o.items[id] || 0); if (!k) continue; o.items[id] -= k; n -= k; if (!o.items[id]) delete o.items[id]; if (n <= 0) return; } }
const invRoom = (id, n = 1) => S.inv.reduce((a, s) => a + (!s ? ITEMS[id].stack : s.id === id ? ITEMS[id].stack - s.n : 0), 0) >= n;
{ // older saves (a loose bag and seed counts) move into slots
  const oldBag = S.bag || {}, oldSeeds = S.seeds || (S.inv ? {} : { turnip: 6 }); delete S.bag; delete S.seeds; delete S.hand; delete S.slot; delete S.seed;
  if (!S.inv) { S.inv = new Array(INV).fill(null); for (const t of ['hoe', 'can', 'axe', 'pickaxe', 'scythe']) invAdd(t, 1);
    for (const [c, n] of Object.entries(oldSeeds)) if (n > 0) invAdd('seed_' + c, n); for (const [id, n] of Object.entries(oldBag)) if (n > 0 && ITEMS[id]) invAdd(id, n); }
  while (S.inv.length < INV) S.inv.push(null);
}
// S.bag reads and writes item totals across the slots (not saved: the slots are)
Object.defineProperty(S, 'bag', { enumerable: false, value: new Proxy({}, {
  get: (_, id) => typeof id === 'string' && ITEMS[id] ? (invCount(id) || undefined) : undefined,
  set: (_, id, v) => { const d = (v || 0) - invCount(id); if (d > 0) { const left = invAdd(id, d); if (left) toast('Your inventory is full!'); } else if (d < 0) invRemove(id, -d); return true; },
  deleteProperty: (_, id) => { invRemove(id, invCount(id)); return true; },
  ownKeys: () => [...new Set(S.inv.filter(Boolean).map(s => s.id).concat(S.freeMats ? FREE_MATS : []))],
  getOwnPropertyDescriptor: (_, id) => ({ enumerable: true, configurable: true, value: invCount(id) }),
}) });
S.hero = Object.assign({ lv: 1, xp: 0, pts: 0, st: {}, hp: 0 }, S.hero || {}); if (S.testMons && !S.testTown1 && S.inv) { S.testTown1 = 1; S.villagers = S.villagers || {}; S.villagers.bram = S.villagers.bram || 1; invAdd('copper_ore', 8); invAdd('copper_bar', 6); invAdd('iron_bar', 6); }   /* the test save can try Bram's smithy */
if (S.testMons && !S.testFarm1 && S.inv) { S.testFarm1 = 1; invAdd('seed_glowroot', 6); invAdd('glowroot', 3); invAdd('ironbark_seed', 2); invAdd('ironbark_log', 8); }   /* the test save gets Rootwood's crop and tree to try */ S.equip = Object.assign({ head: null, body: null, feet: null, hand: null, charm: null, legs: null, ring1: null, ring2: null }, S.equip || {});   // legs and rings added 4 Dec 2026
if (S.equip.charm === 'leaf_ring') { S.equip.charm = null; S.equip[S.equip.ring1 ? 'ring2' : 'ring1'] = 'leaf_ring'; }   // the Leaf Ring was filed as a necklace by mistake; it moves to a ring slot
// seven attributes (3 Dec 2026): points once put in Defence now count as Endurance and Agility as Dexterity. The old fields stay in the save untouched.
if (!S.hero.attrV) { const t = S.hero.st; if (t.def) t.end = (t.end || 0) + t.def; if (t.agi) t.dex = (t.dex || 0) + t.agi; S.hero.attrV = 2; }
if (!S.mon.st) { S.mon.st = {}; S.mon.pts = (S.mon.lv - 1) * PTS_PER_LV; S.mon.hp = 20 + (MON_BASE.vit + S.mon.lv - 1) * 6; }
if (!S.hero.hp) S.hero.hp = 40 + (HERO_BASE.vit + (S.hero.st.vit || 0)) * 8;
S.weather = S.weather || (S.rain ? 'rain' : 'sun'); S.tomorrow = S.tomorrow || rollWeather(S.day + 1);
const held = () => S.inv[S.sel];
let saveOff = false;   // set while switching or deleting a slot, so a stray tick can't write the save back
// XP from everyday work (4 Dec 2026): small amounts for harvesting, crafting, building, smelting, cooking and selling; fighting stays the main source
function gainXP(n, quiet) { if (!n || !S.hero) return; const lv0 = S.hero.lv; S.hero.xp += n;
  while (S.hero.xp >= heroNext() && S.hero.lv < 100) { S.hero.xp -= heroNext(); S.hero.lv++; S.hero.pts += PTS_PER_LV; S.hero.hp = heroMax(); }
  if (S.hero.lv > lv0) { sfx('level'); const sc = window.scene; if (sc && sc.fx && sc.p) sc.fx(sc.p.x, sc.p.y - 16, 'level_up'); const sk = Math.floor(S.hero.lv / 2) - Math.floor(lv0 / 2);
    setTimeout(() => toast(`Level ${S.hero.lv}! +${PTS_PER_LV * (S.hero.lv - lv0)} attribute points${sk ? `, +${sk} skill point${sk > 1 ? 's' : ''}` : ''}`, 2400), quiet ? 2500 : 0); } }
const save = () => { if (saveOff) return; S.savedAt = Date.now();
  { const sc = window.scene, k = sc && sc.scene && sc.scene.key; if (sc && sc.p && sc.p.tx != null && !sc.redirect && !sc.sleeping && !sc.going && (k === 'farm' || k === 'house' || k === 'shop')) S.at = { s: k, x: sc.p.tx, y: sc.p.ty, d: sc.p.dir, id: k === 'shop' ? sc.shopId : undefined }; }   /* S.at (new field, 5 Dec 2026): where you were standing, so Continue puts you back there */ if (S.freeMats && S.gold < 999999) S.gold = 999999; try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch (e) {} };
// ---------- balance (4 Dec 2026): ten regions of ten levels each, level cap 100 ----------
// A region's foes run from level (r-1)*10+1 at its first depth to (r-1)*10+10 near its last; the guardian sits two above.
// Tuned against an at-level player (a third of their points in their attack stat, the region's weapon, region armour):
// a normal foe falls in about 3 hits, and you fall in about 7 of their hits early on, closing to about 4 by the last region.
// XP: a level takes about 10-15 foes at your own level early on and about 25 near the cap. Foes 4+ levels below you give
// less XP (down to a tenth), foes above you give up to half as much again, so the next region is the fast way to grow.
const xpNext = L => Math.round((8 + 4 * L) * (14 + .15 * L));
// runs (7 Dec 2026 audit, the developer's yes): foes give RUN_XP of their XP and their level x RUN_GOLD in gold, so Rootwood's levels last its content and the farm still pays
const RUN_XP = .4, RUN_GOLD = 1.25;   /* RUN_GOLD 1.25 (was 2): the economy check, 10 Dec 2026, takes some effortless gold out of runs */
const foeXP = (foeLv, myLv) => { const gap = myLv - foeLv, m = gap > 3 ? Math.max(.1, 1 - (gap - 3) * .15) : gap < 0 ? Math.min(1.5, 1 - gap * .1) : 1; return Math.max(1, Math.round((8 + 4 * foeLv) * m)); };
const foeStats = (lv, RL, E = {}) => ({ max: Math.round((24 + 5.5 * lv) * RL.hp * (E.hp || 1)), atk: (13 + .9 * lv) * RL.atk * (E.atk || 1), def: Math.round(.4 * lv * RL.def * (E.def || 1)) });
const monNext = () => Math.round(xpNext(S.mon.lv) * .9), heroNext = () => xpNext(S.hero.lv);
const monStat = k => monStatOf(S.mon, k);   /* by species since 11 Dec 2026 (MON_GROW) */
// bond hearts (10 Dec 2026, the farm items check: the feeding trough's bond did nothing): each heart (BOND_HEART bond) gives your partner BOND_PCT % more damage and health
const TROUGH_BOND = 25, BOND_HEART = 200, BOND_PCT = 2, bondPct = () => Math.min(5, Math.floor(((S.mon && S.mon.bond) || 0) / BOND_HEART)) * BOND_PCT;
const monMax = () => Math.round((20 + monStat('vit') * 6) * (1 + (sk('mon_hp') + bondPct()) / 100));
setTimeout(() => { try { if (S.mon && S.mon.hp > monMax()) S.mon.hp = monMax(); } catch (e) { } }, 0);   /* species stats (11 Dec 2026) can lower an older save's health */
// gear upgrades at Bram's smithy (7 Dec 2026, the master design: "upgrade up to +5, always successful"): S.gup (new field) = { item id: level }.
// A weapon hits GUP.atk harder a level; armour gains GUP.def of its defence a level (at least 1). Every copy of that item counts it.
const GUP = { atk: .1, def: .2, cost: [null, { gold: 100, copper_bar: 1 }, { gold: 200, copper_bar: 2 }, { gold: 300, iron_bar: 1 }, { gold: 400, iron_bar: 2 }, { gold: 600, iron_bar: 3 }], cap: [0, 2, 4, 5] };
const gupAtk = id => +(WEAPONS[id].atk * (1 + GUP.atk * gupLv(id))).toFixed(1), gupLv = id => (S.gup && S.gup[id]) || 0, gupMul = Wp => 1 + GUP.atk * gupLv(wpnId(Wp)), gupDef = (id, lv = gupLv(id)) => lv ? Math.max(1, Math.round(ARMOUR[id].def * GUP.def * lv)) : 0;
const eqBonus = k => Object.values(S.equip || {}).reduce((a, id) => a + ((id && ARMOUR[id] && (ARMOUR[id][k] || (k === 'dex' && ARMOUR[id].agi))) || 0) + (k === 'def' && id && ARMOUR[id] ? gupDef(id) : 0), 0);   // gear written as Agility counts as Dexterity
const heroStat = k => HERO_BASE[k] + ((S.hero.st || {})[k] || 0) + eqBonus(k);
const heroMax = () => Math.round((40 + heroStat('vit') * 8) * (1 + sk('hp') / 100)), heroDef = () => (heroStat('end') + eqBonus('def')) * stMul((window.scene && scene.p) || {}, 'def');
// ---------- skill trees (3 Dec 2026): six trees, permanent points, bought at home. Design: design/Skill_Tree_Design_v1.0.docx ----------
// Every node is data. fx names the effect it feeds (read anywhere with sk('name')); fx null means the game has no such mechanic yet, so the node shows as "coming later" and can't take points.
const SK_GATE = [0, 0, 2, 5, 9, 14, 18], SK_TIER = [0, 1, 2, 2, 3, 3, 3, 4, 4, 4, 4, 5, 6], SK_X = [0, 1.5, .75, 2.25, .25, 1.5, 2.75, 0, 1, 2, 3, 1.5, 1.5];
const SK_PAR = { 2: [1], 3: [1], 4: [2], 5: [3], 6: [3], 7: [4], 8: [4], 9: [5], 10: [6] }, P3 = [3, 6, 9], P4 = [4, 8, 12], P5 = [5, 10, 15], P2 = [2, 4, 6], P8 = [8, 16, 24];
const SK_TREES = {
  warrior: { name: 'Warrior', icon: 'act_attack', col: '#B5473C', blurb: 'Melee combat, blocking, parries and counterattacks.', n: [
    ['Iron Grip', 'Melee weapon damage +{v}%.', P3, 'melee_dmg'], ['Guard Stance', 'With a shield worn, take {v}% less damage.', P4, 'guard'], ['Edge Training', 'Melee critical hit chance +{v}%.', P2, 'melee_crit'],
    ['Perfect Timing', 'The perfect dodge window is {v} ms longer.', [20, 40, 60], 'perfect_ms'], ['Heavy Impact', 'Your charged melee blows fill a guardian\'s stagger bar {v}% faster.', [15, 30, 45], 'heavy_poise'], ['Sweeping Steel', 'Melee attack reach +{v}%.', P4, 'melee_reach'],
    ['Riposte', 'After a perfect dodge, your next melee blow within 3 seconds deals +{v}% damage.', [15, 30, 45], 'riposte'], ['Shield Discipline', 'After you are hit, take {v}% less damage for 2 seconds.', P5, 'braced'],
    ['Armour Breaker', 'Charged melee blows ignore {v}% of a foe\'s defence.', [10, 20, 30], 'heavy_pen'], ['Battle Rhythm', 'Charged melee blows charge {v}% faster.', [10, 20, 30], 'melee_charge'],
    ['Unbroken Resolve', 'After a perfect dodge or a charged melee blow, gain +10% melee damage for 5 seconds (once every 12 seconds).', [1], 'resolve'],
    ['Rootbreaker', 'A ground strike in front of you: 300% melee damage and heavy stagger. 60 second cooldown.', [1], 'ult']] },
  ranger: { name: 'Ranger', icon: 'act_target', col: '#3F8F8A', blurb: 'Ranged precision, projectiles and special ammunition.', n: [
    ['Steady Aim', 'Bow and sling damage +{v}%.', P3, 'ranged_dmg'], ['Quick Draw', 'Time between ranged attacks −{v}%.', P3, 'ranged_interval'], ['True Flight', 'Projectile speed +{v}%.', P8, 'proj_speed'],
    ['Keen Eye', 'Ranged critical hit chance +{v}%.', P2, 'ranged_crit'], ['Longshot', 'Ranged projectiles travel {v}% further.', P8, 'proj_range'], ['Specialist Quiver', 'Charged shots fly through {v} more foes.', [1, 2, 3], 'heavy_pierce'],
    ['Deadeye', 'Ranged critical hits deal +{v}% more damage.', [10, 20, 30], 'ranged_critmul'], ['Piercing Flight', 'Ranged projectiles ignore {v}% of enemy defence.', P4, 'ranged_pen'],
    ['Keep Distance', 'Ranged hits deal +{v}% damage to targets at least 5 tiles away.', P4, 'ranged_far'], ['Quick Reload', 'Charged shots charge {v}% faster.', [10, 20, 30], 'ranged_charge'],
    ['Unerring Shot', 'Every fourth basic ranged hit flies on through one more target. The count resets when the fight ends.', [1], 'unerring'],
    ['Briar Volley', 'Fire a fan of five shots the way you face, 90% ranged damage each (a target can be hit twice at most). 60 second cooldown.', [1], 'ult']] },
  arcanist: { name: 'Arcanist', icon: 'st_magic', col: '#7B5BB0', blurb: 'Magic damage, elemental effects and spell cooldowns.', n: [
    ['Arcane Focus', 'Staff damage +{v}%.', P3, 'magic_dmg'], ['Spellweaving', 'Time between magic attacks −{v}%.', P3, 'magic_interval'], ['Elemental Study', 'Burns, bleeds and other statuses you and your Bloombeast leave hurt {v}% more.', [10, 20, 30], 'st_dmg'],
    ['Lingering Magic', 'Statuses you and your Bloombeast leave last {v}% longer.', P8, 'st_long'], ['Expanded Sigil', 'Spell burst radius +{v}%.', P4, 'magic_area'], ['Conduit', 'Magic critical hit chance +{v}%.', P2, 'magic_crit'],
    ['Arcane Penetration', 'Magic attacks ignore {v}% of enemy defence.', P4, 'magic_pen'], ['Spell Echo', 'Every fifth magic attack deals an extra {v}% damage.', [20, 40, 60], 'echo'],
    ['Flow State', 'Charged magic blasts charge {v}% faster.', [10, 20, 30], 'magic_charge'], ['Elemental Precision', 'Magic blows that carry an element deal +{v}% to foes weak to it.', [10, 20, 30], 'el_prec'],
    ['Living Rune', 'A charged magic blast leaves a rune for 4 seconds, dealing 25% magic damage a second to foes on it (once every 12 seconds).', [1], 'rune'],
    ['Arcane Bloom', 'A blast on the nearest foe you aim at for 260% magic damage, carrying your weapon\'s element. 60 second cooldown.', [1], 'ult']] },
  beastmaster: { name: 'Beastmaster', icon: 'st_bond', col: '#4F7A5C', blurb: 'Your active companion: damage, support and switching.', n: [
    ['Wild Bond', 'Companion damage +{v}%.', P3, 'mon_dmg'], ['Guiding Hand', 'Companion takes {v}% less damage.', P3, 'mon_taken'], ['Shared Instinct', 'Your Bloombeast attacks {v}% more often.', P5, 'mon_aspd'],
    ['Pack Vitality', 'Companion maximum health +{v}%.', P4, 'mon_hp'], ['Natural Force', 'Your Bloombeast\'s attacks leave their status {v}% more often.', [20, 40, 60], 'mon_st'], ['Agile Partner', 'Companion movement speed +{v}%.', P4, 'mon_speed'],
    ['Protective Bond', 'Below half health, your Bloombeast takes {v}% less damage.', [10, 20, 30], 'mon_guard'], ['Training Insight', 'Your companion earns {v}% more XP on expeditions.', P5, 'mon_xp'],
    ['Coordinated Strike', 'Your hit primes a foe for 2 seconds: your Bloombeast\'s next hit on it deals +{v}% damage.', [10, 20, 30], 'prime'], ['Swift Exchange', 'A knocked-out Bloombeast gets back up after a room with {v}% more health.', [10, 20, 30], 'mon_revive'],
    ['Heart of the Pack', 'Every fifth hit your Bloombeast lands gives you both 10% damage reduction for 5 seconds (once every 12 seconds).', [1], 'pack'],
    ['Wild Accord', 'For 10 seconds your Bloombeast deals +40% damage and attacks 25% faster. 75 second cooldown.', [1], 'ult']] },
  survivor: { name: 'Survivor', icon: 'ic_heart', col: '#A9743A', blurb: 'Health, stamina, movement, healing and resilience.', par: { 2: [1], 3: [1], 4: [2], 5: [2], 6: [3], 7: [4], 8: [5], 9: [6], 10: [6] }, n: [
    ['Deep Roots', 'Maximum health +{v}%.', P4, 'hp'], ['Enduring Steps', 'You can dodge again {v}% sooner.', [5, 10, 15], 'dodge_cd'], ['Resilient Skin', 'Take {v}% less damage from hits.', P2, 'dmg_taken'],
    ['Second Wind', 'A perfect dodge heals {v}% of your health.', [2, 4, 6], 'perfect_heal'], ['Lightfoot', 'Your dodge carries you {v}% further.', [10, 20, 30], 'dodge_far'], ['Herbal Recovery', 'Food and potions heal you {v}% more.', P5, 'heal_food'],
    ['Long Stride', 'You move {v}% faster during fights.', P5, 'fight_speed'], ['Reflexes', 'Dodge keeps you safe for {v} ms longer.', [15, 30, 45], 'dodge_safe'],
    ['Hardy Spirit', 'Statuses on you and your Bloombeast end {v}% sooner.', [10, 20, 30], 'st_short'], ['Last Stand', 'Below a quarter health, take {v}% less damage.', P4, 'last_stand'],
    ['Barkskin', 'A perfect dodge gives you 15% damage reduction for 4 seconds (once every 12 seconds).', [1], 'barkskin'],
    ['Renewal', 'Restore 20% of your health and your Bloombeast\'s over 5 seconds. 90 second cooldown.', [1], 'ult']] },
  explorer: { name: 'Explorer', icon: 'nav_map', col: '#C28A2E', blurb: 'Expedition discovery, gathering and rewards.', par: { 2: [1], 3: [1], 4: [2], 5: [3], 6: [3], 7: [4], 8: [5], 9: [4], 10: [6] }, n: [
    ['Forager', '{v}% chance of one extra from anything you gather on an expedition.', P5, 'forage_extra'], ['Stone Sense', 'Mining on expeditions is {v}% quicker.', P4, 'mine_time'], ['Trailcraft', 'Chopping on expeditions is {v}% quicker.', P4, 'chop_time'],
    ['Prospector', 'Ore rocks have a {v}% chance of one extra ore.', P3, 'ore_extra'], ['Hidden Paths', 'The run map shows which dead ends hide a treasure chest, and chests hold {v}% more gold.', [10, 20, 30], 'hidden_paths'], ['Treasure Sense', 'Expedition foes drop {v}% more gold.', P5, 'gold_pct'],
    ['Rare Find', 'Ironbark and Glowroot seeds turn up {v}% more often.', [20, 40, 60], 'rare_find'], ['Careful Cleansing', 'Bloombeasts you free start {v} levels higher.', P2, 'free_lv'],
    ['Efficient Harvest', 'All gathering on expeditions is {v}% quicker.', P3, 'eff_harvest'], ['Relic Hunter', 'Treasure chests hold a found weapon {v}% more often.', [10, 20, 30], 'relic'],
    ['Root Cartographer', 'The run map shows what every room holds before you enter it.', [1], 'cartographer'],
    ['Harvest Surge', 'For 15 seconds, everything you gather on a run gives one extra. 90 second cooldown.', [1], 'ult']] },
};
const SKILLS = {};
for (const [t, D] of Object.entries(SK_TREES)) D.n.forEach(([name, desc, vals, fx], k) => { const i = k + 1, id = t + '_' + String(i).padStart(2, '0'), type = i === 11 ? 'keystone' : i === 12 ? 'ultimate' : 'passive', par = (D.par || SK_PAR)[i] || [];
  SKILLS[id] = { id, tree: t, i, name, desc, vals, fx, type, tier: SK_TIER[i], x: SK_X[i], max: type === 'passive' ? 3 : 1, cost: type === 'passive' ? 1 : type === 'keystone' ? 2 : 3, minSpend: SK_GATE[SK_TIER[i]],
    par: par.map(n => t + '_' + String(n).padStart(2, '0')), any: i === 11 ? [7, 8, 9, 10].map(n => t + '_' + String(n).padStart(2, '0')) : null, need: i === 12 ? [t + '_11'] : null }; });
const skS = () => S.skills || (S.skills = { v: 1, ranks: {}, ults: [null, null], bosses: {}, quests: {}, cd: {} });
const skRank = id => skS().ranks[id] || 0;
const skSpent = tree => Object.entries(skS().ranks).reduce((a, [id, r]) => a + (SKILLS[id] && (!tree || SKILLS[id].tree === tree) ? r * SKILLS[id].cost : 0), 0);
// points earned: one each even level, two for each guardian beaten for the first time, one for each first major quest. With the testing switch on you get the full 90.
const SK_MAX = 90, skEarned = () => S.freeMats ? SK_MAX : Math.min(SK_MAX, Math.floor(Math.min(100, S.hero.lv) / 2) + 2 * Object.keys(skS().bosses).length + Object.keys(skS().quests).length), skFree = () => Math.max(0, skEarned() - skSpent());
let SKC = null;
const skTree = fx => { if (!SKC) { SKC = {}; for (const [id, r] of Object.entries(skS().ranks)) { const n = SKILLS[id]; if (n && n.fx && r > 0) SKC[n.fx] = (SKC[n.fx] || 0) + n.vals[Math.min(r, n.vals.length) - 1]; } } return SKC[fx] || 0; };
const sk = fx => skTree(fx) + fedFx(fx);   /* the skill trees plus a run's Well Fed bonus (FED) */
const skText = (n, r) => n.desc.replace('{v}', n.vals[Math.max(1, Math.min(r, n.vals.length)) - 1]);
// why a rank can't be bought right now (null = it can)
function skWhy(id) { const n = SKILLS[id], r = skRank(id);
  if (!n.fx) return 'Coming in a later update.';
  if (r >= n.max) return 'Fully learned.';
  const miss = n.par.filter(p => !skRank(p)); if (miss.length) return 'Needs ' + miss.map(p => SKILLS[p].name).join(' and ') + '.';
  if (n.need && !skRank(n.need[0])) return 'Needs ' + SKILLS[n.need[0]].name + '.';
  if (n.any && !n.any.some(p => skRank(p) >= 2)) return 'Needs rank 2 in ' + n.any.map(p => SKILLS[p].name).join(', ').replace(/, ([^,]*)$/, ' or $1') + '.';
  if (skSpent(n.tree) < n.minSpend) return `Needs ${n.minSpend} points spent in ${SK_TREES[n.tree].name} (you have ${skSpent(n.tree)}).`;
  if (S.run) return 'Skills can only be learned at home.';
  if (skFree() < n.cost) return n.cost > 1 ? `Needs ${n.cost} skill points.` : 'No skill points to spend.';
  return null; }
function skBuy(id) { if (skWhy(id)) return false; const hm = heroMax(), mm = monMax(); skS().ranks[id] = skRank(id) + 1; bloomReward(0xa7ecff); SKC = null;
  S.hero.hp += heroMax() - hm; S.mon.hp += monMax() - mm;   // a bigger health bar keeps the health you were missing
  if (SKILLS[id].type === 'ultimate') hint('ultimate');
  if (SKILLS[id].type === 'ultimate') { const u = skS().ults, k = u.indexOf(null); if (k >= 0 && !u.includes(id)) u[k] = id; }
  save(); ui(); return true; }
const skResetFee = tree => { const pts = skSpent(tree); return pts ? 100 + 10 * pts : 0; };
function skReset(tree) { if (S.run) return toast('Skills can only be reset at home.'); const fee = skResetFee(tree); if (!fee) return; if (S.gold < fee) return toast(`You need ${fee}g to reset.`);
  S.gold -= fee; const K = skS(); for (const id of Object.keys(K.ranks)) if (!tree || (SKILLS[id] && SKILLS[id].tree === tree)) delete K.ranks[id];
  K.ults = K.ults.map(u => (u && skRank(u) ? u : null)); SKC = null; S.hero.hp = Math.min(S.hero.hp, heroMax()); S.mon.hp = Math.min(S.mon.hp, monMax()); save(); ui(); toast('Skill points refunded.'); }
function skBoss(id) { const K = skS(); if (K.bosses[id]) return; K.bosses[id] = 1; setTimeout(() => toast('First guardian victory: +2 skill points!', 2800), 2600); }
// what a weapon hit is made of once attributes and skills are counted: strength for melee, dexterity for ranged, intelligence for magic
// your attribute counts per hit in proportion to how slow the weapon is (a 0.5 s weapon gets it whole), so quick weapons don't out-damage
// better ones (balance audit, 5 Dec 2026: the Dagger was matching the Golden Sword)
// the 7 Dec 2026 audit (the developer's yes): your attribute counts STAT_PT a point and weapons hit harder, so a better weapon is a real step up
const STAT_PT = .6, STAT_SPEED = Wp => Math.max(.6, Math.min(2, (Wp.cd || .5) / .5));
function heroHit(Wp) { const k = Wp.kind; return { atk: (typeof chalTw === 'function' && chalTw('glass') ? 1.5 : 1) * (Wp.atk * gupMul(Wp) + heroStat(k === 'melee' ? 'str' : k === 'ranged' ? 'dex' : 'int') * STAT_PT * STAT_SPEED(Wp)) * (1 + sk(k + '_dmg') / 100) * (1 + (mastLv(wKind(Wp.id)) + mastFx(wKind(Wp.id), 'dmg')) / 100), crit: Math.min(75, sk(k + '_crit') + mastFx(wKind(Wp.id), 'crit')) / 100, mul: 1.5 + (k === 'ranged' ? sk('ranged_critmul') / 100 : 0) + mastFx(wKind(Wp.id), 'cm'), pen: Math.min(60, sk(k + '_pen') + mastFx(wKind(Wp.id), 'pen')) / 100 }; }
// the skill trees' timed effects (8 Dec 2026, every node finished): skBuf starts one, skHas asks whether it's running, skOnce keeps a once-every-N-seconds rule
const skBuf = (k, ms) => { const s = window.scene; if (s && s.time) (s.skb = s.skb || {})[k] = s.time.now + ms; };
const skHas = k => { const s = window.scene; return !!(s && s.time && s.skb && s.skb[k] > s.time.now); };
const skOnce = (k, ms) => { const s = window.scene; if (!s || !s.time) return false; const c = s.skc = s.skc || {}; if ((c[k] || 0) > s.time.now) return false; c[k] = s.time.now + ms; return true; };
const perfMs = () => PERFECT_MS + sk('perfect_ms');
const chargeSecs = () => { const h = held(), W = h && WEAPONS[h.id]; return HEAVY.charge * (1 - Math.min(50, W ? sk(W.kind + '_charge') : 0) / 100) * (W && mastLv(wKind(h.id)) >= 25 ? MAST_PERK[25].charge : 1); };
function heroTaken(dmg) { const cut = sk('dmg_taken') + (S.hero.hp < heroMax() * .25 ? sk('last_stand') : 0) + (S.equip && S.equip.hand && ARMOUR[S.equip.hand] ? sk('guard') : 0)
    + (skHas('braced') ? sk('braced') : 0) + (skHas('bark') ? 15 : 0) + (skHas('pack') ? 10 : 0) + (held() && WEAPONS[held().id] ? mastFx(wKind(held().id), 'cut') : 0);   /* Stalwart */
  if (sk('braced')) skBuf('braced', 2000);   /* Shield Discipline: the next 2 seconds after a hit */
  return Math.max(1, Math.round(dmg * (1 - Math.min(60, cut) / 100))); }
// a perfect dodge: Riposte, Unbroken Resolve, Barkskin and Second Wind
function skPerfect(sc) { if (sk('riposte')) skBuf('riposte', 3000); if (sk('resolve') && skOnce('resolve', 12000)) skBuf('resolve', 5000); if (sk('barkskin') && skOnce('bark', 12000)) skBuf('bark', 4000);
  if (sk('perfect_heal') && S.hero.hp > 0) { S.hero.hp = Math.min(heroMax(), S.hero.hp + heroMax() * sk('perfect_heal') / 100); ui(); } }
// what your blow is worth after Riposte, Unbroken Resolve and Spell Echo; a charged magic blast may leave a Living Rune
function skAtkMul(sc, Wp, heavy) { let m = 1;
  if (Wp.kind === 'melee') { if (skHas('riposte')) { m *= 1 + sk('riposte') / 100; sc.skb.riposte = 0; } if (skHas('resolve')) m *= 1.1; if (heavy && sk('resolve') && skOnce('resolve', 12000)) skBuf('resolve', 5000); }
  if (Wp.kind === 'magic' && sk('echo')) { sc.echoN = (sc.echoN || 0) + 1; if (sc.echoN % 5 === 0) m *= 1 + sk('echo') / 100; }
  if (heavy && Wp.kind === 'magic' && sk('rune') && skOnce('rune', 12000)) skRune(sc, Wp);
  return m; }
const skAimFoe = (s, range) => { const p = s.p, d = heroAim(s); let t = null, best = 1e9; for (const w of s.wilds || []) if (w.hp > 0) { const dx = w.x - p.x, dy = w.y - p.y, L = Math.hypot(dx, dy) || 1; if (L < range && (dx * d[0] + dy * d[1]) / L > .5 && L < best) { best = L; t = w; } } return t; };
function skRune(s, Wp) { const p = s.p, d = heroAim(s), t = skAimFoe(s, 120), x = t ? t.x : p.x + d[0] * 40, y = t ? t.y : p.y + d[1] * 40, per = Math.max(1, Math.round(heroHit(Wp).atk * .25));
  const g = s.add.ellipse(x, y - 1, 40, 18, 0x9C7BE0, .3).setStrokeStyle(1, 0xC9B4F2).setDepth(y - 2);
  s.time.addEvent({ delay: 1000, repeat: 3, callback: () => { for (const w of [...(s.wilds || [])]) if (w.hp > 0 && Math.hypot(w.x - x, (w.y - y) * 2) < 22) s.hitWild(w, per, s.p, false); } });
  s.time.delayedCall(4100, () => g.destroy()); }
const monMul = () => 1 + (sk('mon_dmg') + bondPct()) / 100 + heroStat('aff') * .02;
// ultimates: up to two equipped, each with its own cooldown (kept in the save so reloading doesn't refresh them)
const SK_ULT = {
  warrior_12: { cd: 60, need: 'melee', go(s, Wp) { const p = s.p, d = heroAim(s), H = heroHit(Wp), cx = p.x + d[0] * 20, cy = p.y - 4 + d[1] * 20; s.cam.shake(220, .009); sfx('crit'); s.fx(cx, cy - 6, 'rock_smash');
    for (const w of [...(s.wilds || [])]) if (w.hp > 0 && Math.hypot(w.x - cx, w.y - cy) < 40) { if (w.en && w.en.boss) w.poise = (w.poise || 0) + w.max * .15; s.hitWild(w, dmgCalc(H.atk * 3, wDef(w)), p, false, { kb: 3, heavy: true }); } } },
  arcanist_12: { cd: 60, need: 'magic', go(s, Wp) { const p = s.p, d = heroAim(s), H = heroHit(Wp), t = skAimFoe(s, 170), x = t ? t.x : p.x + d[0] * 48, y = t ? t.y : p.y + d[1] * 48;
    const G = runeOf(sockOf(wpnId(Wp))), el = G ? G.el : Wp.el || null; s.cam.shake(160, .006); sfx('magic'); s.fx(x, y - 12, 'magic_burst');
    for (const w of [...(s.wilds || [])]) if (w.hp > 0 && Math.hypot(w.x - x, w.y - y) < 40) s.hitWild(w, dmgCalc(H.atk * 2.6, wDef(w) * (1 - H.pen)), p, false, el ? { el, st: .5 } : { heavy: true }); } },
  beastmaster_12: { cd: 75, go(s) { skBuf('accord', 10000); sfx('sparkle'); if (s.mon) { s.fx(s.mon.x, s.mon.y - 14, 'level_up'); popNum(s, s.mon.x, s.mon.y - 40, 'Wild Accord!', '#F8D239', 8, 900); } } },
  survivor_12: { cd: 90, go(s) { sfx('sparkle'); s.fx(s.p.x, s.p.y - 14, 'level_up'); s.time.addEvent({ delay: 1000, repeat: 4, callback: () => { if (S.hero.hp > 0) S.hero.hp = Math.min(heroMax(), S.hero.hp + heroMax() * .04);
    if (!S.mon.down) S.mon.hp = Math.min(monMax(), S.mon.hp + monMax() * .04); popNum(s, s.p.x, s.p.y - 40, '+', '#7BD389', 10, 600); ui(); } }); } },
  explorer_12: { cd: 90, go(s) { skBuf('surge', 15000); sfx('sparkle'); popNum(s, s.p.x, s.p.y - 44, 'Harvest Surge!', '#F8D239', 8, 900); } },
  ranger_12: { cd: 60, need: 'ranged', go(s, Wp) { const p = s.p, d = heroAim(s), H = heroHit(Wp), a0 = Math.atan2(d[1], d[0]), g = 'v' + s.time.now;
  for (let i = -2; i <= 2; i++) { const a = a0 + i * .2; s.shoot(p.x + d[0] * 6, p.y - 10, Math.cos(a), Math.sin(a), { spd: 220 * (1 + sk('proj_speed') / 100), col: 0x4F7A5C, r: 2, dmg: H.atk * .9, from: 'hero', img: 'fx_pebble', fx: 'leaf_whirl', H, kind: 'ranged', grp: g }); } } } };
let skLast = 0;
function skUse(k) { const id = skS().ults[k], U = SK_ULT[id], s = window.scene; if (!U || !s || !s.shoot || modalOpen() || s.sleeping) return; if ((skS().cd[id] || 0) > 0 || Date.now() - skLast < 1000) return;
  const h = held(), Wp = h && WEAPONS[h.id]; if (U.need && (!Wp || Wp.kind !== U.need)) return toast(`Hold a ${U.need} weapon to use ${SKILLS[id].name}.`, 1600);
  if (s.p.act) return; skLast = Date.now(); skS().cd[id] = U.cd * 1000; U.go(s, Wp); skHud(); }
function skHud() { const K = skS(), box = $('ults'); if (!box) return; const key = K.ults.join(',') + (document.body.classList.contains('titling') ? 't' : '');
  if (box.dataset.k !== key) { box.dataset.k = key; box.innerHTML = K.ults.map((id, k) => id && SK_ULT[id] ? `<div class="ult" data-u="${k}" title="${SKILLS[id].name}" style="--c:${SK_TREES[SKILLS[id].tree].col}">${bl(SK_TREES[SKILLS[id].tree].icon, '1px', 'act')}<i class="cd"></i></div>` : '').join(''); }
  for (const el of box.children) { const id = K.ults[+el.dataset.u]; el.style.setProperty('--cd', Math.min(1, (K.cd[id] || 0) / (SK_ULT[id].cd * 1000)).toFixed(3)); } }
// where a bow or staff points: a drag on the attack button first, then the way you last moved (any angle), then the way you face
function heroAim(sc) { const a = aimPad || controls.pad.aim || (typeof mouse !== 'undefined' && mouse.aim(sc)) || sc.aim || DV[sc.p.dir]; const n = Math.hypot(a[0], a[1]) || 1; return [a[0] / n, a[1] / n]; }
// a small arrow at your feet shows where your attack will go while you hold any weapon (4 Dec 2026: melee too, not only bows, slings and staffs)
// ---------- memory and effects in big fights (4 Dec 2026) ----------
// ---------- worn gear (8 Dec 2026, the developer: "Put all of these in the game") ----------
// Every armour piece shows on the farmer. The developer's own pieces (WEAR_OWN) are worn as drawn. Every other piece is one of a few shapes
// (the developer's layers, the drawn head pieces from tools/art/draw_headgear.py, the shield) recoloured onto its material's ramp in the
// game (wearPaint: each colour's brightness, between the darkest and lightest of that picture's colours that take a material (ui_wear,
// tools/build/worn_gear.py), picks a step of the ramp; outlines, skin, a plume and horns stay). Leggings are the farmer's own trousers
// recoloured, drawn under boots and tunic. Heavy plate: the iron helm (copper and iron) or the plumed helm (gold and on), chestplate, iron
// boots, the shield's shape. Light leather: hood, leather vest, trousers, leather boots. Robes: wizard hat, wool cloak, breeches, fibre
// boots. Elemental: horned helm and iron plate in the element's colours.
const WEAR = JSON.parse(ASSETS.ui_wear || '{}');
// The game's palette (art/fablemon_sampled_palette.gpl), 17 Dec 2026, the developer: "recolour to fit the games colour palette".
// The armour, shields and weapons drawn below in code keep the game's metal ramps (WEAR_RAMP) and whatever colours the picture they
// sit on already had; every other colour they bring is moved to the nearest palette colour (palFix), so nothing new is off-palette.
const GPL = [0x3a3a50, 0x46465e, 0x565972, 0x6c6e85, 0x7d7f99, 0x8b8bab, 0x9da3b7, 0xb2aecb, 0xc6bdd5, 0xd8d0e0, 0xebe4f2, 0xf8f8f8, 0x37854e, 0x479757, 0x53a65d, 0x1a5249, 0x17704b, 0x268b49, 0x49a92f, 0x64b63b, 0x9bc246, 0x34555d, 0x3a93b0, 0x3ca3b2, 0x5bc9d2, 0x6b4b30, 0x7b5b3a, 0xaa8f5a, 0xca8854, 0xe6ae55, 0xe8bb5b, 0x5c4a44, 0x6b5052, 0xa85f46, 0xb5754d, 0xc18452, 0xdaa463, 0xe0b870, 0x5e5051, 0x716467, 0x978072, 0xb69c85, 0xc3ac90, 0x6b383b, 0x7d3846, 0x943c3f, 0xa14f44, 0xab4a36, 0xaa5e56, 0xb57972, 0xbf8b78, 0xc49d85, 0xcb2a2a, 0x941366, 0xf2b22b, 0xf8d239];
const _palNear = new Map();
function palNear(c) { let b = _palNear.get(c); if (b !== undefined) return b; const r = c >> 16, g = c >> 8 & 255, bl = c & 255; let best = 1e9;
  for (const q of GPL) { const dr = r - (q >> 16), dg = g - (q >> 8 & 255), db = bl - (q & 255), rm = (r + (q >> 16)) / 2, d = (2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db; if (d < best) { best = d; b = q; } }
  _palNear.set(c, b); return b; }
let _palKeep = null;
function palKeep() { if (_palKeep) return _palKeep; const k = new Set(GPL); let ramps = null; try { ramps = WEAR_RAMP; } catch (e) { return k; }
  for (const R of Object.values(ramps)) for (const q of R) k.add(q[0] << 16 | q[1] << 8 | q[2]); return (_palKeep = k); }
function palColours(c) { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, o = new Set(); for (let i = 0; i < d.length; i += 4) if (d[i + 3]) o.add(d[i] << 16 | d[i + 1] << 8 | d[i + 2]); return o; }
function palFix(c, keep) { const g = c.getContext('2d'), im = g.getImageData(0, 0, c.width, c.height), d = im.data, base = palKeep();
  for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const q = d[i] << 16 | d[i + 1] << 8 | d[i + 2]; if (base.has(q) || (keep && keep.has(q))) continue;
    const n = palNear(q); d[i] = n >> 16; d[i + 1] = n >> 8 & 255; d[i + 2] = n & 255; }
  g.putImageData(im, 0, 0); return c; }
const palHex = c => palNear(c);   // a colour drawn straight onto the screen (trails, sparks)
// Rootwood guardian. Native pixels, with the same anchors as draw_headgear.py and draw_held.py.
const BRIAR_COLOURS = {
  o:'#3a3a50', d:'#63424d', b:'#985b49', w:'#c98659', a:'#e5a965', y:'#ffda83',
  f:'#426252', g:'#668638', l:'#a8c94f', r:'#b12847', p:'#ff6061', m:'#80c783', h:'#e0f8ad'
};
function briarSprite(size, parts, flip = false) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  for (const [left, top, rows, reflect] of parts) rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      if (row[i] === '.') continue;
      const x = reflect ? size - 1 - left - i : left + i;
      g.fillStyle = BRIAR_COLOURS[row[i]];
      g.fillRect(flip ? size - 1 - x : x, top+j, 1, 1);
    }
  });
  return palFix(c);
}
function briarHead(crown, dir) {
  const side = dir === 'left' || dir === 'right', back = dir === 'up', parts = [];
  const pair = (x,y,rows) => { parts.push([x,y,rows], [x,y,rows,true]); };
  if (!crown) {
    if (side) parts.push([7,12,[
      '......ooooooo','....oowwwwbbboo','...owwaawbbbwbbo','..owwwwbbdbbwwbbo',
      '.owwbbbdwwbbdbbdo','.obbddwwwwbbdbbdo','obddwwwbbdbbwwbbdo','odwwbbbdwbbbdwbbdo',
      'owbbddwwwwbbddbbdo','obddwwwbbbdwbbdddo','oooobbbddwwwbbdbdo','....ooodwwbbbdbbdo',
      '.......oobbdwwbbdo','.........odwwbbdo','..........obbbdo','...........oooo'
    ]]);
    else {
      pair(7,12,['.......oo','.....oowa','...oowbww','..owwwdbw','.owwbdwwb','.obbdwwbb',
        'owbdwwbbd','obdwwbbdw','odwwbbdww','owbbddwwb','obbdbbbdd','obdoooooo']);
      if (back) pair(7,22,['obbddwwbb','odwwbdbbw','.obbwwdbb','.odbbbwdd','..ooodbbb','.....oooo']);
      else pair(7,23,['obdo','.odo','.odo','..o']);
    }
    const branch = ['..oo','o.oao','oaowo','.obawo','..oodo','....o'];
    if (side) parts.push([7,11,branch,true]); else pair(5,11,branch);
  }
  const leaf = ['...ooooo','.oolllggo','olggoogfo','ogoofgfo','oo..ooo'];
  const berries = ['.oo.','opro','orro','.oo.'];
  if (crown) {
    pair(7,16,['.o....o','.og..og..','oogooogo.','ogllggogo','.ofggglll','..oooffgg','.....oooo']);
    if (side) parts.push([19,18,berries]);
    else pair(5,18,['.oo','opro','orro','.oo']);
  }
  if (side) parts.push([10,16,leaf],[7,17,berries]);
  else {
    pair(7,16,leaf);
    if (!back) parts.push([14,17,berries]);
    else pair(13,18,['oog','ogf','oo.']);
  }
  return briarSprite(32,parts,dir === 'right');
}
const BRIAR_BLADE = [
  '............oo','...........oho','........o.ohmo','........oohmo','.......ohhmo',
  '......ohhmmmo','..o..ohhmoooo','..ogohhmo','.olgromo','..oprrogo',
  '.owborrogo','.owbo.ooo','oabo','ooo'
];
function briarSword(view) {
  return briarSprite(24,view === 'front' ? [[0,0,BRIAR_BLADE]] : [[0,0,[
    '....oo...o','...olgo.omo..oo','..oorroohmooohooo','odwbprrhhhhhhhhhmo',
    'oooorrommmmmmmmoo','...oggoooomoooo','....oo....o'
  ]]]);
}
const BRIAR_ICONS = {
  bw_helm:['...o...oo...o...','o.oaooowwoooao.o','oaowowwbbwwowoao','.owbowbwwbowbwo','..odwwbbbbwwdo',
    '..oogggppgggoo','.olllgprrpglllo','ogggoforrofogggo','oooowwboobwwoooo',
    '.owwbboooobbwwo','.obbooddddoobbo','.odoodooooododo','..odo......odo','...o........o'],
  bw_chest:['...oo......oo','..olgoooooolgo','.ollgwwddwwgllo','olggfbwwwwbfgglo','ogoogdbwwbdgoogo','ooogowbddbwogooo',
    '..oobwwbbwwboo','...oddbwwbddo','...obboyyobbo','...oddoaaoddo','..obwwoooowwbo','..owbdbwwbdbwo','..obgobwwbogbo','..ogo.obbo.ogo','...o...oo...o'],
  bw_boots:['.oooooo..oooooo','.owwwbo..owwwbo','.obbbdo..obbbdo','.oddaao..oddaao','.oawdbo..oawdbo','.obwado..obwado','.oaawbo..oaawbo',
    '.owbbdo..owbbdo','oawwbbo.oawwbbo','owbbbdo.owbbbdo','odddddo.odddddo','ooooooo.ooooooo'],
  bramble_crown:['..o..........o','.ogo........ogo','oggoo......ooggo','ogfo..o..o..ofgo','.orpoogoogoorpo','.orroglrrlgorro',
    '..oglgprrpglgo','...ooforrofoo','......orro','.......oo'],
  brambleheart:BRIAR_BLADE
};
for (const [id, rows] of Object.entries(BRIAR_ICONS)) {
  const x = Math.floor((16-Math.max(...rows.map(r => r.length)))/2);
  ASSETS['i_'+id] = briarSprite(16,[[x,Math.floor((16-rows.length)/2),rows]]).toDataURL();
}

// Keep the original per-frame occlusion masks (hands, tools and legs can cross the armour).
// Work in local bounds so the decoration travels with the animation.
function briarTrim(c, boots) {
  const ctx = c.getContext('2d'), im = ctx.getImageData(0,0,c.width,c.height), d = im.data;
  const ramp = WEAR_RAMP.bark, colours = ['d','d','b','w','a'];
  const rgb = Object.fromEntries(Object.entries(BRIAR_COLOURS).map(([k,v]) =>
    [k, v.slice(1).match(/../g).map(h => parseInt(h,16))]));
  for (let top=0; top+64<=c.height; top+=64) for (let left=0; left+48<=c.width; left+=48) {
    const pixels = [];
    let x0=48, x1=-1, y0=64, y1=-1;
    for (let y=0; y<64; y++) for (let x=0; x<48; x++) {
      const i=((top+y)*c.width+left+x)*4;
      if (!d[i+3]) continue;
      const shade=ramp.findIndex(([r,g,b]) => d[i]===r && d[i+1]===g && d[i+2]===b);
      if (shade<0) {
        if (boots && d[i]===255 && d[i+1]===203 && d[i+2]===176) d.set(rgb.d,i);
        continue;
      }
      x0=Math.min(x,x0); x1=Math.max(x,x1); y0=Math.min(y,y0); y1=Math.max(y,y1);
      pixels.push([i,x,y,shade]);
    }
    for (const [i,x,y,shade] of pixels) {
      const dx=Math.abs(x-(x0+x1)/2), row=y-y0, height=y1-y0+1;
      let colour=colours[shade];
      if (boots) {
        const phase=(x-x0)%5;
        if (row<height-1 && (row===1+Math.floor(phase/2) || row===3-Math.floor(phase/2))) colour=shade<1?'b':'a';
      } else if (row<4 && dx >= (x1-x0)*.26) {
        colour='fggll'[shade];
      } else if (row===Math.floor(height*.7)) {
        colour='d';
      } else if ((row+Math.floor(dx/2))%3===0) colour=shade<2?'d':'b';
      d.set(rgb[colour],i);
    }
  }
  ctx.putImageData(im,0,0);
  return c;
}

// Native head cells. Keep the original iron template available for other tiers and guardian recolours.
const forgedHelms = {
  copper_helm: {
    palette: ['#3a3a50','#693c39','#974a32','#c96e40','#e99b58','#ffcf84','#805041'],
    dome: ['......oooo','....oo5444','...o544433','..o5443333','..o4433333','..o3322222','..o1166666','..o5611656','.o44444444','o533333333','oooooooooo'],
    front: ['..o16o','...o6o','...o1o','....o'],
    back: ['..o2222222','...o111111','....oooooo'],
    side: ['......oooooooo','....oo54443333oo','...o544433333322o','..o5444333333222o','..o4433333333222o','..o3322222222222o','..o1666666666666o','..o5611656116511o','.o444444444433332o','o53333333333322222o','ooooooooooooooooooo','........o16o2222o','........o56o111o','........o16oooo','.........oo'],
    icon: ['.....oooooo','...oo544433oo','..o5444333322o','..o4433333222o','..o3322222222o','..o1656666511o','.o444444444332o','o53333333332222o','oooooooooooooooo','..o16o1111o61o','...o6o....o6o','...oo......oo']
  },
  iron_helm: {
    palette: ['#3a3a50','#51546e','#747b99','#9fa8c2','#c5cde0','#edf1fc','#d69a58'],
    dome: ['........oo','.......o54','.....oo452','....o34252','...o443252','..o5433252','..o4333252','..o3333252','..o2222242','..o1661121','..o4333343'],
    front: ['..o32ooo42','..o32o.o32','..o23o..oo','..o22o','..o12o','...o1o','....o'],
    back: ['..o2222222','..o1333333','..o2222222','...o111111','....oooooo'],
    side: ['.........ooo','.......oo542o','.....oo543222oo','....o5433333222o','...o543333333222o','..o5433333333222o','..o4333333333222o','..o4333333332222o','..o2222222222222o','..o1111661111111o','.o44333333333332o','.o32oooo332o2222o','.o2o..o432o33332o','..o...o232o2222o','........o232o1o','........o22ooo','........o1o','.........o'],
    icon: ['.......oo','.....oo54oo','....o432523o','...o54325222o','..o5433252222o','..o4333242222o','.o211611216112o','.o443333433332o','.o32ooo42ooo32o','.o32o1o32o1o22o','.o22o.o32o.o22o','.o12o..oo..o21o','..o1o......o1o','...o........o']
  }
};
function forgedSprite(id,dir) {
  const design=forgedHelms[id], icon=dir==='icon', size=icon?16:32;
  const c=document.createElement('canvas'); c.width=c.height=size;
  const g=c.getContext('2d'), side=dir==='left'||dir==='right';
  const rows=icon?design.icon:side?design.side:design.dome.concat(dir==='up'?design.back:design.front);
  const top=icon?Math.floor((16-rows.length)/2):id==='iron_helm'?10:12;
  rows.forEach((row,y)=>{
    for(let i=0;i<row.length;i++){
      if(row[i]==='.') continue;
      const x=icon?i:i+6;
      g.fillStyle=design.palette[row[i]==='o'?0:row[i]];
      g.fillRect(dir==='right'?31-x:x,top+y,1,1);
      if(!icon&&!side) g.fillRect(31-x,top+y,1,1);
    }
  });
  return palFix(c);
}
for(const id of Object.keys(forgedHelms)){
  ASSETS['i_'+id]=forgedSprite(id,'icon').toDataURL();
  for(const dir of ['down','left','right','up'])
    ASSETS['hg_forged_'+id+'_'+dir]=forgedSprite(id,dir).toDataURL();
}

const WEAR_OWN = new Set(['straw_hat', 'stone_helm', 'leather_cap', 'iron_helm', 'flower_crown', 'fiber_tunic', 'bark_armour', 'leather_vest', 'wool_cloak', 'iron_chestplate', 'fiber_boots', 'leather_boots', 'iron_boots', 'wooden_shield']);
const WEAR_RAMP = {
  copper: [[96, 48, 40], [130, 66, 46], [166, 90, 54], [198, 118, 66], [226, 150, 88], [244, 190, 126]],
  iron: [[70, 72, 94], [86, 89, 114], [125, 127, 153], [157, 163, 183], [198, 189, 213]],
  gold: [[116, 78, 34], [156, 110, 36], [198, 148, 42], [228, 184, 62], [244, 212, 102], [254, 234, 156]],
  steel: [[54, 66, 92], [78, 92, 124], [104, 122, 156], [136, 156, 190], [172, 190, 220], [210, 222, 242]],
  mithril: [[56, 74, 104], [74, 110, 140], [92, 150, 170], [124, 190, 200], [166, 222, 226], [210, 242, 240]],
  adamantite: [[70, 30, 56], [104, 36, 70], [140, 46, 86], [176, 64, 100], [208, 98, 124], [232, 146, 160]],
  rootsteel: [[36, 64, 44], [48, 92, 52], [70, 124, 60], [104, 156, 68], [150, 186, 82], [214, 204, 104]],
  hunter: [[70, 44, 40], [107, 56, 59], [168, 95, 70], [181, 117, 77], [193, 132, 82], [218, 164, 99]],
  ranger: [[40, 58, 44], [58, 82, 52], [84, 108, 60], [112, 132, 72], [146, 158, 96], [182, 186, 130]],
  pathfinder: [[70, 40, 48], [92, 74, 68], [125, 56, 70], [161, 79, 68], [181, 121, 114], [214, 160, 140]],
  apprentice: [[80, 34, 46], [125, 56, 70], [148, 60, 63], [203, 42, 42], [226, 96, 80], [240, 150, 120]],
  scholar: [[40, 60, 80], [52, 85, 93], [60, 130, 150], [60, 163, 178], [91, 201, 210], [170, 230, 232]],
  magus: [[70, 40, 96], [96, 54, 132], [126, 76, 164], [160, 104, 190], [196, 140, 214], [228, 186, 236]],
  ember: [[80, 30, 40], [125, 56, 70], [203, 42, 42], [230, 96, 50], [242, 178, 43], [250, 220, 120]],
  frost: [[52, 86, 120], [68, 120, 158], [92, 160, 190], [128, 196, 214], [176, 224, 234], [226, 246, 250]],
  leaf: [[36, 60, 50], [52, 85, 93], [55, 133, 78], [100, 182, 59], [160, 210, 100], [220, 236, 160]],
  shade: [[40, 30, 58], [62, 42, 88], [86, 58, 120], [114, 80, 150], [146, 110, 180], [186, 150, 210]],
  fiber: [[107, 80, 82], [123, 91, 58], [151, 128, 114], [182, 156, 133], [195, 172, 144]],
  leather: [[80, 46, 40], [107, 56, 59], [168, 95, 70], [193, 132, 82], [218, 164, 99]],
  bark: [[70, 52, 48], [92, 74, 68], [107, 56, 59], [123, 91, 58], [170, 143, 90]],
  navy: [[36, 40, 64], [48, 56, 88], [62, 74, 110], [86, 100, 140], [120, 134, 170]] };
// the later light and robe lines wear the hidden metals' colours, as their icons do
Object.assign(WEAR_RAMP, { stalker: WEAR_RAMP.steel, windrunner: WEAR_RAMP.mithril, nightstalker: WEAR_RAMP.adamantite, rootwarden: WEAR_RAMP.rootsteel,
  sage: WEAR_RAMP.steel, starweaver: WEAR_RAMP.mithril, archmage: WEAR_RAMP.adamantite, rootmage: WEAR_RAMP.rootsteel });
// Shield faces share native pixels between inventory, front and back. Edge views
// are separate drawings so the rim and grip remain legible in profile.
const shieldArt = {
  copper_shield: {
    face: ['..ooooo..','.ohhhhao.','ohkdakdao','ohdkwkdbo','ohkwywkao','oadkwkdbo','obkdakdbo','.oabbbao.','..ooooo..'],
    edge: ['.oo.','ohao','ohbo','oabo','oybo','oabo','oabo','obdo','.oo.']
  },
  iron_shield: {
    face: ['ooooooooo','ohhhhhhao','ohdsssdbo','oasdhdsao','oahhhhhao','oasdhdsao','obsdhdsbo','.obdhdbo.','..obabo..','...obo...','....o....'],
    edge: ['oooo','ohso','ohso','oaso','ohso','oaso','oaso','.obo','.obo','.obo','..o.']
  },
  gold_shield: {
    face: ['.oo.oyo.oo.','.oyoyhyoyo.','oahyyyyyhao','oybadhdabyo','oabdhchdbao','oabdmcmdbao','.obadhdabo.','..oybybyo..','...oyayo...','....obo....','.....o.....'],
    edge: ['.oyo.','.oho.','oahbo','oyabo','ocabo','omabo','oyabo','.oabo','.obo.','..ob.','..o..']
  },
  steel_shield: {
    face: ['.ooooooooo.','ohhhhaaahao','ohsnnannsbo','oasnnhnnsbo','oashhwhhsbo','oasnnhnnsbo','oasnnhnnsbo','oasnnhnnsbo','obsnnannsbo','obbbbbbbbbo','.ooooooooo.'],
    edge: ['.ooo.','ohaso','ohsbo','oasbo','ohhbo','oasbo','oasbo','oasbo','oasbo','obdbo','.ooo.']
  },
  mithril_shield: {
    face: ['o....o....o','oho.oho.oho','oahohchohao','.oahcmchao.','ohoahmhaoho','.oahcmchao.','..oahmhao..','.ohobmboho.','..o.obo.o..','....oao....','.....o.....'],
    edge: ['...o.','..oho','.ohbo','ohabo','oahbo','ohabo','.oabo','..obo','..obo','..obo','...o.']
  },
  adamantite_shield: {
    face: ['oao.ooo.oao','oahohahohao','.oadrrrdao.','oabdryrdbao','obdrywyrdbo','obbdryrdbbo','.oabdrdbao.','.oobadaboo.','...obabo...','....obo....','.....o.....'],
    edge: ['..oao','.ohbo','.oabo','orabo','oyabo','orabo','.oabo','..obo','.oabo','..obo','...o.']
  },
  rootsteel_shield: {
    face: ['.oo.oyo.oo.','olgoyhyoglo','oglhgyghlgo','.oglhyhlgo.','ogggyyygggo','ofgoywyogfo','.ofgyyygfo.','.oogayagoo.','...ogygo...','....obo....','.....o.....'],
    edge: ['.oyo.','..ogo','.olgo','olhgo','ogybo','oyabo','ogabo','.ogbo','..ogo','..obo','...o.']
  },
  wooden_shield: {
    face: ['..ooooo..','.owkawko.','owdkakdko','okdkakdko','owwwywwko','okdkakdko','okdkakdko','.okkwkdo.','..ooooo..'],
    edge: ['.o.','owo','oko','oko','owo','oko','oko','odo','.o.']
  },
  ironbark_shield: {
    face: ['...ooooo...','..ohhhhao..','.oakdwkdao.','ohwkdwkdkbo','oadkdsdkdao','oawdshsdwbo','oadkdsdkdbo','obwkdwkdkbo','.obkdwkdbo.','..oabbbao..','...ooooo...'],
    edge: ['.ooo','ohso','oako','oako','oabo','ohbo','oabo','oako','obko','obso','.oo.']
  },
  mirewillow_shield: {
    face: ['...oo.oo...','.ooglolgoo.','ogllgoglggo','ogggfofggfo','ofgfuwwfgfo','ofgfwywfgfo','ofggowoggfo','.ofgguggfo.','.ooffuffoo.','...okuko...','....ooo....'],
    edge: ['..oo','olgo','ogfo','ogfo','owfo','oyfo','owfo','ogfo','.ofo','.oko','..o.']
  },
  rootwood_crest: {
    face: ['.....o.....','..o.olo.o..','.ologggolo.','owgglylggwo','okogyyygoko','okkwgygwkko','.okkwuwkko.','.owkwuwkwo.','..okuuuko..','...owkwo...','....ooo....'],
    edge: ['..o.','.olo','olgo','ogko','oyko','ogko','owko','owko','.oko','.oko','..o.']
  }
};
// A shield's inventory icon at a full icon's size (17 Dec 2026, the developer: "Yes enlarge them"; the faces filled only 9-11 px of the
// 16 px square). The face is doubled twice with the Scale2x rule (diagonals stay smooth), each icon pixel then takes the colour that
// covers most of its share, and the outer ring is the slate outline again: drawn at the icon's own pixel, no stretched pixels.
function shieldIconRows(rows, size = 15) {
  const w = Math.max(...rows.map(r => r.length)), edge = (g, y, x) => [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([i, j]) => !g[y + j] || g[y + j][x + i] === undefined || g[y + j][x + i] === '.');
  let g = rows.map(r => r.padEnd(w, '.').split('')); g = g.map((r, y) => r.map((ch, x) => ch === 'o' && edge(g, y, x) ? '.' : ch));   // the outline comes off, and goes back on one pixel wide at the end
  { const ys = g.map((r, y) => r.some(ch => ch !== '.') ? y : -1).filter(y => y >= 0), xs = [...Array(w).keys()].filter(x => g.some(r => r[x] !== '.'));
    g = g.slice(ys[0], ys[ys.length - 1] + 1).map(r => r.slice(xs[0], xs[xs.length - 1] + 1)); }
  const up = g => { const H = g.length, W = g[0].length, at = (y, x) => (g[y] && g[y][x] !== undefined ? g[y][x] : '.'), o = Array.from({ length: H * 2 }, () => Array(W * 2));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const E = g[y][x], B = at(y - 1, x), D = at(y, x - 1), F = at(y, x + 1), Hh = at(y + 1, x);
      o[2 * y][2 * x] = D === B && B !== F && D !== Hh ? D : E; o[2 * y][2 * x + 1] = B === F && B !== D && F !== Hh ? F : E;
      o[2 * y + 1][2 * x] = D === Hh && D !== B && Hh !== F ? D : E; o[2 * y + 1][2 * x + 1] = Hh === F && D !== Hh && B !== F ? F : E; }
    return o; };
  g = up(up(g)); const H4 = g.length, W4 = g[0].length, k = (size - 2) / Math.max(H4, W4), oh = Math.max(1, Math.round(H4 * k)), ow = Math.max(1, Math.round(W4 * k)), out = [];
  for (let y = 0; y < oh; y++) { let row = ''; for (let x = 0; x < ow; x++) { const n = {};
      for (let v = Math.floor(y * H4 / oh); v < Math.ceil((y + 1) * H4 / oh); v++) for (let u = Math.floor(x * W4 / ow); u < Math.ceil((x + 1) * W4 / ow); u++) n[g[v][u]] = (n[g[v][u]] || 0) + 1;
      let best = '.', bn = -1; for (const [ch, m] of Object.entries(n)) if (m > bn || (m === bn && ch !== '.')) { best = ch; bn = m; } row += best; }
    out.push(row); }
  const P = ['.'.repeat(ow + 2), ...out.map(r => '.' + r + '.'), '.'.repeat(ow + 2)].map(r => r.split(''));
  return P.map((r, y) => r.map((ch, x) => ch === '.' && [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([i, j]) => P[y + j] && P[y + j][x + i] && P[y + j][x + i] !== '.') ? 'o' : ch).join(''));
}
function drawShield(id,dir) {
  const icon=dir==='icon', side=dir==='left'||dir==='right';
  const design=shieldArt[id], rows=icon?shieldIconRows(design.face):side?design.edge:design.face;
  const metal=WEAR_RAMP[id.split('_')[0]]||WEAR_RAMP.bark;
  const ink={o:'#3a3a50',d:'#524052',k:'#87503c',w:'#bd7844',u:'#e8b573',
    s:'#8590a7',n:'#414865',y:'#ffd46e',c:'#c8fbf1',m:'#3abcb7',r:'#db4351',
    f:'#305047',g:'#619040',l:'#b1d25c'};
  for(const [symbol,i] of [['b',1],['a',metal.length-2],['h',metal.length-1]])
    ink[symbol]='rgb('+metal[i].join(',')+')';
  if(id==='mirewillow_shield') ink.w='#fff6de';
  if(id==='ironbark_shield') Object.assign(ink,{a:'#95a1af',h:'#cdd4df',b:'#62647a'});
  const c=document.createElement('canvas'); c.width=c.height=icon?16:32;
  const ctx=c.getContext('2d');
  const cx=icon?8:side?8:dir==='up'?16:26;
  const cy=icon?8:dir==='up'?24:25;
  const left=cx-Math.floor(rows[0].length/2), top=cy-Math.floor(rows.length/2);
  rows.forEach((row,y)=>{
    for(let x=0;x<row.length;x++){
      if(row[x]==='.') continue;
      ctx.fillStyle=ink[row[x]];
      ctx.fillRect(dir==='right'?31-left-x:left+x,top+y,1,1);
    }
  });
  return palFix(c);
}
for(const id of Object.keys(shieldArt)){
  ASSETS['i_'+id]=drawShield(id,'icon').toDataURL();
  ITEMS[id].icon='i_'+id;
  for(const d of ['down','left','right','up'])
    ASSETS['hg_guard_'+id+'_'+d]=drawShield(id,d).toDataURL();
}

// guardian armour: the shape and colours it's worn in; null = not shown yet (the crown waits for a drawn head piece)
const WEAR_GUARD = { padded_cap: { shape: 'hood', mat: 'fiber' }, padded_jacket: { shape: 'leather_vest', mat: 'fiber' }, hollis_coat: { shape: 'wool_cloak', mat: 'navy' }, swiftstep_boots: { shape: 'leather_boots', mat: 'iron' }, champion_horns: { shape: 'horns', mat: 'leather' }, laurel_wreath: { shape: 'wreath', mat: 'leaf' }, bw_helm: { shape: 'bw_helm', mat: 'bark' }, bw_chest: { shape: 'bark_armour', mat: 'bark' }, bw_boots: { shape: 'leather_boots', mat: 'bark' }, bramble_crown: { shape: 'bramble_crown', mat: 'bark' },
  bm_helm: { shape: 'iron_helm', mat: 'frost' }, bm_boots: { shape: 'leather_boots', mat: 'leaf' } };   /* the Hollows' gear (10 Dec 2026) */
const WEAR_LEGS = { fiber_leggings: 'fiber', leather_leggings: 'leather', bark_greaves: 'bark', iron_greaves: 'iron', padded_trousers: 'fiber' };
const WEAR_PC = { helm: 'iron_helm', chestplate: 'iron_chestplate', greaves: 'legs', boots: 'iron_boots', shield: 'wooden_shield', hood: 'hood', jerkin: 'leather_vest',
  trousers: 'legs', hat: 'wizard_hat', robe: 'wool_cloak', breeches: 'legs', slippers: 'fiber_boots' };
// what a piece looks like on you: { shape, mat } (mat null: its own picture as drawn); null if it doesn't show (charms, rings)
function wearOf(id) {
  const A = ARMOUR[id]; if (!A || !['head', 'body', 'legs', 'feet', 'hand'].includes(A.slot)) return null;
  if (Object.hasOwn(shieldArt,id)) return { shape: 'guard_'+id, mat: null };
  if (Object.hasOwn(forgedHelms,id)) return { shape: 'forged_'+id, mat: null };
  if (WEAR_OWN.has(id)) return { shape: id, mat: null };
  if (WEAR_GUARD[id] !== undefined) return WEAR_GUARD[id];
  if (WEAR_LEGS[id]) return { shape: 'legs', mat: WEAR_LEGS[id] };
  const m = /^(?:elm_)?([a-z]+)_([a-z]+)$/.exec(id); if (!m) return null; let [, mat, pc] = m, shape = WEAR_PC[pc];
  if (!shape || !WEAR_RAMP[mat]) return null;
  if (id.startsWith('elm_') && pc === 'helm') shape = 'horned_helm';
  else if (pc === 'helm' && !['copper', 'iron'].includes(mat)) shape = mat === 'steel' ? 'plumed_helm' : mat === 'adamantite' ? 'horned_helm' : 'iron_helm';
  else if (pc === 'boots' && WEAR_RAMP[mat] && ['hunter', 'ranger', 'pathfinder', 'stalker', 'windrunner', 'nightstalker', 'rootwarden'].includes(mat)) shape = 'leather_boots';
  return { shape, mat };
}
const _wearSrc = {};
// the picture key for a worn piece on a farmer sheet (body, legs, feet) or facing a way (head, shield); made on first ask
function wearKey(id, sub) {
  const w = id && wearOf(id); if (!w) return null; const sl = ARMOUR[id].slot;
  const k = w.shape === 'legs' ? `lg_${id}_${sub}` : sl === 'head' || sl === 'hand' ? (w.mat ? `hgw_${id}_${sub}` : `hg_${w.shape}_${sub}`) : (w.mat ? `aw_${id}_${sub}` : `ar_${w.shape}_${sub}`);
  if (!_wearSrc[k] && w.mat) _wearSrc[k] = { ...w, id, sub, head: sl === 'head' || sl === 'hand' };
  return k;
}
// armour layer sheets are 7 MB each once decoded; only the ones you wear are kept
const armourWorn = k => !!S && !!S.equip && Object.values(S.equip).some(id => { const w = id && wearOf(id); if (!w) return false;
  return w.mat ? k.startsWith('aw_' + id + '_') || k.startsWith('lg_' + id + '_') : k.startsWith('ar_' + w.shape + '_'); });
const _arLoading = new Set();
// recolour a picture onto a material: each colour that isn't kept takes the ramp step its brightness falls on
function wearPaint(src, shape, mat, legsOnly) {
  const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0);
  const im = g.getImageData(0, 0, c.width, c.height), d = im.data, R = WEAR_RAMP[mat], W = WEAR[shape] || { r: [60, 220], k: [] }, keep = new Set(W.k.map(q => q[0] << 16 | q[1] << 8 | q[2])), memo = new Map();
  const TR = { [41 << 16 | 116 << 8 | 162]: 1, [54 << 16 | 144 << 8 | 174]: 2, [63 << 16 | 171 << 8 | 183]: 3 };   // the farmer's trousers, darkest first
  for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const key = d[i] << 16 | d[i + 1] << 8 | d[i + 2]; let o = memo.get(key);
    if (o === undefined) {
      if (legsOnly) o = TR[key] ? R[Math.min(R.length - 1, TR[key])] : null;
      else if (keep.has(key)) o = 0;
      else { const L = d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11, t = W.r[1] > W.r[0] ? Math.max(0, Math.min(1, (L - W.r[0]) / (W.r[1] - W.r[0]))) : 0; o = R[Math.round(t * (R.length - 1))]; }
      memo.set(key, o); }
    if (o === null) d[i + 3] = 0; else if (o) { d[i] = o[0]; d[i + 1] = o[1]; d[i + 2] = o[2]; } }
  g.putImageData(im, 0, 0); return c; }
// Regular smithy sets. Index by exact item so guardian, elemental and costume pieces keep their own art.
const regularSets = new Map();
for (const [line, spec] of Object.entries(GEAR_A)) GEAR_T.forEach((metal, tier) => {
  const mat = spec.names ? spec.names[tier].toLowerCase() : metal.id;
  for (const [piece, slot] of spec.pc) regularSets.set(mat+'_'+piece, {line, tier, slot});
});

// Tiny badges share a palette with their corresponding seams. Coordinates are in the native 32px head cell.
const tierTrim = [[246,184,122],[212,208,225],[255,228,136],[181,207,223],[201,250,240],[252,164,106],[246,213,113]];
function detailHead(c, dir, set) {
  const {tier:t, line, slot} = set;
  const ctx = c.getContext('2d'), side = dir==='left'||dir==='right', back = dir==='up';
  const colours = {o:[58,58,80], d:[85,59,65], a:tierTrim[t], b:[194,128,55], g:[116,178,75],
    l:[193,223,101], r:[201,65,69], m:[79,191,186], w:[251,242,203], s:[103,121,146]};
  function mark(x,y,rows,mirror=false) {
    rows.forEach((row,j) => {
      for (let i=0;i<row.length;i++) {
        const col=colours[row[i]]; if (!col) continue;
        ctx.fillStyle='rgb('+col.join(',')+')';
        ctx.fillRect(mirror ? 31-x-i : x+i,y+j,1,1);
      }
    });
  }
  const pair=(x,y,rows) => {
    if(dir!=='left') mark(x,y,rows);
    if(dir!=='right') mark(x,y,rows,true);
  };
  const jewel=['.oo.','oawo','o'+['bb','ss','mm','rr','mm','rr','gg'][t]+'o','.oo.'];
  if(slot==='hand') {
    if(!side && t>0) mark(back?14:23,back?22:24,t===1?['.ss.','saas','saas','.ss.']:jewel);
    if(!side && t>=3) mark(back?13:22,back?20:22,['a....a','.aaaa.']);
    return;
  }
  if(line==='heavy') {
    if(t===2) pair(8,12,['o..','oa.','oba','oab','oob']);
    if(t===4) pair(5,12,['oo','oao','.oaoo','.omwao','..omao','...omo','....o']);
    if(t===6) pair(6,10,['.oo','olo.oo','ogoolo','.ogalo','.oaglo','..oago','...oo']);
    if(t>=2 && !back) mark(side?9:14,16,jewel,dir==='right');
    return;
  }
  if(line==='light') {
    // Native 32px cells. Half widths start at y=9. Preserve eyes at y=25 and end above shoulders.
    const widths=[
      [0,0,0,0,4,6,7,8,8,9,9,9,9,8,8,8,8,7,0],
      [0,0,0,2,4,5,6,7,8,9,10,11,10,8,8,8,7,7,0],
      [0,0,0,0,4,6,7,8,8,8,9,9,9,8,8,7,7,7,0],
      [1,2,3,4,5,6,7,8,8,9,9,9,9,9,9,9,9,10,10],
      [0,0,0,0,3,5,7,7,8,8,8,8,8,8,8,8,8,8,7],
      [0,0,0,0,4,6,7,8,8,9,9,9,9,9,9,9,9,8,8],
      [0,0,0,3,5,7,8,9,9,9,9,10,10,9,9,10,10,9,8]
    ][t];
    const ramp=WEAR_RAMP[GEAR_A.light.names[t].toLowerCase()];
    Object.assign(colours,{'1':ramp[0],'2':ramp[1],'3':ramp[2],'4':ramp[3],'5':ramp[4],
      '6':ramp[5],k:[105,66,48],u:[220,172,118],v:[252,219,161],p:[164,52,66],h:[245,139,102]});
    ctx.clearRect(0,0,32,32);
    if(dir==='icon'){
      const icons=[
        ['....oooooooo','..oo55544433oo','.o544443333222o','.o443333222222o','ouvuvvvuvuvuvuuo','ovvuuvuvuuvuuuko','.okkkukkukukkko','.ouuoooooooouko','.ouko......ouko','.oko........oko','..o..........o'],
        ['ooo','ohpo...ooo','.ohpo.o554o','..opoo54443o','..ob54444332o','..ob443333322o','.obvkkkkkkkkko','o55555554444433o','o33332222222222o','.oooooooooooooo'],
        ['....oooooooo','..oo55544433oo','.o544444333322o','.o444333322222o','o334455ovbo4432o','o455544obko3332o','.o2222222211oppo','..oooooooooo.opo','.............o2o','............o2po','............ooo'],
        ['.......oo','......o54o','.....o5443o','....o544333o','...o54444332o','..o4443333322o','.o432245542212o','.o2245oooo5421o','.o45oo....oo41o','.o3o........o1o','.o2o........o1o','o32o11111111o12o','o2o2222222222o1o','ooo..........ooo'],
        ['oo............oo','oao..oooooo..oao','omooo554433ooomo','.oawo444332oawo','.omao333322oamo','..owaokwwkoawo','...omkbmmbkmo','....ooobbooo','.......oo'],
        ['oo............oo','o4o..........o4o','o4ho........oh4o','o4hpooooooooph4o','o3pp54444332pp3o','.o334443333223o','.o253333333352o','.o225522225522o','.o22oo5555oo12o','.o21..oooo..11o','.o2o........o1o','..o..........o'],
        ['......oooo','.....olllgo','....olglggo','..oooolggoooo','.ogllgoggogllgo','olllggooogglllo','oggoogovboggoogo','oo.oglobkoglo.oo','..oglo.oo.oglo','..ooo......ooo']
      ];
      const rows=icons[t];
      mark(0,Math.floor((16-rows.length)/2),rows);
      return;
    }
    for(let i=0;i<widths.length;i++){
      const y=i+9, w=widths[i];
      let row='';
      for(let x=16-w;x<16+w;x++){
        const d=Math.floor(Math.abs(x-15.5)), edge=w-d-1;
        const opening=[5,6,6,5,5,5,5][t];
        const brow=[22,21,22,20,21,21,21][t]+([3,5,6].includes(t)?Math.floor(d/2):0);
        const gap=back?-1:side?(y>=22?15:0):(y>=brow?opening:0);
        const inside=side?x-gap:d-gap;
        const rim=!back && gap>0 && inside===0;
        let ink=edge===0||i===0||widths[i-1]<=d||(!widths[i+1]&&y<27)?'o':
          y>=23?'2':edge===1?'3':x<15&&y<17?'5':y<19?'4':'3';
        if(back && y>=22 && edge>0) ink=y===22?'1':y===23?'3':'2';
        if(back && y===26 && edge>0) ink='1';
        if(!back && gap && inside<0) ink='.';
        else if(rim) ink='o';
        else if(side && y>=22 && x===16) ink='1';
        else if(side && y>=22 && x>16 && y===23 && edge>0) ink='3';
        row+=ink;
      }
      mark(16-w,y,[row],dir==='right');
    }
    const profile=(x,y,rows)=>mark(x,y,rows,dir==='right');
    const band=rows=>profile(8,19,rows);
    if(t===0){ // Hunter — sheepskin trapper cap
      band(['uvuvvvuvuvvvuvuu','vvuuvuvvuvuuuvuk','kukkuukkukkukukk']);
      if(side) profile(15,21,['okuuo','ouuko','ouuko','ouuko','okuko','.ooo']);
      else pair(8,21,['okuo','ouko','ouko','ouko','oko','.o']);
    } else if(t===1){ // Ranger — turned brim and a single pheasant feather
      profile(7,18,['.kkkkkkkkkkkkkkkk.','o6555555444444333o','o4433333333333222o','.oooooooooooooooo.']);
      mark(4,10,['ooo','ohpo','ohhpo','.ohpo','.ohhpo','..ohpo','...obo','....obo','.....ob'],side?dir==='left':back);
      mark(9,17,['.oo','ovbo','obo'],side?dir==='left':back);
    } else if(t===2){ // Pathfinder — wrapped scarf and trailing knot
      band(['3344555555555443','4555554444433332','2222222222211111']);
      if(!back) profile(side?9:14,18,['.oo.','ovbo','obko','.oo.']);
      mark(back?6:21,19,['.ooo','o54po','o32oo','.o4po','.op4po','..o2poo','..o22ppo','...oo22o','.....oo'],back?false:dir==='right');
    } else if(t===3){ // Stalker — deep folded cowl
      if(side) profile(8,19,['o5433321','o2222221','ooooooo1','......o1','......o1']);
      else if(!back) pair(8,18,['.1112345','11134555','13455ooo','345oo','4oo','o']);
      else mark(12,16,['5......5','.5....5.','..5..5..','...55...']);
      if(!back) profile(side?10:11,27,[side?'o11111':'1111111111',side?'o22222':'2222222222']);
    } else if(t===4){ // Windrunner — swept silver wings
      band(['kkkkkkkkkkkkkkkk','bbbbbbbbbbbbbbbb']);
      pair(3,12,['ooo','oawo','.oawo','.omawo','..omaaoo','..oawwao','...omamo','....ooo']);
      if(!back) profile(side?9:14,18,['.oo.','owao','ommo','.oo.']);
      if(side) profile(16,20,['waamo','.wamo','..omo','...o']);
    } else if(t===5){ // Nightstalker — tufted ears, angular eye line
      pair(6,9,['oo','o4o','o45o','o4h5o','o4hp5o','o3hpp5o','o32222o','.o2332']);
      if(back) pair(9,20,['.1....1','..15.51','...1511','....11.']);
      if(!side&&!back) pair(8,18,['2......2','o52...22','.o65222o','..oo55o','....oo']);
      else if(side) profile(8,19,['.2222552','24555oo','ooooo']);
    } else { // Rootwarden — a layered oak canopy
      pair(5,14,['....ooooo','..ooggllo','.ogllggo','olgggoo','ogooo.gg','oo..oglo','...ollo','..oggo','..ooo']);
      profile(side?9:13,10,['..oo..','.ollo.','olglgo','olglgo','.oggo.','..oo..']);
      if(!back) profile(side?9:14,18,['.oo.','ovbo','obbo','.oo.']);
      else pair(10,19,['.ogllg','ogllgg','oooogl','...ogo','..oo..']);
    }
    return;
  }
  if(line!=='robe') return;
  const ramp=WEAR_RAMP[GEAR_A.robe.names[t].toLowerCase()];
  Object.assign(colours,{'1':ramp[0],'2':ramp[1],'3':ramp[2],'4':ramp[3],'5':ramp[4],
    '6':ramp[5],y:[253,211,105],u:[245,181,114],k:[109,67,60],p:[236,99,128],
    n:[55,60,107],v:[85,78,147],c:[166,243,240],f:[57,101,65]});
  ctx.clearRect(0,0,32,32);
  if(dir==='icon'){
    const icons=[
      ['........oooo','......oo5443o','.....o5442ooo','....o54432o','....o443332o','...o4333332o','...okkkbyyko','..oo3333332oo','oo54444433322oo','o3322222222111o','.ooooooooooooo'],
      ['.......oo','.....oo55oo','...oo554433oo','.oo5544433332oo','o55444333322221o','.oo433332222oby','...oo32222oo.by','...o2oooo21o.by','...o3333221o.oy','...o1111111o.ob','....ooooooo'],
      ['.....oooooo','...oo544443oo','..o5443333454o','.o543222455432o','o54322455433221o','o3324oyyo322233o','o245oyccyo23542o','o54ooommooo4321o','.o321oyyo22211o','..oooooooooooo'],
      ['......oooo','....oo5554oo','...o54443332o','..o5433yy3322o','..o433y333332o','.o4333y3333221o','.o32233yy32221o','.o22oooooo2221o','.o2o......o211o','.o2o......o211o','o32o......o2221o','ooo........ooooo'],
      ['....oooo','...occcmo','..omnoommo','...oo.onvno','.....onvcvno','....ovvcccno','...onvvcvvnno','..oocmmmmmmcoo','ooonnnnnnnnnnooo','occcccccccccccco','.oooooooooooooo'],
      ['.......oo','......oyo','...o.oy4yo.o','..oyoy434yoyo','..oyy43332yyo','..ob4333332bo','..oy3oyyo32yo','..obyoproyybo','..oyyoyyoyyyo','..obbbbbbbbbo','...oooooooooo'],
      ['......oo..o','....oooloogo','...ogglggwooo','..ogllgowywgo','.oglgllggwggo','ogglgggggffggo','offfffgfffffgo','ouuvuuuuuuuubo','.oobbbbbbbboo','...oooooooo']
    ];
    const rows=icons[t];
    mark(0,Math.floor((16-rows.length)/2),rows);
    return;
  }
  const brim=(x,y,rows)=>{mark(x,y,rows);mark(x,y,rows,true);};
  // Rows are measured from the brim upward. Moving the centre bends just the tip.
  const widths=[
    [8,8,7,7,6,6,5,5,4,4,3,3,3,2],
    [8,8,8,8,8,7,6],
    [8,9,9,10,10,10,9,9,8,7,5,3],
    [9,9,9,9,9,9,9,8,8,7,6,5,3],
    [9,8,8,7,7,6,6,5,5,4,4,4,4,3,2],
    [8,8,8,8,8,7,7,6,5,4,4,3,2,1],
    [11,12,12,11,11,10,9,8,7,6,4]
  ][t];
  const mirror=dir==='right'||back;
  const front=(x,y,rows)=>mark(x,y,rows,dir==='right');
  for(let i=0;i<widths.length;i++){
    const width=widths[i], bend=t===0?Math.max(0,i-7):t===4?-Math.max(0,i-9):0;
    let row='';
    for(let x=-width;x<width;x++){
      const edge=Math.min(x+width,width-1-x);
      let ink=x<-1?'4':x<width-3?'3':'2';
      if(x<0 && edge===1) ink='5';
      if(t===2) ink='2345432'[Math.abs(x-i*2+28)%7];
      if(t===4) ink=edge===1?'m':x<-1?'v':'n';
      if(t===6) ink=i<2?'u':x<-1?'4':'3';
      if(!edge||!i||x<-(widths[i+1]||0)||x>=(widths[i+1]||0)) ink='o';
      row+=ink;
    }
    mark(16-width+bend,21-i,[row],mirror);
  }
  if(t===0){
    mark(21,9,['ooo','o32o','..oo'],mirror);
    mark(10,17,['kkkkkkkkkkkk','bbbbbbbbbbbb']);
    mark(5,19,['..oooooooooooooooooo..','oo555444444444433333oo','o43333333333333222222o','.oooooooooooooooooooo']);
    if(!back) front(side?10:16,16,['byyyb','bykko','byyyb']);
  } else if(t===1){
    for(let i=-4;i<=4;i++){
      const w=11-2*Math.abs(i);
      mark(16-w,14+i,['o'+(i===-4||i===4?'o':i===3?'2':i<0?'4':'3').repeat(2*w-2)+'o']);
    }
    mark(15,13,['yybbbbbb','.......ybo','.......oyo','.......obo','.......oyo','.......obo','.......oyo','.......oyo','.......oyo','.......obo','........o'],mirror);
    mark(10,20,['222222222222']);
  } else if(t===2){
    brim(7,15,['12223445','54321123','34543211','12345543','..112344']);
    if(!back) front(side?8:13,15,['..oo..','.oyyo.','oyccyo','obmmyo','.obbo.','..oo..']);
  } else if(t===3){
    if(side) front(15,19,['.2443221o','o2443322o','o2443221o','o2433211o','o4432211o','o43322221o','o33222221o','o322222221o','ooooooooooo']);
    else if(back) pair(7,20,['o22222333','o23333333','o43333333','o43333322','o32222222','o32221111','o21111111','ooooooooo']);
    else pair(6,18,['.o24554443','.o25433211','.o54321ooo','.o432oo','.o43o','.o43o','.o32o','.o32o','o332o','ooooo']);
    if(!back) front(side?10:13,12,['..yyy.','.yw...','yw....','yw....','.yw...','..yyy.']);
    else mark(14,16,['.aa.','awwa','.aa.']);
  } else if(t===4){
    mark(6,8,['..ooo','.ocmo','omnoo','omo','.o'],mirror);
    mark(9,18,['cccccccccccccc','mmmmmmmmmmmmmm']);
    brim(3,19,['oo..........','ocooooooooooo','oncmmmmmmmmmm','.onnnnnnnnnnn','..ooooooooooo']);
    front(side?12:14,12,['..c..','..w..','cwwwc','..w..','..c..']);
    if(!side) mark(19,14,['c..','.c.','..c'],mirror);
  } else if(t===5){
    pair(7,10,['o.......o','oyo....oy','oby...oy4','obyyooy43','.obyby433','.obyb4333','.obyy4333','.o3byy433','.o33byy33','.oyyybyyy','..bbbbbbb']);
    if(!back) front(side?9:13,15,['..oo..','.oyyo.','oyppyo','obrryo','.oyyo.','..oo..']);
    else mark(15,12,['yy','bb','yy','bb','yy','bb']);
  } else {
    brim(5,15,['.olgggggllg','olggggllggg','ogggllggggf','ofggggfffff','offffffbbbb','.ouwwuuuuuu','..ooooooooo']);
    mark(14,8,['....oo','..oolo','.ollgo','..ogo','...o'],mirror);
    mark(9,14,['ww','ww'],mirror);
    mark(16,11,['.ww.','wwww','wyyw','.ww.'],mirror);
    mark(20,15,['ww','ww'],mirror);
  }
}

for(const [id,set] of regularSets) {
  if(!['light','robe'].includes(set.line)||set.slot!=='head') continue;
  const icon=document.createElement('canvas'); icon.width=icon.height=16;
  detailHead(icon,'icon',set);
  ASSETS['i_'+id]=palFix(icon).toDataURL();
}

// The build places torso pixels at anchor+14..18, boots below them.
// Only colour existing fabric or metal. Never extend into a hand, weapon or empty area.
function detailCloth(c,W,set) {
  const frames=GEAR[W.sub], ramp=WEAR_RAMP[W.mat];
  if(!frames || !ramp) return;
  const ctx=c.getContext('2d'), im=ctx.getImageData(0,0,c.width,c.height), p=im.data;
  const {tier:t,line,slot}=set, trim=tierTrim[t], dark=ramp[1];
  frames.forEach((frame,n)=>{
    if(!frame) return;
    const [ax,ay,dir]=frame, side=dir==='right'||dir==='left';
    const left=n*48%c.width, top=Math.floor(n*48/c.width)*64;
    for(let y=slot==='feet'?19:14;y<=(slot==='feet'?23:18);y++) for(let x=-9;x<9;x++){
      if(ax+x<0||ax+x>=48||ay+y>=64||ay+y<0) continue;
      const i=4*((top+ay+y)*c.width+left+ax+x);
      if(!p[i+3]) continue;
      // The leather source has a peach band in its waist and boot layers.
      if(line==='light' && ((p[i]===255&&p[i+1]===203&&p[i+2]===176)||(p[i]===246&&p[i+1]===174&&p[i+2]===159))
          && (slot==='feet'||(y===16 && Math.abs(x+.5)<=(side?1.5:3.5)))) {
        p.set(slot==='feet'?dark:ramp[2],i);
      }
      if(!ramp.some(([r,g,b])=>p[i]===r&&p[i+1]===g&&p[i+2]===b)) continue;
      const dist=Math.floor(Math.abs(x+.5)), row=y-14;
      let colour;
      if(slot==='feet') {
        if(line==='light') {
          if(row===5) colour=t===0?[211,164,110]:t===4?trim:dark;
          if(row===6 && t===1 && dist===2) colour=[136,86,47];
          if(row===6 && t===2) colour=[154,55,59];
         } else if(line==='robe') {
          if(row===5) colour=t===1?[249,232,191]:t===4?[55,60,107]:t===5?[247,202,101]:dark;
          if(row===6 && t===2 && dist===2) colour=[121,230,211];
        } else if(row===5 && t>=2) colour=dark;
        if(row===6 && t>=3 && (side?dist===1:dist===3)) colour=trim;
        if(row===7 && t>=5 && dist>=2) colour=ramp[ramp.length-1];
      } else if(line==='heavy') {
        if(t===0 && dist===3 && row===2) colour=trim;
        if(t>=2 && dist>=(side?1:4) && row===1) colour=trim;
        if(t>=3 && dist>=(side?1:4) && row===2) colour=dark;
        if(t>=4 && dir==='down' && dist===Math.abs(row-2) && row<=2) colour=trim;
      } else if(line==='light') {
        const hide=[110,68,47], brass=[235,177,87], fur=[239,202,144];
        if(row===3) colour=dark;
        if(t===0 && row===1) colour=dist>=2?fur:hide;
        if(t===1 && !side && (x===row-2||x===row-3)) colour=hide;
        if(t===2 && row<=2 && (row===1||x>=1)) colour=[193,69,65];
        if(t===3 && !side && (x===row-2||x===1-row)) colour=ramp[0];
        if(t===4 && (dist>=4||dist===row-1)) colour=trim;
        if(t===5 && dist>=(side?1:3)) colour=row===2?[185,50,64]:ramp[0];
        if(t===6 && row<=2) colour=dist>=3?ramp[4]:ramp[1];
        if(dir==='down' && dist===0 && row===(t===6?1:3)) colour=t===3?ramp[3]:brass;
      } else {
        const gold=[247,202,101], ivory=[249,232,191], midnight=[55,60,107];
        if(row===3) colour=dark;
        if(t===0 && row===3) colour=dist===0?gold:[113,68,55];
        if(t===1 && row<=2 && dist===2-row) colour=ivory;
        if(t===2 && !side && x===row-2) colour=gold;
        if(t===2 && dir==='down' && row===2 && dist===0) colour=[121,230,211];
        if(t===3 && (dist>=3 || row===1)) colour=trim;
        if(t===4) colour=dist===0&&row===2?ivory:dist===row||row===4?trim:midnight;
        if(t===5 && (dist>=4||dist===1||row===3)) colour=gold;
        if(t===6 && row<=2) colour=dist===0?gold:dist>=3?ramp[4]:ramp[1];
        if(t===6 && row===4) colour=ivory;
      }
      if(colour) p.set(colour,i);
    }
  });
  ctx.putImageData(im,0,0);
}
function wearMake(k) {
  const W = _wearSrc[k]; if (!W || typeof game === 'undefined' || !game) return; _arLoading.add(k);
  const done = c => { _arLoading.delete(k); if (game.textures.exists(k)) return; if (W.head) game.textures.addCanvas(k, c); else game.textures.addSpriteSheet(k, c, { frameWidth: 48, frameHeight: 64 }); };
  if (W.id === 'bw_helm' || W.id === 'bramble_crown') {
    const crown = W.id === 'bramble_crown', c = briarHead(crown,W.sub);
    if (crown && game.textures.exists('hg_hair_'+W.sub)) {
      const g = c.getContext('2d'); g.globalCompositeOperation = 'destination-over';
      g.drawImage(game.textures.get('hg_hair_'+W.sub).getSourceImage(),0,0);
      g.globalCompositeOperation = 'source-over';
    }
    return done(c);
  }
  if (W.shape === 'legs') { if (!game.textures.exists(W.sub)) return _arLoading.delete(k); return done(wearPaint(game.textures.get(W.sub).getSourceImage(), 'legs', W.mat, true)); }
  const src = W.head ? `hg_${W.shape}_${W.sub}` : `ar_${W.shape}_${W.sub}`; if (!ASSETS[src]) return _arLoading.delete(k);
  const img = new Image(); img.onload = () => { let c = wearPaint(img, W.shape, W.mat);
    const set = regularSets.get(W.id), briar = W.id === 'bw_chest' || W.id === 'bw_boots', had = set || briar ? palColours(c) : null;
    if (set && W.head) detailHead(c,W.sub,set);
    else if (set) detailCloth(c,W,set);
    if (briar) briarTrim(c, W.id === 'bw_boots');
    if (had) palFix(c, had);   /* the details keep to the palette; the picture's own colours stay */
    if (W.head && (HAIR_UNDER.has(W.shape) || set?.line==='robe') && game.textures.exists('hg_hair_' + W.sub)) { const h = game.textures.get('hg_hair_' + W.sub).getSourceImage(), o = document.createElement('canvas'); o.width = c.width; o.height = c.height;
      const x = o.getContext('2d'); x.drawImage(h, 0, 0); x.drawImage(c, 0, 0); c = o; }   /* a crown, horns or wreath sits on your hair */
    done(c); }; img.onerror = () => _arLoading.delete(k); img.src = ASSETS[src]; }
const HAIR_UNDER = new Set(['crown', 'horns', 'wreath']);
function armourLoad(k) { if (!k || _arLoading.has(k) || typeof game === 'undefined' || !game || game.textures.exists(k)) return;
  if (_wearSrc[k]) return wearMake(k);
  if (!k.startsWith('ar_') || !ASSETS[k]) return; _arLoading.add(k);
  const img = new Image(); img.onload = () => { _arLoading.delete(k); if (!game.textures.exists(k)) game.textures.addSpriteSheet(k, img, { frameWidth: 48, frameHeight: 64 }); }; img.onerror = () => _arLoading.delete(k); img.src = ASSETS[k]; }
function armourTidy() { if (typeof game === 'undefined' || !game) return; for (const k of Object.keys(game.textures.list)) if (/^(ar|aw|lg)_/.test(k) && !armourWorn(k)) game.textures.remove(k); }

// ---------- the weapon in your hand (8 Dec 2026, the developer: "work out how we can make all of the weapons show in your characters hand
// while walking about") ----------
// Standing and walking use native weapon cells on the per-frame ui_hand grip. Attacks retain their original sheets.
const HELD_ON = true;
const HAND = JSON.parse(ASSETS.ui_hand || '{}'), HELD = JSON.parse(ASSETS.ui_held || '{}');
Object.assign(WEAR_RAMP, { wood: [[70, 52, 48], [92, 74, 68], [123, 91, 58], [170, 143, 90], [206, 180, 120]], stone: [[70, 70, 94], [96, 92, 100], [124, 118, 120], [156, 150, 144], [190, 184, 172]] });
const HELD_ODD = { mirewillow_bow: ['bow', 'wood'], mirewillow_staff: ['staff', 'wood', 'leaf'], mire_fang: ['dagger', 'iron', 'frost'], bogvine_trident: ['trident', 'iron', 'frost'], angler_trident: ['trident', 'iron'], ironbark_bow: ['bow', 'wood'], ironbark_staff: ['staff', 'wood', 'leaf'], dagger: ['dagger', 'copper'], spear: ['spear', 'copper'], hammer: ['hammer', 'iron'], bow: ['bow', 'wood'], slingshot: ['sling', 'wood'], iron_slingshot: ['sling', 'iron'],
  wooden_club: ['club', 'wood'], wood_sword: ['sword', 'wood'], stone_sword: ['sword', 'stone'], golden_sword: ['sword', 'gold'], oak_staff: ['staff', 'wood', 'leaf'],
  crystal_staff: ['staff', 'iron', 'frost'], ember_staff: ['staff', 'copper', 'ember'], sun_staff: ['staff', 'gold', 'gold'], copper_mace: ['mace', 'copper'], brambleheart: ['sword', 'leaf'],
  bram_axe: ['battleaxe', 'gold'], iris_staff: ['staff', 'copper', 'leaf'], rowan_crossbow: ['crossbow', 'iron'], abel_mallet: ['hammer', 'leaf'] };
const HELD_GEM = { copper: 'ember', iron: 'frost', gold: 'gold', wood: 'leaf', ember: 'ember', frost: 'frost', leaf: 'leaf', shade: 'shade' };
// [kind, metal, stone] for a weapon, or null
const HELD_AS = {};   // a kind with no drawing of its own borrows one here (kind -> drawn kind); the six new kinds have their own since 8 Dec 2026 (the developer: "I like this")
function heldOf(id) {
  if (!WEAPONS[id]) return null; if (HELD_ODD[id]) { const [k, m, g] = HELD_ODD[id]; return [k, m, g || HELD_GEM[m] || m]; }
  const x = /^(?:elm_)?([a-z]+)_([a-z]+)$/.exec(id.replace(/^f\d+_/, '')); if (!x) return null; const k = HELD_AS[x[2]] || (x[2] === 'slingshot' ? 'sling' : x[2]), m = x[1] === 'golden' ? 'gold' : x[1];
  return HELD[k] && WEAR_RAMP[m] ? [k, m, HELD_GEM[m] || m] : null; }
// Keep a weapon's design number as well as its metal. All held art uses the
// same grip in a 32px cell, except the existing hand-drawn Brambleheart.
function weaponFinish(id,h) {
  const drop=FOUND[id], d=drop?.d || 1, mat=h[1], metal=WEAR_RAMP[mat];
  const accent={2:0xa9e889,3:0xeba46d,4:0x77d6ff,5:0x83aeff,6:0xff785e,7:0x8be8ff,8:0xca91ff,9:0xe38aff,10:0xffce55};
  const special={mire_fang:0x96ec86,bogvine_trident:0x81e8c1,angler_trident:0x86dfff,brambleheart:0xb0e267,
    iris_staff:0xffadce,bram_axe:0xffa14d,abel_mallet:0xb3da70,rowan_crossbow:0x83e6c0};
  const rank=drop?.r || (special[id]?'epic':rarity(id));
  const rgb=q=>q[0]*65536+q[1]*256+q[2];
  const jewel=WEAR_RAMP[h[2]]||metal;
  return {d,rank,mat,metal,light:rgb(metal[metal.length-1]),accent:special[id]||accent[d]||rgb(jewel[jewel.length-1])};
}
function smithWeapon(id,view,h) {
  const kind=h[0], {d,mat,metal,accent,rank}=weaponFinish(id,h);
  const side=view==='side', c=document.createElement('canvas'); c.width=c.height=32;
  const ctx=c.getContext('2d'), pixels=new Map();
  const rgb=q=>q[0]*65536+q[1]*256+q[2];
  const dark=rgb(metal[1]), mid=rgb(metal[Math.floor(metal.length/2)]), light=rgb(metal[metal.length-1]);
  const gold=0xf9bb56, white=0xfff0c7, ink=0x3a3a50, haft=0x915641, wrap=0xd48d4c;
  const ornate=d>=8||rank==='legend'||rank==='epic', trim=ornate?gold:light;
  const extra=d===5||d===9?3:d===10?2:0, broad=d===3||d===6||d===9;
  // Local x points down the shaft, local y is perpendicular to the cutting edge.
  const point=(x,y,col,flat=false)=>{
    const tilt=side;
    if(kind==='scythe'&&!side&&!flat)y=-y;
    const u=8+Math.round(flat?(side?x:-x):tilt?x+.18*y:.76*x+.70*y);
    const v=21+Math.round(flat?y-(kind==='bow'?2:0):tilt?y-(kind==='staff' ? .45 : .18)*x:-.70*x+.76*y);
    // Keep the upper edge outside the face through the arm bob.
    const offset=side?6:3;
    pixels.set(v*32+(!flat&&v<=18?Math.max(u,8+offset):u),col);
  };
  const line=(x,y,a,b,col,flat=false)=>{
    const n=Math.max(1,Math.ceil(2*Math.hypot(a-x,b-y)));
    for(let i=0;i<=n;i++) point(x+(a-x)*i/n,y+(b-y)*i/n,col,flat);
  };
  const gem=(x,y,col=accent,flat=false)=>{
    line(x-1,y,x+1,y,col,flat);line(x,y-1,x,y+1,col,flat);point(x,y,white,flat);
  };
  const handle=(a,b)=>{
    line(a,0,b,0,haft); for(let x=a+2;x<b;x+=3) point(x,0,wrap);
    point(a,0,trim); point(0,0,haft);
  };
  const guard=(x,r)=>{
    line(x,-r,x,r,mid);
    for(const k of [-1,1]){
      point(x,k*r,trim);
      if(d===4||d===7||d===10) line(x,k*r,x+(d===4?-2:2),k*(r+1),accent);
      if(d===10){line(x,k*r,x+3,k*r,trim);point(x+3,k*r,white);}
      if(d===9||d===6) line(x,k*r,x+2,k*r,trim);
    }
    if(d>=4||ornate) gem(x,0); else point(x,0,light);
  };
  const blade=['sword','dagger','greatsword','katana','rapier'].includes(kind);
  if(blade){
    const length=({sword:13,dagger:8,greatsword:17,katana:16,rapier:15})[kind]+extra;
    const width=(kind==='greatsword'?2:kind==='rapier'||d===4?0:1)+(broad?1:0);
    handle(kind==='greatsword'?-4:-2,3);
    for(let x=3;x<=length;x++){
      const y=kind==='katana'?-Math.round(2*(x/length)**3):id==='mire_fang'&&x>6?1:0;
      const w=Math.min(width,length-x);
      line(x,y-w,x,y+w,mid);
      if(w) point(x,y+w,dark);
      point(x,y-w,light);
      if((d===2||d===8||d===10)&&x%3===0) point(x,y,accent);
      if(d===6&&x%3===1) point(x,y+w+1,accent);
      if(d===10&&x>4&&x<length-1) point(x,y,0xffda76);
      if(d===9&&x===length-3)line(x,y-w-1,x,y+w+1,trim);
      if(x===length-2 && id==='mire_fang')line(x,0,x+1,2,accent);
    }
    if(kind==='rapier'||d===7){line(2,2,-1,2,trim);line(-1,2,-2,0,trim);}
    guard(2,kind==='dagger'?1:kind==='greatsword'?3:2);
  } else if(kind==='bow'){
    const r=5;
    for(const k of [-1,1]){
      line(0,0,-1,k*(r-3),mid,true);line(-1,k*(r-3),-4,k*r,light,true);
      line(-4,k*r,-4,0,0xc5b6a1,true);
      line(0,k,-1,3*k,trim,true);
      if(broad||ornate)line(0,k*2,1,k*4,mid,true);
      if(d>1)line(-4,k*r,-3+(d%3),k*(r+(d>=7?1:0)),accent,true);
      if(d===4||d===6||d===9)line(0,k*2,2,k*3,accent,true);
      if(d===7||d===10)line(-1,k*3,-3,k*3,gold,true);
    }
    line(0,-1,0,2,haft,true);
    if(ornate)gem(1,0,accent,true);
    if(d===10)line(-3,0,5,0,gold,true);
  } else if(kind==='sling'){
    const sx=side?8:-4;line(0,0,sx,0,haft,true);line(sx,2,sx,-2,haft,true);
    for(const k of [-1,1]){
      line(sx,-1,sx+k*3,-5,mid,true);line(sx+k*3,-5,sx,-4,wrap,true);
      point(sx+k*3,-5,light,true);
    }
    point(sx,-4,dark,true);point(sx,1,trim,true);
  } else if(kind==='crossbow'){
    handle(-3,10);line(6,-3,6,3,mid);line(4,-4,6,-3,light);line(4,4,6,3,light);
    line(4,-4,1,0,0xbcae9e);line(4,4,1,0,0xbcae9e);line(1,-1,9,-1,light);
    point(10,0,trim);gem(4,0);
  } else if(kind==='staff'||kind==='wand'){
    const r=kind==='wand'?9:14;
    handle(kind==='staff'?-3:-2,r-1);
    for(const k of [-1,1]){
      line(r-4,0,r-2,k*2,mid);line(r-2,k*2,r,k*2,trim);
      if(ornate||kind==='staff') point(r+1,k*2,light);
    }
    gem(r,0);point(r+2,0,accent);
  } else if(['hammer','battleaxe','mace','club'].includes(kind)){
    const x=(kind==='club'?8:10)+extra, r=broad?4:3;
    handle(-3,x+2);
    for(let j=-r;j<=r;j++){
      const w=kind==='battleaxe'?(j<0?3:1):kind==='club'?(Math.abs(j)<2?2:0):kind==='mace'?Math.max(0,3-Math.abs(j)):2;
      line(x-w,j,x+w,j,j<0?mid:dark);point(x+w,j,light);
      if(kind==='battleaxe'&&j===-r)line(x-4,j,x+4,j,light);
      if(kind==='hammer'&&Math.abs(j)===r)line(x-3,j,x+3,j,trim);
      if(kind==='hammer'&&Math.abs(j)<r)point(x-2,j,light);
      if(kind==='mace'&&Math.abs(j)===2)line(x-2,j,x+2,j,trim);
      if(kind==='club'&&j===0)line(x-3,0,x+1,0,wrap);
    }
    if(d===4||d===7||d===10)line(x-2,-2,x-4,-4,accent);
    if(d===6||d===9)line(x+2,0,x+4,0,accent);
    if(d>=2||ornate)gem(x,0);
    point(x-4,0,trim);
  } else if(['spear','halberd','trident','scythe'].includes(kind)){
    const x=12+extra;
    handle(-5,x);
    if(kind==='scythe'){
      line(x,-1,x-2,-4,mid);line(x-2,-4,x-4,-5,light);line(x-4,-5,x-6,-4,light);line(x-6,-4,x-7,-2,light);
      line(x,0,x-4,-4,mid);line(x,0,x,-2,trim);
      if(broad)line(x-1,0,x-3,-3,dark);
    } else {
      line(x,0,x+4,0,light);line(x+1,-1,x+1,1,mid);
      if(kind==='trident') for(const k of [-1,1]){
        line(x-1,0,x,k*3,mid);line(x,k*3,x+3,k*3,light);
        if(ornate||broad)point(x+2,k*2,accent);
      }
      if(kind==='halberd'){
        line(x-3,-3,x+2,-3,light);line(x-2,-2,x+1,-2,mid);line(x-1,-1,x,-1,mid);
        line(x-1,0,x,3,trim);
        if(broad)line(x-4,-4,x+2,-4,trim);
      }
      if(broad&&kind==='spear')line(x,-2,x,2,mid);
    }
    if(d===4||d===7||d===10)line(x-2,1,x-5,2,accent);
    if(d===6||d===9)line(x-2,-1,x-3,-3,accent);
    if(d>1||ornate)gem(x-1,0); else point(x-1,0,trim);
  } else return null;
  if(d===8||d===10)for(const x of [-2,2])point(x,0,accent);
  if(d===10){point(-2,0,gold);point(-3,0,white);}
  if(d===2)point(-1,0,accent);
  if(!blade&&kind!=='bow'){
    const neck=kind==='scythe'?8:kind==='spear'||kind==='halberd'||kind==='trident'?10:6;
    if(d===8||d===10)line(3,0,neck,0,d===10?gold:accent);
    if(d===7)line(neck,0,neck-2,-2,accent);
    if(d===10){line(neck,0,neck-2,-2,gold);line(neck,0,neck-2,2,gold);}
    if(d===9)line(neck,1,neck+3,1,accent);
    if(id==='bogvine_trident'){line(5,1,11,-1,0x79ac45);point(10,-2,0xc5eb61);}
  }
  if(kind==='bow'){
    const bow=[...pixels];pixels.clear();
    for(const [i,col] of bow)pixels.set(i+(side?5:1)+Math.max(0,20-Math.floor(i/32)),col);

    // Keep a visible grip between the hand and the raised riser.
    for(let x=0;x<=(side?5:1);x++)pixels.set(21*32+8+x,mid);
    pixels.set(20*32+(side?13:9),trim);
  }
  if(kind!=='sling'&&kind!=='bow'){
    if(mat==='mithril')line(1,0,2,-2,0xc8fafa);
    if(mat==='adamantite')line(2,1,3,2,0xe35f57);
    if(mat==='rootsteel'){line(1,0,0,-2,0x85b345);point(0,-2,0xd0e575);}
  }
  point(0,0,haft,true);
  const put=(i,col)=>{ctx.fillStyle='#'+col.toString(16).padStart(6,'0');ctx.fillRect(i%32,Math.floor(i/32),1,1);};
  for(const i of pixels.keys())for(const step of [-1,1,-32,32])if(!pixels.has(i+step))put(i+step,ink);
  for(const [i,col] of pixels)put(i,col);
  return palFix(c);
}
// Render the finish on top of the existing directional attack animation.
// No hit tests, timers for damage, or changes to the original attack frame rate.
function finishPixels(f,mode,t,reach,angle,put) {
  const legend=f.rank==='legend', epic=f.rank==='epic'||legend;
  const cos=Math.cos(angle), sin=Math.sin(angle);
  const dot=(x,y,col)=>put(Math.round(x*cos-y*sin),Math.round(x*sin+y*cos),col);
  const distance=Math.min(27,reach||21), fade=1-t;
  const sparks=(x,y)=>{
    dot(x,y,0xfff7dc);
    if(legend) for(const s of [-1,1]){dot(x+s,y,f.accent);dot(x,y+s,f.accent);}
  };
  if(mode==='slam'){
    const r=2+12*t;
    for(let i=0;i<(legend?12:8);i++){
      const a=i*Math.PI/(legend?6:4);
      dot(16+Math.cos(a)*r,Math.sin(a)*r,f.accent);
      if(epic)dot(16+Math.cos(a)*(r-2),Math.sin(a)*(r-2),f.light);
    }
    if(legend) sparks(16+r,0);
  }else if(mode==='sweep'){
    const end=-1.08+2.16*Math.min(1,t*1.3);
    for(let i=0;i<=18;i++){
      const a=end-i*.054*Math.min(1,fade*2), r=distance-3-i*.14;
      dot(Math.cos(a)*r,Math.sin(a)*r,i<4?0xfffbdb:f.accent);
      if(epic&&i<13)dot(Math.cos(a)*(r-3),Math.sin(a)*(r-3),f.light);
    }
    if(legend)sparks(Math.cos(end)*(distance-2),Math.sin(end)*(distance-2));
  }else{
    const x=8+(distance-8)*t;
    for(const k of [-1,1])for(let i=0;i<6;i++)dot(x-i,k*(2+i*.4),i<2?f.light:f.accent);
    if(epic)sparks(x,0);
  }
}
// The finish follows the swing itself (17 Dec 2026, the developer: "I noticed some animation issues fix them"): it used to run on its own
// timer, so the trail showed before the attack sheet's slash and hung on after it, and the slash was flattened into one tinted colour.
// Now the trail is drawn only on the frames where the sheet's blow lands (FIN_WIN, frame numbers of the 10-frame attack sheets) and
// moves with them, and the sheet's own blade and slash take the weapon's metal in two shades (attackMetal) instead of a flat tint.
const FIN_WIN = { sweep: [7, 9], thrust: [5, 8], slam: [6, 8], shot: [5, 7] };
function weaponFlourish(sc,wp,aim){
  const id=wpnId(wp), h=heldOf(id);
  if(sc.finishFx){ if(sc.finishFx.g.scene) sc.finishFx.g.destroy(); sc.finishFx=null; }
  if(!h) { sc.weaponFinishNow=null; return; }
  const f=weaponFinish(id,h), anim='f_'+(wp.anim||{melee:'sword',ranged:'sling',magic:'staff'}[wp.kind])+'_'+sc.p.dir;
  sc.weaponFinishNow=['iron','steel'].includes(f.mat)?null:{mat:f.mat,anim,until:sc.time.now+600};
  if(opts.reduceMotion) return;
  if(!['rare','epic','legend'].includes(f.rank)) return;
  const mode=wp.kind!=='melee'?'shot':wp.style==='slam'?'slam':
    ['stab','thrust'].includes(wp.style)?'thrust':'sweep';
  sc.finishFx={f,mode,anim,angle:Math.atan2(aim[1],aim[0]),reach:wp.reach,g:sc.add.graphics()};
}
function finishTick(sc){
  const F=sc.finishFx; if(!F) return; const s=sc.pspr, ca=s&&s.anims.currentAnim;
  if(!F.g.scene||!ca||ca.key!==F.anim||!s.anims.isPlaying){ if(F.g.scene) F.g.destroy(); sc.finishFx=null; return; }
  const n=s.anims.currentFrame?s.anims.currentFrame.index-1:0, [a,b]=FIN_WIN[F.mode]; F.g.clear();
  if(n<a||n>b||!s.visible) return;
  const t=(n-a+.5)/(b-a+1), p=sc.p;
  F.g.setPosition(Math.round(p.x),Math.round(p.y)-6).setDepth(s.depth+.08).setAlpha(Math.min(.88,2.4*(1-t)+.2));
  finishPixels(F.f,F.mode,t,F.reach,F.angle,(x,y,c)=>F.g.fillStyle(palHex(c),1).fillRect(x,y,1,1));
}
// the attack sheet's own blade and slash (its two steel shades) in the weapon's metal, light and mid; made once a sheet and metal
function attackMetal(sc,key,mat) {
  const k='atk_'+mat+'_'+key;
  if(sc.textures.exists(k)) return k;
  const R=WEAR_RAMP[mat]; if(!R) return null;
  const hi=R[R.length-1], mid=R[Math.max(0,R.length-3)];
  const src=sc.textures.get(key).getSourceImage();
  const c=document.createElement('canvas'); c.width=src.width; c.height=src.height;
  const ctx=c.getContext('2d'); ctx.drawImage(src,0,0);
  const im=ctx.getImageData(0,0,c.width,c.height), p=im.data;
  for(let i=0;i<p.length;i+=4) {
    const rgb=(p[i]<<16)|(p[i+1]<<8)|p[i+2];
    if(rgb===0xcce6ec) p.set(hi,i); else if(rgb===0x8fa1c8) p.set(mid,i); else p[i+3]=0;
  }
  ctx.putImageData(im,0,0);
  sc.textures.addSpriteSheet(k,c,{frameWidth:48,frameHeight:64});
  return k;
}

function heldTex(id,view) {
  const h=heldOf(id);
  if(!h||typeof game==='undefined'||!game) return null;
  const k='hw_'+id+'_'+view;
  if(game.textures.exists(k)) return k;
  const c=id==='brambleheart'?briarSword(view):smithWeapon(id,view,h);
  if(!c) return null;
  game.textures.addCanvas(k,c);
  return k;
}
// damage numbers reuse a few text objects instead of making (and uploading) a new picture for every hit
function popNum(sc, x, y, str, col, rise = 10, dur = 700) {
  const P = sc._nums = (sc._nums || []).filter(t => t.scene); let t = P.find(q => !q.busy);
  if (!t && P.length < 24) { t = sc.add.text(0, 0, '', { fontFamily: 'Fable, Georgia, serif', fontStyle: 'bold', fontSize: '11px', color: '#fff', stroke: '#3A3A50', strokeThickness: 3 }).setOrigin(.5).setDepth(9999).setResolution(4); P.push(t); }
  if (!t) { t = P.reduce((a, b) => a.t0 < b.t0 ? a : b); }   // too many at once: the oldest number moves to the new hit
  if (t.tw) t.tw.stop(); t.busy = true; t.t0 = sc.time.now; if (t.text !== str) t.setText(str); if (t.style.color !== col) t.setColor(col);
  t.setPosition(x, y).setAlpha(1).setVisible(true);
  t.tw = sc.tweens.add({ targets: t, y: y - rise, alpha: 0, duration: dur, onComplete: () => { t.busy = false; t.tw = null; t.setVisible(false); } }); return t; }
function aimMark(sc) { const h = held(), Wp = h && WEAPONS[h.id], on = !!Wp && !sc.sleeping && !modalOpen();
  if (!sc.aimG || !sc.aimG.scene) sc.aimG = sc.add.graphics().setDepth(9990);   /* a new room rebuilds the scene and takes the old arrow with it */ const g = sc.aimG; g.clear(); if (!on) return;
  const [ax, ay] = heroAim(sc), cx = sc.p.x, cy = sc.p.y - 8, px = -ay, py = ax, r0 = 13, r1 = 21, hot = !!(aimPad || controls.pad.aim || mouse.aim(sc));
  g.fillStyle(0x3A3A50, .55); g.fillTriangle(cx + ax * (r1 + 1.5), cy + ay * (r1 + 1.5), cx + ax * r0 + px * 5, cy + ay * r0 + py * 5, cx + ax * r0 - px * 5, cy + ay * r0 - py * 5);
  g.fillStyle(hot ? 0xF8D239 : 0xFFF6DC, hot ? .95 : .7); g.fillTriangle(cx + ax * r1, cy + ay * r1, cx + ax * (r0 + 1) + px * 3.5, cy + ay * (r0 + 1) + py * 3.5, cx + ax * (r0 + 1) - px * 3.5, cy + ay * (r0 + 1) - py * 3.5); }
function skTick(dt) { const K = skS(); let any = false; for (const id of Object.keys(K.cd)) { if (K.cd[id] > 0) { K.cd[id] = Math.max(0, K.cd[id] - dt * 1000); any = true; } else delete K.cd[id]; } if (any || !$('ults').dataset.k) skHud(); }

const monSp = () => formAt(S.mon.sp || 'emberkin', S.mon.lv), monRole = () => SPECIES[['knellum', 'skimble'].includes(S.mon.sp) ? S.mon.sp : monSp()].role;   // Knellum (magic) and Skimble (ranged) keep their own role when they evolve into the older lines
// put something you've just been given or made on the hotbar if it landed in the backpack (the run-through, 9 Dec 2026: the forge Bram
// hands over went into the backpack when the hotbar was full of things from the first trip, while his card says "tap the forge on your
// hotbar"). It swaps with an empty slot, else a stack of materials, else anything that isn't a tool or weapon; returns the slot.
function toHotbar(id) { const at = S.inv.findIndex(q => q && q.id === id); if (at < 0 || at < HOT) return at;
  const free = k => k < HOT, keep = q => ITEMS[q.id] && (ITEMS[q.id].tool || ITEMS[q.id].weapon || toolKind(q.id) || ITEMS[q.id].eat || ITEMS[q.id].mfood);
  let i = S.inv.findIndex((q, k) => free(k) && !q); if (i < 0) for (let k = HOT - 1; k >= 0; k--) if (S.inv[k] && MAT_IDS.has(S.inv[k].id)) { i = k; break; }
  if (i < 0) for (let k = HOT - 1; k >= 0; k--) if (S.inv[k] && !keep(S.inv[k])) { i = k; break; } if (i < 0) return at;
  [S.inv[i], S.inv[at]] = [S.inv[at], S.inv[i]]; save(); return i; }
const addItem = (id, n) => { const left = invAdd(id, n); if (left) toast('Your inventory is full!'); return left; };

// ---------- map ----------
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const ter = Array.from({ length: H }, () => new Array(W).fill(0));      // 0 grass, 1 path, 2 water
const solid = Array.from({ length: H }, () => new Array(W).fill(false));
const rect = (g, x, y, w, h, v) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (j >= 0 && j < H && i >= 0 && i < W) g[j][i] = v; };
const HOUSE = { x: 24 + O.x, y: 3 + O.y }, DOOR = { x: 29 + O.x, y: 12 + O.y }, BIN = { x: 32 + O.x, y: 12 + O.y }, WELL = { x: 36 + O.x, y: 10 + O.y }, STAND = { x: 75, y: 95 };
// the Rootgate: the ancient tree at the top of the valley that will open the way to the other lands
const ROOTGATE = { x: 68, y: 6, w: 7, h: 8, door: [71, 14] };
const PLAZA = { x: 60, y: 15, w: 23, h: 7 };
let PATH_RIM_THIN = true;
// open ground for building the town, and the wild places where Fablemon roam (deeper wilds, tougher Fablemon)
const TOWN = { x0: 80, y0: 28, x1: 158, y1: 80 }, TOWN0 = { x0: 80, y0: 28, x1: 132, y1: 80 };
// The map grew east (11 Dec 2026, the developer: "extend the whole map to the east by about half the width of the town"): W went from 144
// (OW) to 170 and the town ground from x 132 to 158. Everything west of OW is generated exactly as before (same random draws in the same
// order, with the old width and town), so no save's trees, rocks or border move; the new strip has random draws of its own.
const WILDS = [
  { name: 'Mossy Glade', x0: 6, y0: 6, x1: 22, y1: 22, lv: [3, 5] },
  { name: 'Eastern Meadow', x0: 108, y0: 86, x1: 134, y1: 104, lv: [4, 7] },
  { name: 'Stony Heights', x0: 98, y0: 6, x1: 134, y1: 20, lv: [6, 9] },
];
const MEADOW = WILDS[1];
const inTownXY0 = (x, y) => x >= TOWN.x0 && x <= TOWN.x1 && y >= TOWN.y0 && y <= TOWN.y1;
const inWild = (x, y) => WILDS.some(z => x >= z.x0 && x <= z.x1 && y >= z.y0 && y <= z.y1);
const nearHome = (x, y, r) => Math.hypot(x - (O.x + 29), y - (O.y + 13)) < r;
// roads: the valley road from the south up to the Rootgate, a lane across the farm to it, the farmhouse path
rect(ter, 71, PLAZA.y + PLAZA.h, 2, H - PLAZA.y - PLAZA.h, 1);
rect(ter, O.x + 2, O.y + 18, 71 - O.x - 2, 2, 1); rect(ter, 28 + O.x, 13 + O.y, 2, 6, 1);
rect(ter, PLAZA.x, PLAZA.y, PLAZA.w, PLAZA.h, 1);
rect(ter, 73, 60, TOWN.x0 - 73 + 6, 2, 1);                       // a track east into the town ground
// the farm pond (as before), the river from the north hills down into the lake, and the lake's stream out west
rect(ter, 7 + O.x, 27 + O.y, 7, 6, 2); rect(ter, 10 + O.x, 30 + O.y, 6, 6, 2); rect(ter, 6 + O.x, 29 + O.y, 3, 3, 2);
{ const pts = [[34, 0], [34, 6], [31, 12], [29, 18], [27, 24], [24, 30], [20, 34]];
  for (let k = 0; k < pts.length - 1; k++) { const [x0, y0] = pts[k], [x1, y1] = pts[k + 1], n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let t = 0; t <= n; t++) { const x = Math.round(x0 + (x1 - x0) * t / n), y = Math.round(y0 + (y1 - y0) * t / n); rect(ter, x - 1, y, 3, 1, 2); } }
  rect(ter, 6, 34, 18, 10, 2); rect(ter, 9, 32, 12, 14, 2); rect(ter, 4, 37, 22, 5, 2); rect(ter, 0, 39, 5, 2, 2); }
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (ter[y][x] === 2) solid[y][x] = true;
rect(solid, HOUSE.x, HOUSE.y + 1, 8, 9, true); rect(solid, BIN.x, BIN.y, 2, 1, true); rect(solid, WELL.x, WELL.y + 1, 3, 1, true); 
rect(solid, ROOTGATE.x, ROOTGATE.y + 2, ROOTGATE.w, ROOTGATE.h - 1, true);   /* down to the row of roots at its foot (9 Dec 2026: you could walk into them) */ solid[ROOTGATE.door[1]] && (solid[ROOTGATE.door[1]][ROOTGATE.door[0]] = true);
// old stones round the plaza: the ruins of whoever lived here before
const RUINS = [[61, 14, 'o_pillar'], [81, 14, 'o_pillar'], [61, 22, 'o_pillar'], [81, 22, 'o_pillar'], [63, 12, 'o_wall'], [76, 12, 'o_wall'], [64, 24, 'o_wall'], [76, 24, 'o_wall']];
for (const [x, y, k] of RUINS) { if (k === 'o_wall') rect(solid, x, y, 4, 1, true); else solid[y][x] = true; }
// the forest round the valley: a thick edge of big trees, open where the road leaves to the south
const BORDER = [];
const OPEN_E = (x, y) => x >= OW - 4 && x < OW && y >= 4 && y < H - 4;   /* the old east edge of trees, opened onto the new land */
{ const R = mulberry(5150);
  for (let y = 0; y < H; y++) for (let x = 0; x < OW; x++) {
    const d = Math.min(x, y, OW - 1 - x, H - 1 - y), road = x >= 70 && x <= 73 && y > H - 6;
    if (ter[y][x] === 2 && d >= 1) continue;
    if (d < 4 && !road) { const open = OPEN_E(x, y); if (!open) solid[y][x] = true; if ((x + y) % 2 === 0 && R() < .8) { const t = ['treeP', 'treeC', 'treeA', 'treeP'][Math.floor(R() * 4)]; if (!open) BORDER.push([x, y, t]); } }
    else if (road && d < 4) solid[y][x] = x === 70 || x === 73;
  }
  const R2 = mulberry(5151);
  for (let y = 0; y < H; y++) for (let x = OW; x < W; x++) {
    const d = Math.min(x, y, W - 1 - x, H - 1 - y);
    if (d < 4) { solid[y][x] = true; if ((x + y) % 2 === 0 && R2() < .8) BORDER.push([x, y, ['treeP', 'treeC', 'treeA', 'treeP'][Math.floor(R2() * 4)]]); }
  } }
// debris: the original game's noise placement, thicker in the woods, light on the town ground, none on the farmstead and roads
const DEB = []; const occ = Array.from({ length: H }, () => new Array(W).fill(-1));
{ const R = mulberry(20261201), G = 8, lat = [];
  for (let j = 0; j <= H / G + 2; j++) { lat.push([]); for (let i = 0; i <= OW / G + 2; i++) lat[j].push(R()); }
  { const RL = mulberry(20261211); for (const row of lat) while (row.length <= W / G + 3) row.push(RL()); }   /* the new strip's noise */
  const noise = (x, y) => { const gx = x / G, gy = y / G, i = Math.floor(gx), j = Math.floor(gy), fx = gx - i, fy = gy - j, s = t => t * t * (3 - 2 * t);
    const a = lat[j][i], b = lat[j][i + 1], c = lat[j + 1][i], d = lat[j + 1][i + 1]; return a + (b - a) * s(fx) + (c - a) * s(fy) + (a - b - c + d) * s(fx) * s(fy); };
  const free = (x, y) => x > 3 && y > 3 && x < W - 4 && y < H - 4 && !solid[y][x] && !ter[y][x] && occ[y][x] < 0;
  const nearRoad = (x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const v = ter[y + dy] && ter[y + dy][x + dx]; if (v === 1 || v === 3) return true; } return false; };
  const farm = (x, y) => { const rx = x - O.x, ry = y - O.y; return Math.hypot(rx - 29, (ry - 13) * 1.1) < 8.5 || (rx >= 26 && rx <= 31 && ry < 20 && ry > -2) || Math.hypot(rx - 19, ry - 12) < 3.5 || (rx >= 5 && rx <= 16 && ry >= 5 && ry <= 17) || (rx >= 20 && rx <= 42 && ry >= 21 && ry <= 34) || (rx >= 20 && rx <= 24 && ry >= 12 && ry <= 17); };
  const clearZone = (x, y) => farm(x, y) || nearRoad(x, y) || (x >= PLAZA.x - 3 && x <= PLAZA.x + PLAZA.w + 2 && y >= ROOTGATE.y - 1 && y <= PLAZA.y + PLAZA.h + 2) || (x >= STAND.x - 3 && x <= AST.x + 5 && y >= AST.y - 2 && y <= STAND.y + 4);
  let Rd = R; const add = (k, x, y) => { occ[y][x] = DEB.length; DEB.push({ k, x, y, hp: DEBRIS[k].hp, v: Math.floor(Rd() * 4) }); };
  const pass = (xa, xb, WW, TW, RR) => { Rd = RR; const R = RR; for (let y = 4; y < H - 4; y++) for (let x = xa; x < xb; x++) {
    if (!free(x, y) || clearZone(x, y)) continue;
    const n = noise(x, y), r = R(), edge = Math.min(x, y, WW - 1 - x, H - 1 - y), town = x >= TW.x0 && x <= TW.x1 && y >= TW.y0 && y <= TW.y1, wild = inWild(x, y);
    if (town) { if (r < .05) add('weeds', x, y); else if (r < .065) add('pebble', x, y); else if (r < .07) add('rocks', x, y); continue; }
    const woods = n + (edge < 12 ? (12 - edge) * .02 : 0) - (wild ? .25 : 0);
    if (woods > .64) { let crowded = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const o = occ[y + dy] && occ[y + dy][x + dx]; if (o >= 0 && DEBRIS[DEB[o].k].tree) crowded = true; }
      if (!crowded && r < .5) { add(r < .2 ? 'pine' : r < .4 ? 'oak' : 'birch', x, y); continue; } if (r < .75) add('weeds', x, y); continue; }
    if (r < .12) add('weeds', x, y); else if (r < .16) add('pebble', x, y); else if (r < .18) add('rocks', x, y); else if (r < .187) add('boulder', x, y);
    else if (r < .2) add('bush', x, y); else if (r < .21) add('stump', x, y); else if (r < .22) add(R() < .5 ? 'oak' : 'pine', x, y);
  } };
  pass(4, OW - 4, OW, TOWN0, R);   /* the valley as it always was */
  pass(OW - 4, W - 4, W, TOWN, mulberry(20261212));   /* the new east land */
  // the old strip between the first town ground and the old edge is town ground now: its trees and boulders are cleared (picture only)
  for (const d of DEB) if (d.x > TOWN0.x1 && d.x < OW && inTownXY0(d.x, d.y) && (DEBRIS[d.k].tree || DEBRIS[d.k].hp > 2)) d.gone = true;
  // old trees (14 Dec 2026): about one oak or pine in OLD_TREE grows old and big, picked by where it stands, not by a new random draw, so nothing on any farm moves;
  // a tree already felled stays a stump (S.cleared).
  const OLD_TREE = 7;
  for (const d of DEB) if (!d.gone && (d.k === 'oak' || d.k === 'pine') && ((Math.imul(d.x, 73856093) ^ Math.imul(d.y, 19349663)) >>> 0) % OLD_TREE === 0) {
    d.k = d.k === 'oak' ? 'old_oak' : 'great_pine'; d.hp = DEBRIS[d.k].hp; } }
// ---------- Hollis's camp (5 Dec 2026): the developer's tent and props (art/camp, tools/art/cut_camp.py) on the open ground east of the valley
// road that the map always kept clear. Each prop: [picture, left tile, bottom tile, tiles wide, solid rows]; the picture stands centred on
// its footprint. The crop patch is his: always ripe, never yours to pick. The two starters you didn't choose live here.
const CAMP = { x0: 72, y0: 88, x1: 88, y1: 103, yard: [74, 94, 86, 100],
  props: [['camp_tent', 77, 93, 6, 2], ['camp_worktable', 74, 92, 2, 1], ['camp_barrel', 84, 93, 1, 1], ['camp_campfire', 75, 96, 2, 1], ['camp_mapcase', 83, 96, 2, 1], ['camp_den', 85, 98, 2, 1]],
  mat: [85, 99, 2], patch: [78, 98, 4, 2, ['turnip', 'carrot', 'tomato', 'corn', 'carrot', 'tomato', 'corn', 'turnip']],
  glow: [[77 * T + 8, 94 * T - 41, 0xFFB040], [76 * T, 97 * T - 7, 0xFF8A30]] };   /* the lantern on the tent pole, the campfire */
const inCamp = (x, y) => x >= CAMP.x0 && x <= CAMP.x1 && y >= CAMP.y0 && y <= CAMP.y1;
for (let y = CAMP.y0; y <= CAMP.y1; y++) for (let x = CAMP.x0; x <= CAMP.x1; x++) if (occ[y][x] >= 0) DEB[occ[y][x]].gone = true;   /* picture only: S.cleared isn't touched */
for (const [, x, y, w, h] of CAMP.props) rect(solid, x, y - h + 1, w, h, true);
{ const [x, y, w, h] = CAMP.patch; rect(solid, x, y, w, h, true); }
// ---------- the four ways out of the valley (11 Dec 2026, the developer: "make 4 paths that lead out of the map that are unlocked as we
// progress through the game") ----------
// Each is a track to the map's edge, blocked by something you can see from the start, with a sign saying what will open it. The tracks are
// laid after the trees and rocks are scattered, so nothing else moves; a tile holding something of yours is left as it is. The places
// beyond (design/game-plan.md) come one at a time; until then an open way says so at its sign. `open` is checked each morning and when the
// farm loads; S.exits (new field) remembers which have been announced. Unlock points are starting values, the developer's to change.
const EXITS = {
  west: { name: 'The Lakeshore', road: [[0, 70, 22, 2]], block: [4, 70, 2, 2], sign: [7, 69], look: 'overgrowth',
    what: 'An old track to the far side of the lake: a jetty, a rowboat for the deep water, crab pots and fish that bite only at certain hours.',
    when: "The track is lost under brambles. Arthur knows the way: rescue him from the Sunken Hollows and help him with his Glowfin.", open: () => (S.vq || {}).arthur === 'done' },
  south: { name: 'The Proving Grounds', road: [], block: [71, 108, 2, 1], sign: [74, 106], look: 'gate',
    what: 'An old training ground down the valley road: rematches with trainers, a weekly ladder, and practice for night raids.',
    when: 'The gate is chained shut. Hollis says it can open once the valley has stood through its first night raid.', open: () => (S.raidsWon || 0) >= 1 },
  north: { name: 'The Old Quarry', road: [[38, 0, 2, 17], [38, 16, 22, 2]], block: [38, 4, 2, 2], sign: [40, 7], look: 'rocks',
    what: 'The valley\'s old quarry up in the hills: dig down floor by floor, deeper for better ore and worse company, by the light of a lantern.',
    when: 'A rockfall blocks the old quarry road. It will take miners to clear it, and the last of them went to Dustfall Canyon.', open: () => !!(S.exitOpen || {}).north },
  east: { name: 'The Wildwood Sanctuary', road: [[159, 54, 11, 2]], block: [164, 54, 2, 2], sign: [162, 53], look: 'brambles',
    what: 'Quiet woodland past the town where your herd can roam free, eggs can hatch and wild Bloombeasts come to visit.',
    when: "Thick brambles. Rowan says that once his ranch is fully built (tier 3) he'll clear a way through for the herd.", open: () => bTier('rowan') >= 3 },
};
{ const mine = (x, y) => { const k = x + ',' + y; return S && ((S.objs || {})[k] || (S.soil || {})[k] || (S.fences || {})[k] || (S.paths || {})[k]); };
  for (const E of Object.values(EXITS)) for (const [x0, y0, w, h] of E.road) for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
    if (x < 0 || y < 0 || x >= W || y >= H || mine(x, y) || ter[y][x] === 2) continue; ter[y][x] = 1; solid[y][x] = false;
    for (let j = -1; j <= 4; j++) for (let i = -1; i <= 1; i++) { const o = occ[y + j] && occ[y + j][x + i]; if (o >= 0 && !mine(x + i, y + j)) DEB[o].gone = true; }   /* a clear verge: trees below a tile are drawn up over it */
    for (let i = BORDER.length - 1; i >= 0; i--) if (Math.abs(BORDER[i][0] - x) <= 1 && BORDER[i][1] >= y - 1 && BORDER[i][1] <= y + 4) BORDER.splice(i, 1); }   /* the edge's trees stay solid but leave the gap open to see */
  for (const E of Object.values(EXITS)) { const [x0, y0, w, h] = E.block; for (let y = y0 - 1; y < y0 + h + 4; y++) for (let x = x0 - 1; x <= x0 + w; x++) if (occ[y] && occ[y][x] >= 0) DEB[occ[y][x]].gone = true;
    const [sx, sy] = E.sign; if (occ[sy] && occ[sy][sx] >= 0) DEB[occ[sy][sx]].gone = true; } }
const exitOf = (x, y) => Object.entries(EXITS).find(([, E]) => { const [x0, y0, w, h] = E.block, [sx, sy] = E.sign; return (x >= x0 && x < x0 + w && y >= y0 && y < y0 + h) || (x === sx && y === sy); });
const exitShut = id => !EXITS[id].open();
const exitBlock = (x, y) => { const e = exitOf(x, y); if (!e) return false; const [x0, y0, w, h] = e[1].block; return (x === e[1].sign[0] && y === e[1].sign[1]) || (exitShut(e[0]) && x >= x0 && x < x0 + w && y >= y0 && y < y0 + h); };
function exitTalk(id) { const E = EXITS[id], shut = exitShut(id); sfx('click'); if (!shut && typeof openPlace === 'function' && id !== 'north') return openPlace(id);
  modal(`<h2>${E.name}</h2><p>${E.what}</p><p><b>${shut ? 'Closed for now.' : 'The way is clear.'}</b> ${shut ? E.when : `${E.name} opens in a later update. Come back then.`}</p><div class="row" style="justify-content:flex-end"><button class="mbtn" id="mClose">Close</button></div>`); }
function exitsDraw(sc) { for (const o of sc.exitSpr || []) o.destroy(); sc.exitSpr = [];
  for (const [id, E] of Object.entries(EXITS)) { const [x0, y0, w, h] = E.block, [sx, sy] = E.sign, put = (k, x, y, ox = 0) => { if (!sc.textures.exists(k)) return; sc.exitSpr.push(sc.add.image(x * T + 8 + ox, (y + 1) * T, k).setOrigin(.5, 1).setDepth((y + 1) * T - 2)); };
    put('o_signpost', sx, sy);
    if (!exitShut(id)) continue;
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
      if (E.look === 'rocks') put((x + y) % 2 ? 'boulder' : 'rocks', x, y, (x + y) % 2 ? 0 : 3);
      else if (E.look === 'gate') put('gate_c', x, y);
      else { const ferns = ['dc_fern_a', 'dc_fern_b', 'dc_fern_c', 'dc_fern_d'].filter(k => sc.textures.exists(k)), q = (x * 7 + y * 3) % 4;   /* a tangle you can't push through */
        if (E.look === 'brambles' && (x + y) % 2) put('stump', x, y); for (let i = 0; i < 3 && ferns.length; i++) put(ferns[(q + i) % ferns.length], x, y, i * 5 - 5); } } } }
function exitsMorning() { const X = S.exits = S.exits || {}; for (const [id, E] of Object.entries(EXITS)) if (!X[id] && E.open()) { X[id] = 1; setTimeout(() => toast(`The way to ${E.name} is clear. Follow the track out of the valley.`, 3600), 2400); } }
const debAt = (x, y) => { if (x < 0 || y < 0 || x >= W || y >= H) return null; const i = occ[y][x]; if (i < 0) return null; const d = DEB[i]; return d && !d.gone ? d : null; };
const inR = (x, y, [a, b, w, h]) => x >= a && x < a + w && y >= b && y < b + h;
const penFence = k => { const st = SITES[k], P = st.pen, out = new Set(); for (let x = P.x0; x <= P.x1; x++) for (const y of [P.y0, P.y1]) out.add(x + ',' + y);
  for (let y = P.y0; y <= P.y1; y++) for (const x of [P.x0, P.x1]) out.add(x + ',' + y); for (const [x, y] of st.gate) out.delete(x + ',' + y);
  return out; };
const SITE0 = JSON.parse(JSON.stringify(SITES));
const siteBox = st => { const xs = [st.x, st.x + st.w - 1, st.pen.x0, st.pen.x1, st.sign[0], st.manger[0] + 1], ys = [st.y, st.y + st.h - 1, st.pen.y0, st.pen.y1, st.sign[1], st.manger[1]];
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
function shiftSite(id, dx, dy) { const a = SITE0[id], st = SITES[id];
  st.x = a.x + dx; st.y = a.y + dy; st.solid = [a.solid[0] + dx, a.solid[1] + dy, a.solid[2], a.solid[3]]; st.pen = { x0: a.pen.x0 + dx, x1: a.pen.x1 + dx, y0: a.pen.y0 + dy, y1: a.pen.y1 + dy };
  st.gate = a.gate.map(([x, y]) => [x + dx, y + dy]); st.manger = [a.manger[0] + dx, a.manger[1] + dy]; st.sign = [a.sign[0] + dx, a.sign[1] + dy];
  try { PEN_FENCE[id] = penFence(id); } catch (e) {} }
for (const id of Object.keys(SITES)) if (S[id] && S[id].at) shiftSite(id, ...S[id].at);   // a coop or barn you placed somewhere else
const PEN_FENCE = { coop: penFence('coop'), barn: penFence('barn') };
const fenceAt = (x, y) => !!((S.fences[x + ',' + y] && S.fences[x + ',' + y] !== 'o') || Object.keys(SITES).some(k => S[k] && S[k].built && PEN_FENCE[k].has(x + ',' + y)));
function dynBlock(x, y) {
  const k = x + ',' + y; const tile=S.objs[k], item=ITEMS[tile?.part ? S.objs[tile.part]?.t : tile?.t]; if ((tile && !item?.floorTrap && !item?.passGate) || fenceAt(x, y)) return true;
  for (const r of Object.values(S.res || {})) { const B = r.x != null && TOWN_B[r.b]; if (B && x >= r.x && x < r.x + B.w && y >= r.y && y < r.y + B.h) return true; }   /* a resident's building in the town */
  if (boardAt(x, y)) return true;   /* the notice board */
  if (exitBlock(x, y)) return true;   /* the ways out of the valley (EXITS) */
  for (const [id, st] of Object.entries(SITES)) {
    if (S[id] && S[id].built) { if (inR(x, y, st.solid) || (y === st.manger[1] && (x === st.manger[0] || x === st.manger[0] + 1))) return true; }
  }
  return false;
}
// weeds, pebbles and windfalls don't stop you walking (17 Dec 2026, the developer: the map was "really awkward to navigate": nearly 3,200 of them
// stood on the valley's open ground, each as solid as a tree). Trees, stumps, bushes, rocks and boulders still block, and nothing can be placed on them.
const WADE = new Set(['weeds', 'pebble']);
const wadeAt = (x, y) => { const d = debAt(x, y); return !!d && (WADE.has(d.k) || !!DEBRIS[d.k].forage) && !solid[y][x] && !dynBlock(x, y); };
const blocked = (tx, ty) => tx < 0 || ty < 0 || tx >= W || ty >= H || solid[ty][tx] || !!debAt(tx, ty) || dynBlock(tx, ty);
// apply saved clearings once (a felled tree leaves its matching stump)
for (const k of Object.keys(S.cleared)) { const [x, y] = k.split(',').map(Number), d = debAt(x, y); if (!d) continue; const v = S.cleared[k];
  if (v === 'gone') d.gone = true; else { d.k = 'stump'; d.hp = DEBRIS.stump.hp; d.tex = v.startsWith('stump_') ? v : null; } }

for (const [k, v] of Object.entries(S.paths)) { const [x, y] = k.split(',').map(Number); ter[y][x] = v === 3 ? 3 : 1; }

// Motion profiles use native sheet frames. One stride is one complete walk cycle in world pixels.
const BLOOM_GAITS = {
  quick:  {stride:37, idle:[800,120,140,460], beats:[.24,.50,.74,1]},
  bounce: {stride:44, idle:[230,310,160,350], beats:[.18,.54,.72,1]},
  rooted: {stride:62, idle:[600,480,510,640], beats:[.25,.50,.75,1]},
  heavy:  {stride:59, idle:[670,240,380,520], beats:[.32,.50,.82,1]},
  glide:  {stride:50, idle:[380,310,400,320], beats:[.25,.50,.75,1]},
  steady: {stride:51, idle:[470,260,310,400], beats:[.25,.50,.75,1]}
};
function bloomGait(sp) {
  const q=SPECIES[sp]||{}, family=q.line||sp;
  if (['skimble','croakle','acorrel'].includes(family)) return BLOOM_GAITS.bounce;
  if (['flickit','joltpick','whisperlynx','eelspark'].includes(family)) return BLOOM_GAITS.quick;
  if (['knellum','fernhart','lilyshell'].includes(family)) return BLOOM_GAITS.rooted;
  if (['brookdart','duskowl','glimmerfly','skimwing','murkheron'].includes(family)) return BLOOM_GAITS.glide;
  return q.role==='tank'?BLOOM_GAITS.heavy:BLOOM_GAITS.steady;
}
function bloomFrames(sp,frames,kind) {
  const g=bloomGait(sp);
  // Phaser adds duration to the base 50 ms. Keep attack contact at 170/200 ms.
  const contact=['ranged','magic'].includes(SPECIES[sp].role)?200:170;
  const ms=kind==='idle'?g.idle:kind==='walk'?
    g.beats.map((v,i)=>Math.round((v-(g.beats[i-1]||0))*g.stride*1000/96)):
    [contact-70,70,85,85];
  return frames.map((f,i)=>({...f,duration:ms[i]-50}));
}
function bloomStep(m,spr,distance) {
  const q=SPECIES[spr.sp], cols=q.cols||4, g=bloomGait(spr.sp);
  m.stride=((m.stride||0)+distance/g.stride)%1;
  const col=cols===4?g.beats.findIndex(end=>m.stride<end):Math.floor(m.stride*cols);
  const frame={down:0,left:1,right:2,up:3}[m.dir]*cols+col;
  if (spr.anims.isPlaying) spr.anims.stop();
  if (spr.frame?.name!==frame) spr.setFrame(frame);
}
// Sample the same point on the curve at any refresh rate. Discard discontinuities at doors.
function bloomGoal(sc) {
  const {mon:m,p,trail:t}=sc;
  let x=p.x,y=p.y,left=32;
  for(let i=t.length-1;i>=0 && left>0;i--) {
    const dx=t[i][0]-x,dy=t[i][1]-y,len=Math.hypot(dx,dy);
    if (!len) continue;
    if (len>48) { t.splice(0,i+1); break; }
    const f=Math.min(1,left/len);
    x+=dx*f; y+=dy*f; left-=len*f;
  }
  const gap=Math.hypot(m.x-p.x,m.y-p.y);
  // Predict a head-on crossing from actual travel, not stick direction (which can turn in place).
  const vx=p.x-(m.farmerX??p.x),vy=p.y-(m.farmerY??p.y),v=Math.hypot(vx,vy);
  m.farmerX=p.x; m.farmerY=p.y;
  if (m.yieldTo) {
    const a=m.yieldTo, ahead=(a.x-p.x)*a.ux+(a.y-p.y)*a.uy;
    if (ahead > -18 && gap<48 && sc.freeP(a.x,a.y) && (!v || vx*a.ux+vy*a.uy>0)) return [a.x,a.y];
    m.yieldTo=null;
  }
  if (v>.01 && v<16 && gap<40) {
    const ux=vx/v,uy=vy/v,rx=m.x-p.x,ry=m.y-p.y,side=ry*ux-rx*uy;
    if (rx*ux+ry*uy>0 && Math.abs(side)<15) {
      const sign=side<0?-1:1;
      for (const offset of [sign*24,-sign*24,sign*16,-sign*16]) {
        const tx=m.x-uy*(offset-side),ty=m.y+ux*(offset-side);
        if (bloomClear(sc,m.x,m.y,tx-m.x,ty-m.y)) {
          m.yieldTo={x:tx,y:ty,ux,uy}; return [tx,ty];
        }
      }
      // In a single-tile passage, wait for the player to pass.
      if (sc.freeP(m.x,m.y)) return [m.x,m.y];
    }
  }
  if (!left && Math.hypot(x-p.x,y-p.y)>=18 && sc.freeP(x,y)) return [x,y];
  // On a reversal let the farmer pass instead of chasing a constantly changing side.
  if (gap>=18 && gap<=42 && sc.freeP(m.x,m.y)) return [m.x,m.y];
  const [a,b]=DV[p.dir]||[0,1];
  const choices=[[-b,a],[b,-a],[-a,-b],[a,b]];
  let best=null,cost=Infinity;
  for(const [vx,vy] of choices) {
    const tx=p.x+vx*24,ty=p.y+vy*24;
    const d=Math.hypot(tx-m.x,ty-m.y);
    if (d<cost && sc.freeP(tx,ty)) { cost=d; best=[tx,ty]; }
  }
  return best||[p.x,p.y];
}
function bloomClear(sc,x,y,dx,dy) {
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2));
  for(let i=1;i<=n;i++) if(!sc.freeP(x+dx*i/n,y+dy*i/n)) return false;
  return true;
}
function bloomRoute(sc,m,x,y,dt) {
  if (bloomClear(sc,m.x,m.y,x-m.x,y-m.y)) { m.route=null; return [x,y]; }
  const gx=Math.floor(x/T),gy=Math.floor((y-2)/T);
  const key=gx+','+gy;
  if (!m.route || (m.route.age-=dt)<=0 || (m.route.key!==key && !m.route.steps.length)) {
    const sx=Math.floor(m.x/T),sy=Math.floor((m.y-2)/T);
    const steps=sc.findPath(sx,sy,new Set([key]),350)||[];
    m.route={key,steps,age:.25};
  }
  const steps=m.route.steps;
  for(let i=Math.min(steps.length,4)-1;i>=0;i--) {
    const tx=steps[i][0]*T+8,ty=steps[i][1]*T+10;
    if (Math.hypot(tx-m.x,ty-m.y)<1) { steps.splice(0,i+1); break; }
    if (bloomClear(sc,m.x,m.y,tx-m.x,ty-m.y)) return [tx,ty];
  }
  return [m.x,m.y];
}

class Farm extends Phaser.Scene {
  constructor(key = 'farm') { super(key); }
  preload() {
    for (const [k, v] of Object.entries(ASSETS)) {
      if (k.startsWith('ui_') || k.startsWith('mk_') || k.startsWith('jk_') || k.startsWith('bl_')) continue;
      if (k === 'terrain') this.load.spritesheet(k, v, { frameWidth: 16, frameHeight: 16 });
      else if (k === 'fences') this.load.spritesheet(k, v, { frameWidth: 16, frameHeight: 16 });
      else if (k === 'farmer_mine') this.load.spritesheet(k, v, { frameWidth: 48, frameHeight: 64 });
      else if (k === 'farmer' || k.startsWith('npc_')) this.load.spritesheet(k, v, { frameWidth: 48, frameHeight: 64 });
      else if (k.startsWith('en_') || k.startsWith('wl_')) this.load.spritesheet(k, v, { frameWidth: 64, frameHeight: 64 });
      else if (k.startsWith('pet_')) this.load.spritesheet(k, v, { frameWidth: 32, frameHeight: 32 });
      else if (k.startsWith('tf_')) this.load.spritesheet(k, v, { frameWidth: 16, frameHeight: 32 });   // townsfolk for the opening dream: 24 x 2 cells (standing, walking)
      else if (AN_SIZE[k]) this.load.spritesheet(k, v, { frameWidth: AN_SIZE[k], frameHeight: AN_SIZE[k] });
      else if (k === 'crops' || k === 'crops_rw' || k === 'crops_herb' || k === 'crops_marsh') this.load.spritesheet(k, v, { frameWidth: 16, frameHeight: 32 });
      else if (k.startsWith('ar_')) { if (armourWorn(k)) this.load.spritesheet(k, v, { frameWidth: 48, frameHeight: 64 }); }   // 7 MB each: only what you're wearing (armourLoad fetches the rest when you put it on)
      else if (k.startsWith('mon_')) { const c = SPECIES[k.slice(4)].cell; this.load.spritesheet(k, v, { frameWidth: c, frameHeight: c }); }
      else if (k === 'fx' || k.startsWith('fxs_')) this.load.spritesheet(k, v, { frameWidth: 32, frameHeight: 32 });   /* fxs_<element>: an element's attack effects, three rows of eight (tools/art/cut_attack_fx.py) */
      else if (/^farmer_(sword|sling|staff|spear|hammer|bow|boomerang|wand|orb)$/.test(k)) this.load.spritesheet(k, v, { frameWidth: 48, frameHeight: 64 });
      else this.load.image(k, v);
    }
  }
  create() {
    if (S.intro === 'wake' && this.scene.key === 'farm') { this.redirect = true; window._spawn = 'bed'; return this.scene.start('house'); }
    this.valleyLife = null; this.porchLights = []; this.tagReady = 0;
    this._resume = null;
    if (!window._resumed && this.scene.key === 'farm') { window._resumed = 1; const a = S.at;
      if (S.run) { if (!window._spawn) window._spawn = 'rootgate'; }
      else if (a && !window._spawn && ['done', 'weapon', 'loop', 'gate'].includes(S.intro)) {
        if (a.s === 'house') { this.redirect = true; window._spawn = 'at'; return this.scene.start('house'); }
        if (a.s === 'shop' && (window.scene = this) && shopOf(a.id)) { this.redirect = true; window._shop = a.id; window._spawn = 'at'; return this.scene.start('shop'); }
        if (a.s === 'farm') this._resume = a; } }
    this.redirect = false;
    window.scene = this; this.sleeping = false; armourTidy();
    const tt = this.textures.get('terrain'); if (!tt.has('soil_d')) { tt.add('soil_d', 0, 331, 140, 26, 25); tt.add('soil_w', 0, 331, 204, 26, 25); }
    furnTextures(this); if (!this.textures.exists('ground')) this.makeGround(); this.add.image(0, 0, 'ground').setOrigin(0).setDepth(-10);
    if (!this.anims.exists('f_idle_down')) this.makeAnims();
    this.makeProps();
    for (const [x, y, k0] of S.extra) if ((occ[y][x] < 0 || DEB[occ[y][x]].gone) && !inCamp(x, y)) { const k = k0 || 'weeds'; occ[y][x] = DEB.length; DEB.push({ k, x, y, hp: DEBRIS[k].hp, v: (x + y) % 4, extra: 1 }); }
    townTidy();   /* weeds and loose stones round the town's buildings (17 Dec 2026) */
    for (const d of DEB) { d.spr = null; if (!d.gone) this.drawDeb(d); }
    // dug soil joins up: one picture for each mix of neighbours (up, right, down, left), built from the single soil patch so beds have no grass showing between tiles
    if (!this.textures.exists('soil_d_0')) { const src = tt.getSourceImage();
      for (const [v, fy] of [['d', 140], ['w', 204]]) for (let m = 0; m < 16; m++) { const cv = this.textures.createCanvas(`soil_${v}_${m}`, 26, 25), g = cv.getContext(), put = (sx, sy, w, h, dx, dy) => g.drawImage(src, 331 + sx, fy + sy, w, h, dx, dy, w, h);
        for (const qx of [0, 1]) for (const qy of [0, 1]) { const H = !!(m & (qx ? 2 : 8)), V = !!(m & (qy ? 4 : 1)), ex = qx ? 13 : 0, ey = qy ? 13 : 0, eh = qy ? 12 : 13, tx = 5 + 8 * qx, ty = 5 + 8 * qy;
          if (!H && !V) { put(ex, ey, 13, eh, ex, ey); continue; }
          if (V) put(9, ty, 8, 8, tx, ty); else put(9, ey, 8, eh, tx, ey);
          if (!H) put(qx ? 21 : 0, 9, 5, 8, qx ? 21 : 0, ty); }
        cv.refresh(); } }
    this.soilSpr = {}; for (const k of Object.keys(S.soil)) this.drawSoil1(k);
    this.objSpr = {}; this.glows = []; this.machBars = new Set(); this.forgeLit = []; this.forgeFrames(); this.weaponFx(); this.time.addEvent({ delay: 140, loop: true, callback: () => this.forgeTick() }); this.time.addEvent({ delay: 11000, loop: true, callback: () => emoteTick(this) });
    this.denFit(); for (const k of Object.keys(S.objs)) this.drawObj(k);
    this.fenceSpr = []; this.drawFences(); this.drawSites(); this.makeAnimals();
    this.p = { dir: 'down', act: null, step: null, turnT: 0, idleT: 1 }; this.setTile(DOOR.x, DOOR.y + 1);
    { const a = this._resume; if (a && a.x >= 0 && a.y >= 0 && a.y < solid.length && a.x < solid[0].length && this.passable(a.x, a.y)) { this.setTile(a.x, a.y); this.p.dir = a.d || 'down'; } }
    this.pspr = this.add.sprite(0, 0, 'farmer', 0).setOrigin(.5, 1); this.makeGear(); this.trail = Array.from({ length: 30 }, (_, i) => [this.p.x, this.p.y + 29 - i]);
    this.mon = { x: this.p.x, y: this.p.y + 18, dir: 'down', act: null, inv: 0, t: 0 };
    if (S.mon.job) { this.mon.x = S.mon.job.x * T + 8; this.mon.y = S.mon.job.y * T + 12; }
    this.mspr = this.monSprite();
    if (S.mon.down) { this.mspr.setAlpha(.5); this.time.delayedCall(30000, () => { S.mon.down = false; S.mon.hp = Math.max(S.mon.hp, Math.round(monMax() * .3)); this.mspr.setAlpha(1); ui(); }); }
    this.wilds = [];   // no wild Fablemon in the valley any more (4 Dec 2026): you fight on expeditions and in raids
    if (!S.named) this.mspr.setVisible(false);
    this.night = this.add.rectangle(0, 0, 10, 10, 0x1a1f4a).setOrigin(0).setScrollFactor(0).setDepth(9000).setAlpha(0);
    this.rainG = this.add.graphics().setScrollFactor(0).setDepth(9001); this.drops = Array.from({ length: 70 }, () => [Math.random() * 1.2, Math.random()]);
    this.cam = this.cameras.main; this.cam.setBounds(0, 0, W * T, H * T); this.cam.setRoundPixels(true); this.wireTap();
    this.applyZoom(); this.cam.startFollow(this.pspr, true, .2, .2);
    this.keys = this.input.keyboard.addKeys('UP,DOWN,LEFT,RIGHT,W,A,S,D,SPACE,E');
    this.makeGhost(); this.makeTall(); valleyDress(this);
    this.input.keyboard.on('keydown', ev => {
      if (modalOpen()) return;
      const n = '1234567890-='.indexOf(ev.key); if (n >= 0) select(n);
      if (ev.key === 'k' || ev.key === 'K' || ev.key === 'Shift') this.heroDodge();
      if (ev.key === 'j' || ev.key === 'J') this.attack();
      if (ev.key === 'm' || ev.key === 'M') openMap();
      if (ev.key === 'i' || ev.key === 'I') openBag();
      if (ev.key === 'Tab') { ev.preventDefault && ev.preventDefault(); openJournal('idx'); }
    });
    this.clockAcc = 0; this.placeAll(); battleUi(false); ui(); this.light();
    if (typeof rwValley === 'function') rwValley(this);
    this.startGuide();
    if (window._morning) showMorning(this); else if (S.intro === 'done') toast(dateStr());
  }
  applyZoom() { const w = this.scale.width, h = this.scale.height, z = Math.max(1, Math.round(Math.min(w, h) / (T * 13))); this.cam.setZoom(z); this.night.setSize(w, h);
    /* a run room upright: room below its bottom edge, so you aren't hidden under the joystick and buttons when you come in at the bottom (17 Dec 2026) */
    if (this.scene.key === 'rootwood' && this.room) { const R = this.room, low = h > w ? Math.max(3, Math.ceil(.27 * h / (z * T))) : 3; this.cam.setBounds(-3 * T, -3 * T, (R.w + 6) * T, (R.h + 3 + low) * T); } }

  // ---------- world ----------
  makeGround() {
    const cv = this.textures.createCanvas('ground', W * T, H * T); cv.context.imageSmoothingEnabled = false;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) this.paintTile(cv.context, x, y);
    if (this.scene.key === 'farm') valleyGround(cv.context, 0, 0, W, H);
    cv.refresh();
  }
  paintTile(g, x, y) {   // PATH_RIM_THIN: every path edge is the same thin rim, corners square and neat
    const img = this.textures.get('terrain').getSourceImage();
    const tile = (tx, ty) => g.drawImage(img, tx * T, ty * T, T, T, x * T, y * T, T, T);
    const SETS = { 1: [0, 0], 2: [16, 0], 3: [8, 0] };
    tile(3, 2);
    const v = ter[y][x]; if (!v) return;
    const same = (i, j) => i < 0 || j < 0 || i >= W || j >= H || ter[j][i] === v;
    const n = same(x, y - 1), s = same(x, y + 1), e = same(x + 1, y), w = same(x - 1, y);
    // each quarter of the tile picks its own piece from the set, so a single tile or a one-wide track gets all its edges (a whole-tile pick left half-moons)
    // The set's grass rim is about 5px deep, which leaves a one-tile-wide path as a thin line and a single tile as a half-moon. So a tile that is thin in a direction
    // takes its rim 3px further out (a 2px rim), and thin pieces get square corners made from the two edge pieces instead of the big round one.
    const [ox, oy] = SETS[v], th = PATH_RIM_THIN && v !== 2, tV = th || (!n && !s) ? 3 : 0, tH = th || (!w && !e) ? 3 : 0;   /* paths: one thin rim everywhere (6 Dec 2026, the developer: "they need to be standardised"); water keeps its deep bank */
    const q = (tx, ty, qx, qy, sx = 0, sy = 0, cw = 8) => g.drawImage(img, (ox + tx) * T + qx * 8 + (qx ? -sx : sx) + (qx ? 8 - cw : 0), (oy + ty) * T + qy * 8 + (qy ? -sy : sy), cw, 8, x * T + qx * 8 + (qx ? 8 - cw : 0), y * T + qy * 8, cw, 8);
    for (const [qx, qy, V, Hn, dg, inner] of [[0, 0, n, w, same(x - 1, y - 1), [4, 1]], [1, 0, n, e, same(x + 1, y - 1), [3, 1]], [0, 1, s, w, same(x - 1, y + 1), [4, 0]], [1, 1, s, e, same(x + 1, y + 1), [3, 0]]]) {
      const cx = qx * 2, cy = qy * 2;
      if (!V && !Hn && (tV || tH)) { q(1, cy, qx, qy, 0, tV); q(cx, 1, qx, qy, tH, 0, 5 - tH); }
      else if (!V && !Hn) q(cx, cy, qx, qy); else if (!V) q(1, cy, qx, qy, 0, tV); else if (!Hn) q(cx, 1, qx, qy, tH, 0); else if (!dg) { if (th) { q(1, 1, qx, qy); g.fillStyle = '#479757'; g.fillRect(x * T + qx * 14, y * T + qy * 14, 2, 2); } else q(inner[0], inner[1], qx, qy); } else q(1, 1, qx, qy); }
  }
  repaint(x, y) { const cv = this.textures.get('ground'); for (let j = y - 1; j <= y + 1; j++) for (let i = x - 1; i <= x + 1; i++) if (i >= 0 && j >= 0 && i < W && j < H) this.paintTile(cv.context, i, j); if (this.scene.key === 'farm') valleyGround(cv.context, x - 1, y - 1, x + 2, y + 2); cv.refresh(); }
  // Hollis's camp: the tent and props, his always-ripe crop patch, the lantern and the fire, and the two starters you didn't choose
  makeCamp() { if (!this.textures.exists('camp_tent')) return;
    for (const [k, x, y, w] of CAMP.props) if (this.textures.exists(k)) this.add.image((x + w / 2) * T, (y + 1) * T, k).setOrigin(.5, 1).setDepth((y + 1) * T - 1);
    { const [x, y, w] = CAMP.mat; if (this.textures.exists('camp_pawbed')) this.add.image((x + w / 2) * T, (y + 1) * T - 1, 'camp_pawbed').setOrigin(.5, 1).setDepth(-3); }   /* flat on the ground */
    this.time.delayedCall(0, () => { const [x0, y0, w, h, kinds] = CAMP.patch, on = (i, j) => i >= x0 && i < x0 + w && j >= y0 && j < y0 + h ? 1 : 0;
      for (let j = y0; j < y0 + h; j++) for (let i = x0; i < x0 + w; i++) { const m = on(i, j - 1) | on(i + 1, j) << 1 | on(i, j + 1) << 2 | on(i - 1, j) << 3, C = CROPS[kinds[(j - y0) * w + (i - x0)]];
        if (this.textures.exists('soil_w_' + m)) this.add.image(i * T - 5, j * T - 5, 'soil_w_' + m).setOrigin(0).setDepth(-4);
        if (C) this.add.sprite(i * T + 8, j * T + 15, 'crops', C.row * 7 + STAGE_FRAME[3]).setOrigin(.5, 1).setDepth(j * T + 12); } });
    this.time.delayedCall(0, () => { for (const [x, y, c] of CAMP.glow) softGlow(this, x, y, c, y + 20); });   /* after create, so the night layer keeps them */
    this.campMons(); this.herdMons(); }
  // the two starters you didn't choose wander the camp yard (once you have chosen yours)
  // Bloombeasts from the herd working the farm (10 Dec 2026): each wanders its own patch, like a working partner
  herdMons() { for (const b of this.herdBeasts || []) b.spr.destroy(); this.herdBeasts = []; if (this.scene.key !== 'farm') return;
    for (const c of herdJobs()) { const sp = wSp(c); if (!this.textures.exists(monTex(sp))) continue; const x = c.job.x * T + 8, y = c.job.y * T + 12;
      const spr = this.add.sprite(x, y, monTex(sp), 1).setOrigin(.5, spOY(sp)).setDepth(y); spr.sp = sp; this.herdBeasts.push({ c, x, y, dir: 'down', t: Math.random() * 2, act: null, spr }); } }
  herdTick(dt) { for (const b of this.herdBeasts || []) { if (offShift(this,b,b.spr,dt,wType(b.c))) continue; const [lo, hi] = jobBox(b.c), j = b.c.job; this.wander(b, dt, { x0: j.x + lo, y0: j.y + lo, x1: j.x + hi, y1: j.y + hi }, 20, b.spr); b.spr.setPosition(b.x, b.y).setDepth(b.y); } }
  campMons() { for (const b of this.campBeasts || []) b.spr.destroy(); this.campBeasts = [];
    if (!S.named) return; const mine = starterOf(), [x0, y0, x1, y1] = CAMP.yard;
    STARTERS.filter(sp => sp !== mine).forEach((sp, i) => { if (!this.textures.exists(monTex(sp))) return; const x = (x0 + 2 + i * 6) * T + 8, y = (y0 + 2) * T + 8;
      this.campBeasts.push({ sp, x, y, dir: 'down', t: 1 + i, to: null, spr: this.add.sprite(x, y, monTex(sp), 1).setOrigin(.5, spOY(sp)).setDepth(y) }); }); }
  campTick(dt) { if (!this.campBeasts || !this.campBeasts.length) return; const [x0, y0, x1, y1] = CAMP.yard;
    for (const b of this.campBeasts) {
      if (campMoment(this,b,dt)) continue;
      if (!b.to) { b.t -= dt; if (b.t <= 0) { const tx = x0 + Math.floor(Math.random() * (x1 - x0 + 1)), ty = y0 + Math.floor(Math.random() * (y1 - y0 + 1)), px = tx * T + 8, py = ty * T + 12;
          let ok = !blocked(tx, ty); for (let k = 1; ok && k < 8; k++) { const ix = Math.floor((b.x + (px - b.x) * k / 8) / T), iy = Math.floor((b.y - 2 + (py - b.y) * k / 8) / T); if (solid[iy][ix]) ok = false; }   /* only somewhere it can walk straight to */
          if (ok) b.to = [px, py]; else b.t = .3; }
        const k = b.sp + '_idle_' + b.dir; if (this.anims.exists(k)) b.spr.play(k, true); else { b.spr.stop(); } }
      else { const dx = b.to[0] - b.x, dy = b.to[1] - b.y, d = Math.hypot(dx, dy), st = Math.min(d, 26 * dt);
        if (d < 1) { b.to = null; b.t = 1.5 + Math.random() * 4; continue; }
        b.x += dx / d * st; b.y += dy / d * st; b.dir = this.dirOf(dx, dy, b.dir); if (this.anims.exists(b.sp + '_walk_' + b.dir)) b.spr.play(b.sp + '_walk_' + b.dir, true); }
      b.spr.setPosition(Math.round(b.x), Math.round(b.y)).setDepth(b.y); } }
  makeProps() {
    const prop = (key, tx, ty) => this.add.image((tx + .5) * T, (ty + 1) * T, key).setOrigin(.5, 1).setDepth((ty + 1) * T - 1);
    this.add.image(BIN.x * T, (BIN.y + 1) * T + 1, 'chest').setOrigin(0, 1).setDepth((BIN.y + 1) * T - 1);
    this.add.image(WELL.x * T, (WELL.y + 2) * T, 'well').setOrigin(0, 1).setDepth((WELL.y + 2) * T - 1);
    this.tallProps = [this.add.image(HOUSE.x * T, (HOUSE.y + 10) * T, 'house').setOrigin(0, 1).setDepth((HOUSE.y + 10) * T - 1),
      this.textures.exists('site_tree') ? this.add.image((ROOTGATE.door[0] + .5) * T, (ROOTGATE.door[1] + 1) * T, 'site_tree').setOrigin(.5, 1).setDepth((ROOTGATE.door[1] + 1) * T - 1)
        : this.add.image(ROOTGATE.x * T, (ROOTGATE.y + ROOTGATE.h) * T, 'rootgate').setOrigin(0, 1).setDepth((ROOTGATE.y + ROOTGATE.h) * T - 1)];
    if (S.restored === 'done') rootBloom(this, true);   /* the Rootgate stays in flower after Rootwood Restored */
    { const glow = this.add.ellipse((ROOTGATE.door[0] + .5) * T, (ROOTGATE.door[1] + .55) * T, 12, 5, 0x7FE0C8, .35).setDepth(-3); this.tweens.add({ targets: glow, alpha: .1, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.inOut' }); }
    if (!this.textures.exists('site_lantern_l')) for (const [x, y, k] of RUINS) this.add.image(x * T, (y + 1) * T, k).setOrigin(0, 1).setDepth((y + 1) * T - 1).setTint(0xC8C0B8);   // valley.js dresses the ancient site instead
    for (const [x, y, k] of BORDER) this.tallProps.push(prop(k, x, y));
    if (this.scene.key === 'farm') { exitsDraw(this); exitsMorning(); }
    this.makeCamp();
    const R = mulberry(77);
    for (let i = 0; i < 90; i++) { const x = Math.floor(R() * W), y = Math.floor(R() * H), k = 'tuft' + [1, 4, 5, 8, 9, 10, 11][Math.floor(R() * 7)]; if (ter[y][x] || solid[y][x] || occ[y][x] >= 0) continue; this.add.image(x * T + 8, y * T + 12, k).setDepth(-6); }
  }
  makeAnims() {
    const A = this.anims, DIR = { right: 0, up: 1, left: 2, down: 3 };
    const fr = (row, dir, n) => Array.from({ length: n }, (_, i) => ({ key: 'farmer', frame: row * 56 + DIR[dir] * n + i }));
    for (const d of Object.keys(DIR)) {
      A.create({ key: 'f_idle_' + d, frames: fr(1, d, 6), frameRate: 6, repeat: -1 });
      A.create({ key: 'f_walk_' + d, frames: fr(2, d, 6), frameRate: 13, repeat: -1 });
      if (!A.exists('g_idle_' + d)) { A.create({ key: 'g_idle_' + d, frames: fr(1, d, 6).map(f => ({ ...f, key: 'npc_guide' })), frameRate: 6, repeat: -1 }); A.create({ key: 'g_walk_' + d, frames: fr(2, d, 6).map(f => ({ ...f, key: 'npc_guide' })), frameRate: 11, repeat: -1 }); }
      A.create({ key: 'f_pick_' + d, frames: fr(3, d, 9), frameRate: 20, repeat: 0 });
      A.create({ key: 'f_dig_' + d, frames: fr(5, d, 9), frameRate: 17, repeat: 0 });
      A.create({ key: 'f_water_' + d, frames: fr(7, d, 14), frameRate: 24, repeat: 0 });
      A.create({ key: 'f_chop_' + d, frames: fr(9, d, 10), frameRate: 20, repeat: 0 });
      A.create({ key: 'f_mine_' + d, frames: Array.from({ length: 10 }, (_, i) => ({ key: 'farmer_mine', frame: DIR[d] * 10 + i })), frameRate: 20, repeat: 0 });
    }
    const af = (k, row, d, n) => Array.from({ length: n }, (_, i) => ({ key: k, frame: row * 24 + DIR[d] * n + i }));
    for (const d of Object.keys(DIR)) for (const k of Object.keys(AN_SIZE)) {
      A.create({ key: k + '_idle_' + d, frames: af(k, 1, d, 6), frameRate: 5, repeat: -1 }); A.create({ key: k + '_walk_' + d, frames: af(k, 2, d, 6), frameRate: 8, repeat: -1 }); }
    for (const k of Object.keys(PETS)) for (const d of Object.keys(DIR)) {
      A.create({ key: 'pet_' + k + '_idle_' + d, frames: Array.from({ length: 6 }, (_, i) => ({ key: 'pet_' + k, frame: DIR[d] * 6 + i })), frameRate: 5, repeat: -1 });
      A.create({ key: 'pet_' + k + '_walk_' + d, frames: Array.from({ length: 6 }, (_, i) => ({ key: 'pet_' + k, frame: 24 + DIR[d] * 6 + i })), frameRate: 8, repeat: -1 }); }
    const ER = { down: 0, left: 1, right: 2, up: 3 };
    for (const sp of Object.keys(SPECIES)) { if (A.exists(sp + '_hit')) break; const Q = SPECIES[sp], cols = Q.cols || 4, ef = (row, n = cols) => Array.from({ length: n }, (_, i) => ({ key: monTex(sp), frame: row * cols + i }));   // a sheet has 4 frames a row, or 6 with idle rows
      for (const d of Object.keys(ER)) { A.create({ key: sp + '_walk_' + d, frames: cols===4?bloomFrames(sp,ef(ER[d]),'walk'):ef(ER[d]), frameRate: cols>4?11:20, repeat: -1 }); A.create({ key: sp + '_atk_' + d, frames: cols===4?bloomFrames(sp,ef(4+ER[d]),'attack'):ef(4+ER[d]), frameRate: cols>4?16:20, repeat: 0 });
        if (Q.idle) A.create({ key: sp + '_idle_' + d, frames: bloomFrames(sp,ef(Q.idle+ER[d],4),'idle'), frameRate: 20, repeat: -1 }); }
      A.create({ key: sp + '_hit', frames: ef(8, 2), frameRate: 8, repeat: 0 }); A.create({ key: sp + '_faint', frames: ef(9, 4), frameRate: 5, repeat: 0 }); }
    // the farmer's weapon swings (10 frames a direction) and the combat effects (4 frames a row)
    for (const [w, tex] of [['sword', 'farmer_sword'], ['sling', 'farmer_sling'], ['staff', 'farmer_staff'], ...['spear', 'hammer', 'bow', 'boomerang', 'wand', 'orb'].map(n => [n, 'farmer_' + n])]) for (const d of Object.keys(DIR))
      if (!A.exists('f_' + w + '_' + d)) A.create({ key: 'f_' + w + '_' + d, frames: Array.from({ length: 10 }, (_, i) => ({ key: tex, frame: DIR[d] * 10 + i })), frameRate: 26, repeat: 0 });
    FX_ROWS.forEach((n, r) => { if (n && !A.exists('fx_' + n)) A.create({ key: 'fx_' + n, frames: [0, 1, 2, 3].map(i => ({ key: 'fx', frame: r * 4 + i })), frameRate: 14, repeat: 0 }); });
    for (const k of Object.values(EL_FX)) if (this.textures.exists(k) && !A.exists(k + '_melee')) { const fr = (l) => l.map(i => ({ key: k, frame: i }));
      A.create({ key: k + '_melee', frames: fr([0, 1, 2, 3, 4, 5, 6, 7]), frameRate: 22, repeat: 0 }); A.create({ key: k + '_grow', frames: fr([8, 9, 10, 11]), frameRate: 18, repeat: 0 }); A.create({ key: k + '_fly', frames: fr([12, 11]), frameRate: 10, repeat: -1 });
      A.create({ key: k + '_fizz', frames: fr([13, 14, 15]), frameRate: 16, repeat: 0 }); A.create({ key: k + '_burst', frames: fr([16, 17, 18, 19, 20, 21, 22, 23]), frameRate: 15, repeat: 0 }); }
  }
  drawDeb(d) {
    const D = DEBRIS[d.k], key = d.tex || D.tex[d.v % D.tex.length];
    if (d.spr) d.spr.destroy();
    d.spr = this.add.image(d.x * T + 8, (d.y + 1) * T - (d.k === 'weeds' && !key.startsWith('dc_') ? 3 : 1), key).setOrigin(.5, 1).setDepth((d.y + 1) * T - 2);
  }
  drawSoil(k) { const [x, y] = k.split(',').map(Number); this.drawSoil1(k); for (const n of [[x, y - 1], [x + 1, y], [x, y + 1], [x - 1, y]]) { const nk = n[0] + ',' + n[1], o = this.soilSpr[nk]; if (o && S.soil[nk]) o.soil.setTexture(this.soilTex(n[0], n[1])); } }
  soilTex(x, y) { const has = (a, b) => S.soil[a + ',' + b] ? 1 : 0; return `soil_${S.soil[x + ',' + y].w ? 'w' : 'd'}_${has(x, y - 1) | has(x + 1, y) << 1 | has(x, y + 1) << 2 | has(x - 1, y) << 3}`; }
  drawSoil1(k) {
    const [x, y] = k.split(',').map(Number), s = S.soil[k]; let o = this.soilSpr[k];
    if (!s) { if (o) { o.soil.destroy(); if (o.crop) o.crop.destroy(); if (o.heat) o.heat.destroy(); glowOff(this, o.glow); delete this.soilSpr[k]; } return; }
    if (!o) o = this.soilSpr[k] = { soil: this.add.image(x * T - 5, y * T - 5, this.soilTex(x, y)).setOrigin(0).setDepth(-4) };
    o.soil.setTexture(this.soilTex(x, y));
    if (s.c) { const C = CROPS[s.c.t], sheet = C.tex && this.textures.exists(C.tex) ? C.tex : 'crops'; if (!o.crop) o.crop = this.add.sprite(x * T + 8, y * T + 15, sheet, 0).setOrigin(.5, 1);
      o.crop.setTexture(sheet, C.row * (sheet === 'crops' ? 7 : 4) + (C.sf || STAGE_FRAME)[cropStage(s.c)]).setDepth(y * T + 12); }
    else if (o.crop) { o.crop.destroy(); o.crop = null; }
    { const lit = s.c && CROPS[s.c.t].glow && cropRipe(s.c);   /* a ripe Glowroot glows: a soft light that swells and fades, brighter after dark */
      if (lit && !o.glow) { o.glow = softGlow(this, x * T + 8, y * T + 10, CROPS[s.c.t].glow, y * T + 11.5);   /* just behind the plant, so the leaves stay crisp and the light spills round them */ }
      if (!lit && o.glow) { glowOff(this, o.glow); o.glow = null; } }
    if (s.heat && s.c && !o.heat) o.heat = this.add.ellipse(x * T + 8, y * T + 12, 12, 5, 0xF2B22B, .35).setDepth(-3);
    if ((!s.heat || !s.c) && o.heat) { o.heat.destroy(); o.heat = null; }
  }

  // ---------- helpers ----------
  // gear on the farmer: armour and boots are layer sheets that follow his frames; hair or headgear and the shield sit on a head anchor per frame
  makeGear() {
    const mk = () => this.add.sprite(0, 0, '__DEFAULT').setOrigin(.5, 1).setVisible(false);
    this.gear = { held: this.add.image(0, 0, '__DEFAULT').setOrigin(0).setVisible(false), pants: mk(), legs: mk(), torso: mk(), shield: this.add.image(0, 0, '__DEFAULT').setOrigin(0).setVisible(false), head: this.add.image(0, 0, '__DEFAULT').setOrigin(0).setVisible(false) };
    const f = () => this.syncGear(); this.events.on('postupdate', f); this.events.once('shutdown', () => this.events.off('postupdate', f));
  }
  syncGear() {
    const s = this.pspr, G = this.gear; if (!G || !s || !s.frame) return;
    finishTick(this);
    const key = s.texture.key, fr = +s.frame.name, vis = s.visible && s.alpha > 0, tint = s.tintTopLeft;
    const put = (o, k, x, y, dz) => { if (!k || !this.textures.exists(k)) { if (k) armourLoad(k); return o.setVisible(false); } o.setTexture(k, o.type === 'Sprite' ? fr : undefined).setPosition(x, y).setDepth(s.depth + dz).setVisible(vis).setAlpha(s.alpha); if (s.isTinted) o.setTint(tint); else o.clearTint(); };
    put(G.pants, wearKey(S.equip.legs, key), s.x, s.y, .005); put(G.legs, wearKey(S.equip.feet, key), s.x, s.y, .01); put(G.torso, wearKey(S.equip.body, key), s.x, s.y, .02);
    { const hw = (HELD_ON || window.HELD_TEST) && key === 'farmer' && HAND[fr] && /^f_(idle|walk)_/.test((s.anims.currentAnim || {}).key || '') ? held() : null, g = hw && WEAPONS[hw.id] && GEAR.farmer[fr];
      const view = g && (g[2] === 'left' || g[2] === 'right' ? 'side' : 'front'), k = g && heldTex(hw.id, view);
      const fin = this.weaponFinishNow, ak = !k && fin && fin.until>=this.time.now && !s.isTinted && (s.anims.currentAnim||{}).key===fin.anim && /^farmer_(sword|spear|hammer|sling|staff|bow|wand|orb|boomerang)$/.test(key) ? attackMetal(this,key,fin.mat) : null;
      if (ak) {
        G.held.setTexture(ak,fr).setFlipX(s.flipX).clearTint()
          .setPosition(s.x-24,s.y-64).setDepth(s.depth+.034).setVisible(vis).setAlpha(s.alpha);
      } else if (!k) G.held.setVisible(false);
      else {
        const flip=g[2]==='down'||g[2]==='left', briar=hw.id==='brambleheart';
        const [gx,gy]=briar?HELD.sword[view]:[8,21], back=g[2]==='up';
        G.held.setTexture(k).setFlipX(flip).setPosition(s.x-24+HAND[fr][0]-(flip?(briar?23:31)-gx:gx),s.y-64+HAND[fr][1]-gy)
          .setDepth(s.depth+(back?-.003:.035)).setVisible(vis).setAlpha(s.alpha);
        if (s.isTinted) G.held.setTint(tint); else G.held.clearTint(); } }
    const a = (GEAR[key] || [])[fr]; if (!a) { G.head.setVisible(false); G.shield.setVisible(false); return; }
    const left = s.x - 24, top = s.y - 64, [ax, ay, d] = a;
    put(G.head, wearKey(S.equip.head, d) || `hg_hair_${d}`, left + ax - 16, top + ay - 14, .04);
    // shield: [where its middle goes from the head anchor, the middle of the shield in its 32px picture]
    const so = { down: [6, 18, 25, 26], up: [0, 16, 16, 24], left: [-4, 18, 10, 26], right: [4, 18, 21, 26] }[d];
    put(G.shield, wearKey(S.equip.hand, d), left + ax + so[0] - so[2], top + ay + so[1] - so[3], .03);
  }
  // ---------- Hollis: meets you, gives you your Fablemon, explains things, shows you the Rootgate and the town ground ----------
  startGuide() {
    if (!S.intro) S.intro = S.named ? 'done' : 'start';
    if (S.intro === 'wake') S.intro = 'start';
    // saves from before the new opening (4 Dec 2026): mid-lessons or mid-tour, you pick up at the weapon or the Rootgate
    if (S.intro === 'lessons' || S.intro === 'tree' || S.intro === 'town') { S.intro = S.inv.some(q => q && ITEMS[q.id] && ITEMS[q.id].weapon) ? 'gate' : 'weapon'; S.quest = { i: 0, n: {} }; }
    if (S.intro === 'gate' && S.villagers && S.villagers.bram) { S.intro = 'loop'; S.quest = null; }
    if ((S.intro === 'weapon' || S.intro === 'loop') && !S.quest) S.quest = { i: 0, n: {} };
    const gate = [ROOTGATE.door[0] + 2.5, ROOTGATE.door[1] + 3];
    const back = S.intro === 'loop' && S.quest.i === 0 && !S.quest.shown;   // just home from the first trip: he waited for you at the gate
    const at = S.intro === 'start' ? [DOOR.x + .5, DOOR.y + 3.5] : S.intro === 'fight' ? [DOOR.x + .5, DOOR.y + 3] : S.intro === 'weapon' ? [this.p.tx + 2.5, this.p.ty + 1.5] : (S.intro === 'gate' && S.gateTold) || back ? gate : S.intro === 'gate' ? [this.p.tx + 2.5, this.p.ty + 1.5] : GUIDE.camp;
    const g = this.guide = { x: at[0] * T, y: at[1] * T, dir: S.intro === 'done' || S.intro === 'loop' ? 'down' : 'up', path: [], wait: false, then: null };
    g.spr = this.add.sprite(g.x, g.y, 'npc_guide', 75).setOrigin(.5, 1);
    g.tag = this.add.text(g.x, g.y - 34, '!', { fontFamily: 'Fable, Georgia, serif', fontStyle: 'bold', fontSize: '13px', color: '#F2B22B', stroke: '#3A3A50', strokeThickness: 3 }).setOrigin(.5).setResolution(4).setDepth(9999).setVisible(false);
    // the opening (4 Dec 2026): Hollis hammers on your door for help, puts his bag down, and you find your partner hiding in it
    // then your partner drives off the wolf that chased him (a short real-time lesson with pauses), and he tells you about the tree
    if (S.intro === 'start') { this.mspr.setVisible(false);
      if (S.bagDown) { g.x = (DOOR.x + .5) * T; g.y = (DOOR.y + 3) * T; g.spr.setPosition(g.x, g.y); this.placeBag(); this.tutFoe(DOOR.x, DOOR.y + 4); }
      else { g.x = (DOOR.x + .5) * T; g.y = (DOOR.y + 9) * T; g.spr.setPosition(g.x, g.y); this.tutFoe(DOOR.x, DOOR.y + 11); toast('Someone is running up the path!', 2200);
        this.guideWalk([[DOOR.x + .5, DOOR.y + 3.6]], () => { this.tutBite = 1; this.guideTalk(GUIDE.hello, () => { S.bagDown = 1; save(); this.placeBag(true); questUi(); toast("Look in Hollis's satchel: face it and press the button", 3200); }); }); } }
    else if (S.intro === 'fight') { this.tutFoe(DOOR.x, DOOR.y + 5); this.time.delayedCall(700, () => this.tutFight()); }
    else if (S.intro === 'weapon' || S.intro === 'loop') { const go = () => modalOpen() ? this.time.delayedCall(400, go) : this.beginStep();
      if (!S.quest.shown) this.time.delayedCall(700, go); else this.time.delayedCall(700, () => questEv('check')); }
    else if (S.intro === 'gate') { g.dir = 'down'; if (!S.gateTold) this.time.delayedCall(600, () => this.guideTalk([["{happy}Come along! There's something wonderful I want to show you."]], () => this.guideToGate())); }
    questUi();
  }
  // Hollis's bag on the ground by your door; pressing the button at it plays the bag opening and then the choice of partner
  placeBag(drop) { const bx = DOOR.x + 2, by = DOOR.y + 3, x = bx * T + 8, y = (by + 1) * T - 2; this.bagT = [bx, by];
    const b = this.bagSpr = this.add.image(x, drop ? y - 10 : y, 'o_hbag').setOrigin(.5, 1).setDepth(y);
    if (drop) this.tweens.add({ targets: b, y, duration: 260, ease: 'Bounce.easeOut' });
    this.bagWig = this.time.addEvent({ delay: 2600, loop: true, callback: () => { if (!modalOpen()) this.tweens.add({ targets: b, angle: { from: -7, to: 7 }, duration: 70, yoyo: true, repeat: 3, onComplete: () => b.setAngle(0) }); } }); }
  atBag(fx, fy) { return !!this.bagT && Math.abs(fx - this.bagT[0]) + Math.abs(fy - this.bagT[1]) === 0; }
  openBagScene() { if (this.bagBusy) return; this.bagBusy = true;
    bagAnim(() => { this.tutBite = 1; this.guideTalk(GUIDE.rascals, () => { this.tutBite = 0; nameMon(() => { this.bagBusy = false; if (this.bagWig) this.bagWig.remove(); if (this.bagSpr) this.bagSpr.destroy(); this.bagT = null; S.bagDown = 0;
      this.mspr.setVisible(true); this.mon.x = this.p.x + 16; this.mon.y = this.p.y; S.mon.hp = monMax(); S.mon.down = false;
      S.intro = 'fight'; save(); questUi();
      this.guideTalk(GUIDE.chosen(), () => { this.tutGrowl(); this.time.delayedCall(900, () => this.guideTalk(GUIDE.other(), () => this.tutFight())); }); }); }); }); }
  // ---- the opening fight: one weak Briar Wolf. It snaps at Hollis (scripted) until you have a partner, then it's a real fight ----
  tutFoe(tx, ty) { if (this.tutW || typeof rwAnims !== 'function' || !this.textures.exists('en_wolf')) return; rwAnims(this);
    const E = EN.en_wolf, RL = WILD_ROLE[E.role], x = tx * T + 8, y = ty * T + 12;
    const w = this.tutW = { sp: 'en_wolf', en: E, x, y, dir: 'up', t: 1, lv: 1, cool: 1e9, act: null, aggro: false, ...foeStats(1, RL, E), home: [x, y], zone: { x0: tx - 1, y0: ty - 1, x1: tx + 1, y1: ty + 1 }, script: true, tut: true, bite: 0 };
    w.max = 80; w.hp = w.max; w.atk *= .7;   // the first foe: harder since 5 Dec 2026 (was 58 health, .45 attack), but nobody can be knocked out
    w.spr = this.add.sprite(x, y, 'en_wolf', 0).setOrigin(.5, RWM.base / RWM.cell); w.spr.sp = 'en_wolf'; w.spr.en = true; w.spr.play('en_wolf_idle_up'); this.wilds.push(w); }
  tutUpdate(dt) { const w = this.tutW, g = this.guide; if (!w || !g || w.hp <= 0) return;
    if (w.script) {   // chase Hollis and snap at his heels
      const tx = g.x - 6, ty = g.y + 20, dx = tx - w.x, dy = ty - w.y, d = Math.hypot(dx, dy);
      if (w.act === 'bite') return;
      if (d > 5) { w.dir = this.dirOf(dx, dy, w.dir); w.x += dx / d * Math.min(d, 62 * dt); w.y += dy / d * Math.min(d, 62 * dt); w.spr.play('en_wolf_walk_' + w.dir, true); }
      else { w.dir = 'up'; w.bite -= dt; if (w.bite > 0 || (modalOpen() && !this.tutBite)) { w.spr.play('en_wolf_idle_up', true); return; }
        w.bite = 1.5; w.act = 'bite'; w.spr.play('en_wolf_atk_up'); w.spr.once('animationcomplete', () => { w.act = null; });
        this.time.delayedCall(150, () => { if (!g.spr.active) return; g.spr.setTint(0xff9a9a); this.time.delayedCall(160, () => g.spr.active && g.spr.clearTint()); this.tweens.add({ targets: g.spr, x: g.x + 2, duration: 40, yoyo: true, repeat: 2, onComplete: () => g.spr.setX(g.x) });
          this.tweens.add({ targets: g.spr, y: g.y - 4, duration: 90, yoyo: true, onComplete: () => g.spr.setY(g.y) });   /* he jumps */
          this.guideBark(['Ow!', 'Help!', 'Get off!', 'Ow ow ow!', 'Not the ankles!', 'Shoo! Shoo!', 'Eek!', 'Please hurry!'][Math.floor(Math.random() * 8)], 900); }); }
      return; }
    if (!modalOpen()) this.tutT = (this.tutT || 0) + dt;   /* the dodge lesson waits a few seconds, so the two cards don't come back to back */
    if (!this.tutC2 && ((this.tutT > 6 && w.hp <= w.max * .8) || w.hp <= w.max * .45)) { this.tutC2 = 1; w.target = 'hero';
      this.tutCard('Dodging attacks', [`An enemy displays a warning symbol (<b>!</b>) before performing a powerful attack.`, `Use the <b>dodge</b> button (it has appeared above your action button) to roll away from danger. You are briefly invulnerable while dodging.`, `The wolf is coming for you now!`], () => this.guideBark('Look out! It\'s coming for you!', 1800)); }
    /* Hollis keeps a safe distance and frets out loud */
    if (!modalOpen() && (this.tutBarkT = (this.tutBarkT || 4) - dt) <= 0) { this.tutBarkT = 5 + Math.random() * 3;
      this.guideBark([`Careful! Oh, do be careful!`, `Mind its teeth!`, `I can't look! Is it over?`, `Go on, ${S.mon.name}!`, `Eek! It's looking at me again!`, `You can do it, ${S.mon.name}!`][Math.floor(Math.random() * 6)], 1800); } }
  // a line over Hollis's head (no box), and the wolf's growl
  guideBark(say, ms = 1600) { const g = this.guide; if (!g || !g.spr || !g.spr.active) return; if (this.barkT && this.barkT.active) this.barkT.destroy();
    const t = this.barkT = this.add.text(g.x, g.y - 36, say, { fontFamily: 'Fable, Georgia, serif', fontStyle: 'bold', fontSize: '8px', color: '#FCE7A8', stroke: '#3A3A50', strokeThickness: 3, align: 'center', wordWrap: { width: 112 } }).setOrigin(.5, 1).setResolution(4).setDepth(9999);
    this.tweens.add({ targets: t, y: t.y - 6, alpha: 0, delay: ms, duration: 400, onComplete: () => t.destroy() }); }
  tutGrowl() { const w = this.tutW; if (!w || !w.spr) return; const t = this.add.text(w.x, w.y - 30, 'Grrrrr...', { fontFamily: 'Fable, Georgia, serif', fontStyle: 'bold', fontSize: '8px', color: '#E89A9A', stroke: '#3A3A50', strokeThickness: 3 }).setOrigin(.5).setResolution(4).setDepth(9999);
    this.tweens.add({ targets: w.spr, x: w.x + 1.5, duration: 45, yoyo: true, repeat: 5, onComplete: () => w.spr.setX(w.x) }); this.tweens.add({ targets: t, alpha: 0, y: t.y - 6, delay: 900, duration: 400, onComplete: () => t.destroy() }); }
  // a dodge that made the wolf miss: Hollis is impressed (once)
  tutDodged() { if (this.tutDodgeSaid) return; this.tutDodgeSaid = 1; this.guideBark("Beautifully done! I'd have done exactly the same.", 2000); this.time.delayedCall(2600, () => this.guideBark('Well, perhaps with a little less grace.', 1800)); }
  tutCard(title, lines, then) { this.tutHold = true;
    modal(`<h2>${title}</h2>${lines.map(t => `<p>${t}</p>`).join('')}<div class="row" style="justify-content:flex-end"><button class="mbtn go" id="mNext">OK</button></div>`, () => { $('modal').classList.add('tbm'); $('mNext').onclick = () => { closeModal(); this.tutHold = false; if (this.mon.act !== 'faint') this.mon.act = null; if (then) then(); }; }); }
  tutFight() { const w = this.tutW; if (!w) return this.tutWon(); questUi();
    this.tutCard('Fighting alongside your Bloombeast', [`Your Bloombeast automatically attacks nearby enemies. Stay close to <b>${S.mon.name}</b> and work together to defeat your opponent.`, `Your health and your companion's health are shown by the bars at the top left: the red heart is yours, the green paw is ${S.mon.name}'s.`],
      () => { w.script = false; w.act = null; w.aggro = true; w.target = 'mon'; w.cool = 0; w.t = 1.2; this.tutBarkT = 2.5;
        const g = this.guide; if (g) this.guideWalk([[DOOR.x - 1.5, DOOR.y + 1.6]], () => { g.dir = 'down'; this.guideBark(`Come on, ${S.mon.name}! You've got this!`, 1800); }); }); }
  tutWon() { this.tutW = null; S.mon.hp = monMax(); S.hero.hp = heroMax(); ui();
    this.time.delayedCall(1300, () => this.guideTalk(GUIDE.saved(), () => { S.intro = 'weapon'; S.quest = { i: 0, n: {} }; save(); this.beginStep(); })); }
  // a step of the opening quests: the speaker explains, hands over anything it needs, and its goals show on screen
  beginStep() { const Q = QUESTS[S.intro], L = Q && Q[S.quest.i]; if (!L) return this.endQuest(); questUi();
    if (L.reunion && !S.quest.shown) return this.reunion(() => { S.quest.shown = 1; save(); questUi(); questEv('check');
      if (this.guide) this.guideWalk([[72, PLAZA.y + PLAZA.h + 1], [72, O.y + 19], [73.5, 95], GUIDE.camp], null); });
    talkSeq(this, [...(L.pre && !S.quest.pre ? [L.pre] : []), ...L.talk.map(pg => [L.who, pg])], () => { S.quest.shown = 1; S.quest.pre = 1; save();
      if (L.card && !S.quest.card) { S.quest.card = 1; save(); this.tutCard(L.card[0], L.card[1]); }
      if (L.gift && !S.quest.gift) { S.quest.gift = 1; for (const [id, n] of Object.entries(L.gift)) { addItem(id, n); toHotbar(id); } toast(Object.entries(L.gift).map(([id, n]) => `+${n} ${itemName(id)}`).join('  '), 2200); ui(); save(); }
      questEv('check');
      if (S.intro === 'loop' && S.quest.i === 0 && this.guide && Math.hypot(this.guide.x - GUIDE.camp[0] * T, this.guide.y - GUIDE.camp[1] * T) > 3 * T) this.guideWalk([[72, PLAZA.y + PLAZA.h + 1], [72, O.y + 19], [73.5, 95], GUIDE.camp], null); }); }
  nextStep() { if (modalOpen()) return setTimeout(() => this.nextStep(), 400); const Q = QUESTS[S.intro]; S.quest = { i: S.quest.i + 1, n: {} }; save(); questUi();
    if (!Q[S.quest.i]) return this.endQuest();
    this.beginStep(); }
  endQuest() { questUi();
    if (S.intro === 'weapon') { const g = this.guide, talk = () => this.guideTalk([["{happy}Now that's more like it!", "{laugh}You already look twice as prepared as I was this morning.", "{happy}Come along! There's something wonderful I want to show you."]], () => this.guideToGate());
      if (!g || Math.hypot(this.p.x - g.x, this.p.y - g.y) < 5 * T) return talk();
      toast('Hollis is waiting for you by the path', 2600); return this.guideWalk([[g.x / T, g.y / T]], talk, true); }   /* he speaks once you've come back to him */
    if (S.intro === 'loop') { S.intro = 'done'; S.quest = null; save(); questUi();
      this.guideTalk([["{happy}Now that's a weapon!", "{think}Good balance. Sturdy handle. Not bad at all.", "{laugh}Keep this up and I'll have to start worrying about the competition."]], () => toast("Bram has something to ask you. He's at Hollis's camp.", 3400), 'Bram'); } }
  guideToGate() { S.intro = 'gate'; S.gateTold = 0; questUi(); save(); toast('Follow Hollis to the Rootgate', 2400);
    this.guideWalk(this.guideRoute([[DOOR.x + .5, O.y + 19], [72, O.y + 19], [72, PLAZA.y + PLAZA.h + 1], [ROOTGATE.door[0] + 2.5, ROOTGATE.door[1] + 3]]), () => this.guideTalk(GUIDE.gate, () => {
      const [hx, hy] = ROOTGATE.door, t = this.add.text(hx * T + 8, hy * T - 6, 'Help...! Is anyone there...?', { fontFamily: 'Fable, Georgia, serif', fontStyle: 'italic', fontSize: '8px', color: '#CFE8C0', stroke: '#3A3A50', strokeThickness: 3 }).setOrigin(.5, 1).setResolution(4).setDepth(9999).setAlpha(0);
      this.tweens.add({ targets: t, alpha: .9, duration: 500, yoyo: true, hold: 1100, onComplete: () => t.destroy() }); this.cam.shake(220, .002);   /* a distant voice from the hollow */
      this.time.delayedCall(2300, () => this.guideTalk(GUIDE.gate2(), () => { S.gateTold = 1; save(); questUi(); toast('Step into the hollow at the foot of the Rootgate', 2800); })); }), true); }
  // walk along points (tile units); when follow is set, wait whenever you fall behind, and only talk once you've caught up
  // where Hollis waits during the weapon step: on the road just east of your house's path (the developer, 9 Dec 2026)
  guideWait() { const g = this.guide, [wx, wy] = GUIDE_WAIT, d = Math.hypot(g.x - wx * T, g.y - wy * T);
    if (d > T) return this.guideWalk(this.guideRoute([[wx, wy]]), null);
    g.dir = this.dirOf(this.p.x - g.x, this.p.y - g.y, g.dir); g.spr.play('g_idle_' + g.dir, true); }
  // a walk from where Hollis stands along the way given (tile units), joining it at the nearest point that's still ahead of him and
  // walking round whatever is in the way to get there, so he never doubles back to an old starting point (the developer, 9 Dec 2026)
  guideRoute(way) { const g = this.guide, D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), me = [g.x / T, g.y / T];
    let k = 0, best = 1e9; way.forEach((w, i) => { const d = D(me, w); if (d < best) { best = d; k = i; } });
    while (k + 1 < way.length && D(me, way[k + 1]) < D(way[k], way[k + 1])) k++;   /* already past it */
    const [jx, jy] = way[k].map(Math.floor), path = this.findPath(Math.floor(me[0]), Math.floor((g.y - 2) / T), new Set([jx + ',' + jy]), 20000), pts = [];
    if (path) { let dir = null; path.forEach(([x, y], i) => { const n = path[i + 1], d = n ? (n[0] - x) + ',' + (n[1] - y) : null; if (n && d !== dir) pts.push([x + .5, y + .6]); dir = d; }); }
    return pts.concat(way.slice(k)); }
  guideWalk(pts, then, follow) { const g = this.guide; g.path = pts.map(([x, y]) => [x * T, y * T]); g.then = then; g.follow = !!follow; }
  guideTalk(lines, done, who = 'Hollis') { const g = this.guide; if (g && who === 'Hollis') g.dir = this.dirOf(this.p.x - g.x, this.p.y - g.y, g.dir);
    let i = 0; const show = () => modal(`<h2>${VILLAGER[villagerOf(who)] || who}</h2>${lines[i].map(t => `<p>${t}</p>`).join('')}<div class="row" style="justify-content:flex-end"><button class="mbtn go" id="mNext">${i < lines.length - 1 ? 'Next' : 'OK'}</button></div>`, () => {
      $('mNext').onclick = () => { if (i >= lines.length) return; i++; if (i < lines.length) show(); else { closeModal(); $('mbox').innerHTML = ''; if (done) done(); } }; });
    show(); }
  guideUpdate(dt) {
    const g = this.guide; if (!g) return; const p = this.p, far = Math.hypot(p.x - g.x, p.y - g.y);
    if (S.intro === 'weapon') { const h = held(); if (h && ITEMS[h.id].weapon) questEv('hold_weapon'); }
    g.tag.setVisible((S.intro === 'gate' || S.intro === 'start') && (!g.path.length || g.wait) && !modalOpen()).setPosition(g.x, g.y - 34 + Math.sin(this.time.now / 200) * 2);
    if (S.intro === 'weapon' && !g.path.length && !g.then) { if (!modalOpen()) this.guideWait(); }   /* he said he'd wait by the path, so he does (the developer, 9 Dec 2026: he used to follow you) */
    else if (g.path.length && !modalOpen()) {
      g.wait = g.follow && far > 6 * T;
      if (!g.wait) { const [tx, ty] = g.path[0], dx = tx - g.x, dy = ty - g.y, d = Math.hypot(dx, dy), st = Math.min(d, 84 * dt);
        if (d > .5) { g.x += dx / d * st; g.y += dy / d * st; g.dir = this.dirOf(dx, dy, g.dir); g.spr.play('g_walk_' + g.dir, true); } else { g.path.shift(); if (!g.path.length && !g.then) g.dir = 'down'; } }
      else { g.dir = this.dirOf(p.x - g.x, p.y - g.y, g.dir); g.spr.play('g_idle_' + g.dir, true); }
      if (!g.path.length && g.then) { if (!g.follow || far < 3.5 * T) { const f = g.then; g.then = null; f(); } else g.path.push([g.x, g.y]); }
    } else if (!g.path.length && g.then && !modalOpen() && (!g.follow || far < 3.5 * T)) { const f = g.then; g.then = null; f(); }
    else if (!g.path.length) g.spr.play('g_idle_' + g.dir, true);
    g.spr.setPosition(Math.round(g.x), Math.round(g.y) + 1).setDepth(g.y);
    const a = (GEAR.npc_guide || [])[+g.spr.frame.name];   // a cap drawn on top, only if his sheet has gear anchors (the generator Hollis wears his own hat)
    if (!g.cap) g.cap = this.add.image(0, 0, 'hg_leather_cap_down').setOrigin(0);
    if (a) g.cap.setTexture('hg_leather_cap_' + a[2]).setPosition(g.spr.x - 24 + a[0] - 16, g.spr.y - 64 + a[1] - 14).setDepth(g.y + .04).setVisible(true); else g.cap.setVisible(false);
  }
  // A Fablemon with a light of its own (glow in its species record: Flickit's ember tail): a soft warm light over that spot that breathes,
  // with the odd spark drifting up from it. The light sits where the tail is for the way it is facing.
  monGlow(m) { const sp = this.mspr, G = SPECIES[sp.sp] && SPECIES[sp.sp].glow, t = this.time.now;
    if (!G || !sp.visible || S.mon.down || m.act === 'faint') { if (this.mglow && this.mglow.scene) this.mglow.setVisible(false); return; }
    if (!this.textures.exists('soft_glow')) { const cv = this.textures.createCanvas('soft_glow', 32, 32), c = cv.getContext(), g = c.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.35, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 32, 32); cv.refresh(); }
    if (!this.mglow || !this.mglow.scene) this.mglow = this.add.image(0, 0, 'soft_glow').setBlendMode(Phaser.BlendModes.ADD);
    const at = G.at[m.dir] || G.at.down, x = sp.x + at[0], y = sp.y + at[1];
    this.mglow.setVisible(true).setTint(G.color).setPosition(x, y).setDepth(m.y + .5).setScale(G.r / 16 * (1 + .09 * Math.sin(t / 170))).setAlpha(sp.alpha * (.5 + .18 * Math.sin(t / 290)));
    if (sp.alpha>=.95 && t > (this.glowT || 0)) { this.glowT = t + 320 + Math.random() * 380; const e = this.add.rectangle(x + (Math.random() * 8 - 4), y + 2, 1, 1, 0xFFE27A).setDepth(m.y + .6);
      this.tweens.add({ targets: e, y: e.y - 9 - Math.random() * 6, x: e.x + (Math.random() * 6 - 3), alpha: 0, duration: 700, onComplete: () => e.destroy() }); } }
  // A Fablemon that plays with something while it stands idle (toy in its species record: Skimble bounces its stone on its tail). The idle
  // frames are drawn without the stone (tools/art/cut_rootwood_sheets.py lifts it off); here it hops up from where it rests and lands again.
  monToy(m) { const sp = this.mspr, Y = SPECIES[sp.sp] && SPECIES[sp.sp].toy, an = sp.anims && sp.anims.currentAnim, idle = sp.anims.isPlaying && an && an.key.includes('_idle_');
    if (m.nap || !Y || !idle || !sp.visible || S.mon.down || !this.textures.exists(Y.tex) || !Y.at[m.dir]) {   /* a direction with no spot: the toy is part of that view's picture (Skimble from behind) */ if (this.mtoy && this.mtoy.scene) this.mtoy.setVisible(false); return; }
    if (!this.mtoy || !this.mtoy.scene) this.mtoy = this.add.image(0, 0, Y.tex);
    const at = Y.at[m.dir] || Y.at.down, ph = (this.time.now % 620) / 620, up = 4 * ph * (1 - ph);   // one hop every 0.62 s: quick up, hang, quick down
    this.mtoy.setTexture(Y.tex).setVisible(true).setAlpha(sp.alpha).setPosition(sp.x + at[0], Math.round(sp.y + at[1] - Y.hop * up)).setDepth(m.y + .4).setAngle(up * 40 * (at[0] < 0 ? -1 : 1)); }
  monSprite() { const sp = monSp(), o = this.add.sprite(0, 0, monTex(sp), 1).setOrigin(.5, spOY(sp)); o.sp = sp; if (S.mon.down) o.setFrame(9*(SPECIES[sp].cols||4)+3).setAlpha(.5); return o; }
  // play a 4-frame combat effect from the effects sheet
  // one of an element's attack effects. kind: melee (turned to the way the blow goes), fizz (a shot going out), burst (feet on y)
  elFx(k, kind, x, y, dir, ang) { const o = this.add.sprite(x, y, k, 0).setDepth(kind === 'burst' ? y + 1 : 9987);
    if (kind === 'melee') { if (dir === 'left') o.setFlipX(true); else if (dir === 'down') o.setAngle(90); else if (dir === 'up') o.setAngle(-90); }
    else if (kind === 'burst') o.setOrigin(.5, 30 / 32); else { o.setOrigin(.75, .5); if (ang != null) o.setRotation(ang); }
    o.play(k + '_' + kind); o.once('animationcomplete', () => o.destroy()); return o; }
  fx(x, y, name, flip) { if (name === 'level_up') { sfx('sparkle'); bloomBurst(this,x,y,0xffdb79,'crown',14); }
    if(name==='heal_sparkles') bloomBurst(this,x,y,0x92f6a9,'heal');
    if (!this.anims.exists('fx_' + name)) return; this._fxn = this._fxn || 0; if (this._fxn >= [8,14,24,36][bloomQuality(this)]) return; this._fxn++;   // at most 36 sparks at once
     const o = this.add.sprite(x, y, 'fx', 0).setDepth(9987).setFlipX(!!flip); o.play('fx_' + name); o.once('destroy', () => this._fxn--); o.once('animationcomplete', () => o.destroy()); return o; }
  // Emberkin's line grows into its next form when it reaches the level
  evolve(from) {
    const to = monSp(); if (to === from) return; const m = this.mon, spr = this.mspr;
    if (S.mon.name === SPECIES[from].name) S.mon.name = SPECIES[to].name;
    spr.anims.stop(); spr.setTexture(monTex(to), 1).setOrigin(.5, spOY(to)); spr.sp = to; m.act = null; bloomBurst(this,m.x,m.y-8,EL.col[SPECIES[to].type],'crown',20);
    this.fx(m.x, m.y - 14, 'level_up'); spr.setTint(0xfff3c0); this.time.delayedCall(260, () => spr.clearTint());
    toast(`What? ${SPECIES[from].name} evolved into ${SPECIES[to].name}! Its work area is now ${jobSize()}×${jobSize()}.`, 3600);
  }
  spawnWild() {
    if (this.scene.key === 'farm') return;   // the valley has no wild Fablemon
    for (let k = 0; k < 40; k++) {
      const Z = WILDS[Math.floor(Math.random() * WILDS.length)], tx = Math.floor(rnd(Z.x0, Z.x1 + 1)), ty = Math.floor(rnd(Z.y0, Z.y1 + 1));
      if (blocked(tx, ty) || ter[ty][tx]) continue;
      const sp = WILD_SP[Math.floor(Math.random() * WILD_SP.length)], RL = WILD_ROLE[SPECIES[sp].role], lv = Z.lv[0] + Math.floor(Math.random() * (Z.lv[1] - Z.lv[0] + 1));
      const w = { sp, zone: Z, x: tx * T + 8, y: ty * T + 12, dir: 'down', t: 0, lv, ...foeStats(lv, RL), cool: 0, act: null, aggro: false, home: [tx * T + 8, ty * T + 12] };
      w.hp = w.max; w.spr = this.add.sprite(w.x, w.y, monTex(sp), 1).setOrigin(.5, spOY(sp)); w.spr.sp = sp; this.wilds.push(w); return;
    }
  }
  solidAt(tx, ty) { if (this.bagT && tx === this.bagT[0] && ty === this.bagT[1]) return true;   /* Hollis's bag on the ground is solid until it's opened */
    return blocked(tx, ty); }
  free(px, py) { for (const [dx, dy] of [[-5, -5], [5, -5], [-5, -1], [5, -1]]) if (this.solidAt(Math.floor((px + dx) / T), Math.floor((py + dy) / T))) return false; return true; }
  moveBy(o, vx, vy) { if (vx && this.free(o.x + vx, o.y)) o.x += vx; if (vy && this.free(o.x, o.y + vy)) o.y += vy; }
  // A Fablemon following you: clearly sideways shows its side, clearly up or down its back or front, and on a diagonal it shows the same
  // pose as the farmer (or keeps its own), so it never flickers between two poses.
  dirMon(vx, vy, cur) { const ax = Math.abs(vx), ay = Math.abs(vy); if (ax + ay < .01) return cur; const side = vx > 0 ? 'right' : 'left', vert = vy > 0 ? 'down' : 'up';
    if (ax > ay * 2.4) return side; if (ax < ay * .8) return vert; const h = this.p && this.p.dir; return h === side || h === vert ? h : (cur === side || cur === vert ? cur : vert); }   /* on a diagonal: whichever of the two the farmer is showing */
  dirOf(vx, vy, cur) { if (!vx && !vy) return cur; return Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 'right' : 'left') : (vy > 0 ? 'down' : 'up'); }
  front(o) { const d = DV[o.dir]; if (o === this.p) return [o.tx + d[0], o.ty + d[1]]; return [Math.floor((o.x + d[0] * 12) / T), Math.floor((o.y - 6 + d[1] * 12) / T)]; }
  setTile(tx, ty) { const p = this.p; p.tx = tx; p.ty = ty; p.x = tx * T + 8; p.y = ty * T + 14; p.step = null; }
  passable(x, y) { return !(this.bagT && x === this.bagT[0] && y === this.bagT[1]) && !(blocked(x, y) && !wadeAt(x, y)) && !(this.animals || []).some(b => Math.floor(b.x / T) === x && Math.floor((b.y - 2) / T) === y) && !this.npcBlock(x, y); }
  // people are solid (6 Dec 2026, the developer: "The npcs should have collision"): Hollis, Bram and the rescued villagers block the tile
  // under their feet (both tiles when they stand on the line between two). Not while Hollis walks somewhere or follows you, nor the
  // villager who is following you to the town ground, so nobody can shut you in.
  npcBlock(x, y) { const at = []; const g = this.guide;
    if (g && g.spr && g.spr.visible && !(g.path && g.path.length) && !g.follow && S.intro !== 'weapon') at.push([g.x, g.y]);
    for (const k of ['bramV', 'v_iris', 'v_rowan', 'v_abel']) { const v = this[k]; if (!v || !v.visible || v.onWalk || v.x < 0 || (this.resFollow && RESIDENTS[this.resFollow] && RESIDENTS[this.resFollow].spr === k)) continue; at.push([v.x, v.y]); }
    return at.some(([px, py]) => y === Math.floor((py - 2) / T) && x >= Math.floor((px - 4) / T) && x <= Math.floor((px + 4) / T)); }
  // nearest open tile to a pixel spot (after a battle the farmer stands beside the Fablemon)
  snapNear(px, py) { const cx = Math.floor(px / T), cy = Math.floor((py - 2) / T); for (let r = 0; r < 6; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if ((Math.abs(dx) === r || Math.abs(dy) === r) && this.passable(cx + dx, cy + dy)) return this.setTile(cx + dx, cy + dy); }
  // grid walking from the original game: a light push or a quick tap turns you; keep pushing to walk; two directions walk diagonally
  walk(dt, vx, vy) {
    const p = this.p, fm = this.freeMove();
    if (fm !== !!p.free) { p.free = fm; if (!fm) this.toGrid(); }
    if (fm) return this.glide(dt, vx, vy);
    if (p.step) { const st = p.step; st.t += dt / st.d; const k = Math.min(1, st.t); p.x = st.x0 + (st.x1 - st.x0) * k; p.y = st.y0 + (st.y1 - st.y0) * k;
      if (k >= 1) p.step = null; else return true; }
    if (!vx && !vy) { p.idleT += dt; p.turnT = 0; p.blockT = 0; return false; }
    const mv = stMul(p, 'move'); if (mv === 0 || stStun(p)) { p.idleT += dt; return false; }   /* rooted, frozen or stunned: you stay put */
    const want = this.dirOf(vx, vy, p.dir), light = !this.keys.LEFT.isDown && !this.keys.RIGHT.isDown && !this.keys.UP.isDown && !this.keys.DOWN.isDown && !this.keys.A.isDown && !this.keys.D.isDown && !this.keys.W.isDown && !this.keys.S.isDown && Math.hypot(vx, vy) < .6;
    if (want !== p.dir && p.idleT > .12) { p.dir = want; p.turnT = .15; p.idleT = 0; return false; }
    p.idleT = 0; if (p.turnT > 0) { p.turnT -= dt; return false; } if (light) { p.dir = want; return false; }
    const sx = Math.abs(vx) > .38 ? Math.sign(vx) : 0, sy = Math.abs(vy) > .38 ? Math.sign(vy) : 0, cands = [];
    if (sx && sy) cands.push([sx, sy]); cands.push(DV[want]); if (sx && sy) cands.push(want === 'left' || want === 'right' ? [0, sy] : [sx, 0]);
    for (const [dx, dy] of cands) {
      const nx = p.tx + dx, ny = p.ty + dy;
      if (!this.passable(nx, ny) || (dx && dy && (!this.passable(p.tx + dx, p.ty) || !this.passable(p.tx, p.ty + dy)))) continue;
      p.dir = dx > 0 ? 'right' : dx < 0 ? 'left' : dy > 0 ? 'down' : 'up'; if (dx && dy) p.dir = want;
      p.step = { x0: p.x, y0: p.y, x1: nx * T + 8, y1: ny * T + 14, t: 0, d: (dx && dy ? 1.41 : 1) * T / 96 / (S.paths[p.tx + ',' + p.ty] || S.paths[nx + ',' + ny] ? 1.25 : 1) / mv }; p.tx = nx; p.ty = ny; p.blockT = 0; return true;
    }
    p.blockT = (p.blockT || 0) + dt; if (p.blockT > .22 && this.slideBy(want, vx, vy, mv)) { p.blockT = 0; return true; }   /* a moment's push first, so you can still stop at a tree to chop it */
    p.dir = want; if (!p.step && this.bump) this.bump(p.tx + DV[want][0], p.ty + DV[want][1]); return false;
  }
  // round the corner (17 Dec 2026, the map "really awkward to navigate"): walking into a tree, bush, stump or rock that has open ground beside it, you
  // step aside onto that side and carry on, the way the stick leans, or the only open side when it points straight. Walls, water, buildings,
  // fences and people still stop you (and doors still open).
  slideBy(want, vx, vy, mv) { const p = this.p, [fx, fy] = DV[want], ax = p.tx + fx, ay = p.ty + fy, d = debAt(ax, ay);
    if (!d || solid[ay] && solid[ay][ax] || this.scene.key !== 'farm') return false;
    const side = fx ? [[0, -1], [0, 1]] : [[-1, 0], [1, 0]], lean = fx ? vy : vx;
    const open = side.filter(([sx, sy]) => this.passable(p.tx + sx, p.ty + sy) && this.passable(p.tx + sx + fx, p.ty + sy + fy));
    if (!open.length) return false;
    const room = ([sx, sy]) => [1, 2, 3].filter(k => this.passable(p.tx + sx + fx * k, p.ty + sy + fy * k)).length;   /* straight on: the side with more open ground ahead */
    const pick = open.length === 1 ? open[0] : Math.abs(lean) > .15 ? open.find(([sx, sy]) => Math.sign(sx + sy) === Math.sign(lean)) : open.slice().sort((a, b) => room(b) - room(a))[0];
    if (!pick) return false;
    const nx = p.tx + pick[0], ny = p.ty + pick[1];
    p.step = { x0: p.x, y0: p.y, x1: nx * T + 8, y1: ny * T + 14, t: 0, d: T / 96 / (S.paths[nx + ',' + ny] ? 1.25 : 1) / mv }; p.tx = nx; p.ty = ny; p.dir = want; return true; }
  // Free movement in fights (7 Dec 2026, the developer's ask): while foes are on you (or a run's room is sealed) you glide any way you
  // push, at the same speed as walking, with no pause to turn; out of a fight you settle back onto the tile grid the farm's tools need.
  freeMove() { return !!this.wasFighting || (!!this.sealed && !this.cleared && !this.won); }
  freeP(px, py) { for (const [dx, dy] of [[-5, -5], [5, -5], [-5, -1], [5, -1]]) if (!this.passable(Math.floor((px + dx) / T), Math.floor((py + dy) / T))) return false; return true; }
  tileSync() { const p = this.p; p.tx = Math.floor(p.x / T); p.ty = Math.floor((p.y - 6) / T); }
  toGrid() { const p = this.p; this.tileSync(); if (p.step) return; const x1 = p.tx * T + 8, y1 = p.ty * T + 14;
    if (Math.abs(p.x - x1) > .5 || Math.abs(p.y - y1) > .5) p.step = { x0: p.x, y0: p.y, x1, y1, t: 0, d: .1 }; }
  glide(dt, vx, vy) {
    const p = this.p;
    if (p.step) { const st = p.step; st.t += dt / st.d; const k = Math.min(1, st.t); p.x = st.x0 + (st.x1 - st.x0) * k; p.y = st.y0 + (st.y1 - st.y0) * k; this.tileSync();
      if (k >= 1) p.step = null; else return true; }
    const mag = Math.hypot(vx, vy); if (mag < .15) { p.idleT += dt; return false; }
    const mv = stMul(p, 'move'); if (mv === 0 || stStun(p)) { p.idleT += dt; return false; }
    p.idleT = 0; p.turnT = 0; p.dir = this.dirOf(vx, vy, p.dir);
    const n = Math.max(1, mag), s = 96 * mv * (S.paths[p.tx + ',' + p.ty] ? 1.25 : 1) * (this.charging ? .6 : 1) * (p.free ? 1 + sk('fight_speed') / 100 : 1) * Math.min(1, mag / .6) * dt, mx = vx / n * s, my = vy / n * s;
    let moved = false;
    // a corner you just clip: slide round it instead of stopping dead
    const slip = (ax, ay, side) => { for (let o = 1; o <= 7; o++) for (const sg of [1, -1]) { const ox = side === 'y' ? 0 : sg * o, oy = side === 'y' ? sg * o : 0;
      if (this.freeP(p.x + ox + ax, p.y + oy + ay) && this.freeP(p.x + Math.sign(ox) * Math.min(o, s), p.y + Math.sign(oy) * Math.min(o, s))) { p.x += Math.sign(ox) * Math.min(o, s); p.y += Math.sign(oy) * Math.min(o, s); return true; } } return false; };
    if (mx) { if (this.freeP(p.x + mx, p.y)) { p.x += mx; moved = true; } else if (Math.abs(my) < Math.abs(mx) * .5 && slip(mx, 0, 'y')) moved = true; }
    if (my) { if (this.freeP(p.x, p.y + my)) { p.y += my; moved = true; } else if (Math.abs(mx) < Math.abs(my) * .5 && slip(0, my, 'x')) moved = true; }
    this.tileSync();
    if (!moved && this.bump) { const d = DV[p.dir]; this.bump(p.tx + d[0], p.ty + d[1]); }
    return moved;
  }
  makeGhost() {
    this.ghostRect = this.add.rectangle(0, 0, T, T).setOrigin(0).setDepth(9400).setVisible(false);
    this.ghostImg = this.add.image(0, 0, 'crate').setOrigin(.5, 1).setAlpha(.55).setDepth(9401).setVisible(false);
    this.sprinkRect = this.add.rectangle(0, 0, 3 * T, 3 * T).setOrigin(0).setStrokeStyle(1, 0x7ac6f2, .8).setFillStyle(0x7ac6f2, .12).setDepth(9399).setVisible(false);
  }
  denFit() {   // a Den placed at another width (4, then 8 tiles) takes the rest of its 6 if they're free, else it goes back to your inventory; parts past its width are let go (10 Dec 2026)
    const k = denAt(); if (!k) return; const [x, y] = k.split(',').map(Number), w = objW('den'); let ok = true, miss = [];
    for (const q of Object.keys(S.objs)) if (S.objs[q].part === k && +q.split(',')[0] >= x + w) delete S.objs[q];
    for (let i = 1; i < w; i++) { const q = (x + i) + ',' + y, o = S.objs[q]; if (o && o.part === k) continue; miss.push(q); if (o || !this.canPlace(x + i, y, { w: 1 })) ok = false; }
    if (!miss.length) return;
    if (ok) { for (const q of miss) S.objs[q] = { part: k }; return; }
    for (const q of Object.keys(S.objs)) if (q === k || S.objs[q].part === k) delete S.objs[q];
    addItem('den', 1); setTimeout(() => toast('The Den is bigger now and didn\'t fit where it stood: it\'s back in your inventory to place again.', 4200), 1500); }
  canPlace(fx, fy, it) {
    if (S.objs[fx + ',' + fy]) return false; // walkable traps still occupy their tile
    if ((it.w || 1) > 1) { for (let i = 1; i < it.w; i++) if (!this.canPlace(fx + i, fy, { ...it, w: 1 })) return false; }
    if (it.grows && S.paths[fx + ',' + fy]) return false;
    if (blocked(fx, fy) || ter[fy][fx] || S.soil[fx + ',' + fy] || (inCamp(fx, fy) && !(this.raid && this.raid.tut && this.raid.prep && raidDefItem(it)))) return false;   /* the first raid: traps round Hollis's fire */
    if (this.animals.some(b => Math.hypot(b.x - fx * T - 8, b.y - fy * T - 12) < 12)) return false;
    return !it.water || nearWater(fx, fy);
  }
  // the old game's target preview: the tile you'll act on, green when it will work and red when it won't
  updateGhost() {
    const h = held(), it = h && ITEMS[h.id], p = this.p, show = it && !p.step && !this.battle && !modalOpen();
    this.sprinkRect.setVisible(false); this.ghostImg.setVisible(false);
    if (!show) return this.ghostRect.setVisible(false);
    const [x, y] = this.front(p), k = x + ',' + y, s = S.soil[k], d = debAt(x, y); let ok = null;
    if (it.place) { ok = this.canPlace(x, y, it); if (it.place === 'obj' || it.place === 'gate') this.ghostImg.setTexture(it.place === 'gate' ? 'gate_c' : OBJ_TEX[h.id]).setPosition(x * T + (it.w || 1) * 8, (y + 1) * T).setVisible(true);
      if (h.id === 'sprinkler') this.sprinkRect.setPosition((x - 1) * T, (y - 1) * T).setVisible(true); }
    else if (it.seed) ok = !!s && !s.c;
    else if (h.id === 'fertiliser') ok = !!s && !s.fert;
    else if (toolKind(h.id) === 'hoe') ok = !s && !blocked(x, y) && !ter[y][x];
    else if (toolKind(h.id) === 'can') ok = !!s || (ter[y] && ter[y][x] === 2) || (y === WELL.y + 1 && x >= WELL.x && x <= WELL.x + 2);
    else if (it.tool) { const tk = toolKind(h.id) || h.id; ok = d ? DEBRIS[d.k].tool === tk || !!DEBRIS[d.k].forage : (S.objs[k] || S.fences[k]) && tk !== 'scythe' ? true : (tk === 'pickaxe' && (S.paths[k] || (s && !s.c))) ? true : null; }
    const col = ok ? 0x9cf27a : 0xff6a5a, known = ok !== null;
    this.ghostRect.setSize(((it.place && it.w) || 1) * T, T).setPosition(x * T, y * T).setVisible(true).setStrokeStyle(1, known ? col : 0xfffbe8, known ? .95 : .5).setFillStyle(col, known ? .18 : 0);
  }
  // trees and buildings fade while you're behind them (from the original game)
  makeTall() { this.fadeAcc = 0; }
  fadeTall(dt) {
    if ((this.fadeAcc += dt) < .08) return; this.fadeAcc = 0;
    const px = this.p.x, py = this.p.y, list = [...(this.tallProps || []), ...DEB.filter(d => d.spr && DEBRIS[d.k].tree).map(d => d.spr), ...(this.siteSpr || []).filter(o => o.type === 'Image' && o.height > 40)];
    for (const o of list) { if (!o.active || Math.abs(o.x - px) > 140 || Math.abs(o.y - py) > 200) continue;
      const top = o.y - o.displayHeight * o.originY, left = o.x - o.displayWidth * o.originX;
      const behind = py < o.y - 2 && py > top + 6 && px > left + 2 && px < left + o.displayWidth - 2;
      o.setAlpha(behind ? .35 : 1); }
  }
  pop(x, y, items) { sfx('get'); let i = 0; for (const id of Object.keys(items)) {
    const tint=({uncommon:0x88e791,rare:0x81caff,epic:0xcf9aff,legend:0xffc555})[rarity(id)];
    if(tint) bloomBurst(this,x*T+8+i*9,y*T,tint,'crown',rarity(id)==='legend'?18:6);
    const im = this.add.image(x * T + 8 + (i - .5) * 9, y * T + 4, itemIcon(id)).setDisplaySize(10, 10).setDepth(9990);
    this.tweens.add({ targets: im, y: im.y - 14, alpha: 0, duration: 900, delay: i * 80, onComplete: () => im.destroy() }); i++; } }
  chips(x, y, col) { bloomBurst(this,x,y,col,'chip',7); }

  // ---------- actions ----------
  use() {
    // a weapon in your hand still talks, opens and picks up: it only swings when there's nothing in front of you to use
    const wp = () => { const hw = held(); return hw && ITEMS[hw.id].weapon ? WEAPONS[hw.id] : null; };
    // ...and out of a fight it cuts, breaks or chops what's in front with the right tool, like anything else you hold (the developer, 6 Dec 2026)
    const work = () => { const [ax, ay] = this.front(this.p), d = debAt(ax, ay); return !this.wasFighting && !!d && !DEBRIS[d.k].forage; };
    if (this.fish) return fishTap(this);   /* fishing (src/fishing.js): USE strikes and reels */
    if (!this.p.act && !this.battle && !this.sleeping && !this.picking && wp() && !this.facingThing() && !work()) return this.heroAttack(wp());
    if (this.p.act || this.p.step || this.battle || this.sleeping || this.picking) return;
    if (!wp() || work()) { const [ax, ay] = this.front(this.p); autoTool(ax, ay); }
    if (wp() && !this.facingThing()) return this.heroAttack(wp());
    const [fx, fy] = this.front(this.p), k = fx + ',' + fy, s = S.soil[k], h = held(), tool = !h ? 'hand' : ITEMS[h.id].tool ? (ITEMS[h.id].as || h.id) : ITEMS[h.id].seed ? 'seeds' : 'item';
    if (h && ROD[h.id] && fishWater(this, fx, fy)) return fishCast(this, fx, fy);
    if (h && h.id === 'toy_ball' && !this.room && partnerHere(this)) return ballThrow(this);
    if (fy === DOOR.y && fx >= DOOR.x - 1 && fx <= DOOR.x) return this.enterHouse();
    if (this.scene.key === 'farm' && boardAt(fx, fy) && tool !== 'pickaxe' && tool !== 'axe') return openBoard();
    if (this.scene.key === 'farm' && exitOf(fx, fy)) return exitTalk(exitOf(fx, fy)[0]);
    if (fy === BIN.y && fx >= BIN.x && fx <= BIN.x + 1) return openBin();
    if (fx === ROOTGATE.door[0] && fy === ROOTGATE.door[1]) return openRootgate();
    if (this.atBag && this.atBag(fx, fy)) return this.openBagScene();
    if (typeof rwUse === 'function' && rwUse(this, fx, fy)) return;
    if (this.guide && S.intro !== 'start' && S.intro !== 'fight' && Math.hypot(this.guide.x - (fx * T + 8), this.guide.y - (fy * T + 14)) < 18) {
      if (S.intro === 'weapon') return this.guideTalk(QUESTS.weapon[S.quest.i].talk);
      if (S.intro === 'gate') return this.guideTalk([["Go on: through the hollow at the tree's foot. I'll keep the way open behind you."]]);
      return askHollis(this); }
    if (this.useFarm(fx, fy, tool)) return;
    if (S.mon.job && Math.hypot(this.mon.x - (fx * T + 8), this.mon.y - (fy * T + 10)) < 12) return monMenu();
    if (!this.room && partnerHere(this) && Math.hypot(this.mon.x - (fx * T + 8), this.mon.y - (fy * T + 10)) < 14) return monPet(this);   /* small farm moments (src/fun.js) */
    if (s && s.c && cropRipe(s.c)) { if (!invRoom(s.c.t)) return toast('Your inventory is full!'); return this.act('pick', 0, () => { addItem(s.c.t, 1); stat('harvest'); if (s.c.t === 'marshlily') stat('marshlily'); gainXP(2); this.pop(fx, fy, { [s.c.t]: 1 }); { const C = CROPS[s.c.t], back = C.back && Math.random() < seedBack(C, fx, fy) && invRoom('seed_' + s.c.t), more = bumper(fx, fy) && invRoom(s.c.t); if (more) addItem(s.c.t, 1); if (back) addItem('seed_' + s.c.t, 1); toast('+' + (more ? 2 : 1) + ' ' + C.name + (more ? ' (a bumper crop!)' : '') + (back ? '   +1 ' + C.name + ' Seeds' : '')); } s.c = null; s.heat = 0; this.drawSoil(k); ui(); save(); }); }
    const d = debAt(fx, fy);
    const atWater = (ter[fy] && ter[fy][fx] === 2) || (fy === WELL.y + 1 && fx >= WELL.x && fx <= WELL.x + 2);
    if (tool === 'can' && atWater) {
      if (S.water >= canMax()) return toast('Your watering can is already full'); return this.act('water', 0, () => { S.water = canMax(); toast('Filled your watering can'); ui(); save(); }); }
    if (d && DEBRIS[d.k].forage) { if (!invRoom(Object.keys(DEBRIS[d.k].drop())[0])) return toast('Your inventory is full!'); return this.act('pick', 0, () => this.hit(d)); }
    if (d) {
      const D = DEBRIS[d.k];
      if (tool !== D.tool) return toast(tool === 'hand' || tool === 'item' || tool === 'seeds' ? 'Hold the ' + D.tool + ' to clear that' :{ axe: 'Use the axe on that', pickaxe: 'Use the pickaxe on that', scythe: 'Use the scythe on that' }[D.tool]);
      if (D.need && !toolOk(h.id, D.need)) return toughWood(D.need);
      const tt = toolTier(h.id);
      if (tool === 'scythe') { const more = this.area(fx, fy, tt).map(([x, y]) => debAt(x, y)).filter(e => e && e !== d && DEBRIS[e.k].tool === 'scythe' && !DEBRIS[e.k].forage);
        return this.act('pick', 0, () => { this.hit(d); for (const e of more) if (e.hp > 0) this.hit(e); }); }
      return this.act(tool === 'pickaxe' ? 'mine' : 'chop', TOOL_EN[tt], () => this.hit(d, TOOL_POW[tt]));
    }
    if (tool === 'hoe') {   // a better hoe digs an area (AREA); energy is one a tile and one more
      const ok = (x, y) => !S.soil[x + ',' + y] && !blocked(x, y) && ter[y] && ter[y][x] === 0 && !inCamp(x, y) && !debAt(x, y) && !(S.objs[x + ',' + y]);
      const tt = toolTier(h.id), tiles = tt ? this.area(fx, fy, tt).filter(([x, y]) => ok(x, y)) : ok(fx, fy) ? [[fx, fy]] : [];
      if (!tiles.length) {
        if (s) return toast('This soil is already dug');
        if (blocked(fx, fy) || ter[fy][fx]) return toast("You can't dig there.");
        if (inCamp(fx, fy)) return toast("That's Hollis's camp.");
        return toast("You can't dig there.");
      }
      return this.act('dig', tiles.length === 1 ? 2 : tiles.length + 1, () => { for (const [x, y] of tiles) { const kk = x + ',' + y; S.soil[kk] = { w: S.rain || !!(ITEMS[h.id] || {}).waters, c: null }; this.drawSoil(kk); } save(); questEv('dig'); });
    }
    if (tool === 'pickaxe' && s && !s.c) return this.act('mine', 2, () => { delete S.soil[k]; this.drawSoil(k); save(); });
    if (tool === 'can') {   // a better can waters an area (AREA), a drop a tile; energy is one a tile and one more
      if (!s) return toast('Water dug soil');
      if (!S.water) return toast('Your can is empty. Fill it at the pond or the well');
      const tiles = [[fx, fy], ...this.area(fx, fy, toolTier(h.id)).filter(([x, y]) => (x !== fx || y !== fy) && S.soil[x + ',' + y] && !S.soil[x + ',' + y].w)].slice(0, S.water);
      return this.act('water', tiles.length === 1 ? 2 : tiles.length + 1, () => { for (const [x, y] of tiles) { const kk = x + ',' + y; if (!S.soil[kk] || !S.water) continue; S.water--; S.soil[kk].w = true; this.drawSoil(kk); } ui(); save(); questEv('water'); });
    }
    if (tool === 'seeds') {
      const c = ITEMS[h.id].seed;
      if (!s) return toast('Dig the soil with your hoe first');
      if (s.c) return toast('Something is already growing here');
      
      if (CROPS[c].water && !nearWater(fx, fy)) return toast(`${CROPS[c].name} only grows within 2 tiles of water.`, 2200);
      return this.act('pick', 0, () => { invRemove('seed_' + c, 1); s.c = { t: c, g: s.fert ? 1 : 0 }; s.fert = 0; this.drawSoil(k); ui(); save(); questEv('plant'); });
    }
    if (tool === 'hand' || tool === 'item') return h ? toast(ITEMS[h.id].desc || itemName(h.id)) : null;
    return this.act(tool === 'scythe' ? 'pick' : tool === 'can' ? 'water' : tool === 'hoe' ? 'dig' : tool === 'pickaxe' ? 'mine' : 'chop', 0, () => {});
  }
  act(kind, cost, done) {
    const p = this.p;
    if (cost && S.energy < cost) { toolBack(); return toast("You're exhausted. Go to bed to recover."); }
    S.energy -= cost; ui(); p.act = kind; this.pspr.play('f_' + kind + '_' + p.dir);
    this.pspr.once('animationcomplete', () => { p.act = null; sfx(kind); done(); toolBack(); });   /* back to the path or seeds you were holding */
  }
  // the tiles a tool of tier t works, from the tile you face (fx, fy) onwards: AREA's [across, ahead] turned to the way you face
  area(fx, fy, t) { const dx = fx - this.p.tx, dy = fy - this.p.ty; return (AREA[t] || AREA[0]).map(([a, b]) => [fx - a * dy + b * dx, fy + a * dx + b * dy]).filter(([x, y]) => x >= 0 && y >= 0 && x < W && y < H); }
  hit(d, pow = 1) {
    const D = DEBRIS[d.k]; d.hp -= pow;
    this.chips(d.x * T + 8, d.y * T + 6, D.tool === 'pickaxe' ? 0x978072 : D.tool === 'scythe' ? 0x64B63B : 0xB5754D);
    if (d.hp > 0) { const x0 = d.x * T + 8; this.tweens.add({ targets: d.spr, x: x0 + 1.5, duration: 45, yoyo: true, repeat: 1, onComplete: () => d.spr && d.spr.setX(x0) }); return; }
    const items = D.drop(); for (const [id, n] of Object.entries(items)) addItem(id, n); questEv('clear', D.tool); if (D.need) axeDone(D.need); if (items.mirewillow_log) stat('mirewillow', items.mirewillow_log);
    this.pop(d.x, d.y, items); toast(Object.entries(items).map(([id, n]) => `+${n} ${itemName(id)}`).join('   '));
    const key = d.x + ',' + d.y;
    if (D.tree) {
      const old = d.spr; this.tweens.add({ targets: old, angle: 75, alpha: 0, duration: 550, onComplete: () => old.destroy() });
      d.spr = null; d.k = 'stump'; d.hp = DEBRIS.stump.hp; d.tex = D.tree; if (d.extra) { const e = S.extra.find(([x, y]) => x === d.x && y === d.y); if (e) e[2] = 'stump'; } else S.cleared[key] = D.tree; this.drawDeb(d);
    } else {
      d.gone = true; d.spr.destroy(); d.spr = null;
      if (d.extra) S.extra = S.extra.filter(([x, y]) => x !== d.x || y !== d.y); else S.cleared[key] = 'gone';
    }
    ui(); save();
  }
  newDay(passedOut) {
    raidMorning(); sanctMorning();   /* a raid you slept through is settled; the crystal mends (src/raids.js) */
    let paid = 0; for (const [id, n] of Object.entries(S.ship)) paid += itemSell(id) * n; S.ship = {};
    for (const o of Object.values(S.objs)) if (o.t === 'farmstand' && o.items) { for (const [id, n] of Object.entries(o.items)) if (ITEMS[id]) paid += Math.round(itemSell(id) * STAND_PAY) * n; o.items = {}; }   /* the farm stand sells overnight (10 Dec 2026) */ S.gold += paid; if (paid) setTimeout(() => sfx('coin'), 900); if (paid) gainXP(Math.min(25, Math.ceil(paid / 50)), true);
    S.day++; S.time = 360; S.energy = passedOut ? Math.round(MAX_EN * .75) : MAX_EN; S.mon.hp = monMax(); S.hero.hp = heroMax(); S.mon.down = false;
    townMorning(); letterMorning(); for (const r of Object.values(S.res || {})) if (r.state === 'construction' && S.day > r.day) { r.state = 'resident'; r.fresh = 1; if (r.b === 'blacksmith' && !S.prologue) S.prologue = 'due'; }   /* S.prologue (new field, 5 Dec 2026): the end of the opening plays at the new smithy */   /* a resident's building is finished overnight */
    const newSeason = false; let died = 0;
    for (const s of Object.values(S.soil)) {
      if (s.c && s.w && !cropRipe(s.c)) { s.c.g++;
        if (s.heat && !cropRipe(s.c)) { s.c.warm = (s.c.warm || 0) + EMBER_WARM; if (s.c.warm >= 1) { s.c.g++; s.c.warm -= 1; } } }
      s.heat = 0; s.w = false;
    }
    S.weather = S.tomorrow || rollWeather(S.day); S.tomorrow = rollWeather(S.day + 1); S.rain = isWet(S.weather); if (S.rain) for (const s of Object.values(S.soil)) s.w = true;
    // Ember helper: warms the growing crops in its work area (7x7 for a first form); the warmth counts at the next night
    for (const w of workers()) { const { x, y } = w.job, [lo, hi] = jobBox(w), ty = wType(w); let n = 0;
      const chests = ty === 'Leaf' ? Object.keys(S.objs).filter(k => isChest(S.objs[k].t) && inJob(w.job, ...k.split(',').map(Number), w)).map(k => S.objs[k]) : [];
      for (let j = y + lo; j <= y + hi; j++) for (let i = x + lo; i <= x + hi; i++) { const s = S.soil[i + ',' + j];
        if (ty === 'Ember') { if (s && s.c && !cropRipe(s.c)) { s.heat = 1; n++; } }
        else if (ty === 'Tide') { if (s && !s.w) { s.w = true; n++; } }
        else if (ty === 'Leaf') {
          if (s && !s.c) { const c = chests.find(o => Object.keys(o.items || {}).some(id => ITEMS[id] && ITEMS[id].seed && o.items[id] > 0));
            if (c) { const id = Object.keys(c.items).find(id => ITEMS[id] && ITEMS[id].seed && c.items[id] > 0); c.items[id]--; if (!c.items[id]) delete c.items[id]; s.c = { t: ITEMS[id].seed, g: 0 }; n++; } }
          const di = occ[j] && occ[j][i]; if (di >= 0 && !DEB[di].gone && DEB[di].k === 'weeds') { DEB[di].gone = true; if (DEB[di].spr) { DEB[di].spr.destroy(); DEB[di].spr = null; } if (DEB[di].extra) S.extra = S.extra.filter(([a, b]) => a !== i || b !== j); else S.cleared[i + ',' + j] = 'gone'; n++; } } }
      if (ty === 'Glow') { for (let j = y + lo; j <= y + hi; j++) for (let i = x + lo; i <= x + hi; i++) { const s = S.soil[i + ',' + j];   /* the Lamplighter: rare crops in its patch ripen GLOW_DAYS sooner (once a crop) */
          if (s && s.c && CROPS[s.c.t] && CROPS[s.c.t].rare && !cropRipe(s.c)) { if (!s.c.lit) { s.c.lit = 1; s.c.g += GLOW_DAYS; } n++; } }
        for (const id of Object.keys(SITES)) if (S[id] && S[id].built && glowSite(id) === w) n += (S.animals || []).filter(a => LV[a.kind].home === id).length; }
      if (['Wild', 'Stone', 'Gale', 'Shade'].includes(ty)) n += this.jobMorning(ty, w);
      w.jobXP = (w.jobXP || 0) + Math.min(n, 10) * (w !== S.mon && denLv() >= 3 ? 1.5 : 1) * (w !== S.mon && S.denBed && denLv() ? 1.25 : 1); }   /* Reed Bedding (S.denBed, new field) */
    farmNight();
    // windfalls (10 Dec 2026): each grown apple tree may drop an apple on open ground beside it, one waiting at a time
    { const near = (x, y) => [[1, 0], [-1, 0], [0, 1], [1, 1], [-1, 1]].map(([a, b]) => [x + a, y + b]);
      for (const d of DEB) { if (d.gone || d.k !== 'apple' || Math.random() >= APPLE_DROP) continue; const ns = near(d.x, d.y); if (S.extra.some(([a, b, k]) => k === 'f_apple' && ns.some(([c, e]) => c === a && e === b))) continue;
        const sp = ns.find(([a, b]) => a > 2 && b > 2 && a < W - 3 && b < H - 3 && !blocked(a, b) && !ter[b][a] && !S.soil[a + ',' + b] && !S.paths[a + ',' + b] && !S.extra.some(([c, e]) => c === a && e === b)); if (sp) S.extra.push([...sp, 'f_apple']); } }
    // a few weeds creep back onto open grass (never within SCARE_R tiles of a scarecrow, 10 Dec 2026)
    for (let n = 0, tries = 0; n < 4 && tries < 300; tries++) { const x = 3 + Math.floor(Math.random() * (W - 6)), y = 3 + Math.floor(Math.random() * (H - 6));
      if (blocked(x, y) || ter[y][x] || S.soil[x + ',' + y] || inWild(x, y) || nearHome(x, y, 6) || inCamp(x, y) || scared(x, y) || S.extra.some(([a, b]) => a === x && b === y) || dynBlock(x, y) || S.paths[x + ',' + y]) continue;
      S.extra.push([x, y]); n++; }
    const openAt = (x, y) => !(blocked(x, y) || inCamp(x, y) || ter[y][x] || S.soil[x + ',' + y] || inWild(x, y) || nearHome(x, y, 6) || S.extra.some(([a, b]) => a === x && b === y) || dynBlock(x, y) || S.paths[x + ',' + y] || (occ[y][x] >= 0 && !DEB[occ[y][x]].gone));
    const spot = (near) => { for (let t = 0; t < 300; t++) { const x = 3 + Math.floor(Math.random() * (W - 6)), y = 3 + Math.floor(Math.random() * (H - 6)); if (!openAt(x, y)) continue; if (near && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => ter[y + b] && ter[y + b][x + a] === 2)) continue; return [x, y]; } };
    if (S.extra.filter(e => ROCKS[e[2]]).length < 6) for (let i = 0; i < 2; i++) { let r = Math.random(), k = 'copper_rock'; for (const [rk, v] of Object.entries(ROCKS)) if ((r -= rockOdds(rk)) <= 0) { k = rk; break; } const sp = spot(); if (sp) S.extra.push([...sp, k]); }
    { if (S.extra.filter(e => e[2] && DEBRIS[e[2]] && DEBRIS[e[2]].forage).length < 10) for (let i = 0; i < 3; i++) {
        const L = Object.entries(FORAGE).filter(([, f]) => !f[4] || Math.random() < f[4]), pick = L[Math.floor(Math.random() * L.length)]; if (!pick) continue;
        const sp = spot(!!pick[1][5]); if (sp) S.extra.push([...sp, Math.random() < .08 ? 'hearthberry_bush' : 'f_' + pick[0]]); } }
    save();
    return [paid, died, newSeason];
  }
  sleep(passedOut) {
    if (this.sleeping) return; this.sleeping = true;
    fadeThen(() => { window._morning = [...this.newDay(passedOut), passedOut]; window._spawn = 'bed'; this.scene.start('house'); });
  }

  // ---------- battle ----------
  startBattle(w) {
    if (this.battle || w.cool > 0) return;
    if (S.mon.job) { w.cool = 4; return toast(S.mon.name + ' is working on the farm. Call it back to battle.'); }
    this.battle = { foe: w, atkCd: 0, dodgeCd: 0, ending: false }; w.act = null; w.t = .6;
    this.tweens.add({ targets: this.pspr, alpha: 0, duration: 250 }); this.cam.startFollow(this.mspr, true, .2, .2); battleUi(true); toast('A wild Emberkin appeared!');
    this.rings = [this.add.ellipse(0, 0, 20, 7).setStrokeStyle(1.5, 0x53A65D).setFillStyle(0x53A65D, .25), this.add.ellipse(0, 0, 20, 7).setStrokeStyle(1.5, 0xCB2A2A).setFillStyle(0xCB2A2A, .2)];
  }
  endBattle(msg) {
    const b = this.battle; if (!b) return; this.battle = null; if (this.rings) { this.rings.forEach(r => r.destroy()); this.rings = null; }
    this.snapNear(this.mon.x + 12, this.mon.y); this.trail = [];
    this.tweens.add({ targets: this.pspr, alpha: 1, duration: 300 }); this.cam.startFollow(this.pspr, true, .2, .2); battleUi(false); if (msg) toast(msg); ui(); save();
  }
  attack() {
    const b = this.battle, m = this.mon; if (!b || b.ending || m.act || b.atkCd > 0) return;
    b.atkCd = .55; m.act = 'atk'; this.mspr.play(this.mspr.sp + '_atk_' + m.dir);
    this.time.delayedCall(170, () => { if (!this.battle) return; const f = b.foe, dx = f.x - m.x, dy = f.y - m.y, d = Math.hypot(dx, dy) || 1, fv = { right: [1, 0], left: [-1, 0], up: [0, -1], down: [0, 1] }[m.dir];
      if (d < 30 && (dx * fv[0] + dy * fv[1]) / d > .15) this.hurt(f, 6 + S.mon.lv * 2 + Math.floor(rnd(0, 4)), m); });
    this.mspr.once('animationcomplete', () => { if (m.act === 'atk') m.act = null; });
  }
  dodge() {
    const b = this.battle, m = this.mon; if (!b || b.ending || b.dodgeCd > 0) return;
    let [vx, vy] = stickVec(this); if (!vx && !vy) [vx, vy] = { right: [-1, 0], left: [1, 0], up: [0, 1], down: [0, -1] }[m.dir];
    const n = Math.hypot(vx, vy) || 1; b.dodgeCd = 1.1; m.inv = .4; m.dash = { vx: vx / n * 240, vy: vy / n * 240, t: .15 };
    this.mspr.setAlpha(.6); this.time.delayedCall(350, () => this.mspr.setAlpha(1));
  }
  hurt(t, dmg, from) {
    const isMon = t === this.mon, spr = isMon ? this.mspr : t.spr, b = this.battle; if (!b) return;
    if (isMon) { if (t.inv > 0) return; S.mon.hp = Math.max(0, S.mon.hp - dmg); t.inv = .5; } else t.hp = Math.max(0, t.hp - dmg);
    const dx = t.x - from.x, dy = t.y - from.y, d = Math.hypot(dx, dy) || 1; for (let i = 0; i < 4; i++) this.moveBy(t, dx / d * 3, dy / d * 3);
    t.act = 'hit'; spr.play(spr.sp + '_hit'); spr.once('animationcomplete', () => { if (t.act === 'hit') t.act = null; });
    popNum(this, t.x, t.y - 30, '-' + dmg, '#fff', 10, 700); this.cam.shake(80, .004); battleUi(true);
    if (!isMon && t.hp <= 0 && !b.ending) { b.ending = true; t.act = 'faint'; t.spr.play(t.spr.sp + '_faint');
      t.spr.once('animationcomplete', () => this.tweens.add({ targets: t.spr, alpha: 0, duration: 500, onComplete: () => {
        t.spr.destroy(); this.wilds.splice(this.wilds.indexOf(t), 1); this.time.delayedCall(20000, () => this.spawnWild());
        const xp = foeXP(t.lv, S.mon.lv); S.mon.xp += xp; let msg = S.mon.name + ' won and gained ' + xp + ' XP!';
        while (S.mon.xp >= monNext()) { S.mon.xp -= monNext(); S.mon.lv++; S.mon.hp = monMax(); msg = S.mon.name + ' grew to level ' + S.mon.lv + '!'; }
        this.endBattle(msg); } })); }
    if (isMon && S.mon.hp <= 0 && !b.ending) { b.ending = true; t.act = 'faint'; this.mspr.play(this.mspr.sp + '_faint');
      this.time.delayedCall(1200, () => fadeThen(() => {
        b.foe.cool = 4; S.mon.hp = monMax(); this.mon.act = null; this.mon.x = (DOOR.x - .5) * T; this.mon.y = (DOOR.y + 2) * T;
        this.battle = null; if (this.rings) { this.rings.forEach(r => r.destroy()); this.rings = null; } this.setTile(DOOR.x, DOOR.y + 1); this.pspr.setAlpha(1); this.trail = [];
        this.cam.startFollow(this.pspr, true, .2, .2); battleUi(false); save(); ui();
      }, () => toast(S.mon.name + ' needed a rest at home'))); }
  }
  foeAI(w, dt) {
    const m = this.mon, dx = m.x - w.x, dy = m.y - w.y, d = Math.hypot(dx, dy) || 1, DI = { down: 0, left: 1, right: 2, up: 3 };
    if (w.act === 'hit' || w.act === 'faint') return;
    w.t -= dt;
    if (w.act === 'wind') { if (w.t <= 0) { w.act = 'strike'; w.spr.play(w.spr.sp + '_atk_' + w.dir);
      this.time.delayedCall(170, () => { if (this.battle && Math.hypot(m.x - w.x, m.y - w.y) < 28) this.hurt(m, 4 + w.lv * 2 + Math.floor(rnd(0, 3)), w); });
      w.spr.once('animationcomplete', () => { if (w.act === 'strike') { w.act = null; w.t = rnd(.7, 1.2); } }); } return; }
    if (w.act === 'strike') return;
    w.dir = this.dirOf(dx, dy, w.dir);
    if (d > 22) { this.moveBy(w, dx / d * 48 * dt, dy / d * 48 * dt); w.spr.play(w.spr.sp + '_walk_' + w.dir, true); }
    else { w.spr.anims.stop(); w.spr.setFrame(DI[w.dir] * ((SPECIES[w.spr.sp] || {}).cols || 4) + 1);
      if (w.t <= 0) { w.act = 'wind'; w.t = .5; w.spr.setFrame((4 + DI[w.dir]) * 4);
        const ex = this.add.text(w.x, w.y - 32, '!', { fontFamily: 'Fable, Georgia, serif', fontStyle: 'bold', fontSize: '14px', color: '#F2B22B', stroke: '#3A3A50', strokeThickness: 3 }).setOrigin(.5).setDepth(9999).setResolution(4);
        this.time.delayedCall(450, () => ex.destroy()); } }
  }

  // ---------- frame ----------
  update(_, ms) { if ((this.musT = (this.musT || 0) - ms / 1000) <= 0) { this.musT = .5; SND.music(musicNow()); }   /* the music follows where you are */
    if (this.redirect || this._hs) return;
    controls.poll(this);
    const dt = Math.min(.05, ms / 1000), p = this.p, m = this.mon, b = this.battle;
    const [vx, vy] = this.moveVec();
    this.tickClock(dt);
    if (this.scene.key === 'farm') { const hw = held(), f = !p.act && !!((hw && ITEMS[hw.id] && ITEMS[hw.id].weapon && this.facingThing()) || (this.bagT && this.atBag(...this.front(p)))); if (f !== !!this.facing) { this.facing = f; useBtn(); } }
    {
      if (!p.act) { const moving = this.walk(dt, vx, vy); if (moving && (this.stepT = (this.stepT || 0) - dt) <= 0) { this.stepT = .23; sfx('step'); } if (!(p.shootT > this.time.now)) this.pspr.play((moving ? 'f_walk_' : 'f_idle_') + p.dir, true); }
      const useDown = !this.blocking && (actHeld || controls.pad.use || this.keys.SPACE.isDown || this.keys.E.isDown), armed = wpnHeld();
      if (armed && !modalOpen() && !this.sleeping) {   // a weapon: tap to swing (a tap just early is kept), hold to charge a heavy blow, let go to strike
        const tn = this.time.now;
        if (useDown && !this.useWas) { this.holdAt = tn; if (!p.act) this.use(); }
        else if (useDown && this.holdAt && tn - this.holdAt > HEAVY.after * 1000) this.heavyTick(tn);
        else if (!useDown && this.useWas) this.heavyEnd(true);
        if (this.atkBuf && !p.act && (this.heroCd || 0) <= tn) { const ok = tn - this.atkBuf < BUFFER_MS + 200; this.atkBuf = 0; if (ok && !this.charging) this.use(); }
        this.useLock = false;
      } else { if (this.charging || this.holdAt) this.heavyEnd(false);
        if (!useDown) this.useLock = false;
        else if (!this.useLock && !p.act && !p.step && !modalOpen() && !this.sleeping) { this.use(); if (!p.act) this.useLock = true; } }
      this.useWas = useDown;
      this.updateGhost(); this.fadeTall(dt);
      // breadcrumb trail of where the farmer has walked, one point per pixel travelled
      const last = this.trail[this.trail.length - 1];
      if (!last || Math.hypot(p.x - last[0], p.y - last[1]) >= 1) { this.trail.push([p.x, p.y]); if (this.trail.length > 120) this.trail.shift(); }
      if (this.tutW) this.tutUpdate(dt);
      if (S.mon.job) { if (!offShift(this,this.mon,this.mspr,dt,wType(S.mon))) this.workMon(dt); }
      else if (!S.named) {} else if (this.tutHold) {} else if (this.monFight(dt) || fetchTick(this, dt)) { this.mon.nap = null; this.mon.restTime = 0; }
      else if (!partnerMoment(this,dt)) this.followMon(dt);
      if (!this.tutHold) this.combat(dt);
      raidTick(this, dt); placeTick(this, dt);
    }
    for (const a of this.animals) this.animalWander(a, dt);
    this.rainG.clear(); if (S.rain || S.weather === 'snow') this.drawRain(dt);
    if (!calmBloom() && this.scene.key==='farm' && S.weather === 'storm' && Math.random() < dt * .25) { const f = $('flash'); f.style.opacity = .55; setTimeout(() => f.style.opacity = 0, 90); }
    this.guideUpdate(dt); this.campTick(dt); this.herdTick && this.herdTick(dt); resFollowTick(this, dt); valleyTickLife(this, dt); this.prologueCheck(); this.restoredCheck(); this.placeAll(); valleyTick(this, dt);
  }
  followMon(dt) {
    const m=this.mon,p=this.p,spr=this.mspr;
    if (m.act || S.mon.down || !spr.visible) return;
    if (stStun(m) || !stMul(m,'move')) return this.idleMon(m,spr);
    const [gx,gy]=bloomGoal(this);
    const gap=Math.hypot(m.x-p.x,m.y-p.y);
    // A door, warp or sealed route can leave no walkable connection. Rejoin only while invisible.
    if (gap>224 || (m.stuck||0)>.75 || m.rejoin) {
      m.rejoin=true;
      spr.setAlpha(Math.max(0,spr.alpha-dt*8));
      if (!spr.alpha && this.freeP(gx,gy)) {
        m.x=gx; m.y=gy; m.route=null; m.speed=m.stuck=m.hold=0;
        m.rejoin=false; m.fadeIn=true; this.idleMon(m,spr);
      }
      return;
    }
    if (m.fadeIn) { spr.setAlpha(Math.min(1,spr.alpha+dt*7)); m.fadeIn=spr.alpha<1; }
    const [tx,ty]=bloomRoute(this,m,gx,gy,dt);
    const dx=tx-m.x,dy=ty-m.y,d=Math.hypot(dx,dy);
    if (d<.45) {
      m.speed=0;
      m.stuck=Math.hypot(gx-m.x,gy-m.y)>4?(m.stuck||0)+dt:0;
      if ((m.hold=(m.hold||0)-dt)<=0) this.idleMon(m,spr);
      return;
    }
    const desired=Math.min(184,Math.max(16,d*14),96+Math.max(0,d-4)*3);
    m.speed=Math.min(desired,(m.speed||0)+dt*1050);
    const step=Math.min(d,m.speed*dt);
    m.x+=dx*step/d; m.y+=dy*step/d; m.stuck=0; m.hold=.085;
    const dir=this.dirMon(dx,dy,m.dir);
    if (dir!==m.turnTo) { m.turnTo=dir; m.turnTime=0; }
    m.turnTime+=dt;
    if (m.turnTime>=.055 || !m.stride) m.dir=dir;
    bloomStep(m,spr,step);
  }
  // the Lumberjack, Rock Collector, Harvester and Night Forager's morning (10 Dec 2026): what they gather goes in the chests in their area; with no chest there, nothing is done
  jobMorning(ty, w = S.mon) { const j = w.job, [lo, hi] = jobBox(w), lim = JOB_N + jobLv(w); let n = 0;
    const inA = k => { const [x, y] = k.split(',').map(Number); return inJob(j, x, y, w); }, chests = Object.keys(S.objs).filter(k => isChest(S.objs[k].t) && inA(k)).map(k => S.objs[k]);
    if (!chests.length) return 0; const put = (id, k) => k - chestPut(chests, id, k);
    if (ty === 'Wild' || ty === 'Stone') {
      for (let y = j.y + lo; y <= j.y + hi && n < lim; y++) for (let x = j.x + lo; x <= j.x + hi && n < lim; x++) { const di = occ[y] && occ[y][x]; if (!(di >= 0)) continue; const d = DEB[di]; if (d.gone) continue; const D = DEBRIS[d.k];
        if (!D || D.forage || (ty === 'Wild' ? D.tool !== 'axe' : D.tool !== 'pickaxe')) continue;
        if (chests.every(c => chestUsed(c) >= chestCap(c))) { n = lim; break; } const items = D.drop(); for (const [id, k] of Object.entries(items)) put(id, k); n++;
        if (d.spr) { d.spr.destroy(); d.spr = null; } const key = x + ',' + y;
        if (D.tree) { d.k = 'stump'; d.hp = DEBRIS.stump.hp; d.tex = D.tree; if (d.extra) { const e = S.extra.find(([a, b]) => a === x && b === y); if (e) e[2] = 'stump'; } else S.cleared[key] = D.tree; }
        else { d.gone = true; if (d.extra) S.extra = S.extra.filter(([a, b]) => a !== x || b !== y); else S.cleared[key] = 'gone'; } }
      if (ty === 'Stone') for (const k of Object.keys(S.objs)) if (S.objs[k].t === 'mine' && inA(k)) n += put('stone', 3) ? 1 : 0; }
    else if (ty === 'Gale') {
      for (let y = j.y + lo; y <= j.y + hi; y++) for (let x = j.x + lo; x <= j.x + hi; x++) { const s = S.soil[x + ',' + y]; if (!(s && s.c && cropRipe(s.c))) continue;
        if (!put(s.c.t, bumper(x, y) ? 2 : 1)) continue; stat('harvest'); const C = CROPS[s.c.t]; if (C && C.back && Math.random() < seedBack(C, x, y)) put('seed_' + s.c.t, 1); s.c = null; s.heat = 0; n++; }
      for (const [k, o] of Object.entries(S.objs)) { if (!MACH[o.t] || !o.out || o.out.id[0] === '@' || !inA(k)) continue; const f = machDone(o); if (!f) continue;
        const got = put(o.out.id, o.out.n * f); if (got < o.out.n * f) continue; const left = (o.q || 1) - f; if (left) { o.t0 = o.done + (f - 1) * o.per; o.done = o.t0 + o.per; o.q = left; } else o.out = null; n++; } }
    else if (ty === 'Shade') { for (let i = 0; i < lim; i++) { const r = Math.random(), id = r < .55 ? 'hearthberry' : r < .85 ? 'blackberry' : 'wild_mushroom'; if (put(id, id === 'wild_mushroom' ? 1 : 2)) n++; } }
    return n; }
  cookJob() { for (const w of workers()) if (wType(w) === 'Ember') this.cookOne(w); }   /* every Cook at work, once an hour by day (herd workers too since 10 Dec 2026) */
  cookOne(w) {
    const j = w.job; if (!j || S.time < 360 || S.time >= 1320) return;
    const inA = k => { const [x, y] = k.split(',').map(Number); return inJob(j, x, y, w); };
    const pot = Object.keys(S.objs).find(k => S.objs[k].t === 'pot' && inA(k)); if (!pot) return;
    const chests = Object.keys(S.objs).filter(k => isChest(S.objs[k].t) && !S.objs[k].noCook && inA(k)).map(k => S.objs[k]);
    const cnt = id => chests.reduce((a, c) => a + ((c.items || {})[id] || 0), 0);
    const rcp = COOKING.filter(rc => Object.entries({ ...rc.need, wood: 1 }).every(([id, n]) => cnt(id) >= n)).sort((a, b) => ITEMS[b.out].sell - ITEMS[a.out].sell)[0];
    if (!rcp) return;
    for (let [id, n] of Object.entries({ ...rcp.need, wood: 1 })) for (const c of chests) { const have = (c.items || {})[id] || 0, k = Math.min(have, n); if (!k) continue; c.items[id] -= k; if (!c.items[id]) delete c.items[id]; n -= k; if (!n) break; }
    const c0 = chests[0]; c0.items[rcp.out] = (c0.items[rcp.out] || 0) + 1; w.jobXP = (w.jobXP || 0) + 1;
    const [px, py] = pot.split(',').map(Number); if (w === S.mon) { this.mon.goal = [px * T + 8, (py + 1) * T + 10]; this.mon.t = 3; }
    const t = this.add.text(px * T + 8, py * T - 6, '+1 ' + itemName(rcp.out), { fontFamily: 'Fable, Georgia, serif', fontSize: '9px', color: '#fff', stroke: '#3A3A50', strokeThickness: 3 }).setOrigin(.5).setDepth(9999).setResolution(4);
    this.tweens.add({ targets: t, y: t.y - 12, alpha: 0, duration: 1400, onComplete: () => t.destroy() }); save();
  }
  workMon(dt) { const j = S.mon.job, [lo, hi] = jobBox(); this.wander(this.mon, dt, { x0: j.x + lo, y0: j.y + lo, x1: j.x + hi, y1: j.y + hi }, 14, this.mspr); }   /* the job's real box, which grows with its form (10 Dec 2026) */
  idleMon(m, spr) { if (spr.en) { if (!m.act) spr.play(spr.sp + '_idle_' + m.dir, true); return; } if (m.act) return; const Q = SPECIES[spr.sp] || {}; if (Q.idle) return spr.play(spr.sp + '_idle_' + m.dir, true);   /* a breathing loop where the sheet has one */
    spr.anims.stop(); spr.setFrame({ down: 0, left: 1, right: 2, up: 3 }[m.dir] * (Q.cols || 4) + 1); }
  wander(a, dt, R, speed, spr) {
    spr = spr || a.spr; if (a.act) return;
    a.t -= dt;
    if (a.t <= 0) { a.t = rnd(1.5, 4); a.goal = Math.random() < .55 ? [(rnd(R.x0, R.x1 + 1)) * T, (rnd(R.y0, R.y1 + 1)) * T] : null; }
    if (a.goal) { const dx = a.goal[0] - a.x, dy = a.goal[1] - a.y, d = Math.hypot(dx, dy);
      if (d < 2) a.goal = null; else { const bx = a.x, by = a.y; this.moveBy(a, dx / d * speed * dt, dy / d * speed * dt); if (a.x === bx && a.y === by) { a.goal = null; a.t = Math.max(a.t, .8); spr.anims.timeScale = 1; this.idleMon(a, spr); return; }   /* blocked: stand still a moment instead of jittering */
        a.dir = this.dirOf(dx, dy, a.dir); spr.anims.timeScale = Math.max(.45, Math.min(1, speed / 45)); spr.play(spr.sp + '_walk_' + a.dir, true); return; } }   /* a slow amble plays its steps slower, so feet match the ground (11 Dec 2026: a herd Bloombeast looked like it was glitching) */
    spr.anims.timeScale = 1; this.idleMon(a, spr);
  }
  light() {
    const t = S.time, a = t < 18 * 60 ? 0 : t < 20 * 60 ? (t - 18 * 60) / 120 * .42 : Math.min(.55, .42 + (t - 20 * 60) / 240 * .13);
    this.night.setAlpha(a + (S.weather === 'storm' ? .22 : S.rain ? .12 : S.weather === 'snow' ? .06 : 0)); this.nightA = a;
    for (const g of this.glows || []) if (g.active) g.setVisible(a > .05);
    for (const lamp of this.porchLights || []) {
      for (const part of [lamp, lamp.heart, lamp.night]) part.setVisible(t >= 1080 || t < 360);
    }
  }
  drawRain(dt) {
    // the rain layer ignores scrolling but is still zoomed about the screen centre, so draw in that space
    const g = this.rainG, w = this.scale.width, h = this.scale.height, z = this.cam.zoom, cx = w / 2, cy = h / 2;
    const snow = S.weather === 'snow', storm = S.weather === 'storm';
    g.lineStyle(1, 0x9DB8D8, storm ? .7 : .55); g.fillStyle(0xF4F4FA, .85);
    const quality=bloomQuality(this),stride=[6,3,2,1][quality];
    if(!quality) dt=0;
    for (let i=0;i<this.drops.length;i+=stride) { const d=this.drops[i]; d[1] += dt * (snow ? .25 : storm ? 2.4 : 1.6); d[0] -= dt * (snow ? .05 + Math.sin(d[1] * 9) * .05 : storm ? .6 : .25); if (d[1] > 1) { d[1] -= 1; d[0] = Math.random() * 1.2; } if (d[0] < 0) d[0] += 1.2;
      const X = cx + (d[0] * w - cx) / z, Y = cy + (d[1] * h - cy) / z; if (snow) g.fillRect(X, Y, 1.5, 1.5); else g.lineBetween(X, Y, X - (storm ? 6 : 3), Y + 8); }
  }
  placeAll() {
    bloomFrame(this);
    const p = this.p, m = this.mon;
    this.pspr.setPosition(Math.round(p.x), Math.round(p.y) + 1).setDepth(p.y);
    this.mspr.setPosition(Math.round(m.x), Math.round(m.y)).setDepth(m.y); this.monGlow(m); this.monToy(m);
    for (const w of this.wilds) w.spr.setPosition(Math.round(w.x), Math.round(w.y)).setDepth(w.y);
    for (const a of this.animals) { a.spr.setPosition(Math.round(a.x), Math.round(a.y)).setDepth(a.y); if (a.bub) a.bub.setPosition(Math.round(a.x), Math.round(a.y) - a.h - 4).setDepth(9980); }
    if (this.rings && this.battle) { const f = this.battle.foe; this.rings[0].setPosition(Math.round(m.x), Math.round(m.y) - 2).setDepth(m.y - 1); this.rings[1].setPosition(Math.round(f.x), Math.round(f.y) - 2).setDepth(f.y - 1).setVisible(f.hp > 0); }
  }
  showArea(w = S.mon) { const j = w.job; if (!j) return; const [lo] = jobBox(w), z = jobSize(w), r = this.add.rectangle((j.x + lo) * T, (j.y + lo) * T, z * T, z * T).setOrigin(0).setStrokeStyle(1, 0xF2B22B).setFillStyle(0xF2B22B, .12).setDepth(9500);
    this.tweens.add({ targets: r, alpha: 0, delay: 1400, duration: 600, onComplete: () => r.destroy() }); }
}

// Combat inputs share the same simulation clock, regardless of the device.
const controls = (() => {
  const guard = $('guard'), shield = () => !!S.equip?.hand;
  const pad = { x: 0, y: 0, aim: null, use: false };
  let pointer = null, key = false, bumper = false, previous = [], owner = null;
  const active = sc => sc && sc.p && !sc.sleeping && !sc.redirect && !sc.picking &&
    !document.hidden && !modalOpen() && !document.body.matches('.cine,.titling,.dreaming');
  function refresh(sc) {
    const down = !!(active(sc) && shield() && (key || bumper || pointer !== null));
    if (down && !sc.blocking) {
      const now = sc.time.now;
      sc.parryUntil = now >= (sc.guardReady || 0) ? now + 160 : 0;
      sc.guardReady = now + 550;
      sc.atkBuf = 0;
      sc.heavyEnd(false);
    }
    if (sc) sc.blocking = down;
    if (guard.classList.contains('held') === down) return;
    guard.classList.toggle('held', down);
    guard.setAttribute('aria-pressed', String(down));
  }
  guard.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (pointer !== null || !active(window.scene)) return;
    guard.setPointerCapture(e.pointerId);
    pointer = e.pointerId;
    refresh(scene);
  });
  for (const ev of ['pointerup','pointercancel','lostpointercapture']) guard.addEventListener(ev, e => {
    if (e.pointerId === pointer) { pointer = null; refresh(window.scene); }
  });
  addEventListener('keydown', e => {
    if (e.code === 'KeyF' && !e.repeat && !e.ctrlKey && !e.metaKey && active(window.scene)) {
      key = true; refresh(scene);
    }
  });
  addEventListener('keyup', e => {
    if (e.code === 'KeyF') { key = false; refresh(window.scene); }
  });
  function reset() {
    pointer = null; key = bumper = false; previous = [];
    pad.x = pad.y = 0; pad.aim = null; pad.use = false;
    if (owner) { owner.blocking = false; owner.atkBuf = 0; owner.heavyEnd(false); }
    guard.classList.remove('held'); guard.setAttribute('aria-pressed','false');
  }
  const axis = n => Math.abs(n) > .22 ? Math.sign(n) * (Math.abs(n) - .22) / .78 : 0;
  function poll(sc, indoors = false) {
    if (owner !== sc) {
      if (owner) reset();
      owner = sc;
      sc.events.once('shutdown', () => {
        if (owner !== sc) return;
        owner = null; reset(); guard.hidden = true;
        sc.counterUntil = sc.guardReady = sc.parryUntil = 0;
        sc.blocking = false;
      });
    }
    const visible = !indoors && shield() && (sc.scene.key === 'rootwood' || sc.wasFighting || wpnHeld());
    if (visible === guard.hidden) { guard.hidden = !visible; if (visible) applyHud(); }
    if (!active(sc)) { if (sc.blocking || previous.length || pointer !== null || key) reset(); return; }
    let gp;
    try { gp = Array.from(navigator.getGamepads?.() || []).find(g => g?.connected && g.mapping === 'standard'); }
    catch (_) { /* Gamepad access may be disabled in an embedded browser. */ }
    if (!gp) {
      if (previous.length) { if (pad.use) sc.heavyEnd(false); previous = []; }
      bumper = pad.use = false; pad.x = pad.y = 0; pad.aim = null;
    } else {
      const b = gp.buttons.map(v => v.pressed), tap = i => b[i] && !previous[i];
      pad.x = (+b[15] - +b[14]) || axis(gp.axes[0]);
      pad.y = (+b[13] - +b[12]) || axis(gp.axes[1]);
      const u = axis(gp.axes[2]), v = axis(gp.axes[3]);
      pad.aim = u || v ? [u,v] : null;
      bumper = !indoors && b[4]; pad.use = b[0] || b[2];
      if (!indoors && tap(1)) sc.heroDodge();
      if (!indoors && tap(3)) quickHeal();
      if (tap(6) || tap(7)) select(S.sel + (tap(7) ? 1 : -1));
      previous = b;
    }
    if (sc.blocking || key || bumper || pointer !== null) refresh(sc);
  }
  return { pad, poll, reset };
})();

/* The mouse on a computer (17 Dec 2026, the developer: "does this work on pc ... with wasd and mouse support?"). With a weapon in hand the
   cursor aims while you walk with WASD: the left button swings (hold it to charge a heavy blow, let go to strike), the right button dodges.
   Holding anything else, the left button uses it (hold to keep working). A click first turns you towards the cursor. The wheel changes the hotbar slot.
   The cursor aims only while the mouse is in use (moved or clicked in the last MOUSE_IDLE ms, or a button held); a touch puts it away,
   so phones and keyboard-only play are as before. Only presses on the game's own canvas count, never on the HUD or a menu. */
const MOUSE_IDLE = 4000;
const mouse = (() => {
  const m = { x: 0, y: 0, t: -1e9, down: false };
  const free = () => { const sc = window.scene; return !!(sc && sc.p && sc.cam && !modalOpen() && !J && !bagOpen() && !sc.picking && !sc.sleeping); };
  const onCanvas = e => e.target && e.target.tagName === 'CANVAS';
  addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; m.x = e.clientX; m.y = e.clientY; m.t = performance.now(); }, { passive: true });
  addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse') { m.t = -1e9; return; }
    m.x = e.clientX; m.y = e.clientY;
    if (!onCanvas(e) || !free()) return;
    m.t = performance.now();
    if (e.button === 2) { e.preventDefault(); window.scene.heroDodge && window.scene.heroDodge(); return; }
    if (e.button !== 0) return;
    const sc = window.scene, p = sc.p;
    if (!p.act && sc.dirOf) { const w = at(sc); if (w) { const dx = w[0] - p.x, dy = w[1] - (p.y - 8); if (Math.hypot(dx, dy) > 6) p.dir = sc.dirOf(dx, dy, p.dir); } }
    m.down = true; actHeld = true;
  });
  const up = e => { if (e.pointerType !== 'mouse' || !m.down || (e.type === 'pointerup' && e.button !== 0)) return; m.down = false; actHeld = false; if (e.type !== 'pointerup') window.scene?.heavyEnd?.(false); };
  for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, up);
  addEventListener('blur', () => { if (m.down) { m.down = false; actHeld = false; } });
  addEventListener('contextmenu', e => { if (onCanvas(e)) e.preventDefault(); });
  addEventListener('wheel', e => { if (!onCanvas(e) || !free() || !e.deltaY) return; e.preventDefault(); const n = performance.now(); if (n - (m.wt || 0) < 90) return; m.wt = n; select(S.sel + (e.deltaY > 0 ? 1 : -1)); }, { passive: false });
  // the cursor's spot in the world: the canvas may be scaled to the window, so go through its box
  function at(sc) { const c = sc.game && sc.game.canvas; if (!c) return null; const r = c.getBoundingClientRect(); if (!r.width || !r.height) return null;
    const gx = (m.x - r.left) * sc.scale.width / r.width, gy = (m.y - r.top) * sc.scale.height / r.height, w = sc.cam.getWorldPoint(gx, gy); return [w.x, w.y]; }
  // a unit vector from the player towards the cursor, or null when the mouse isn't in use
  m.aim = sc => { if (!(m.down || performance.now() - m.t < MOUSE_IDLE) || !sc || !sc.p || !sc.cam || !wpnHeld()) return null;
    const w = at(sc); if (!w) return null; const dx = w[0] - sc.p.x, dy = w[1] - (sc.p.y - 8), d = Math.hypot(dx, dy); return d > 6 ? [dx / d, dy / d] : null; };
  return m;
})();

// Only direct enemy blows can be guarded. Keep invulnerability and perfect dodges first.
function shieldDamage(sc, from, dmg) {
  if (!sc.blocking || modalOpen() || !S.equip?.hand || !from || stStun(sc.p) || sc.p.act) return dmg;
  const now = sc.time.now, parry = sc.parryUntil > now;
  sc.parryUntil = 0;
  popNum(sc, sc.p.x, sc.p.y - 50, parry ? 'Parry!' : 'Block', parry ? '#F8D239' : '#8FD3F4', 9, 650);
  sfx(parry ? 'parry' : 'guard');
  bloomBurst(sc,sc.p.x,sc.p.y-10,parry?0xffe295:0x9fdcff,parry?'ring':'spark',parry?12:4);
  if (!parry) return Math.max(1, Math.round(dmg * .4));
  sc.heroInv = now + 300;
  sc.counterUntil = now + 1500;
  sc.hitStop(65);
  return 0;
}

function guardianArrival(sc, name, swamp) {
  const card = document.createElement('div');
  card.className = 'guardianArrival';
  const title = document.createElement('strong');
  title.textContent = name;
  card.append(swamp ? 'Sunken Hollows' : 'Rootwood', title);
  document.body.append(card);
  if (!calmBloom()) card.animate?.([{opacity:0, transform:'translateY(-6px)'},{opacity:1,offset:.16},{opacity:1,offset:.8},{opacity:0}], 1400);
  const remove = () => card.remove();
  sc.events.once('shutdown', remove);
  setTimeout(remove, 1400);
}

// ---------- input ----------
const stick = { x: 0, y: 0, id: null };
(() => {
  const el = $('stick'), knob = $('knob');
  const set = (cx, cy) => { const r = el.getBoundingClientRect(), dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2), d = Math.hypot(dx, dy), m = r.width / 2 - 10, k = d > m ? m / d : 1;
    stick.x = dx * k / m; stick.y = dy * k / m; knob.style.transform = `translate(${dx * k}px,${dy * k}px)`; };
  el.addEventListener('pointerdown', e => { if (stick.id !== null || modalOpen()) return; stick.id = e.pointerId; el.setPointerCapture(e.pointerId); set(e.clientX, e.clientY); });
  el.addEventListener('pointermove', e => { if (e.pointerId === stick.id) set(e.clientX, e.clientY); });
  const up = e => { if (e.pointerId !== stick.id) return; stick.id = null; stick.x = stick.y = 0; knob.style.transform = ''; };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
  const tap = (id, f) => $(id).addEventListener('pointerdown', e => { e.preventDefault(); if (window.scene && !modalOpen()) f(); });
  // the attack button doubles as an aim pad: press and drag it the way you want a bow or staff to fire (tap it to fire the way you last walked)
  let ub0 = null; const ub = $('use'); ub.addEventListener('pointerdown', e => { e.preventDefault(); if (ub0 || modalOpen()) return; actHeld = true; ub0 = [e.clientX, e.clientY, e.pointerId]; aimPad = null; try { ub.setPointerCapture(e.pointerId); } catch (_) {} });
  ub.addEventListener('pointermove', e => { if (!ub0 || ub0[2] !== e.pointerId || !actHeld) return; const dx = e.clientX - ub0[0], dy = e.clientY - ub0[1], d = Math.hypot(dx, dy); if (d > 14) aimPad = [dx / d, dy / d]; });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) ub.addEventListener(ev, e => {
    if (!ub0 || e.pointerId !== ub0[2]) return;
    if (ev !== 'pointerup') window.scene?.heavyEnd?.(false);
    actHeld = false; ub0 = null; aimPad = null;
  });
  const release = () => {
    controls.reset(); actHeld = false; ub0 = aimPad = stick.id = null;
    stick.x = stick.y = 0; knob.style.transform = '';
    window.scene?.heavyEnd?.(false);
  };
  addEventListener('blur', release);
  document.addEventListener('visibilitychange', () => { if (document.hidden) release(); });
  tap('dodge', () => scene.heroDodge && scene.heroDodge());
  { const hb = $('heal'); let ht = null, held = false;   /* tap: eat; the swap badge or a long press: choose the food (9 Dec 2026) */
    hb.addEventListener('pointerdown', e => { e.preventDefault(); if (!window.scene || modalOpen()) return; if (e.target.closest('.hsw')) { held = true; return openHealPick(); } held = false; clearTimeout(ht); ht = setTimeout(() => { held = true; openHealPick(); }, 450); });
    const up = e => { clearTimeout(ht); if (e.type === 'pointerup' && !held && window.scene && !modalOpen()) quickHeal(); held = true; };
    hb.addEventListener('pointerup', up); hb.addEventListener('pointercancel', up); hb.addEventListener('contextmenu', e => e.preventDefault()); }
  $('ults').addEventListener('pointerdown', e => { const u = e.target.closest('[data-u]'); if (u) { e.preventDefault(); skUse(+u.dataset.u); } });

  for (const k of Object.keys(ASSETS)) if (k.startsWith('mk_') || (k.startsWith('ui_') && !k.startsWith('ui_title')) || k.startsWith('jk_')) document.documentElement.style.setProperty('--' + k.replace('_', '-'), `url(${ASSETS[k]})`);
  for (const k of Object.keys(ASSETS)) if (k.startsWith('bl_') || k.startsWith('bu_')) document.documentElement.style.setProperty('--' + k.replace(/_/g, '-'), `url(${ASSETS[k]})`);
  for (const [v, k] of [['dl', 'dlg_l'], ['dm', 'dlg_m'], ['dr', 'dlg_r'], ['dn', 'dlg_next'], ['dh', 'dlg_hollis'], ['dbf', 'dlg_bram'], ['db', 'npc_bram']]) if (ASSETS[k]) document.documentElement.style.setProperty('--' + v, `url(${ASSETS[k]})`);   // the talk box
  $('bCraft').innerHTML = ASSETS.hud_craft ? `<img src="${ASSETS.hud_craft}" alt="">` : `<span class="stand">${bl('nav_crafting', '3px')}</span>`;   /* crafting straight from the top (9 Dec 2026, the developer's ask): their workbench picture, cut by tools/art/cut_hud_icons.py like the map, journal and bag */
  $('bCraft').addEventListener('click', () => jHud('craft'));   /* each HUD shortcut: opens its page, goes there if the journal is open, closes it if you're already there */
  $('bJournal').innerHTML = ASSETS.hud_journal ? `<img src="${ASSETS.hud_journal}" alt="">` : bl('nav_journal', '2px', 'up') + bl('nav_journal_dn', '2px', 'dn');   /* the developer's own journal and map pictures (tools/art/cut_hud_icons.py), shown with no frame */
  $('bMap').innerHTML = ASSETS.hud_map ? `<img src="${ASSETS.hud_map}" alt="">` : bl('nav_map', '2px');   /* straight to the journal's map; tap again to close it */
  { let HB = null; try { HB = JSON.parse(ASSETS.ui_hudbars || 'null'); } catch (e) {}   /* health red, energy yellow, your Fablemon green (the developer's choice) */
    if (HB) for (const [q, k] of [['#bars .hbar.hh', 'health'], ['#bars .hbar.en', 'energy'], ['#monRow', 'fablemon']]) { const el = document.querySelector(q), b = HB[k]; if (!el || !b || !ASSETS['ui_hb_' + k]) continue;
      for (const v of ['w', 'h', 'x', 'y', 'fw', 'fh']) el.style.setProperty('--' + v, b[v]); el.style.setProperty('--img', `url(${ASSETS['ui_hb_' + k]})`);
      el.style.setProperty('--fill', `linear-gradient(${b.fill.map((c, i) => `${c} ${i * 100 / b.fill.length}% ${(i + 1) * 100 / b.fill.length}%`).join(',')})`); el.classList.add('nb'); const st = el.nextElementSibling; if (st && st.classList.contains('sts')) st.style.setProperty('--sx', b.x); } }
  $('bMap').addEventListener('click', () => jHud('map'));
  $('bJournal').addEventListener('click', () => jHud('idx')); $('top').appendChild($('quest')); $('quest').onclick = () => { if ($('quest').dataset.rw) { if (!modalOpen()) openJournal('map'); } else openQuests(); };   /* the tracker opens its own quest; on a run, the explored map */   /* the quest log (shrinking the box is in there) */ $('bBag').innerHTML = `<img src="${ASSETS.hud_bag || ASSETS.ui_bag0}" alt="Inventory">`; $('bBag').addEventListener('click', openBag);  $('ctime').addEventListener('click', () => { if (!modalOpen()) openCalendar(); }); $('lvB').addEventListener('click', () => { if (!modalOpen()) openJournal('you', { t: 'eq', btn: 'lvB' }); }); $('monRow').addEventListener('click', () => { if (!modalOpen() && S.named && !(window.scene && scene.wasFighting)) { monIds(); openJournal('mon', { id: S.mon.id, btn: 'monRow' }); } }); $('monRow').style.cursor = 'pointer';   /* your Bloombeast's bar opens its own page (not mid-fight) */
  /* the HUD steps aside while someone is talking: the talk box is the pop-up in its 'dlgm' or 'talk' form */
  new MutationObserver(() => { const M = $('modal'); document.body.classList.toggle('talking', M.style.display === 'flex' && (M.classList.contains('dlgm') || M.classList.contains('talk'))); }).observe($('modal'), { attributes: true, attributeFilter: ['style', 'class'] });   
})();
function stickVec(sc) {
  let x = stick.x, y = stick.y; if (sc === window.scene && stick.id === null && !x && !y) { x = controls.pad.x; y = controls.pad.y; } const k = sc.keys;
  if (k) { if (k.LEFT.isDown || k.A.isDown) x = -1; if (k.RIGHT.isDown || k.D.isDown) x = 1; if (k.UP.isDown || k.W.isDown) y = -1; if (k.DOWN.isDown || k.S.isDown) y = 1; }
  const n = Math.hypot(x, y); if (n < .2) return [0, 0]; return n > 1 ? [x / n, y / n] : [x, y];
}

// ---------- settings (copied from the main game: controls, auto tool, moving and resizing the controls, saving and backing up) ----------
const OPTS_KEY = 'fmFarm2_opts';   // settings are shared by all slots
const opts = Object.assign({ controls: matchMedia('(pointer:coarse)').matches ? 'joystick' : 'joystick', autoTool: false, hud: null }, (() => { try { return JSON.parse(localStorage.getItem(OPTS_KEY)) || {}; } catch (e) { return {}; } })());
opts.controls = 'joystick';   // Tap and Arrows were removed (4 Dec 2026): the joystick is the one way to move
const saveOpts = () => { try { localStorage.setItem(OPTS_KEY, JSON.stringify(opts)); } catch (e) {} };
// ---------- sound (6 Dec 2026, the developer's ask: "we need some sound, that's what's missing") ----------
// Every sound effect is made on the spot by the small Web Audio synth below, so there are no sound files: each is a few layered
// blips, sweeps and noise bursts in a soft chiptune voice (SFX). Music plays from files in docs/music/ (MUSIC) when they are there,
// and is simply silent when they aren't. Volumes are opts.vol = { all, sfx, mus } (0-1, Settings > Display). Browsers only allow
// sound after a tap, so every tap wakes it (iPhone: it plays even with the silent switch on, where Safari allows that).
const SFX = {
  guard: { v: [{ w:'triangle', f:370, f2:95, d:.13, v:.4 }] },
  parry: { v: [{ w:'triangle', f:970, d:.16, v:.38 }, { w:'sine', f:1455, d:.22, at:.035, v:.23 }] },
  steelHit: { vary:.06, v:[{w:'noise',d:.055,v:.24,bp:2600},{w:'triangle',f:840,f2:250,d:.11,v:.22}] },
  bluntHit: { vary:.08, v:[{w:'noise',d:.09,v:.38,lp:950},{w:'triangle',f:155,f2:44,d:.17,v:.55}] },
  arrowHit: { vary:.1, v:[{w:'noise',d:.045,v:.35,bp:1700},{w:'square',f:310,f2:110,d:.045,v:.1}] },
  spellHit: { vary:.07, v:[{w:'sine',f:470,f2:1040,d:.13,v:.24},{w:'triangle',f:705,f2:1560,d:.11,v:.14}] },
  swing: { vary: .12, v: [{ w: 'noise', d: .09, v: .5, bp: 1800, bp2: 500, q: 1.2 }] },
  shot: { vary: .1, v: [{ w: 'triangle', f: 1200, f2: 320, d: .1, v: .14 }, { w: 'noise', d: .05, v: .08, hp: 3000 }] },
  magic: { vary: .1, v: [{ w: 'sine', f: 300, f2: 1200, d: .22, v: .13 }, { w: 'triangle', f: 600, f2: 2400, d: .18, v: .05, at: .04 }] },
  hit: { vary: .14, v: [{ w: 'square', f: 220, f2: 80, d: .08, v: .16 }, { w: 'noise', d: .05, v: .16, lp: 2500 }] },
  crit: { v: [{ w: 'square', f: 260, f2: 70, d: .12, v: .2 }, { w: 'noise', d: .07, v: .2, lp: 3500 }, { w: 'triangle', f: 1320, d: .08, v: .1, at: .02 }] },
  foeDie: { vary: .1, v: [{ w: 'square', f: 400, f2: 60, d: .3, v: .14 }, { w: 'noise', d: .18, v: .14, lp: 1200, lp2: 200 }] },
  hurt: { gap: .1, v: [{ w: 'sawtooth', f: 300, f2: 110, d: .16, v: .17, lp: 1800 }, { w: 'noise', d: .06, v: .14, lp: 1500 }] },
  monHurt: { gap: .1, vary: .1, v: [{ w: 'triangle', f: 520, f2: 260, d: .12, v: .16 }] },
  dodge: { v: [{ w: 'noise', d: .14, v: .18, hp: 500, hp2: 2500, q: .7 }] },
  chop: { vary: .1, v: [{ w: 'triangle', f: 160, f2: 90, d: .09, v: .32 }, { w: 'noise', d: .06, v: .22, lp: 900 }] },
  mine: { vary: .08, v: [{ w: 'triangle', f: 1250, f2: 1150, d: .09, v: .16 }, { w: 'square', f: 2200, d: .04, v: .05 }, { w: 'noise', d: .04, v: .12, hp: 2000 }] },
  pick: { vary: .15, v: [{ w: 'triangle', f: 500, f2: 900, d: .07, v: .2 }] },
  dig: { vary: .15, v: [{ w: 'noise', d: .1, v: .6, lp: 600 }, { w: 'triangle', f: 110, f2: 70, d: .07, v: .15 }] },
  water: { v: [{ w: 'noise', d: .3, v: .4, bp: 2400, bp2: 900, q: 2 }] },
  get: { gap: .08, v: [{ w: 'triangle', f: 880, d: .06, v: .12 }, { w: 'triangle', f: 1320, d: .09, v: .12, at: .06 }] },
  coin: { v: [{ w: 'square', f: 988, d: .06, v: .08 }, { w: 'square', f: 1319, d: .18, v: .08, at: .06 }] },
  level: { v: [523, 659, 784, 1047].map((f, i) => ({ w: 'triangle', f, d: .2, v: .18, at: i * .08 })) },
  quest: { v: [...[784, 988, 1175, 1568].map((f, i) => ({ w: 'triangle', f, d: .24, v: .16, at: i * .09 })), { w: 'square', f: 392, d: .5, v: .04, at: .27 }] },
  clear: { v: [659, 784, 988].map((f, i) => ({ w: 'triangle', f, d: .25, v: .16, at: i * .07 })) },
  seal: { v: [{ w: 'sawtooth', f: 90, f2: 60, d: .5, v: .12, lp: 400 }, { w: 'noise', d: .4, v: .13, lp: 300 }] },
  growl: { v: [{ w: 'sawtooth', f: 110, f2: 65, d: .5, v: .12, lp: 500 }, { w: 'noise', d: .4, v: .08, lp: 250 }] },
  boom: { v: [{ w: 'noise', d: .4, v: .22, lp: 1200, lp2: 150 }, { w: 'sine', f: 120, f2: 40, d: .35, v: .26 }] },
  sparkle: { v: [1319, 1568, 2093, 2637].map((f, i) => ({ w: 'sine', f, d: .22, v: .09, at: i * .05 })) },
  blip: { gap: .03, vary: .12, v: [{ w: 'square', f: 640, d: .03, v: .04 }] },
  open: { v: [{ w: 'triangle', f: 420, f2: 700, d: .07, v: .12 }] },
  close: { v: [{ w: 'triangle', f: 700, f2: 420, d: .07, v: .1 }] },
  page: { gap: .08, v: [{ w: 'noise', d: .09, v: .07, hp: 1400, hp2: 3600, q: .6 }] },   /* a page turning in the journal */
  click: { gap: .05, v: [{ w: 'triangle', f: 900, d: .025, v: .08 }] },
  door: { v: [{ w: 'triangle', f: 140, f2: 90, d: .14, v: .28 }, { w: 'noise', d: .1, v: .1, lp: 700 }] },
  eat: { v: [{ w: 'noise', d: .06, v: .45, lp: 1400 }, { w: 'noise', d: .06, v: .45, lp: 1200, at: .13 }] },
  heal: { v: [{ w: 'sine', f: 523, f2: 1047, d: .25, v: .15 }, { w: 'triangle', f: 1568, d: .12, v: .05, at: .12 }] },
  no: { gap: .3, v: [{ w: 'square', f: 196, d: .07, v: .07 }, { w: 'square', f: 165, d: .1, v: .07, at: .08 }] },
  step: { gap: .2, vary: .3, v: [{ w: 'noise', d: .035, v: .14, lp: 500 }] },
};
// Music (6 Dec 2026, the developer's ask: "a lot of music to fit all aspects of the game"): one looping file per moment in docs/music/<f>.mp3.
// When a track isn't there yet, its fb (fallback) plays instead, and so on down the chain; a fight with no fight track keeps the place's own.
// The list, with the prompt used for each, is the project doc btb-music-plan.
const MUSIC = {
  title: { f: 'title' }, prologue: { f: 'prologue', fb: 'title' },
  dream: { f: 'dream' }, dream_fall: { f: 'dream_fall', fb: 'dream' },
  farm: { f: 'farm_day' }, farm_rain: { f: 'farm_rain', fb: 'farm' }, evening: { f: 'farm_evening', fb: 'farm' }, night: { f: 'farm_night', fb: 'farm' },
  camp: { f: 'hollis_camp', fb: 'farm' }, town: { f: 'town', fb: 'farm' }, rootgate: { f: 'rootgate', fb: 'farm' },
  house: { f: 'home', fb: 'farm' }, smithy: { f: 'smithy', fb: 'house' }, clinic: { f: 'clinic', fb: 'house' }, ranch: { f: 'ranch', fb: 'house' }, workshop: { f: 'workshop', fb: 'house' },
  first_fight: { f: 'first_fight', fb: 'battle' }, battle: { f: 'battle' },
  rootwood: { f: 'rootwood' }, rootwood_deep: { f: 'rootwood_deep', fb: 'rootwood' }, rw_battle: { f: 'rootwood_battle', fb: 'battle' },
  shrine: { f: 'shrine', fb: 'rootwood' }, captive: { f: 'captive', fb: 'rootwood_deep' }, boss: { f: 'bramble_chief', fb: 'rw_battle' },
};
// short pieces played once over the music (which dips while they play): a missing one is simply skipped, the sound effect still plays
const JINGLE = { victory: 'jingle_victory', defeat: 'jingle_defeat', rescue: 'jingle_rescue', befriend: 'jingle_befriend', new_day: 'jingle_new_day', opened: 'jingle_building', quest: 'jingle_quest' };
const SND = (() => {
  let ctx = null, out, sfxG, musG, noise, duck = 1; const last = {}, gone = {}, bufs = {}, kept = []; let cur = null, musKey = null, musOn = false;
  const V = () => Object.assign({ all: .8, sfx: .8, mus: .5 }, opts.vol || {});
  function wake() { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    if (!ctx) { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
      ctx = new AC(); out = ctx.createGain(); out.connect(ctx.destination); sfxG = ctx.createGain(); sfxG.connect(out); musG = ctx.createGain(); musG.connect(out); level();
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    if (ctx.state === 'suspended') ctx.resume(); if (musKey && !cur && V().mus && V().all) start(musKey); return ctx; }
  function level() { const v = V(); if (!ctx) return; out.gain.value = v.all; sfxG.gain.value = v.sfx * .6; musG.gain.setTargetAtTime(v.mus * .7 * duck, ctx.currentTime, .15);
    if (v.mus && v.all && musKey && !cur) start(musKey); }
  function voice(o, t0) { const t = t0 + (o.at || 0), d = o.d || .1, g = ctx.createGain(); let src;   /* one layer: wave w, pitch f to f2, length d, volume v, delay at, filters lp/hp/bp (to lp2...) */
    if (o.w === 'noise') { src = ctx.createBufferSource(); src.buffer = noise; src.loop = true; }
    else { src = ctx.createOscillator(); src.type = o.w || 'square'; src.frequency.setValueAtTime(o.f, t); if (o.f2) src.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t + d); }
    let node = src;
    for (const [k, type] of [['lp', 'lowpass'], ['hp', 'highpass'], ['bp', 'bandpass']]) if (o[k]) { const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(o[k], t);
      if (o[k + '2']) fl.frequency.exponentialRampToValueAtTime(o[k + '2'], t + d); if (o.q) fl.Q.value = o.q; node.connect(fl); node = fl; }
    node.connect(g); g.connect(sfxG); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.v ?? .2, t + (o.a ?? .004)); g.gain.exponentialRampToValueAtTime(.0005, t + d);
    src.start(t); src.stop(t + d + .03); }
  function play(name, pitch) { const L = SFX[name]; if (!L || !ctx || ctx.state !== 'running') return; const v = V(); if (!v.all || !v.sfx) return;
    const now = ctx.currentTime; if (last[name] && now - last[name] < (L.gap || .04)) return; last[name] = now;
    const p = (pitch || 1) * (L.vary ? 1 + (Math.random() - .5) * L.vary : 1);
    try { for (const o of L.v) voice(p === 1 ? o : { ...o, f: o.f && o.f * p, f2: o.f2 && o.f2 * p }, now + .005); } catch (e) {} }
  function pick(want) { for (let k of [].concat(want || [])) { while (k && MUSIC[k] && gone[k]) k = MUSIC[k].fb; if (k && MUSIC[k]) return k; } return null; }
  function jingle(name) { const f = JINGLE[name]; if (!f || gone['j_' + name] || !ctx) return; const v = V(); if (!v.all || !v.mus) return;
    const a = new Audio('music/' + f + '.mp3'); a.volume = Math.min(1, v.all * v.mus * .8); a.addEventListener('error', () => { gone['j_' + name] = 1; duck = 1; level(); });
    a.addEventListener('playing', () => { duck = .25; level(); }); a.addEventListener('ended', () => { duck = 1; level(); }); a.play().catch(() => {}); }
  // music loops as a decoded buffer, so the loop has no gap; the last two tracks stay decoded so walking in and out of the camp doesn't reload
  function load(key) { if (!bufs[key]) { bufs[key] = fetch('music/' + MUSIC[key].f + '.mp3').then(r => { if (!r.ok) throw new Error('none'); return r.arrayBuffer(); })
      .then(ab => new Promise((res, rej) => ctx.decodeAudioData(ab, res, rej)));
      bufs[key].catch(() => { gone[key] = 1; delete bufs[key]; if (musKey === key) { musKey = null; music(musicNow()); } });   // not there yet: the next track down the chain
      kept.push(key); while (kept.length > 2) { const i = kept.findIndex(q => q !== key && q !== musKey); if (i < 0) break; delete bufs[kept[i]]; kept.splice(i, 1); } }
    return bufs[key]; }
  function stop() { if (!cur) return; const c = cur; cur = null; try { c.g.gain.setTargetAtTime(0, ctx.currentTime, .35); c.src.stop(ctx.currentTime + 2); } catch (e) {} }
  function start(key) { stop(); if (!key || !ctx) return; const me = {}; cur = me;
    load(key).then(buf => { if (cur !== me || musKey !== key) return; const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = buf; src.loop = true;
      g.gain.setValueAtTime(0, ctx.currentTime); src.connect(g); g.connect(musG); src.start(); g.gain.setTargetAtTime(1, ctx.currentTime, .5); me.src = src; me.g = g; }).catch(() => { if (cur === me) cur = null; }); }
  function music(want) { const key = pick(want); if (key === musKey) return; musKey = key; if (!ctx) return; if (!V().mus || !V().all) { stop(); return; } start(key); }
  return { wake, play, level, music, jingle, get track() { return musKey; }, get playing() { return !!(cur && cur.src); }, get on() { return !!ctx && ctx.state === 'running'; } };
})();
const sfx = (n, p) => SND.play(n, p);
for (const ev of ['pointerdown', 'touchend', 'keydown']) document.addEventListener(ev, () => SND.wake(), { passive: true, capture: true });
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('button, .jbtn, .mbtn, [data-a]')) sfx('click'); }, true);
// which music fits where you are, most particular first (the chain in MUSIC falls back from there)
function musicNow() { if (document.body.classList.contains('cine')) return 'prologue'; if (document.body.classList.contains('titling')) return 'title';
  const sc = window.scene, k = sc && sc.scene && sc.scene.key; if (!k) return null;
  if (k === 'dream') return sc.fallen ? 'dream_fall' : 'dream';
  if (k === 'rootwood') { const room = sc.room || {}, cb = sc.bram;
    const area = room.kind === 'alcove' ? 'shrine' : (S.run && S.run.depth >= 5) ? 'rootwood_deep' : 'rootwood';
    if (room.kind === 'guardian' && !sc.won) return ['boss', area];
    if (sc.sealed && !sc.cleared) return ['rw_battle', area];
    if (cb && !cb.free && (sc.cleared || sc.won)) return ['captive', area]; return area; }
  if (k === 'shop') return [({ bram: 'smithy', iris: 'clinic', rowan: 'ranch', abel: 'workshop' })[sc.shopId] || 'house', 'house'];
  if (k === 'house') return 'house';
  const p = sc.p || {}, h = S.time / 60, night = h >= 20 || h < 6, area = night ? 'night' : h >= 17 ? 'evening' : isWet(S.weather) ? 'farm_rain' : 'farm';
  if (S.intro === 'fight' || sc.tutFoeOn) return ['first_fight', area];
  if (sc.wasFighting) return ['battle', area];
  if (p.tx != null && typeof inCamp === 'function' && inCamp(p.tx, p.ty)) return [night ? 'night' : 'camp', area];
  if (p.tx != null && inTownXY(p.tx, p.ty)) return [night ? 'night' : 'town', area];
  if (p.tx != null && Math.abs(p.tx - ROOTGATE.door[0]) + Math.abs(p.ty - ROOTGATE.door[1]) < 7) return ['rootgate', area];
  return area; }
const hudDef = () => ({ s: 1, sx: null, sy: null, bx: null, by: null });
// ---- your own HUD (4 Dec 2026): every part of the screen can be moved, resized, hidden or shown, and the layout is kept
// separately for portrait and landscape. opts.hud2 = { p: { part: { x, y, s, hide } }, l: { ... } }; x and y are how far
// the part has been moved from its usual place, as fractions of the screen, so a layout survives a different screen size.
const HUD_PARTS = [['stick', 'Joystick'], ['use', 'Action button'], ['dodge', 'Dodge button'], ['guard', 'Shield button'], ['heal', 'Heal button'], ['ults', 'Skill buttons'], ['hotbar', 'Hotbar'], ['clock', 'Clock and bars'], ['quest', 'Quest box'], ['topR', 'Buttons, gold and level'], ['team', 'Team switcher']];
const HUD_ORIGIN = { stick: 'left bottom', use: 'right bottom', dodge: 'right bottom', guard: 'right bottom', heal: 'right bottom', ults: 'right bottom', hotbar: 'center bottom', clock: 'left top', quest: 'left top', topR: 'right top', team: 'right top' };
const HUD_ZOOM = { clock: 1, topR: 1 };   // the quest box scales instead: zooming it would widen the clock above it
const hudKey = () => innerWidth > innerHeight ? 'l' : 'p';
const hudCfg = (id, make) => { if (make) { opts.hud2 = opts.hud2 || {}; const o = opts.hud2[hudKey()] = opts.hud2[hudKey()] || {}; return o[id] = o[id] || {}; } return ((opts.hud2 || {})[hudKey()] || {})[id] || {}; };
function applyHud() {
  const b = document.body; b.classList.toggle('dpad', opts.controls === 'dpad'); b.classList.toggle('tapmode', opts.controls === 'tap');
  if ($('quest')) $('quest').classList.toggle('min', !!opts.qmin);
  if (opts.hud && !opts.hud2) { const sz = Math.max(.85, opts.hud.s || 1); if (sz !== 1) { const one = () => ({ stick: { s: sz }, use: { s: sz }, dodge: { s: sz } }); opts.hud2 = { p: one(), l: one() }; } }   // the old single control size carries over
  b.style.setProperty('--ctl', 1); for (const id of ['stick', 'dpad', 'btns']) { const el = $(id); if (el) { el.style.left = el.style.top = el.style.right = el.style.bottom = ''; el.classList.remove('moved'); } }
  // The clock and journal buttons grow with `zoom`, which lays them out again at the new size
  // (so a bigger clock pushes the quest box down by itself).
  // The quest box, buttons and hotbar use `scale`, from the screen edge they sit against. Every part is then nudged back on screen.
  for (const [id] of HUD_PARTS) { const el = $(id); if (!el) continue; const c = hudCfg(id), zm = HUD_ZOOM[id];
    el.style.scale = ''; el.style.zoom = ''; el.style.translate = ''; el.style.transformOrigin = HUD_ORIGIN[id] || 'center'; el.classList.toggle('hudHide', !!c.hide);
    const r0 = el.getBoundingClientRect(); let sc = c.s && c.s !== 1 ? c.s : 1;
    if (r0.width && r0.height) sc = Math.min(sc, innerWidth / r0.width, innerHeight / r0.height);   // never wider or taller than the screen
    if (sc !== 1) { if (zm) el.style.zoom = sc; else el.style.scale = sc; }
    let f = 1; if (zm && sc !== 1) { const a = el.getBoundingClientRect(); el.style.translate = '100px 0px'; const b = el.getBoundingClientRect(); f = Math.abs(b.left - a.left) / 100 || 1; el.style.translate = ''; }   // some browsers zoom the move too
    const put = (x, y) => { el.style.translate = Math.round(x) || Math.round(y) ? `${Math.round(x / f)}px ${Math.round(y / f)}px` : ''; };
    const tx = (c.x || 0) * innerWidth, ty = (c.y || 0) * innerHeight; put(tx, ty);
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue; let nx = tx, ny = ty;
    if (r.right > innerWidth) nx -= r.right - innerWidth; if (r.left + (nx - tx) < 0) nx -= r.left + (nx - tx);
    if (r.bottom > innerHeight) ny -= r.bottom - innerHeight; if (r.top + (ny - ty) < 0) ny -= r.top + (ny - ty);
    if (nx !== tx || ny !== ty) put(nx, ny); }
}
addEventListener('resize', () => { slotFit(); applyHud(); if (window._hudDraw) window._hudDraw(); });
function hudEdit(on) {
  const old = $('hudEd'); if (old) old.remove(); window._hudDraw = null; document.body.classList.toggle('hudEdit', on);
  const qb = $('quest');   // with no quest the box is empty and hidden, so the editor fills it with a sample you can size; it goes again when you finish
  if (qb && on && !qb.dataset.rw && (qb.style.display === 'none' || !qb.innerHTML.trim())) { qb.dataset.sample = 1; qb.innerHTML = '<b>Quest box</b><div>No quest right now</div><small>• It shows here when you have one</small>'; }
  if (qb && !on && qb.dataset.sample) { delete qb.dataset.sample; qb.innerHTML = ''; questUi(); }
  if (!on) { saveOpts(); if (window.scene) scene.wasFighting = null; return toast('HUD saved', 1200); }
  if (typeof battleUi === 'function') battleUi(false);   // makes sure the dodge button has its picture (the editor shows it even out of a fight)
  const ed = document.createElement('div'); ed.id = 'hudEd'; document.body.appendChild(ed); let sel = 'use', top = false;
  const rect = id => { const el = $(id); return el ? el.getBoundingClientRect() : null; };
  let draw = () => { const name = Object.fromEntries(HUD_PARTS), c = hudCfg(sel), pc = Math.round((c.s || 1) * 100);
    ed.innerHTML = HUD_PARTS.map(([id, nm]) => { const r = rect(id); if (!r || !r.width) return ''; const h = hudCfg(id).hide;
      return `<i data-id="${id}" class="hb${id === sel ? ' on' : ''}${h ? ' off' : ''}" style="left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px"><u>${nm}${h ? ' (hidden)' : ''}</u></i>`; }).join('') +
      `<div class="hbar${top ? ' top' : ''}"><b>${name[sel]}</b><label>Size <input type="range" min="50" max="200" step="5" value="${pc}" id="hbS"><span id="hbP">${pc}%</span></label>
        <span class="hrow"><button id="hbH">${c.hide ? 'Show' : 'Hide'}</button><button id="hbR">Reset this</button><button id="hbA">Reset all</button><button id="hbF" aria-label="Move this bar">${top ? '▼' : '▲'}</button><button class="go" id="hbD">Done</button></span>
        <small>${sel === 'quest' && $('quest').dataset.sample ? 'You have no quest right now, so this is a sample. The box only shows while you have a quest or are in the roots. ' : ''}Tap a part to choose it. Drag it where you want it. This layout is for ${hudKey() === 'p' ? 'portrait' : 'landscape'}.</small></div>`;
    const bar = ed.querySelector('.hbar'); for (const ev of ['pointerdown', 'pointermove', 'pointerup']) bar.addEventListener(ev, e => e.stopPropagation());
    $('hbS').oninput = e => { hudCfg(sel, 1).s = +e.target.value / 100; applyHud(); $('hbP').textContent = e.target.value + '%'; for (const q of ed.querySelectorAll('.hb')) { const r = rect(q.dataset.id); if (r) { q.style.left = r.left + 'px'; q.style.top = r.top + 'px'; q.style.width = r.width + 'px'; q.style.height = r.height + 'px'; } } dodgeBar(); }; $('hbS').onchange = draw;
    $('hbH').onclick = () => { if (sel === 'topR' && !hudCfg(sel).hide) return toast('The journal button has to stay: it is the way back to these settings.', 2600); const k = hudCfg(sel, 1); k.hide = !k.hide; applyHud(); draw(); };
    $('hbR').onclick = () => { const o = (opts.hud2 || {})[hudKey()]; if (o) delete o[sel]; applyHud(); draw(); };
    $('hbA').onclick = () => { if (opts.hud2) delete opts.hud2[hudKey()]; applyHud(); draw(); };
    $('hbF').onclick = () => { top = !top; draw(); }; $('hbD').onclick = () => hudEdit(false); };
  const dodgeBar = () => { const bar = ed.querySelector('.hbar'), r = rect(sel); if (!bar || !r || !r.width) return; let best = null;
    for (const k of top ? ['top', '', 'low'] : ['', 'low', 'top']) { bar.classList.remove('top', 'low'); if (k) bar.classList.add(k); const b = bar.getBoundingClientRect();
      const ov = Math.max(0, Math.min(b.right, r.right) - Math.max(b.left, r.left)) * Math.max(0, Math.min(b.bottom, r.bottom) - Math.max(b.top, r.top));
      if (!best || ov < best[1]) best = [k, ov]; if (!ov) break; }
    bar.classList.remove('top', 'low'); if (best[0]) bar.classList.add(best[0]); };   // the settings bar never sits on top of the part you're resizing
  const draw0 = draw; draw = () => { draw0(); dodgeBar(); };
  window._hudDraw = draw;
  let drag = null;
  ed.addEventListener('pointerdown', e => { const hits = HUD_PARTS.map(([id]) => [id, rect(id)]).filter(([, r]) => r && r.width && e.clientX >= r.left - 6 && e.clientX <= r.right + 6 && e.clientY >= r.top - 6 && e.clientY <= r.bottom + 6).sort((a, b) => a[1].width * a[1].height - b[1].width * b[1].height);
    if (!hits.length) return; e.preventDefault(); sel = hits[0][0]; const c = hudCfg(sel, 1), r = hits[0][1]; drag = { x: e.clientX, y: e.clientY, cx: c.x || 0, cy: c.y || 0, r }; try { ed.setPointerCapture(e.pointerId); } catch (_) {} draw(); });
  ed.addEventListener('pointermove', e => { if (!drag) return; const r = drag.r, dx = Math.max(-r.left, Math.min(innerWidth - r.right, e.clientX - drag.x)), dy = Math.max(-r.top, Math.min(innerHeight - r.bottom, e.clientY - drag.y));   // a part never leaves the screen
    const c = hudCfg(sel, 1); c.x = drag.cx + dx / innerWidth; c.y = drag.cy + dy / innerHeight; applyHud(); const q = ed.querySelector('.hb.on'); if (q) { q.style.left = r.left + dx + 'px'; q.style.top = r.top + dy + 'px'; } });
  for (const ev of ['pointerup', 'pointercancel']) ed.addEventListener(ev, () => { if (drag) { drag = null; draw(); } });
  draw();
}
(() => {
  // the arrow pad: eight directions from where your thumb is, so pressing between two arrows walks diagonally
  const el = $('dpad'); let id = null;
  const set = (cx, cy) => { const r = el.getBoundingClientRect(), dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2);
    if (Math.hypot(dx, dy) < r.width * .12) { stick.x = stick.y = 0; return; } const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * Math.PI / 4; stick.x = Math.round(Math.cos(a)); stick.y = Math.round(Math.sin(a));
    el.dataset.d = (stick.y < 0 ? 'u' : stick.y > 0 ? 'd' : '') + (stick.x < 0 ? 'l' : stick.x > 0 ? 'r' : ''); };
  el.addEventListener('pointerdown', e => { if (document.body.classList.contains('hudEdit')) return; id = e.pointerId; el.setPointerCapture(id); set(e.clientX, e.clientY); });
  el.addEventListener('pointermove', e => { if (e.pointerId === id) set(e.clientX, e.clientY); });
  const up = e => { if (e.pointerId !== id) return; id = null; stick.x = stick.y = 0; el.dataset.d = ''; };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
  applyHud();
})();
// the right tool for what's in front of you (only tools on your hotbar)
// The right tool, always (6 Dec 2026, the developer: "it should be standard"; the Settings switch is gone): facing a tree, rock, weeds or dry
// crops switches to the tool it needs from the hotbar, whatever you're holding (a path, seeds, food, a weapon out of a fight, or nothing),
// then hands back what you were holding once the swing is done (autoTool.back, read in act). The hoe is never picked for you.
const toolBack = () => { if (autoTool.back != null) { S.sel = autoTool.back; autoTool.back = null; ui(); } };
function autoTool(fx, fy) {
  autoTool.back = null; const h = held(), item = !h || !ITEMS[h.id].tool || !!ITEMS[h.id].weapon;   /* weapons count as tools in the satchel, but come back to your hand like anything else */
  const d = debAt(fx, fy), s = S.soil[fx + ',' + fy], want = d && !DEBRIS[d.k].forage ? DEBRIS[d.k].tool : s && s.c && !s.w ? 'can' : (ter[fy] && ter[fy][fx] === 2) && S.water < canMax() ? 'can' : null;
  const is = id => toolKind(id) === want, need = d && DEBRIS[d.k].need;   /* any tier of the tool counts; Ironbark wants the copper axe or better */
  if (!want || (h && is(h.id) && (!need || toolOk(h.id, need)))) return;
  let i = need ? S.inv.findIndex((q, k) => k < HOT && q && toolOk(q.id, need)) : -1; if (i < 0) i = S.inv.findIndex((q, k) => k < HOT && q && is(q.id)); if (i >= 0) { if (h && ITEMS[h.id] && ITEMS[h.id].weapon) drawWeapon.last = h.id; else if (item) autoTool.back = S.sel; S.sel = i; ui(); }   /* from a weapon the tool stays in your hand, so holding the button keeps working (the developer, 9 Dec 2026); the weapon comes back when foes close in (drawWeapon) */
}
// the tool a job wants from your hotbar, any tier (need: the lowest that will do), or -1
function toolSlot(kind, need) { let i = need ? S.inv.findIndex((q, k) => k < HOT && q && toolOk(q.id, need)) : -1; if (i < 0 && !need) i = S.inv.findIndex((q, k) => k < HOT && q && toolKind(q.id) === kind); return i; }
function backupSave() { save(); const txt = btoa(unescape(encodeURIComponent(localStorage.getItem(SAVE) || '')));
  modal(`<h2>Back up</h2><p>This is your whole save. Copy it and keep it somewhere safe, like a note on your phone.</p><textarea id="mSave" readonly style="width:100%;height:110px;font:12px monospace;user-select:text;-webkit-user-select:text">${txt}</textarea>
    <div class="row" style="justify-content:flex-end"><button class="mbtn" id="mClose">Close</button><button class="mbtn go" id="mCopy">Copy</button></div>`, () => {
    $('mClose').onclick = closeModal; $('mCopy').onclick = () => { const t = $('mSave'); t.select(); try { navigator.clipboard.writeText(t.value).then(() => toast('Copied'), () => { document.execCommand('copy'); toast('Copied'); }); } catch (e) { document.execCommand('copy'); toast('Copied'); } }; }); }
function restoreSave() {
  modal(`<h2>Restore</h2><p>Paste a backed-up save. It replaces the game you're playing now.</p><textarea id="mSave" style="width:100%;height:110px;font:12px monospace;user-select:text;-webkit-user-select:text"></textarea>
    <div class="row" style="justify-content:flex-end"><button class="mbtn" id="mClose">Cancel</button><button class="mbtn go" id="mLoad">Restore</button></div>`, () => {
    $('mClose').onclick = closeModal; $('mLoad').onclick = () => { try { const s = decodeURIComponent(escape(atob($('mSave').value.trim()))), o = JSON.parse(s); if (!o || o.v !== 2) throw 0; localStorage.setItem(SAVE, s); location.reload(); } catch (e) { toast("That doesn't look like a Beneath the Bloom save"); } }; }); }

// ---------- UI ----------
let toastT;
function toast(t, ms = 1800) { if (/^Quest complete/.test(t)) { sfx('quest'); SND.jingle('quest'); } else if (/rescued!$/.test(t)) { sfx('sparkle'); SND.jingle('rescue'); } else if (/ is open!$/.test(t)) SND.jingle('opened'); const el = $('toast'), fighting = !!(window.scene && scene.wasFighting); if (fighting && /^\s*[+✓]/.test(t)) return;   /* in a fight, no notes about things picked up (the developer, 9 Dec 2026) */ if (el.classList.contains('on') && el.textContent === t) { clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), ms); return; } el.textContent = t; el.classList.toggle('tick', /^\s*[+✓\-−]/.test(t));   /* things you got or did (+11 Wood, ✓ a goal) keep the small plain box; other messages get the text box (the developer, 5 Dec 2026) */ el.classList.toggle('fight', !!(window.scene && scene.wasFighting)); el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), ms); }
function dateStr() { return `${WEEK[(S.day - 1) % 7]}, Day ${S.day}`; }
function timeStr() { const t = S.time % (24 * 60), h = Math.floor(t / 60), m = t % 60; return `${(h + 11) % 12 + 1}:${String(m - m % 10).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; }
function slotSize() { return Math.max(24, Math.min(40, Math.floor((Math.min(innerWidth, 640) - 96) / 12))); }
// the hotbar's slot size follows the screen's width (17 Dec 2026: it was only set in ui(), so after turning the phone the HUD was laid out with the
// other orientation's slots and the hotbar was left shrunk to a sliver); true when it changed
function slotFit() { const v = slotSize() + 'px'; if (slotFit.v === v) return false; slotFit.v = v; document.documentElement.style.setProperty('--s', v); return true; }

function slotHTML(i, sl, cls = '') {
  if (!sl) return `<div class="slot ${cls}" data-i="${i}"></div>`;
  const it = ITEMS[sl.id], n = sl.n > 1 ? `<b>${sl.n}</b>` : '', wb = toolKind(sl.id) === 'can' ? `<span class="wb"><i style="width:${Math.min(100, S.water / CAN_CAP[toolTier(sl.id)] * 100)}%"></i></span>` : '';
  return `<div class="slot ${cls}" data-i="${i}" title="${it.name}"><img src="${ASSETS[it.icon]}">${n}${wb}</div>`;
}
/* the playthrough, 9 Dec 2026: walking into a fight with a watering can in hand, the action button watered the ground.
   When foes close in and you aren't holding a weapon, the one you last fought with (or your best on the hotbar) comes to hand,
   and what you held comes back when the fight is over. */
function drawWeapon(on) { const h = held(), isW = q => q && ITEMS[q.id] && ITEMS[q.id].weapon && WEAPONS[q.id];
  if (!on) { if (drawWeapon.back != null && isW(held())) { S.sel = drawWeapon.back; ui(); } drawWeapon.back = null; return; }
  if (isW(h)) { drawWeapon.last = h.id; return; }
  let i = drawWeapon.last ? S.inv.findIndex((q, k) => k < HOT && q && q.id === drawWeapon.last) : -1;
  if (i < 0) { let best = -1; S.inv.forEach((q, k) => { if (k < HOT && isW(q) && WEAPONS[q.id].atk > best) { best = WEAPONS[q.id].atk; i = k; } }); }
  if (i < 0) return; drawWeapon.back = S.sel; S.sel = i; drawWeapon.last = S.inv[i].id; ui(); }   /* no message: it would cover the room's own (the hotbar shows the change) */
function select(i) { drawWeapon.back = null; S.sel = (i + HOT) % HOT; ui(); const h = held(); if (h) toast(itemName(h.id), 900); }
let hbMin = false;
// ---------- the team switcher: a round picture for each Fablemon travelling with you, down the right-hand side. The one beside you is ringed;
// tap another to bring it out. Each keeps its own place in the column (ordered by when it joined), so the pictures don't jump about. ----------
function teamUi() { const el = $('team'); if (!el) return; const team = S.team || [];
  const list = S.named && team.length ? [{ c: S.mon, i: -1 }, ...team.map((c, i) => ({ c, i }))].sort((a, b) => (a.c.id || 0) - (b.c.id || 0)) : [];
  const key = list.map(q => q.c.sp + ':' + q.i + ':' + (q.c.down ? 1 : 0) + ':' + (q.c.fabled ? 1 : 0)).join('|'); if (el.dataset.k === key) return; el.dataset.k = key;
  el.innerHTML = list.map(q => { const sp = q.c.sp || monSp(), src = ASSETS['pt_' + sp];
    return `<button class="tm${q.i < 0 ? ' on' : ''}${q.c.down ? ' dn' : ''}" data-i="${q.i}" aria-label="${q.c.name}">${src ? `<img src="${src}" alt="">` : monFace(sp) || `<span>${(q.c.name || '?')[0]}</span>`}</button>`; }).join('');
  for (const b of el.querySelectorAll('.tm')) b.onclick = e => { e.stopPropagation(); const i = +b.dataset.i; if (i >= 0 && !document.body.classList.contains('hudEdit')) { monSwap(i); teamUi(); } }; }
// a Bloombeast with no drawn portrait (the Sunken Hollows ones, the grown forms; 14 Dec 2026, the developer: "there's no icon for this bloom beast")
// shows its own first standing frame facing you in the round button, cut from its sheet by CSS; the frame is measured once (monFace.box) so the creature's
// own middle sits at the button's middle and its longer side fills it (--z; landscape's smaller buttons scale it down in src/template.html)
function monFace(sp) { const D = SPECIES[sp]; if (!D) return ''; const src = ASSETS[monTex(sp)]; if (!src) return ''; const c = D.cell || 40,
  row = D.idle != null ? D.idle : 0, col = D.idle != null ? 0 : 1, box = monFace.box[sp];
  if (!box) {   // measure the frame once: where its pixels really are, so the creature sits in the middle of the button whatever its shape
    monFace.box[sp] = 'wait'; const im = new Image(); im.onload = () => { try { const cv = document.createElement('canvas'); cv.width = cv.height = c; const g = cv.getContext('2d');
      g.drawImage(im, col * c, row * c, c, c, 0, 0, c, c); const d = g.getImageData(0, 0, c, c).data; let x0 = c, y0 = c, x1 = -1, y1 = -1;
      for (let y = 0; y < c; y++) for (let x = 0; x < c; x++) if (d[(y * c + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      monFace.box[sp] = x1 < 0 ? { x: c / 2, y: c / 2, s: c * .7 } : { x: (x0 + x1 + 1) / 2, y: (y0 + y1 + 1) / 2, s: Math.max(x1 - x0, y1 - y0) + 1 };
      const el = $('team'); if (el) { el.dataset.k = ''; teamUi(); } } catch (e) {} }; im.src = src; }
  const b = box && box !== 'wait' ? box : { x: c / 2, y: (D.base || c - 3) - c * .36, s: c * .72 }, z = Math.min(2, 36 / b.s);
  return `<i class="tmf" style="width:${c}px;height:${c}px;margin:${-c / 2}px 0 0 ${-c / 2}px;background-image:url(${src});background-position:${-col * c}px ${-row * c}px;--z:${z.toFixed(3)};--dx:${(c / 2 - b.x).toFixed(1)}px;--dy:${(c / 2 - b.y).toFixed(1)}px"></i>`; }
monFace.box = {};
function ui() { achCheck(); teamUi(); SND.music(musicNow()); if (!(S.quest && QUESTS[S.intro])) questUi();   /* the home quest's counts follow your inventory and gold */
  if (S.freeMats && S.gold < 999999) S.gold = 999999;   // test mode: money never runs out
  $('goldN').textContent = S.gold.toLocaleString() + 'g'; $('dateS').textContent = `${WEEK[(S.day - 1) % 7].toUpperCase()} · DAY ${S.day}`; $('timeT').textContent = timeStr();
  { const night = S.time >= 20 * 60 || S.time < 6 * 60, w = night && (S.weather || 'sun') === 'sun' ? 'night' : (S.weather || 'sun'), k = 'ui_hud_wx_' + w; $('wxI').style.backgroundImage = ASSETS[k] ? `url(${ASSETS[k]})` : ''; $('wxI').title = night && w === 'night' ? 'Night' : (WX[S.weather || 'sun'] || {}).name || ''; }
  $('enFill').style.width = (S.energy / MAX_EN * 100) + '%'; $('monRow').classList.toggle('down', !!S.mon.down); const monOn = S.named && !S.mon.job; $('monRow').style.display = monOn ? '' : 'none'; $('monSt').style.display = monOn ? '' : 'none';   /* no bar while no Fablemon is with you (not chosen yet, or out working) */
  healUi();
  { const hp = (S.hero.pts || 0) > 0, mp = (S.mon.pts || 0) > 0, dx = (() => { try { return dexDue(); } catch (e) { return false; } })(); if ($('bJournal')) $('bJournal').classList.toggle('dot', hp || mp || dx); if ($('lvB')) $('lvB').classList.toggle('dot', hp); }   /* points waiting to be spent (balance check, 5 Dec 2026) */
  $('heroHp').style.width = Math.max(0, S.hero.hp / heroMax() * 100) + '%'; $('monHp').style.width = Math.max(0, S.mon.hp / monMax() * 100) + '%'; $('heroLv').textContent = 'Lv. ' + S.hero.lv + (S.hero.pts ? ' ✦' : '');
  $('heroXp').style.width = Math.min(100, S.hero.xp / heroNext() * 100) + '%';
  if (ui.lv && S.hero.lv > ui.lv) { const b = $('lvB'); b.classList.remove('up'); void b.offsetWidth; b.classList.add('up'); setTimeout(() => b.classList.remove('up'), 1400); } ui.lv = S.hero.lv;   /* a level up: the level box pops gold */
  $('heroN').textContent = `${Math.max(0, Math.round(S.hero.hp))}/${heroMax()}`; $('enN').textContent = `${Math.round(S.energy)}/${MAX_EN}`; $('monN').textContent = `${Math.max(0, Math.round(S.mon.hp))}/${monMax()}`;
  hudSt();
  if (slotFit()) applyHud();   /* the slot size changed (the screen turned): lay the HUD out again, or the hotbar keeps the old one's shrink */
  const hb = $('hotbar'); hb.classList.toggle('min', hbMin);
  hb.innerHTML = S.inv.slice(0, HOT).map((sl, i) => slotHTML(i, sl, i === S.sel ? 'on' : '')).join('') + `<button id="hbTab" aria-label="Hide or show the hotbar">${hbMin ? '▴' : '▾'}</button>`;
  useBtn();
}
$('hotbar').addEventListener('pointerdown', e => {
  e.preventDefault(); e.stopPropagation();
  if (e.target.closest('#hbTab')) { hbMin = !hbMin; ui(); return; }
  if (bagOpen() && window._bagHot) return window._bagHot(e);   // with the bag open, the hotbar is part of it: tap or drag items between them
  const el = e.target.closest('.slot'); if (el) select(+el.dataset.i);
});
// the main button: what you hold on the farm; on an expedition, attack, or a hand when you face something to use
function useBtn() { const h = held(), ub = $('use'), sc = window.scene, ex = sc && sc.scene && sc.scene.key === 'rootwood', wpn = h && ITEMS[h.id] && ITEMS[h.id].weapon, hand = !!(sc && sc.facing);
  const key = hand ? 'hand' : ex ? 'atk' : h ? h.id : ''; if (ub.dataset.k === key) return; ub.dataset.k = key; ub.classList.toggle('hand', hand);
  ub.innerHTML = hand ? bl('act_interact', 'var(--au,1px)', 'act') : ex ? bl('act_attack', 'var(--au,1px)', 'act') : h ? `<img src="${ASSETS[ITEMS[h.id].icon]}">` : 'USE'; }
// status icons under your health bar and your Fablemon's, in the same form foes carry them (st[id].t > 0, src/game.js STATUS).
// Statuses on you and your Fablemon arrive with combat phase 2; until then nothing carries any and the rows stay empty.
function hudSt() { const sc = window.scene; for (const [id, who] of [['heroSt', sc && sc.p], ['monSt', sc && sc.mon]]) { const el = $(id); if (!el) continue;
    const on = Object.entries((who && who.st) || {}).filter(([k, v]) => v && v.t > 0 && ASSETS[stIcon(k)]).map(([k]) => k), key = on.join();
    if (el.dataset.k !== key) { el.dataset.k = key; el.innerHTML = on.map(k => `<img src="${ASSETS[stIcon(k)]}" alt="${STATUS[k].name}" title="${STATUS[k].name}">`).join(''); } } }
function battleUi(on) { document.body.classList.toggle('fighting', !!on); if (!$('dodge').dataset.k) { $('dodge').dataset.k = 1; $('dodge').innerHTML = bl('act_dodge', '1px', 'act') + '<i class="cd"></i>'; } $('battle').style.display = 'none'; for (const id of ['atk', 'run']) $(id).style.display = 'none'; $('dodge').style.display = on ? 'grid' : 'none'; }
function btnCool() {}
// ---------- the heal button (the developer, 5 Dec 2026): one food you choose (yours or your Bloombeast's), eaten or fed with one tap.
// S.quickHeal (new field): the item's id, '' when you emptied it, unset until the first food you carry is put on it for you.
function quickHeal() { if (typeof chalHungry === 'function' && chalHungry()) return; const id = S.quickHeal, i = id ? S.inv.findIndex(q => q && q.id === id) : -1;
  if (i < 0) return openHealPick();   /* nothing to eat on it: choose another food */
  eatHeld(i); healUi(); }
// choosing the heal button's food (9 Dec 2026, the developer: "I need to be able to change my food easily, I don't even know how to"):
// the swap badge on the button, holding the button, or tapping it when it's empty opens this; the satchel's "Heal button" still works too
function openHealPick() { const foods = [...new Set(S.inv.filter(q => q && ITEMS[q.id] && (ITEMS[q.id].eat || ITEMS[q.id].mfood)).map(q => q.id))];
  const cell = id => { const it = ITEMS[id]; return `<button class="hpk${id === S.quickHeal ? ' on' : ''}" data-h="${id}"><span class="pki"><img src="${ASSETS[it.icon] || ''}" alt=""></span><b>${it.name}</b><small>${it.mfood ? `🐾 +${it.mfood} health` : `❤ +${Math.round(it.eat / 2)} · ⚡ +${it.eat}`}</small><i>${invCount(id)}</i></button>`; };
  const you = foods.filter(id => !ITEMS[id].mfood), beast = foods.filter(id => ITEMS[id].mfood);
  modal(`<h2>Heal button</h2><p class="pkintro">Choose the food your heal button uses. Tap the button to eat it in one go${beast.length ? ', or to feed your Bloombeast' : ''}.</p>
    ${you.length ? `<h4 class="hph">For you</h4><div class="hpg">${you.map(cell).join('')}</div>` : ''}${beast.length ? `<h4 class="hph">For your Bloombeast</h4><div class="hpg">${beast.map(cell).join('')}</div>` : ''}
    ${foods.length ? '' : '<p>You have no food with you. Cook some at the pot, or buy some.</p>'}<div class="row" style="justify-content:flex-end;gap:6px;margin-top:8px">${S.quickHeal ? '<button class="mbtn" id="hpOff">Empty it</button>' : ''}<button class="mbtn" id="mClose">Close</button></div>`, () => {
    $('mClose').onclick = closeModal; if ($('hpOff')) $('hpOff').onclick = () => { S.quickHeal = ''; save(); healUi(); closeModal(); toast('Your heal button is empty.', 1600); };
    for (const b of document.querySelectorAll('#mbox [data-h]')) b.onclick = () => { S.quickHeal = b.dataset.h; S.hints = S.hints || {}; S.hints.healpick = 1; save(); healUi(); sfx('click'); closeModal();
      const hb = $('heal'); if (hb && menuMotion()) hb.animate([{ transform: 'scale(1.3)' }, { transform: 'scale(.92)' }, { transform: 'none' }], { duration: 380, easing: 'ease-out' }); toast(`${itemName(b.dataset.h)} is on your heal button.`, 1600); }; }); }
function healUi() { const b = $('heal'); if (!b) return;
  if (S.quickHeal === undefined && S.named) { const q = S.inv.find(q => q && ITEMS[q.id] && (ITEMS[q.id].eat || ITEMS[q.id].mfood)); if (q) { S.quickHeal = q.id; setTimeout(() => toast(`${itemName(q.id)} is on your heal button. Tap the little arrows on it to change the food.`, 3600), 400); } }
  const id = S.quickHeal, it = id && ITEMS[id]; if (!S.named) { b.style.display = 'none'; return; }
  if (!it) { b.style.display = 'grid'; b.classList.add('none', 'empty'); if (b.dataset.id !== '') { b.dataset.id = ''; b.dataset.n = ''; b.innerHTML = `<span class="hplus">+</span><u class="hsw" title="Choose food"></u>`; } return; }   /* empty: tap to choose a food */
  b.classList.remove('empty');
  const n = S.inv.reduce((a, q) => a + (q && q.id === id ? q.n : 0), 0); b.style.display = 'grid'; b.classList.toggle('none', !n); b.classList.toggle('beast', !!it.mfood);
  if (b.dataset.id !== id || b.dataset.n !== String(n)) { b.dataset.id = id; b.dataset.n = n; b.innerHTML = `<img src="${ASSETS[it.icon] || ''}" alt=""><b>${n}</b><i class="cd"></i><u class="hsw" title="Change food"></u>`; } }
const modalOpen = () => document.body.classList.contains('hudEdit') || !!document.getElementById('bagfx') || !!document.getElementById('bagpick') || $('modal').style.display === 'flex' || $('inv').classList.contains('show') || $('km').classList.contains('show') || $('jr').classList.contains('show');
// Rootwood's villagers (6 Dec 2026): their full names (a talk box shows the first), sprites npc_<id> from the LimeZu Character Generator
// (tools/build/rootwood_assets.py), animations <npcAnim(id)>idle_/walk_<dir>. Mabel became Abel at the developer's ask.
const VILLAGER = { bram: 'Bram Ironwood', iris: 'Iris Fenwick', rowan: 'Rowan Vale', abel: 'Abel Ashgrove', pip: 'Pip Thistledown', fern: 'Fern Mossley', arthur: 'Arthur Deepwell', hazel: 'Hazel Copperpot' };   /* the Sunken Hollows four (10 Dec 2026, src/hollows.js) */
const villagerOf = who => Object.keys(VILLAGER).find(k => VILLAGER[k] === who || VILLAGER[k].split(' ')[0] === who);
const npcAnim = id => id === 'bram' ? 'b_' : 'v_' + id + '_';
const TALKERS = new RegExp('^\\s*<h2>(Hollis|' + Object.values(VILLAGER).join('|') + ')<\\/h2>');   // conversations show as a speech box at the bottom
// ---- the talk box (4 Dec 2026): the user's wooden chat box and Hollis's twelve faces, rebuilt as pixel art (art/ui_dialogue).
// Any pop-up that starts with a talker's name shows in it. Text is cut into pages that fit; tap to read on. A paragraph
// may start with a mood in braces, e.g. "{worried}Help!", which picks the face until the next one.
const FACES = { neutral: 0, happy: 1, laugh: 2, think: 3, shock: 4, worried: 5, angry: 6, wink: 7, confused: 8, idea: 9, calm: 10, tired: 11 };
// the talk box's frame is at least 400 px wide (its two ends are fixed pictures); on a narrower phone it is shrunk to fit rather than run
// off the side (9 Dec 2026, the menu check: no menu scrolls sideways in portrait)
function dlgFit() { const box = $('mbox'), D = box && box.querySelector(':scope > .dlg'); if (!D) return; D.style.zoom = ''; const w = box.clientWidth; if (w && w < 400) D.style.zoom = (w / 400).toFixed(3); }
addEventListener('resize', () => setTimeout(dlgFit, 60));
function dialog(html, wire) {
  const t = document.createElement('div'); t.innerHTML = html; const who = t.querySelector('h2').textContent, ps = [...t.querySelectorAll('p')], rest = [...t.children].filter(e => e.tagName !== 'H2' && e.tagName !== 'P');
  const M = $('modal'), box = $('mbox'); M.classList.remove('talk'); M.classList.add('dlgm');
  const vid = villagerOf(who), sheet = vid && vid !== 'bram' && ASSETS['dlg_' + vid], hollis = who === 'Hollis' || (vid === 'bram' && !!ASSETS.dlg_bram) || !!sheet,   /* a sheet of twelve faces; a villager without one shows their sprite, close up */
    face = who === 'Hollis' ? '<i class="face"></i>' : vid === 'bram' && ASSETS.dlg_bram ? '<i class="face fb"></i>' : sheet ? `<i class="face" style="background-image:url(${sheet})"></i>` : vid && ASSETS['npc_' + vid] ? `<i class="face bram" style="--db:url(${ASSETS['npc_' + vid]})"></i>` : '';   // 'hollis' = this talker has a sheet of faces
  box.innerHTML = `<div class="dlgA"></div><div class="dlg"><i class="l"></i><i class="m"></i><i class="r"></i>${face}<b class="nm">${who.split(' ')[0]}</b><div class="tx"></div><i class="nx"></i></div>`;
  const acts = box.firstChild, D = box.lastChild, tx = D.querySelector('.tx'), F = D.querySelector('.face'), nx = D.querySelector('.nx'); for (const e of rest) acts.appendChild(e); acts.style.display = 'none'; M.style.display = 'flex'; dlgFit();
  // pages: [mood, html]. Whole sentences are packed while they fit; a sentence too long for the box is packed by words.
  const fits = h => { tx.innerHTML = h; return tx.scrollHeight <= tx.clientHeight + 1; }, pages = []; let mood = 'neutral';
  for (const p of ps) { let h = p.innerHTML; const mm = h.match(/^\{(\w+)\}/); if (mm) { mood = FACES[mm[1]] !== undefined ? mm[1] : mood; h = h.slice(mm[0].length); }
    let parts = h.match(/[^.!?]+[.!?]+["')]*\s*|[^.!?]+$/g) || [h], cur = '';
    const flush = () => { if (cur.trim()) pages.push([mood, cur.trim()]); cur = ''; };
    for (const s0 of parts) { if (fits(cur + s0)) { cur += s0; continue; } flush();
      if (fits(s0)) { cur = s0; continue; }
      for (const w of s0.split(/(?<=\s)/)) { if (fits(cur + w)) cur += w; else { flush(); cur = w; } } }
    flush(); }
  if (!pages.length) pages.push([mood, '']);
  const only = rest.length === 1 && rest[0].querySelectorAll('button').length === 1 ? rest[0].querySelector('button') : null; let i = 0;
  const show = () => { const [m, h] = pages[i]; tx.innerHTML = h; sfx('blip'); if (F && hollis) F.style.backgroundPosition = `${-(FACES[m] % 6) * 96}px ${-Math.floor(FACES[m] / 6) * 96}px`;
    const last = i === pages.length - 1; nx.style.display = !last || only ? 'block' : 'none'; acts.style.display = last && !only && rest.length ? 'flex' : 'none'; };
  D.onclick = () => { if (i < pages.length - 1) { i++; show(); } else if (only) only.click(); };
  show(); if (wire) wire();
}
function modal(html, wire) { $('modal').classList.remove('tbm'); if (TALKERS.test(html) && ASSETS.dlg_l) return dialog(html, wire); $('modal').classList.remove('dlgm'); $('modal').classList.toggle('talk', TALKERS.test(html)); $('mbox').innerHTML = html;
  const was = $('modal').style.display === 'flex'; $('modal').style.display = 'flex';
  if (!was && !$('modal').classList.contains('talk') && menuMotion()) { const m = $('modal'); m.classList.remove('pop'); void m.offsetWidth; m.classList.add('pop'); clearTimeout(modal.t); modal.t = setTimeout(() => m.classList.remove('pop'), 700); }   /* a window pops open and its rows slide in (8 Dec 2026) */
  if (wire) wire(); { const c = $('mClose'); if (c && !c.onclick) c.onclick = closeModal; } modalX(); }   /* a Close button left unwired closes the window (11 Dec 2026: the treats window had no way out) */
// every window that can simply be closed gets the same × at its top right, like the journal (9 Dec 2026, the menu review): the old
// "Close"/"Done" button at the bottom gives way to it, and Escape presses it. Real choices ("Not yet", "Keep exploring") stay as buttons.
function modalX() { const m = $('modal'), box = $('mbox'), c = $('mClose'); const old = box.querySelector(':scope > .mx'); if (old) old.remove();
  if (!c || m.classList.contains('talk') || m.classList.contains('dlgm') || !/^(Close|Done)$/.test(c.textContent.trim())) return;
  c.style.display = 'none'; const row = c.parentElement; if (row && row !== box && row.classList.contains('row') && ![...row.children].some(x => x !== c && x.style.display !== 'none')) row.style.display = 'none';
  const x = document.createElement('button'); x.className = 'mx'; x.setAttribute('aria-label', 'Close'); x.innerHTML = ASSETS.bu_glyph_close ? `<img src="${ASSETS.bu_glyph_close}" alt="">` : '×';
  x.onclick = () => { sfx('close'); c.click(); }; box.prepend(x); }
// buttons whose words run to two lines use the pack's plain button (its rivets would stretch into lines): marked as menus change
{ let q = 0; const mark = () => { q = 0; for (const b of document.querySelectorAll('#jr .jbtn, #modal .mbtn')) b.classList.toggle('tall', b.offsetHeight > 48); };
  const ob = new MutationObserver(() => { if (!q) q = requestAnimationFrame(mark); }); for (const id of ['jr', 'modal']) { const el = document.getElementById(id); if (el) ob.observe(el, { childList: true, subtree: true }); }
  addEventListener('resize', () => { if (!q) q = requestAnimationFrame(mark); }); }
const menuMotion = () => !(opts.reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches);
function closeModal() { $('modal').classList.remove('tbm'); $('modal').style.display = 'none'; $('mbox').style.width = ''; $('mbox').onclick = null; }
// ---------- pick menus (8 Dec 2026, the developer: "I want all the menus to be more interactive and to be able to select exactly how many I want
// to cook or make not just 1 at once. Some fancy animations in the menus would be cool"). Tap a row and it opens: −, + and Max choose how many,
// the button says what it will do ("Cook 3") and what it costs; what you made pops with a few sparks and the count bumps. The cooking pot, the
// seed shop, Bram's shop (buying and selling), the trader and the shipping bin use it; the journal's crafting has its own picker.
// o: { id, title, intro, tabs: [[key, label]], tab, onTab(key), rows: [{ k, icon, name, sub, tag, max, why, verb, cost(n), act(n) }], empty, foot, redraw }
// max: how many you can (0 = none, and why says why); act(n) returns true when it was done; redraw() opens the menu again with fresh numbers.
const PM = {}, roomFor = id => S.inv.reduce((a, s) => a + (!s ? ITEMS[id].stack : s.id === id ? ITEMS[id].stack - s.n : 0), 0);
function pickMenu(o) {
  const st = PM[o.id] = PM[o.id] || { open: null, n: 1 }, sig = o.id + '|' + (o.tab || ''), fresh = !(modalOpen() && PM._on === sig) && menuMotion(); PM._on = sig;
  if (!o.rows.some(r => r.k === st.open)) st.open = null;
  const R = () => o.rows.find(r => r.k === st.open), clampN = () => { const r = R(); st.n = r ? Math.max(1, Math.min(st.n, Math.max(1, r.max))) : 1; }; clampN();
  const pill = r => r.tag != null ? r.tag : r.max > 0 ? `×${r.max > 999 ? '999+' : r.max}` : '';
  const goLbl = r => r.max > 0 ? `${r.verb} ${st.n}` : r.verb;
  const panel = r => `<div class="pkx${st.just === r.k ? ' in' : ''}"><div class="pkq"><button class="mbtn" data-pq="-1" aria-label="Fewer">−</button><b class="pkv">${st.n}</b><button class="mbtn" data-pq="1" aria-label="More">+</button><button class="mbtn" data-pq="max">Max</button></div>
    <div class="pkc">${r.max > 0 ? (r.cost ? r.cost(st.n) : '') : `<span class="pkw">${r.why || 'Not right now'}</span>`}</div><button class="mbtn go pkgo"${r.max > 0 ? '' : ' disabled'}>${goLbl(r)}</button></div>`;
  const row = (r, i) => `<div class="pk${r.k === st.open ? ' on' : ''}${r.max > 0 ? '' : ' no'}${fresh ? ' in' : ''}" data-pk="${i}" style="--i:${Math.min(i, 14)}"><button class="pkr" data-pr="${i}"><span class="pki"><img src="${ASSETS[r.icon] || ''}" alt=""></span><span class="pkn">${r.name}${r.sub ? `<small>${r.sub}</small>` : ''}</span>${pill(r) ? `<i class="pkp">${pill(r)}</i>` : ''}<i class="pkch"></i></button>${r.k === st.open ? panel(r) : ''}</div>`;
  const tabs = o.tabs ? `<div class="pkt">${o.tabs.map(([k, l]) => `<button class="${k === o.tab ? 'on' : ''}" data-pt="${k}">${l}</button>`).join('')}</div>` : '';
  modal(`<h2>${o.title}</h2>${o.intro ? `<p class="pkintro">${o.intro}</p>` : ''}${tabs}<div class="pkl">${o.rows.length ? o.rows.map(row).join('') : `<p class="pkw" style="margin:10px 2px">${o.empty || 'Nothing here.'}</p>`}</div>${o.foot || ''}${closeBtn}`, () => {
    $('mClose').onclick = closeModal; st.just = null;
    for (const b of document.querySelectorAll('#mbox [data-pt]')) b.onclick = () => { if (b.dataset.pt === o.tab) return; sfx('click'); st.open = null; o.onTab(b.dataset.pt); };
    for (const b of document.querySelectorAll('#mbox [data-pr]')) b.onclick = () => { const r = o.rows[+b.dataset.pr]; sfx('click'); st.just = st.open === r.k ? null : r.k; st.open = st.open === r.k ? null : r.k; st.n = 1; pickMenu(o); };
    const el = document.querySelector('#mbox .pk.on'), r = R(); if (!el || !r) return;
    const sync = bump => { el.querySelector('.pkv').textContent = st.n; const go = el.querySelector('.pkgo'); go.textContent = goLbl(r); const c = el.querySelector('.pkc'); if (r.max > 0 && r.cost) c.innerHTML = r.cost(st.n);
      const [dn, up, mx] = el.querySelectorAll('[data-pq]'); dn.disabled = st.n <= 1; up.disabled = st.n >= r.max; mx.disabled = r.max <= 1 || st.n >= r.max;
      if (bump && menuMotion()) el.querySelector('.pkv').animate([{ transform: 'scale(1.45)', color: '#B04A3A' }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2,.8,.3,1.2)' }); };
    for (const b of el.querySelectorAll('[data-pq]')) b.onclick = () => { const d = b.dataset.pq, n0 = st.n; st.n = d === 'max' ? Math.max(1, r.max) : Math.max(1, Math.min(Math.max(1, r.max), st.n + +d)); if (st.n !== n0) { sfx('blip'); sync(1); } };
    el.querySelector('.pkgo').onclick = () => { if (r.max <= 0) return sfx('no'); const n = st.n; if (!r.act(n)) return; save(); ui(); st.n = 1; (o.redraw || (() => pickMenu(o)))();
      const now = document.querySelector('#mbox .pk.on .pki'); if (now) menuPop(now, n); };
    sync(0); if (st.just && menuMotion()) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
}
// what you made pops, a "+N" rises and a few sparks fly (also the journal's crafting)
function menuPop(el, n) { if (!menuMotion() || !el) return; el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.35) rotate(-6deg)' }, { transform: 'scale(.92)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
  const b = el.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2, add = (cls, x, y, txt) => { const d = document.createElement('i'); d.className = cls; d.style.left = x + 'px'; d.style.top = y + 'px'; if (txt) d.textContent = txt; document.body.appendChild(d); return d; };
  if (n) { const t = add('mpopn', cx, b.top, '+' + n); t.animate([{ transform: 'translate(-50%,0) scale(.6)', opacity: 0 }, { transform: 'translate(-50%,-14px) scale(1.15)', opacity: 1, offset: .25 }, { transform: 'translate(-50%,-34px)', opacity: 0 }], { duration: 900, easing: 'ease-out' }).onfinish = () => t.remove(); }
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + Math.random() * .5, d = 22 + Math.random() * 16, sp = add('mspark', cx, cy);
    sp.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d}px)) scale(.3)`, opacity: 0 }], { duration: 520 + Math.random() * 200, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => sp.remove(); } }
// ---------- smooth scene changes: the dark sheet (#fade) goes up, the change happens behind it, and it only comes down again once the new
// scene is really on screen (built, not handing on to another scene, and drawn for a few frames), so the bare green canvas never shows ----------
function whenSettled(cb, t0) { t0 = t0 || performance.now(); const sc = window.scene, g = game;
  const dream = g && g.scene.isActive('dream'), needDream = S.intro === 'wake' && !S.dreamt && sc && sc.scene.key === 'house' && !sc.dreamDone;
  const ok = g && sc && sc.sys && sc.sys.isActive() && !sc.redirect && !(S.intro === 'wake' && sc.scene.key === 'farm') && (!needDream || dream);
  if (ok) { sc._seen = (sc._seen || 0) + 1; if (sc._seen >= 4) return cb(); } if (performance.now() - t0 > 12000) return cb();   /* never leave the screen dark for good */
  setTimeout(() => whenSettled(cb, t0), 50); }
function fadeThen(mid, after) { const f = $('fade'); f.classList.add('on'); setTimeout(() => { if (window.scene) scene._seen = 0; mid(); setTimeout(() => whenSettled(() => { f.classList.remove('on'); setTimeout(() => after && after(), 400); }), 120); }, 600); }
const closeBtn = '<div class="row" style="justify-content:flex-end"><button class="mbtn" id="mClose">Close</button></div>';
function sleepAsk() {
  modal(`<h2>Go to bed?</h2><p>A new day starts at 6am. Watered crops grow, your energy comes back, and anything in the shipping bin is paid for.</p>
    <div class="row" style="justify-content:flex-end"><button class="mbtn" id="mNo">Not yet</button><button class="mbtn go" id="mYes">Sleep</button></div>`,
  () => { $('mNo').onclick = closeModal; $('mYes').onclick = () => { closeModal(); scene.sleep(false); }; });
}
function itemRows(src, sell) { const ids = Object.keys(src).filter(id => src[id] > 0); if (!ids.length) return '<p style="opacity:.7">Nothing here yet.</p>';
  return '<div class="grid">' + ids.map(id => `<div class="cell" data-id="${id}"><img src="${ASSETS[itemIcon(id)]}">${itemName(id)} ×${src[id]}${sell ? `<small>${itemSell(id)}g each</small>` : ''}</div>`).join('') + '</div>'; }
// the farm stand (10 Dec 2026, the farm items check: it was decoration): up to STAND_N crops, dishes or farm goods sit on it (o.items) and sell the next
// morning for STAND_PAY times the shipping bin's price (newDay). Only things that sell and count as food in your inventory's tabs.
const standOk = id => itemSell(id) > 0 && itemTab(id) === 'food' && !sockOf(id), standN = o => Object.values(o.items || {}).reduce((a, n) => a + n, 0);
// Rowan's gift once his ranch stands (S.denGot, new field): the Bloombeast Den, given once like Bram's forge
function denGift(sc) { if (S.denGot || resState('rowan') !== 'resident') return false;
  if (!invRoom('den', 1)) { toast('Rowan has something for you: make room in your inventory first.', 2600); return false; }
  sc.guideTalk([["{happy}Now the herd's got a proper roof, I've been thinking about your farm.", "{idea}Here: a den for the ones who'd rather work than wander. Set it up on your farm and they'll take turns in your fields.", "{wink}Use it to give them jobs, and build it up if you want more of them working."]],
    () => { if (S.denGot) return; S.denGot = 1; addItem('den', 1); toHotbar('den'); sfx('quest'); toast('+ Bloombeast Den: place it on your farm', 2800); save(); ui(); }, 'Rowan'); return true; }
// the Den's window: every worker, who could work, and building it up
// the Den's window (10 Dec 2026, the developer: "needs a much better menu ... show the bloombeasts and be much more interactive"): the Den at the top
// with its beds, each worker as a card with its own sprite moving, its job, skill and patch; the herd resting at the ranch as tiles to tap,
// which open what that one would do; and the next level as a path with every material's own bar. denSel is the resting one you tapped.
let denSel = null;
const JOB_CHEST = { Wild: 1, Stone: 1, Gale: 1, Shade: 1, Leaf: 1 };   /* jobs that put things in (or take seeds from) a chest in their patch */
const patchChest = w => w.job && Object.keys(S.objs).some(k => { const o = S.objs[k]; if (!o || !isChest(o.t)) return false; const [x, y] = k.split(',').map(Number); return inJob(w.job, x, y, w); });
const denSpr = (w, s = 2) => { const sp = wSp(w), Q = SPECIES[sp] || {}; return `<canvas class="dspr" data-sp="${sp}" width="${(Q.cell || 40) * s}" height="${(Q.cell || 40) * s}" style="width:${(Q.cell || 40) * s}px;height:${(Q.cell || 40) * s}px"></canvas>`; };
function denAnim() {   // each sprite plays its front idle (or front walk) in the window; stops by itself when the window closes
  clearInterval(denAnim.t); let f = 0; const sc = window.scene; if (!sc || !sc.textures) return;
  const step = () => { const cv = document.querySelectorAll('#mbox canvas.dspr'); if (!cv.length || !modalOpen()) return clearInterval(denAnim.t);
    for (const c of cv) { const sp = c.dataset.sp, Q = SPECIES[sp], k = Q && monTex(sp); if (!k || !sc.textures.exists(k)) continue;
      const cols = Q.cols || 4, row = Q.idle != null ? Q.idle : 0, fr = sc.textures.getFrame(k, row * cols + ((f + (+c.dataset.o || 0)) % 4)); if (!fr) continue;
      const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, c.width, c.height);
      g.drawImage(fr.source.image, fr.cutX, fr.cutY, fr.cutWidth, fr.cutHeight, 0, 0, c.width, c.height); }
    f++; };
  document.querySelectorAll('#mbox canvas.dspr').forEach((c, i) => c.dataset.o = i); step(); denAnim.t = setInterval(step, 260); }
function openDen(flash) { monIds(); const sc = window.scene, cap = herdWork(), on = herdJobs(), idle = (S.ranch || []).filter(c => c && !on.includes(c) && JOBS[wType(c)]), lv = denLv(), up = DEN_UP[lv + 1];
  if (denSel != null && !idle.some(c => c.id === denSel)) denSel = null;
  const img = k => ASSETS[k] ? `<img src="${ASSETS[k]}" alt="">` : '', gem = w => img('gem_' + String(wType(w) || '').toLowerCase());
  const col = w => '#' + ((EL.col[wType(w)] || 0x9BC246).toString(16).padStart(6, '0'));
  const skill = w => { const L = jobLv(w), xp = w.jobXP || 0, lo = 20 * L * L, hi = 20 * (L + 1) * (L + 1), pct = L >= 5 ? 100 : Math.round((xp - lo) / (hi - lo) * 100);
    return `<div class="dsk"><span>Skill ${L}/5</span><i><b style="width:${pct}%"></b></i></div>`; };
  const card = (w, mine) => { const J = JOBS[wType(w)], warn = J && JOB_CHEST[wType(w)] && w.job && !patchChest(w);
    return `<div class="dcard${flash === w.id ? ' dnew' : ''}" style="--ec:${col(w)}"><div class="dpic">${denSpr(w)}</div><div class="dinfo"><div class="dname">${w.name}${mine ? ' <em>partner</em>' : ''}</div>
      <div class="djob">${gem(w)}${J ? J.name : 'No farm job'} · Lv ${w.lv}</div>${skill(w)}<div class="dpatch">${jobSize(w)}×${jobSize(w)} patch${warn ? ' · <span class="dwarn">no chest in its patch</span>' : ''}</div></div>
      <div class="dbtns"><button class="mbtn" data-dsee="${mine ? 'p' : w.id}">See patch</button>${mine ? '' : `<button class="mbtn" data-dm="${w.id}">Move</button><button class="mbtn" data-ds="${w.id}">Stop</button>`}</div></div>`; };
  const beds = Array.from({ length: cap }, (_, i) => `<span class="dbed${i < on.length ? ' on' : ''}"></span>`).join('');
  const free = Math.max(0, cap - on.length), empties = free ? `<div class="dcard dempty"><span>${free === 1 ? 'One free bed' : free + ' free beds'}. ${idle.length ? 'Tap one of your herd below to send them to work.' : 'Free more Bloombeasts in the Rootwood to fill them.'}</span></div>` : '';
  const ranchW = cap - (DEN_WORK[lv] || 0);
  const sel = idle.find(c => c.id === denSel), J = sel && JOBS[wType(sel)];
  const tiles = idle.map(c => `<button class="dtile${c.id === denSel ? ' sel' : ''}" data-dt="${c.id}" style="--ec:${col(c)}">${denSpr(c, 1)}<span>${c.name}</span><small>${gem(c)}${JOBS[wType(c)].name}</small></button>`).join('');
  const drawer = sel ? `<div class="ddraw" style="--ec:${col(sel)}"><div class="dpic big">${denSpr(sel, 3)}</div><div class="dinfo"><div class="dname">${sel.name} · Lv ${sel.lv}</div><div class="djob">${gem(sel)}${J.name}</div>
      <div class="dpatch">a ${jobSize(sel)}×${jobSize(sel)} patch</div></div><p class="ddesc">${J.desc}</p>${JOB_CHEST[wType(sel)] ? '<p class="dtip">Put a chest in its patch: that\'s where its work goes.</p>' : ''}
      <button class="mbtn go" data-dw="${sel.id}"${on.length >= cap ? ' disabled' : ''}>${on.length >= cap ? 'The den is full' : 'Choose its patch'}</button></div>` : '';
  let upHtml = '<p class="dmax">Built up as far as it goes. Every bed is as good as it gets.</p>';
  if (up) { const rows = Object.entries(up).map(([k, n]) => { const have = k === 'gold' ? S.gold : matHave(k), ok = have >= n, pct = Math.min(100, Math.round(have / n * 100));
      return `<div class="dmat${ok ? ' ok' : ''}">${img(k === 'gold' ? 'bu_coin16' : itemIcon(k))}<span>${k === 'gold' ? 'Gold' : itemName(k)}</span><i><b style="width:${pct}%"></b></i><em>${Math.min(have, n).toLocaleString()}/${n.toLocaleString()}</em></div>`; }).join('');
    const ready = !costLack(up).length;
    upHtml = `<div class="dpath">${[1, 2, 3].map(l => `<span class="${l <= lv ? 'done' : l === lv + 1 ? 'next' : ''}">${l}<small>${ranchW + DEN_WORK[l]} beds</small></span>`).join('<i></i>')}</div>
      <p class="dnext">Level ${lv + 1}: room for <b>${ranchW + DEN_WORK[lv + 1]}</b> workers from the herd${lv + 1 === 3 ? ', and they learn their jobs half again as fast' : ''}.</p>${rows}
      <button class="mbtn go" id="dUp" style="width:100%"${ready ? '' : ' disabled'}>${ready ? `Build to level ${lv + 1}` : 'Gather the rest first'}</button>`; }
  modal(`<div class="den"><div class="dhead"><div class="dhimg">${img('farm_den') || img('camp_den')}</div><div><h2>Bloombeast Den</h2><div class="dlv">Level ${lv}${lv >= 3 ? ' · workers learn faster' : ''}</div>
      <div class="dbeds">${beds}</div><div class="dcount">${on.length} of ${cap} beds taken${S.denBed && lv ? ' · reed bedding' : ''}</div></div></div>
    <h3>At work</h3><div class="dlist">${S.mon && S.mon.job ? card(S.mon, true) : ''}${on.map(c => card(c)).join('')}${empties}</div>
    ${!(S.mon && S.mon.job) ? '<p class="dtip">Your partner can work too: give it a job from its journal page.</p>' : ''}
    <h3>Resting at the ranch</h3>${tiles ? `<div class="dherd">${tiles}</div>${drawer}` : '<p class="dtip">Nobody else at the ranch can take a job. Free Bloombeasts in the Rootwood and they join your herd.</p>'}
    <h3>Build it up</h3>${upHtml}</div>${closeBtn}`, () => { $('mClose').onclick = () => { denSel = null; closeModal(); };
    $('mbox').querySelector('.den').onclick = e => { const t = e.target.closest('button'); if (!t || t.disabled) return; sfx('click');
      if (t.dataset.dt) { const id = +t.dataset.dt; denSel = denSel === id ? null : id; openDen(); const d = $('mbox').querySelector('.ddraw'); if (d) d.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }
      if (t.dataset.dsee) { const w = t.dataset.dsee === 'p' ? S.mon : monById(+t.dataset.dsee); if (!w || !sc) return; closeModal(); const [lo] = jobBox(w), z = jobSize(w); sc.cam.pan((w.job.x + lo + z / 2) * T, (w.job.y + lo + z / 2) * T, 500); sc.showArea && sc.showArea(w);
        setTimeout(() => { if (sc.cam && !sc.picking) sc.cam.startFollow(sc.pspr, true, .2, .2); }, 2200); return; }
      if (t.dataset.dw || t.dataset.dm) { const c = monById(+(t.dataset.dw || t.dataset.dm)); if (!c) return; if (t.dataset.dw && herdJobs().length >= herdWork()) return toast('The den is full: build it up or stop someone first.', 2400); denSel = null; closeModal(); chooseWorkArea(c, () => openDen(c.id)); return; }
      if (t.dataset.ds) { const c = monById(+t.dataset.ds); if (!c) return; c.job = null; save(); if (sc && sc.herdMons) sc.herdMons(); toast(`${c.name} goes back to resting at the ranch`, 1600); openDen(); return; }
      if (t.id === 'dUp') { if (costLack(up).length) return; costPay(up); S.denLv = lv + 1; sfx('quest'); toast(`The den is now level ${lv + 1}: room for ${DEN_WORK[lv + 1]} workers`, 2600); save(); ui(); openDen(); } };
    denAnim(); });
}
// Party and box (10 Dec 2026, the developer: swapping "is not intuitive at all ... dragging them from a box onto one of our 3 slots works best,
// make this look good though and be a full interactive menu"). Three slots at the top (the first is the one beside you), the herd at home as a
// box below. Drag a Bloombeast from the box onto a slot (or a slot onto a slot to swap, or a slot onto the box to send it home); tapping works
// too: tap one, then tap where it goes. The box can be filtered by element and sorted. Box changes wait until you're back in the valley.
let partySel = null, partyF = 'all', partySort = 'lv';
const partyAt = id => { if (S.mon.id === id) return ['slot', 0]; const t = (S.team || []).findIndex(c => c.id === id); if (t >= 0) return ['slot', t + 1]; const r = (S.ranch || []).findIndex(c => c.id === id); return r >= 0 ? ['box', r] : null; };
function partyMove(id, to) {   // to: ['slot', i] or ['box']; returns a message when it can't
  const from = partyAt(id); if (!from) return 'Not found';
  if (window.scene && scene.wasFighting) return 'Not in the middle of a fight!';
  const boxy = from[0] === 'box' || to[0] === 'box'; if (boxy && S.run) return 'You can change who is at home once you are back in the valley.';
  S.team = S.team || []; S.ranch = S.ranch || [];
  const slots = [S.mon, ...S.team]; while (slots.length < TEAM_MAX) slots.push(null);
  const c = from[0] === 'slot' ? slots[from[1]] : S.ranch[from[1]];
  if ((from[0] === 'slot' && from[1] === 0 || to[0] === 'slot' && to[1] === 0) && S.mon.job) return `${S.mon.name} is working on the farm. Bring it back from its Job page first.`;
  if (to[0] === 'box') { if (from[0] === 'box') return null; if (slots.filter(Boolean).length < 2) return 'Someone has to stay beside you.'; slots[from[1]] = null; S.ranch.push(c); }
  else if (from[0] === 'box') { const old = slots[to[1]]; S.ranch.splice(from[1], 1); c.job = null; if (old) S.ranch.splice(from[1], 0, old); slots[to[1]] = c; }
  else { if (from[1] === to[1]) return null; const t = slots[to[1]]; slots[to[1]] = c; slots[from[1]] = t; }
  const filled = slots.filter(Boolean), lead = slots[0] || filled[0], rest = filled.filter(x => x !== lead);
  if (lead !== S.mon) { const { job, ...out } = S.mon; if (!out.id) { S.monSeq = (S.monSeq || 1) + 1; out.id = S.monSeq; }
    const swapRef = x => x === S.mon ? out : x; for (let i = 0; i < rest.length; i++) rest[i] = swapRef(rest[i]); for (let i = 0; i < S.ranch.length; i++) S.ranch[i] = swapRef(S.ranch[i]);
    S.mon = { ...lead, job: null }; S.mon.st = S.mon.st || {}; S.mon.hp = Math.min(S.mon.hp == null ? monMax() : S.mon.hp, monMax());
    const sc = window.scene; if (sc && sc.mspr) { const sp = monSp(); sc.mspr.anims.stop(); sc.mon.route=null; sc.mon.rejoin=sc.mon.fadeIn=false; sc.mon.nap=null; sc.mspr.setTexture(monTex(sp), 1).setOrigin(.5, spOY(sp)); sc.mspr.sp = sp; if (S.mon.down) sc.mspr.setFrame(9*(SPECIES[sp].cols||4)+3); sc.mspr.setAlpha(S.mon.down ? .5 : 1); sc.mon.act = null; sc.fx && sc.fx(sc.mon.x, sc.mon.y - 14, 'leaf_whirl'); } }
  S.team = rest.slice(0, TEAM_MAX - 1); if (window.scene && scene.herdMons) scene.herdMons(); save(); ui(); return null; }
function openParty() { monIds(); const keep = modalOpen() && $('mbox').querySelector('.party') ? [($('mbox').querySelector('.pleft') || {}).scrollTop || 0, ($('mbox').querySelector('.pbox') || {}).scrollTop || 0] : null; const run = !!S.run, slots = [S.mon, ...(S.team || [])], box = (S.ranch || []).slice();
  const col = w => '#' + ((EL.col[wType(w)] || 0x9BC246).toString(16).padStart(6, '0')), gem = w => ASSETS['gem_' + String(wType(w) || '').toLowerCase()] ? `<img src="${ASSETS['gem_' + String(wType(w)).toLowerCase()]}" alt="">` : '';
  const els = [...new Set(box.map(wType))].filter(Boolean).sort((a, b) => EL.order.indexOf(a) - EL.order.indexOf(b));
  if (partyF !== 'all' && !els.includes(partyF)) partyF = 'all';
  const shown = box.filter(c => partyF === 'all' || wType(c) === partyF).sort((a, b) => partySort === 'lv' ? b.lv - a.lv || a.name.localeCompare(b.name) : partySort === 'name' ? a.name.localeCompare(b.name) : EL.order.indexOf(wType(a)) - EL.order.indexOf(wType(b)) || b.lv - a.lv);
  const label = ['Beside you', 'Second', 'Third'];
  const slotH = i => { const c = slots[i]; if (!c) return `<div class="pslot empty" data-slot="${i}"><span class="plbl">${label[i]}</span><div class="pped"><b>+</b></div><small>Drag one here</small></div>`;
    const Q = SPECIES[wSp(c)], hp = c === S.mon ? monMax() : 0;
    return `<div class="pslot${i === 0 ? ' lead' : ''}${partySel === c.id ? ' sel' : ''}" data-slot="${i}" data-pid="${c.id}" style="--ec:${col(c)}"><span class="plbl">${label[i]}</span><div class="pped">${denSpr(c, 2)}</div>
      <b class="pname">${c.name}${c.fabled ? ' ★' : ''}</b><small class="pmeta">${gem(c)}Lv ${c.lv}</small>${c === S.mon ? `<i class="php"><b style="width:${S.mon.down ? 0 : Math.round((S.mon.hp || 0) / hp * 100)}%"></b></i>` : ''}<span class="ptx"><b class="pname2">${c.name}</b><small class="pmeta2">${gem(c)}Lv ${c.lv}</small></span>${c === S.mon && S.mon.job ? '<small class="pwork">working on the farm</small>' : ''}</div>`; };
  const tile = c => `<div class="ptile${partySel === c.id ? ' sel' : ''}${c.job ? ' busy' : ''}" data-pid="${c.id}" style="--ec:${col(c)}">${denSpr(c, 1)}<b>${c.name}</b><small>${gem(c)}Lv ${c.lv}</small>${c.job ? '<em>working</em>' : ''}</div>`;
  const sel = partySel != null && monById(partySel), sQ = sel && SPECIES[wSp(sel)], sAt = sel && partyAt(sel.id);
  const info = sel ? `<div class="pinfo" style="--ec:${col(sel)}"><div><b>${sel.name}</b> · Lv ${sel.lv} ${sQ.name !== sel.name ? `· ${sQ.name}` : ''}<br><small>${gem(sel)}${sQ.type} · ${ROLES[sQ.role].name} · ${sQ.move}</small></div>
      <div class="pibtn"><button class="mbtn" data-pa="prof">Levelling${sel.pts ? ' •' : ''}</button>${sAt[0] === 'slot' && !run ? '<button class="mbtn" data-pa="home">Send home</button>' : ''}</div></div>` : '';
  const chips = `<div class="pchips"><button class="pchip${partyF === 'all' ? ' on' : ''}" data-pf="all">All ${box.length}</button>${els.map(e => `<button class="pchip${partyF === e ? ' on' : ''}" data-pf="${e}" style="--ec:#${(EL.col[e] || 0).toString(16).padStart(6, '0')}">${ASSETS['gem_' + e.toLowerCase()] ? `<img src="${ASSETS['gem_' + e.toLowerCase()]}" alt="">` : ''}${e}</button>`).join('')}</div>
    <div class="psort">Sort: ${[['lv', 'Level'], ['name', 'Name'], ['el', 'Element']].map(([k, n]) => `<button class="${partySort === k ? 'on' : ''}" data-ps="${k}">${n}</button>`).join('')}</div>`;
  modal(`<div class="party${sel ? (sAt[0] === 'box' ? ' pickbox' : ' pickslot') : ''}"><div class="pleft"><h2>Your party</h2><div class="ptools"><button class="ptool" data-pa="lvl">${ASSETS.bl_st_power ? `<img src="${ASSETS.bl_st_power}" alt="">` : ''}Levelling${monAll().some(m => m.pts) ? '<i class="pdot"></i>' : ''}</button><button class="ptool" data-pa="types">${gem(S.mon)}Type chart</button><button class="ptool" data-pa="dex">${ASSETS.bu_icon_paw ? `<img src="${ASSETS.bu_icon_paw}" alt="">` : ''}Collection ${dexLabel()}${dexDue() ? '<i class="pdot"></i>' : ''}</button><button class="ptool" data-pa="treat">${ASSETS.i_xp_treat_2 ? `<img src="${ASSETS.i_xp_treat_2}" alt="">` : ''}Treats</button></div>
    <p class="pintro">Drag from the box onto a slot, or tap one then tap where it goes.</p>
    <div class="pslots">${[0, 1, 2].map(slotH).join('')}</div>${info}</div>
    <div class="pright"><div class="pboxh"><h3>At home · ${box.length}</h3>${run ? '<small>Back in the valley to swap with home</small>' : ''}</div>${box.length ? chips : ''}
    <div class="pbox${run ? ' locked' : ''}" data-box="1">${shown.map(tile).join('') || `<p class="ptip">${box.length ? 'None of that element at home.' : 'Nobody at home yet. Free Bloombeasts in the Rootwood and they join you here.'}</p>`}</div></div></div>${closeBtn}`, () => {
    $('mClose').onclick = () => { partySel = null; closeModal(); }; denAnim(); partyWire(); partyFit();
    if (keep) { const l = $('mbox').querySelector('.pleft'); if (l) l.scrollTop = keep[0]; const b = $('mbox').querySelector('.pbox'); if (b) b.scrollTop = keep[1]; } });
}
function partyFit() {   // the window fills the screen's height, so the slots and the box are both always in view
  const m = $('mbox'), p = m && m.querySelector('.party'); if (!p) return; const cs = getComputedStyle(m), mh = parseFloat(cs.maxHeight) || innerHeight - 16;
  p.style.height = Math.max(260, Math.min(900, mh, innerHeight - 16) - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 4) + 'px'; }
addEventListener('resize', () => setTimeout(partyFit, 80));
function partyWire() { const root = $('mbox').querySelector('.party'); if (!root) return; let d = null;
  const redraw = (msg, id) => { if (msg) { toast(msg, 2200); sfx('no'); } openParty(); if (id != null && !msg) { const e = $('mbox').querySelector(`[data-pid="${id}"]`); if (e) { e.classList.add('pdrop'); } } };
  const dropAt = (x, y) => { const e = document.elementFromPoint(x, y); if (!e) return null; const s = e.closest('[data-slot]'); if (s) return ['slot', +s.dataset.slot]; if (e.closest('[data-box]') || e.closest('.pboxh') || e.closest('.pchips')) return ['box']; return null; };
  const act = (id, to) => { const m = partyMove(id, to); if (!m) { sfx('click'); partySel = null; } redraw(m, id); };
  root.onclick = e => { if (d && d.done) return; const pa = e.target.closest('[data-pa]'), pf = e.target.closest('[data-pf]'), ps = e.target.closest('[data-ps]');
    if (pf) { partyF = pf.dataset.pf; sfx('click'); return openParty(); } if (ps) { partySort = ps.dataset.ps; sfx('click'); return openParty(); }
    if (pa) { const k = pa.dataset.pa, back = () => openParty(); sfx('click'); if (k === 'treat') return openTreats();
      if (k === 'lvl' || k === 'types' || k === 'dex') { const c0 = monById(partySel) || S.mon; closeModal(); partySel = null;
        if (k === 'lvl') return openJournal('mon', { id: c0.id, back }); if (k === 'types') return openJournal('types', { back }); openJournal('mon', { back }); return setTimeout(() => J && dexSheet(), 60); }
      const c = monById(partySel); if (!c) return; if (k === 'prof') { closeModal(); partySel = null; return openJournal('mon', { id: c.id, back }); } if (pa.dataset.pa === 'home') return act(c.id, ['box']); }
    const pid = e.target.closest('[data-pid]'), slot = e.target.closest('[data-slot]'), boxEl = e.target.closest('[data-box]');
    if (partySel != null) { const at = partyAt(partySel);
      if (slot && !(pid && +pid.dataset.pid === partySel)) return act(partySel, ['slot', +slot.dataset.slot]);
      if (boxEl && !pid && at && at[0] === 'slot') return act(partySel, ['box']);
      if (pid && +pid.dataset.pid !== partySel && at) { const tAt = partyAt(+pid.dataset.pid); if (tAt && tAt[0] === 'box' && at[0] === 'slot') return act(+pid.dataset.pid, at); } }
    if (pid) { const id = +pid.dataset.pid; partySel = partySel === id ? null : id; sfx('click'); return openParty(); } };
  // dragging: lift a slot at once, a box tile after a short hold or a sideways move (so the box can still scroll up and down)
  root.onpointerdown = e => { const el = e.target.closest('[data-pid]'); if (!el || e.button > 0) return; d = { id: +el.dataset.pid, el, x: e.clientX, y: e.clientY, pid: e.pointerId, slot: !!el.closest('[data-slot]'), on: false, done: false, t: setTimeout(() => d && !d.on && lift(), 230) }; };
  const lift = () => { if (!d || (S.run && !d.slot)) return; d.on = true; sfx('click'); const cv = d.el.querySelector('canvas'), g = document.createElement('div'); g.className = 'pghost'; g.style.setProperty('--ec', getComputedStyle(d.el).getPropertyValue('--ec'));
    if (cv) { const c2 = document.createElement('canvas'); c2.width = cv.width; c2.height = cv.height; c2.getContext('2d').drawImage(cv, 0, 0); g.appendChild(c2); } document.body.appendChild(g); d.g = g; d.el.classList.add('plift'); root.classList.add('pdragging'); move(d.x, d.y); };
  const move = (x, y) => { if (!d || !d.g) return; d.g.style.left = x + 'px'; d.g.style.top = y + 'px'; root.querySelectorAll('.phov').forEach(h => h.classList.remove('phov')); const t = dropAt(x, y);
    if (t) { const h = t[0] === 'slot' ? root.querySelector(`[data-slot="${t[1]}"]`) : root.querySelector('[data-box]'); if (h) h.classList.add('phov'); } };
  const mv = e => { if (!d || e.pointerId !== d.pid) return; const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.on) { if (Math.hypot(dx, dy) < 8) return; if (d.slot || Math.abs(dx) > Math.abs(dy)) { clearTimeout(d.t); lift(); } else { clearTimeout(d.t); d = null; return; } }
    e.preventDefault(); move(e.clientX, e.clientY); };
  const up = e => { if (!d || e.pointerId !== d.pid) return; clearTimeout(d.t); const was = d; if (!was.on) { d = null; return; }
    was.done = true; if (was.g) was.g.remove(); root.classList.remove('pdragging'); const t = e.type === 'pointercancel' ? null : dropAt(e.clientX, e.clientY); setTimeout(() => { d = null; }, 0);
    if (!t) return openParty(); act(was.id, t); };
  const tm = e => { if (d && d.on) e.preventDefault(); };
  root.addEventListener('pointermove', mv); addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up); root.addEventListener('touchmove', tm, { passive: false });
  const stop = () => { if (document.body.contains(root)) return; removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); clearInterval(t0); const g = document.querySelector('.pghost'); if (g) g.remove(); };
  const t0 = setInterval(stop, 500); }
function openStand(k, tab = 'put') { const o = S.objs[k]; if (!o) return; o.items = o.items || {}; const room = STAND_N - standN(o), pay = id => Math.round(itemSell(id) * STAND_PAY);
  const rows = tab === 'put' ? Object.keys(S.bag).filter(id => S.bag[id] > 0 && standOk(id)).map(id => ({ k: id, icon: itemIcon(id), name: itemName(id), sub: `${pay(id)}g each on the stand (${itemSell(id)}g in the bin) · you have ${S.bag[id]}`, max: Math.min(S.bag[id], room), why: 'The stand is full', verb: 'Put out', cost: n => `${(n * pay(id)).toLocaleString()}g tomorrow morning`,
      act: n => { n = Math.min(n, invCount(id), STAND_N - standN(o)); if (!n) return false; invRemove(id, n); o.items[id] = (o.items[id] || 0) + n; sfx('coin'); save(); return true; } }))
    : Object.entries(o.items).filter(([, n]) => n > 0).map(([id, n]) => ({ k: id, icon: itemIcon(id), name: itemName(id), sub: `${n} on the stand · ${pay(id)}g each`, max: Math.min(n, roomFor(id)), why: 'Your inventory is full', verb: 'Take back', cost: n2 => `${n2} back to your inventory`,
      act: n2 => { n2 = Math.min(n2, o.items[id] || 0); if (!n2) return false; o.items[id] -= n2; if (!o.items[id]) delete o.items[id]; addItem(id, n2); save(); return true; } }));
  pickMenu({ id: 'stand', title: 'Farm stand', intro: `${standN(o)} of ${STAND_N} spaces taken. Everything on the stand sells tomorrow morning for a quarter more than the shipping bin pays.`, redraw: () => openStand(k, tab),
    tabs: [['put', 'Put out'], ['take', 'On the stand']], tab, onTab: t => openStand(k, t), rows, empty: tab === 'put' ? 'Nothing you carry sells at the stand: crops, dishes and farm goods do.' : 'The stand is empty.' }); }
function openBin() {   // a pick menu since 8 Dec 2026: put in as many as you like
  const shipVal = Object.entries(S.ship).reduce((t, [id, n]) => t + itemSell(id) * n, 0);
  const ids = Object.keys(S.bag).filter(id => S.bag[id] > 0 && itemSell(id) > 0 && !sockOf(id));   /* a weapon with a Runestone set stays out (found weapons sell since 8 Dec 2026) */
  pickMenu({ id: 'bin', title: 'Shipping bin', intro: "Tap an item to choose how many go in. You're paid the next morning.", redraw: openBin, empty: 'Nothing in your inventory sells.',
    rows: ids.map(id => ({ k: id, icon: itemIcon(id), name: itemName(id), sub: `${itemSell(id)}g each · you have ${S.bag[id]}`, max: S.bag[id], verb: 'Ship', cost: n => `${(n * itemSell(id)).toLocaleString()}g tomorrow morning`,
      act: n => { n = Math.min(n, invCount(id)); if (!n) return false; invRemove(id, n); S.ship[id] = (S.ship[id] || 0) + n; questEv('ship'); sfx('coin'); return true; } })),
    foot: `<p class="pkfoot"><b>In the bin:</b> ${Object.entries(S.ship).map(([id, n]) => `${itemName(id)} ×${n}`).join(', ') || 'nothing'}${shipVal ? ` (${shipVal.toLocaleString()}g tomorrow)` : ''}</p>` });
}
function openShop() {   // a pick menu since 8 Dec 2026: buy as many packets as you like
  pickMenu({ id: 'seeds', title: 'Seeds', intro: `You have ${S.gold.toLocaleString()}g. Everything grows all year round.`, redraw: openShop,
    rows: Object.entries(CROPS).filter(([, d]) => !d.rare && !d.shop).map(([c, d]) => { const id = 'seed_' + c, max = Math.min(99, Math.floor(S.gold / d.seed), roomFor(id));   /* rare crops are never sold: their seeds come from expeditions */
      return { k: c, icon: 'i_s_' + c, name: `${d.name} seeds`, sub: `Ready in ${d.days} days · sells for ${d.sell}g${invCount(id) ? ` · you have ${invCount(id)}` : ''}`, tag: `${d.seed}g`, max,
        why: S.gold < d.seed ? `Needs ${d.seed}g` : 'Your inventory is full', verb: 'Buy', cost: n => `${(n * d.seed).toLocaleString()}g`,
        act: n => { if (S.gold < n * d.seed) return false; S.gold -= n * d.seed; addItem(id, n); sfx('coin'); return true; } }; }) });
}
// Iris's herb seeds (10 Dec 2026, the economy check): Medicinal Herb as a farm crop, so the clinic and her requests don't wait on runs
function openIrisSeeds() { const c = 'herb', d = CROPS[c], id = 'seed_' + c, max = Math.min(99, Math.floor(S.gold / d.seed), roomFor(id));
  pickMenu({ id: 'iris_seeds', title: 'Herb seeds', intro: `You have ${S.gold.toLocaleString()}g. "They're not fussy. Dug soil, a drop of water, and four days."`, redraw: openIrisSeeds,
    rows: [{ k: c, icon: 'i_s_' + c, name: `${d.name} seeds`, sub: `Ready in ${d.days} days${invCount(id) ? ` · you have ${invCount(id)}` : ''}`, tag: `${d.seed}g`, max,
      why: S.gold < d.seed ? `Needs ${d.seed}g` : 'Your inventory is full', verb: 'Buy', cost: n => `${(n * d.seed).toLocaleString()}g`,
      act: n => { if (S.gold < n * d.seed) return false; S.gold -= n * d.seed; addItem(id, n); sfx('coin'); return true; } }] });
}
// ---------- the backpack: the satchel flies out of its button and opens, then the inventory grows out of it ----------
const BAG_TABS = [['all', 'All', 'ui_ic_all'], ['equip', 'Gear and tools', 'ui_ic_equip'], ['items', 'Items', 'ui_ic_items'], ['mats', 'Materials', 'ui_ic_mats'], ['food', 'Food', 'ui_ic_food']];
const MAT_IDS = new Set(['ironbark_log', 'wood', 'stone', 'fiber', 'hay', 'grain', 'coal', 'crystal', 'copper_ore', 'iron_ore', 'gold_ore', 'copper_bar', 'iron_bar', 'gold_bar', 'wool', 'yarn', 'cloth', 'feather', 'fertiliser', 'wild_feather', 'pine_cone', 'acorn', 'amber', 'sea_shell', 'holly', 'daffodil', 'dandelion', 'snowdrop', 'seaweed', 'old_boot']);
const itemTab = id => { const t = ITEMS[id]; if (t.weapon || t.armour || t.tool) return 'equip'; if (MAT_IDS.has(id)) return 'mats'; if (t.eat || t.mfood || t.mxp || CROPS[id] || FISH[id] || /milk|egg|cheese|butter|mayonnaise|honey|preserved_/.test(id)) return 'food'; return 'items'; };
const rarity = id => RELICS[id] ? 'legend' : FOUND[id] ? FOUND[id].r : /^bw_|bramble_crown|_medal$|champion_horns|laurel_wreath|swiftstep_boots|rootwood_crest/.test(id) || KEEP_W[id] || id === 'hollis_coat' ? 'epic' : id === 'brambleheart' ? 'legend' : /golden|^gold_|glowfin|treasure/.test(id) ? 'legend' : /crystal|ember_staff|ember_amulet|amber|lucky_charm/.test(id) ? 'epic' : /iron|chanterelle|silver/.test(id) ? 'rare' : /copper|leather|bark|stone_helm|wool_cloak|leaf_ring|flower_crown/.test(id) ? 'uncommon' : '';
const EQ_SLOTS = [['head', 'Head'], ['body', 'Body'], ['legs', 'Legs'], ['feet', 'Feet'], ['hand', 'Shield'], ['charm', 'Necklace'], ['ring1', 'Ring I'], ['ring2', 'Ring II']];
// which slot a piece of gear goes in. Rings (slot 'ring') go on Ring I or Ring II: the one asked for, else the first that's free.
const wearSlot = (id, want) => { const sl = ARMOUR[id].slot; if (sl !== 'ring') return sl; if (want === 'ring1' || want === 'ring2') return want; return !S.equip.ring1 ? 'ring1' : !S.equip.ring2 ? 'ring2' : 'ring1'; };
const bagOpen = () => $('inv').classList.contains('show');
const cssUrl = k => `url(${ASSETS[k]})`;
// ---------- cream-and-timber menus (art/ui_kit/menu_kit.png): one frame, popped out of the button that opened it ----------
let KM = null;
const kmOpen = () => $('km').classList.contains('show');
function kitMenu(o) {   // o: { btn, icon, title, size(tall) -> [w, h] in art pixels, render(tall) -> html, click(el, e) }
  if (modalOpen() || bagOpen() || kmOpen()) return;
  const km = $('km'), pan = $('kpan'); KM = o;
  const lay = () => { const tall = innerWidth < innerHeight * 1.15, [nw, nh] = o.size(tall);
    const k = Math.max(1.5, Math.min(4, Math.floor(Math.min(innerWidth * .97 / nw, innerHeight * .94 / nh) * 2) / 2));
    o.tall = tall; o.k = k; km.style.setProperty('--k', k); km.style.setProperty('--hi', 50 * Math.max(1, Math.round(k / 2)) + 'px'); pan.classList.toggle('tall', tall); };
  o.draw = () => { pan.innerHTML = `<div class="kh"><div class="kplq">${o.title()}</div><button class="kx" data-act="close" title="Close"></button></div>${o.render(o.tall)}`; };
  o.close = () => { if (o.busy) return; o.busy = true; removeEventListener('resize', o.rs); const d = o.delta();
    pan.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: `translate(calc(-50% + ${d[0]}px),calc(-50% + ${d[1]}px)) scale(.1)`, opacity: 0 }], { duration: 200, easing: 'ease-in', fill: 'forwards' });
    km.classList.remove('dim'); setTimeout(() => { km.classList.remove('show'); pan.innerHTML = ''; KM = null; ui(); }, 200); };
  o.delta = () => { const b = $(o.btn).getBoundingClientRect(); return [b.left + b.width / 2 - innerWidth / 2, b.top + b.height / 2 - innerHeight / 2]; };
  o.rs = () => { lay(); o.draw(); }; addEventListener('resize', o.rs);
  pan.onclick = e => { if (o.busy) return; const el = e.target.closest('[data-act],[data-k]'); if (!el) return; if (el.dataset.act === 'close') return o.close(); o.click(el, e); };
  km.onpointerdown = e => { if (e.target === km) o.close(); };
  lay(); o.draw(); km.classList.add('show'); o.busy = true; const d = o.delta();
  pan.animate([{ transform: `translate(calc(-50% + ${d[0]}px),calc(-50% + ${d[1]}px)) scale(.1)`, opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }], { duration: 280, easing: 'cubic-bezier(.2,1.3,.4,1)', fill: 'forwards' });
  requestAnimationFrame(() => km.classList.add('dim')); setTimeout(() => { o.busy = false; }, 280);
  window._closeKM = () => { o.busy = false; o.close(); };
}
const kBar = (cls, v, max, label) => `<div class="kbar ${cls}"><i style="width:${Math.max(0, Math.min(100, v / max * 100))}%"></i><span>${label}</span></div>`;
const kStars = (n, of) => `<span class="stars">${Array.from({ length: of }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
const kSlot = (id, attrs = '', bg = '', n = 0) => `<div class="ks" ${attrs} style="--s:${cssUrl(bg || (id && rarity(id) ? 'ui_slot_' + rarity(id) : 'ui_slot'))}">${id ? `<img src="${ASSETS[ITEMS[id].icon]}">${n > 1 ? `<b>${n}</b>` : ''}` : ''}</div>`;
// a picture of something on a canvas, scaled up by whole pixels and turned into an <img>
function kPic(draw, w, h, scale) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; draw(g);
  const d = g.getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return ''; const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
  return `<img class="who" src="${(() => { const o = document.createElement('canvas'); o.width = cw; o.height = ch; o.getContext('2d').drawImage(c, x0, y0, cw, ch, 0, 0, cw, ch); return o.toDataURL(); })()}" style="width:calc(${cw * scale}*var(--u));height:calc(${ch * scale}*var(--u))">`; }
function heroPic(scl = 3) {   // the farmer facing you, wearing what you wear
  const sc = scene; if (!sc || !sc.textures.exists('farmer')) return '';
  const fr = +sc.anims.get('f_idle_down').frames[0].textureFrame, a = (GEAR.farmer || [])[fr];
  const fd = (g, k, f, x, y) => { if (!k) return; if (!sc.textures.exists(k)) { armourLoad(k); return; } const F = sc.textures.getFrame(k, f); if (!F) return; g.drawImage(F.source.image, F.cutX, F.cutY, F.cutWidth, F.cutHeight, x, y, F.cutWidth, F.cutHeight); };
  return kPic(g => { fd(g, 'farmer', fr, 8, 8); for (const sl of ['legs', 'feet', 'body']) if (S.equip[sl]) fd(g, wearKey(S.equip[sl], 'farmer'), fr, 8, 8);
    if (a) { const [ax, ay, d] = a, so = [6, 18, 25, 26]; if (S.equip.hand) fd(g, wearKey(S.equip.hand, d), '__BASE', 8 + ax + so[0] - so[2], 8 + ay + so[1] - so[3]); fd(g, wearKey(S.equip.head, d) || `hg_hair_${d}`, '__BASE', 8 + ax - 16, 8 + ay - 14); } }, 64, 80, scl);
}
// The bed with you asleep in it (the developer, 4 Dec 2026: "We need to actually be in the bed"): your own head as you look now (your hair, or
// the hat you wear), facing up on the left pillow with the eyes shut, and the quilt drawn back over your chin. Made from the game's own
// pictures each time it is asked for; returns the plain bed if anything is missing.
function sleeperBed(sc) {
  const key = 'fu_f_bed_asleep'; if (!sc.textures.exists('fu_f_bed') || !sc.textures.exists('farmer') || !sc.anims.exists('f_idle_down')) return 'fu_f_bed';
  const fr = +sc.anims.get('f_idle_down').frames[0].textureFrame, a = (GEAR.farmer || [])[fr], c = document.createElement('canvas'); c.width = 64; c.height = 80; const g = c.getContext('2d');
  const fd = (k, f, x, y) => { if (!k) return; if (!sc.textures.exists(k)) { armourLoad(k); return; } const F = sc.textures.getFrame(k, f); if (F) g.drawImage(F.source.image, F.cutX, F.cutY, F.cutWidth, F.cutHeight, x, y, F.cutWidth, F.cutHeight); };
  fd('farmer', fr, 8, 8); if (a) fd(wearKey(S.equip.head, a[2]) || `hg_hair_${a[2]}`, '__BASE', 8 + a[0] - 16, 8 + a[1] - 14);
  const im = g.getImageData(0, 0, 64, 80), d = im.data, A = (x, y) => d[(y * 64 + x) * 4 + 3], HEAD = 13; let top = -1;
  for (let y = 0; y < 80 && top < 0; y++) for (let x = 0; x < 64; x++) if (A(x, y)) { top = y; break; }
  if (top < 0) return 'fu_f_bed'; let x0 = 64, x1 = -1; for (let y = top; y < top + HEAD; y++) for (let x = 0; x < 64; x++) if (A(x, y)) { if (x < x0) x0 = x; if (x > x1) x1 = x; }
  /* shut the eyes: an eye is a dark pixel with skin on both sides; where one sits on another, the upper becomes skin, leaving a closed line */
  const P = (x, y) => { const o = (y * 64 + x) * 4; return [d[o], d[o + 1], d[o + 2], d[o + 3]]; }, lum = q => q[0] * .3 + q[1] * .59 + q[2] * .11, skin = q => q[3] && q[0] > 170 && q[0] > q[2] + 25 && lum(q) > 140, eye = (x, y) => { const q = P(x, y); return q[3] && lum(q) < 110 && (skin(P(x - 1, y)) || skin(P(x - 2, y))) && (skin(P(x + 1, y)) || skin(P(x + 2, y))); };
  const shut = []; for (let y = top + 4; y < top + HEAD; y++) for (let x = x0 + 1; x < x1; x++) if (eye(x, y) && eye(x, y + 1)) shut.push([x, y]);
  for (const [x, y] of shut) { const s = skin(P(x - 1, y)) ? P(x - 1, y) : skin(P(x + 1, y)) ? P(x + 1, y) : P(x - 2, y), o = (y * 64 + x) * 4; d[o] = s[0]; d[o + 1] = s[1]; d[o + 2] = s[2]; }
  g.putImageData(im, 0, 0);
  const B = sc.textures.getFrame('fu_f_bed', '__BASE'), bw = B.cutWidth, bh = B.cutHeight, o = document.createElement('canvas'); o.width = bw; o.height = bh; const b = o.getContext('2d');
  const bed = () => b.drawImage(B.source.image, B.cutX, B.cutY, bw, bh, 0, 0, bw, bh); bed(); const bd = b.getImageData(0, 0, bw, bh).data; let t0 = 0; while (t0 < bh && !Array.from({ length: bw }, (_, x) => bd[(t0 * bw + x) * 4 + 3]).some(Boolean)) t0++;
  const hw = x1 - x0 + 1, FOLD = t0 + 12; b.drawImage(c, x0, top, hw, HEAD, Math.round(bw * .33 - hw / 2), t0, hw, HEAD);
  b.save(); b.beginPath(); b.rect(0, FOLD, bw, bh - FOLD); b.clip(); b.clearRect(0, FOLD, bw, bh - FOLD); bed(); b.restore();   /* the quilt, back over the chin */
  const ct = sc.textures.exists(key) ? sc.textures.get(key) : sc.textures.createCanvas(key, bw, bh);   /* drawn into the same picture each time: something may be showing it */
  ct.context.clearRect(0, 0, bw, bh); ct.context.drawImage(o, 0, 0); ct.refresh(); return key;
}
// a menu portrait (art/fablemon/portraits, 96px) if the creature has one, at a whole number of screen pixels per art pixel
// Hollis's bag opens (art/opening/hollis_bag_sheet.png: 4x2 frames of 96px), shown large at a whole number of screen
// pixels per art pixel: it wriggles, eyes look out, the flap opens and the three starters pop up. Tap to skip.
function bagAnim(done) {
  /* art/opening/hollis_satchel_sheet.png: 6 frames a row of 128 px, cut from the developer's three satchel sheets by tools/art/cut_satchel.py
     (0 at rest, 1-4 rattling, 7 flap lifting, 8 eyes in the dark, 18 the same with the eyes shut, 9 open and empty, 10-11 the three pop up,
     12-17 their reactions). Drawn on a 128 px canvas in whole art pixels; the shake and the hops are added here. Tap to skip. */
  const C = 128, dpr = window.devicePixelRatio || 1, k = Math.max(2, Math.floor(Math.min(innerWidth * .94, innerHeight * .62) * dpr / C)), px = C * k / dpr;
  const o = document.createElement('div'); o.id = 'bagfx';
  o.style.cssText = 'position:fixed;inset:0;z-index:40;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:rgba(24,30,28,.82);opacity:0;transition:opacity .3s';
  o.innerHTML = `<canvas width="${C}" height="${C}" style="width:${px}px;height:${px}px;image-rendering:pixelated"></canvas><div id="bagfxT" style="font:700 17px/1.3 Fable,Georgia,serif;color:#FCE7A8;text-shadow:0 2px 0 #3A3A50;min-height:24px;text-align:center;padding:0 16px"></div>`;
  document.body.appendChild(o); requestAnimationFrame(() => o.style.opacity = 1);
  const cv = o.firstChild, c = cv.getContext('2d'), Tx = o.lastChild, bag = new Image(); c.imageSmoothingEnabled = false; bag.src = ASSETS.bag_anim;
  /* the timeline: [frame, how long, words, shake, hop] */
  const tl = [[0, 650, "Something stirs inside...", 0, 0], [1, 110, undefined, 0, 0], [2, 110, undefined, 0, 0], [1, 110, undefined, 0, 0], [2, 110, undefined, 0, 0], [4, 140, undefined, 0, 0], [0, 380, undefined, 0, 0], [3, 180, undefined, 0, 3], [4, 130, undefined, 0, 0], [0, 300, undefined, 0, 0], [1, 90, undefined, 0, 0], [2, 90, undefined, 0, 0], [1, 90, undefined, 0, 0], [2, 90, undefined, 0, 0], [0, 260, undefined, 0, 0], [7, 180, undefined, 0, 2], [8, 620, "Curious little eyes peek through the opening.", 0, 0], [18, 90, undefined, 0, 0], [8, 420, undefined, 0, 0], [18, 90, undefined, 0, 0], [8, 260, undefined, 0, 0], [9, 220, "", 0, 0], [10, 140, undefined, 0, 3], [11, 260, "Flickit, Knellum and Skimble!", 0, 0], [12, 300, undefined, 0, 0], [13, 300, undefined, 0, 2], [14, 320, undefined, 0, 0], [15, 300, undefined, 1, 0], [16, 320, undefined, 0, 2], [17, 340, undefined, 0, 0], [12, 280, undefined, 0, 0], [13, 280, undefined, 0, 2], [14, 300, undefined, 0, 0], [17, 700, undefined, 0, 0]];
  let acc = 0; for (const s of tl) { s.at = acc; acc += s[1]; } const END = acc;
  let t0 = 0, over = false, raf = 0, said = -1, i = 0;
  const end = () => { if (over) return; over = true; cancelAnimationFrame(raf); o.style.opacity = 0; setTimeout(() => { o.remove(); done(); }, 300); };
  const draw = now => { if (over) return; if (!t0) t0 = now; const t = now - t0; if (t >= END) return end();
    while (i < tl.length - 1 && t >= tl[i + 1].at) i++;
    for (let n = said + 1; n <= i; n++) if (tl[n][2] !== undefined) Tx.textContent = tl[n][2]; said = i;
    const s = tl[i], u = t - s.at, f = s[0], ox = s[3] ? (Math.floor(u / 75) % 2 ? 1 : -1) : 0, oy = s[4] && u < 240 ? -Math.round(Math.sin(u / 240 * Math.PI) * s[4]) : 0;
    c.clearRect(0, 0, C, C); c.drawImage(bag, (f % 6) * C, Math.floor(f / 6) * C, C, C, ox, oy, C, C);
    raf = requestAnimationFrame(draw); };
  o.addEventListener('pointerdown', e => { e.preventDefault(); if (t0 && performance.now() - t0 > 900) end(); });
  (bag.decode ? bag.decode().catch(() => {}) : Promise.resolve()).then(() => { raf = requestAnimationFrame(draw); });
}
function monPortrait(sp, cssH) { const src = ASSETS['pt_' + sp]; if (!src) return ''; const dpr = window.devicePixelRatio || 1, k = Math.max(1, Math.floor(cssH * 1.12 * dpr / 96)), h = 96 * k / dpr;
  return `<img class="mport" src="${src}" alt="" style="image-rendering:pixelated;width:${h}px;height:${h}px;max-width:none">`; }
function monPic(sp, maxH) {   // the Fablemon's portrait, or its front-facing walk frame
  if (ASSETS['pt_' + sp]) return monPortrait(sp, 92);
  const sc = scene, k = monTex(sp); if (!sc || !sc.textures.exists(k)) return ''; const c = SPECIES[sp].cell, src = sc.textures.get(k).getSourceImage();
  let html = kPic(g => g.drawImage(src, c, 0, c, c, 0, 0, c, c), c, c, 1); const m = html.match(/height:calc\((\d+)\*/); const h = m ? +m[1] : c, s = Math.max(1, Math.min(3, Math.floor(maxH / h)));
  return html.replace(/calc\((\d+)\*var\(--u\)\)/g, (_, n) => `calc(${n * s}*var(--u))`);
}
// ---- You: gear around your portrait, level and stats ----
// ---- Fablemon: portrait on its stone, level, stats with what the next point would make them, and its farm job ----
// ---- Crafting: categories, what you can make in that category, and the details of the one you picked ----
let craftTab = 0, craftPick = -1;
// ---------- the valley map: drawn from the world itself, 3 pixels a tile, in the backpack frame; drag to look around ----------
let mapZoom = 2;
function drawValley() {
  const P = 3, c = document.createElement('canvas'); c.width = W * P; c.height = H * P; const g = c.getContext('2d');
  const px = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); }, box = (tx, ty, w, h, col) => { g.fillStyle = col; g.fillRect(tx * P, ty * P, w * P, h * P); };
  const isW = (x, y) => x >= 0 && y >= 0 && x < W && y < H && ter[y][x] === 2;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const t = ter[y][x], X = x * P, Y = y * P, k = x + ',' + y;
    if (t === 2) { box(x, y, 1, 1, '#3CA3B2'); if ((x * 7 + y * 3) % 9 === 0) px(X + 1, Y + 1, '#5BC9D2');
      for (const [dx, dy, ex, ey, w, h] of [[0, -1, 0, 0, P, 1], [0, 1, 0, P - 1, P, 1], [-1, 0, 0, 0, 1, P], [1, 0, P - 1, 0, 1, P]]) if (!isW(x + dx, y + dy)) { g.fillStyle = '#34555D'; g.fillRect(X + ex, Y + ey, w, h); } continue; }
    if (t === 1 || S.paths[k]) { box(x, y, 1, 1, '#E6AE55'); if ((x + y * 5) % 7 === 0) px(X + 1, Y + 2, '#CA8854'); }
    else { box(x, y, 1, 1, ((x >> 1) + (y >> 1)) % 2 ? '#53A65D' : '#4FA05A'); if ((x * 13 + y * 7) % 11 === 0) px(X + 1, Y + 1, '#479757'); }
    const s = S.soil[k]; if (s) { box(x, y, 1, 1, s.w ? '#6B4B30' : '#7B5B3A'); if (s.c) px(X + 1, Y + 1, '#9BC246'); }
  }
  const tree = (x, y) => { const X = x * P - 1, Y = y * P - 2; g.fillStyle = '#1A5249'; g.fillRect(X, Y + 1, 5, 4); g.fillRect(X + 1, Y, 3, 6); g.fillStyle = '#268B49'; g.fillRect(X + 1, Y + 1, 3, 3); px(X + 1, Y + 1, '#49A92F'); };
  for (const d of DEB) { if (d.gone || (S.cleared && S.cleared[d.x + ',' + d.y])) continue; const X = d.x * P, Y = d.y * P;
    if (DEBRIS[d.k].tree) tree(d.x, d.y);
    else if (/rock|pebble|boulder/.test(d.k)) { g.fillStyle = '#716467'; g.fillRect(X + (d.k === 'boulder' ? 0 : 1), Y + 1, d.k === 'boulder' ? 3 : 2, 2); px(X + 1, Y + 1, '#B69C85'); }
    else if (d.k === 'bush') { g.fillStyle = '#268B49'; g.fillRect(X, Y + 1, 3, 2); }
    else if (d.k === 'stump') { g.fillStyle = '#6B5052'; g.fillRect(X + 1, Y + 1, 2, 2); }
    else px(X + 1, Y + 1, '#37854E'); }
  for (const [x, y] of BORDER) tree(x, y);
  for (const k of Object.keys(S.objs || {})) { const [x, y] = k.split(',').map(Number); g.fillStyle = '#A85F46'; g.fillRect(x * P, y * P, 2, 2); }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (fenceAt(x, y)) { g.fillStyle = '#B5754D'; g.fillRect(x * P, y * P + 1, P, 1); }
  // buildings: a roof and a front wall
  const house = (x, y, w, h, roof, wall) => { box(x, y, w, h, '#3A3A50'); g.fillStyle = roof; g.fillRect(x * P + 1, y * P + 1, w * P - 2, Math.ceil(h * .55) * P); g.fillStyle = wall; g.fillRect(x * P + 1, (y + Math.ceil(h * .55)) * P + 1, w * P - 2, (h - Math.ceil(h * .55)) * P - 2); };
  house(HOUSE.x, HOUSE.y + 1, 8, 9, '#A14F44', '#DAA463');
  for (const k of Object.keys(SITES)) if (S[k] && S[k].built) { const st = SITES[k]; house(st.solid[0], st.solid[1] - 2, st.solid[2], st.solid[3] + 2, '#943C3F', '#C18452'); }
  box(BIN.x, BIN.y, 2, 1, '#6B5052'); box(WELL.x, WELL.y + 1, 3, 1, '#978072'); 
  // the plaza stones and the Rootgate
  for (const [x, y, k] of RUINS) box(x, y, k === 'o_wall' ? 4 : 1, 1, '#978072');
  { const R = ROOTGATE, cx = (R.x + R.w / 2) * P, cy = (R.y + 3) * P;
    for (const [r, col] of [[15, '#1A5249'], [13, '#17704B'], [10, '#268B49']]) { g.fillStyle = col; g.beginPath(); for (let a = 0; a < 16; a++) { const an = a / 16 * Math.PI * 2, rr = r + (a % 2 ? 1 : -1); g.lineTo(Math.round(cx + Math.cos(an) * rr * 1.2), Math.round(cy + Math.sin(an) * rr)); } g.fill(); }
    px(Math.round(cx - 6), Math.round(cy - 5), '#64B63B'); px(Math.round(cx + 5), Math.round(cy - 3), '#7FE0C8'); px(Math.round(cx - 3), Math.round(cy + 4), '#7FE0C8');
    g.fillStyle = '#6B5052'; g.fillRect(R.door[0] * P - 3, (R.y + 5) * P, 9, (R.h - 5) * P); g.fillStyle = '#1F2A34'; g.fillRect(R.door[0] * P - 1, (R.y + 6) * P, 5, (R.h - 6) * P); px(R.door[0] * P + 1, (R.y + 7) * P, '#7FE0C8'); }
  // the town's buildings (and any being built), from where they were placed
  for (const [id, r] of Object.entries(S.res || {})) { const B = r && r.x != null && TOWN_B[r.b]; if (!B) continue; const built = r.state === 'resident';
    house(r.x, r.y - 2, B.w, B.h + 2, built ? (B.mapRoof || '#5C4A44') : '#978072', built ? (B.mapWall || '#B5754D') : '#C3AC90'); g.fillStyle = '#3A3A50'; g.fillRect((r.x + B.door) * P, (r.y + B.h - 1) * P, P, P); }
  // the town ground: a dashed gold edge
  g.fillStyle = 'rgba(242,178,43,.9)';
  for (let x = TOWN.x0 * P; x < TOWN.x1 * P; x += 6) { g.fillRect(x, TOWN.y0 * P, 3, 1); g.fillRect(x, TOWN.y1 * P, 3, 1); }
  for (let y = TOWN.y0 * P; y < TOWN.y1 * P; y += 6) { g.fillRect(TOWN.x0 * P, y, 1, 3); g.fillRect(TOWN.x1 * P, y, 1, 3); }
  return c.toDataURL();
}
// ---------- the opening quests: Hollis (and later Bram) walk you through your first trip and your first loop ----------
// the opening quests (4 Dec 2026): 'weapon' before your first trip through the Rootgate, 'loop' once you're home with Bram,
// until you've rescued, built, smelted and crafted: the whole first loop. Progress lives in S.quest {i, n, shown, gift}.
const GUIDE_WAIT = [DOOR.x + 2.5, O.y + 18.6];   /* on the road east of your house's path, where Hollis waits while you make a weapon */
const QUESTS = {   /* the revised opening (5 Dec 2026). A step may have: title (the quest's name in the box), pre ([who, lines]: the last step's closing words,
   said first), card ([title, lines]: a tutorial panel after the talk), reunion (the welcome home at the Rootgate). Five loop steps, as before, so saves part-way through still fit. */
  weapon: [{ name: 'A weapon of your own', title: 'Into the Unknown', who: 'Hollis', gift: { wood: 11 }, goals: [['clear_axe', 1, 'Gather wood using your axe'], ['craft_weapon', 1, 'Craft your first weapon'], ['hold_weapon', 1, 'Equip your weapon: tap it on your hotbar']],
    talk: [["{think}Although, before we go charging into mysterious forests, there's one rather important thing.", "{idea}You need a weapon!", "{laugh}Take it from someone who has just attempted to outrun a wolf in gardening boots."],
      ["{happy}Here, I've got some spare timber. Gather a little more, and you should be able to make something sturdy.", "{idea}I'll wait by the path. No rush!", "{think}Well... perhaps a little rush. There is someone in need of rescuing."]],
    card: ['Crafting', ['Open your journal (the book, top right) and select <b>Crafting</b> to view available recipes.', 'A wooden sword will do nicely for now.']] }],
  loop: [
    { name: 'Home with Bram', title: 'A Familiar Face', who: 'Hollis', reunion: 1, goals: [['talk_bram', 1, "Talk to Bram at Hollis's camp, down the road"]],
      talk: [["{happy}Bram's waiting at my camp down the road. Go and say hello!"]] },
    { name: 'Place the forge', title: 'The Old Forge', who: 'Bram', gift: { forge: 1, copper_ore: 3 }, goals: [['place_forge', 1, 'Place the forge on suitable open ground']],
      talk: [["{happy}There you are! My favourite rescuer.", "{think}I've had a look around. Not much left of my old workshop, is there?", "{laugh}At least nobody can complain about the state of my floors anymore."],
        ["{happy}Still, a blacksmith's a blacksmith, whether he's got four walls or none.", "{idea}I salvaged my old forge from the ruins. It's a little battered, but there's plenty of life left in it.", "{happy}Take it. Consider it a thank-you for getting me out of that cage."],
        ["{idea}I'll throw in a bit of copper ore, too. Let's see if we can make a proper weapon out of it."]],
      card: ['Placing things', ['Tap the forge on your hotbar to hold it, face open ground and press the button to put it down.', 'Near your house is handy.']] },
    { name: 'Light the forge', title: 'The Old Forge', who: 'Bram', goals: [['smelt', 1, 'Load copper ore into the forge']],
      talk: [["{happy}Perfect spot. Now feed her that copper ore."]],
      card: ['Smelting', ['Three copper ore can be smelted into one copper bar.', 'Face the forge with the ore in your inventory and press the button to begin smelting.']] },
    { name: 'Get the farm started', title: 'A Little Green Again', who: 'Hollis', goals: [['dig', 1, 'Prepare soil using your hoe'], ['plant', 1, 'Plant seeds'], ['water', 1, 'Water your crops']],
      pre: ['Bram', ["{happy}Ah, the sound of a working forge!", "{think}Give it a couple of hours. Good metal takes patience."]],
      talk: [["{happy}Would you listen to that? Hammering, smelting, people wandering about...", "{laugh}The valley's practically bustling already!"],
        ["{think}While Bram's busy with his favourite lump of metal, how about we get your farm started?", "{happy}This land might look a little wild, but the soil here has always been wonderful."],
        ["{idea}Grow yourself some crops, and you'll have food for your adventures and something to sell when you're short on gold.", "{happy}And your Bloombeast can help around the farm, too!", "{laugh}Some of them are considerably better gardeners than I am. Though that isn't saying much."],
        ["{idea}Let's start with something simple. A few seeds, a little water and some patience."]],
      card: ['Farming', ['Dig soil with your <b>hoe</b>, plant seeds in it and water them with your <b>watering can</b>.', 'Crops grow a stage each night when they have been watered.', 'Harvested crops can be eaten, cooked, used in crafting or sold through the shipping bin by your house.']] },
    { name: 'Your first metal weapon', title: 'Real Gear', who: 'Bram', goals: [['bar', 1, 'Collect the copper bar from the forge'], ['craft_copper', 1, 'Craft a copper dagger or spear (journal, Crafting)']],
      pre: ['Hollis', ["{happy}There we are!", "{think}Funny how a few little seeds can make a place feel like home again.", "{laugh}Just remember to water them. They tend to get rather dramatic when you forget."]],
      talk: [["{happy}Your copper should be about ready!", "{idea}Take it out of the forge. With a bit of timber for the handle, you can make something that'll serve you well."],
        ["{think}A dagger if you like getting in close. A spear if you'd rather keep things at arm's length.", "{laugh}Personally, I prefer a good hammer. Solves most problems."]] },
  ] };
const QUEST_TITLE = { weapon: 'Before the Rootgate', loop: 'Home with Bram' };
const questDone = ([k, n]) => ((S.quest && S.quest.n[k]) || 0) >= n;
function questEv(k, v) {
  const Q = QUESTS[S.intro]; if (!Q || !S.quest) return; const L = Q[S.quest.i]; if (!L) return;
  // 'check' (when a step begins): goals you've already done some other way count straight away, so doing things out of order never leaves you stuck
  if (k === 'check') { const has = f => S.inv.some(q => q && ITEMS[q.id] && f(q.id)), forges = Object.values(S.objs || {}).filter(o => o && o.t === 'forge');
    const copperMade = id => RECIPES.some(r => r.out === id && r.need.copper_bar);
    const pre = { craft_weapon: has(id => WEAPONS[id]), place_forge: forges.length > 0, smelt: forges.some(o => o.out) || has(id => id === 'copper_bar' || copperMade(id)), bar: has(id => id === 'copper_bar' || copperMade(id)), craft_copper: has(copperMade) };
    for (const g of L.goals) if (pre[g[0]] && !questDone(g)) S.quest.n[g[0]] = g[1]; }
  const keys = k === 'check' ? [] : k === 'clear' ? ['clear_' + v] : k === 'craft' ? [WEAPONS[v] ? 'craft_weapon' : null, RECIPES.some(r => r.out === v && r.need.copper_bar) ? 'craft_copper' : null]
    : k === 'place' ? [v === 'forge' ? 'place_forge' : null] : k === 'load' ? [v === 'forge' ? 'smelt' : null] : k === 'collect' ? [v === 'copper_bar' ? 'bar' : null] : [k];
  for (const key of keys) { const g = key && L.goals.find(x => x[0] === key); if (!g || questDone(g)) continue;
    S.quest.n[key] = (S.quest.n[key] || 0) + 1; save(); if (questDone(g)) toast('✓ ' + g[2]); }
  questUi();
  if (S.quest.shown && L.goals.every(questDone) && !S.quest.next && window.scene && scene.nextStep) { S.quest.next = 1; setTimeout(() => { if (S.quest) S.quest.next = 0; scene.nextStep && scene.nextStep(); }, 700); }
}
// The quests (6 Dec 2026, the developer's ask: "there's no quest menu, a quest from Bram just replaced my main quest"). questList() gathers
// every quest under way: the main story first (the opening's steps, then the rescues), then the side quests (Bram's Runestones, each
// villager's home, Tougher Than Timber). The box shows the one you track (S.qTrack, new field; the main story when you haven't chosen),
// and tapping it opens the quest log (openQuests), where you choose which to track.
function questList() { const out = [], Q = QUESTS[S.intro], L = Q && S.quest && Q[S.quest.i], add = (id, html, main) => html && out.push({ id, html, main: !!main });
  if (S.intro === 'wake' || (S.intro === 'start' && !S.bagDown)) add('story', `<b>An Unexpected Visitor</b><div>Shouting outside</div><small>• Investigate the noise outside</small>`, 1);
  else if (S.intro === 'start' && S.bagDown) add('story', `<b>An Unexpected Visitor</b><div>Hollis's satchel</div><small>• Investigate Hollis's satchel: face it and press the button</small>`, 1);
  else if (S.intro === 'fight') add('story', `<b>An Unexpected Visitor</b><div>Defeat the corrupted wolf</div><small>• Stay near ${S.mon.name} while it fights</small><small>• Dodge when a foe shows a !</small>`, 1);
  else if (S.intro === 'gate') add('story', S.gateTold ? `<b>A Voice Beneath the Roots</b><div>The Rootgate is awake</div><small>• Enter the Rootgate: step into the hollow at its foot</small><small>• Find the source of the mysterious voice</small>` : `<b>Into the Unknown</b><div>The Rootgate</div><small>• Follow Hollis to the Rootgate</small>`, 1);
  else if (L) add('story', `<b>${L.title || QUEST_TITLE[S.intro] + (Q.length > 1 ? ` ${S.quest.i + 1}/${Q.length}` : '')}</b><div>${L.name}</div>${L.goals.map(g => `<small class="${questDone(g) ? 'ok' : ''}">${questDone(g) ? '✓' : '•'} ${g[2]}${g[1] > 1 ? ` (${Math.min(S.quest.n[g[0]] || 0, g[1])}/${g[1]})` : ''}</small>`).join('')}`, 1);
  else add('story', vQuest() || restoreQuest() || (S.restored === 'done' ? (shQuest() || raidMain() || afterQuest()) : ''), 1);   /* shQuest: the Sunken Hollows story (src/hollows.js) */
  for (const [id, h] of vSide()) add(id, h);
  for (const [id, h] of homeQuests()) add('home_' + id, h);
  if (typeof shSide === 'function') for (const [id, h] of shSide()) add(id, h);
  if (S.runeQ === 'stone' || S.runeQ === 'socket') { const has = hasRune();
    add('rune', `<b>Power Within the Stone</b><div>Bram's Runestones</div><small class="${has ? 'ok' : ''}">${has ? '✓' : '•'} Find a Runestone (the Rootwood's Chief carries one)</small><small>• ${S.runeQ === 'socket' ? 'Set it in a weapon at Bram\'s smithy' : 'Bring it to Bram at his smithy'}</small>`); }
  if (!raidMain()) add('raid', raidQuest()); add('bounty', bountyQuest()); add('axe', axeQuest()); add('axe2', S.axeQ2 === 'need' ? `<b>Swamp Timber</b><div>Mirewillow needs an iron axe</div><small class="${hasTool('iron_axe') ? 'ok' : ''}">${hasTool('iron_axe') ? '✓' : '•'} Have Bram make you an iron axe <span style="opacity:.75">(your copper axe, 3 iron bars, 5 wood)</span></small><small>• Chop a Mirewillow</small>` : '');
  return out; }
const questTracked = (list = questList()) => S.qTrack === '-' ? null : list.find(e => e.id === S.qTrack) || list.find(e => e.main) || list[0] || null;   /* '-' = you unpinned it: the box stays empty until you pin one (journal, Quests) */
function questUi() {
  const q = $('quest'); if (!q || q.dataset.rw) return; const list = questList(), t = questTracked(list);
  if (!t) { q.style.display = 'none'; return; }
  q.style.display = 'block'; q.innerHTML = t.html + (list.length > 1 ? `<small class="qmore">${list.length - 1} more quest${list.length > 2 ? 's' : ''} · tap for all</small>` : '');
}
function openQuests() { const t = questTracked(); openJournal('quest', { sel: t ? t.id : null, btn: 'quest' }); }   /* the quest log lives in the journal now (the menu brief, 9 Dec 2026) */
function jHud(t) { if (J) { if (J.closing) return; if (J.tab === t) return J.close(); return J.go(t); } if (modalOpen()) return; openJournal(t); }
// a conversation between people: seq is a list of [who, lines] (one page each; the talk box cuts them to fit) or functions(next) for
// something that happens between the lines (someone walks, the camera looks somewhere); done when it's over
function talkSeq(sc, seq, done) { let i = 0; const go = () => { if (i >= seq.length) return done && done(); const e = seq[i++];
    if (typeof e === 'function') return e(go); sc.guideTalk([e[1]], go, e[0]); }; go(); }
// the camera looks at a spot (pixels) and calls back when it's there; camBack returns it to you
function camLook(sc, x, y, ms, then) { sc.cam.stopFollow(); sc.cam.pan(x, y, ms, 'Sine.easeInOut', true, (c, k) => { if (k === 1 && then) { const t = then; then = null; t(); } }); }
function camBack(sc, then) { camLook(sc, sc.pspr.x, sc.pspr.y - 8, 900, () => { sc.cam.startFollow(sc.pspr, true, .2, .2); if (then) then(); }); }
const PROLOGUE_NEAR = 5;   /* tiles from the smithy's door at which the end of the prologue plays */
Object.assign(Farm.prototype, {
  // scene 13: home from the first trip, Hollis is waiting at the Rootgate, and Bram steps out behind you
  reunion(done) { const p = this.p, nm = S.hero.name || 'Farmer', [dx, dy] = ROOTGATE.door, has = this.textures.exists('npc_bram');
    if (has && typeof rwAnims === 'function') rwAnims(this);
    const b = has ? this.add.sprite(dx * T + 8, (dy + 1) * T, 'npc_bram', 75).setOrigin(.5, 1).setDepth(p.y).setAlpha(0) : null, play = k => b && this.anims.exists('b_' + k) && b.play('b_' + k, true);
    const walk = (x, y, ms, then) => { if (!b) return then(); play('walk_' + (Math.abs(x - b.x) > Math.abs(y - b.y) ? (x > b.x ? 'right' : 'left') : y > b.y ? 'down' : 'up'));
      this.tweens.add({ targets: b, x, y, duration: ms, onUpdate: () => b.setDepth(b.y), onComplete: () => then && then() }); };
    talkSeq(this, [
      ['Hollis', ["{happy}You're back!", "{laugh}Oh, thank goodness. I was starting to wear a groove in the ground from all this pacing."]],
      next => { if (!b) return next(); this.tweens.add({ targets: b, alpha: 1, duration: 500 }); walk(p.x - 18, p.y + 2, 700, () => { play('idle_right'); this.time.delayedCall(300, next); }); },
      ['Hollis', ["{shock}Wait...", "{shock}Bram?"]],
      ['Bram', ["{happy}Hollis! You old troublemaker!", "{laugh}Still hanging around this tree, are you?"]],
      ['Hollis', ["{laugh}Bram Ironwood! I'd recognise that ridiculous beard anywhere!", "{happy}I can't believe it! You're really here!"]],
      ['Bram', ["{think}Of course I'm here. Where else would I be?"]],
      next => { play('idle_left'); this.time.delayedCall(500, () => { play('idle_down'); this.time.delayedCall(500, next); }); },
      ['Bram', ["{shock}Hold on.", "{worried}Where are the houses?"]],
      next => camLook(this, (TOWN.x0 + 16) * T, (TOWN.y0 + 12) * T, 1800, () => this.time.delayedCall(900, next)),   /* the overgrown town ground */
      ['Bram', ["{worried}Where is everyone?"]],
      next => camBack(this, next),
      ['Hollis', ["{tired}Bram... the Rootgate closed years ago."]],
      ['Bram', ["{shock}Years?", "{think}No. That can't be right."]],
      ['Hollis', ["{worried}We waited for all of you. For as long as we could.", "{happy}But you're here now.", "{happy}And that's something worth celebrating."]],
      ['Bram', ["{think}Aye. Suppose it is."]],
      ['Hollis', ["{laugh}Come on, old friend. I've got a kettle, a spare bedroll and several years' worth of terribly boring stories to tell you."]],
      ['Bram', ["{laugh}Some things never change."]],
      ['Hollis', [`{happy}${nm}, you've done something rather extraordinary today. Don't you forget it.`]],
    ], () => { if (b) walk(b.x, b.y + 5 * T, 1600, () => this.tweens.add({ targets: b, alpha: 0, duration: 400, onComplete: () => b.destroy() })); toast("Bram is staying at Hollis's camp.", 3000); done(); }); },
  // scenes 18 and 19: the first time you come near the finished smithy, Bram steps out, Hollis comes to see it, and the prologue ends
  // with the Rootgate and the title. Plays once (S.prologue: 'due' once the smithy is finished, then 'done'; saves that already had
  // the smithy never see it).
  prologueCheck() { if (S.prologue !== 'due' || this.scene.key !== 'farm' || this.prologueBusy || !this.guide || modalOpen() || this.resFollow) return;
    const r = resRec('bram'), B = r && TOWN_B[r.b]; if (!B || r.state !== 'resident') return;
    if (Math.hypot(this.p.tx - (r.x + B.door), this.p.ty - (r.y + B.h)) > PROLOGUE_NEAR) return;
    this.prologueBusy = 1; this.prologue(r, B); },
  prologue(r, B) { const g = this.guide, v = this.bramV, nm = S.hero.name || 'Farmer', fx = r.x + B.door, fy = r.y + B.h;
    document.body.classList.add('cine'); SND.music('prologue');
    if (v) { v.setVisible(true).setPosition((fx + 1.5) * T, (fy + 1) * T + 2).setDepth((fy + 1) * T); if (this.anims.exists('b_idle_down')) v.play('b_idle_down', true); }   /* he steps out of his door */
    const hollisIn = next => { g.x = (fx - 7) * T; g.y = (fy + 2) * T; g.spr.setPosition(g.x, g.y); this.guideWalk([[fx - 1, fy + 2]], () => { g.dir = 'up'; next(); }); };
    talkSeq(this, [
      ['Bram', ["{happy}From now on, if you need equipment, you know where to find me.", "{laugh}And if you break something, try not to tell me how. I'd rather not know."]],
      next => { toast("Bram's Blacksmith established!", 2400); this.time.delayedCall(2500, () => { toast('Blacksmith services unlocked.', 2200); hollisIn(next); }); },
      ['Hollis', ["{shock}Would you look at that!", "{happy}A proper workshop! In our valley!", "{laugh}I'd almost forgotten how lovely the smell of a blacksmith's chimney was."]],
      ['Bram', ["{think}It's smoke, Hollis."]],
      ['Hollis', ["{happy}Wonderful, nostalgic smoke!"]],
      ['Bram', ["{laugh}You're a strange man."]],
      ['Hollis', ["{laugh}And you've missed me terribly."]],
      next => { g.dir = this.dirOf(this.p.x - g.x, this.p.y - g.y, g.dir); this.time.delayedCall(700, next); },
      ['Hollis', [`{think}You know, ${nm}, I used to walk through here every morning.`, "{happy}I'd imagine the shops opening again. The paths full of people. Bloombeasts wandering about, getting under everyone's feet.", "{think}Never quite managed to make it happen."]],
      ['Hollis', ["{happy}But look at us now!", "{happy}One workshop. One familiar face. A farm with something growing in it.", "{think}Not a bad beginning, wouldn't you say?"]],
      ['Hollis', ["{worried}And if Bram survived beyond the Rootgate, perhaps others did too.", "{happy}There are extraordinary things waiting to be discovered out there. People to find, Bloombeasts to meet, and places neither of us has ever seen."]],
      ['Hollis', ["{laugh}I'd come with you, of course, but I suspect I'd spend most of the journey running in the opposite direction.", "{happy}So I'll look after things here.", "{happy}You decide what comes next. Explore, grow your farm, make some friends. There's no wrong way to build a home."]],
      ['Hollis', ["{think}The valley's been waiting a long time for someone like you.", `{happy}Welcome home, ${nm}.`]],
      next => { const [dx, dy] = ROOTGATE.door; camLook(this, dx * T + 8, (dy - 3) * T, 3200, () => this.titleCard(next)); },
      next => camBack(this, next),
    ], () => { S.prologue = 'done'; save(); document.body.classList.remove('cine'); this.prologueBusy = 0; toast('Prologue complete.', 3000);
      this.guideWalk([[fx - 1, fy + 4], [87.5, 95], GUIDE.camp], () => { g.dir = 'down'; }); townNpcs(this); }); },
  // the title, over the Rootgate
  titleCard(done, big = 'BENEATH THE BLOOM', small = 'Every root leads somewhere.') { const o = document.createElement('div'); o.id = 'titleCard';
    o.innerHTML = `<div><b>${big}</b><i>${small}</i></div>`; document.body.appendChild(o);
    requestAnimationFrame(() => o.classList.add('show')); setTimeout(() => o.classList.remove('show'), 4200); setTimeout(() => { o.remove(); done(); }, 5200); },
});
// ---------- Rootwood Restored (8 Dec 2026, the plan's homecoming; the free demo ends here) ----------
// Once all four Rootwood homes stand and Abel's plans are home, the quest box asks for one more win over the Bramble Chief. Beating him
// then sets S.restored (new field) to 'due'; the next time you're near the Rootgate the villagers gather, Hollis speaks, the Rootgate
// blooms, a path south towards the Sunken Hollows shows under the blossom (closed in the demo), Abel brings a first hint of the King, and
// the demo's end card says thank you. S.restored is then 'done': the Rootgate keeps its flowers (rootBloom) and play goes on.
const RESTORE_WHO = ['bram', 'iris', 'rowan', 'abel'];
const restoreReady = () => RESTORE_WHO.every(id => bTier(id) > 0);   /* the developer, 8 Dec 2026: the ending comes once all four homes stand */
function restoreQuest() { const V = S.villagers || {}, q = S.vq || {}; if (S.restored === 'done' || !V.abel) return '';   /* from Abel's rescue (was: his errand done) */
  const built = RESTORE_WHO.filter(id => bTier(id) > 0).length, all = built === 4, B = { bram: 'smithy', iris: 'clinic', rowan: 'ranch', abel: 'workshop' };
  const line = id => { const nm = VILLAGER[id] ? VILLAGER[id].split(' ')[0] : id, st = resState(id), b = (TOWN_B[B[id]] || {}).name || `${nm}'s ${B[id]}`;
    return bTier(id) > 0 ? `<small class="ok">✓ ${b}</small>` : st === 'construction' ? `<small>• ${b}: being built</small>`
      : (q[id] != null && q[id] !== 'done') ? `<small>• ${b}: first finish ${nm}'s errand</small>` : `<small>• ${b}: talk to ${nm} about building it</small>`; };
  return `<b>Rootwood Restored</b><div>A valley again</div>${RESTORE_WHO.map(line).join('')}`
    + `<small>• ${all ? 'Go to the Rootgate: everyone is gathering there' : 'Then visit the Rootgate'}</small>`; }
// flowers on the Rootgate: blossom over its crown and flowers round its roots (the site's own flower pictures); `now` skips the opening
function rootBloom(sc, now) { const k = sc.textures.exists('site_tree') ? 'site_tree' : 'rootgate', src = sc.textures.get(k).getSourceImage(), W = src.width, H = src.height;
  const cx = (ROOTGATE.door[0] + .5) * T, by = (ROOTGATE.door[1] + 1) * T, x0 = k === 'site_tree' ? cx - W / 2 : ROOTGATE.x * T, top = by - H, out = [];
  const put = (key, x, y, d) => { if (!sc.textures.exists(key)) return; const im = sc.add.image(Math.round(x), Math.round(y), key).setOrigin(.5, 1).setDepth(d); out.push(im); };
  const crown = [[.22, .22], [.4, .12], [.6, .14], [.78, .24], [.3, .36], [.52, .3], [.7, .38], [.15, .44], [.86, .42]];
  crown.forEach(([u, v], i) => put(i % 3 ? 'site_flowers_pink' : 'site_flowers_white', x0 + W * u, top + H * v, by + 1));
  for (const [dx, key] of [[-40, 'site_flowers_pink_big'], [-22, 'site_flowers_white'], [22, 'site_flowers_pink'], [40, 'site_flowers_white_s'], [-56, 'site_petals'], [56, 'site_petals_b']]) put(key, cx + dx, by + 10, by + 10);
  if (!now) for (const im of out) { const y = im.y; im.setAlpha(0).setScale(.4); sc.tweens.add({ targets: im, alpha: 1, scale: 1, y, duration: 700, delay: Math.random() * 1400, ease: 'Back.out' }); }
  return out; }
// the store page the demo's last card links to (the developer's to give; the button shows once it's set)
const WISHLIST_URL = '';
// after the demo's end (the Hollows restored): something to aim for in free play
function afterQuest() { const dx = typeof dexIn === 'function' ? dexIn(RW_CREATURES) + dexIn(SH_CREATURES) : (typeof dexFound === 'function' ? dexFound().length : 0), dxN = RW_CREATURES.length + SH_CREATURES.length,
    aw = ACH.filter(a => (S.ach || {})[a[0]]).length, awN = ACH.length;
  return `<b>The Valley Goes On</b><div>Free play</div><small class="${dx >= dxN ? 'ok' : ''}">${dx >= dxN ? '✓' : '•'} Find every Bloombeast of the Rootwood and the Hollows (${Math.min(dx, dxN)}/${dxN})</small>`
    + `<small class="${aw >= awN ? 'ok' : ''}">${aw >= awN ? '✓' : '•'} Earn every award (${aw}/${awN})</small><small>• Dustfall Canyon opens in the full game</small>`; }
function demoEnd() { modal(`<h2>Thank you for playing</h2><p>You've reached the end of the <b>Beneath the Bloom</b> demo: the Rootwood and the Sunken Hollows are restored.</p>
  <p>Your save carries on. Keep farming, hold the valley against the raids, finish your Bloombeast collection, earn the rest of your awards and take on the guardians on Hard and Nightmare. Dustfall Canyon opens in the full game, and this save will carry over to it.</p>
  <div class="row" style="justify-content:flex-end;gap:6px">${WISHLIST_URL ? '<button class="mbtn" id="mWish">Wishlist the full game</button>' : ''}<button class="mbtn go" id="mClose">Keep playing</button></div>`, () => { $('mClose').onclick = closeModal;
    if ($('mWish')) $('mWish').onclick = () => window.open(WISHLIST_URL, '_blank', 'noopener'); }); }
Object.assign(Farm.prototype, {
  restoredCheck() { if (!S.restored && S.named && restoreReady()) S.restored = 'due';
    if (S.restored !== 'due' || this.scene.key !== 'farm' || this.restBusy || this.prologueBusy || !this.guide || modalOpen() || this.resFollow) return;
    const [dx, dy] = ROOTGATE.door; if (Math.abs(this.p.tx - dx) + Math.abs(this.p.ty - dy) > 8) return;
    this.restBusy = 1; this.restored(); },
  restored() { const p = this.p, g = this.guide, nm = S.hero.name || 'Farmer', [dx, dy] = ROOTGATE.door;
    document.body.classList.add('cine'); SND.music('title'); if (typeof rwAnims === 'function') rwAnims(this);
    const ppl = RESTORE_WHO.map((id, i) => { const key = 'npc_' + id; if (!this.textures.exists(key)) return null;
      const x = p.x + (i - 1.5) * 22, y = p.y + 7 * T, s = this.add.sprite(x, y, key, 0).setOrigin(.5, 1).setAlpha(0).setDepth(y); return { id, s, a: npcAnim(id) }; }).filter(Boolean);
    const play = (o, k) => this.anims.exists(o.a + k) && o.s.play(o.a + k, true);
    const gather = next => { let left = ppl.length; if (!left) return next();
      ppl.forEach((o, i) => { play(o, 'walk_up'); this.tweens.add({ targets: o.s, alpha: 1, duration: 400 });
        this.tweens.add({ targets: o.s, y: p.y + 2.2 * T, duration: 1900 + i * 150, onUpdate: () => o.s.setDepth(o.s.y), onComplete: () => { play(o, 'idle_up'); if (!--left) next(); } }); }); };
    const hollisIn = next => { g.x = (p.tx + 2) * T; g.y = (p.ty + 6) * T; g.spr.setPosition(g.x, g.y); this.guideWalk([[p.tx + 2, p.ty]], () => { g.dir = 'left'; next(); }); };
    const bloom = next => camLook(this, dx * T + 8, (dy - 4) * T, 2200, () => { sfx('sparkle'); SND.jingle('opened'); if(!calmBloom()) this.cam.flash(500, 255, 240, 250);
      rootBloom(this, false); for (let i = 0; i < 10; i++) this.time.delayedCall(i * 260, () => this.fx(dx * T + 8 + rnd(-48, 48), (dy - 5) * T + rnd(-24, 24), 'leaf_whirl'));
      this.time.delayedCall(3200, next); });
    talkSeq(this, [
      next => { gather(() => {}); hollisIn(next); },
      ['Hollis', ["{shock}There you are! The whole valley's been waiting for you.", "{laugh}Word travels fast round here. The Bramble Chief, beaten again!"]],
      ['Bram', ["{laugh}Told them you'd be fine. Didn't stop them fretting."]],
      ['Iris', ["{happy}Not a scratch on you. Well. Not many."]],
      ['Rowan', ["{happy}The herd's calmer than I've ever seen it. The whole forest feels different."]],
      ['Abel', ["{think}Four roofs where there were none. Not bad for a season's work."]],
      ['Hollis', ["{think}When the Rootgate closed, I thought this valley would sleep forever.", "{happy}And now look. A smithy, a clinic, a ranch, a workshop. Voices on the road again.", `{happy}You did this, ${nm}.`]],
      bloom,
      ['Hollis', ["{shock}Oh... oh, would you look at that.", "{happy}New blossom on the Rootgate, and petals all over the stones. It hasn't flowered like that since before the fall."]],
      ['Iris', ["{think}The roots are stirring. Can you feel it? Like the ground is taking a breath."]],
      ['Rowan', ["{worried}There, under the blossom. A new way's opening, and it smells of marsh water."]],
      ['Hollis', ["{think}The Sunken Hollows. The old swamp beyond the southern roots.", "{happy}If the Rootwood held our neighbours, perhaps the Hollows hold more of them."]],
      next => camBack(this, next),
      ['Abel', ["{worried}Before anyone starts celebrating, there's something you should see.", "{think}I found this on the Chief's throne, pressed in old wax under the thorns."]],
      ['Hollis', ["{shock}A crown.", "{worried}There hasn't been a king in this valley for three hundred years."]],
      ['Bram', ["{think}Then somebody's been sitting on a throne they've no right to."]],
      ['Hollis', ["{think}A worry for another day.", "{laugh}Tonight, we celebrate. The Rootwood is ours again!"]],
      next => this.titleCard(next, 'ROOTWOOD RESTORED', 'The roots remember.'),
    ], () => { S.restored = 'done'; save(); document.body.classList.remove('cine'); this.restBusy = 0; ui();
      ppl.forEach(o => this.tweens.add({ targets: o.s, alpha: 0, duration: 600, delay: 400, onComplete: () => o.s.destroy() }));
      this.tweens.add({ targets: g.spr, alpha: 0, duration: 600, delay: 400, onComplete: () => { g.x = GUIDE.camp[0] * T; g.y = GUIDE.camp[1] * T; g.spr.setPosition(g.x, g.y).setAlpha(1); g.dir = 'down'; } }); setTimeout(() => toast('A new way has opened: the Sunken Hollows wait beyond the Rootgate.', 4200), 600); })   /* since 17 Dec 2026 the demo runs on to the end of chapter 2 (demoEnd, src/places.js) */; },   /* Hollis heads home to his camp */
});
Object.assign(Farm.prototype, {
  // Hollis stays close while he teaches you
  guideFollow(dt) { const g = this.guide, p = this.p, d = Math.hypot(p.x - g.x, p.y - g.y);
    if (d > 2.6 * T) { const tx = p.x - (p.x - g.x) / d * 2 * T, ty = p.y - (p.y - g.y) / d * 2 * T, dx = tx - g.x, dy = ty - g.y, dd = Math.hypot(dx, dy), st = Math.min(dd, (d > 8 * T ? 150 : 90) * dt);
      g.x += dx / dd * st; g.y += dy / dd * st; g.dir = this.dirOf(dx, dy, g.dir); g.spr.play('g_walk_' + g.dir, true); }
    else { g.dir = this.dirOf(p.x - g.x, p.y - g.y, g.dir); g.spr.play('g_idle_' + g.dir, true); } },
});
// ---------- choosing a spot: your Fablemon's work patch, or where a coop or barn goes ----------
Object.assign(Farm.prototype, {
  // choosing a spot for something big (a building, a work area, a pen). Since 9 Dec 2026 (the developer: "It's not letting me place or drag
  // the healers building, the text box restricts where you can move it"): the footprint sits in the middle of the screen and you drag the
  // map under it, so it can go anywhere, including places off the screen and under the HUD; a tap moves the map to bring that spot to the
  // middle. It starts on the nearest spot that fits (o.near, a tile to search from) if there is one. The bar sits low and slim.
  pickSpot(o) {   // o: { w, h, title, bad(x, y) -> true if the tile can't be used, done(x0, y0), img?: [key, ox, oy], near?: [x, y] }
    if (this.picking) return; this.picking = o; const cam = this.cam, view = () => cam.worldView;
    o.g = this.add.graphics().setDepth(9600); if (o.img) o.ghost = this.add.image(0, 0, o.img[0]).setOrigin(0, 1).setAlpha(.55).setDepth(9599);
    const bar = $('pick'); bar.style.display = 'flex'; $('pickT').textContent = o.title; document.body.classList.add('picking');
    const fits = (x0, y0) => { for (let j = 0; j < o.h; j++) for (let i = 0; i < o.w; i++) { const x = x0 + i, y = y0 + j; if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1 || o.bad(x, y)) return false; } return true; };
    o.draw = () => { const g = o.g; g.clear(); let ok = true;
      for (let j = 0; j < o.h; j++) for (let i = 0; i < o.w; i++) { const x = o.x + i, y = o.y + j, b = x < 1 || y < 1 || x >= W - 1 || y >= H - 1 || o.bad(x, y); if (b) ok = false;
        g.fillStyle(b ? 0xCB2A2A : 0x9BC246, b ? .45 : .22).fillRect(x * T, y * T, T, T); }
      g.lineStyle(1, ok ? 0xF2B22B : 0xCB2A2A, 1).strokeRect(o.x * T + .5, o.y * T + .5, o.w * T - 1, o.h * T - 1);
      if (o.ghost) o.ghost.setPosition((o.x + o.img[1]) * T, (o.y + o.img[2]) * T); o.ok = ok; $('pickGo').classList.toggle('off', !ok); };
    // the footprint follows the middle of what you can see (the camera stops following you while you choose)
    // the spot it sits on: the middle of the screen above the bar (in landscape the bar takes much of the height)
    const focusY = () => { const r = bar.getBoundingClientRect(); return Math.min(innerHeight / 2, Math.max(60, r.top / 2 + 20)) * DPR(); }, lift = () => (cam.height / 2 - focusY()) / cam.zoom;
    const fromCam = () => { const p2 = cam.getWorldPoint(cam.width / 2, focusY()), nx = Math.floor(p2.x / T - o.w / 2 + .5), ny = Math.floor(p2.y / T - o.h / 2 + .5); if (nx !== o.x || ny !== o.y) { o.x = nx; o.y = ny; o.draw(); } };
    const lookAt = (x0, y0, ms) => { const cx = (x0 + o.w / 2) * T, cy = (y0 + o.h / 2) * T + lift(); if (o.tw) o.tw.stop();
      if (!ms) { cam.centerOn(cx, cy); return fromCam(); }
      const sx = cam.scrollX, sy = cam.scrollY; cam.centerOn(cx, cy); const tx = cam.scrollX, ty = cam.scrollY; cam.setScroll(sx, sy);
      o.tw = this.tweens.addCounter({ from: 0, to: 1, duration: ms, ease: 'Sine.easeOut', onUpdate: t => { const k = t.getValue(); cam.setScroll(sx + (tx - sx) * k, sy + (ty - sy) * k); fromCam(); } }); };
    cam.stopFollow(); o.x = this.p.tx - Math.floor(o.w / 2); o.y = this.p.ty - Math.floor(o.h / 2) + (o.h > 4 ? -2 : 0);
    { const [nx, ny] = o.near || [this.p.tx, this.p.ty]; let best = null;   /* the nearest spot that fits, searched outwards */
      for (let r = 0; r <= 30 && !best; r++) for (let dy = -r; dy <= r && !best; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const x0 = nx + dx - Math.floor(o.w / 2), y0 = ny + dy - Math.floor(o.h / 2); if (fits(x0, y0)) { best = [x0, y0]; break; } }
      if (best) { o.x = best[0]; o.y = best[1]; } }
    o.draw(); lookAt(o.x, o.y, 350);
    // dragging the map (10 Dec 2026, the developer: on an iPhone it "won't let me" drag): read the browser's own pointer events, not Phaser's,
    // which only see the latest move each frame and none at the touch's end, so a quick swipe barely moved; one finger at a time
    const gp = e => [e.clientX * DPR(), e.clientY * DPR()];
    o.down = e => { if (o.d || !e.target || e.target.tagName !== 'CANVAS' || modalOpen()) return; if (o.tw) o.tw.stop(); const [x, y] = gp(e); o.d = { id: e.pointerId, x, y, sx: cam.scrollX, sy: cam.scrollY, moved: false }; };
    o.mv = e => { const d = o.d; if (!d || e.pointerId !== d.id) return; const [x, y] = gp(e), dx = x - d.x, dy = y - d.y; if (!d.moved && Math.hypot(dx, dy) < 10 * DPR()) return; d.moved = true;
      cam.setScroll(d.sx - dx / cam.zoom, d.sy - dy / cam.zoom); fromCam(); };
    o.up = e => { const d = o.d; if (!d || e.pointerId !== d.id) return; if (e.type !== 'pointercancel') o.mv(e); o.d = null; if (d.moved || e.type === 'pointercancel') return; const [x, y] = gp(e), wp = cam.getWorldPoint(x, y);   /* a tap: bring that spot to the middle */
      lookAt(Math.floor(wp.x / T) - Math.floor(o.w / 2), Math.floor(wp.y / T) - Math.floor(o.h / 2), 260); };
    addEventListener('pointerdown', o.down, true); addEventListener('pointermove', o.mv, true); addEventListener('pointerup', o.up, true); addEventListener('pointercancel', o.up, true);
    $('pickGo').onclick = () => { if (!o.ok) return toast(o.why || 'Something is in the way (the red squares)'); this.endPick(); o.done(o.x, o.y); };
    $('pickNo').onclick = () => { this.endPick(); toast('Cancelled', 900); };
  },
  endPick() { const o = this.picking; if (!o) return; if (o.tw) o.tw.stop(); o.g.destroy(); if (o.ghost) o.ghost.destroy(); removeEventListener('pointerdown', o.down, true); removeEventListener('pointermove', o.mv, true); removeEventListener('pointerup', o.up, true); removeEventListener('pointercancel', o.up, true);
    this.picking = null; $('pick').style.display = 'none'; document.body.classList.remove('picking'); this.cam.startFollow(this.pspr, true, .2, .2); },
});
function chooseWorkArea(w = S.mon, back) {   /* back: what to open again once placed (the Den) */   /* w: your partner, or a Bloombeast from the herd at home (10 Dec 2026) */
  const sc = scene; if (!sc || sc.scene.key !== 'farm') return toast('Go outside to choose where it works.', 1800);
  const n = jobSize(w), [lo] = jobBox(w);
  sc.pickSpot({ w: n, h: n, title: `Where ${w.name} works: drag the map to move the square, then Place.`, bad: (x, y) => false, done: (x0, y0) => {
    w.job = { x: x0 - lo, y: y0 - lo }; save(); ui(); toast(`${w.name} will work here: ${JOBS[wType(w)].name}`); sc.showArea && sc.showArea(w); sc.herdMons && sc.herdMons(); questEv('job'); if (back) setTimeout(back, 350); } });
}
// ---------- the town: rescued people set up shop where you choose (design/Town_Restoration_v1.0.docx, 5 Dec 2026) ----------
// Every rescued villager teaches their trade, then offers to set up shop: talk to them, they follow you into the town ground, you choose
// the spot for their building, and they stay there. One registry of buildings (TOWN_B) and one of residents (RESIDENTS); nothing below
// is about Bram in particular. Saved in S.res[id] = { state: 'construction' | 'resident', b, x, y, day } (a new field). The states before
// that are worked out, not saved: tutorial until ready() is true, then ready; following lives only in the scene, so a reload, going
// indoors or leaving on an expedition puts them back at camp, ready to be asked again. Costs are balance: the developer approved these.
const TOWN_B = {   // w x h: the solid footprint in tiles (the picture is taller and stands on its bottom row); door: its column; stand: where the resident stands, from the top-left
  blacksmith: { name: "Bram's Smithy", img: 'tb_blacksmith', w: 8, h: 4, door: 3, stand: [5, 4], cost: { gold: 250, wood: 50, stone: 30, copper_ore: 5 },
    /* the room behind the door (one picture, art/town/blacksmith_inside.png): W = floor you can walk on; in: where you come in; npc: where its owner stands; talk: tiles you can speak across (the anvil, the bucket); glow: [x, y, radius, colour] of each light, in pixels */
    inside: { img: 'ti_blacksmith', w: 12, h: 14, in: [5, 12], npc: [4, 8], npcAt: [65, 139], talk: [],   /* Bram stands in the middle of his anvil rug (the developer, 6 Dec 2026); npcAt: where he's drawn, in pixels */
      glow: [[141, 88, 24, 0xff8a3a], [20, 80, 12, 0xffc070], [66, 58, 12, 0xffc070], [34, 150, 12, 0xffc070]],
      map: ['............', '............', '............', '............', '............', '............', '...W.WW.....', '...WWWW.....', '..WWWWWWWWW.', '...WWW......', '....WW......', '....WWWWW...', '.....WW.....', '............'] } },
  // Iris's, Rowan's and Abel's (6 Dec 2026, the developer's pictures, cut by the same tool); each owner stands on the rug in the middle of their room, like Bram
  clinic: { name: "Iris's Clinic", img: 'tb_clinic', w: 8, h: 4, door: 3, stand: [5, 4], cost: { gold: 300, wood: 40, stone: 20, herb: 10 }, glyph: 'clinic',
    inside: { img: 'ti_clinic', w: 12, h: 13, in: [5, 11], npc: [4, 7], npcAt: [67, 127], talk: [],
      glow: [[66, 42, 12, 0xffc070], [16, 60, 12, 0xffc070], [124, 67, 10, 0xffc070], [33, 133, 12, 0xffc070]],
      map: ['............', '............', '............', '............', '............', '............', '..WWWWWWWWW.', '..WWWWWW....', '....WWWW....', '....WW......', '...WWW......', '.....WW.....', '............'] } },
  ranch: { name: "Rowan's Ranch", img: 'tb_ranch', w: 10, h: 3, door: 2, stand: [4, 3], cost: { gold: 400, wood: 80, stone: 20, ironbark_log: 10 }, glyph: 'ranch',
    inside: { img: 'ti_ranch', w: 12, h: 13, in: [5, 11], npc: [3, 7], npcAt: [62, 127], talk: [],
      glow: [[66, 45, 12, 0xffc070], [33, 131, 12, 0xffc070]],
      map: ['............', '............', '............', '............', '............', '............', '.WWWW.......', '..WWWWWWWWW.', '....WWWWW...', '....WW......', '...WWW......', '.....WW.....', '............'] } },
  workshop: { name: "Abel's Workshop", img: 'tb_workshop', w: 8, h: 4, door: 3, stand: [5, 4], cost: { gold: 500, wood: 60, stone: 40, ironbark_log: 20, copper_bar: 5 }, glyph: 'workshop',
    inside: { img: 'ti_workshop', w: 12, h: 13, in: [5, 11], npc: [4, 7], npcAt: [67, 126], talk: [],
      glow: [[66, 46, 12, 0xffc070], [14, 62, 12, 0xffc070], [33, 130, 12, 0xffc070]],
      map: ['............', '............', '............', '............', '............', '............', '...WWW......', '..WWWWWWW...', '....WW......', '....WW......', '...WWW......', '.....WW.....', '............'] } },
};
const RESIDENTS = {
  bram: { name: 'Bram Ironwood', first: 'Bram', b: 'blacksmith', spr: 'bramV', anim: 'b_', what: 'blacksmith', ready: () => !!(S.villagers && S.villagers.bram) && S.intro === 'done',
    offer: "{happy}Find me a decent spot on the old town grounds, and I'll set up shop. Ready when you are.", place: 'smithy',
    offerSeq: [['Bram', ["{think}You know, I've been thinking.", "{happy}If we're going to get this valley back on its feet, it's going to need a proper blacksmith.", "{laugh}And I don't fancy spending the rest of my days listening to Hollis talk about his vegetable garden."]],
      ['Hollis', ["{shock}I heard that!"]],
      ['Bram', ["{happy}Find me a decent spot on the old town grounds, and I'll set up shop.", "{think}Somewhere with room for a forge, an anvil and a good-sized chimney."]]],
    placed: [["{happy}Aye, this'll do nicely!", "{think}Plenty of room, good ground beneath us. Can't ask for much more.", "{happy}She'll be standing by morning. I'll not leave the site till she is."]],
    chat: ["{happy}Nothing quite like the sound of a hammer on an anvil.", "{think}A good weapon isn't always the biggest one. It's the one you know how to use.", "{laugh}Hollis brought me a broken gardening hoe this morning. How he managed to snap the handle in three places is beyond me.", "{worried}Something nasty waits further down in Rootwood. Make sure you're properly equipped.", "{happy}Feels good to be working again. I've got you to thank for that.", "{think}Bring me something unusual from down there. Might be able to make something interesting out of it."],
    tell: [["{idea}Smithing's simple enough once you've the knack. Ore goes in your forge and comes out as bars: three ore to a bar.", "Bars are what real gear is made of. Copper first, then iron from deeper in the Rootwood, and gold and crystal beyond that."],
      ["{think}Wood and stone things you can knock together yourself, and a copper dagger or spear at a pinch. Anything better wants a proper anvil, and that means my smithy.", "{wink}Keep your own forge for the smelting. Bring me the bars and we'll make something worth carrying."]],
    lead: "{happy}Lead on, then. The town ground's east of your farm, past my camp. Talk to me when you've found the spot.",
    here: "{idea}Here? Let's see how she'd sit.", away: "{think}We're not on the town ground yet. It's the open land east of your farm.",
    building: "{happy}She'll be standing by morning. I'll not leave the site till she is.", open: () => Math.random() < .5 ? `{happy}Ah, ${S.hero.name || 'Farmer'}! What can I do for you?` : RESIDENTS.bram.chat[Math.floor(Math.random() * RESIDENTS.bram.chat.length)],
    service: ['Smithing', () => openSmithy()], runes: 1, extra: [['Shop', () => openBramShop()], ['Upgrade gear', () => openUpgrade()]] },
  // the three rescued in the Rootwood: ready once their introductory quest is done (S.vq), and until then they wait at Hollis's camp
  iris: { name: 'Iris Fenwick', first: 'Iris', b: 'clinic', spr: 'v_iris', anim: 'v_iris_', what: 'healer', place: 'clinic', ready: () => (S.vq || {}).iris === 'done',
    offerSeq: [['Iris', ["{think}I've been patching people up in the corner of a tent for long enough, I think.", "{idea}With those herbs, I could run a proper clinic again. Beds, clean linen, shelves of remedies.", "{happy}Would you help me find somewhere for it on the old town ground?"]]],
    offer: "{happy}Find me a quiet spot on the town ground, and I'll open a clinic. Ready when you are.",
    placed: [["{happy}Oh, this is lovely. Plenty of light, and close enough to hear if anyone needs me.", "{idea}It'll be standing by morning. I'll keep the herbs dry till then."]],
    chat: ["{happy}Sit down, sit down. Let's see what the Rootwood's done to you this time.", "{think}Lavender for sleep, yarrow for cuts, and a cup of tea for everything else.", "{worried}You came back with bramble scratches again. Do you never wear sleeves?", "{laugh}Hollis asked me for something to help him talk less. I told him there's no herb strong enough.", "{idea}Bloombeasts heal much like we do. Rest, good food and somebody who cares."],
    tell: [["{idea}Most of what I do is simple. Clean the wound, rest the body, and give it something good to eat.", "Medicinal Herb grows in the lilac patches in the Rootwood. Keep a few on you."],
      ["{think}If the Rootwood gets the better of you or your Bloombeast, come and see me.", "{happy}I'll have you both back on your feet, no charge. What else would a neighbour do?"]],
    lead: "{happy}Lead the way. The town ground's east of your farm, isn't it? Talk to me when you've found a good spot.",
    here: "{think}Here? Let me picture it.", away: "{think}This isn't the town ground yet, dear. It's the open land east of your farm.",
    building: "{happy}It'll be ready by morning. I'm not leaving my herbs with the builders.", open: () => Math.random() < .5 ? `{happy}Hello, ${S.hero.name || 'dear'}. Come in, come in.` : RESIDENTS.iris.chat[Math.floor(Math.random() * RESIDENTS.iris.chat.length)],
    service: ['Treatment', () => clinicTreat()], extra: [['Herb seeds', () => openIrisSeeds()]], gift: { veg_soup: 1, veg_biscuit: 1 }, giftSay: "{happy}Oh, I made these up for you this morning. Take them, I insist." },
  rowan: { name: 'Rowan Vale', first: 'Rowan', b: 'ranch', spr: 'v_rowan', anim: 'v_rowan_', what: 'rancher', place: 'ranch', ready: () => (S.vq || {}).rowan === 'done',
    offerSeq: [['Rowan', ["{happy}My herd's home, near enough. I can't thank you enough for that.", "{think}But they can't sleep in Hollis's turnip patch forever.", "{idea}Help me find some land on the old town ground, and I'll build them a proper ranch."]]],
    offer: "{happy}Find me some good open land on the town ground, and I'll build a ranch. Ready when you are.",
    placed: [["{happy}Now this is ranch country! Room to run, and a good breeze.", "{laugh}It'll be up by morning. The herd's already picking out their stalls."]],
    chat: ["{happy}Come and say hello to the herd. They've been asking after you. Well, sort of.", "{think}A Bloombeast that's well fed and well rested fights twice as hard. Remember that.", "{laugh}One of the youngsters tried to eat my hat this morning. I've decided to be flattered.", "{idea}Each Bloombeast has a job it loves. Watch what yours does when it's happy.", "{worried}There are still Bloombeasts caged down in the Rootwood. Keep an eye out."],
    tell: [["{idea}Bloombeasts aren't so different from any other animal. Feed them right, work them fair, and let them rest.", "Kibble, Veggie Biscuits and Glowroot Treats: cook them in your pot and keep a few for the road."],
      ["{think}Your journal keeps track of every Bloombeast you've befriended.", "{happy}Come and see me any time you want to look over the herd."]],
    lead: "{happy}Right behind you! The town ground's east of your farm. Give me a shout when you find a spot.",
    here: "{think}Here, you reckon? Let's see.", away: "{laugh}This isn't the town ground! It's further east, past Hollis's camp.",
    building: "{happy}She'll be up by morning. I'll keep the herd out from under the builders' feet.", open: () => Math.random() < .5 ? `{happy}${S.hero.name || 'Hey'}! Come to see the herd?` : RESIDENTS.rowan.chat[Math.floor(Math.random() * RESIDENTS.rowan.chat.length)],
    service: ['The herd', () => openParty()] },
  abel: { name: 'Abel Ashgrove', first: 'Abel', b: 'workshop', spr: 'v_abel', anim: 'v_abel_', what: 'carpenter', place: 'workshop', ready: () => (S.vq || {}).abel === 'done',
    offerSeq: [['Abel', ["{think}I've been looking over the plans. Houses, a hall, a proper bridge over the stream.", "{idea}None of it gets built without a workshop. Benches, a saw pit, somewhere dry for the timber.", "{happy}Help me find the ground for it, and I'll start putting this valley back together."]]],
    offer: "{happy}Find me some flat ground on the town ground, and I'll build a workshop. Ready when you are.",
    placed: [["{happy}Flat, firm and plenty of room. A carpenter couldn't ask for better.", "{idea}It'll be standing by morning. Measure twice, cut once."]],
    chat: ["{happy}Every board in this place, I cut myself. Well, nearly every board.", "{think}Ironbark's a beast to work, but nothing lasts longer.", "{laugh}Hollis wants a bigger tent. I told him what he wants is a house.", "{idea}A town's more than buildings. Benches, lamps, a few flowers. That's what makes people stay.", "{worried}Some of those plans are older than me. I'd like to see them finished."],
    tell: [["{idea}Wood and stone you can work yourself. Fences, paths, lamps, benches: all in your journal.", "{think}Bigger work, extending buildings and the like, wants the workshop and a lot of Ironbark."],
      ["{happy}Bring me timber from the Rootwood, and I'll show you what it can become."]],
    lead: "{happy}After you. The town ground's east of your farm. Tell me when you've found the place.",
    here: "{think}Here? Let me take a look at the ground.", away: "{think}We're not on the town ground yet. It's the open land east of your farm.",
    building: "{happy}It'll be standing by morning. I'll sleep on site, if it's all the same.", open: () => Math.random() < .5 ? `{happy}${S.hero.name || 'Friend'}! Mind the shavings.` : RESIDENTS.abel.chat[Math.floor(Math.random() * RESIDENTS.abel.chat.length)],
    service: ['Woodwork', () => { const c = CRAFT_TABS.findIndex(t => t[0] === 'Living room'); if (c >= 0) craftTab = c; openJournal('craft'); }], extra: [['Building work', () => openBuildWork()]],
    gift: { wood: 10, ironbark_log: 2 }, giftSay: "{happy}Offcuts from this morning. Too good to burn, so they're yours." },
};
// Iris's treatment: you and the Bloombeast with you back to full health, free (a knocked-out Bloombeast too)
function clinicTreat() { const en = bTier('iris') >= 2, hurt = S.hero.hp < heroMax() || S.mon.hp < monMax() || S.mon.down || (en && S.energy < MAX_EN);
  if (en) S.energy = Math.max(S.energy, MAX_EN); S.hero.hp = heroMax(); S.mon.hp = monMax(); if (S.mon.down) { S.mon.down = false; if (window.scene && scene.mspr) scene.mspr.setAlpha(1); } save(); ui();
  scene.guideTalk([[hurt ? `{happy}There. Good as new, the pair of you. ${S.mon.name} too.` : "{laugh}Not a scratch on either of you! Come back when there is. Or better, don't."]], null, 'Iris'); if (hurt) sfx('heal'); }
// ---------- Abel's building work (7 Dec 2026; the master design: three upgrade tiers per building, what it does changes, not how it looks) ----------
// S.res[id].tier (new field, 1 when missing); an upgrade is paid at Abel's workshop and done overnight (S.res[id].up, .upDay). Costs and
// effects are starting values, the developer's to tune.
const bupCost = nx => B_UP[nx] && regular('abel') ? { ...B_UP[nx], gold: Math.round(B_UP[nx].gold * .8) } : B_UP[nx];
const B_UP = { 2: { gold: 300, wood: 40, ironbark_log: 10, copper_bar: 2 }, 3: { gold: 600, wood: 60, ironbark_log: 20, iron_bar: 3 } };
const RANCH_XP = [0, 0, 50, 120];   // (before 11 Dec 2026) a flat morning's XP by tier; kept for reference, no longer read
// Rearing (11 Dec 2026, the developer: rescues start low and are trained up "with xp treats ... or rearing at the ranch which can give more
// xp if we level up the actual ranch"): each morning every Bloombeast not beside you gains this share of what its next level needs, by the
// ranch's tier, up to your own level (RANCH_CAP). Starting values, the developer's to tune.
const RANCH_REAR = [0, .15, .3, .5], RANCH_CAP = () => Math.max(RESCUE_MAX, S.hero.lv);
const B_UP_FX = {
  bram: ['Gear upgrades up to +2. Copper bars and coal in his shop', 'Gear upgrades up to +4. Iron bars in his shop too', 'Gear upgrades up to +5. Crystal and gold bars in his shop too'],
  iris: ['Treatment: you and your Bloombeast back to full health', 'Treatment restores your energy too', 'And a remedy each morning: a Garden Soup and a Veggie Biscuit'],
  rowan: ['The herd: Bloombeasts not with you rear 15% of a level each morning; Training treats', `They rear ${RANCH_REAR[2] * 100}% of a level each morning; Bud Treats in the shop`, `They rear ${RANCH_REAR[3] * 100}% of a level each morning; Bloom Treats in the shop`],
  abel: ['Woodwork: lights and decor', 'Offcuts each morning: 5 wood and an Ironbark log', 'More offcuts: 10 wood and 2 Ironbark logs'],   /* tier 2 was shared storage until 9 Dec 2026, when your chests became usable everywhere at home (a starting value) */
};
function bTier(id) { const r = resRec(id); return r && r.state === 'resident' ? r.tier || 1 : 0; }
function openBuildWork() {
  const ids = Object.keys(RESIDENTS).filter(id => bTier(id));
  const rows = ids.map(id => { const R = RESIDENTS[id], B = TOWN_B[R.b], r = resRec(id), t = bTier(id), fx = B_UP_FX[id] || [], nx = t + 1, c = bupCost(nx);
    const now = `<small>${fx.slice(0, t).join('. ')}.</small>`;
    const act = r.up ? `<small class="ok">Being upgraded: ready tomorrow</small>` : !c ? `<small>Finished: the best it can be</small>` :
      `<small><b>Tier ${nx}:</b> ${fx[nx - 1]}.<br>${costText(c)}${costLack(c).length ? ` · <span style="color:#b04040">needs ${costLack(c).join(', ')}</span>` : ''}</small><button class="mbtn go" data-up="${id}"${costLack(c).length ? ' disabled' : ''}>Upgrade</button>`;
    return `<div class="row shop" style="flex-wrap:wrap"><span style="flex:1 1 100%"><b>${B.name}</b> · tier ${t} of 3<br>${now}</span>${act}</div>`; }).join('');
  modal(`<h2>Building work</h2><p style="font-size:13px">Abel can extend each building twice. It looks the same from outside; what changes is what its owner can do for you. The work is done overnight. Costs come from your inventory and your chests.</p>${rows}${closeBtn}`, () => { $('mClose').onclick = closeModal;
    for (const b of document.querySelectorAll('[data-up]')) b.onclick = () => { const id = b.dataset.up, r = resRec(id), nx = bTier(id) + 1, c = bupCost(nx); if (!c || r.up || costLack(c).length) return;
      costPay(c); r.up = nx; r.upDay = S.day; save(); ui(); sfx('coin'); toast(`${TOWN_B[RESIDENTS[id].b].name} will be tier ${nx} by morning.`, 2600); openBuildWork(); }; });
}
// mornings: finished upgrades, then the ranch's training
function townMorning() {
  for (const r of Object.values(S.res || {})) if (r.up && S.day > r.upDay) { r.tier = r.up; delete r.up; delete r.upDay; }
  const sh = (RANCH_REAR[bTier('rowan')] || 0) * (regular('rowan') ? 1.5 : 1) * (typeof sanctOpen === 'function' && sanctOpen() ? 1 + SANCT_REAR : 1);   /* the herd roams the Sanctuary (src/places.js) */ if (!sh) return; const cap = RANCH_CAP();
  for (const c of [...(S.team || []), ...(S.ranch || [])]) { if (!c || c.lv >= cap) continue; monXpGive(c, Math.round(monNeedOf(c) * sh), cap); }
}
// a tier-3 building's owner has something for you once a day (R.gift), handed over when you speak to them (S.res[id].gift = the day)
const GIFT2 = { abel: { wood: 5, ironbark_log: 1 } };   // a smaller morning gift at tier 2 (Abel, since 9 Dec 2026)
function resGift(id) { const R = RESIDENTS[id], r = resRec(id), t = bTier(id), G = t >= 3 ? R.gift : t === 2 ? GIFT2[id] : null; if (!G || r.gift === S.day) return false;
  if (Object.entries(G).some(([k, n]) => !invRoom(k, n))) return false;
  for (const [k, n] of Object.entries(G)) addItem(k, n); r.gift = S.day; save(); ui(); sfx('get'); toast('+' + Object.entries(G).map(([k, n]) => `${n} ${itemName(k)}`).join(', +'), 2400); return R.giftSay; }
// ---------- Bram's Shop and Upgrade (7 Dec 2026; the town doc: "equipment purchases, equipment upgrades") ----------
// the shop: [item, price, how many a day, smithy tier it needs]. S.bshop (new field) = { day, n: { id: bought today } }
const BSHOP = [['copper_bar', 150, 5, 1], ['coal', 40, 10, 1], ['iron_bar', 300, 3, 2], ['crystal', 360, 1, 3], ['gold_bar', 600, 1, 3]];
// Bram's shop: Buy (bars, coal and crystal, fresh each morning) and, since 8 Dec 2026, Sell (the developer: "let me sell weapons to Bram").
// He pays BUYBACK of what the materials it was made from are worth (a found weapon its own price), +25% for each upgrade level; gifts
// (the keepsakes) and weapons with a Runestone set aren't bought. Numbers are starting values, the developer's to tune.
const BUYBACK = .5, BUY_GUP = .25;
const bramWill = id => !RELICS[id] && (WEAPONS[id] || ARMOUR[id]) && !KEEP_W[id] && id !== 'hollis_coat' && !sockOf(id);
function bramPrice(id) { const up = 1 + BUY_GUP * ((S.gup || {})[id] || 0); if (itemSell(id)) return Math.round(itemSell(id) * up);
  const r = RECIPES.find(q => q.out === id); let v = 0; if (r) for (const [m, k] of Object.entries(r.need)) v += (ITEMS[m] ? itemSell(m) : 0) * k;
  if (!v) v = { legend: 800, epic: 400, rare: 160, uncommon: 60 }[rarity(id)] || 20;
  return Math.max(5, Math.round(v * BUYBACK / ((r && r.n) || 1) * up)); }
function openBramShop(tab = 'buy') { const t = bTier('bram'); if (!S.bshop || S.bshop.day !== S.day) S.bshop = { day: S.day, n: {} };
  const go = k => openBramShop(k), many = regular('bram') ? 2 : 1;
  if (tab === 'sell') {
    const ids = [...new Set(S.inv.filter(q => q && (WEAPONS[q.id] || ARMOUR[q.id])).map(q => q.id))].sort((a, b) => bramPrice(b) - bramPrice(a)), held0 = held() && held().id;
    return pickMenu({ id: 'bram_sell', title: "Bram's Shop", tab, tabs: [['buy', 'Buy'], ['sell', 'Sell']], onTab: go, redraw: () => go('sell'), intro: `"I'll take good metal off your hands." He pays half what it was made from, more for upgraded work. You have ${S.gold.toLocaleString()}g.`,
      empty: 'Carry a weapon or a piece of armour in your inventory to sell it. Worn armour stays on you.',
      rows: ids.map(id => { const W = WEAPONS[id], A = ARMOUR[id], ok = bramWill(id), have = invCount(id), p = bramPrice(id);
        return { k: id, icon: itemIcon(id), name: itemName(id), sub: `${W ? `Attack ${W.atk}` : `Defence ${A.def}`} · you have ${have}${id === held0 ? ' · in your hand' : ''}`, tag: ok ? `${p}g` : '', max: ok ? have : 0,
          why: KEEP_W[id] || id === 'hollis_coat' ? "A gift like that? Keep it." : 'Take the Runestone out first', verb: 'Sell', cost: n => `+${(n * p).toLocaleString()}g`,
          act: n => { n = Math.min(n, invCount(id)); if (!n) return false; invRemove(id, n); S.gold += n * p; if (!invCount(id) && !Object.values(S.equip || {}).includes(id) && S.gup) delete S.gup[id]; sfx('coin'); toast(`Sold ${itemName(id)}${n > 1 ? ' ×' + n : ''} for ${(n * p).toLocaleString()}g`, 1600); return true; } }; }) });
  }
  pickMenu({ id: 'bram_buy', title: "Bram's Shop", tab, tabs: [['buy', 'Buy'], ['sell', 'Sell']], onTab: go, redraw: () => go('buy'), intro: `Bars, coal and crystal, fresh each morning. You have ${S.gold.toLocaleString()}g.`,
    rows: BSHOP.map(([id, pr, a, need]) => { const left = Math.max(0, a * many - (S.bshop.n[id] || 0)), max = t < need ? 0 : Math.min(left, Math.floor(S.gold / pr), roomFor(id));
      return { k: id, icon: itemIcon(id), name: itemName(id), sub: t < need ? `Once Abel has made the smithy tier ${need}` : `${left} left today${invCount(id) ? ` · you have ${invCount(id)}` : ''}`, tag: `${pr}g`, max,
        why: t < need ? `Once Abel has made the smithy tier ${need}` : !left ? 'Sold out till tomorrow' : S.gold < pr ? `Needs ${pr}g` : 'Your inventory is full', verb: 'Buy', cost: n => `${(n * pr).toLocaleString()}g`,
        act: n => { if (S.gold < n * pr) return false; S.gold -= n * pr; S.bshop.n[id] = (S.bshop.n[id] || 0) + n; addItem(id, n); sfx('coin'); return true; } }; }) });
}
// weapons you find or win (found weapons, the guardian's) come as they are: Bram can't upgrade them (9 Dec 2026, the developer's ask).
// Levels already paid for on an older save are kept.
const noUpgrade = id => !!WEAPONS[id] && (!!FOUND[id] || Object.values(GUARD_GEAR).some(L => L.includes(id)));
function openUpgrade() { const cap = GUP.cap[bTier('bram')] || 0, gear = [...new Set([...S.inv.filter(q => q && (WEAPONS[q.id] || ARMOUR[q.id]) && !noUpgrade(q.id)).map(q => q.id), ...Object.values(S.equip || {}).filter(id => id && ARMOUR[id])])];
  const stat = (id, lv) => WEAPONS[id] ? `attack ${+(WEAPONS[id].atk * (1 + GUP.atk * lv)).toFixed(1)}` : `defence ${ARMOUR[id].def + gupDef(id, lv)}`;
  const rows = gear.map(id => { const lv = gupLv(id), nx = lv + 1, c = GUP.cost[nx];
    const why = lv >= 5 ? '' : nx > cap ? `The smithy goes to +${cap}; Abel can extend it` : costLack(c).length ? `Needs ${costLack(c).join(', ')}` : '';
    return `<div class="row shop"><img src="${ASSETS[itemIcon(id)]}" alt=""><span><b>${itemName(id)}</b>${S.equip && Object.values(S.equip).includes(id) ? ' (worn)' : ''}<br><small>${lv >= 5 ? `${stat(id, lv)} · as good as it gets` : `${stat(id, lv)} → ${stat(id, nx)} · ${costText(c)}${why ? `<br><span style="color:#b04040">${why}</span>` : ''}`}</small></span>${lv < 5 ? `<button class="mbtn go" data-gup="${id}"${why ? ' disabled' : ''}>+${nx}</button>` : ''}</div>`; }).join('');
  modal(`<h2>Upgrade gear</h2><p style="font-size:13px">Bram works your gear up a level at a time, to +5. It always takes. Weapons hit ${GUP.atk * 100}% harder a level; armour gains ${GUP.def * 100}% of its defence a level (at least 1). The smithy can go to +${cap} for now.</p>${rows || '<p style="opacity:.75">Carry or wear a weapon or a piece of armour to upgrade it.</p>'}${S.inv.some(q => q && noUpgrade(q.id)) ? '<p style="font-size:12px;opacity:.75">Weapons you find or win on runs come as they are: Bram can\'t work them.</p>' : ''}${closeBtn}`, () => { $('mClose').onclick = closeModal;
    for (const b of document.querySelectorAll('[data-gup]')) b.onclick = () => { const id = b.dataset.gup, nx = gupLv(id) + 1, c = GUP.cost[nx]; if (!c || nx > cap || costLack(c).length) return;
      costPay(c); (S.gup = S.gup || {})[id] = nx; save(); ui(); sfx('level'); toast(`${itemName(id)}: ${stat(id, nx)}`, 2400); openUpgrade(); }; });
}
const resRec = id => (S.res && S.res[id]) || null;
// A Place to Call Home (6 Dec 2026, the developer's ask): once a rescued villager is ready to set up shop, the quest box shows their
// building's cost with what you have, then where to go; while it is being built, that it will be ready in the morning
// Tougher Than Timber (6 Dec 2026, the developer's ask): the first time Ironbark beats your old axe, a side quest starts: build Bram's
// smithy, have him make a copper axe, then chop an Ironbark tree. S.axeQ (new field): 'need', then 'done'.
function toughWood(need) { toolBack();
  if (need === 'iron_axe') { const first = !S.axeQ2; if (first) { S.axeQ2 = 'need'; save(); questUi(); }   /* Swamp Timber (the loot plan): Mirewillow wants an iron axe; S.axeQ2 (new field) */
    toast(first ? 'Mirewillow is too springy for your axe! New quest: Swamp Timber.' : 'Mirewillow needs an iron axe. Bram can make one from your copper axe.', 3000); return true; }
  const first = !S.axeQ; if (first) { S.axeQ = 'need'; save(); questUi(); }
  toast(first ? 'Ironbark is too tough for your old axe! New quest: Tougher Than Timber.' : `Too tough for your old axe. ${smithBuilt() ? 'Bram can make you a copper axe.' : "Bram could make a copper axe, once his smithy is built."}`, 3000); return true; }
function axeDone(need) { if (need === 'iron_axe') { if (S.axeQ2 === 'need') { S.axeQ2 = 'done'; save(); questUi(); setTimeout(() => toast('Quest complete: Swamp Timber.', 2600), 600); } return; }
  if (S.axeQ !== 'need') return; S.axeQ = 'done'; save(); questUi(); setTimeout(() => toast('Quest complete: Tougher Than Timber.', 2600), 600); }
const smithBuilt = () => resState('bram') === 'resident';
function axeQuest() { if (S.axeQ !== 'need' || !smithBuilt()) return ''; const has = hasTool('copper_axe');
  return `<b>Tougher Than Timber</b><div>Ironbark needs a sharper axe</div><small class="ok">✓ Bram's smithy is open</small><small class="${has ? 'ok' : ''}">${has ? '✓' : '•'} Have Bram make you a copper axe <span style="opacity:.75">(your axe, 2 copper bars, 5 wood)</span></small><small>• Chop an Ironbark tree</small>`; }
// The rescues (6 Dec 2026, the developer's ask: a quest to rescue each villager; the last, Abel, is the Bramble Chief's prisoner). Once Bram's
// smithy stands, each run holds the next one: Iris, then (after her herbs) Rowan, then (after his Bloombeasts) Abel in the Chief's glade.
// Each, once home at Hollis's camp, has an introductory quest; S.vq (new field): iris 'herbs' -> 'done'; rowan Bloombeasts freed (a number)
// -> 'done'; abel 'plans' -> 'got' -> 'done'. Their buildings come when their art does.
function rwCaged() { const V = S.villagers || {}, q = S.vq || {};
  if (!V.bram) return 'bram'; if (!smithBuilt()) return null;
  if (!V.iris) return 'iris'; if (!V.rowan) return 'rowan';   /* since 17 Dec 2026 the rescues don't wait on each other's errands (as in the Hollows) */
  return V.abel ? null : 'abel'; }
const VQ_NEED = { iris: 5, rowan: 3 };   /* herbs for Iris, Bloombeasts freed for Rowan */
// Rowan's count (9 Dec 2026, the developer: "it should count if you've freed the bloombeasts before you find him as well as from trainers"):
// every Bloombeast you've ever freed from a cage or taken from a trainer counts, before or after his rescue. stat('freed') counts them from
// now on; for older saves the Bloombeasts you have that aren't starters stand in. The quest reads rowanFreed(), never less than S.vq.rowan.
const freedTotal = () => Math.max(cnt('freed'), monAll().filter(c => c && SPECIES[c.sp] && !STARTERS.includes(SPECIES[c.sp].line || c.sp) && !STARTERS.includes(c.sp)).length);
const rowanFreed = () => { const q = (S.vq || {}).rowan; return typeof q === 'number' ? Math.max(q, freedTotal()) : 0; };
const CAMP_SPOT = { iris: [-3, 4.4], rowan: [-5, 0.8], abel: [1.2, 6.7] };   /* where each waits at Hollis's camp, in tiles from his door */
function vQuest() { const V = S.villagers || {}, q = S.vq || {}; if (!V.bram || !smithBuilt()) return ''; const who = rwCaged();
  const box = (t, sub, ls, rw) => `<b>${t}</b><div>${sub}</div>` + ls.map(([ok, x]) => `<small class="${ok ? 'ok' : ''}">${ok ? '✓' : '•'} ${x}</small>`).join('')
    + (rw ? `<small style="opacity:.75">Reward: ${Object.entries(V_REWARD[rw]).map(([k, n]) => k === 'gold' ? n + 'g' : n + ' ' + itemName(k)).join(', ')}</small>` : '');
  if (who === 'iris') return box('Deeper Roots', 'Another voice beneath the roots', [[0, 'Someone is caged deep in the Rootwood (room 6 or 7)'], [0, 'Find them and set them free']]);
  if (who === 'rowan') return box('Lost in the Thicket', 'Iris heard someone calling', [[0, 'Someone else is caged deep in the Rootwood (room 6 or 7)'], [0, 'Find them and set them free']]);
  if (who === 'abel') return box('The Bramble Chief', "The Chief's prisoner", [[0, `Defeat ${EN.en_orc_chief.name} at the end of the Rootwood`], [0, 'Free the one it holds captive']]);
  return ''; }
// the Rootwood villagers' errands are side quests since 17 Dec 2026 (each one still readies that villager's home, and so Rootwood Restored)
function vSide() { const V = S.villagers || {}, q = S.vq || {}, out = []; if (!V.bram || !smithBuilt()) return out;
  const box = (t, sub, ls, rw) => `<b>${t}</b><div>${sub}</div>` + ls.map(([ok, x]) => `<small class="${ok ? 'ok' : ''}">${ok ? '✓' : '•'} ${x}</small>`).join('')
    + (rw ? `<small style="opacity:.75">Reward: ${Object.entries(V_REWARD[rw]).map(([k, n]) => k === 'gold' ? n + 'g' : n + ' ' + itemName(k)).join(', ')}</small>` : '');
  if (V.iris && q.iris === 'herbs') { const n = invCount('herb'); out.push(['v_iris', box('Gather Medicinal Herbs', "Iris's medicine", [[n >= VQ_NEED.iris, `Pick Medicinal Herbs in the Rootwood (${Math.min(n, VQ_NEED.iris)}/${VQ_NEED.iris})`], [0, "Bring them to Iris at Hollis's camp"]], 'iris')]); }
  if (V.rowan && typeof q.rowan === 'number') out.push(['v_rowan', box('Find the Missing Companions', "Rowan's scattered herd", [[rowanFreed() >= VQ_NEED.rowan, `Free Bloombeasts from cages or trainers (${Math.min(rowanFreed(), VQ_NEED.rowan)}/${VQ_NEED.rowan})`], [0, "Tell Rowan at Hollis's camp"]], 'rowan')]);
  if (V.abel && (q.abel === 'plans' || q.abel === 'got')) out.push(['v_abel', box('Recover the Building Plans', "Abel's plans", [[q.abel === 'got', 'Find the plans in an old ruin in the Rootwood'], [0, "Bring them to Abel at Hollis's camp"]], 'abel')]);
  return out; }
// talking to Iris, Rowan or Abel at the camp: their quest, then a word about their trade
const V_CHAT = {
  iris: ["{happy}Herbs, a clean pot and a steady hand. That's all medicine really is.", "{think}When we've a proper clinic, I'll make salves for you and medicine for your Bloombeasts.", "{worried}Do be careful down there. I can mend most things, but I'd rather not have to."],
  rowan: ["{happy}Every Bloombeast has its own way of saying thank you. Learn it and they'll follow you anywhere.", "{think}Give me a bit of land and some fencing, and I'll make a ranch your Bloombeasts will love.", "{laugh}Hollis keeps trying to feed mine his turnips. They're too polite to say no."],
  abel: ["{happy}Give me timber, stone and a straight line, and I'll give you a town.", "{think}Your buildings could be bigger and better. Once I've a workshop, I'll show you how.", "{laugh}I measured Hollis's tent while he slept. It's lopsided. Don't tell him."],
};
// what each gives when their introductory quest is done (6 Dec 2026, the developer's ask: modest, and fitting the person)
const V_REWARD = { iris: { gold: 100, veg_soup: 3 }, rowan: { gold: 100, veg_biscuit: 5 }, abel: { gold: 150, chest: 1, ironbark_log: 5 } };
const V_GIFT = { iris: "{happy}And take some soup. I made a pot while you were out: healer's orders.", rowan: "{wink}Take these biscuits too. Mine won't miss a few.", abel: "{happy}Here: a chest I knocked together, and some Ironbark offcuts. Payment on account." };
function villagerTalk(sc, id) { if (keepsake(sc, id)) return true; if (shTalk(sc, id)) return true; const q = S.vq = S.vq || {}, first = VILLAGER[id].split(' ')[0], talk = (ls, done) => sc.guideTalk(ls, done, first), Rw = V_REWARD[id];
    const room = () => Object.keys(Rw).every(k => k === 'gold' || invRoom(k, Rw[k]));
    const finish = (title, ls) => { ls[ls.length - 1] = [...ls[ls.length - 1], V_GIFT[id]]; save(); ui(); questUi();
      talk(ls, () => { for (const [k, n] of Object.entries(Rw)) { if (k === 'gold') S.gold += n; else addItem(k, n); } save(); ui();
        sfx('coin'); const got = Object.entries(Rw).map(([k, n]) => k === 'gold' ? `+${n}g` : `+${n} ${itemName(k)}`).join('   ');   /* after any note the new things bring up (the heal button) */
        setTimeout(() => toast(got, 2600), 1800); setTimeout(() => toast(`Quest complete: ${title}.`, 2600), 4500); }); };
    const full = () => talk([[`{think}Make a little room in your inventory first. I've something for you.`]]);
  if (id === 'iris' && q.iris === 'herbs') { const n = invCount('herb');
    if (n >= VQ_NEED.iris) { if (!room()) return full(); invRemove('herb', VQ_NEED.iris); q.iris = 'done'; return finish('Gather Medicinal Herbs', [["{happy}Oh, these are perfect! Fresh as anything.", "{idea}With these I can make salves again. You'd be amazed what a little green can mend."], ["{think}I heard another voice while I was caged, you know. Somebody calling for their animals.", "{worried}If you go back down, keep an ear out."]]); }
    return talk([["{think}Medicinal Herb grows in lilac patches all over the Rootwood.", `{happy}Bring me ${VQ_NEED.iris}, and I can start making medicine again. You've ${n} so far.`]]); }
  if (id === 'rowan' && typeof q.rowan === 'number') {
    if (rowanFreed() >= VQ_NEED.rowan) { if (!room()) return full(); q.rowan = 'done'; return finish('Find the Missing Companions', [["{happy}You found them! Every one safe and sound.", "{laugh}I knew you had a way with Bloombeasts the moment I saw yours."], ["{worried}There's one more thing. The goblins took someone else down to the Chief's glade, at the very end of the Rootwood.", "{think}Abel, our carpenter. If anyone can get him back, it's you."]]); }
    return talk([["{think}The goblins caged Bloombeasts all over the Rootwood. Look for the thorn cages, and the trainers who treat theirs like servants.", `{happy}Free ${VQ_NEED.rowan} and the herd will start to come home. That's ${rowanFreed()} so far, counting any you'd already saved.`]]); }
  if (id === 'abel' && (q.abel === 'plans' || q.abel === 'got')) {
    if (q.abel === 'got') { if (!room()) return full(); q.abel = 'done'; return finish('Recover the Building Plans', [["{shock}My plans! Not a page missing.", "{happy}Houses, a workshop, even a proper town hall. It's all in here."], ["{idea}When there's a spot for a workshop, I'll start putting this valley back together. Board by board."]]); }
    return talk([["{worried}The goblins carried my plans off to one of the old ruins in the Rootwood.", "{think}Rolled-up sheets, covered in blue lines. You can't miss them."]]); }
  talk([[V_CHAT[id][Math.floor(Math.random() * V_CHAT[id].length)]]]); }
const homeQuest = () => (homeQuests()[0] || [, ''])[1];
function homeQuests() { const out = []; for (const id of Object.keys(RESIDENTS)) { if (!(S.villagers && S.villagers[id])) continue;
    const R = RESIDENTS[id], B = TOWN_B[R.b], st = resState(id), following = window.scene && scene.resFollow === id;
    if (st === 'resident' || st === 'tutorial') continue;
    const head = `<b>A Place for ${R.first} to Call Home</b><div>${B.name}</div>`;
    if (st === 'construction') { out.push([id, head + `<small class="ok">✓ Spot chosen and paid for</small><small>• ${R.first}'s ${R.place || R.what} will be built overnight</small>`]); continue; }
    const need = Object.entries(B.cost || {}).map(([k, n]) => { const have = k === 'gold' ? S.gold : invCount(k), ok = have >= n;
      return `<small class="${ok ? 'ok' : ''}">${ok ? '✓' : '•'} ${k === 'gold' ? n + 'g' : n + ' ' + itemName(k)} <span style="opacity:.75">(${Math.min(have, n)}/${n})</span></small>`; }).join('');
    const axe = id === 'bram' && S.axeQ === 'need' ? `<small>• Then have Bram make a copper axe for the Ironbark</small>` : '';
    out.push([id, head + need + axe + (following ? `<small>• Lead ${R.first} to the town grounds (east of your farm) and talk to ${R.first} on a good spot</small>` : `<small>• Talk to ${R.first} at Hollis's camp</small>`)]); }
  return out; }
const resState = id => { const r = resRec(id); return r && r.state ? r.state : RESIDENTS[id].ready() ? 'ready' : 'tutorial'; };
const inTownXY = (x, y) => x >= TOWN.x0 && x <= TOWN.x1 && y >= TOWN.y0 && y <= TOWN.y1;
const costText = c => Object.entries(c).map(([k, n]) => k === 'gold' ? n + 'g' : `${n} ${itemName(k).toLowerCase()}`).join(', ');
const costLack = c => Object.entries(c).filter(([k, n]) => k === 'gold' ? S.gold < n : matHave(k) < n).map(([k, n]) => k === 'gold' ? `${n - S.gold}g` : `${n - matHave(k)} ${itemName(k).toLowerCase()}`);
const costPay = c => { for (const [k, n] of Object.entries(c)) { if (k === 'gold') S.gold -= n; else matTake(k, n); } };
// going in at the door of a resident's building that has a room (once it is built)
function shopOf(id) { const r = resRec(id), B = r && TOWN_B[r.b]; return r && r.state === 'resident' && B && B.inside && window.scene && scene.textures.exists(B.inside.img) ? B : null; }
function enterShop(sc, id) { if (sc.going || sc.sleeping || !shopOf(id)) return false; sc.going = true; fadeThen(() => { sc.going = false; window._shop = id; save(); sc.scene.start('shop'); }); return true; }
function townDoorOf(x, y) { for (const [id, r] of Object.entries(S.res || {})) { const B = r.x != null && TOWN_B[r.b]; if (B && x === r.x + B.door && y === r.y + B.h - 1) return id; } return null; }
// the buildings: drawn with the farm's own sites, so they fade when you walk behind them. One still being built is drawn dim and blue.
function townDraw(sc) {
  for (const g of sc.porchLights || []) glowOff(sc, g);
  sc.porchLights = [];
  for (const r of Object.values(S.res || {})) { const B = r.x != null && TOWN_B[r.b]; if (!B || !sc.textures.exists(B.img)) continue;
    const im = sc.add.image(r.x * T, (r.y + B.h) * T, B.img).setOrigin(0, 1).setDepth((r.y + B.h) * T - 1); if (r.state === 'construction') im.setTint(0x8798C4); sc.siteSpr.push(im);
    if (r.state === 'resident') {
      const lamp = softGlow(sc, (r.x+B.door+.5)*T, (r.y+B.h)*T-21, 0xFFD27A, (r.y+B.h)*T);
      sc.porchLights.push(lamp);
      for (const part of [lamp, lamp.heart, lamp.night]) part.setVisible(S.time >= 1080 || S.time < 360);
    }
  }
}
// The notice board (7 Dec 2026, the developer's ask; no friendship): once a villager lives in town, a board stands where the road's spur
// meets the town ground (or the nearest clear spot). Each morning it holds up to BOARD_N requests, one from each of Hollis and the
// villagers who've moved in, picked from BOARD_REQ; delivering pays BOARD_PAY of the items' sell price in gold. S.board (new field):
// { day, list: [{ who, id, n, gold, done }] }. Numbers are the developer's to tune.
const BOARD_N = 3, BOARD_PAY = 2;   /* 2 (was 1.6): the economy check, 10 Dec 2026 */
// town orders (farm-tie-in, 8 Dec 2026): fill ORDER_N of someone's board requests and you're a regular, which improves what they offer.
// S.orders (new field): who -> requests filled. Starting values, the developer's to tune.
// the developer, 8 Dec 2026: a regular takes 10 requests; at 5 they thank you with a Runestone, at 10 with something rare from their trade (ORDER_GIFT)
const ORDER_HALF = 5, ORDER_GIFT = { hollis: { seed_glowroot: 5, ironbark_seed: 3 }, bram: { gold_bar: 2, crystal: 2 }, iris: { glow_stew: 3, glow_treat: 3 },
  rowan: { glow_treat: 8 }, abel: { ironbark_log: 20, iron_bar: 3 } };
const ORDER_N = 10, ORDER_PERK = { hollis: 'Every board request pays 25% more', bram: "Bram's shop stocks twice as much each day", iris: 'Your meals heal 15% more',
  rowan: 'The ranch trains your other Bloombeasts 50% harder', abel: "Abel's building work costs 20% less gold" };
const regular = id => ((S.orders || {})[id] || 0) >= ORDER_N;
// the thank-you at 5 (a Common Runestone) and at 10 (ORDER_GIFT and the regular's bonus); anything that doesn't fit waits in S.orderGift (new field)
function orderGift(who, n) { const nm = BOARD_WHO(who), G = S.orderGift = S.orderGift || [];
  if (n === ORDER_HALF) { const els = Object.keys(RUNE_GEM), r = runeId(els[Math.floor(Math.random() * els.length)], 0); G.push({ [r]: 1 }); setTimeout(() => toast(`${nm} left you a thank-you: ${itemName(r)}.`, 3400), 2100); }
  if (n === ORDER_N) { G.push({ ...(ORDER_GIFT[who] || {}) }); setTimeout(() => toast(`${nm} counts you a regular now. ${ORDER_PERK[who] || ''}. And a gift: ${Object.entries(ORDER_GIFT[who] || {}).map(([k, c]) => `${c} ${itemName(k)}`).join(', ')}.`, 4600), 2100); }
  orderGiftGive(); }
function orderGiftGive() { const G = S.orderGift || []; while (G.length) { const g = G[0]; if (!Object.entries(g).every(([k, c]) => invRoom(k, c))) { toast('A thank-you gift is waiting for room in your inventory.', 2200); break; }
    for (const [k, c] of Object.entries(g)) addItem(k, c); G.shift(); } save(); ui(); }
const orderLine = () => { const who = Object.keys(ORDER_PERK).filter(id => id === 'hollis' || ((S.res || {})[id] && S.res[id].state === 'resident')); if (!who.length) return '';
  return `<p style="font-size:12px;opacity:.85">Fill ${ORDER_HALF} of someone's requests for a thank-you, ${ORDER_N} to become a regular: ${who.map(id => `${BOARD_WHO(id)} ${regular(id) ? '✓' : `${Math.min(ORDER_N, (S.orders || {})[id] || 0)}/${ORDER_N}`}`).join(' · ')}</p>`; };
const BOARD_REQ = {
  hollis: [['turnip', 5], ['carrot', 4], ['potato', 4], ['tomato', 3], ['cabbage', 3], ['corn', 2], ['strawberry', 2], ['pumpkin', 1], ['egg', 4], ['roast_turnip', 2], ['berry_tart', 1]],   /* dishes added 10 Dec 2026 */
  bram: [['copper_ore', 8], ['iron_ore', 5], ['stone', 40], ['coal', 6], ['copper_bar', 2], ['wood', 40], ['corn_chowder', 1], ['jacket_potato', 2]],
  iris: [['herb', 6], ['wild_mushroom', 4], ['hearthberry', 5], ['carrot', 3], ['dandelion', 4], ['veg_soup', 1], ['herb_broth', 1]],
  rowan: [['kibble', 3], ['veg_biscuit', 2], ['hay', 10], ['carrot', 4], ['wool', 2], ['pumpkin', 1], ['cabbage_rolls', 1], ['glazed_carrots', 1]],
  abel: [['ironbark_log', 8], ['wood', 50], ['fiber', 30], ['stone', 30], ['copper_bar', 2], ['pumpkin_pie', 1], ['tomato_salad', 1]],
};
const BOARD_WHO = id => id === 'hollis' ? 'Hollis' : (RESIDENTS[id] || {}).first || id;
const boardOn = () => Object.entries(S.res || {}).some(([id, r]) => r && r.state === 'resident');
const boardAt = (x, y, all) => { if (!boardOn()) return false; const at = boardSpot(); return !!at && x >= at[0] && x < at[0] + 2 && (all ? y >= at[1] && y <= at[1] + 1 : y === at[1] + 1); };   /* the bottom row is solid; `all` = both rows (kept clear of buildings) */
// The town's notice board is an object you can move (11 Dec 2026, the developer: "I should be able to move this notice board the same as
// anything else by hitting it with my pickaxe"): `town_board` in S.objs, picked up with the pickaxe or axe and placed like any 2-tile piece.
// Older saves had it fixed at S.boardAt (kept, never removed); boardMigrate turns that spot into the object once (S.boardObj, new field).
ITEMS.town_board = { name: 'Town Notice Board', icon: 'o_noticeboard', place: 'obj', w: 2, stack: 1, desc: "The valley's notice board: requests and bounties go up on it every morning. Place it anywhere; hit it with the pickaxe to move it." };
const boardKey = () => Object.keys(S.objs || {}).find(k => S.objs[k] && S.objs[k].t === 'town_board');
function boardMigrate() { if (S.boardObj || !boardOn()) return; const at = S.boardAt || boardAuto(); if (!at) return; S.boardObj = 1; const k = at[0] + ',' + (at[1] + 1), k2 = (at[0] + 1) + ',' + (at[1] + 1);
  if (S.objs[k] || S.objs[k2]) { invAdd('town_board', 1); return; }   /* its spot was taken: it waits in the inventory */
  S.objs[k] = { t: 'town_board', day: S.day, last: S.day }; S.objs[k2] = { part: k }; const sc = window.scene; if (sc && sc.drawObj && sc.objSpr) sc.drawObj(k); }
function boardSpot() { if (!boardOn()) return null; boardMigrate(); const k = boardKey(); if (!k) return null; const [x, y] = k.split(',').map(Number); return [x, y - 1]; }
function boardAuto() { if (!boardOn()) return null; const taken = (x, y) => Object.values(S.res || {}).some(r => { const B = r && r.x != null && TOWN_B[r.b]; return B && x >= r.x - 1 && x <= r.x + B.w && y >= r.y - 1 && y <= r.y + B.h + 1; });
  for (const [x, y] of [[86, 57], [83, 57], [83, 52], [83, 62], [86, 48], [90, 57], [83, 44], [83, 68]]) { let ok = true; for (let j = 0; j <= 1 && ok; j++) for (let i = 0; i < 2 && ok; i++) if (taken(x + i, y + j) || solid[y + j][x + i] || debAt(x + i, y + j)) ok = false; if (ok) return S.boardAt = [x, y]; }   /* chosen once (S.boardAt), then made an object by boardMigrate */
  return null; }
function boardToday() { const B = S.board; if (B && B.day === S.day) return B.list;
  const who = ['hollis', ...Object.keys(RESIDENTS).filter(id => (S.res || {})[id] && S.res[id].state === 'resident')], r = mulberry((S.day * 7919 + 17) >>> 0), list = [];
  for (const w of rwShuffle(who, r)) { if (list.length >= BOARD_N) break; const opts = (BOARD_REQ[w] || []).filter(([id]) => ITEMS[id] && ITEMS[id].sell); if (!opts.length) continue;
    const [id, n] = opts[Math.floor(r() * opts.length)]; list.push({ who: w, id, n, gold: Math.max(40, Math.round(ITEMS[id].sell * n * BOARD_PAY / 5) * 5), done: false }); }
  S.board = { day: S.day, list }; save(); return list; }
function openBoard() { if ((S.orderGift || []).length) orderGiftGive(); const list = boardToday();
  const card = (q, i) => { const have = matHave(q.id), ok = !q.done && have >= q.n; return `<div class="row shop"><img src="${ASSETS[itemIcon(q.id)] || ''}" style="width:28px;image-rendering:pixelated"><span><b>${BOARD_WHO(q.who)}</b> needs ${q.n} ${itemName(q.id)}<br><small>${q.done ? '✓ Delivered' : `You have ${have} · pays ${q.gold}g`}</small></span>${q.done ? '' : `<button class="mbtn${ok ? ' go' : ''}" data-q="${i}" ${ok ? '' : 'disabled'}>Deliver</button>`}</div>`; };
  const draw = () => modal(`<h2>Notice board</h2><p>Requests from the valley. New ones go up every morning.</p>${orderLine()}${list.length ? list.map(card).join('') : '<p><i>Nothing pinned up today.</i></p>'}${bountyHtml()}<div class="row" style="justify-content:flex-end"><button class="mbtn" id="mClose">Close</button></div>`, () => {
    $('mClose').onclick = closeModal; bountyBind(draw); document.querySelectorAll('#modal [data-q]').forEach(b => b.onclick = () => { const q = list[+b.dataset.q]; if (!q || q.done || matHave(q.id) < q.n) return;
      matTake(q.id, q.n); q.done = true; stat('board'); const tg = treatGet(0, 1); const pay = Math.round(q.gold * (regular('hollis') ? 1.25 : 1)); S.gold += pay; sfx('coin'); toast(`${BOARD_WHO(q.who)} paid you ${pay}g${tg ? ' and a Sprout Treat' : ''}.`, 2200);
      { const O = S.orders = S.orders || {}; O[q.who] = (O[q.who] || 0) + 1; orderGift(q.who, O[q.who]); hint('regular'); } ui(); save(); if (list.every(x => x.done)) SND.jingle && SND.jingle('quest'); draw(); }); });
  draw(); }
function boardDraw(sc) { if (sc.boardSpr) { sc.boardSpr.destroy(); sc.boardSpr = null; } if (!boardOn()) return; boardSpot(); const k = boardKey(); if (k && sc.drawObj && sc.objSpr && !sc.objSpr[k]) sc.drawObj(k); }   /* drawn as an object now */
// Establish each resident's starting position before valleyTickLife schedules visits.
function townNpcs(sc) {
  sc.valleyLife = null;
  for (const [id, R] of Object.entries(RESIDENTS)) { const v = sc[R.spr], r = resRec(id), B = r && r.x != null && TOWN_B[r.b]; if (!v || !B) continue;
    v.onWalk = false;
    if (shopOf(id)) { v.setPosition(-999, -999).setVisible(false); if (r.fresh) { delete r.fresh; save(); toast(`${B.name} is open!`, 3200); } continue; }   /* indoors, at work */
    const x = (r.x + B.stand[0]) * T + 8, y = (r.y + B.stand[1]) * T + 14; v.setPosition(x, y).setDepth(y); if (sc.anims.exists(R.anim + 'idle_down')) v.play(R.anim + 'idle_down', true);
    if (r.fresh) { delete r.fresh; save(); toast(`${B.name} is open!`, 3200); } } }
// the one who is following you keeps a little way behind, and is never left stuck behind a tree
function resFollowTick(sc, dt) { const id = sc.resFollow; if (!id) return; const R = RESIDENTS[id], v = sc[R.spr]; if (!v || !v.scene) { sc.resFollow = null; return; }
  const dx = sc.p.x - v.x, dy = sc.p.y - v.y, d = Math.hypot(dx, dy);
  if (d > 26) { const sp = (d > 80 ? 130 : 84) * dt, o = { x: v.x, y: v.y }; sc.moveBy(o, dx / d * sp, dy / d * sp); if (o.x === v.x && o.y === v.y) { o.x += dx / d * sp; o.y += dy / d * sp; }
    v.setPosition(o.x, o.y).setDepth(o.y); v.rdir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'; if (sc.anims.exists(R.anim + 'walk_' + v.rdir)) v.play(R.anim + 'walk_' + v.rdir, true); }
  else if (sc.anims.exists(R.anim + 'idle_' + (v.rdir || 'down'))) v.play(R.anim + 'idle_' + (v.rdir || 'down'), true);
  if (!sc.resTold && inTownXY(sc.p.tx, sc.p.ty)) { sc.resTold = 1; toast(`This is the town ground. Talk to ${R.first} when you've found the spot.`, 3400); } }
// talking to a villager who has a trade: the offer, the choice of spot, the wait while it's built, and their shop
function resTalk(sc, id) { if (sc.resFollow !== id && keepsake(sc, id)) return true; if (sc.resFollow !== id && id === 'rowan' && denGift(sc)) return true; const R = RESIDENTS[id], B = TOWN_B[R.b], st = sc.resFollow === id ? 'following' : resState(id);
  const say = (p, btns, wire) => modal(`<h2>${R.name}</h2><p>${p}</p><div class="row" style="flex-direction:column;align-items:stretch;gap:6px">${btns}</div>`, wire), tell = () => { closeModal(); sc.guideTalk(R.tell, null, R.first); };
  if (st === 'ready') { const ask = () => say(R.offer, `<button class="mbtn go" id="rGo">Find a place for your ${R.place || R.what}</button><button class="mbtn" id="rTell">Tell me about ${R.service[0].toLowerCase()}</button><button class="mbtn" id="rNo">Not just yet</button>`, () => {
      $('rGo').onclick = () => { closeModal(); sc.resFollow = id; sc.resTold = 0; questUi(); toast(`${R.first} is following you. Find a spot on the town ground, then talk to ${R.first}.`, 3600);
        sc.guideTalk([[R.lead]], () => { if (!(S.offered || {})[id + '_tut']) { (S.offered = S.offered || {})[id + '_tut'] = 1; save();
          sc.tutCard('Town restoration', ['Rescued villagers can set up a business once you have learned a little of their trade.', `${R.first} follows you until you choose a suitable spot within the town grounds. Talk to ${R.first} there to place the building.`, 'Buildings cannot overlap existing structures or obstacles.']); } }, R.first); };
      $('rTell').onclick = tell; $('rNo').onclick = closeModal; });
    if (R.offerSeq && !(S.offered || {})[id]) { (S.offered = S.offered || {})[id] = 1; save(); talkSeq(sc, R.offerSeq, ask); } else ask(); return true; }   /* S.offered (new field): the long offer is heard once */
  if (st === 'following') { const here = inTownXY(sc.p.tx, sc.p.ty), lack = costLack(B.cost);
    say(`${here ? R.here : R.away}</p><p style="font-size:13px">${B.name} costs ${costText(B.cost)}, and is built overnight.${lack.length ? ` <b>You still need ${lack.join(', ')}.</b>` : ''}`,
      `${here ? `<button class="mbtn go" id="rHere"${lack.length ? ' disabled' : ''}>Choose the spot</button>` : ''}<button class="mbtn" id="rKeep">Keep looking</button><button class="mbtn" id="rBack">Go back to camp for now</button>`, () => {
      if ($('rHere')) $('rHere').onclick = () => { closeModal(); resPlace(sc, id); }; $('rKeep').onclick = closeModal;
      $('rBack').onclick = () => { closeModal(); resHome(sc, id); questUi(); toast(`${R.first} heads back to camp. The offer stands.`, 2600); }; }); return true; }
  if (st === 'construction') { say(R.building, `<button class="mbtn" id="rTell">Tell me about ${R.service[0].toLowerCase()}</button><button class="mbtn go" id="mClose">OK</button>`, () => { $('rTell').onclick = tell; $('mClose').onclick = closeModal; }); return true; }
  if (st === 'resident') { if (R.runes && runeQuestTalk(sc)) return true; const rn = R.runes && (S.runeQ === 'socket' || S.runeQ === 'done'), gift = resGift(id), ex = R.extra || [];
    say(gift || residentGreeting(sc, id) || (typeof R.open === 'function' ? R.open() : R.open), `<button class="mbtn go" id="rShop">${R.service[0]}</button>${ex.map((e, i) => `<button class="mbtn go" data-ex="${i}">${e[0]}</button>`).join('')}${rn ? '<button class="mbtn go" id="rRune">Runestones</button>' : ''}<button class="mbtn" id="rTell">Tell me about ${R.service[0].toLowerCase()}</button><button class="mbtn" id="mClose">Goodbye</button>`, () => {
      $('rShop').onclick = () => { closeModal(); R.service[1](); }; for (const b of document.querySelectorAll('[data-ex]')) b.onclick = () => { closeModal(); ex[+b.dataset.ex][1](); }; if ($('rRune')) $('rRune').onclick = () => { closeModal(); openRunes('socket'); }; $('rTell').onclick = tell; $('mClose').onclick = closeModal; }); return true; }
  return false; }
// back to where rwValley stands them at camp (cancelling, or leaving the farm, costs nothing and builds nothing)
function resHome(sc, id) { const R = RESIDENTS[id], v = sc[R.spr]; sc.resFollow = null; questUi(); if (!v) return; const [cx, cy] = GUIDE.camp, [dx, dy] = CAMP_SPOT[id] || [2, 0], x = (cx + dx) * T, y = (cy + dy) * T + 2; v.setPosition(x, y).setDepth(y); if (sc.anims.exists(R.anim + 'idle_down')) v.play(R.anim + 'idle_down', true); }
// a tidy yard (17 Dec 2026, a look at the town: ferns and stones grew right up to the walls and doorsteps): weeds and loose stones within a tile of
// a building, and two rows in front of its door, are cleared; trees and boulders stay. Old saves get theirs when the farm next loads.
function townTidy() { for (const r of Object.values(S.res || {})) { const B = r && r.x != null && TOWN_B[r.b]; if (!B) continue;
  const at = (x, y) => { const d = debAt(x, y); if (!d || d.gone || DEBRIS[d.k].tree || DEBRIS[d.k].hp > 2) return; d.gone = true; if (d.spr) { d.spr.destroy(); d.spr = null; }
    if (d.extra) S.extra = S.extra.filter(([a, b]) => a !== d.x || b !== d.y); else S.cleared[d.x + ',' + d.y] = 'gone'; };
  for (let j = -1; j <= B.h + 1; j++) for (let i = -1; i <= B.w; i++) at(r.x + i, r.y + j);
  const dx = r.x + (B.door || 0); for (let j = B.h + 1; j <= B.h + 2; j++) for (let i = -1; i <= 1; i++) at(dx + i, r.y + j); } }
// choosing the spot: the building's footprint and a row in front of its door must be clear, open ground inside the town. Weeds and
// loose stones in the way are cleared as it goes up; trees, boulders, water, paths, soil, fences and anything you have placed are not.
function resPlace(sc, id) { const R = RESIDENTS[id], B = TOWN_B[R.b]; if (resRec(id) && resRec(id).x != null) return;
  const light = d => d && !DEBRIS[d.k].tree && DEBRIS[d.k].hp <= 2;
  sc.pickSpot({ w: B.w, h: B.h + 1, img: [B.img, 0, B.h], near: inTownXY(sc.p.tx, sc.p.ty) ? null : [Math.round((TOWN.x0 + TOWN.x1) / 2), Math.round((TOWN.y0 + TOWN.y1) / 2)], title: `${B.name}: drag the map to move it, then Place. Costs ${costText(B.cost)}.`, why: 'It needs clear, open ground inside the town (the red squares are in the way)',
    bad: (x, y) => { const k = x + ',' + y, d = debAt(x, y); return !inTownXY(x, y) || solid[y][x] || !!ter[y][x] || (d && !light(d)) || !!S.objs[k] || !!S.soil[k] || !!S.fences[k] || !!S.paths[k] || dynBlock(x, y) || boardAt(x, y, 1); },
    done: (x0, y0) => { if (resRec(id) && resRec(id).x != null) return; if (costLack(B.cost).length) return toast('You no longer have what it costs.');
      costPay(B.cost);
      for (let j = 0; j < B.h + 1; j++) for (let i = 0; i < B.w; i++) { const d = debAt(x0 + i, y0 + j); if (!d) continue; d.gone = true; if (d.spr) { d.spr.destroy(); d.spr = null; } if (d.extra) S.extra = S.extra.filter(([x, y]) => x !== d.x || y !== d.y); else S.cleared[d.x + ',' + d.y] = 'gone'; }
      (S.res = S.res || {})[id] = { state: 'construction', b: R.b, x: x0, y: y0, day: S.day }; townTidy(); sc.resFollow = null; save(); ui(); sc.drawSites(); townNpcs(sc);
      if (sc.p.tx >= x0 && sc.p.tx < x0 + B.w && sc.p.ty >= y0 && sc.p.ty < y0 + B.h) sc.setTile(x0 + B.door, y0 + B.h);   /* you are never walled in */
      questUi(); toast(`${B.name} will be built overnight. ${R.first} is staying with it.`, 3400); if (R.placed) sc.guideTalk(R.placed, null, R.first); } });
}
// ---------- Runestones at Bram's (combat phase 2, 5 Dec 2026) ----------
// The quest "Power Within the Stone" (S.runeQ, a new save field: 'stone' find one, 'socket' set it in a weapon, 'done'). A guardian you beat
// before the quest, or a stone you already hold, counts, so nothing blocks you; the first-win stone is only ever given once (S.runeFirst).
function runeGift(region) { (S.runeFirst = S.runeFirst || {})[region] = 1; const id = runeId(RUNE_REGION[region], RUNE_FIRST_R); addItem(id, 1); return id; }
function runeQuestTalk(sc) { const B = n => sc.guideTalk(n, () => questUi(), 'Bram');
  if (!S.runeQ) { S.runeQ = 'stone'; const lines = [["{think}Tell me, have you come across any unusual gemstones beneath the roots?", "{idea}Runestones, we used to call them. Each holds a different kind of elemental power."],
      ["{happy}With the right tools, I can bind that power to a weapon.", "{think}Fire, frost, lightning... depends on the stone.", "{laugh}Makes a perfectly ordinary sword considerably less ordinary."], ["{happy}Bring me a Runestone when you find one, and I'll show you how it's done."]];
    if (hasRune()) { S.runeQ = 'socket'; lines.push(["{happy}Wait, you've one already! Hand it here and pick a weapon."]); }
    else if (skS().bosses.rootwood && !(S.runeFirst || {}).rootwood) { const id = runeGift('rootwood'); S.runeQ = 'socket'; lines.push([`{idea}You've beaten the Chief already? Then you'll have walked right past these. I picked this up on the way out of that place: a ${itemName(id)}. Pick a weapon and I'll set it.`]); }
    save(); toast('New quest: Power Within the Stone', 2600); B(lines); return true; }
  if (S.runeQ === 'stone' && hasRune()) { S.runeQ = 'socket'; save(); sc.guideTalk([["{happy}That's one of them all right. Feel how warm it is? Choose a weapon and I'll set it in."]], () => { questUi(); openRunes('socket'); }, 'Bram'); return true; }
  if (S.runeQ === 'stone') { B([["{think}No stone yet? They gather where the Rootwood is oldest. The Chief at the bottom will have one, I'd wager."]]); return true; }
  return false; }
const runeDone = () => { if (S.runeQ !== 'socket') return false; S.runeQ = 'done'; save(); questUi();
  setTimeout(() => scene.guideTalk([["{happy}There. Elemental power, bound straight into the weapon.", "{idea}If you find three stones of the same kind and quality, I can refine them into something stronger.", "{think}Keep hold of the weaker ones. Even a small stone has its uses."]],
    () => { openRunes('socket'); toast('Quest complete: Power Within the Stone. Runestone socketing and refinement unlocked.', 3400); }, 'Bram'), 300); return true; };
const runeLine = id => { const g = runeOf(id); return g ? `+${g.pct * 100}% of each hit as ${g.el}, ${g.ch * 100}% ${STATUS[EL.status[g.el]].name}` : ''; };
const runeImg = id => `<img src="${ASSETS[itemIcon(id)]}" alt="" style="width:36px;height:36px;image-rendering:pixelated">`;
// the Runestones window: Socket (set, swap or take out a stone; the gem always comes back whole) and Refine (three alike and a fee make one
// of the next rarity, nothing random). Every change checks first and then happens all at once, so nothing is lost on a full bag.
function openRunes(tab, pickW) { tab = tab || 'socket';   /* opens on Socket */
  const refineOn = S.runeQ === 'done', tabs = `<div class="pkt"><button class="${tab === 'socket' ? 'on' : ''}" data-rt="socket">Socket</button><button class="${tab === 'refine' ? 'on' : ''}" data-rt="refine"${refineOn ? '' : ' disabled title="Finish Power Within the Stone first"'}>Refine</button></div>`;   /* the same tabs as every pick menu */
  const gems = [...new Set(S.inv.filter(q => q && runeOf(q.id)).map(q => q.id))].sort((a, b) => runeOf(b).r - runeOf(a).r || a.localeCompare(b));
  let body = '';
  if (tab === 'socket' && pickW) { const W = WEAPONS[pickW], cur = sockOf(pickW);
    body = `<p>Choose a stone for your <b>${W.name}</b>${cur ? ` (it holds a ${itemName(cur)}, which comes back to your inventory)` : ''}.</p>` + (gems.length ? gems.map(g => { const G = runeOf(g);
      return `<div class="row shop">${runeImg(g)}<span>${itemName(g)} ×${invCount(g)}<br><small>${runeLine(g)}. With its ${W.atk} attack: +${Math.max(1, Math.round(W.atk * G.pct))} ${G.el} on each hit.</small></span><button class="mbtn go" data-set="${g}">Set</button></div>`; }).join('') : '<p style="opacity:.75">You have no Runestones in your inventory.</p>') + '<div class="row"><button class="mbtn" data-back="1">Back</button></div>';
  } else if (tab === 'socket') { const ws = [...new Set(S.inv.filter(q => q && ITEMS[q.id] && ITEMS[q.id].weapon && WEAPONS[q.id] && !WEAPONS[q.id].el).map(q => q.id))];   /* elemental weapons carry their own element */
    body = `<p style="font-size:13px">Each weapon has one socket. A stone adds its element to every hit and can leave its status. Stones can be swapped or taken out here at any time, and always come back whole.</p>` + (ws.length ? ws.map(w => { const cur = sockOf(w);
      return `<div class="row shop"><img src="${ASSETS[itemIcon(w)]}" alt="" style="width:32px;height:32px;image-rendering:pixelated"><span><b>${WEAPONS[w].name}</b><br><small>${cur ? `${itemName(cur)}: ${runeLine(cur)}` : 'Empty socket'}</small></span>${cur ? runeImg(cur) : ''}<button class="mbtn go" data-pick="${w}">${cur ? 'Swap' : 'Set a stone'}</button>${cur ? `<button class="mbtn" data-out="${w}">Take out</button>` : ''}</div>`; }).join('') : '<p style="opacity:.75">Carry a weapon to set a stone in it.</p>');
  } else { body = `<p style="font-size:13px">Three stones of the same element and rarity, and a fee, make one stone of the next rarity. Legendary is the highest.</p>` + (gems.length ? gems.map(g => { const G = runeOf(g), n = invCount(g), nx = G.r < 4 ? runeId(G.el, G.r + 1) : null;
      const why = !nx ? 'Legendary is the highest' : n < 3 ? `Needs 3 (you have ${n})` : S.gold < G.fee ? `Needs ${G.fee}g` : '';
      return `<div class="row shop">${runeImg(g)}<span>${itemName(g)} ×${n}<br><small>${nx ? `3 + ${G.fee}g → ${itemName(nx)}` : 'Cannot be refined further'}${why ? ` · ${why}` : ''}</small></span>${nx ? `<button class="mbtn go" data-ref="${g}"${why ? ' disabled' : ''}>Refine</button>` : ''}</div>`; }).join('') : '<p style="opacity:.75">You have no Runestones in your inventory.</p>'); }
  questUi(); modal(`<h2>Runestones</h2>${tabs}${body}${closeBtn}`, () => { $('mClose').onclick = closeModal;
    $('mbox').onclick = e => { const t = e.target.closest('button'); if (!t || t.disabled) return; const d = t.dataset;
      if (d.rt) return openRunes(d.rt); if (d.back) return openRunes('socket'); if (d.pick) return openRunes('socket', d.pick);
      if (d.out) { const g = sockOf(d.out); if (!g) return; if (!invRoom(g)) return toast('Your inventory is full!'); delete S.sock[d.out]; addItem(g, 1); save(); ui(); toast(`Took the ${itemName(g)} out.`); return openRunes('socket'); }
      if (d.set && pickW) { const g = d.set, old = sockOf(pickW); if (!invCount(g)) return;
        if (old && invCount(g) > 1 && !invRoom(old)) return toast('Your inventory is full!');   /* if this was the last of that stone, its own slot frees up for the old one */
        invRemove(g, 1); if (old) addItem(old, 1); (S.sock = S.sock || {})[pickW] = g; save(); ui(); toast(`${itemName(g)} set in your ${WEAPONS[pickW].name}.`, 2400); if (runeDone()) return closeModal(); return openRunes('socket'); }
      if (d.ref) { const g = d.ref, G = runeOf(g), nx = G && G.r < 4 && runeId(G.el, G.r + 1); if (!nx || invCount(g) < 3 || S.gold < G.fee) return;
        if (!invRoom(nx) && invCount(g) > 3) return toast('Your inventory is full!');
        invRemove(g, 3); S.gold -= G.fee; addItem(nx, 1); save(); ui(); toast(`Refined into a ${itemName(nx)}!`, 2400); return openRunes('refine'); } }; });
}
function openSmithy() { window._smith = 1; window._smithNext = 1; openJournal('craft'); }
// coops and barns can go anywhere on open ground: the whole site (building, pen, manger and sign) moves together
function chooseSiteSpot(id, done) {
  const sc = scene; if (!sc || sc.scene.key !== 'farm') return;
  const st = SITES[id], b0 = siteBox(SITE0[id]), w = b0[2] - b0[0] + 1, h = b0[3] - b0[1] + 1;
  const others = Object.keys(SITES).filter(k => k !== id && S[k]).map(k => siteBox(SITES[k]));
  sc.pickSpot({ w, h, title: `Your ${st.name.toLowerCase()} and its pen: drag the map to move it, then Place.`, img: [st.img, SITE0[id].x - b0[0], SITE0[id].y - b0[1] + st.h],
    bad: (x, y) => { if (solid[y][x] || ter[y][x] || debAt(x, y) || S.objs[x + ',' + y] || S.soil[x + ',' + y] || (S.fences[x + ',' + y])) return true;
      if (x === sc.p.tx && y === sc.p.ty) return true; if (others.some(([a, b, c, d]) => x >= a && x <= c && y >= b && y <= d)) return true;
      return Math.hypot(x - (DOOR.x), y - (DOOR.y)) < 2 || (x >= BIN.x && x <= BIN.x + 1 && y === BIN.y); },
    done: (x0, y0) => { const dx = x0 - b0[0], dy = y0 - b0[1]; shiftSite(id, dx, dy); done([dx, dy]); } });
}
// ---------- tap to walk (the Tap controls) ----------
Object.assign(Farm.prototype, {
  wireTap() {
    this.input.on('pointerdown', ptr => { if (opts.controls !== 'tap' || this.picking || modalOpen() || this.sleeping || (ptr.event && ptr.event.target && ptr.event.target.tagName !== 'CANVAS')) return; this.tapHeld = true; this.tapAt(ptr); });
    this.input.on('pointerup', () => { this.tapHeld = false; });
  },
  tapAt(ptr) {
    const wp = this.cam.getWorldPoint(ptr.x, ptr.y), p = this.p; let tx = Math.floor(wp.x / T), ty = Math.floor(wp.y / T);
    const w = (this.wilds || []).find(q => q.hp > 0 && Math.hypot(q.x - wp.x, q.y - 6 - wp.y) < 14); if (w) { tx = Math.floor(w.x / T); ty = Math.floor((w.y - 2) / T); }
    const h = held(), hid = h && (toolKind(h.id) || h.id), s = S.soil[tx + ',' + ty];
    const useIt = !!w || !this.passable(tx, ty) || (s && (hid === 'can' || (h && ITEMS[hid].seed) || hid === 'pickaxe' || (s.c && cropRipe && cropRipe(s.c)))) || (hid === 'hoe' && Math.abs(tx - p.tx) + Math.abs(ty - p.ty) === 1);
    if (w && h && ITEMS[hid].weapon && WEAPONS[hid].kind !== 'melee') { { const ax = w.x - p.x, ay = w.y - 8 - (p.y - 10), an = Math.hypot(ax, ay) || 1; this.aim = [ax / an, ay / an]; } p.dir = this.dirOf(w.x - p.x, w.y - p.y, p.dir); this.tap = null; return this.use(); }
    if (useIt && Math.abs(tx - p.tx) + Math.abs(ty - p.ty) === 1) { p.dir = this.dirOf(tx - p.tx, ty - p.ty, p.dir); this.tap = { use: [tx, ty], path: [] }; return; }
    const goals = new Set(useIt ? [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => (tx + a) + ',' + (ty + b)) : [tx + ',' + ty]);
    const path = this.findPath(p.tx, p.ty, goals); if (!path) return toast("Can't get there", 700);
    this.tap = { path, use: useIt ? [tx, ty] : null };
  },
  findPath(sx, sy, goals, lim = 6000) { if (goals.has(sx + ',' + sy)) return [];
    const prev = new Map([[sx + ',' + sy, null]]), q = [[sx, sy]]; let n = 0;
    while (q.length && n++ < lim) { const [x, y] = q.shift();
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + a, ny = y + b, k = nx + ',' + ny; if (prev.has(k) || !this.passable(nx, ny)) continue; prev.set(k, x + ',' + y);
        if (goals.has(k)) { const out = []; let c = k; while (c && c !== sx + ',' + sy) { out.unshift(c.split(',').map(Number)); c = prev.get(c); } return out; } q.push([nx, ny]); } }
    return null; },
  moveVec() {
    if (modalOpen() || this.sleeping || (this.picking && opts.controls === 'tap')) return [0, 0];
    const v = stickVec(this); if (v[0] || v[1]) { this.tap = null; const n = Math.hypot(v[0], v[1]); this.aim = [v[0] / n, v[1] / n]; return v; }
    const t = this.tap; if (!t || opts.controls !== 'tap') return [0, 0]; const p = this.p;
    if (t.path.length) { const [nx, ny] = t.path[0]; if (p.tx === nx && p.ty === ny && !p.step) t.path.shift(); else if (!p.step) { if (!this.passable(nx, ny)) { this.tap = null; return [0, 0]; } return [Math.sign(nx - p.tx), Math.sign(ny - p.ty)]; } return [0, 0]; }
    if (p.step || p.act) return [0, 0];
    if (t.use) { const [ux, uy] = t.use; p.dir = this.dirOf(ux - p.tx, uy - p.ty, p.dir); this.pspr.play('f_idle_' + p.dir, true); if (!this.tapHeld) this.tap = null; this.use(); if (this.tapHeld) t.path = []; }
    else this.tap = null;
    return [0, 0]; },
});
function openBag() { sfx('open');
  if (jrOpen()) return J.close(openBag);
  if (bagOpen() || modalOpen()) return;
  let pick = -1, eqPick = null, tab = 'all', drag = null, busy = true;
  const inv = $('inv'), sat = $('satch'), pan = $('ipan');
  for (const [v, k] of [['--panel', 'ui_panel'], ['--plaque', 'ui_plaque'], ['--tab', 'ui_tab'], ['--tabon', 'ui_tab_on'], ['--close', 'ui_close'], ['--closed', 'ui_close_down'], ['--tray', 'ui_tray'],
    ['--slot', 'ui_slot'], ['--goldbar', 'ui_goldbar'], ['--bin', 'ui_bin'], ['--binopen', 'ui_bin_open']]) inv.style.setProperty(v, cssUrl(k));
  // fit the panel to the screen: wide screens put the gear beside a 12-wide grid, tall screens stack it over a 6-wide grid
  const lay = () => { const tall = innerWidth < innerHeight * 1.15, cols = tall ? 6 : 12, nw = tall ? 172 : 352, nh = tall ? 262 : 150;
    const k = Math.max(1.5, Math.min(4, Math.floor(Math.min(innerWidth * .97 / nw, innerHeight * .94 / nh) * 2) / 2));
    inv.style.setProperty('--k', k); inv.style.setProperty('--sl', 20 * k + 'px'); pan.style.setProperty('--cols', cols); pan.style.setProperty('--rows', INV / cols); pan.classList.toggle('tall', tall); return k; };
  const slotBg = (i, s) => { const r = s ? rarity(s.id) : ''; return i === pick ? 'ui_slot_sel' : i === S.sel ? 'ui_slot_hot' : r ? 'ui_slot_' + r : 'ui_slot'; };
  const islot = (i, s) => `<div class="islot" data-i="${i}" style="--slot:${cssUrl(slotBg(i, s))}">${s ? `<img class="px" src="${ASSETS[ITEMS[s.id].icon]}">${s.n > 1 ? `<b>${s.n}</b>` : ''}` : ''}</div>`;
  const render = () => {
    const show = i => tab === 'all' || (S.inv[i] && itemTab(S.inv[i].id) === tab);
    let cells = ''; for (let i = 0; i < INV; i++) { if (!show(i)) continue; cells += islot(i, S.inv[i]); if (tab === 'all' && i === HOT - 1) cells += '<div class="hr"></div>'; }
    if (tab !== 'all' && !cells) cells = '<div style="grid-column:1/-1;opacity:.7;font-size:calc(5.5px*var(--k));padding:calc(4px*var(--k))">Nothing here yet.</div>';
    const eq = EQ_SLOTS.map(([sl, nm]) => { const id = S.equip[sl]; return `<div class="islot" data-eq="${sl}" title="${nm}" style="--slot:${cssUrl(eqPick === sl ? 'ui_slot_sel' : id ? (rarity(id) ? 'ui_slot_' + rarity(id) : 'ui_slot') : ASSETS['ui_eq_' + sl] ? 'ui_eq_' + sl : 'ui_slot')}">${id ? `<img class="px" src="${ASSETS[ITEMS[id].icon]}">` : ''}</div>`; }).join('');
    const s = pick >= 0 ? S.inv[pick] : null, it = s ? ITEMS[s.id] : eqPick ? ITEMS[S.equip[eqPick]] : null;
    const info = it ? `<span><b>${it.name}</b>: ${it.desc || ''}${it.weapon && s && sockOf(s.id) ? ` <b>Runestone:</b> ${itemName(sockOf(s.id))} (+${runeOf(sockOf(s.id)).pct * 100}% ${runeOf(sockOf(s.id)).el}).` : ''}${it.sell ? ` (sells for ${it.sell}g)` : ''}</span>${s && it.eat ? '<button class="ib go" data-act="eat">Eat</button>' : ''}${s && it.mfood ? '<button class="ib go" data-act="eat">Feed</button>' : ''}${s && it.mxp ? '<button class="ib go" data-act="eat">Give</button>' : ''}${s && (it.eat || it.mfood) ? `<button class="ib" data-act="qheal">${S.quickHeal === s.id ? 'Off heal button' : 'Heal button'}</button>` : ''}${s && it.armour ? '<button class="ib go" data-act="wear">Wear</button>' : ''}${eqPick ? '<button class="ib" data-act="off">Take off</button>' : ''}`
      : `<span style="opacity:.8">Tap an item, then tap another slot to move it, or drag it. ${tab === 'all' ? 'The row above the line is your hotbar. ' : ''} Drop things on the bin to throw them away.</span><button class="ib" data-act="sort">↕ Sort</button>`;
    pan.innerHTML = `<div class="top"><div class="plq">Inventory</div><div class="tabs">${BAG_TABS.map(([t, nm, ic]) => `<button class="tab${t === tab ? ' on' : ''}" data-tab="${t}" title="${nm}"><img class="px" src="${ASSETS[ic]}" alt="${nm}"></button>`).join('')}</div><button class="x" data-act="close" title="Close"></button></div>
      <div class="body"><div class="side"><div class="eq">${eq}</div><div class="gb"><div class="gold"><img class="px" src="${ASSETS.ui_pouch}" style="width:calc(16px*var(--k));height:calc(16px*var(--k))"><div class="gbar">${S.gold.toLocaleString()}g</div></div><div class="bin" data-trash="1" title="Throw away"></div></div></div>
      <div class="tray"><div class="grid2">${cells}</div></div></div><div class="info">${info}</div>`;
  };
  const draw = () => { render(); ui(); };
  const move = (a, b) => { if (a === b) return; const A = S.inv[a], B = S.inv[b];
    if (A && B && A.id === B.id) { const k = Math.min(A.n, ITEMS[B.id].stack - B.n); B.n += k; A.n -= k; if (!A.n) S.inv[a] = null; } else { S.inv[a] = B; S.inv[b] = A; } save(); };
  const trash = i => { const s = S.inv[i]; if (!s) return; if (['tree_seed','raid_crystal'].includes(s.id)) return toast('Keep the gift from the tree.'); if (RELICS[s.id]) return toast('Keep your guardian relic.'); if (ITEMS[s.id].tool) return toast("You'll need that. Tools can't be thrown away."); S.inv[i] = null; toast(`Threw away ${s.n} ${itemName(s.id)}`); save(); };
  const fits = (id, sl) => ITEMS[id].armour === sl || (ITEMS[id].armour === 'ring' && (sl === 'ring1' || sl === 'ring2'));
  const wear = (i, want) => { const s = S.inv[i]; if (!s || !ITEMS[s.id].armour) return; const sl = wearSlot(s.id, want), old = S.equip[sl]; S.inv[i] = old ? { id: old, n: 1 } : null; S.equip[sl] = s.id; S.hero.hp = Math.min(S.hero.hp, heroMax()); toast(`Wearing ${itemName(s.id)}`); save(); };
  const takeOff = sl => { const id = S.equip[sl]; if (!id) return; if (!invRoom(id)) return toast('Your inventory is full!'); addItem(id, 1); S.equip[sl] = null; S.hero.hp = Math.min(S.hero.hp, heroMax()); save(); };
  const sortBag = () => { const sl = S.inv; for (let i = 0; i < INV; i++) { const a = sl[i]; if (!a) continue; for (let j = i + 1; j < INV && a.n < ITEMS[a.id].stack; j++) { const b = sl[j]; if (b && b.id === a.id) { const k = Math.min(ITEMS[a.id].stack - a.n, b.n); a.n += k; b.n -= k; if (!b.n) sl[j] = null; } } }
    const cat = id => { const t = ITEMS[id]; return t.tool ? 0 : t.seed ? 1 : CROPS[id] ? 2 : t.place ? 4 : 3; };
    const rest = sl.slice(HOT).filter(Boolean).sort((a, b) => cat(a.id) - cat(b.id) || itemName(a.id).localeCompare(itemName(b.id))); for (let i = HOT; i < INV; i++) sl[i] = rest[i - HOT] || null; save(); };
  pan.onclick = e => { if (busy) return; const b = e.target.closest('[data-tab],[data-act]'); if (!b) return;
    if (b.dataset.tab) { tab = b.dataset.tab; pick = -1; eqPick = null; return draw(); }
    const a = b.dataset.act;
    if (a === 'close') return closeBag();
    if (a === 'eat') { eatHeld(pick); if (!S.inv[pick]) pick = -1; }
    if (a === 'qheal' && S.inv[pick]) { const id = S.inv[pick].id; S.quickHeal = S.quickHeal === id ? '' : id; save(); toast(S.quickHeal ? `${itemName(id)} is on your heal button.` : 'Your heal button is empty.', 2000); }
    if (a === 'wear') { wear(pick); pick = -1; } if (a === 'off') { takeOff(eqPick); eqPick = null; } if (a === 'sort') sortBag(); draw(); };
  pan.onpointerdown = e => { if (busy) return; const el = e.target.closest('.islot,.bin'); if (!el) return; e.preventDefault();
    if (el.dataset.trash) { if (pick >= 0) { trash(pick); pick = -1; draw(); } return; }
    if (el.dataset.eq) { const sl = el.dataset.eq;
      if (pick >= 0 && S.inv[pick] && fits(S.inv[pick].id, sl)) { wear(pick, sl); pick = -1; } else if (pick >= 0) toast("That doesn't go there.");
      else eqPick = eqPick === sl || !S.equip[sl] ? null : sl; return draw(); }
    eqPick = null; drag = { i: +el.dataset.i, x: e.clientX, y: e.clientY, moved: false, ghost: null, has: !!S.inv[+el.dataset.i] }; };
  const onMove = e => { if (!drag || !drag.has) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) { drag.moved = true; pick = -1; const g = document.createElement('img'); g.src = ASSETS[ITEMS[S.inv[drag.i].id].icon]; g.className = 'dragghost'; g.style.zIndex = 30; document.body.appendChild(g); drag.ghost = g; }
    if (drag.ghost) { drag.ghost.style.left = e.clientX + 'px'; drag.ghost.style.top = e.clientY + 'px'; const el = document.elementFromPoint(e.clientX, e.clientY), bin = pan.querySelector('.bin'); if (bin) bin.classList.toggle('hot', !!(el && el.closest('.bin'))); } };
  const onUp = e => { if (!drag) return; const d = drag; drag = null; if (d.ghost) d.ghost.remove();
    if (!d.moved) { if (pick < 0) { if (d.has) pick = d.i; } else { move(pick, d.i); pick = -1; } return draw(); }
    const el = document.elementFromPoint(e.clientX, e.clientY), t = el && el.closest('.islot,.bin,#hotbar .slot');
    if (t && t.dataset.trash) trash(d.i); else if (t && t.dataset.eq) { if (fits(S.inv[d.i].id, t.dataset.eq)) wear(d.i, t.dataset.eq); else toast("That doesn't go there."); }
    else if (t && t.dataset.i !== undefined) move(d.i, +t.dataset.i); draw(); };
  addEventListener('pointermove', onMove); addEventListener('pointerup', onUp);
  inv.onpointerdown = e => { if (!busy && e.target === inv) closeBag(); };
  window._bagHot = e => { const el = e.target.closest('.slot[data-i]'); if (!el || busy) return; eqPick = null; drag = { i: +el.dataset.i, x: e.clientX, y: e.clientY, moved: false, ghost: null, has: !!S.inv[+el.dataset.i] }; };
  document.body.classList.add('bagopen');
  const onResize = () => { lay(); render(); }; addEventListener('resize', onResize);
  // the satchel: from the button to the middle of the screen while its 6 frames play (slow start, quick finish), then the panel grows out of it
  const k = lay(); render(); inv.classList.add('show');
  const btn = $('bBag').getBoundingClientRect(), half = 30 * k, cx = innerWidth / 2 - half, cy = innerHeight / 2 - half;
  const from = `translate(${btn.left + btn.width / 2 - half}px,${btn.top + btn.height / 2 - half}px) scale(${btn.width / (60 * k)})`, mid = `translate(${cx}px,${cy}px) scale(1.12)`, at = `translate(${cx}px,${cy}px) scale(1)`;
  const frames = t => t.forEach((ms, f) => setTimeout(() => { sat.src = ASSETS['ui_bag' + f]; }, ms));
  sat.src = ASSETS.ui_bag0; sat.style.opacity = 1; $('bBag').style.visibility = 'hidden';
  sat.animate([{ transform: from }, { transform: mid, offset: .7 }, { transform: at }], { duration: 300, easing: 'cubic-bezier(.25,.8,.35,1)', fill: 'forwards' });
  frames([0, 110, 175, 220, 255, 285]);
  setTimeout(() => { inv.classList.add('dim'); pan.classList.add('open'); sat.animate([{ opacity: 1, transform: at }, { opacity: 0, transform: `translate(${cx}px,${cy}px) scale(1.25)` }], { duration: 180, easing: 'ease-in', fill: 'forwards' }); }, 290);
  setTimeout(() => { busy = false; }, 420);
  function closeBag() {
    if (busy) return; busy = true; pick = -1; eqPick = null;
    removeEventListener('pointermove', onMove); removeEventListener('pointerup', onUp); removeEventListener('resize', onResize);
    pan.classList.remove('open'); inv.classList.remove('dim');
    const b2 = $('bBag').getBoundingClientRect(), k2 = parseFloat(inv.style.getPropertyValue('--k')), h2 = 30 * k2, c2x = innerWidth / 2 - h2, c2y = innerHeight / 2 - h2;
    const at2 = `translate(${c2x}px,${c2y}px) scale(1)`, home = `translate(${b2.left + b2.width / 2 - h2}px,${b2.top + b2.height / 2 - h2}px) scale(${b2.width / (60 * k2)})`;
    sat.src = ASSETS.ui_bag5; sat.animate([{ opacity: 0, transform: `translate(${c2x}px,${c2y}px) scale(1.2)` }, { opacity: 1, transform: at2, offset: .25 }, { opacity: 1, transform: at2, offset: .55 }, { opacity: 1, transform: home }], { duration: 400, easing: 'ease-in-out', fill: 'forwards' });
    [[120, 4], [150, 3], [175, 2], [195, 1], [215, 0]].forEach(([ms, f]) => setTimeout(() => { sat.src = ASSETS['ui_bag' + f]; }, ms));
    document.body.classList.remove('bagopen'); window._bagHot = null;
    setTimeout(() => { inv.classList.remove('show'); $('bBag').style.visibility = ''; pan.innerHTML = ''; ui(); }, 400);
  }
  window._closeBag = closeBag;
}
addEventListener('keydown', e => { if (J || e.key !== 'Escape') return; const x = $('mbox') && $('mbox').querySelector(':scope > .mx'); if ($('modal').style.display === 'flex' && x) { e.preventDefault(); return x.click(); } if (bagOpen() && window._closeBag) window._closeBag(); });   /* Escape closes a window the same way as its × */   /* the journal handles its own keys (J.key): Escape is Back, Tab closes it */
// Choose your partner (4 Dec 2026, from the user's mock-up): the inside of Hollis's open bag. Three pockets with a starter
// peeking out of each, a card about the chosen one, its name, and Choose. Built from HTML so it fits portrait and landscape.
// A new game asks who you are first (S.hero.name, a new save field; old saves simply have none).
function nameHero(done) {
  const o = document.createElement('div'); o.id = 'bagpick';
  o.innerHTML = `<div class="bp who"><i class="bpflap"><u></u></i><h2 class="bpt">Every journey begins somewhere.</h2>
    <div class="bpn"><label for="hName">What is your name?</label><input class="name" id="hName" maxlength="12" autocomplete="off" autocapitalize="words" spellcheck="false" placeholder="Farmer"></div>
    <button class="bpgo" id="hGo">Begin your journey</button><i class="bpbase"><u></u></i></div>`;
  document.body.appendChild(o); requestAnimationFrame(() => o.classList.add('show'));
  const go = () => { S.hero.name = ($('hName').value.replace(/[<>&"]/g, '').trim() || 'Farmer').slice(0, 12); $('hName').blur(); save(); o.classList.remove('show'); setTimeout(() => { o.remove(); done(); }, 250); };
  $('hGo').onclick = go; $('hName').onkeydown = e => { if (e.key === 'Enter') go(); };
}
function nameMon(done) {
  if (!S.named && !STARTERS.some(sp => SPECIES[sp].name === S.mon.name)) S.mon.name = SPECIES[S.mon.sp || 'flickit'].name;   /* a new game's default name is not one of the three */
  const pick = S.mon.sp || 'flickit', P = SPECIES[pick], wide = innerHeight < 500, old = $('bagpick'), o = old || document.createElement('div'); o.id = 'bagpick';
  const pocket = sp => { const Q = SPECIES[sp]; return `<button class="bpp${sp === pick ? ' on' : ''}" data-sp="${sp}"><span class="pic">${monPortrait(sp, wide ? 50 : 90) || `<img src="${ASSETS['pv_' + sp]}" style="image-rendering:pixelated;height:60px;width:auto">`}</span><span class="pk"><b>${Q.name}</b><small>${Q.type} · ${ROLES[Q.role].name}</small></span></button>`; };
  o.innerHTML = `<div class="bp"><i class="bpflap"><u></u></i>
    <h2 class="bpt">Choose your companion</h2>
    <div class="bpk">${STARTERS.map(pocket).join('')}</div>
    <div class="bpd"><span class="dp">${monPortrait(pick, 90)}</span><div><b>${P.name}</b><span class="bdg"><em class="el">${jIcon(elBadge(P.type))}${P.type}</em><em>${jIcon('role_' + P.role)}${ROLES[P.role].name}</em></span>
      <div class="bpps">${STARTERS.map(sp => { const Q = SPECIES[sp]; return `<p${sp === pick ? '' : ' class="h"'}>${Q.pick || Q.name + ' is ' + Q.blurb} Farm speciality: ${Q.spec || JOBS[Q.type].name}.</p>`; }).join('')}</div></div></div>
    <div class="bpn"><label for="mName">What will you call your new companion?</label><input class="name" id="mName" maxlength="12" value="${S.mon.name}"></div>
    <button class="bpgo" id="mGo">Choose companion</button><i class="bpbase"><u></u></i></div>`;
  if (!old) { document.body.appendChild(o); requestAnimationFrame(() => o.classList.add('show')); }
  for (const b of o.querySelectorAll('[data-sp]')) b.onclick = () => { const was = SPECIES[S.mon.sp || 'flickit'].name, nm = $('mName').value.trim(); S.mon.sp = b.dataset.sp; if (!nm || nm === was) S.mon.name = SPECIES[S.mon.sp].name; else S.mon.name = nm.slice(0, 12); nameMon(done); };
  $('mGo').onclick = () => { S.mon.name = ($('mName').value.trim() || SPECIES[monSp()].name).slice(0, 12); S.named = true; S.starter = S.mon.sp || 'flickit'; if (scene && scene.campMons) scene.campMons(); const sc = scene; if (sc && sc.mspr) { const sp = monSp(); sc.mspr.setTexture('mon_' + sp, 1).setOrigin(.5, spOY(sp)); sc.mspr.sp = sp; } save();
    o.classList.remove('show'); setTimeout(() => { o.remove(); if (done) done(); else toast(dateStr()); }, 250); };
}
const GUIDE = {
  camp: [79.5, 95],   /* at his tent's door (the camp, 5 Dec 2026) */
  hello: [   /* the revised opening (5 Dec 2026): the wolf keeps snapping at him while he talks, and he is frightened */
    ["{shock}Help! Oh, marvellous, someone's home!", "{worried}Would you believe this thing has followed me all the way down the hill? It won't stop biting!"],
    ["{worried}I've tried reasoning with it. Apparently, it's not much of a conversationalist! Ow! Oh, please, somebody make it stop..."],
    ["{idea}My satchel! Of course!", "{worried}I found three young Bloombeasts near the old tree this morning. Poor things were frightened half to death. They're not the only ones!"],
    ["{shock}One of them might be willing to help us. Open the bag, quickly! Please!"],
  ],
  rascals: [["{happy}There you are, you little rascals!", "{laugh}Wouldn't come out for me, would you? Typical!", "{worried}Ow! Quickly now, choose one. My ankles can't take much more of this!"]],
  chosen: () => [[`{happy}Well, would you look at that!`, `{laugh}I've been offering them snacks all morning, and you've won one over without even trying.`, `{happy}Hello, ${S.mon.name}! You've picked yourself a good friend there.`]],
  other: () => [[`{shock}Ah. Yes. Our other visitor.`, `{worried}Oh dear, oh dear. I'll just... stand over here. Go on, ${S.mon.name}!`]],
  saved: () => [   /* scenes 7 and 8 of the revised opening */
    ["{happy}Ha! That's the spirit!", "{laugh}Between the two of you, I might actually survive the rest of the morning!"],
    ["{happy}Goodness, where are my manners? Hollis! Keeper of the Rootgate, occasional gardener and, as you've just witnessed, absolutely dreadful at fighting.", `{think}And you're ${S.hero.name || 'Farmer'}, are you? It's wonderful to meet you properly.`],
    ["{happy}I haven't seen anyone living in this old place for years. It's lovely to see a light in the windows again.", "{think}You've come back to the valley, then?", "{happy}Well, welcome home!"],
    ["{happy}Bloombeasts, we call them. Wonderful creatures, every one of them.", "{idea}Some breathe fire, some command the wind, and others can coax life from the very soil beneath your feet.", "{laugh}Although some are considerably better at getting into trouble than anything else.", `{happy}Look after ${S.mon.name}, and I'm sure you'll have a friend for life.`],
    ["{think}Now, I suppose you're wondering where that rather unpleasant wolf came from.", "{worried}The Rootgate opened last night.", "{happy}After all these years! Can you imagine?", "{think}I'd almost forgotten what its light looked like."],
    ["{worried}But something isn't quite right. The creatures coming through aren't behaving as they should.", "{think}And when I went to investigate, I heard something else.", "{worried}A voice. Someone was calling for help from the other side."],
    ["{think}Everyone who disappeared when the Rootgate closed... I'd always hoped some of them might still be alive.", "{happy}And now, for the first time in years, we have a chance to find out!"],
    [`{worried}I wouldn't ask you to go alone, but with ${S.mon.name} beside you...`, "{happy}What do you say? Shall we see what the old tree has been hiding?"],
  ],
  gate: [   /* scene 10: at the Rootgate; then a voice from the hollow, and gate2 */
    ["{happy}There she is!", "{think}Still takes my breath away, you know. Even after all these years.", "{happy}The Rootgate. The very heart of this valley."],
    ["{idea}Her roots connect lands far beyond our own. Forests, mountains, oceans... places you couldn't reach by walking for a lifetime.", "{think}We call the world beyond her roots the Hollow."],
    ["{worried}The first land beyond here is called Rootwood.", "{think}It used to be a beautiful place. I wonder how much of it has changed."],
  ],
  gate2: () => [
    ["{shock}There! Did you hear that?", "{worried}Someone really is in there."],
    [`{happy}Right, ${S.hero.name || 'Farmer'}. You've got a weapon, you've got a brave little companion, and you've got more courage than this old fool.`, `{think}Stay close to ${S.mon.name}. Watch your surroundings, and don't take unnecessary risks.`, "{happy}I'll be right here when you get back."],
  ],
  free: [
    ["{happy}That's the way of it now: through the Rootgate, back with whatever you find, and Bram turns it into gear. Plant, cook and sell to keep yourself going in between."],
    ["{worried}The Rootwood goes eight deep, and something big waits at the bottom. The town ground east of your farm is where everyone you bring home will live and work.",
     "{wink}I'll be at my camp if you need me. The valley's yours."],
  ],
  basics: [
    ["Good pick. They'll fight beside you, and back home they can work your farm: give them a job from their page in your journal, top right. Bloombeasts only work the farm, mind. The shops will need people."],
    ["The farm keeps you going. Dig soil with the hoe, plant seeds, water them, and they grow overnight. Put anything you want to sell in the bin by your house and you're paid in the morning. Talk to me at my camp down the road for seeds and animals."],
    ["Clear the land for wood, stone and fiber, and make what you need from the Crafting pages of your journal: tools, fences, machines, weapons and armour.",
     "Fight with whatever's in your hand. You and your Bloombeast both get stronger as you level up: spend your points in your journal. Everything you carry is in your inventory, and you can put armour on from there."],
    ["Get to bed before 2am, or you'll keel over wherever you're stood."],
  ],
  tree: [
    ["The Rootgate's roots run under the whole world. Step into the hollow at its foot and you're in the Rootwood."],
    ["Every trip is somewhere new: new rooms every time. Shrines and waystones can bring you home with everything you've found. Get knocked out and you keep half.",
     "You'll find loot and materials out there, and Bloombeasts and people who never made it home. Bring them back."],
  ],
  town: [
    ["This is where the town stood. It's all grass and stones now, but there's room for everything here."],
    ["Everyone you bring home will need somewhere to live and work. Build them homes and shops here, out of whatever you find out there: timber, stone, ore and rarer things besides.",
     "The bigger the town grows, the more it can do for you, and the further you'll be able to go."],
    ["That's the lot. I'll be at my camp down the road if you need me. Welcome to the valley."],
  ],
  help: { farm: 'basics', fight: 'basics', tree: 'tree', town: 'town' },
};
const HOLLIS = {   /* what Hollis says once the opening is over (the revised script, 5 Dec 2026) */
  hi: () => "{happy}Well, if it isn't my favourite adventurer! What are we getting up to today?",
  chat: () => [`{happy}Morning, ${S.hero.name || 'Farmer'}! Or afternoon. I've been counting seeds, and time rather got away from me.`, "{laugh}I tried growing a particularly unusual seed yesterday. It grew legs and ran off. Fascinating!",
    `{happy}${S.mon.name} is looking well! You've been taking good care of that little friend of yours.`, "{think}Every time I look across the valley, there's something new. Wonderful, isn't it?",
    "{laugh}Bram says I talk too much. Naturally, I spent twenty minutes explaining why I disagree.", "{happy}Don't forget to enjoy yourself out there. Adventures aren't supposed to be all hard work.",
    "{worried}Take something to eat before you go exploring. I worry about you wandering off on an empty stomach.", `{happy}I think the valley suits you, ${S.hero.name || 'Farmer'}. I'm glad you came home.`],
  farm: [["{happy}There's something rather wonderful about growing things, isn't there?", "{idea}You can find all sorts of unusual seeds beyond the Rootgate. Bring them home, plant them, and see what grows."],
    ["{happy}Some crops make excellent meals, and others are worth a pretty penny.", "{laugh}And if you grow anything particularly delicious, remember your dear old friend Hollis!"]],
  mon: [["{happy}Ah, my favourite subject!", "{idea}Every Bloombeast has its own talents. Some are fierce fighters, some are wonderful farmhands, and some are a little bit of both.", "{think}Their elemental affinities can make an enormous difference in battle."],
    ["{happy}Have a look through the Elemental Guide in your journal. I've made sure there's plenty of useful information in there.", "{think}Most importantly, though, treat your companions well. They're rather remarkable little souls."]],
  gate: [["{think}The Rootgate is older than anything else in this valley. Nobody quite knows who discovered it, or why its roots reach so far.", "{idea}The lands beyond it seem to shift between visits. Familiar places, unfamiliar paths.", "{happy}There's always something new to discover!"],
    ["{worried}Just remember to return through a safe extraction point when you've had enough. No treasure is worth losing yourself over."]],
  town: [["{happy}Every person you bring home is another piece of the valley's future.", "{idea}Once they've settled in and shown you a little of their trade, help them find somewhere to establish their business."],
    ["{happy}Before we know it, we'll have shops, workshops, gardens and neighbours again!", "{laugh}Although I do hope somebody opens a bakery soon. My bread could be used as building material."]],
  hello: [["{happy}Oh! Well, hello!", "{laugh}Lovely of you to stop by. People don't do enough of that, you know."]],
};
function askHollis(sc) { if (keepsake(sc, 'hollis')) return true; if (shHollis(sc)) return true; const c = HOLLIS.chat(), hi = Math.random() < .5 ? HOLLIS.hi() : c[Math.floor(Math.random() * c.length)];
  modal(`<h2>Hollis</h2><p>${hi}</p><div class="row" style="flex-wrap:wrap;gap:6px"><button class="mbtn go" id="hSeeds">Shop</button><button class="mbtn go" id="hAnimals">Animals and feed</button>${shS().reunion ? '<button class="mbtn go" id="hPearls">Pearl swaps</button>' : ''}</div><div class="row" style="flex-wrap:wrap;gap:6px"><button class="mbtn" data-h="farm">Ask about farming</button><button class="mbtn" data-h="mon">Ask about Bloombeasts</button><button class="mbtn" data-h="gate">Ask about the Rootgate</button><button class="mbtn" data-h="town">Ask about restoring the town</button><button class="mbtn" data-h="hello">Just saying hello</button></div>${closeBtn}`, () => {
    $('mClose').onclick = closeModal; $('hSeeds').onclick = () => openShop(); $('hAnimals').onclick = () => openAnimalStall(); if ($('hPearls')) $('hPearls').onclick = () => openPearls(); for (const b of document.querySelectorAll('[data-h]')) b.onclick = () => sc.guideTalk(HOLLIS[b.dataset.h]); });
}
window.skipIntro = () => { S.named = true; S.intro = 'done'; S.quest = null; closeModal(); questUi(); if (scene && scene.scene.key === 'house') { save(); scene.sleeping = false; return scene.scene.start('farm'); } if (scene && scene.guide) { scene.guide.path = []; scene.guide.then = null; scene.guide.x = GUIDE.camp[0] * T; scene.guide.y = GUIDE.camp[1] * T; } if (scene && scene.mspr) scene.mspr.setVisible(true); save(); };
function openRootgate() {
  if (typeof rwGateMenu === 'function' && ASSETS.ui_rw) return rwGateMenu();
  modal(`<h2>The Rootgate</h2><p>The oldest tree in the valley. Its roots run under the whole world, and through the hollow at its foot you can feel cool air from somewhere far away.</p>
    <p>One day this is how you'll travel: each journey takes you to a different land, every room of it new, full of loot, materials and Bloombeasts to rescue.</p>
    <p style="opacity:.75;font-size:13px">Step into the hollow at its foot to go.</p>${closeBtn}`, () => { $('mClose').onclick = closeModal; });
}
function info() {
  modal(`<h2>How to play</h2>
    <p><b>Tools:</b> pick one on the bar (or keys 1–9, 0, - and =), face a tile and press USE. The hoe digs soil, the watering can waters it (refill at the pond or well), the axe chops trees, stumps and bushes for wood, the pickaxe breaks rocks for stone, and the scythe cuts weeds for fiber. Tap the satchel at the top to move things between your inventory and the 12-slot hotbar.</p>
    <p><b>Making things:</b> the Crafting pages of your journal (top right) craft fences, paths, chests, sprinklers, scarecrows, compost bins, beehives, saplings and fishing huts from wood, stone and fiber. Hold one and press USE to place it; hit it with the axe or pickaxe to pick it back up.</p>
    <p><b>Animals:</b> use the signs by the house to build a coop and a barn, and choose where they go. Buy hens, cows and hay from Hollis at his camp down the valley road. Fill the manger, pet them once a day, and collect eggs and milk in the morning.</p>
    <p><b>Days:</b> each swing uses 2 energy (the scythe is free). Go to bed before 2am. Watered crops grow one day each night. Rain waters everything for you.</p>
    <p><b>${S.mon.name}:</b> open its page in your journal, choose Work here and pick the patch it looks after; press USE facing it to call it back. There are no wild Bloombeasts in the valley: you fight beyond the Rootgate, and when raiders come.</p>
    <p><b>The valley:</b> the open ground east of your farm is where your town will grow. The Rootgate, the great tree at the top of the valley, opens the way to the Rootwood: walk to its hollow, or see the Rootgate page of your journal for what you'll need. Extraction stones and shrines bring you home with everything you found.</p>
    <p style="font-size:13px">Farm, character and animal art: <b>Modern Farm</b> by LimeZu (limezu.itch.io).</p>
    <div class="row" style="justify-content:flex-end"><button class="mbtn go" id="mClose">Close</button></div>`, () => {
    $('mClose').onclick = closeModal;
  });
}


// ---------- the wider farm: placed things, fences, coop and barn, animals, crafting (rules from the original game) ----------
const OBJ_TEX = { den: ASSETS.farm_den ? 'farm_den' : 'camp_den', chest: 'chest_s', big_chest: 'chest2', sprinkler: 'sprinkler', scarecrow: 'scarecrow', crate: 'crate', compost: 'compost', beehive: 'beehive', fishing_hut: 'fishhut', oak_sapling: 'sap_oak', pine_sapling: 'sap_pine', apple_sapling: 'sap_apple', ironbark_seed: 'sap_ironbark', reed_net: 'o_reed_net', well: 'well_stone', trough: 'trough_f' };
for (const [id, it] of Object.entries(ITEMS)) if (it.place === 'obj' && !OBJ_TEX[id]) OBJ_TEX[id] = it.icon;
const objW = t => ITEMS[t].w || 1;
const objAt = k => { const o = S.objs[k]; return o && o.part ? [o.part, S.objs[o.part]] : [k, o]; };
const nearWater = (x, y) => { for (let j = y - 2; j <= y + 2; j++) for (let i = x - 2; i <= x + 2; i++) if (ter[j] && ter[j][i] === 2) return true; return false; };
const FISH_ROLL = () => { const L = Object.entries(FISH); let r = Math.random() * L.reduce((a, f) => a + f[1][2], 0); for (const [id, f] of L) if ((r -= f[2]) <= 0) return id; return 'minnow'; };
const myAnimals = k => S.animals.filter(a => LV[a.kind].home === k);
const hearts = a => Math.floor((a.love || 0) / 200);
const love = (a, n) => { a.love = Math.max(0, Math.min(1000, (a.love || 0) + n)); };
Object.assign(Farm.prototype, {
  drawObj(k) {
    const o = S.objs[k], [x, y] = k.split(',').map(Number); if (this.objSpr[k]) { this.objSpr[k].destroy(); delete this.objSpr[k]; } if (!o || o.part) return;
    const w = objW(o.t), tex = S.raid?.growing===k && o.t==='raid_crystal' ? 'tree_bud' : o.t === 'trough' && !o.food ? 'trough_e' : o.t === 'cheese_press' && o.out ? 'cheese_mf' : OBJ_TEX[o.t];
    const im = this.add.image(x * T + w * 8, (y + 1) * T, isChest(o.t) ? chestTex(this, tex, o.col) : tex).setOrigin(.5, 1).setDepth((y + 1) * T - 2);
    if (o.wear && DEFENCE[o.t]) {
      im.setTint(brokenFort(o)?0x987479:0xffbe88);
      const badge=this.add.text(x*T+w*8,y*T-im.height+10,brokenFort(o)?'×':'!',{fontSize:'12px',color:'#ffdf82',stroke:'#3a3a50',strokeThickness:3}).setOrigin(.5).setDepth(9970);
      im.on('destroy',()=>badge.destroy());
    }
    if (ITEMS[o.t].floorTrap) im.setDepth(-1);
    if (isChest(o.t)) chestLabel(this, o, im, x * T + w * 8); if (DISP[o.t]) dispDraw(this, o, im, o.t);   /* chest labels and colours, displays (src/displays.js) */
    if (ITEMS[o.t].light && !brokenFort(o)) { const g = this.add.ellipse(x * T + 8, y * T - (o.t === 'lamp' ? 22 : 10), 44, 32, 0xFFD27A, .3).setBlendMode(Phaser.BlendModes.ADD).setDepth(9002); g.setVisible(this.nightA > .05); im.on('destroy', () => g.destroy()); (this.glows = this.glows || []).push(g); }
    const ready = machReady(o) || (o.t === 'compost' && o.n && S.day >= o.done) || (o.t === 'beehive' && o.honey) || (o.t === 'fishing_hut' && Object.values(o.fish || {}).some(Boolean)) || (o.t === 'mailbox' && o.mail && o.mail.length);
    if (ready) { const b = this.add.text(x * T + 8, y * T - im.height + 14, '!', { fontFamily: 'Fable, Georgia, serif', fontStyle: 'bold', fontSize: '11px', color: '#F2B22B', stroke: '#3A3A50', strokeThickness: 3 }).setOrigin(.5).setResolution(4).setDepth(9970);
      im.on('destroy', () => b.destroy()); }
    this.objSpr[k] = im;
    if (o.t === 'forge' && this.textures.exists('o_forge_cold')) { const lit = o.out && (!ready || machBusy(o)); this.forgeLit = (this.forgeLit || []).filter(q => q.active && q !== im);
      if (lit) { this.forgeLit.push(im); im.setTexture('o_forge_f' + (this.forgeF || 0)); } else im.setTexture('o_forge_cold'); }
    if (MACH[o.t] && o.out && (!ready || machBusy(o))) { const g = this.add.graphics().setDepth(9969); g.mx = x * T + w * 8 + (ready ? 6 : 0); g.my = y * T - im.height + 11; g.o = o; g.k = k; g.seen = machDone(o); im.on('destroy', () => { g.destroy(); if (this.machBars) this.machBars.delete(g); }); (this.machBars = this.machBars || new Set()).add(g); this.machDraw(g); }
  },
  // the forge's fire (4 Dec 2026): four hand-drawn flame frames and a cold hearth, painted into the forge's opening
  // (x 11-20, y 35-41 of its 32x48 picture) in the picture's own colours. It burns while it smelts and is cold otherwise.
  forgeFrames() { if (this.textures.exists('o_forge_f0') || !this.textures.exists('o_forge')) return; const src = this.textures.get('o_forge').getSourceImage();
    const C = { '.': '#6B383B', m: '#943C3F', r: '#AB4A36', o: '#F2B22B', y: '#F8D239' }, F = {
      f0: ['...mor....', '.m.moor...', '.rrmooo.r.', 'rorroooror', 'rooooyooor', 'roooyyooor', 'rooyyyyoor'],
      f1: ['....r.....', '...mor.m..', '.r.moor.r.', 'rormooorrr', 'rooooooror', 'rooyyoooor', 'roooyyyoor'],
      f2: ['.....m....', '....mor...', 'r.rmoor...', 'rrooooorr.', 'roroyooror', 'roooyyooor', 'rooyyyooor'],
      f3: ['....mo....', '.r.mooor..', '.rmoooor.r', 'rorooyorrr', 'roooyyooor', 'rooyyyyoor', 'roooyyyoor'],
      cold: ['..........', '..........', '..........', '..........', '..........', '...m..m...', '.m.r.mr.m.'] };
    for (const [k, rows] of Object.entries(F)) { const t = this.textures.createCanvas('o_forge_' + k, src.width, src.height), g = t.getContext(); g.drawImage(src, 0, 0);
      rows.forEach((row, j) => [...row].forEach((ch, i) => { g.fillStyle = C[ch]; g.fillRect(11 + i, 35 + j, 1, 1); }));
      if (k === 'cold') { g.fillStyle = '#5C4A44'; g.fillRect(12, 42, 8, 1); }   // ash where the glowing embers were
      t.refresh(); } },
  forgeTick() { this.forgeF = ((this.forgeF || 0) + 1) % 4; for (const im of this.forgeLit || []) if (im.active) im.setTexture('o_forge_f' + this.forgeF); },
  // a small progress bar above each working machine; when it finishes, the bar gives way to the "!" (drawObj again)
  machDraw(g) { const f = machFrac(g.o), W = 14; g.clear(); g.fillStyle(0x3A3A50, 1); g.fillRect(g.mx - W / 2 - 1, g.my - 1, W + 2, 5); g.fillStyle(0x5C4A44, 1); g.fillRect(g.mx - W / 2, g.my, W, 3); g.fillStyle(0xF2B22B, 1); g.fillRect(g.mx - W / 2, g.my, Math.max(1, Math.round(W * f)), 3); g.fillStyle(0xF8D239, 1); g.fillRect(g.mx - W / 2, g.my, Math.max(1, Math.round(W * f)), 1); },
  machTick() { if (!this.machBars) return; for (const g of [...this.machBars]) { if (!g.o.out || S.objs[g.k] !== g.o) { this.drawObj(g.k); continue; } if (machDone(g.o) > g.seen) { const o = g.o; this.drawObj(g.k); toast(`${MACH[o.t].name}: ${machOutName(o)} is ready!${machBusy(o) ? ` (${machDone(o)} of ${o.q})` : ''}`, 2200); } else this.machDraw(g); } },
  // a vertical run uses the right-hand posts when the run turns west at either end (the right side of a pen)
  fenceRightSide(all, x, y) {
    const has = (i, j) => all.has(i + ',' + j);
    let j = y; while (has(x, j - 1)) j--; if (has(x - 1, j) && !has(x + 1, j)) return true; if (has(x + 1, j)) return false;
    j = y; while (has(x, j + 1)) j++; return has(x - 1, j) && !has(x + 1, j);
  },
  drawFences() {
    for (const f of this.fenceSpr) f.destroy(); this.fenceSpr = [];
    const all = new Set(Object.keys(S.fences)); for (const id of Object.keys(SITES)) if (S[id] && S[id].built) for (const k of PEN_FENCE[id]) all.add(k);
    for (const k of all) { const [x, y] = k.split(',').map(Number), N = all.has(x + ',' + (y - 1)), Sd = all.has(x + ',' + (y + 1)), E = all.has((x + 1) + ',' + y), Wd = all.has((x - 1) + ',' + y);
      let t = [9, 1];
      if (Sd && E && !N && !Wd) t = [8, 1]; else if (Sd && Wd && !N && !E) t = [10, 1]; else if (N && E && !Sd && !Wd) t = [8, 3]; else if (N && Wd && !Sd && !E) t = [10, 3];
      else if ((N || Sd) && !E && !Wd) t = [this.fenceRightSide(all, x, y) ? 10 : 8, 2]; else if (!N && !Sd && !E && !Wd) t = [11, 3];
      const gv = S.fences[k]; if (gv === 'g' || gv === 'o') { this.fenceSpr.push(this.add.image(x * T + 8, (y + 1) * T, gv === 'o' ? 'gate_o' : 'gate_c').setOrigin(.5, 1).setDepth((y + 1) * T - 3)); continue; }
      this.fenceSpr.push(this.add.image(x * T + 8, (y + 1) * T, 'fences', t[1] * 32 + t[0]).setOrigin(.5, 1).setDepth((y + 1) * T - 3)); }
  },
  drawSites() {
    for (const o of this.siteSpr || []) o.destroy(); this.siteSpr = []; townDraw(this); boardDraw(this);
    for (const [id, st] of Object.entries(SITES)) {
      if (S[id] && S[id].built) {
        this.siteSpr.push(this.add.image(st.x * T, (st.y + st.h) * T, st.img).setOrigin(0, 1).setDepth((st.y + st.h) * T - 1));
        this.siteSpr.push(this.add.image(st.manger[0] * T, (st.manger[1] + 1) * T, S[id].hay ? 'manger_f' : 'manger_e').setOrigin(0, 1).setDepth((st.manger[1] + 1) * T - 1));
      } else {
        if (S[id]) { const r = this.add.rectangle(st.x * T, st.y * T, st.w * T, st.h * T).setOrigin(0).setStrokeStyle(1, 0xF4E8CC, .7).setDepth(-3); this.siteSpr.push(r); }
      }
    }
  },
  makeAnimals() {
    this.animals = [];
    for (const a of S.animals) { const st = SITES[LV[a.kind].home]; if (!S[LV[a.kind].home] || !S[LV[a.kind].home].built) continue;
      const tex = animalTex(a), sz = AN_SIZE[tex], P = st.pen, b = { d: a, tex, x: rnd(P.x0 + 1, P.x1) * T, y: rnd(P.y0 + 1.5, P.y1) * T, dir: 'down', t: rnd(0, 2), h: sz === 48 ? 24 : sz === 32 ? 18 : 12 };
      for (let i = 0; i < 20 && !this.free(b.x, b.y); i++) { b.x = rnd(P.x0 + 1, P.x1) * T; b.y = rnd(P.y0 + 1.5, P.y1) * T; }
      b.spr = this.add.sprite(b.x, b.y, tex, 0).setOrigin(.5, sz === 48 ? 40 / 48 : sz === 32 ? 28 / 32 : 15 / 16); if (AN_TINT[tex]) b.spr.setTint(AN_TINT[tex]); this.animals.push(b); this.animalBubble(b); }
  },
  animalBubble(b) { if (b.bub) { b.bub.destroy(); b.bub = null; } if (b.d.ready) b.bub = this.add.image(b.x, b.y - b.h - 4, itemIcon(b.d.ready)).setDisplaySize(9, 9).setDepth(9980); },
  animalWander(b, dt) {
    const P = SITES[LV[b.d.kind].home].pen, R = { x0: P.x0 + 1, y0: P.y0 + 1, x1: P.x1 - 1, y1: P.y1 - 1 }, sp = b.d.kind === 'cow' ? 12 : 18, tex = b.tex;
    b.t -= dt;
    if (b.t <= 0) { b.t = rnd(1.5, 4); b.goal = Math.random() < .5 ? [rnd(R.x0, R.x1 + 1) * T, rnd(R.y0, R.y1 + 1) * T] : null; }
    if (b.goal) { const dx = b.goal[0] - b.x, dy = b.goal[1] - b.y, d = Math.hypot(dx, dy);
      if (d < 2) b.goal = null; else { const bx = b.x, by = b.y; this.moveBy(b, dx / d * sp * dt, dy / d * sp * dt); if (b.x === bx && b.y === by) b.goal = null; b.dir = this.dirOf(dx, dy, b.dir); b.spr.play(tex + '_walk_' + b.dir, true); return; } }
    b.spr.play(tex + '_idle_' + b.dir, true);
  },
  // everything on the farm that USE can do before the plain tool actions; true when handled
  // is there something in front of you that the button would use (a door, a person, a machine, an animal, a ripe crop)?
  facingThing() { if (this.scene.key === 'farm' && (() => { const [a, b] = this.front(this.p); return boardAt(a, b) || exitOf(a, b); })()) return true; const [fx, fy] = this.front(this.p), k = fx + ',' + fy, px = fx * T + 8, py = fy * T + 12, near = (o, dy, r = 14) => o && Math.hypot(o.x - px, o.y - (py + dy)) < r;
    if (fy === DOOR.y && fx >= DOOR.x - 1 && fx <= DOOR.x) return true;
    if (fy === BIN.y && fx >= BIN.x && fx <= BIN.x + 1) return true;
    if (fx === ROOTGATE.door[0] && fy === ROOTGATE.door[1]) return true;
    if (this.atBag(fx, fy)) return true;
    if (townDoorOf(fx, fy)) return true;
    if (this.scene.key === 'farm' && !this.wasFighting && partnerHere(this) && near(this.mon, -2, 14)) return true;
    if (Object.keys(CAMP_SPOT).some(id => near(this['v_' + id], 2, 18)) || near(this.bramV, 2, 18) || (S.intro !== 'start' && S.intro !== 'fight' && near(this.guide, 2, 18))) return true;
    if (objAt(k)[1]) return true;
    for (const [id, st] of Object.entries(SITES)) { const b = S[id] && S[id].built;
      if ((b && (inR(fx, fy, st.solid) || (fy === st.manger[1] && (fx === st.manger[0] || fx === st.manger[0] + 1))))) return true; }
    if (this.animals && this.animals.some(b => near(b, 0, 13))) return true;
    if (S.mon.job && near(this.mon, -2, 12)) return true;
    const s = S.soil[k], d = debAt(fx, fy); if ((s && s.c && cropRipe(s.c)) || (d && DEBRIS[d.k].forage)) return true;
    return false; },
  useFarm(fx, fy, tool) {
    const [k, o] = objAt(fx + ',' + fy), fk = fx + ',' + fy;
    for (const [id, st] of Object.entries(SITES)) {
      if (S[id] && S[id].built && fy === st.manger[1] && (fx === st.manger[0] || fx === st.manger[0] + 1)) { fillManger(id); return true; }
      if (S[id] && S[id].built && inR(fx, fy, st.solid)) { openSiteDoor(id); return true; }
    }
    const px = fx * T + 8, py = fy * T + 12, b = this.animals.find(b => Math.hypot(b.x - px, b.y - py) < (AN_SIZE[b.tex] === 48 ? 16 : AN_SIZE[b.tex] === 32 ? 13 : 11));
    if (b) { this.tendAnimal(b); return true; }
    if (o) {
      if (S.raid?.growing===k) { toast('The Crystal Seed is taking root.'); return true; }
      if (o.wear && DEFENCE[o.t]) { repairFort(this,k,o); return true; }
      if (this.raid && (DEFENCE[o.t] || o.t==='raid_crystal') && (tool==='axe'||tool==='pickaxe')) { toast('Move defences after the raid.'); return true; }
      if (o.t === 'mine' && tool === 'pickaxe') { if (S.energy < 2) { toast("You're exhausted. Go to bed to recover."); return true; }
        this.act('mine', 2, () => { o.dig = (o.dig || 0) + 1; const [ax, ay] = k.split(',').map(Number); this.chips(fx * T + 8, fy * T + 4, 0x978072);
          if (o.dig >= MINE_HITS) { o.dig = 0; const got = { stone: 1, ...(Math.random() < MINE_COAL ? { coal: 1 } : {}) }; for (const [id, n] of Object.entries(got)) addItem(id, n); this.pop(fx, fy, got); toast(got.coal ? '+1 Stone   +1 Coal' : '+1 Stone'); } ui(); save(); }); return true; }
      if (o.t === 'well' && tool === 'can') { if (S.water >= canMax()) toast('Your watering can is already full'); else this.act('water', 0, () => { S.water = canMax(); toast('Filled your watering can'); ui(); save(); }); return true; }
      if ((tool === 'axe' || tool === 'pickaxe') && MACH[o.t] && o.out) { toast(machReady(o) ? 'Take out what it made first.' : `It's busy. ${machOutName(o)} in about ${machLeft(o)}.`); return true; }
      if (tool === 'axe' || (tool === 'pickaxe' && o.t !== 'mine')) {
        if (isChest(o.t) && Object.keys(o.items || {}).length) { toast('Empty the chest first'); return true; }
        if (DISP[o.t] && dispN(o)) { toast('Take everything off it first'); return true; }
        if (o.t === 'farmstand' && standN(o)) { toast('Take everything off the stand first'); return true; }
        if (o.t === 'trough' && o.food) { toast('Empty the trough first'); return true; }
        if (!invRoom(o.t, 1)) { toast('Your inventory is full!'); return true; }
        this.act(tool === 'axe' ? 'chop' : 'mine', 0, () => { const [ax, ay] = k.split(',').map(Number); for (let i = 0; i < objW(o.t); i++) { const q = (ax + i) + ',' + ay; if (!i || (S.objs[q] && S.objs[q].part === k)) delete S.objs[q]; } addItem(o.t, 1); this.drawObj(k); this.pop(fx, fy, { [o.t]: 1 }); toast('Picked up the ' + itemName(o.t).toLowerCase()); ui(); save(); }); return true; }
      if ((o.t === 'training_dummy' || o.t === 'archery_target') && held() && WEAPONS[held().id]) { this.drill(o, fx, fy); return true; }
      if (o.t === 'farmstand') { openStand(k); return true; }
      if (o.t === 'den' && held() && held().id === 'reed_bedding') { if (S.denBed) return toast('The Den already has fresh bedding.'), true; S.denBed = 1; invRemove('reed_bedding', 1); toast('Fresh reed bedding: Den workers learn their jobs a quarter faster.', 2600); ui(); save(); return true; }
      if (o.t === 'den') { openDen(); return true; }
      if (o.t === 'town_board') { openBoard(); return true; }
      if (DEFENCE[o.t]) { inspectDefence(this,k,o); return true; }
      if (o.t === 'raid_crystal') { openCrystal(); return true; }
      if (MACH[o.t]) { this.useMachine(k, o, fx, fy); return true; }
      if (isChest(o.t)) { openChest(k); return true; }
      if (DISP[o.t]) { openDisp(o); return true; }
      if (o.t === 'mailbox') { openMail(o, k); return true; }
      if (o.t === 'pot') { openCooking(); return true; }
      if (o.t === 'trough') { openTrough(k); return true; }
      if (o.t === 'mine') { toast('A little quarry. Hit it with your pickaxe for stone.'); return true; }
      if (o.t === 'well') { toast('Hold your watering can and press USE to fill it here.'); return true; }
      if (o.t === 'compost') {
        if (o.n && S.day >= o.done) { addItem('fertiliser', 3); o.n = 0; this.pop(fx, fy, { fertiliser: 3 }); toast('+3 Fertiliser'); }
        else if (o.n) toast('Composting. Ready in ' + (o.done - S.day) + ' day' + (o.done - S.day > 1 ? 's' : '') + '.');
        else if (matHave('fiber') >= 10) { matTake('fiber', 10); o.n = 10; o.done = S.day + 3; toast('Put in 10 fiber. Fertiliser in 3 days.'); }
        else toast('Put in 10 fiber to make fertiliser');
        this.drawObj(k); ui(); save(); return true; }
      if (o.t === 'beehive') { if (o.honey) { addItem('honey', o.honey); this.pop(fx, fy, { honey: o.honey }); toast('+' + o.honey + ' Honey'); o.honey = 0; o.last = S.day; this.drawObj(k); ui(); save(); }
        else toast('The bees are busy. Honey every 3 days.'); return true; }
      if (o.t === 'fishing_hut' && held() && held().id === 'willow_rod') { if (o.rod) return toast('This hut already has a Willow Rod.'), true; o.rod = 1; invRemove('willow_rod', 1); toast('Willow Rod fitted: two fish a night from now on.', 2400); ui(); save(); return true; }
      if (o.t === 'fishing_hut' && held() && held().id === 'reed_bait') { const n = invCount('reed_bait'); o.bait = (o.bait || 0) + n; invRemove('reed_bait', n); toast(`${n} Reed Bait in the hut: ${o.bait} nights of better catches.`, 2400); ui(); save(); return true; }
      if (o.t === 'fishing_hut' || o.t === 'reed_net') { const got = Object.entries(o.fish || {}).filter(([, n]) => n);
        if (!got.length) { toast(o.t === 'reed_net' ? 'Nothing in the net yet. Come back tomorrow morning.' : 'The nets are empty. Come back tomorrow morning.'); return true; }
        if (held() && WEAPONS[held().id] && WEAPONS[held().id].angler) got[0][1]++;   /* Arthur's trident: one more fish */
        for (const [id, n] of got) addItem(id, n); this.pop(fx, fy, Object.fromEntries(got)); toast('+' + got.map(([id, n]) => n + ' ' + itemName(id)).join(', ')); o.fish = {}; this.drawObj(k); ui(); save(); return true; }
      if (ITEMS[o.t].grows) { const left = Math.max(1, (ITEMS[o.t].days || 7) - (S.day - o.day)); toast(`${itemName(o.t)}: about ${left} more day${left > 1 ? 's' : ''} until it's a tree.`); return true; }
      toast(ITEMS[o.t].desc); return true;
    }
    if (S.fences[fk] && (tool === 'axe' || tool === 'pickaxe')) { const g = S.fences[fk] !== 1; this.act('chop', 0, () => { delete S.fences[fk]; addItem(g ? 'gate' : 'fence', 1); this.drawFences(); ui(); save(); }); return true; }
    if (S.fences[fk] === 'g' || S.fences[fk] === 'o') { if (S.fences[fk] === 'o' && (Math.floor(this.mon.x / T) === fx && Math.floor((this.mon.y - 2) / T) === fy)) return true;
      S.fences[fk] = S.fences[fk] === 'g' ? 'o' : 'g'; this.drawFences(); save(); return true; }
    if (S.paths[fk] && tool === 'pickaxe') { const id = S.paths[fk] === 3 ? 'path' : 'dirt_path'; this.act('mine', 0, () => { delete S.paths[fk]; ter[fy][fx] = 0; this.repaint(fx, fy);
      if (S.pathPair) delete S.pathPair[fk];   // one tile at a time now; older pairs and squares come up tile by tile too
      addItem(id, 1); ui(); save(); }); return true; }
    if (tool === 'item' && (ITEMS[held().id].eat || ITEMS[held().id].mfood || ITEMS[held().id].mxp)) { eatHeld(); return true; }
    if (tool === 'item' && (ITEMS[held().id].place || ITEMS[held().id].use) && !(S.soil[fk] && cropRipe(S.soil[fk].c))) return this.useHand(fx, fy) || true;
    return false;
  },
  // practice at the dummy or the target (10 Dec 2026): a blow a press, counted towards that weapon's mastery, DRILL_CAP a day (S.drill, new field: { day, n })
  drill(o, fx, fy) { const W = WEAPONS[held().id], far = W.kind !== 'melee', want = o.t === 'archery_target'; if (far !== want) return toast(want ? 'The target is for bows, crossbows, staffs and wands.' : 'The dummy is for weapons you swing.', 1800);
    const D = S.drill && S.drill.day === S.day ? S.drill : (S.drill = { day: S.day, n: 0 }); if (D.n >= DRILL_CAP) return toast(`That's enough practice for today (${DRILL_CAP} blows).`, 1800);
    if ((this._drillT || 0) > this.time.now) return; this._drillT = this.time.now + 350; D.n++; mastHit(held().id); sfx(far ? 'shot' : 'swing'); setTimeout(() => sfx('hit'), 120); this.chips(fx * T + 8, fy * T + 4, 0xDAA463);
    if (D.n === DRILL_CAP) toast(`Practice done for today: ${DRILL_CAP} blows towards your mastery.`, 2200); save(); },
  useHand(fx, fy) {
    const id = held().id, it = ITEMS[id], k = fx + ',' + fy, s = S.soil[k];
    if (!(S.bag[id] > 0)) { ui(); return toast('None left'); }
    const take = () => { const s = held(); if (s && s.id === id) { s.n--; if (!s.n) S.inv[S.sel] = null; } else invRemove(id, 1); };
    if (id === 'fertiliser') { if (!s) return toast('Use fertiliser on dug soil'); if (s.fert) return toast('This soil is already fertilised');
      return this.act('pick', 0, () => { take(); s.fert = 1; toast(s.c ? 'Fertilised. The next crop here grows a day faster.' : 'Fertilised'); ui(); save(); }); }
    if (!it.place) return toast(it.desc || "You can't use that here");
    if (this.raid && (DEFENCE[id] || id==='tree_seed' || id==='raid_crystal')) return toast('Build after the raid.');
    if (!this.canPlace(fx, fy, it)) return toast(it.water && !nearWater(fx, fy) ? 'Place it within 2 tiles of water' : "You can't put that there");
    return this.act('pick', 0, () => { take();
      if (it.place === 'fence') { S.fences[k] = 1; this.drawFences(); }
      else if (it.place === 'gate') { S.fences[k] = 'g'; this.drawFences(); }
      else if (it.place === 'path') { S.paths[k] = it.ter; ter[fy][fx] = it.ter; this.repaint(fx, fy); }   // one tile a piece (the developer, 6 Dec 2026)
      else {
        if (id==='tree_seed') { raidS().growing=k; this.bloomTime=0; sfx('sparkle'); }
        S.objs[k] = { t: id==='tree_seed'?'raid_crystal':id, day: S.day, last: S.day }; for (let i = 1; i < objW(id); i++) S.objs[(fx + i) + ',' + fy] = { part: k }; this.drawObj(k); gainXP(3); questEv('place', id); }
      ui(); save(); });
  },
  useMachine(k, o, fx, fy) {
    const M = MACH[o.t], h = held();
    if (o.out && machReady(o)) {
      if (o.out.id[0] === '@') { const kind = o.out.id.slice(1); if (myAnimals('coop').length >= siteCap('coop')) return toast(`The egg is ready to hatch, but your coop is full${S.coop ? '' : ' (you need a coop)'}.`);
        return nameNewAnimal(kind, true, () => { o.out = null; this.drawObj(k); save(); }); }
      const f = machDone(o), n = o.out.n * f, left = (o.q || 1) - f;   // take out every batch that has finished; the rest carry on
      if (!invRoom(o.out.id, n)) return toast('Your inventory is full!');
      addItem(o.out.id, n); this.pop(fx, fy, { [o.out.id]: n }); toast(`+${n} ${itemName(o.out.id)}${left ? `. ${left} more on the way` : ''}`, 2200); gainXP(2 * f); questEv('collect', o.out.id);
      if (left) { o.t0 = o.done + (f - 1) * o.per; o.done = o.t0 + o.per; o.q = left; } else o.out = null;
      this.drawObj(k); ui(); save(); return; }
    if (o.out) { const pc = Math.round(machFrac(o) * 100), q0 = o.q0 || 1;   // busy: show what it's making and how far along it is
      return modal(`<h2>${M.name}</h2><div class="row shop"><img src="${ASSETS[itemIcon(o.out.id)] || ''}"><span><b>${o.out.id[0] === '@' ? 'Hatching ' + machOutName(o) : itemName(o.out.id)}${q0 > 1 ? ` · ${q0 - (o.q || 1) + 1} of ${q0}` : ''}</b><br><small>This one: ${fmtMins(o.done - nowMin())}${(o.q || 1) > 1 ? ` · all done in ${machLeft(o)}` : ''} · ready at ${clockAt(o.done + ((o.q || 1) - 1) * (o.per || 0))}</small></span></div>
        <div class="mprog"><i style="width:${pc}%"></i><b>${pc}%</b></div>${closeBtn}`, () => { $('mClose').onclick = closeModal; }); }
    const fHave = x => matHave(x) + (x === 'coal' ? Math.floor(matHave('peat') / 2) : 0), fTake = (x, n) => { if (x !== 'coal') return matTake(x, n); const c = Math.min(n, matHave('coal')); if (c) matTake('coal', c); if (n > c) matTake('peat', (n - c) * 2); };   /* two peat burn like one coal (the loot plan) */
    const extra = id => M.ins[id][4] || {}, lackX = (id, q = 1) => Object.entries(extra(id)).filter(([x, n]) => fHave(x) < n * q).map(([x, n]) => `${n * q} ${itemName(x).toLowerCase()}`);
    const maxOf = id => M.ins[id][0][0] === '@' ? 1 : Math.min(Math.floor(matHave(id) / (M.ins[id][3] || 1)), ...Object.entries(extra(id)).map(([x, n]) => Math.floor(fHave(x) / n)));
    const start = (id, q = 1) => { const r = M.ins[id], need = (r[3] || 1) * q; if (matHave(id) < need) return toast(`That needs ${need} ${itemName(id)}.`);
      const lx = lackX(id, q); if (lx.length) return toast(`That needs ${lx.join(' and ')} as well.`);
      const hot = emberFire(o.t, ...k.split(',').map(Number)), zap = sparkCharge(...k.split(',').map(Number)), per = Math.round(r[2] * (hot ? EMBER_FIRE : 1) * (zap ? SPARK_CHARGE : 1));
      matTake(id, need); for (const [x, n] of Object.entries(extra(id))) fTake(x, n * q); o.out = { id: r[0], n: r[1] }; o.q = o.q0 = q; o.per = per; o.t0 = nowMin(); o.done = o.t0 + per; this.drawObj(k); ui(); save(); closeModal(); questEv('load', o.t);
      toast(`${M.verb}: ${q > 1 ? q * r[1] + ' ' : ''}${itemName(r[0]).replace(/^a /, '')}${q > 1 ? `, one every ${fmtMins(per)}. All done` : ' ready'} in ${machLeft(o)} (at ${clockAt(o.done + (q - 1) * per)}).${hot ? ` ${S.mon.name}'s fire keeps it hot: a third quicker.` : ''}${zap ? ` ${S.mon.name} keeps it charged: a quarter quicker.` : ''}`, 3600); };
    if (h && M.ins[h.id] && maxOf(h.id) === 1) return start(h.id);
    const have = Object.keys(M.ins).filter(id => matHave(id) >= (M.ins[id][3] || 1)), xText = id => Object.entries(extra(id)).map(([x, n]) => ` + ${n} ${itemName(x).toLowerCase()}`).join('');
    modal(`<h2>${M.name}</h2><p>${M.desc}</p>${have.length ? have.map(id => { const mx = maxOf(id), lx = lackX(id);
      return `<div class="row shop"><img src="${ASSETS[itemIcon(id)]}"><span>${itemName(id)}${(M.ins[id][3] || 1) > 1 ? ' ×' + M.ins[id][3] : ''}${xText(id)}<br><small>You have ${matHave(id)}${Object.keys(extra(id)).map(x => ` · ${matHave(x)} ${itemName(x).toLowerCase()}${x === 'coal' && matHave('peat') ? ` (+${matHave('peat')} peat)` : ''}`).join('')} · makes ${M.ins[id][1] > 1 ? M.ins[id][1] + ' ' : ''}${M.ins[id][0][0] === '@' ? 'a chick' : itemName(M.ins[id][0])} in ${fmtMins(M.ins[id][2])}${lx.length ? `<br><span style="color:#b04040">Needs ${lx.join(' and ')}</span>` : ''}</small>${mx > 1 ? `<br><span class="mqty"><button class="mbtn" data-q="${id}" data-d="-1">−</button><b data-qn="${id}">1</b><button class="mbtn" data-q="${id}" data-d="1">+</button><button class="mbtn" data-q="${id}" data-d="max">All ${mx}</button></span>` : ''}</span><button class="mbtn go" data-m="${id}"${lx.length ? ' disabled' : ''}>${M.verb}</button></div>`; }).join('')
      : `<p style="opacity:.75">It takes: ${[...new Set(Object.keys(M.ins).map(itemName))].join(', ')}.</p>`}${closeBtn}`, () => {
      $('mClose').onclick = closeModal; const Q = {};
      for (const b of document.querySelectorAll('[data-q]')) b.onclick = () => { const id = b.dataset.q, mx = maxOf(id); Q[id] = b.dataset.d === 'max' ? mx : Math.max(1, Math.min(mx, (Q[id] || 1) + +b.dataset.d)); document.querySelector(`[data-qn="${id}"]`).textContent = Q[id]; document.querySelector(`[data-m="${id}"]`).textContent = `${M.verb} ${Q[id] > 1 ? Q[id] + ' · ' + fmtMins(M.ins[id][2] * Q[id]) : ''}`.trim(); };
      for (const b of document.querySelectorAll('[data-m]')) b.onclick = () => start(b.dataset.m, Q[b.dataset.m] || 1); });
  },
  tendAnimal(b) {
    const a = b.d, K = LV[a.kind], h = held(), id = h && h.id, hearts = () => '♥'.repeat(Math.floor((a.love || 0) / 200)) + '♡'.repeat(5 - Math.floor((a.love || 0) / 200));
    const heartsFx = n => { for (let i = 0; i < n; i++) { const t = this.add.text(b.x + (i - 1) * 5, b.y - b.h - 4, '♥', { fontFamily: 'Fable, Georgia, serif', fontSize: '10px', color: '#ff6a8a', stroke: '#5a1a2a', strokeThickness: 2 }).setOrigin(.5).setDepth(9999).setResolution(4);
      this.tweens.add({ targets: t, y: t.y - 12 - i * 3, alpha: 0, duration: 900 + i * 150, delay: i * 120, onComplete: () => t.destroy() }); } };
    const collect = () => { const out = a.ready; if (!invRoom(out)) return toast('Your inventory is full!'); this.act('pick', 0, () => { const n = a.more && invRoom(out) ? 2 : 1; addItem(out, n); a.ready = null; a.more = 0; love(a, 5); this.animalBubble(b); this.pop(Math.floor(b.x / T), Math.floor(b.y / T) - 1, { [out]: n }); toast(`+${n} ${itemName(out)}${n > 1 ? ' (the Lamplighter kept watch)' : ''}`); ui(); save(); }); };
    if (id === 'milk_pail' || id === 'shears') {
      if (a.baby) return toast(`${a.name} is still a little ${K.bname.toLowerCase()}.`);
      if (K.tool !== id) return toast(id === 'shears' ? 'Shears are for sheep.' : 'Milk pails are for cows and goats.');
      if (!a.ready) return toast(`${a.name} has nothing to give yet. ${K.every > 1 ? `Every ${K.every} days.` : 'Come back tomorrow.'}`);
      return collect(); }
    if (id === 'brush') { if (a.brushed === S.day) return toast(`${a.name} is already brushed and shining.`);
      a.brushed = S.day; love(a, 10); heartsFx(2); save(); return toast(`You brush ${a.name}. ${hearts()}`); }
    if (a.ready && !K.tool) return collect();
    if (a.petted !== S.day) { a.petted = S.day; love(a, 15); heartsFx(3); save(); return toast(`${a.name} ${AN_MOOD[a.kind][Math.floor(Math.random() * 3)]}. ${hearts()}`); }
    openAnimalCard(a);
  },

});
function addItemRaw(id, n) { S.bag[id] = (S.bag[id] || 0) + n; }
// one night on the farm: buildings finish, sprinklers water, saplings grow, the bees and nets work, animals eat and make things
function farmNight() {
  const yday = S.day - 1;
  for (const id of Object.keys(SITES)) if (S[id]) { if (!S[id].built) S[id].built = true; if (S[id].upgrading) { S[id].lv = 2; S[id].upgrading = false; } }
  for (const [k, o] of Object.entries(S.objs)) {
    if (o.part) continue;
    const [x, y] = k.split(',').map(Number);
    if (o.t === 'sprinkler') for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const s = S.soil[(x + i) + ',' + (y + j)]; if (s) s.w = true; }
    if (ITEMS[o.t].grows && S.day - o.day >= (ITEMS[o.t].days || 7)) { delete S.objs[k]; S.extra.push([x, y, ITEMS[o.t].grows]); }
    if (o.t === 'beehive' && !o.honey && S.day - (o.last || o.day) >= 3) o.honey = 1 + (Object.entries(S.objs).some(([k2, o2]) => { const [a, b] = k2.split(',').map(Number); return !o2.part && ITEMS[o2.t].flower && Math.abs(a - x) <= 3 && Math.abs(b - y) <= 3; }) ? 1 : 0);
    if (o.t === 'trough' && o.food > 0 && !S.mon.away) { o.food--; S.mon.bond = Math.min(1000, (S.mon.bond || 0) + TROUGH_BOND); }   /* TROUGH_BOND 25 (was 10), 10 Dec 2026 */
    if (o.t === 'fishing_hut') { o.fish = o.fish || {}; for (let i = 0; i < (o.rod ? 2 : 1); i++) if (Object.values(o.fish).reduce((a, b) => a + b, 0) < (o.rod ? 12 : 8)) {   /* a Willow Rod: two a night, up to 12; Reed Bait: the better of two */
        let f = FISH_ROLL(); if (o.bait > 0) { const g = FISH_ROLL(); if (itemSell(g) > itemSell(f)) f = g; if (!i) o.bait--; } o.fish[f] = (o.fish[f] || 0) + 1; } }
    if (o.t === 'reed_net') { o.fish = o.fish || {}; if (Object.values(o.fish).reduce((a, b) => a + b, 0) < 4) { const f = Math.random() < .6 ? 'minnow' : 'carp'; o.fish[f] = (o.fish[f] || 0) + 1; } }
  }
  const wx0 = S.weather, wasWinter = false;
  for (const id of Object.keys(SITES)) { const h = S[id]; if (!h || !h.built) continue;
    const grazed = h.open && !isWet(wx0) && wx0 !== 'snow' && !wasWinter, lamp = glowSite(id);   /* a Lamplighter (Glow) watching over this home */
    for (const a of myAnimals(id)) {
      const K = LV[a.kind];
      let fed = grazed; if (fed) love(a, 8); else if (h.hay > 0) { h.hay--; fed = true; }
      if (fed) { a.fed = yday; love(a, 5); } else love(a, -30);
      if (a.petted !== yday) love(a, -5);
      if (!fed) continue;
      if (lamp) love(a, GLOW_LOVE);
      if (a.baby) { a.age = (a.age || 0) + 1; if (a.age >= K.grow) { a.baby = false; a.days = 0; } continue; }
      a.days = (a.days || 0) + 1; if (a.days < K.every || a.ready) continue; a.days = 0;
      let out = K.out;
      if (a.kind === 'hen') out = (a.love || 0) >= 800 && Math.random() < .04 ? 'golden_egg' : Math.random() < .35 ? 'brown_egg' : 'egg';
      if (K.big && (a.love || 0) >= 600 && Math.random() < (a.love - 400) / 800) out = K.big;
      if (a.kind === 'duck' && (a.love || 0) >= 600 && Math.random() < .3) out = 'feather';
      a.ready = out; a.more = lamp && Math.random() < GLOW_MORE + GLOW_MORE_LV * jobLv(lamp) ? 1 : 0;   /* a.more (new field): it gives two */
    } }
}
function fillManger(id) {
  const h = S[id], cap = siteCap(id) * 5, room = cap - (h.hay || 0);
  if (!room) return toast('The manger is full (' + cap + ' hay)');
  const feed = id === 'coop' && !S.bag.hay && S.bag.grain ? 'grain' : 'hay';
  if (!S.bag[feed]) return toast('The manger has ' + (h.hay || 0) + ' feed. Buy hay' + (id === 'coop' ? ' or grain' : '') + ' from Hollis.');
  const n = Math.min(room, S.bag[feed]); invRemove(feed, n); h.hay = (h.hay || 0) + n;
  toast(`Put in ${n} hay (${h.hay}/${cap}). Each animal eats one a night.`); scene.drawSites(); ui(); save();
}
function buildAsk(id) {
  const st = SITES[id], c = st.cost, h = S[id];
  if (h && !h.built) return toast('The ' + st.name.toLowerCase() + ' will be ready tomorrow morning');
  if (h && h.built) return toast('You already have a ' + st.name.toLowerCase() + '.');
  if (!scene || scene.scene.key !== 'farm') return toast(`Go outside onto your farm to choose where the ${st.name.toLowerCase()} goes.`, 2400);
  const have = (S.gold >= c.gold) && matHave('wood') >= c.wood && matHave('stone') >= c.stone;
  modal(`<h2>Build a ${st.name.toLowerCase()}?</h2><p>${id === 'coop' ? 'A home for up to 4 hens.' : 'A home for up to 4 cows.'} It comes with a fenced pen and a manger, and it's built overnight.</p>
    <p><b>Cost:</b> ${c.gold.toLocaleString()}g, ${c.wood} wood, ${c.stone} stone<br><small>You have ${S.gold.toLocaleString()}g, ${matHave('wood')} wood, ${matHave('stone')} stone${storeOn() ? ' (chests included)' : ''}.</small></p>
    <p style="font-size:13px">You choose where it goes next.</p><div class="row" style="justify-content:flex-end"><button class="mbtn" id="mClose">Not now</button><button class="mbtn go" id="mBuild" ${have ? '' : 'disabled'}>Choose a spot</button></div>`, () => {
    $('mClose').onclick = closeModal;
    $('mBuild').onclick = () => { closeModal(); chooseSiteSpot(id, at => { if (S.gold < c.gold || matHave('wood') < c.wood || matHave('stone') < c.stone) return toast('Not enough to build it any more.'); S.gold -= c.gold; matTake('wood', c.wood); matTake('stone', c.stone);
      S[id] = { built: false, hay: 0, at }; save(); ui(); scene.drawSites(); toast('The ' + st.name.toLowerCase() + ' will be built here overnight'); }); };
  });
}
function openAnimalStall(tab) {   // a pick menu (9 Dec 2026, the menu review): Animals, Feed and tools, Bigger homes; feed by the dozen
  tab = tab || 'animals'; const TOOLS = { milk_pail: 500, shears: 800, brush: 300 }, FEED = { hay: [40, 'Animals eat one a night from the manger.'], grain: [30, 'Hens and ducks eat it like hay.'] };
  let rows = [];
  if (tab === 'animals') rows = Object.keys(LV).map(kind => { const K = LV[kind], h = S[K.home], built = h && h.built, full = built && myAnimals(K.home).length >= siteCap(K.home), hn = SITES[K.home].name.toLowerCase();
    return { k: kind, icon: ITEMS[K.out].icon, name: K.name, sub: `${K.about}${built ? ` ${myAnimals(K.home).length}/${siteCap(K.home)} in your ${hn}.` : ''}`, tag: `${K.price.toLocaleString()}g`,
      max: built && !full && S.gold >= K.price ? 1 : 0, why: !built ? `Needs a ${hn}` : full ? `Your ${hn} is full` : `Needs ${K.price.toLocaleString()}g`, verb: 'Buy', cost: () => `${K.price.toLocaleString()}g`,
      act: () => { nameNewAnimal(kind); return false; } }; });   /* naming it takes the window from here */
  if (tab === 'feed') rows = [...Object.entries(FEED).map(([id, [p, note]]) => ({ k: id, icon: itemIcon(id), name: itemName(id), sub: `${note} You have ${invCount(id)}.`, tag: `${p}g`, max: Math.min(99, Math.floor(S.gold / p), roomFor(id)),
      why: S.gold < p ? `Needs ${p}g` : 'Your inventory is full', verb: 'Buy', cost: n => `${(n * p).toLocaleString()}g`, act: n => { if (S.gold < n * p) return false; S.gold -= n * p; addItem(id, n); sfx('coin'); return true; } })),
    ...Object.entries(TOOLS).map(([id, p]) => { const have = !!invCount(id); return { k: id, icon: itemIcon(id), name: itemName(id), sub: ITEMS[id].desc, tag: have ? '✓' : `${p}g`, max: !have && S.gold >= p && invRoom(id) ? 1 : 0,
      why: have ? 'You have one' : S.gold < p ? `Needs ${p}g` : 'Your inventory is full', verb: 'Buy', cost: () => `${p}g`, act: () => { if (S.gold < p || !invRoom(id)) return false; S.gold -= p; addItem(id, 1); sfx('coin'); return true; } }; })];
  if (tab === 'homes') rows = ['coop', 'barn'].filter(k => !S[k]).map(k => { const c = SITES[k].cost, nm = SITES[k].name;   /* build one from here or from Recipes (10 Dec 2026: no more signs) */
    return { k: 'build_' + k, icon: itemIcon(k === 'coop' ? 'egg' : 'milk'), name: nm, sub: `${k === 'coop' ? 'Hens and ducks' : 'Cows, goats and sheep'}: room for 4, with a fenced pen and a manger. ${c.wood} wood, ${c.stone} stone. You choose where it goes.`, tag: `${c.gold.toLocaleString()}g`, max: 1, verb: 'Choose a spot', cost: () => `${c.gold.toLocaleString()}g, ${c.wood} wood, ${c.stone} stone`,
      act: () => { closeModal(); setTimeout(() => buildAsk(k), 50); return false; } }; }).concat(['coop', 'barn'].map(k => { const h = S[k], c = SITE_UP[k], nm = SITES[k].name, ok = !!(h && h.built && h.lv !== 2 && !h.upgrading);
    const lack = ok ? [S.gold < c.gold ? `${c.gold.toLocaleString()}g` : '', invCount('wood') < c.wood ? `${c.wood - invCount('wood')} more wood` : '', invCount('stone') < c.stone ? `${c.stone - invCount('stone')} more stone` : ''].filter(Boolean) : [];
    return { k, icon: itemIcon(k === 'coop' ? 'egg' : 'milk'), name: `Big ${nm.toLowerCase()}`, sub: !h || !h.built ? `Build a ${nm.toLowerCase()} first.` : h.lv === 2 ? 'Done: room for 8.' : h.upgrading ? 'Being built tonight.' : `Room for 8 animals. ${c.wood} wood, ${c.stone} stone. Done overnight.`,
      tag: h && h.lv === 2 ? '✓' : `${c.gold.toLocaleString()}g`, max: ok && !lack.length ? 1 : 0, why: !ok ? (h && h.lv === 2 ? 'Already big' : h && h.upgrading ? 'Being built tonight' : 'Not built yet') : `Needs ${lack.join(', ')}`, verb: 'Build', cost: () => `${c.gold.toLocaleString()}g, ${c.wood} wood, ${c.stone} stone`,
      act: () => { if (!ok || lack.length) return false; S.gold -= c.gold; invRemove('wood', c.wood); invRemove('stone', c.stone); S[k].upgrading = true; toast(`Your ${nm.toLowerCase()} will be bigger tomorrow`); return true; } }; }));
  pickMenu({ id: 'stall', title: 'Animals and feed', intro: `You have ${S.gold.toLocaleString()}g. New animals arrive as babies and grow up on fed days.`, redraw: () => openAnimalStall(tab),
    tabs: [['animals', 'Animals'], ['feed', 'Supplies'], ['homes', 'Homes']], tab, onTab: t => openAnimalStall(t), rows,
    foot: '<button class="mbtn go" id="mAdopt" style="width:100%;margin-top:8px">Animals looking for a home</button>' });
  if ($('mAdopt')) $('mAdopt').onclick = openAdopt; }
function openAdopt() {
  modal(`<h2>Adopt a pet</h2><p style="font-size:13px;opacity:.8">These little ones need a proper home. They'll live in your farmhouse.</p>${Object.entries(PETS).map(([k, P]) => `<div class="row shop"><span><b>${P.name}</b> <small><i>the ${P.kind}.</i> ${P.about}</small></span>${myPets()[k] ? '<small>Home ✓</small>' : `<button class="mbtn" data-pet="${k}">${P.fee}g</button>`}</div>`).join('')}${closeBtn}`, () => {
    $('mClose').onclick = closeModal;
    for (const b of document.querySelectorAll('[data-pet]')) b.onclick = () => { const k = b.dataset.pet, P = PETS[k]; if (S.gold < P.fee) return toast("You can't afford the fee yet."); S.gold -= P.fee; myPets()[k] = { love: 0, day: S.day }; save(); ui(); toast(`${P.name} is coming home with you! You'll find them in your farmhouse.`, 3000); openAdopt(); };
  });
}
function nameNewAnimal(kind, hatched, done) {
  const K = LV[kind], dflt = K.names.find(n => !S.animals.some(a => a.name === n)) || K.name;
  modal(`<h2>Name your ${K.bname.toLowerCase()}</h2><p>${hatched ? `A little ${K.bname.toLowerCase()} has hatched!` : `A little ${K.bname.toLowerCase()} for ${K.price.toLocaleString()}g. It'll be waiting in your ${SITES[K.home].name.toLowerCase()}.`}</p>
    <input class="name" id="mName" maxlength="12" value="${dflt}"><div class="row" style="justify-content:flex-end"><button class="mbtn" id="mNo">Cancel</button><button class="mbtn go" id="mGo">OK</button></div>`, () => {
    $('mNo').onclick = closeModal;
    $('mGo').onclick = () => { if (myAnimals(K.home).length >= siteCap(K.home)) return toast(`Your ${SITES[K.home].name.toLowerCase()} is full.`);
      if (!hatched) { if (S.gold < K.price) return toast("You can't afford that yet."); S.gold -= K.price; }
      const name = ($('mName').value.trim() || dflt).slice(0, 12), n = S.animals.filter(a => a.kind === kind).length;
      S.animals.push({ kind, name, tex: K.tex[n % K.tex.length], love: 0, age: 0, baby: true, days: 0, petted: 0, fed: 0, ready: null });
      save(); ui(); closeModal(); scene.makeAnimalsAgain && scene.makeAnimalsAgain(); toast(`${name} the ${K.bname.toLowerCase()} is in your ${SITES[K.home].name.toLowerCase()}`); if (done) done(); };
  });
}
function openAnimalCard(a) {
  const K = LV[a.kind], hearts = Math.floor((a.love || 0) / 200);
  const today = [a.petted === S.day ? 'petted ✓' : 'not petted yet', a.brushed === S.day ? 'brushed ✓' : null, a.fed === S.day - 1 ? 'ate well last night' : 'hungry last night'].filter(Boolean).join(' · ');
  const grow = a.baby ? `<p>A ${K.bname.toLowerCase()}. Grows up in about ${Math.max(1, K.grow - (a.age || 0))} more fed day${K.grow - (a.age || 0) > 1 ? 's' : ''}.</p>` : `<p>${K.about}</p>`;
  modal(`<h2>${a.name}</h2><p style="font-size:20px;color:#e0567a;margin:2px 0">${'♥'.repeat(hearts)}${'♡'.repeat(5 - hearts)}</p><p style="font-size:13px">${K.name}${a.baby ? ' (baby)' : ''} · ${today}</p>${grow}
    <div class="row"><input class="name" id="mName" maxlength="12" value="${a.name}" style="flex:1"><button class="mbtn" id="mRen">Rename</button></div>${closeBtn}`, () => {
    $('mClose').onclick = closeModal; $('mRen').onclick = () => { const v = $('mName').value.trim().slice(0, 12); if (v) { a.name = v; save(); toast('Renamed to ' + v); } closeModal(); };
  });
}
function openSiteDoor(id) {
  const h = S[id], st = SITES[id];
  modal(`<h2>${st.name}</h2><p>${myAnimals(id).length}/${siteCap(id)} animals. Manger: ${h.hay || 0}/${siteCap(id) * 5}.</p>
    <p style="font-size:13px">${h.open ? 'The little door is open: on fine days your animals graze in the pen, and grazing feeds them for free.' : 'The little door is shut, so your animals eat from the manger.'}</p>
    <div class="row" style="justify-content:flex-end"><button class="mbtn" id="mClose">Close</button><button class="mbtn go" id="mDoor">${h.open ? 'Close the little door' : 'Open the little door'}</button></div>`, () => {
    $('mClose').onclick = closeModal; $('mDoor').onclick = () => { h.open = !h.open; save(); closeModal(); toast(h.open ? 'Door open. They graze on fine days.' : "Door shut. They'll eat from the manger."); };
  });
}
Farm.prototype.makeAnimalsAgain = function () { for (const b of this.animals) { b.spr.destroy(); if (b.bub) b.bub.destroy(); } this.makeAnimals(); };
// The chest's window (9 Dec 2026, the developer: "a chest should be like the inventory not just a list of items"): two slot grids drawn like
// the inventory's (its slot pictures, rarity frames, counts in the corner), the chest's (its capacity, empty slots shown) and your inventory's
// (all 36 slots in order, the hotbar above the line). Tap a slot to choose it, then Move all, Move half or Move 1; tapping the chosen slot
// again moves the whole stack. Store all puts everything below the hotbar in (tools stay); Take all fills your inventory from the chest.
// Since 9 Dec 2026 (the developer): drag a stack from one grid to the other (or to a slot of your inventory, which also rearranges it):
// press and hold, or move sideways, to pick it up, so an up-and-down swipe still scrolls the grid; and Quick stack puts in everything
// you carry that the chest already holds (hotbar too; not tools).
function openChest(k, sel = null) {
  const o = typeof k === 'string' ? S.objs[k] : k; o.items = o.items || {};
  const cap = chestCap(o), title = typeof k === 'string' ? itemName(o.t) : FURN[k.id].name;
  // the chest's stacks, in the order things went in: each id split into slots of its stack size
  const stacks = []; for (const [id, n] of Object.entries(o.items)) { if (!(n > 0) || !ITEMS[id]) continue; const st = ITEMS[id].stack; for (let left = n; left > 0; left -= st) stacks.push({ id, n: Math.min(st, left) }); }
  const used = chestUsed(o), roomIn = id => { const st = ITEMS[id].stack, have = o.items[id] || 0; return Math.max(0, cap - used) * st + (have % st ? st - have % st : 0); };
  const pick = sel && (sel.c != null ? stacks[sel.c] : S.inv[sel.i]); if (sel && !pick) sel = null;
  const wide = innerWidth > innerHeight * 1.15, cols = 6;
  const sl = Math.max(28, Math.min(46, Math.floor((wide ? Math.min(innerWidth * .94 - 70, 760) / 2 : Math.min(innerWidth * .92, 420) - 40) / cols) - 2,
    Math.floor(wide ? (innerHeight * .9 - 190) / 4.3 : (innerHeight * .9 - 340) / 8.6)));   /* both grids and the buttons fit the screen */
  const bg = (s, on, hot) => cssUrl(on ? 'ui_slot_sel' : hot ? 'ui_slot_hot' : s && rarity(s.id) ? 'ui_slot_' + rarity(s.id) : 'ui_slot');
  const cell = (s, attr, on, hot) => `<div class="islot" ${attr} style="--slot:${bg(s, on, hot)}">${s ? `<img class="px" src="${ASSETS[itemIcon(s.id)]}">${s.n > 1 ? `<b>${s.n}</b>` : ''}` : ''}</div>`;
  let cg = stacks.map((s, i) => cell(s, `data-c="${i}"`, sel && sel.c === i)).join('');
  for (let i = stacks.length; i < Math.max(cap, Math.ceil(stacks.length / cols) * cols); i++) cg += cell(null, 'data-e="1"');
  let ig = ''; for (let i = 0; i < INV; i++) { ig += cell(S.inv[i], `data-i="${i}"`, sel && sel.i === i, i === S.sel); if (i === HOT - 1) ig += '<div class="hr"></div>'; }
  const free = S.inv.filter(q => !q).length;
  let info = '<span class="ch-hint">Tap a slot to choose it and tap again to move the stack, or hold and drag it across. Quick stack puts in what the chest already holds.</span>';
  if (pick) { const fromC = sel.c != null, it = ITEMS[pick.id], max = fromC ? Math.min(pick.n, roomFor(pick.id)) : Math.min(pick.n, roomIn(pick.id));
    const can = n => Math.min(n, max), btn = (n, w) => `<button class="mbtn${n === pick.n ? ' go' : ''}" data-mv="${n}"${can(n) ? '' : ' disabled'}>${w}</button>`;
    info = `<span class="ch-name"><b>${it.name}</b> ×${pick.n}<br><small>${fromC ? 'In the chest' : 'In your inventory'}${!max ? (fromC ? ' · your inventory is full' : ' · the chest is full') : ''}</small></span>
      <span class="ch-mv">${btn(pick.n, `${fromC ? 'Take' : 'Store'} ${pick.n}`)}${pick.n > 1 ? btn(Math.ceil(pick.n / 2), 'Half') + btn(1, 'One') : ''}<button class="mbtn" data-lab="1"${o.label === pick.id ? ' disabled' : ''}>Label</button></span>`; }
  modal(`<div class="chestui${wide ? ' wide' : ''}" style="--sl:${sl}px;--cols:${cols};--ch-tray:${cssUrl('ui_tray')}">
    ${wide ? `<div class="ch-head"><h2>${title}</h2>${chestStrip(o)}</div>` : `<h2>${title}</h2>${chestStrip(o)}`}
    <div class="ch-cols"><div class="ch-side"><p class="ch-lab"><b>In the chest</b><span>${used}/${cap} slots${used > cap ? ' (full)' : ''}</span></p><div class="ch-tray"><div class="ch-grid">${cg}</div></div><div class="ch-btns"><button class="mbtn" id="mTakeAll"${stacks.length && free ? '' : ' disabled'}>Take all</button></div></div>
      <div class="ch-side"><p class="ch-lab"><b>Your inventory</b><span>${free} free</span></p><div class="ch-tray"><div class="ch-grid">${ig}</div></div><div class="ch-btns"><button class="mbtn" id="mQuick" title="Put in everything the chest already holds"${S.inv.some(q => q && !ITEMS[q.id].tool && o.items[q.id] > 0) ? '' : ' disabled'}>Quick stack</button><button class="mbtn" id="mStoreAll" title="Everything below the hotbar (not tools)">Store all</button></div></div></div>
    <div class="ch-info">${info}</div>
    ${typeof k === 'string' ? `<p class="ch-cook"><label><input type="checkbox" id="mCook" ${o.noCook ? '' : 'checked'}> Your Bloombeast may cook from this chest</label></p>` : ''}</div>${closeBtn}`, () => {
    $('mClose').onclick = closeModal; if ($('mCook')) $('mCook').onchange = e => { o.noCook = !e.target.checked; save(); };
    const again = s2 => { save(); ui(); openChest(k, s2); };
    chestStripBind(o, () => openChest(k, sel)); for (const b of document.querySelectorAll('[data-lab]')) b.onclick = () => { if (!pick) return; o.label = pick.id; sfx('click'); chestRedraw(); save(); openChest(k, sel); };
    const take = (id, n) => { n = Math.min(n, o.items[id] || 0, roomFor(id)); if (n <= 0) return 0; invAdd(id, n); o.items[id] -= n; if (!o.items[id]) delete o.items[id]; return n; };
    const put = (i, n) => { const s = S.inv[i]; if (!s) return 0; n = Math.min(n, s.n, roomIn(s.id)); if (n <= 0) return 0; o.items[s.id] = (o.items[s.id] || 0) + n; s.n -= n; if (!s.n) S.inv[i] = null; return n; };
    const move = n => { if (!pick) return; const got = sel.c != null ? take(pick.id, n) : put(sel.i, n);
      if (!got) return toast(sel.c != null ? 'Your inventory is full!' : 'The chest is full.'); sfx('pick'); again(null); };
    for (const c of document.querySelectorAll('.chestui [data-c]')) c.onclick = () => { const i = +c.dataset.c; if (sel && sel.c === i) return move(stacks[i].n); sfx('click'); openChest(k, { c: i }); };
    for (const c of document.querySelectorAll('.chestui [data-i]')) c.onclick = () => { const i = +c.dataset.i; if (!S.inv[i]) { if (sel) openChest(k, null); return; }
      if (sel && sel.i === i) return move(S.inv[i].n); sfx('click'); openChest(k, { i }); };
    for (const c of document.querySelectorAll('.chestui [data-e]')) c.onclick = () => { if (sel) openChest(k, null); };
    for (const b of document.querySelectorAll('.chestui [data-mv]')) b.onclick = () => move(+b.dataset.mv);
    $('mTakeAll').onclick = () => { let n = 0; for (const id of Object.keys(o.items)) n += take(id, o.items[id]); if (!n) return toast('Your inventory is full!'); sfx('pick'); if (Object.keys(o.items).length) toast('Your inventory is full: the rest stays in the chest.'); again(null); };
    $('mStoreAll').onclick = () => { let n = 0, left = 0; for (let i = HOT; i < INV; i++) { const s = S.inv[i]; if (!s || ITEMS[s.id].tool) continue; n += put(i, s.n); if (S.inv[i]) left++; }
      if (!n) return toast(left ? 'The chest is full.' : 'Nothing to store below the hotbar.'); sfx('pick'); if (left) toast('The chest is full: the rest stays with you.'); again(null); };
    $('mQuick').onclick = () => { let n = 0, left = 0; for (let i = 0; i < INV; i++) { const s = S.inv[i]; if (!s || ITEMS[s.id].tool || !(o.items[s.id] > 0)) continue; n += put(i, s.n); if (S.inv[i]) left++; }
      if (!n) return toast(left ? 'The chest is full.' : 'Nothing you carry is in this chest yet.'); sfx('pick'); toast(`Quick stacked ${n} item${n > 1 ? 's' : ''}${left ? '. The chest is full: the rest stays with you' : ''}`, 1600); again(null); };
    // dragging: a stack follows your finger; drop it on the other grid, or on a slot of your inventory
    const ui0 = document.querySelector('.chestui'); let dr = null, eat = 0;
    const endDr = () => { if (dr && dr.ghost) dr.ghost.remove(); if (dr && dr.el) dr.el.style.opacity = ''; dr = null; };
    const lift = () => { if (!dr || dr.on) return; dr.on = true; const g = dr.ghost = document.createElement('img'); g.src = ASSETS[itemIcon(dr.s.id)];
      g.style.cssText = `position:fixed;z-index:60;width:${sl}px;height:${sl}px;image-rendering:pixelated;pointer-events:none;transform:translate(-50%,-60%) scale(1.15);filter:drop-shadow(0 3px 2px rgba(0,0,0,.35))`;
      g.style.left = dr.x + 'px'; g.style.top = dr.y + 'px'; document.body.appendChild(g); dr.el.style.opacity = '.35'; sfx('click'); };
    ui0.addEventListener('pointerdown', e => { const c = e.target.closest('[data-c],[data-i]'); if (!c) return; const fromC = c.dataset.c != null, s = fromC ? stacks[+c.dataset.c] : S.inv[+c.dataset.i]; if (!s) return;
      endDr(); dr = { el: c, fromC, i: fromC ? +c.dataset.c : +c.dataset.i, s, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, pid: e.pointerId, on: false };
      if (e.pointerType !== 'mouse') dr.hold = setTimeout(lift, 300); });
    const mv = e => { if (!dr || e.pointerId !== dr.pid) return; dr.x = e.clientX; dr.y = e.clientY; const dx = Math.abs(dr.x - dr.x0), dy = Math.abs(dr.y - dr.y0);
      if (!dr.on) { if (dx < 7 && dy < 7) return; clearTimeout(dr.hold); if (e.pointerType === 'mouse' || dx > dy) lift(); else { dr = null; return; } }
      dr.ghost.style.left = dr.x + 'px'; dr.ghost.style.top = dr.y + 'px'; };
    const up = e => { if (!dr || e.pointerId !== dr.pid) return; clearTimeout(dr.hold); if (!dr.on) { dr = null; return; }
      const D = dr; endDr(); eat = performance.now() + 400; const t = document.elementFromPoint(D.x, D.y), side = t && t.closest('.ch-side'), sides = [...document.querySelectorAll('.chestui .ch-side')];
      const toInv = side === sides[1], toChest = side === sides[0], slot = t && t.closest('[data-i]'), ti = slot ? +slot.dataset.i : -1;
      if (D.fromC && toInv) { const id = D.s.id, n = Math.min(D.s.n, o.items[id] || 0); let got = 0;
        if (ti >= 0 && !S.inv[ti]) { S.inv[ti] = { id, n }; got = n; }   /* onto an empty slot: exactly there */
        else if (ti >= 0 && S.inv[ti].id === id && S.inv[ti].n < ITEMS[id].stack) { got = Math.min(n, ITEMS[id].stack - S.inv[ti].n); S.inv[ti].n += got; }
        if (got) { o.items[id] -= got; if (!o.items[id]) delete o.items[id]; } else got = take(id, n);
        if (!got) return toast('Your inventory is full!'); sfx('pick'); return again(null); }
      if (!D.fromC && toChest) { if (!put(D.i, D.s.n)) return toast('The chest is full.'); sfx('pick'); return again(null); }
      if (!D.fromC && toInv && ti >= 0 && ti !== D.i) { const A = S.inv[D.i], B = S.inv[ti];   /* rearranging your inventory, as in the bag */
        if (A && B && A.id === B.id) { const k2 = Math.min(A.n, ITEMS[B.id].stack - B.n); B.n += k2; A.n -= k2; if (!A.n) S.inv[D.i] = null; } else { S.inv[D.i] = B; S.inv[ti] = A; } sfx('click'); return again(null); } };
    const cancel = e => { if (dr && e.pointerId === dr.pid) { clearTimeout(dr.hold); endDr(); } };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', cancel); ui0.addEventListener('dragstart', e => e.preventDefault());
    ui0.addEventListener('touchmove', e => { if (dr && dr.on) e.preventDefault(); }, { passive: false });   /* once a stack is lifted, the grid doesn't scroll under it */
    ui0.addEventListener('click', e => { if (performance.now() < eat) { e.stopPropagation(); e.preventDefault(); } }, true);
    const off = new MutationObserver(() => { if (!document.body.contains(ui0)) { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', cancel); endDr(); off.disconnect(); } }); off.observe($('mbox'), { childList: true });
  });
}
function openCooking() {   // a pick menu since 8 Dec 2026: choose how many to cook
  const need = r => ({ ...r.need, wood: 1 }), lack = r => Object.entries(need(r)).filter(([id, n]) => matHave(id) < n).map(([id, n]) => `${n - matHave(id)} more ${itemName(id).toLowerCase()}`).join(', ');
  pickMenu({ id: 'cook', title: 'Cooking Pot', intro: 'Each meal uses 1 wood for the fire. Tap a dish to choose how many. Bloombeast food (🐾) is fed by holding it and pressing USE.', redraw: openCooking,
    rows: COOKING.map(r => { const it = ITEMS[r.out], can = Math.min(99, ...Object.entries(need(r)).map(([id, n]) => Math.floor(matHave(id) / n))), room = roomFor(r.out), max = Math.min(can, room), own = invCount(r.out);
      return { k: r.out, icon: it.icon, name: it.name, sub: `${it.mfood ? `🐾 +${it.mfood} Bloombeast health` : `⚡ +${it.eat} energy`} · ${Object.entries(need(r)).map(([id, n]) => n + ' ' + itemName(id).toLowerCase()).join(', ')}${own ? ` · you have ${own}` : ''}`,
        max, why: !can ? `Need ${lack(r)}` : 'Your inventory is full', verb: 'Cook',
        cost: n => `Uses ${Object.entries(need(r)).map(([id, k]) => `${k * n} ${itemName(id).toLowerCase()}`).join(', ')}`,
        act: n => { for (let i = 0; i < n; i++) for (const [id, k] of Object.entries(need(r))) matTake(id, k); addItem(r.out, n); stat('cook', n); if (FED[r.out]) hint('wellfed'); gainXP(3 * n); sfx('sparkle'); toast(`Cooked ${it.name}${n > 1 ? ' ×' + n : ''}`, 1400); return true; } }; }) });
}
// Well Fed (10 Dec 2026, the economy check: cooked food is how you get ready for a run). A cooked meal eaten at home (not on a run) is
// remembered in S.fed (new field: the dish id; one at a time, the last one counts) until the end of the next day (S.fedDay, new field), so supper does for a morning run; stepping through the Rootgate carries it
// into the run as S.run.fed (new field), where its bonus is added to the skill trees' numbers through sk(). dmg and crit count for every
// way of fighting (melee_, ranged_, magic_). Starting values, the developer's to tune.
const FED = {
  roast_turnip: { hp: 8 }, glazed_carrots: { crit: 5 }, tomato_salad: { mon_xp: 20 }, jacket_potato: { dmg: 5 }, veg_soup: { dmg_taken: 8 },
  corn_chowder: { dodge_cd: 20 }, pumpkin_pie: { hp: 20 }, glow_stew: { dmg: 10 }, fish_stew: { heal_food: 15 }, grilled_trout: { mon_dmg: 10 },
  cabbage_rolls: { gold_pct: 15 }, berry_tart: { crit: 5, fight_speed: 8 }, herb_broth: { st_short: 30 }, apple_crumble: { hp: 10, heal_food: 10 },
};
const FED_SAY = { hp: v => `+${v}% max health`, crit: v => `+${v}% critical hits`, mon_xp: v => `your Bloombeast gains ${v}% more XP`, dmg: v => `+${v}% damage`, dmg_taken: v => `${v}% less damage taken`,
  dodge_cd: v => `your dodge is ready ${v}% sooner`, heal_food: v => `food heals ${v}% more`, mon_dmg: v => `your Bloombeast hits ${v}% harder`, gold_pct: v => `+${v}% gold from foes`,
  fight_speed: v => `${v}% faster on your feet in a fight`, st_short: v => `statuses on you wear off ${v}% sooner` };
const fedSay = id => FED[id] ? Object.entries(FED[id]).map(([k, v]) => FED_SAY[k](v)).join(', ') : '';
function fedFx(fx) { const id = typeof S !== 'undefined' && S && S.run && S.run.fed, F = id && FED[id]; if (!F) return 0;
  if (F[fx]) return F[fx]; const m = /^(melee|ranged|magic)_(dmg|crit)$/.exec(fx); return m && F[m[2]] ? F[m[2]] : 0; }
const EAT_FIGHT_CD = 4;
function eatHeld(slot = S.sel) {
  const s = S.inv[slot], it = s && ITEMS[s.id]; if (it && it.mxp) { openTreats(s.id); return true; } if (it && it.mfood) return feedMon(slot); if (!it || !it.eat) return false; if (chalHungry()) return true;
  const fedNow = !S.run && FED[s.id];   /* a meal at home sets up your Well Fed bonus for the next run, even on a full stomach */
  if (S.energy >= MAX_EN && S.hero.hp >= heroMax() && !fedNow) { toast("You're not hungry right now."); return true; }
  const sc = window.scene, now = performance.now(), fight = !!(sc && sc.wasFighting);
  if (fight && (eatHeld.t || 0) > now) { toast(`Still eating: ready again in ${Math.ceil((eatHeld.t - now) / 1000)}s`, 1200); return true; }   /* in a fight, one meal every few seconds (balance audit, 5 Dec 2026) */
  if (fight) eatHeld.t = now + EAT_FIGHT_CD * 1000;
  const gain = Math.min(it.eat, MAX_EN - S.energy), hp0 = S.hero.hp; S.energy += gain; S.hero.hp = Math.min(heroMax(), S.hero.hp + Math.round(it.eat / 2 * (fight && it.meal ? 2 : 1) * (1 + sk('heal_food') / 100 + (regular('iris') ? .15 : 0) + eqChef()))); s.n--; if (!s.n) S.inv[slot] = null;   /* a cooked meal heals double in a fight (10 Dec 2026) */
  if (fedNow) { S.fed = s.id; S.fedDay = S.day; toast(`Well Fed for your next run: ${fedSay(s.id)}.`, 2600); } save(); ui();
  sfx('eat'); bloomReward(0x9dedaa,'heal'); setTimeout(() => sfx('heal'), 180);
  const healed = Math.round(S.hero.hp - hp0);   /* just a + over your head: health in green, and energy in yellow when that's all it gave (the developer, 5 Dec 2026) */
  if (sc && sc.p && sc.floatNum) { if (healed > 0) sc.floatNum(sc.p.x, sc.p.y - 38, '+' + healed, '#9BE07A'); else if (gain > 0) sc.floatNum(sc.p.x, sc.p.y - 38, '+' + gain, '#F8D239'); }
  return true;
}
// Bloombeast food: heals the Bloombeast with you (not one at work or knocked out); in a fight, one every EAT_FIGHT_CD seconds, apart from your own meals
function feedMon(slot = S.sel) {
  const s = S.inv[slot], it = s && ITEMS[s.id]; if (!it || !it.mfood) return false; if (chalHungry()) return true;
  if (S.mon.job || !S.named) { toast(`${S.mon.name || 'Your Bloombeast'} isn't with you.`); return true; }
  if (S.mon.down) { toast(`${S.mon.name} is knocked out. ${S.run ? 'It gets back up when the room is clear.' : 'It will be back on its feet soon.'}`, 2400); return true; }
  if (S.mon.hp >= monMax()) { toast(`${S.mon.name} isn't hungry right now.`); return true; }
  const sc = window.scene, now = performance.now(), fight = !!(sc && sc.wasFighting);
  if (fight && (feedMon.t || 0) > now) { toast(`${S.mon.name} is still eating: ready again in ${Math.ceil((feedMon.t - now) / 1000)}s`, 1200); return true; }
  if (fight) feedMon.t = now + EAT_FIGHT_CD * 1000;
  sfx('eat'); if(window.scene?.mon) bloomBurst(scene,scene.mon.x,scene.mon.y-9,0x9dedaa,'heal'); setTimeout(() => sfx('heal'), 180); const hp0 = S.mon.hp; S.mon.hp = Math.min(monMax(), S.mon.hp + it.mfood);
  if (S.mon.mealDay !== S.day) { S.mon.mealDay = S.day; bondEarn(S.mon, MEAL_BOND); }
  s.n--; if (!s.n) S.inv[slot] = null; save(); ui();
  if (sc && sc.mon && sc.floatNum) sc.floatNum(sc.mon.x, sc.mon.y - 34, '+' + Math.round(S.mon.hp - hp0), '#9BE07A');   /* just a + over its head (the developer, 5 Dec 2026) */
  return true; }
function openTrough(k) {   // a pick menu (9 Dec 2026, the menu review): choose how many of a crop go in
  const o = S.objs[k]; if (!o) return; o.food = o.food || 0; const hearts = Math.floor((S.mon.bond || 0) / 200);
  pickMenu({ id: 'trough', title: 'Feeding Trough', intro: `Food in the trough: <b>${o.food}</b>. Each night ${S.mon.name} eats 1 (when it's on the farm) and grows closer to you. ${S.mon.name}: ${hearts ? '♥'.repeat(hearts) : 'no hearts yet'}.`, redraw: () => openTrough(k),
    empty: 'Bring crops to put in.',
    rows: Object.keys(CROPS).filter(id => matHave(id)).map(id => ({ k: id, icon: itemIcon(id), name: itemName(id), sub: `You have ${matHave(id)}`, max: matHave(id), verb: 'Put in', cost: n => `${n} into the trough`,
      act: n => { n = Math.min(n, matHave(id)); if (!n || !S.objs[k]) return false; matTake(id, n); o.food += n; if (scene && scene.drawObj) scene.drawObj(k); sfx('pick'); return true; } })) }); }



// ---------- real-time fighting on the map: you, your Fablemon and wild Fablemon ----------
const dmgCalc = (atk, def) => { const a = atk * rnd(.9, 1.1); return Math.max(1, Math.round(Math.max(a * DMG_FLOOR, a - def * .5))); };   /* a blow always does at least DMG_FLOOR of itself, however good the armour (7 Dec 2026 audit) */
const DMG_FLOOR = 1 / 3;
Object.assign(Farm.prototype, {
  startBattle() {}, endBattle() {}, attack() {}, dodge() {},
  // the farmer's weapons: swords hit in front, the slingshot fires a pebble, the staff a bolt that bursts
  heroAttack(Wp, heavy) {
    const p = this.p, now = this.time.now; if (this.blocking || p.act || stStun(p)) return;
    if (!heavy && (this.heroCd || 0) > now) { if (this.heroCd - now < BUFFER_MS) this.atkBuf = now; return; }   /* a tap just early is kept for when you're ready */
    const impact = Wp.kind === 'magic' ? 'spellHit' : Wp.kind === 'ranged' ? 'arrowHit' :
      ['mace','hammer','battleaxe'].includes(wKind(wpnId(Wp))) ? 'bluntHit' : 'steelHit';
    const slam0 = (Wp.style || 'sweep') === 'slam';
    if (Wp.kind === 'melee' && !heavy && !slam0) { this.comboN = now - (this.comboT || 0) < Wp.cd * 1000 + COMBO_GAP ? (this.comboN || 0) % 3 + 1 : 1; this.comboT = now; } else this.comboN = 0;
    const big = heavy ? HEAVY.mul * (1 + mastFx(wKind(Wp.id), 'heavy') / 100) : this.comboN === 3 ? COMBO_MUL : 1;   /* the third swing of a chain, or a charged blow */
    if (heavy) { sfx('crit'); this.cam.shake(110, .005); }
    this.weaponFx(); questEv('swing'); sfx(Wp.kind === 'magic' ? 'magic' : Wp.kind === 'ranged' ? 'shot' : 'swing'); const H = heroHit(Wp), quick = Wp.kind === 'melee' ? 0 : Math.min(40, sk(Wp.kind + '_interval')) / 100;
    this.heroCd = now + Wp.cd * 1000 * Math.max(.5, 1 - heroStat('dex') * .02) * (1 - quick) / stMul(p, 'aspd');
    const G = runeOf(sockOf(wpnId(Wp))), cdk = Math.max(.4, Math.min(1.5, (Wp.cd || .5) / .6)), gem = G ? { el: G.el, add: H.atk * stMul(p, 'out') * G.pct, ch: G.ch * cdk } : Wp.el ? { el: Wp.el, add: H.atk * stMul(p, 'out') * Wp.elp, ch: Wp.ech * cdk } : null;   /* elemental weapons strike partly as their element */   /* a stone's status chance is per hit, so quick weapons get less of it a hit */   /* the Runestone in this weapon, if any */
    // every weapon works on the move and any way you aim: nothing here stops you walking. Standing still you see the swing or draw; running, you keep running.
    if (mastLv(wKind(Wp.id)) >= 50) { this.mstroke = (this.mstroke || 0) + 1; if (this.mstroke % 5 === 0) H.crit = 1; }   /* Masterstroke */
    const atk = H.atk * stMul(p, 'out') * big * skAtkMul(this, Wp, heavy), d = heroAim(this), kbx = heavy ? 3 : big > 1 ? 2 : 1; p.dir = this.dirOf(d[0], d[1], p.dir);
    bloomSwing(this,wKind(wpnId(Wp)),d,Wp.reach,gem?.el,heavy);
    weaponFlourish(this,Wp,d);
    const anim = 'f_' + (Wp.anim || { melee: 'sword', ranged: 'sling', magic: 'staff' }[Wp.kind]) + '_' + p.dir;
    { const A = this.anims.get(anim); p.shootT = now + Math.min(360, A ? A.duration : 320); this.pspr.play(anim); }   // the swing or draw shows even while you run
    if (Wp.kind === 'melee') {
      const reach = Wp.reach * (1 + sk('melee_reach') / 100), style = Wp.style || 'sweep', ang = Math.atan2(d[1], d[0]) * 180 / Math.PI;
      const hit = (w, mul = 1) => { const c = (Wp.chainCrit && this.comboN === 3) || Math.random() < H.crit + (Wp.crit || 0); this.hitWild(w, dmgCalc(atk * mul * (c ? H.mul : 1), wDef(w) * (1 - H.pen - (heavy ? sk('heavy_pen') / 100 : 0))), p, c, { impact, gem: gem ? { ...gem, add: gem.add * mul * big } : null, kb: kbx, heavy: !!heavy || big > 1 });
        if (w.hp > 0 && !(w.en && w.en.boss)) { if (Wp.kb) this.shove(w, p, Wp.kb * KB_PX.weapon, heavy);
          if (Wp.daze) { w.t = Math.max(w.t || 0, Wp.daze + .4); if (w.act === 'wind') w.act = null; this.dazeMark(w, Wp.daze); }
          if (Wp.pull) { const kx = p.x - w.x, ky = p.y - w.y, kd = Math.hypot(kx, ky) || 1; if (kd > 14) for (let i = 0; i < Math.round(3 * Wp.pull); i++) this.moveBy(w, kx / kd * 3, ky / kd * 3); } }
        if (Wp.bleed && w.hp > 0 && Math.random() < Wp.bleed) this.statusOn(w, 'bleeding', atk * mul); };
      if (heavy) {   // a charged blow: a spin that hits everything round you
        const R = reach * 1.45, cx = p.x, cy = p.y - 6; this.ringFx(cx, cy + 6, R);
        for (let k = 0; k < 4; k++) { const sl = this.fx(cx + Math.cos(k * Math.PI / 2) * 12, cy + Math.sin(k * Math.PI / 2) * 10, 'sword_slash', false); if (sl) sl.setAngle(k * 90).setScale(1.15); }
        if (gem) { const ek = elFxKey(gem.el); if (ek) this.elFx(ek, 'burst', cx, cy + 8); }
        for (const w of [...this.wilds]) if (w.hp > 0 && Math.hypot(w.x - cx, w.y - 8 - cy) < R) hit(w);
      } else if (style === 'thrust') {   // the spear: a long narrow line, through everything on it
        const L = reach * 1.45, x0 = p.x + d[0] * 6, y0 = p.y - 8 + d[1] * 6; this.thrustFx(x0, y0, d, L);
        for (const w of [...this.wilds]) { if (w.hp <= 0) continue; const rx = w.x - x0, ry = w.y - 8 - y0, t = rx * d[0] + ry * d[1], side = Math.abs(rx * d[1] - ry * d[0]); if (t > -4 && t < L + 6 && side < 10) hit(w); }
      } else if (style === 'slam') {   // the hammer: it lands in front of you and the shock goes all round
        const cx = p.x + d[0] * 18, cy = p.y - 6 + d[1] * 18, R = reach * 1.4;
        this.time.delayedCall(120, () => { this.ringFx(cx, cy + 6, R); this.fx(cx, cy, 'rock_smash'); this.cam.shake(120, .006);
          for (const w of [...this.wilds]) if (w.hp > 0 && Math.hypot(w.x - cx, w.y - 8 - cy) < R) hit(w); });
      } else { const cx = p.x + d[0] * 14, cy = p.y - 6 + d[1] * 14, r = style === 'stab' ? reach : reach;
        const sl = this.fx(cx, cy, 'sword_slash', false); if (sl) { sl.setAngle(ang); if (d[0] < -.1) sl.setFlipY(true); if (style === 'stab') { sl.setScale(.6); sl.anims.timeScale = 1.6; } if (style === 'smash') sl.setScale(1.2); if (this.comboN === 3) sl.setScale((sl.scaleX || 1) * 1.35); if (this.comboN === 2) sl.setFlipY(!sl.flipY); }   /* the chain: back-swing, then a bigger third */
        if (gem) { const ek = elFxKey(gem.el); if (ek) this.elFx(ek, 'melee', cx, cy - 2, p.dir).setScale(.75); }   /* a stone in the blade: its element's slash rides along */
        let any = false; for (const w of [...this.wilds]) if (w.hp > 0 && Math.hypot(w.x - cx, w.y - 8 - cy) < r) { hit(w); any = true; }
        if (style === 'smash' && any) { this.fx(cx, cy, 'rock_smash'); this.cam.shake(70, .004); } }
    } else this.time.delayedCall(140, () => { const x = p.x + d[0] * 8, y = p.y - 10 + d[1] * 6, img = 'pj_' + (Wp.proj || (Wp.kind === 'magic' ? 'leaf' : 'pebble')), tex = this.textures.exists(img) ? img : Wp.kind === 'magic' ? 'bolt' : 'fx_pebble';
      if (Wp.kind === 'magic') this.shoot(x, y, d[0], d[1], { spd: (Wp.pspd || 110) * (heavy ? 1.2 : 1), col: 0x9C7BE0, r: heavy ? 5 : 3, dmg: atk * 1.2, splash: (Wp.splash == null ? 22 : Wp.splash) * (1 + sk('magic_area') / 100) * (heavy ? 1.6 : 1), big: heavy ? 1.6 : 0, from: 'hero', img: tex, rot: 1, fx: Wp.fx || (Wp.proj === 'fire' ? 'fire_claw' : Wp.proj === 'shard' ? 'spark_zap' : 'magic_burst'), H, gem, impact, kind: 'magic', chain: Wp.chain || 0, burn: Wp.burn || 0, trail: Wp.proj === 'fire' ? 0xF2B22B : Wp.proj === 'shard' ? 0x5BC9D2 : 0x7FBF40 });
      else this.shoot(x, y, d[0], d[1], { spd: (Wp.pspd || 200) * (1 + sk('proj_speed') / 100), col: 0x978072, r: 2, dmg: atk, from: 'hero', img: tex, rot: 1, fx: Wp.proj === 'arrow' ? null : 'pebble_hit', H, gem, impact, kind: 'ranged', basic: 1, life: (Wp.range || 1.4) * (1 + sk('proj_range') / 100) * (heavy ? 1.3 : 1), splash: Wp.splash || 0, splashMul: .5, pierce: (Wp.pierce || 0) + (heavy ? 3 + sk('heavy_pierce') : 0), kb: (Wp.kb || 0) + (heavy ? 2 : 0), big: heavy ? 1.6 : 0, trail: heavy ? 0xF8D239 : undefined }); });
  },
  // ---- bespoke weapon effects: drawn shots (arrow, iron shot, leaf bolt, crystal shard, fireball), the spear's streak, the hammer's ring, a daze mark ----
  weaponFx() { if (this.textures.exists('pj_arrow')) return;
    const C = { o: '#3A3A50', w: '#B5754D', d: '#6B4B30', s: '#9DA3B7', l: '#EBE4F2', f: '#F8F8F8', g: '#565972', G: '#7D7F99', a: '#268B49', b: '#49A92F', c: '#9BC246', q: '#3A93B0', r: '#5BC9D2', R: '#CB2A2A', O: '#F2B22B', Y: '#F8D239', E: '#E8862A' };
    const P = { arrow: ['.f........o.', 'ffodddddddso', '.f........o.'].map(r => r), arrow_: 0,
      iron: ['.ooo.', 'oGlGo', 'oGGgo', 'ogggo', '.ooo.'], pebble: ['.ooo.', 'osllo', 'osGso', '.ooo.'],
      leaf: ['..ooo..', '.obcbo.', 'obccabo', 'obcabao', '.oabao.', '..ooo..'], shard: ['...oooo..', 'ooorrrfo.', 'oqqrrffro', 'ooorrrro.', '...oooo..'],
      fire: ['...ooooo.', '.ooEOOYOo', 'oREOOYYYo', '.ooEOOYOo', '...ooooo.'] };
    P.arrow = ['.l.........o..', 'lloddddddddsso', '.l.........o..'];
    for (const [k, rows] of Object.entries(P)) { if (!Array.isArray(rows)) continue; const t = this.textures.createCanvas('pj_' + k, rows[0].length, rows.length), g = t.getContext();
      rows.forEach((row, j) => [...row].forEach((ch, i) => { if (C[ch]) { g.fillStyle = C[ch]; g.fillRect(i, j, 1, 1); } })); t.refresh(); } },
  thrustFx(x, y, d, L) { const g = this.add.graphics().setDepth(9987), nx = -d[1], ny = d[0]; g.fillStyle(0xF8F8F8, .95); g.fillTriangle(x + nx * 2.5, y + ny * 2.5, x - nx * 2.5, y - ny * 2.5, x + d[0] * L, y + d[1] * L);
    g.lineStyle(1, 0x9DA3B7, 1); g.lineBetween(x, y, x + d[0] * L, y + d[1] * L); this.tweens.add({ targets: g, alpha: 0, duration: 170, onComplete: () => g.destroy() }); },
  ringFx(x, y, R) { const g = this.add.graphics().setDepth(y - 2), st = { r: 6 }; this.tweens.add({ targets: st, r: R, duration: 220, onUpdate: () => { g.clear(); g.lineStyle(3, 0x3A3A50, .5 * (1 - st.r / R) + .2); g.strokeEllipse(x, y, st.r * 2, st.r * 1.1); g.lineStyle(1.5, 0xE8BB5B, 1 - st.r / R * .7); g.strokeEllipse(x, y, st.r * 2 - 3, st.r * 1.1 - 2); }, onComplete: () => g.destroy() }); },
  dazeMark(w, secs) { if (w.dz && w.dz.active) w.dz.destroy(); const t = w.dz = this.add.text(w.x, w.y - 30, '✶', { fontFamily: 'Fable, Georgia, serif', fontStyle: 'bold', fontSize: '10px', color: '#F8D239', stroke: '#3A3A50', strokeThickness: 3 }).setOrigin(.5).setResolution(4).setDepth(9998);
    this.tweens.add({ targets: t, angle: 360, duration: 600, repeat: -1 }); const ev = this.time.addEvent({ delay: 50, loop: true, callback: () => { if (!t.active) return ev.remove(); t.setPosition(w.x, w.y - 30); if (w.hp <= 0) { t.destroy(); ev.remove(); } } });
    this.time.delayedCall(secs * 1000 + 400, () => { if (t.active) t.destroy(); ev.remove(); }); },
  // lightning from the foe a crystal shard hit to the nearest others; fire that keeps burning
  chainHit(b, from, src) { const near = this.wilds.filter(w => w.hp > 0 && w !== from && Math.hypot(w.x - from.x, w.y - from.y) < 56).sort((a, c) => Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(c.x - from.x, c.y - from.y)).slice(0, b.chain);
    let prev = from; for (const w of near) { const g = this.add.graphics().setDepth(9988), mx = (prev.x + w.x) / 2 + rnd(-5, 5), my = (prev.y + w.y) / 2 - 10 + rnd(-5, 5); g.lineStyle(2, 0xF8F8F8, 1); g.beginPath(); g.moveTo(prev.x, prev.y - 10); g.lineTo(mx, my); g.lineTo(w.x, w.y - 10); g.strokePath(); g.lineStyle(1, 0x5BC9D2, 1); g.strokePath();
      this.tweens.add({ targets: g, alpha: 0, duration: 200, onComplete: () => g.destroy() }); this.fx(w.x, w.y - 10, 'spark_zap'); const d0 = b.dmg; b.dmg = d0 * .6; this.shotHit(b, w, src); b.dmg = d0; prev = w; } },
  burnOn(w, dmg, n, src) { if (w.burnEv) w.burnEv.remove(); w.spr.setTint(0xFFB070); let k = 0;
    w.burnEv = this.time.addEvent({ delay: 800, repeat: n - 1, callback: () => { k++; if (w.hp > 0 && w.spr.active) { const v = Math.max(1, Math.round(dmg * .2)); w.hp = Math.max(0, w.hp - v); this.floatNum(w.x, w.y - 30, v, '#F2B22B'); const f = this.fx(w.x, w.y - 10, 'fire_claw'); if (f) f.setScale(.6); if (w.hp <= 0) this.defeat(w); }
      if (k >= n && w.spr.active) w.spr.clearTint(); } }); },
  // a shot landing on a foe: your own shots carry crits, armour piercing and the ranger's distance and fourth-shot skills
  shotHit(b, w, src) {
    if (b.grp) { if (!w.vol || w.vol[0] !== b.grp) w.vol = [b.grp, 0]; if (w.vol[1] >= 2) return; w.vol[1]++; }
    if (!b.H) return this.hitWild(w, dmgCalc(b.dmg, wDef(w)), src, false, b.el ? { el: b.el, st: b.st } : null);
    const H = b.H, c = Math.random() < H.crit, far = b.kind === 'ranged' && Math.hypot(w.x - b.x0, w.y - b.y0) >= 5 * T ? 1 + sk('ranged_far') / 100 : 1;
    if (b.dmg0 == null) b.dmg0 = b.dmg;   /* a splash or a chain hits for less, and so does its stone */
    this.hitWild(w, dmgCalc(b.dmg * far * (c ? H.mul : 1), wDef(w) * (1 - H.pen)), src, c, { impact: b.impact, gem: b.gem && { ...b.gem, add: b.gem.add * (b.dmg / (b.dmg0 || 1)) } });
    if (b.basic && sk('unerring')) { this.rangedHits = (this.rangedHits || 0) + 1; if (this.rangedHits % 4 === 0 && !b.thru) b.thru = 1; }
  },
  // a white flash on a sprite that's been hit, keeping any tint it had (a burn's orange, say)
  flashW(sp) { if (!sp || !sp.active) return; const was = sp.isTinted ? sp.tintTopLeft : null; sp.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    setTimeout(() => { if (!sp.active) return; sp.setTintMode(Phaser.TintModes.MULTIPLY); if (was != null && was !== 0xffffff) sp.setTint(was); else sp.clearTint(); }, 70); },
  // hit-stop: the world holds still for a few hundredths of a second (real time, so it can't get stuck)
  hitStop(ms) { const end = performance.now() + ms; if (this._hs) { this._hsEnd = Math.max(this._hsEnd, end); return; } this._hs = true; this._hsEnd = end;
    try { this.anims.pauseAll(); this.tweens.timeScale = 0; this.time.timeScale = 0; } catch (e) {}
    const go = () => { const left = this._hsEnd - performance.now(); if (left > 1) return setTimeout(go, left); this._hs = false;
      try { this.anims.resumeAll(); const k = this._slow || 1; this.tweens.timeScale = k; this.time.timeScale = k; } catch (e) {} };
    setTimeout(go, ms); },
  // a dodge just before a blow lands: the world slows for a moment
  perfectDodge() { if (this.perfDone) return; this.perfDone = true; relicDodge(this); stat('perfect'); skPerfect(this); bloomBurst(this,this.p.x,this.p.y,0x99edff,'ring'); popNum(this, this.p.x, this.p.y - 48, 'Perfect!', '#8FD3F4', 10, 900); sfx('sparkle'); if (!calmBloom()) this.cam.flash(120, 190, 230, 255);
    this._slow = SLOWMO; try { this.time.timeScale = SLOWMO; this.tweens.timeScale = SLOWMO; this.anims.globalTimeScale = SLOWMO; } catch (e) {}
    clearTimeout(this._slowT); this._slowT = setTimeout(() => { this._slow = 0; try { if (!this._hs) { this.time.timeScale = 1; this.tweens.timeScale = 1; } this.anims.globalTimeScale = 1; } catch (e) {} }, SLOWMO_MS); },
  // holding attack with a weapon: a ring fills round your feet; let go when it's full for a heavy blow
  heavyTick(now) { const p = this.p, k = Math.min(1, (now - this.holdAt - HEAVY.after * 1000) / (chargeSecs() * 1000)); if (k <= 0) return; this.charging = true;
    const g = this.chargeG || (this.chargeG = this.add.graphics()); g.setDepth(p.y - 1).clear(); g.lineStyle(2, 0x3A3A50, .5).strokeEllipse(p.x, p.y - 1, 26, 11);
    g.lineStyle(2, k >= 1 ? 0xF8D239 : 0xF2E6CA, .95).beginPath(); g.arc(p.x, p.y - 1, 13, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); g.strokePath();
    if (k >= 1) { g.fillStyle(0xF8D239, .18 + .12 * Math.sin(now / 60)).fillEllipse(p.x, p.y - 1, 26, 11); if (!this.chargeFull) { this.chargeFull = true; sfx('sparkle'); this.fx(p.x, p.y - 18, 'level_up'); } }
    this.charge = k; },
  heavyEnd(fire) { const full = this.charge >= 1; if (this.chargeG) { this.chargeG.destroy(); this.chargeG = null; } this.charge = 0; this.charging = false; this.chargeFull = false; this.holdAt = 0;
    if (fire && full) { const h = held(); if (h && ITEMS[h.id].weapon && WEAPONS[h.id]) { this.p.act = null; this.heroAttack(WEAPONS[h.id], true); } } },
  heroDodge() {
    const p = this.p, now = this.time.now; if ((p.act && !p.atk) || (this.dodgeCd || 0) > now || modalOpen() || this.sleeping || stStun(p)) return;
    sfx('dodge'); this.dashTrailUntil=now+185; bloomBurst(this,p.x,p.y,0xa0d8ea,'Gale',5); if (stHas(p, 'rooted')) { p.st.rooted.t = 0; popNum(this, p.x, p.y - 48, 'Broke free!', '#9BC246', 8, 800); }   /* a dodge tears free of roots */
    if (p.atk) { p.act = null; p.atk = false; this.pspr.off('animationcomplete'); }   // a dodge cancels a swing
    { const v = stickVec(this); if (v[0] || v[1]) p.dir = this.dirOf(v[0], v[1], p.dir); }   // dive the way you're pushing
    this.dodgeLen = Math.max(500, 1200 - heroStat('dex') * 20) * (1 - Math.min(40, sk('dodge_cd')) / 100); this.dodgeCd = now + this.dodgeLen; this.heroInv = now + 400 + sk('dodge_safe'); this.dodgeAt = now; this.perfDone = false; if (this.charging) this.heavyEnd(false);
    if (p.free) {   // free movement: a dash the way you push (or face), as far as it's clear
      let [ux, uy] = stickVec(this); const n = Math.hypot(ux, uy); if (n > .15) { ux /= n; uy /= n; } else [ux, uy] = DV[p.dir];
      const L = stHas(p, 'soaked') ? 16 : Math.round(32 * (1 + sk('dodge_far') / 100 + eqDash())); let k = 0; while (k + 2 <= L && this.freeP(p.x + ux * (k + 2), p.y + uy * (k + 2))) k += 2;
      if (k) p.step = { x0: p.x, y0: p.y, x1: p.x + ux * k, y1: p.y + uy * k, t: 0, d: .16 * k / 32 + .04 };
    } else { const d = DV[p.dir], far = stHas(p, 'soaked') ? 1 : 2; let n = 0; while (n < far && this.passable(p.tx + d[0] * (n + 1), p.ty + d[1] * (n + 1))) n++;
    if (n) { p.step = { x0: p.x, y0: p.y, x1: (p.tx + d[0] * n) * T + 8, y1: (p.ty + d[1] * n) * T + 14, t: 0, d: .16 }; p.tx += d[0] * n; p.ty += d[1] * n; } }
    this.pspr.setAlpha(.5); this.time.delayedCall(380, () => this.pspr.setAlpha(1));
  },
  shoot(x, y, dx, dy, o) { const n = Math.hypot(dx, dy) || 1; const b = { x, y, x0: x, y0: y, vx: dx / n * o.spd, vy: dy / n * o.spd, life: 1.4, ...o };
    if (o.efx) { b.ang = Math.atan2(dy, dx); b.spr = this.add.sprite(x, y, o.efx, 8).setOrigin(.75, .5).setDepth(9985).setRotation(b.ang);   /* the shot's tip is at the right edge of its cell: fly by a point just behind the tip */ b.spr.play(o.efx + '_grow'); b.spr.once('animationcomplete', () => b.spr.active && b.spr.play(o.efx + '_fly')); }
    else if (o.img === 'bolt') { b.spr = this.add.sprite(x, y, 'fx', 12).setDepth(9985).setScale(.75); b.spr.play({ key: 'fx_magic_bolt', repeat: -1 }); }
    else if (o.img) { b.spr = this.add.image(x, y, o.img).setDepth(9985); if (o.rot) b.spr.setRotation(Math.atan2(dy, dx)); }
    else b.spr = this.add.circle(x, y, o.r, o.col).setStrokeStyle(1, 0x3A3A50).setDepth(9985);
    (this.shots = this.shots || []).push(b); },
  // hit a wild Fablemon (it turns on whoever hit it)
  // push a foe away from a point: lighter for heavy foes, a quarter while it's winding up or striking (its armour) unless the blow is big
  shove(w, from, px, big) { if (!from || !px) return; const SPw = w.en || SPECIES[w.sp] || {}, kx = w.x - from.x, ky = w.y - from.y, kd = Math.hypot(kx, ky) || 1;
    px *= (SPw.role === 'tank' ? FOE_WEIGHT.tank : 1) * (w.elite ? FOE_WEIGHT.elite : 1) * ((w.act === 'wind' || w.act === 'strike') && !big ? ARMOUR_KB : 1);
    for (let left = px; left > 0; left -= 3) { const st = Math.min(3, left); this.moveBy(w, kx / kd * st, ky / kd * st); } },
  hitWild(w, dmg, from, crit, o) {   // o: { el: the attack's element (the whole blow is elemental), st: chance of that element's status }
    if (from === this.p && from) { const h = held(), Wh = h && WEAPONS[h.id]; if (Wh) { mastHit(h.id); if (Wh.mend && S.mon && !S.mon.down && !S.mon.job && S.mon.hp < monMax()) { S.mon.hp = Math.min(monMax(), S.mon.hp + Math.max(1, Math.round(dmg * Wh.mend))); ui(); } } }   /* weapon mastery: every blow you land; Iris's staff mends your Bloombeast */
    if (from && from === this.p) { if (sk('prime')) w.prime = this.time.now + 2000;   /* Coordinated Strike */
      if (o && sk('el_prec')) { const h = held(), Wh = h && WEAPONS[h.id], e = o.el || (o.gem && o.gem.el); if (Wh && Wh.kind === 'magic' && e && elMult(e, wEl(w)) > 1) dmg = Math.round(dmg * (1 + sk('el_prec') / 100)); } }
    if (from && from === this.mon) { if ((w.prime || 0) > this.time.now) { dmg = Math.round(dmg * (1 + sk('prime') / 100)); w.prime = 0; } if (skHas('accord')) dmg = Math.round(dmg * 1.4);
      if (sk('pack')) { this.packN = (this.packN || 0) + 1; if (this.packN % 5 === 0 && skOnce('pack', 12000)) skBuf('pack', 5000); } }
    if (w.hp <= 0 || !w.spr || !w.spr.active) return;
    sfx(o?.impact || 'hit');
    if (crit) {
      sfx('crit');
      if (!calmBloom()) {
        const burst = this.add.graphics().setPosition(w.x, w.y - 12).setDepth(9998);
        burst.lineStyle(2, 0xF8D239, 1);
        for (let i = 0; i < 6; i++) {
          const a = i * Math.PI / 3, x = Math.cos(a), y = Math.sin(a);
          burst.lineBetween(x * 6, y * 6, x * 12, y * 12);
        }
        this.tweens.add({ targets: burst, scale: 1.7, alpha: 0, duration: 175, onComplete: () => burst.destroy() });
      }
    }
    if (from === this.p && o?.impact && this.counterUntil > this.time.now) {
      this.counterUntil = 0; relicStrike(); dmg = Math.round(dmg * 1.5);
      popNum(this, w.x, w.y - 54, 'Counter!', '#8FD3F4', 10, 680);
    }
    // o.el: the whole blow is that element (a Fablemon's attack). o.gem: a weapon's Runestone adds o.gem.add of its element on top of the
    // physical blow, and only that part meets the type chart.
    const say = k => { if (k !== 1 && (w.elSaid || 0) < this.time.now) { w.elSaid = this.time.now + 1200; popNum(this, w.x, w.y - 42, k > 1 ? 'Strong!' : 'Resisted', k > 1 ? '#F8D239' : '#B9BCC8', 8, 800); } };
    const el = o && (o.el || (o.gem && o.gem.el)), ch = o && (o.el ? o.st : o.gem ? o.gem.ch : 0);
    if (o && o.el) { const k = elMult(o.el, wEl(w)); if (k !== 1) dmg = Math.max(1, Math.round(dmg * k)); say(k); }
    if (o && o.gem) { const k = elMult(o.gem.el, wEl(w)); dmg += Math.max(1, Math.round(o.gem.add * k)); say(k); }
    if (el) dmg = this.react(w, el, dmg);
    if (stHas(w, 'exposed')) dmg = Math.max(1, Math.round(dmg * STATUS.exposed.inc));
    if (w.en && !w.twist && typeof SHIELD_R !== 'undefined' && this.wilds.some(o => o !== w && o.twist === 'shield' && o.hp > 0 && Math.hypot(o.x - w.x, o.y - w.y) < SHIELD_R)) { dmg = Math.max(1, Math.round(dmg * .5)); if ((w.shSaid || 0) < this.time.now) { w.shSaid = this.time.now + 1500; popNum(this, w.x, w.y - 42, 'Shielded', '#8FD3F4', 8, 700); } }   /* a Shielding elite halves the damage to foes near it */
    if (el && ch && Math.random() < ch) this.statusOn(w, EL.status[el], dmg);
    w.hp = Math.max(0, w.hp - dmg);
    bloomBurst(this,w.x,w.y-11,crit?0xffd867:(el && EL.col[el])||0xffe8c1,w.hp<=0?'ring':crit?'spark':el||'chip',w.hp<=0?13:crit?8:4);
    w.aggro = true; w.target = from === this.p ? 'hero' : 'mon';
    if (w.en && w.en.boss && this.bossHit) { this.floatNum(w.x, w.y - 30, crit ? '✦ ' + dmg + '!' : dmg, crit ? '#F8D239' : '#fff'); this.bossHit(w, dmg * (o && o.heavy && from === this.p ? 1 + sk('heavy_poise') / 100 : 1), from); }   /* a guardian doesn't flinch: it flashes, and its stagger bar fills */
    else { const big = o && o.heavy, kb = (o && o.kb) || 1, armoured = w.act === 'wind' || w.act === 'strike', now = this.time.now;
      this.shove(w, from, kb >= 3 ? KB_PX.heavy : kb >= 2 ? KB_PX.finisher : KB_PX.hit * (crit ? 1.5 : 1), big);
      this.flashW(w.spr); this.floatNum(w.x, w.y - 30, crit ? '✦ ' + dmg + '!' : dmg, crit ? '#F8D239' : '#fff');
      if (big || (!armoured && (w.stagT || 0) <= now)) { w.stagT = now + STAGGER_GAP * 1000; w.act = 'hit'; w.t = Math.min(w.t, STAGGER_BACK); w.lunge = null;   /* a stagger: it stops (and drops a wind-up), then comes back at you */
        if (armoured && w.wx) { w.wx.destroy(); w.wx = null; } w.spr.play(w.spr.sp + '_hit'); w.spr.once('animationcomplete', () => { if (w.act === 'hit') w.act = null; }); } }
    if (from === this.p) this.hitStop(crit || (o && o.heavy) ? HITSTOP_MS[1] : HITSTOP_MS[0]);   /* the moment freezes when your blow lands */
    if (w.hp <= 0) this.defeat(w);
  },
  // a reaction: a status already on the foe meets a blow of its trigger element. Returns the blow's new damage.
  react(w, el, dmg) { const now = this.time.now, cd = w.rxCd = w.rxCd || {};
    for (const R of REACT) { if (R.by !== el || !stHas(w, R.set) || (cd[R.name] || 0) > now) continue; cd[R.name] = now + RX_CD * 1000;
      const col = '#' + EL.col[el].toString(16).padStart(6, '0'), set = w.st[R.set]; popNum(this, w.x, w.y - 58, R.name + '!', col, 12, 1100);
      { const ek = elFxKey(el); if (ek) this.elFx(ek, 'burst', w.x, w.y + 2).setScale(1.25); }
      if (R.eat) set.t = 0;
      if (R.k) dmg = Math.round(dmg * (1 + R.k));
      if (R.name === 'Freeze') this.time.delayedCall(0, () => this.statusOn(w, 'frozen', dmg));
      if (R.name === 'Wildfire') for (const o of this.wilds) if (o !== w && o.hp > 0 && Math.hypot(o.x - w.x, o.y - w.y) < 48) { this.statusOn(o, 'burn', set.pow); const ek = elFxKey('Ember'); if (ek) this.elFx(ek, 'burst', o.x, o.y + 2).setScale(.8); }
      if (R.name === 'Purify') for (const o of [...this.wilds]) if (o !== w && o.hp > 0 && Math.hypot(o.x - w.x, o.y - w.y) < 40) { const d = Math.max(1, Math.round(dmg * .3)); o.hp = Math.max(0, o.hp - d); o.aggro = true; this.floatNum(o.x, o.y - 30, d, col); if (o.hp <= 0) this.defeat(o); }
      break; }
    return dmg; },
  // a status lands on a foe: it is refreshed, never stacked. Elites and guardians shake off control in half the time and then can't be
  // controlled again for a few seconds, so nothing can pin them.
  statusOn(w, id, pow) { const D = STATUS[id]; if (!D || w.hp <= 0) return; const tough = w.en && (w.en.boss || w.en.elite), now = this.time.now;
    if (D.ctl && tough) { if ((w.ctlFree || 0) > now) return; w.ctlFree = now + (D.dur / 2 + ST_CTL_REST) * 1000; }
    else if (D.ctl) { if ((w.ctlFree || 0) > now) return; w.ctlFree = now + (D.dur + ST_FOE_REST) * 1000; }   /* ordinary foes too get a short rest after being controlled, so nothing is stun-locked */
    const was = stHas(w, id); (w.st = w.st || {})[id] = { t: (D.ctl && tough ? D.dur / 2 : D.dur) * (1 + sk('st_long') / 100), tick: 1, pow: Math.max((pow || 0) * (1 + sk('st_dmg') / 100), was ? w.st[id].pow || 0 : 0) };
    if (!was) popNum(this, w.x, w.y - 50, D.name, '#' + EL.col[D.el].toString(16).padStart(6, '0'), 8, 900);
    if (D.stun && w.act === 'wind') { w.act = null; w.t = .4; } },
  // every frame: statuses run down, burns and bleeds bite once a second, and each status's icon sits over the foe (st_<id>, 16 px; a
  // square of the element's colour if the picture is missing). Icons belong to the foe and go when the status or the foe does.
  statusTick(dt) {
    for (const w of [...this.wilds]) { if (!w.st) continue; const im = w.stIm = w.stIm || {}, live = w.hp > 0 ? Object.keys(w.st).filter(id => w.st[id].t > 0) : [];
      for (const id of Object.keys(im)) if (!live.includes(id)) { im[id].destroy(); delete im[id]; }
      let n = 0; for (const id of live) { const s = w.st[id], D = STATUS[id]; s.t -= dt;
        if (D.dot) { s.tick -= dt; if (s.tick <= 0) { s.tick += 1; let d = Math.max(1, Math.round(s.pow * D.dot)); if (D.kind === 'el') d = Math.max(1, Math.round(d * elMult(D.el, wEl(w))));
          w.hp = Math.max(0, w.hp - d); popNum(this, w.x + rnd(-6, 6), w.y - 26, '-' + d, '#' + EL.col[D.el].toString(16).padStart(6, '0'), 8, 600); if (w.hp <= 0) { this.defeat(w); break; } } }
        if (!im[id]) im[id] = this.textures.exists(stIcon(id)) ? this.add.image(0, 0, stIcon(id)).setDepth(9990) : this.add.rectangle(0, 0, 5, 5, EL.col[D.el]).setStrokeStyle(1, 0x3A3A50).setDepth(9990);
        im[id].setPosition(Math.round(w.x - (live.length - 1) * 7 + n * 14), Math.round(w.y - sprTall(this, w.spr) - 10)); n++; }
      if (w.hp <= 0) for (const id of Object.keys(im)) { im[id].destroy(); delete im[id]; } } },
  // a status on you ('hero') or your Fablemon ('mon'): refreshed, never stacked; after a control effect you can't be controlled again for a bit
  selfStOn(who, id, pow) { const o = who === 'hero' ? this.p : this.mon, D = STATUS[id], now = this.time.now; if (!D || !o) return;
    if (D.ctl) { if ((o.ctlFree || 0) > now) return; o.ctlFree = now + (D.dur + ST_SELF_REST) * 1000; }
    const was = stHas(o, id); (o.st = o.st || {})[id] = { t: D.dur * (1 - Math.min(50, sk('st_short')) / 100), tick: 1, pow: Math.max(pow || 0, was ? o.st[id].pow || 0 : 0) };
    if (!was) popNum(this, o.x, o.y - 48, D.name, '#' + EL.col[D.el].toString(16).padStart(6, '0'), 8, 900); hudSt(); },
  foeStatus(who, el, dmg) { if (el && EL.status[el] && Math.random() < ST_FOE_CHANCE) this.selfStOn(who, EL.status[el], dmg); },
  // statuses on you and your Fablemon run down; burns and bleeds bite once a second (they can bring you low but never knock you out); an
  // icon over the head, and the same icons under the bar in the HUD
  selfStTick(dt) {
    for (const [who, o, spr] of [['hero', this.p, this.pspr], ['mon', this.mon, this.mspr]]) { if (!o || !o.st) continue; const im = o.stIm = o.stIm || {};
      const here = who === 'hero' ? S.hero.hp > 0 : !S.mon.down && !S.mon.job && S.named, live = here ? Object.keys(o.st).filter(id => o.st[id].t > 0) : [];
      for (const id of Object.keys(im)) if (!live.includes(id)) { im[id].destroy(); delete im[id]; }
      let n = 0, hurt = false;
      for (const id of live) { const s = o.st[id], D = STATUS[id]; s.t -= dt;
        if (D.dot) { s.tick -= dt; if (s.tick <= 0) { s.tick += 1; let d = Math.max(1, Math.round(s.pow * D.dot)); if (D.kind === 'el' && who === 'mon') d = Math.max(1, Math.round(d * elMult(D.el, (SPECIES[monSp()] || {}).type)));
          const H = who === 'hero' ? S.hero : S.mon; H.hp = Math.max(1, H.hp - d); hurt = true; popNum(this, o.x + rnd(-6, 6), o.y - 26, '-' + d, '#' + EL.col[D.el].toString(16).padStart(6, '0'), 8, 600); } }
        if (!im[id]) im[id] = this.textures.exists(stIcon(id)) ? this.add.image(0, 0, stIcon(id)).setDepth(9990) : this.add.rectangle(0, 0, 5, 5, EL.col[D.el]).setStrokeStyle(1, 0x3A3A50).setDepth(9990);
        im[id].setPosition(Math.round(o.x - (live.length - 1) * 7 + n * 14), Math.round(o.y - sprTall(this, spr) - 10)); n++; }
      if (hurt) ui(); if (live.length !== (o.stN || 0) || live.some(id => o.st[id].t <= 0)) { o.stN = live.length; hudSt(); } } },
  floatNum(x, y, v, col) { popNum(this, x, y, (typeof v === 'number' ? '-' : '') + v, col, 12, 750); },
  defeat(w) {
    if (w.raid && this.raid && !w.raidCounted) { w.raidCounted=true; this.raid.kills++; }
    sfx(w.en && w.en.boss ? 'boom' : 'foeDie'); questEv('beat'); if (S.run && w.en) { bountyEv('kill'); if (w.en.elite && !w.en.boss && !w.small) bountyEv('elite'); if (w.twist && !w.small) bountyEv('twist', 1, w.twist); } if (w.tut && this.tutWon) this.tutWon();
    w.act = 'faint'; w.spr.play(w.spr.sp + '_faint');
    w.spr.once('animationcomplete', () => this.tweens.add({ targets: w.spr, alpha: 0, duration: 400, onComplete: () => { w.spr.destroy(); this.wilds.splice(this.wilds.indexOf(w), 1); this.time.delayedCall(20000, () => this.spawnWild()); } }));
    const DX = diffNow(), xp = Math.max(1, Math.round(foeXP(w.lv, S.hero.lv) * (S.run ? RUN_XP * DX.xp : 1))), gold = Math.round(w.lv * RUN_GOLD * DX.gold * (S.run ? 1 + sk('gold_pct') / 100 : 1)); S.gold += gold; let msg = `+${xp} XP, +${gold}g`;
    S.hero.xp += xp; while (S.hero.xp >= heroNext() && S.hero.lv < 100) { S.hero.xp -= heroNext(); S.hero.lv++; S.hero.pts += PTS_PER_LV; S.hero.hp = heroMax(); msg = `Level ${S.hero.lv}! +${PTS_PER_LV} attribute points${S.hero.lv % 2 ? '' : ', +1 skill point'}`; }
    const form0 = monSp(), hlv = S.hero.lv;
    if (!S.mon.job && !S.mon.down) { S.mon.xp += Math.round(foeXP(w.lv, S.mon.lv) * (S.run ? RUN_XP * (1 + sk('mon_xp') / 100) : 1)); while (S.mon.xp >= monNext()) { S.mon.xp -= monNext(); S.mon.lv++; S.mon.pts = (S.mon.pts || 0) + PTS_PER_LV; S.mon.hp = monMax(); msg += `. ${S.mon.name} reached level ${S.mon.lv}! (see your journal)`; } }
    if (S.hero.lv > hlv) this.fx(this.p.x, this.p.y - 16, 'level_up');
    toast(msg, 2400); ui(); save(); if (monSp() !== form0) this.time.delayedCall(900, () => this.evolve(form0));
  },
  // you or your Fablemon take a hit
  hurtHero(dmg, from, hazard = false) {
    if ((this.heroInv || 0) > this.time.now && this.dodgeAt && this.time.now - this.dodgeAt < perfMs()) this.perfectDodge();
    if ((this.heroInv || 0) > this.time.now || this.sleeping) return;
    if (!hazard && this.blocking) { dmg = shieldDamage(this, from, dmg); if (!dmg) return; }
    this.heroInv = this.time.now + 500; sfx('hurt'); if (stHas(this.p, 'exposed')) dmg *= STATUS.exposed.inc; dmg = heroTaken(dmg * armRes(wEl(from)));
    S.hero.hp = Math.max(0, S.hero.hp - dmg); this.floatNum(this.p.x, this.p.y - 34, dmg, '#ff8a8a'); this.cam.shake(80, .004); this.pspr.setTint(0xff9a9a); this.time.delayedCall(150, () => this.pspr.clearTint()); ui();
    if (S.hero.hp > 0 && !this.tutW) this.foeStatus('hero', wEl(from), dmg);
    if (S.hero.hp <= 0 && this.tutW) S.hero.hp = 1;   // nobody is knocked out in the opening fight
    if (S.hero.hp <= 0 && (this.arena || (this.raid && this.raid.practice))) { S.hero.hp = 1; if (this.arena) arenaEnd(this, false); else raidEnd(this, 'lost'); return; }   /* the Proving Grounds: you yield instead (src/places.js) */
    if (S.hero.hp <= 0) { for (const w of this.wilds) { w.aggro = false; w.cool = 4; } this.sleeping = true;
      fadeThen(() => { S.hero.hp = Math.round(heroMax() / 2); S.mon.hp = Math.max(S.mon.hp, Math.round(monMax() / 2)); S.mon.down = false; window._spawn = 'bed'; save(); this.scene.start('house'); }, () => toast('You were knocked out and woke up at home.', 2800)); }
  },
  hurtMon(dmg, el) {   // el: the attacker's element; your Fablemon takes more from what it is weak to and less from what it resists
    const m = this.mon; if ((m.inv || 0) > this.time.now || S.mon.down) return; m.inv = this.time.now + 500; sfx('monHurt');
    { const k = elMult(el, (SPECIES[monSp()] || {}).type); if (k !== 1) { dmg = Math.max(1, Math.round(dmg * k)); popNum(this, m.x, m.y - 42, k > 1 ? 'Weak!' : 'Resisted', k > 1 ? '#ff8a8a' : '#B9BCC8', 8, 800); } }
    if (stHas(m, 'exposed')) dmg *= STATUS.exposed.inc;
    if (monRole() === 'melee') dmg *= MELEE_GUARD;
    dmg = Math.max(1, Math.round(dmg * (1 - Math.min(60, sk('mon_taken') + (S.mon.hp < monMax() / 2 ? sk('mon_guard') : 0) + (skHas('pack') ? 10 : 0)) / 100))); dmg += Math.round(monStat('def') * .5 * (1 - stMul(m, 'def'))); S.mon.hp = Math.max(0, S.mon.hp - Math.max(1, dmg));   /* its defence was already taken off by the blow (counted once since the balance audit, 5 Dec 2026); Fractured gives a fifth of it back */ this.floatNum(m.x, m.y - 30, dmg, '#ffb08a');
    if (S.mon.hp > 0 && !this.tutW) this.foeStatus('mon', el, dmg);
    m.rejoin=m.fadeIn=false; this.mspr.setAlpha(1); ui();
    if (S.mon.hp <= 0 && this.tutW) S.mon.hp = 1;
    if (S.mon.hp <= 0) { S.mon.down = true; m.act = 'faint'; this.mspr.play(this.mspr.sp + '_faint'); toast(`${S.mon.name} fainted. ${S.run ? "It'll get back up when the room is clear." : "It'll be back on its feet in a minute."}`, 2400);
      const fallen=S.mon;
      this.mspr.once('animationcomplete', () => {
        if (S.mon===fallen && m.act==='faint') { this.mspr.setAlpha(S.mon.down ? .5 : 1); m.act=null; }
      });
      this.time.delayedCall(60000, () => { if (S.mon===fallen && S.mon.down) { S.mon.down = false; S.mon.hp = Math.round(monMax() * .3); this.mspr.setAlpha(1); ui(); } }); }
    else {
      m.act='hit'; this.mspr.play(this.mspr.sp+'_hit');
      this.mspr.once('animationcomplete',()=>{ if (m.act==='hit') m.act=null; });
    }
  },
  // the Fablemon fights by its role; returns true while it's busy fighting
  monFight(dt) {
    const m = this.mon, p = this.p; if (S.mon.down || m.act === 'hit' || m.act === 'faint' || m.act === 'atk') return true;
    if (stStun(m)) { this.idleMon(m, this.mspr); return true; }   /* stunned or frozen: it stands still */
    const foes = this.wilds.filter(w => w.aggro && w.hp > 0 && Math.hypot(w.x - p.x, w.y - p.y) < 140);
    if (!foes.length) return false;
    if (m.rejoin || m.fadeIn) { m.rejoin=m.fadeIn=false; this.mspr.setAlpha(1); }
    m.route=null; m.speed=0;
    const f = foes.sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y))[0], dx = f.x - m.x, dy = f.y - m.y, d = Math.hypot(dx, dy) || 1, role = monRole();
    const want = role === 'ranged' ? 70 : role === 'magic' ? 60 : 16, sp = 90 * dt * (1 + sk('mon_speed') / 100) * stMul(m, 'move');
    if (!m.act) { m.dir = this.dirMon(dx, dy, m.dir);
      const step=d> want+6 ? sp : (d<want-14 && role!=='melee' && role!=='tank' ? -sp : 0);
      if (step) {
        const x=m.x,y=m.y;
        this.moveBy(m,dx/d*step,dy/d*step);
        const moved=Math.hypot(m.x-x,m.y-y);
        if (moved) bloomStep(m,this.mspr,moved); else this.idleMon(m,this.mspr);
      }
      else this.idleMon(m, this.mspr); }
    if (role === 'tank') for (const w of foes) if (Math.hypot(w.x - m.x, w.y - m.y) < 60) w.target = 'mon';
    const now = this.time.now, cd = monCd(role) / stMul(m, 'aspd') * (1 - Math.min(40, sk('mon_aspd')) / 100) * (skHas('accord') ? .75 : 1);
    if (!m.act && (this.monCd || 0) < now && d <= want + 8) {
      this.monCd = now + cd; m.act = 'atk'; this.mspr.play(this.mspr.sp + '_atk_' + m.dir); this.time.delayedCall(420, () => { if (m.act === 'atk') m.act = null; });
      const pow = monStat('pow') * monMul() * stMul(m, 'out');
      if (role === 'melee' || role === 'tank') this.time.delayedCall(170, () => { if (f.hp > 0 && Math.hypot(f.x - m.x, f.y - m.y) < 30) {
        this.hitWild(f, dmgCalc(pow * (role === 'tank' ? 1 : MON_ROLE_MUL.melee), wDef(f)), m, false, { el: SPECIES[monSp()].type, st: ST_CHANCE * (1 + sk('mon_st') / 100) });
        { const ek = elFxKey(SPECIES[monSp()].type), D = DV[m.dir]; if (ek) this.elFx(ek, 'melee', (m.x + f.x) / 2 + D[0] * 6, (m.y + f.y) / 2 - 12 + D[1] * 6, m.dir); else this.fx(f.x, f.y - 12, SPECIES[monSp()].fx, m.dir === 'left'); } if (role === 'tank') this.fx(m.x, m.y - 14, 'shield_taunt'); } });
      else this.time.delayedCall(200, () => this.shoot(m.x, m.y - 12, f.x - m.x, f.y - 8 - (m.y - 12), role === 'magic' ? { spd: 120, col: EL.col[SPECIES[monSp()].type] || 0xF29A2B, r: 3, dmg: pow * MON_ROLE_MUL.magic, splash: 22, from: 'mon', fx: SPECIES[monSp()].fx, el: SPECIES[monSp()].type, st: ST_CHANCE * (1 + sk('mon_st') / 100), efx: elFxKey(SPECIES[monSp()].type), ekind: 'burst' } : { spd: 190, col: 0xF4E8CC, r: 2, dmg: pow * MON_ROLE_MUL.ranged, from: 'mon', fx: SPECIES[monSp()].fx, el: SPECIES[monSp()].type, st: ST_CHANCE * (1 + sk('mon_st') / 100), efx: elFxKey(SPECIES[monSp()].type), ekind: 'fizz' }));
    }
    return true;
  },
  // wild Fablemon: wander until you come close or hit them, then chase, wind up ("!") and strike. A melee foe's strike lunges up to LUNGE px
// at you (7 Dec 2026 audit), so backing off during its wind-up isn't enough: dodge it.
  combat(dt) {
    dt *= this._slow || 1;   /* a perfect dodge slows the foes */
    if (this.raid && document.body.classList.contains('talking')) return;   /* a raid holds still while someone talks */
    const p = this.p, m = this.mon, now = this.time.now; this.statusTick(dt); this.selfStTick(dt);
    for (const w of [...this.wilds]) {
      if (w.hp <= 0 || w.act === 'faint' || w.script) continue; if (w.cool > 0) w.cool -= dt;
      if (w.lunge) { const L = w.lunge, st = Math.min(L.left, 260 * dt); this.moveBy(w, L.ux * st, L.uy * st); L.left -= st; if (L.left <= 0) w.lunge = null; }
      if (stStun(w)) { if (w.act !== 'strike' && w.act !== 'hit') this.idleMon(w, w.spr); continue; }   /* stunned or frozen */
      const dp = Math.hypot(w.x - p.x, w.y - p.y);
      if (w.raid && raidMove(this, w, dt, dp)) continue;   /* night raids (src/raids.js): march on the crystal */
      if (!w.aggro && w.cool <= 0 && dp < 56 && !this.sleeping) { w.aggro = true; w.target = 'hero'; }
      if (w.aggro && !w.en && (Math.hypot(w.x - w.home[0], w.y - w.home[1]) > 200 || dp > 220)) { w.aggro = false; w.hp = w.max; }
      if (!w.aggro) { if (w.en && w.en.root) this.idleMon(w, w.spr); else this.wander(w, dt, w.zone || MEADOW, 22); continue; }   /* a rooted foe (the Bog Hydra) stays put */
      if (w.spr.anims.timeScale !== 1) w.spr.anims.timeScale = 1;   /* back to full-speed steps once it's after you */
      if (w.act === 'hit' || w.act === 'stagger' || w.act === 'charge' || w.act === 'cast') continue;   /* a guardian busy with one of its moves (src/expedition.js) */
      const tgt = w.target === 'mon' && !S.mon.down && !S.mon.job ? m : p, dx = tgt.x - w.x, dy = tgt.y - w.y, d = Math.hypot(dx, dy) || 1;
      w.t -= dt * stMul(w, 'aspd');
      const SPw = w.en || SPECIES[w.sp], RL = WILD_ROLE[SPw.role], far = SPw.role === 'ranged' || SPw.role === 'magic', spd = RL.spd * (SPw.spd || 1) * stMul(w, 'move') * (w.fast || 1);
      if (w.act === 'wind') { if (w.t <= 0) { w.act = 'strike'; w.spr.play(w.spr.sp + '_atk_' + w.dir);
        if (!far && !(w.en && w.en.boss)) { const L = Math.min(LUNGE, d - 14); if (L > 2) w.lunge = { ux: dx / d, uy: dy / d, left: L }; }   /* a melee foe lunges at where you are */
        if (far) this.time.delayedCall(170, () => { if (w.hp > 0) this.shoot(w.x, w.y - 12, tgt.x - w.x, tgt.y - 8 - (w.y - 12), SPw.role === 'magic' ? { spd: 95, col: 0x3A93B0, r: 3, dmg: wAtk(w), splash: 20, from: 'wild', src: w, fx: SPw.fx } : { spd: 150, col: 0x64B63B, r: 2, dmg: wAtk(w), from: 'wild', src: w, fx: 'pebble_hit' }); });
        else this.time.delayedCall(170, () => { if (w.tut && tgt === p && w.hp > 0 && this.time.now - ((this.dodgeCd || 0) - (this.dodgeLen || 0)) < 800 && (Math.hypot(tgt.x - w.x, tgt.y - w.y) >= 26 || (this.heroInv || 0) > this.time.now)) this.tutDodged();
          if (w.hp > 0 && w.act === 'strike' && Math.hypot(tgt.x - w.x, tgt.y - w.y) < 26) { const dmg = dmgCalc(wAtk(w), tgt === p ? heroDef() : monStat('def')); this.fx(tgt.x, tgt.y - 12, SPw.fx, w.dir === 'left'); if (tgt === p) this.hurtHero(dmg, w); else this.hurtMon(dmg, wEl(w)); } });
        w.spr.once('animationcomplete', () => { if (w.act === 'strike') { w.act = null; w.t = rnd(.8, 1.3); } }); } continue; }
      if (w.act === 'strike') continue;
      w.dir = this.dirOf(dx, dy, w.dir);
      if (d > RL.want + 4) { this.moveBy(w, dx / d * spd * dt, dy / d * spd * dt); w.spr.play(w.spr.sp + '_walk_' + w.dir, true); }
      else if (far && d < RL.want - 22) { this.moveBy(w, -dx / d * spd * dt, -dy / d * spd * dt); w.spr.play(w.spr.sp + '_walk_' + w.dir, true); }
      else { this.idleMon(w, w.spr);
        if (w.t <= 0) { w.act = 'wind'; w.t = .55; const ex = this.add.text(w.x, w.y - 32, '!', { fontFamily: 'Fable, Georgia, serif', fontStyle: 'bold', fontSize: '14px', color: '#F2B22B', stroke: '#3A3A50', strokeThickness: 3 }).setOrigin(.5).setDepth(9999).setResolution(4); this.time.delayedCall(500, () => ex.destroy()); } }
    }
    // shots in flight
    for (const b of [...(this.shots || [])]) { b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; b.spr.setPosition(b.x, b.y);
      if (b.trail && (b.tr = (b.tr || 0) + dt) > .04) { b.tr = 0; const q = this.add.rectangle(b.x + rnd(-1, 1), b.y + rnd(-1, 1), 2, 2, b.trail).setDepth(9984); this.tweens.add({ targets: q, alpha: 0, y: q.y - 3, duration: 260, onComplete: () => q.destroy() }); }
      if (b.from === 'wild') { // a wild Fablemon's shot: hits you or your Fablemon
        const onP = Math.hypot(p.x - b.x, p.y - 10 - b.y) < 9, onM = !S.mon.down && !S.mon.job && Math.hypot(m.x - b.x, m.y - 10 - b.y) < 9;
        if (onP || onM || b.life <= 0) { const cx = b.x, cy = b.y + 10; if (b.fx) this.fx(b.x, b.y, b.fx);
          if (b.splash) { if (Math.hypot(p.x - cx, p.y - cy) < b.splash) this.hurtHero(dmgCalc(b.dmg, heroDef()), b.src); if (!S.mon.job && Math.hypot(m.x - cx, m.y - cy) < b.splash) this.hurtMon(dmgCalc(b.dmg, monStat('def')), wEl(b.src)); }
          else if (onP) this.hurtHero(dmgCalc(b.dmg, heroDef()), b.src); else if (onM) this.hurtMon(dmgCalc(b.dmg, monStat('def')), wEl(b.src));
          b.spr.destroy(); this.shots.splice(this.shots.indexOf(b), 1); }
        continue; }
      const hitW = this.wilds.find(w => w.hp > 0 && w !== b.skip && !(b.hits && b.hits.includes(w)) && Math.hypot(w.x - b.x, w.y - 10 - b.y) < 10);
      if (hitW || b.life <= 0 || this.solidAt(Math.floor(b.x / T), Math.floor((b.y + 8) / T)) && !hitW && b.life < 1.3) {
        const src = b.from === 'hero' ? p : b.from === 'tower' ? b.src : m;   /* a raid tower's shot (src/raids.js) */
        let eo = null; if (b.efx) { if (b.ekind === 'burst') eo = this.elFx(b.efx, 'burst', hitW ? hitW.x : b.x, hitW ? hitW.y + 2 : b.y + 10); else this.elFx(b.efx, 'fizz', b.x, b.y, null, b.ang); }
        else if (b.fx) this.fx(hitW ? hitW.x : b.x, hitW ? hitW.y - 10 : b.y, b.fx);
        if (b.splash) { const cx = hitW ? hitW.x : b.x, cy = hitW ? hitW.y : b.y + 10;
          const d0 = b.dmg; for (const w of [...this.wilds]) if (w.hp > 0 && Math.hypot(w.x - cx, w.y - cy) < b.splash) { b.dmg = d0 * (w === hitW || !b.splashMul ? 1 : b.splashMul); this.shotHit(b, w, src);
            if (w.hp > 0 && b.burn) this.burnOn(w, d0, b.burn, src);
            if (w.hp > 0 && b.kb) this.shove(w, { x: cx, y: cy }, b.kb * KB_PX.weapon); } b.dmg = d0; }
        else if (hitW) { this.shotHit(b, hitW, src); if (b.chain) this.chainHit(b, hitW, src);
          if (b.pierce > 0) { b.pierce--; b.dmg *= .8; (b.hits = b.hits || []).push(hitW); this.fx(hitW.x, hitW.y - 10, 'pebble_hit'); continue; }   // an arrow flies on, a little weaker each time
          if (b.thru === 1) { b.thru = 2; b.skip = hitW; continue; } }
        if (eo && hitW) eo.setPosition(hitW.x, hitW.y + 2).setDepth(hitW.y + 3);   /* the burst stays under a foe the blow has knocked back */
        b.spr.destroy(); this.shots.splice(this.shots.indexOf(b), 1); } }
    const fighting = this.wilds.some(w => w.aggro && w.hp > 0 && Math.hypot(w.x - p.x, w.y - p.y) < 140);
    if (fighting !== this.wasFighting) { this.wasFighting = fighting; battleUi(fighting); drawWeapon(fighting); if (!fighting) this.rangedHits = 0; }
    skTick(dt); aimMark(this);
    { const cd = Math.max(0, ((this.dodgeCd || 0) - now) / (this.dodgeLen || 1200)); if (cd !== this.cdShown) { this.cdShown = cd; $('dodge').style.setProperty('--cd', cd.toFixed(2)); } }
    { const it = ITEMS[S.quickHeal], t = it && (it.mfood ? feedMon.t : eatHeld.t), hc = t ? Math.max(0, Math.min(1, (t - performance.now()) / (EAT_FIGHT_CD * 1000))) : 0; if (hc !== this.hcShown) { this.hcShown = hc; $('heal').style.setProperty('--cd', hc.toFixed(2)); } }
    // out of a fight you slowly get your breath back
    if (!fighting && S.hero.hp < heroMax() && (this.regenT = (this.regenT || 0) + dt) > 3) { this.regenT = 0; S.hero.hp = Math.min(heroMax(), S.hero.hp + 1); ui(); }
  },
});
// the ⚔ character menu: level, stats to spend points on, and armour
// ---------- the farmhouse (from the original game's house.js): walk in through the door, sleep in the bed, furnish it ----------
const FURN = {
  f_bed: { name: 'Patchwork Bed', w: 2, h: 2, use: 'sleep', c: 0xB5754D, desc: 'A wooden bed with a hand-stitched quilt. Sleep in it to end the day.' },
  f_bedside: { name: 'Bedside Cabinet', w: 1, h: 1, c: 0x8A5A3C, desc: 'A little two-drawer cabinet.' },
  f_armchair: { name: 'Sage Armchair', w: 1, h: 1, c: 0x6E9A5A, desc: 'A soft green armchair with a cushion.' },
  f_rug: { name: 'Braided Rug', w: 3, h: 2, flat: true, c: 0xB04A3C, desc: 'A big oval rug in red and cream. Furniture can stand on it.' },
  f_chest: { name: 'Acorn Chest', w: 2, h: 1, use: 'chest', c: 0x9A6438, desc: 'A storage chest with an acorn clasp.' },
  f_stool: { name: 'Flower Stool', w: 1, h: 1, c: 0xC98A5B, desc: 'A small stool with an embroidered seat.' },
  f_table: { name: 'Trestle Table', w: 2, h: 1, c: 0xA0683F, desc: 'A sturdy farmhouse table.' },
  f_chair: { name: 'Ladderback Chair', w: 1, h: 1, c: 0x8A5A3C, desc: 'A tall wooden chair with a green seat.' },
  f_stove: { name: 'Stone Cookstove', w: 1, h: 1, use: 'cook', c: 0x56566E, desc: 'An iron range set in stone. Cook on it, just like a cooking pot.' },
  f_sink: { name: 'Farmhouse Sink', w: 1, h: 1, c: 0xD9D2C0, desc: 'A deep white sink in a wooden cabinet.' },
  f_dresser: { name: 'Crockery Dresser', w: 2, h: 1, c: 0x7A9A86, desc: 'Plates, jars and a trailing plant.' },
  f_bench: { name: 'Oak Bench', w: 2, h: 1, c: 0xA0683F, desc: 'A simple oak bench.' },
  f_workbench: { name: "Carpenter's Workbench", w: 2, h: 1, use: 'craft', c: 0xB5854D, desc: 'Craft at it without going outside.' },
  f_bookcase: { name: 'Bookcase', w: 2, h: 1, use: 'journal', c: 0x7A4E34, desc: 'Full of books.' },
  f_desk: { name: 'Field-Journal Desk', w: 2, h: 1, use: 'weather', c: 0x8A5A3C, desc: "A writing desk with an almanac: it has tomorrow's weather." },
  f_fern: { name: 'Potted Fern', w: 1, h: 1, c: 0x4F8F46, desc: 'A fern in a painted pot.' },
  f_basket: { name: 'Cushioned Bloombeast Basket', w: 1, h: 1, use: 'basket', c: 0xC9A06A, desc: 'A cosy woven bed for a small Bloombeast.' },
  f_lamp: { name: 'Brass Standing Lantern', w: 1, h: 1, glow: true, c: 0xC9A040, desc: 'A tall brass lantern that lights the room.' },
  f_sofa: { name: 'Sage Sofa', w: 2, h: 1, c: 0x6E9A5A, desc: 'A deep green sofa with leaf cushions and a checked throw.' },
  f_coffeetable: { name: 'Oak Coffee Table', w: 1, h: 1, c: 0xA0683F, desc: 'A low round table with painted leaves.' },
  f_wardrobe: { name: 'Carved Wardrobe', w: 2, h: 1, use: 'chest', c: 0x6A4430, desc: 'A tall wardrobe carved with leaves. Store your things in it.' },
  f_mirror: { name: 'Oval Dressing Mirror', w: 1, h: 1, c: 0xA9C6D9, desc: 'A standing mirror with a carved frame.' },
  f_rocker: { name: 'Rocking Chair', w: 1, h: 1, c: 0x8A5A3C, desc: 'A rocking chair with a green cushion.' },
  f_runner: { name: 'Woven Runner', w: 2, h: 2, flat: true, c: 0x5E8A6A, desc: 'A long woven runner with a leaf pattern. Furniture can stand on it.' },
  f_fireplace: { name: 'Cottage Fireplace', w: 2, h: 1, glow: true, warm: true, c: 0x9A4A3A, desc: 'A brick hearth with a crackling fire.' },
  f_trolley: { name: 'Tea Trolley', w: 1, h: 1, c: 0xB5854D, desc: 'A little trolley with a teapot and cups.' },
  f_icebox: { name: 'Blue Enamel Icebox', w: 1, h: 1, use: 'chest', c: 0x6C9AC9, desc: 'A cold store for food.' },
  f_island: { name: 'Kitchen Island', w: 2, h: 1, c: 0xA0683F, desc: 'A butcher-block worktop with cupboards.' },
  f_bakersrack: { name: "Baker's Rack", w: 1, h: 1, c: 0x56566E, desc: 'Iron shelves of bread, buns and jars.' },
  f_churn: { name: 'Butter Churn', w: 1, h: 1, c: 0xC9B08A, desc: 'A painted crock with a wooden dasher.' },
  f_loom: { name: 'Weaving Loom', w: 1, h: 1, c: 0xA0683F, desc: 'A loom with a half-woven green cloth.' },
  f_potwheel: { name: "Potter's Wheel", w: 1, h: 1, c: 0xB07A5A, desc: 'A kick wheel with a pot on it.' },
  f_sewing: { name: 'Sewing Table', w: 2, h: 1, c: 0x56566E, desc: 'A treadle sewing machine on a carved table.' },
  f_spinning: { name: 'Spinning Wheel', w: 1, h: 1, c: 0xA0683F, desc: 'A wooden spinning wheel.' },
  f_herbrack: { name: 'Herb-Drying Rack', w: 1, h: 1, c: 0x6E9A5A, desc: 'Bunches of sage, lavender and chamomile hung to dry.' },
  f_potting: { name: 'Potting Station', w: 2, h: 1, c: 0x8A6A4A, desc: 'A bench of seed trays, baskets and tools.' },
  f_cattree: { name: 'Cat Tree', w: 1, h: 1, c: 0xC9A06A, desc: 'Platforms, a den and a dangling pompom.' },
  f_kennel: { name: 'Indoor Kennel', w: 1, h: 1, c: 0xA0683F, desc: 'A little house with a soft cushion inside.' },
  f_bowls: { name: 'Double Feeding Bowls', w: 1, h: 1, c: 0x6C9AC9, desc: 'Two bowls in a wooden stand.' },
  f_scratcher: { name: 'Mushroom Scratching Post', w: 1, h: 1, c: 0xB04A3C, desc: 'A scratching post with a toadstool top.' },
  f_terrarium: { name: 'Moss Terrarium', w: 1, h: 1, c: 0x8FC2A0, desc: 'A glass case of moss, ferns and tiny stones.' },
  f_windowseat: { name: 'Cushioned Window Seat', w: 2, h: 1, c: 0x7A9A86, desc: 'A seat under a curtained window, full of cushions.' },
  // displays (10 Dec 2026, the developer's ask; src/displays.js): on the farm or in the farmhouse
  f_weapon_rack: { name: 'Weapon Rack', w: 2, h: 1, use: 'disp', c: 0xA85F46, desc: 'Hangs up to three weapons to show them off.' },
  f_armour_stand: { name: 'Armour Stand', w: 1, h: 1, use: 'disp', c: 0xC18452, desc: 'A wooden figure that wears a helm, body piece, leggings, boots and a shield.' },
};
const FURN_RECIPES = { f_weapon_rack: { wood: 30, copper_bar: 1 }, f_armour_stand: { wood: 25, fiber: 10 }, f_bed: { wood: 18, fiber: 12 }, f_bedside: { wood: 8, stone: 3 }, f_armchair: { wood: 12, fiber: 13 }, f_rug: { fiber: 16 }, f_chest: { wood: 16, stone: 6 },
  f_stool: { wood: 4, fiber: 2 }, f_table: { wood: 16 }, f_chair: { wood: 6, fiber: 2 }, f_stove: { stone: 40 }, f_sink: { wood: 10, stone: 12 }, f_dresser: { wood: 22, stone: 6 },
  f_bench: { wood: 10 }, f_workbench: { wood: 20, stone: 12 }, f_bookcase: { wood: 18, fiber: 3 }, f_desk: { wood: 14, stone: 6, fiber: 2 }, f_fern: { stone: 3, fiber: 4 },
  f_basket: { fiber: 12 }, f_lamp: { stone: 12, wood: 2 },
  f_sofa: { wood: 22, fiber: 22 }, f_coffeetable: { wood: 9 }, f_wardrobe: { wood: 24, stone: 9 }, f_mirror: { wood: 9, stone: 8 }, f_rocker: { wood: 12, fiber: 4 }, f_runner: { fiber: 18 },
  f_fireplace: { stone: 26, wood: 6 }, f_trolley: { wood: 10, stone: 8 }, f_icebox: { stone: 36 }, f_island: { wood: 18, stone: 6 }, f_bakersrack: { stone: 18, wood: 5, fiber: 3 }, f_churn: { stone: 5, wood: 3 },
  f_loom: { wood: 14, fiber: 8 }, f_potwheel: { wood: 8, stone: 6 }, f_sewing: { wood: 12, stone: 22 }, f_spinning: { wood: 12, fiber: 4 }, f_herbrack: { wood: 6, fiber: 3 }, f_potting: { wood: 15, stone: 3 },
  f_cattree: { wood: 12, fiber: 14 }, f_kennel: { wood: 12, fiber: 4 }, f_bowls: { stone: 4, wood: 3 }, f_scratcher: { wood: 4, fiber: 10 }, f_terrarium: { stone: 16, fiber: 2 }, f_windowseat: { wood: 18, fiber: 10 } };
for (const [id, F] of Object.entries(FURN)) { ITEMS[id] = { name: F.name, icon: 'fu_' + id, furn: true, stack: 99, sell: 1, desc: F.desc + ' Place it in your farmhouse.' }; RECIPES.push({ out: id, n: 1, need: FURN_RECIPES[id] }); }
for (const id of ['f_weapon_rack', 'f_armour_stand']) Object.assign(ITEMS[id], { place: 'obj', w: FURN[id].w, desc: FURN[id].desc + ' Place it on your farm or in your farmhouse. Hit it with the axe to pick it up (empty it first).' });
CRAFT_TABS.push(['Bedroom & living', ['f_bed', 'f_bedside', 'f_armchair', 'f_rug', 'f_chest', 'f_stool']],
  ['Kitchen & dining', ['f_table', 'f_chair', 'f_stove', 'f_sink', 'f_dresser', 'f_bench']],
  ['Workshop & touches', ['f_workbench', 'f_bookcase', 'f_desk', 'f_fern', 'f_basket', 'f_lamp']],
  ['Sitting room & bedroom', ['f_sofa', 'f_coffeetable', 'f_wardrobe', 'f_mirror', 'f_rocker', 'f_runner']],
  ['Hearth & kitchen', ['f_fireplace', 'f_trolley', 'f_icebox', 'f_island', 'f_bakersrack', 'f_churn']],
  ['Workshop & garden', ['f_loom', 'f_potwheel', 'f_sewing', 'f_spinning', 'f_herbrack', 'f_potting']],
  ['Pet corner & conservatory', ['f_cattree', 'f_kennel', 'f_bowls', 'f_scratcher', 'f_terrarium', 'f_windowseat']]);
// The crafting categories (9 Dec 2026, the developer: "the categories need renaming so they're easier to find what you want. At the moment
// it's difficult to find where anything is"): four groups (Gear, Farm, Outdoors, Home), each a few tabs named for what's in them, and the
// furniture by the room it goes in. CRAFT_TABS stays a flat list, now [name, ids, group]; anything not sorted here lands in Other.
const CRAFT_GROUPS = ['Gear', 'Farm', 'Outdoors', 'Home'];
{ const T = n => (CRAFT_TABS.find(t => t[0] === n) || [, []])[1];
  const NEW = [['Weapons', T('Weapons'), 'Gear'], ['Armour', T('Armour'), 'Gear'],
    ['Farming', ['sprinkler', 'scarecrow', 'compost', 'well', 'beehive', 'trough', 'oak_sapling', 'pine_sapling', 'apple_sapling'], 'Farm'],
    ['Machines', [...new Set(['pot', ...T('Animals & machines')])], 'Farm'],
    ['Storage & buildings', ['site_coop', 'site_barn', 'chest', 'big_chest', 'reed_basket', 'mine', 'farmstand', 'fishing_hut', 'reed_net', 'willow_rod', 'reed_bait', 'reed_bedding'], 'Farm'],
    ['Paths & fences', T('Paths & fences'), 'Outdoors'], ['Garden', T('Garden'), 'Outdoors'],
    ['Lights & signs', ['lantern', 'lamp', 'swamp_lantern', 'signpost', 'mailbox', 'noticeboard', 'bunting'], 'Outdoors'],
    ['Village', ['barrel', 'crate', 'well_bucket', 'market_umbrella', 'produce_crates', 'shop_counter', 'anvil', 'training_dummy', 'archery_target', 'willow_chair', 'willow_bench', 'reed_thatch', 'reed_screen'], 'Outdoors'],
    ['Bedroom', ['f_bed', 'f_bedside', 'f_wardrobe', 'f_mirror', 'f_chest', 'f_rug'], 'Home'],
    ['Living room', ['f_weapon_rack', 'f_armour_stand', 'f_sofa', 'f_armchair', 'f_coffeetable', 'f_rocker', 'f_fireplace', 'f_bookcase', 'f_stool', 'f_lamp', 'f_runner'], 'Home'],
    ['Kitchen', ['f_table', 'f_chair', 'f_bench', 'f_stove', 'f_sink', 'f_dresser', 'f_trolley', 'f_icebox', 'f_island', 'f_bakersrack', 'f_churn'], 'Home'],
    ['Workshop', ['f_workbench', 'f_desk', 'f_loom', 'f_potwheel', 'f_sewing', 'f_spinning', 'f_herbrack', 'f_potting'], 'Home'],
    ['Pets & plants', ['f_basket', 'f_cattree', 'f_kennel', 'f_bowls', 'f_scratcher', 'f_fern', 'f_terrarium', 'f_windowseat'], 'Home']];
  const placed = new Set(NEW.flatMap(t => t[1])), left = [...new Set(CRAFT_TABS.flatMap(t => t[1]))].filter(id => !placed.has(id));
  CRAFT_TABS.length = 0; CRAFT_TABS.push(...NEW); if (left.length) CRAFT_TABS.push(['Other', left, 'Home']); }
// placeholder furniture pictures (no pack art for interiors yet): a simple block per piece in its colour, made once
function furnTextures(sc) {
  const shade = (c, k) => { const r = Math.min(255, Math.max(0, ((c >> 16) & 255) * k)), g = Math.min(255, Math.max(0, ((c >> 8) & 255) * k)), b = Math.min(255, Math.max(0, (c & 255) * k)); return `rgb(${r | 0},${g | 0},${b | 0})`; };
  for (const [id, F] of Object.entries(FURN)) {
    const key = 'fu_' + id; if (sc.textures.exists(key)) continue;   // the real furniture art (loaded from ASSETS) wins
    const w = F.w * 16, h = F.flat ? F.h * 16 : F.h * 16 + 10, cv = sc.textures.createCanvas(key, w, h), g = cv.context;
    g.fillStyle = '#3A3A50';
    if (F.flat) { g.beginPath(); g.ellipse(w / 2, h / 2, w / 2 - 1, h / 2 - 1, 0, 0, 7); g.fill(); g.fillStyle = shade(F.c, 1); g.beginPath(); g.ellipse(w / 2, h / 2, w / 2 - 2, h / 2 - 2, 0, 0, 7); g.fill();
      g.strokeStyle = shade(F.c, 1.35); g.beginPath(); g.ellipse(w / 2, h / 2, w / 2 - 6, h / 2 - 5, 0, 0, 7); g.stroke(); }
    else { g.fillRect(1, 1, w - 2, h - 2); g.fillStyle = shade(F.c, 1); g.fillRect(2, 2, w - 4, h - 4); g.fillStyle = shade(F.c, 1.25); g.fillRect(2, 2, w - 4, 4); g.fillStyle = shade(F.c, .75); g.fillRect(2, h - 5, w - 4, 3);
      if (id === 'f_bed') { g.fillStyle = '#F4E8CC'; g.fillRect(4, 4, w - 8, 8); g.fillStyle = '#B04A3C'; g.fillRect(3, 14, w - 6, h - 20); g.fillStyle = '#D9A04A'; for (let x = 5; x < w - 5; x += 6) g.fillRect(x, 16, 3, 3); }
      if (F.glow) { g.fillStyle = '#F2B22B'; g.fillRect(w / 2 - 3, 4, 6, 6); }
      if (F.use === 'chest') { g.fillStyle = '#3A3A50'; g.fillRect(w / 2 - 2, 9, 4, 4); } }
    cv.refresh(); ASSETS[key] = cv.canvas.toDataURL();
  }
  if (!sc.textures.exists('h_room')) {   // dark oak floor and a plastered wall
    const cv = sc.textures.createCanvas('h_room', 18 * 16, 11 * 16), g = cv.context;
    if (sc.textures.exists('room_floor')) {   // the room sheet: plastered walls with two windows over a dark oak floor
      const fl = sc.textures.get('room_floor').getSourceImage(), wl = sc.textures.get('room_wall').getSourceImage(), wn = sc.textures.get('room_window').getSourceImage();
      for (let y = 2; y < 11; y++) for (let x = 0; x < 18; x++) g.drawImage(fl, x * 16, y * 16);
      for (let x = 0; x < 18; x++) g.drawImage(wl, x * 16, 0);
      for (const x of [2, 6]) g.drawImage(wn, x * 16, 0);
      cv.refresh(); return;
    }
    for (let y = 0; y < 11; y++) for (let x = 0; x < 18; x++) {
      if (y < 2) { g.fillStyle = y ? '#C9B59A' : '#E1D2B4'; g.fillRect(x * 16, y * 16, 16, 16); g.fillStyle = '#A88E72'; g.fillRect(x * 16, y * 16 + 15, 16, 1); if (y === 1) { g.fillStyle = '#7A5A42'; g.fillRect(x * 16, 28, 16, 4); } }
      else { g.fillStyle = (x + y) % 2 ? '#6A4430' : '#5E3C2A'; g.fillRect(x * 16, y * 16, 16, 16); g.fillStyle = '#4A2E20'; g.fillRect(x * 16, y * 16 + 7, 16, 1); g.fillRect(x * 16 + ((y * 7) % 16), y * 16, 1, 7); g.fillRect(x * 16 + ((y * 7 + 8) % 16), y * 16 + 8, 1, 8); }
    }
    cv.refresh();
  }
}
const ROOM = JSON.parse(ASSETS.ui_room || 'null');   // the new farmhouse room picture (4 Dec 2026): one floor row taller, a doorway two tiles wide
const HW = 10, HH = ROOM ? ROOM.h : 8, HDX = Math.floor(HW / 2), HDOOR = x => x === HDX || (ROOM && x === HDX - 1);
// pets from the original game: adopt one at the animal stall and it lives in your farmhouse
const PETS = {
  bramble: { name: 'Bramble', kind: 'terrier', fee: 500, about: 'A scruffy terrier with boundless energy. Loves a kennel of his own.', beds: ['f_kennel', 'f_basket', 'f_windowseat'], mood: ['wags his whole body', 'rolls over for a tummy rub', 'licks your hand'], speed: 1.3 },
  marmalade: { name: 'Marmalade', kind: 'tuxedo cat', fee: 500, about: 'A fluffy black-and-white tuxedo cat. Sleeps eighteen hours a day, preferably up high.', beds: ['f_cattree', 'f_windowseat', 'f_basket', 'f_sofa'], mood: ['purrs loudly', 'headbutts your hand', 'slow-blinks at you'], speed: 1 },
  clover: { name: 'Clover', kind: 'lop rabbit', fee: 400, about: 'A soft cream lop. Shy at first, then follows you everywhere.', beds: ['f_basket', 'f_rug'], mood: ['twitches her nose', 'does a little hop', 'nuzzles your boot'], speed: 1 },
  pip: { name: 'Pip', kind: 'ferret', fee: 400, about: 'A curious ferret who has to investigate every corner.', beds: ['f_basket', 'f_kennel'], mood: ['dooks happily', 'wriggles in your hands', 'steals your glove'], speed: 1.4 },
  hazel: { name: 'Hazel', kind: 'hedgehog', fee: 300, about: 'A tiny, prickly hedgehog with a very big appetite.', beds: ['f_basket', 'f_terrarium'], mood: ['snuffles at your fingers', 'uncurls a little', 'squeaks softly'], speed: .7 },
  puddle: { name: 'Puddle', kind: 'duckling', fee: 300, about: 'A fluffy duckling who thinks you might be its mum.', beds: ['f_basket', 'f_runner'], mood: ['peeps at you', 'waddles in a circle', 'tucks its head under your hand'], speed: .9 },
};
const myPets = () => (S.pets = S.pets || {});
const furnTiles = f => { const F = FURN[f.id], out = []; for (let j = 0; j < F.h; j++) for (let i = 0; i < F.w; i++) out.push([f.x + i, f.y + j]); return out; };
function showMorning(sc) {
  const [paid, died, ns, po] = window._morning; window._morning = null; setTimeout(() => SND.jingle('new_day'), 400); const msg = [dateStr() + (S.weather === 'storm' ? ". A storm is blowing, but the crops are watered." : S.rain ? ". It's raining, so the crops are watered." : S.weather === 'snow' ? '. Snow is falling.' : '.')];
  if (po) msg.unshift('You passed out and woke up at home.'); if (ns) msg.push('A new season has started.'); if (died) msg.push(died + ' crop' + (died > 1 ? 's' : '') + ' withered with the season.'); if (paid) msg.push('The shipping bin paid you ' + paid + 'g.');
  sc.time.delayedCall(500, () => toast(msg.join(' '), 3600));
}
Object.assign(Farm.prototype, {
  tickClock(dt) {
    if (modalOpen() || this.sleeping || (this.raid && !this.raid.done)) return; this.clockAcc = (this.clockAcc || 0) + dt;   /* the clock stands still while a raid is on */
    while (this.clockAcc >= .7) { this.clockAcc -= .7; S.time++; if (S.time % 2 === 0 && this.machTick) this.machTick(); if (S.time % 10 === 0) { ui(); this.light && this.light(); if (S.time % 60 === 0) { save(); if (workers().length && this.cookJob && this.scene.key === 'farm') this.cookJob(); } }
      if (S.time >= 26 * 60) { this.sleep(true); break; } }
  },
  bump(x, y) { if (y === DOOR.y && (x === DOOR.x || x === DOOR.x - 1) && this.p.dir === 'up') this.enterHouse(); else if (this.scene.key === 'farm' && this.p.dir === 'up') { const at = townDoorOf(x, y); if (at) enterShop(this, at); } },
  enterHouse() { if (this.sleeping || this.going) return; this.going = true; sfx('door'); fadeThen(() => { this.going = false; window._spawn = 'door'; save(); this.scene.start('house'); }); },
});
// ---------- the opening dream (the developer, 4 Dec 2026): before the knock, you dream of the town as it was when you were small, in a
// dream bubble, with the story of the town and how it fell. Then a loud knock bursts the bubble and you wake. It is built from the
// game's own art; the words are DREAM_LINES. Tap to move on; Skip jumps to the knock. Shown once (S.dreamt). ----------
const DREAM_LINES = [   /* the revised opening (5 Dec 2026); a mood of '' leaves the picture as it is */
  ['You remember a valley filled with laughter.', 'day'],
  ['The smell of freshly baked bread drifting through the market. The sound of hammers ringing from the workshops. Children playing alongside creatures both wonderful and strange.', ''],
  ['And watching over it all stood an ancient tree, its branches forever in bloom. The Rootgate.', 'glow'],
  ['Through its hollow lay extraordinary lands, each connected by roots that stretched further than anyone could imagine.', ''],
  ['The people of the valley explored these lands alongside their faithful companions, the Bloombeasts. For generations, the valley flourished.', ''],
  ['Until one night, the light within the tree disappeared.', 'dark'],
  ['Those who had ventured beyond its roots never returned. The townsfolk waited for their loved ones.', ''],
  ['Days became months. Months became years. Eventually, there was nobody left to wait.', 'leave'],
  ['The workshops fell silent. The gardens withered. Nature slowly reclaimed the valley.', 'ruin'],
  ['You were only a child when you left. Yet somehow, the valley never left you.', ''],
  ['And now, after all these years... you\'ve finally come home.', ''],
];
class Dream extends Phaser.Scene {
  constructor() { super('dream'); }
  init(d) { this.done = d && d.done; }
  create() { SND.music('dream');
    const add = this.add, W = 0x141420; this.i = -1; this.over = false; this.alt = false; this.bob = 0; this.jx = 0;
    const root = this.root = add.container(0, 0), view = this.view = add.container(0, 0), ground = add.container(0, 0), world = this.world = add.container(0, 0); view.add([ground, world]);
    const put = o => { world.add(o); return o; }, img = (k, x, y, ox = .5, oy = 1) => this.textures.exists(k) ? put(add.image(x, y, k).setOrigin(ox, oy)) : null;
    // ---- the village as it was: a picture laid out from the Serene Village tiles (tools/build/dream_town.py: houses either side of a dirt
    // street, lanes, a square for the Rootgate), with the Rootgate in bloom, lamps, bunting and the market from the game's own scenery on
    // top. It is wider than the bubble, which drifts slowly across it. The picture's (304, 96) is the scene's (0, 0). ----
    ground.add(add.rectangle(0, 56, 700, 400, 0x74C365));
    this.town = this.textures.exists('dream_town') ? add.image(0, 56, 'dream_town') : null; this.ruin = this.textures.exists('dream_ruin') ? add.image(0, 56, 'dream_ruin').setAlpha(0) : null;
    if (this.ruin) ground.add(this.ruin); if (this.town) ground.add(this.town);
    this.old = img(this.textures.exists('dream_tree_dead') ? 'dream_tree_dead' : 'rootgate', 0, 36); if (this.old) this.old.setAlpha(0);   /* the same tree, recoloured dead (tools/build/dead_rootgate.py) */
    this.tree = img('site_tree', 0, 36); this.steps = img('site_stairs', 0, 47);
    this.props = [
      ['site_lantern_l', -44, 44], ['site_lantern_r', 44, 44], ['site_bush_pink', -62, 40], ['site_bush_white', 62, 40],
      ['o_lamp', -150, 50], ['o_lamp', -84, 50], ['o_lamp', 84, 50], ['o_lamp', 150, 50], ['o_lamp', -250, 50], ['o_lamp', 250, 50], ['o_lamp', -72, 100], ['o_lamp', 72, 100],
      ['o_bunting', -117, 12], ['o_bunting', 117, 12], ['o_bunting', -200, 12], ['o_bunting', 200, 12],
      ['stand', -36, 132], ['o_produce_crates', -62, 136], ['o_barrel', -12, 136], ['o_market_umbrella', 34, 136], ['o_shop_counter', 44, 162], ['crate', 16, 138], ['o_noticeboard', -52, 104], ['o_bench', 44, 104], ['well', -8, 170], ['o_bench', -48, 168],
    ].map(([k, x, y]) => img(k, x, y)).filter(Boolean);
    this.glow = put(add.ellipse(0, 20, 26, 30, 0xBFF7FF, 0).setBlendMode(Phaser.BlendModes.ADD)); this.glow.top = true;
    // ---- the townsfolk, each with a Fablemon at their heels, walking the street; stallholders at the market; and you, small, on the steps ----
    this.folk = []; const actor = (tex, x, y, scale, oy, tint) => { if (!this.textures.exists(tex)) return null; const sp = put(add.sprite(x, y, tex, 0).setOrigin(.5, oy).setScale(scale || 1)); if (tint) sp.setTint(tint); this.folk.push(sp); return sp; };
    const stroll = (sp, anim, x1, ms, lag) => { if (!sp) return; const x0 = sp.x, face = d => { const k = anim + (d > 0 ? 'right' : 'left'); if (this.anims.exists(k)) sp.play(k, true); }; face(x1 - x0);
      this.tweens.add({ targets: sp, x: x1, duration: ms, delay: lag || 0, yoyo: true, repeat: -1, hold: 500, repeatDelay: 500, onYoyo: () => face(x0 - x1), onRepeat: () => face(x1 - x0) }); };
    // townsfolk sheets (tf_N: 24 x 2 cells; six frames each facing right, up, left, down; row 0 standing, row 1 walking). Without them, Hollis and the farmer stand in.
    const TFD = { right: 0, up: 1, left: 2, down: 3 }, tf = n => { const k = 'tf_' + n; if (!this.textures.exists(k)) return null;
      for (const d in TFD) for (const [nm, row, fps] of [['idle', 0, 5], ['walk', 1, 9]]) if (!this.anims.exists(`${k}_${nm}_${d}`)) this.anims.create({ key: `${k}_${nm}_${d}`, frames: Array.from({ length: 6 }, (_, i) => ({ key: k, frame: row * 24 + TFD[d] * 6 + i })), frameRate: fps, repeat: -1 }); return k; };
    let tfN = 0; const person = (x, y, fallback, tint) => { const k = tf(tfN++ % 10); return k ? [actor(k, x, y, 1, 1), k + '_walk_', k + '_idle_'] : [actor(fallback, x, y, 1, .92, tint), fallback === 'farmer' ? 'f_walk_' : 'g_walk_', fallback === 'farmer' ? 'f_idle_' : 'g_idle_']; };
    const pair = (who, tint, mon, x0, x1, y, ms) => { const d = x1 > x0 ? -1 : 1, [sp, walk] = person(x0, y, who, tint); stroll(sp, walk, x1, ms);
      if (SPECIES[mon] && this.textures.exists(monTex(mon))) stroll(actor(monTex(mon), x0 + d * 26, y + 3, 1, spOY(mon)), mon + '_walk_', x1 + d * 26, ms, 0); };
    pair('npc_guide', 0, 'flickit', -270, 70, 58, 16000); pair('farmer', 0xD8E4FF, 'brookdart', 260, -40, 70, 15000); pair('npc_guide', 0xFFD9C8, 'fernhart', -70, 250, 64, 14000);
    pair('farmer', 0xFFE2B8, 'acorrel', 70, -250, 76, 16500); pair('farmer', 0xE4FFD8, 'cragbadger', -290, -120, 68, 9500); pair('npc_guide', 0xD8F0FF, 'duskowl', 290, 140, 60, 9000);
    const stand = (tex, x, y, dir, tint) => { const [sp, , idle] = person(x, y, tex, tint); if (sp && this.anims.exists(idle + dir)) sp.play(idle + dir); };
    stand('farmer', -36, 118, 'down', 0xFFD0D0); stand('npc_guide', 44, 148, 'down', 0xE8D8FF); stand('farmer', -30, 148, 'up', 0xD0FFE8); stand('npc_guide', 58, 174, 'up', 0xFFF0C0); stand('farmer', -150, 100, 'down', 0xD8D8FF); stand('npc_guide', 196, 104, 'down', 0xFFE8D0);
    for (const [mon, x, y] of [['sootander', 78, 174], ['timberusk', -62, 150], ['whisperlynx', 20, 110], ['joltpick', -168, 104], ['quartzstag', 214, 108]]) if (SPECIES[mon] && this.textures.exists(monTex(mon))) { const sp = actor(monTex(mon), x, y, 1, spOY(mon)); if (sp && this.anims.exists(mon + '_idle_down')) sp.play(mon + '_idle_down'); }
    const kk = tf('kid'); this.kidA = kk ? kk + '_idle_' : 'f_idle_';
    this.kid = kk ? put(add.sprite(-14, 56, kk, 0).setOrigin(.5, 1)) : this.textures.exists('farmer') ? put(add.sprite(-14, 56, 'farmer', 0).setOrigin(.5, .92).setScale(.7)) : null; if (this.kid && this.anims.exists(this.kidA + 'up')) this.kid.play(this.kidA + 'up');
    if (this.kid) this.tweens.add({ targets: this.kid, y: 53, duration: 260, yoyo: true, repeat: -1, repeatDelay: 1400 });
    this.petals = []; if (this.textures.exists('site_petals')) for (let k = 0; k < 12; k++) { const pt = put(add.image(Phaser.Math.Between(-70, 70), -70, k % 2 ? 'site_petals' : 'site_petals_b').setScale(.5).setAlpha(.9)); pt.top = true;
      this.tweens.add({ targets: pt, y: 70, x: pt.x + Phaser.Math.Between(-40, 40), duration: Phaser.Math.Between(4200, 7000), delay: k * 500, repeat: -1 }); this.petals.push(pt); }
    this.night = add.rectangle(0, 56, 700, 400, 0x1B2146, 0); view.add(this.night);
    this.events.on('update', () => world.sort('y', (p, q) => (p.top ? 1e4 : p.y) - (q.top ? 1e4 : q.y)));   // whoever stands lower on the screen is drawn in front
    view.x = 60; this.pan = true;   /* lay() starts the drift once it knows how far the bubble can travel */
    // ---- the setting (the developer, 4 Dec 2026: "the bubble and setting is a bit shoddy"): night, your house cut open with you asleep in
    // bed under the moonlit windows, and the dream in a thought cloud that rises from your pillow. The cloud is a pixel shape (cloud()):
    // a window cut in a piece of night sky, a cream rim with slate lines, and three puffs down to the sleeper. It bobs and breathes, goes
    // grey and trembles as the story darkens, and pops on the knock; then the view closes in on the room until it sits exactly where the
    // real room is, and the dream fades off it. ----
    const sky = () => add.rectangle(0, 0, 10, 10, W), bub = this.bub = add.container(0, 0); this.walls = [sky(), sky(), sky(), sky()];
    this.hole = add.image(0, 0, '__DEFAULT'); this.rim = add.image(0, 0, '__DEFAULT'); bub.add([view, ...this.walls, this.hole, this.rim]);
    this.stars = add.container(0, 0); this.room = this.makeRoom(); this.puffs = [9, 6, 4].map(r => add.image(0, 0, this.dot(r)));
    root.add([add.rectangle(0, 0, 6000, 6000, W), bub, this.stars, this.room, ...this.puffs]); root.sendToBack(root.list[0]); root.moveTo(bub, 1);
    this.lay(); this.scale.on('resize', this.lay, this); this.events.once('shutdown', () => this.scale.off('resize', this.lay, this));
    this.breathe(900);
    this.tweens.addCounter({ from: -1, to: 1, duration: 2600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', onUpdate: tw => { this.bob = Math.round(tw.getValue() * 2); this.place(); } });
    // the words (in the page, so they are crisp in the game's own font)
    document.body.classList.add('dreaming'); const box = $('dream'); box.style.display = 'block'; box.innerHTML = `<button id="dreamSkip" class="panel">Skip</button><div id="dreamT" class="panel"><p></p><small>Tap to continue</small></div>`;
    this.tap = e => { if (e && e.target && e.target.id === 'dreamSkip') return this.knock(); this.next(); }; box.addEventListener('pointerdown', this.tap);
    this.cameras.main.fadeIn(900, 20, 20, 32); this.next();
  }
  // your room at night, as in the house itself: the room picture, your furniture, moonlight from the windows, and z's over the bed
  makeRoom() { const add = this.add, c = add.container(0, 0), NIGHT = 0x7A84C6, R = this.roomO = ROOM || { ox: 0, oy: 0 }, key = ROOM ? 'h_room2' : 'h_room'; this.roomW = 160; this.roomH = 128;
    if (this.textures.exists(key)) { const im = add.image(0, 0, key).setOrigin(0).setTint(NIGHT); if (ROOM) { this.roomW = im.width; this.roomH = im.height; } else im.setCrop(0, 0, HW * T, HH * T); c.add(im); }
    const furn = (S.furn || []).filter(f => FURN[f.id] && this.textures.exists('fu_' + f.id)).sort((p, q) => (FURN[q.id].flat ? 1 : 0) - (FURN[p.id].flat ? 1 : 0) || (p.y + FURN[p.id].h) - (q.y + FURN[q.id].h));
    for (const f of furn) { const F = FURN[f.id], cx = R.ox + (f.x + F.w / 2) * T, o = F.flat ? add.image(cx, R.oy + (f.y + F.h / 2) * T, 'fu_' + f.id).setTint(NIGHT) : add.image(cx, R.oy + (f.y + F.h) * T, 'fu_' + f.id).setOrigin(.5, 1).setTint(NIGHT); c.add(o);
      if (f.id === 'f_bed' && !this.bedO) { this.bedO = o; o.setTexture(sleeperBed(this)); this.time.delayedCall(800, () => { if (!this.over) o.setTexture(sleeperBed(this)); }); } }   /* you, asleep in it (asked for again once your hair has loaded) */
    if (ROOM) { const g = add.graphics().setBlendMode(Phaser.BlendModes.ADD); for (const [x0, x1] of [[37, 66], [115, 143]]) g.fillStyle(0xBFD0FF, .13).fillPoints([{ x: x0, y: 64 }, { x: x1, y: 64 }, { x: x1 + 24, y: 128 }, { x: x0 + 24, y: 128 }], true); c.add(g); }
    const bed = (S.furn || []).find(f => f.id === 'f_bed') || { x: 0, y: 2 }; this.head = { x: R.ox + (bed.x + 1) * T + 2, y: R.oy + (bed.y + .4) * T };
    const zz = this.zz = add.text(this.head.x + 11, this.head.y - 7, 'z', { fontFamily: 'Fable, Georgia, serif', fontStyle: 'bold', fontSize: '10px', color: '#F4E8CC', stroke: '#3A3A50', strokeThickness: 3 }).setOrigin(.5).setResolution(4); c.add(zz);
    this.time.addEvent({ delay: 650, loop: true, callback: () => { if (!this.over) zz.setText(['z', 'z z', 'z z z'][Math.floor(this.time.now / 650) % 3]); } }); return c; }
  // a round puff: cream, with a slate line round it, drawn pixel by pixel
  dot(r) { const key = 'dream_dot_' + r; if (this.textures.exists(key)) return key; const n = r * 2 + 6, cv = this.textures.createCanvas(key, n, n), c = cv.getContext(), m = n / 2;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = Math.hypot(x + .5 - m, y + .5 - m); if (d <= r + 1.5) { c.fillStyle = d <= r ? '#F4E8CC' : '#3A3A50'; c.fillRect(x, y, 1, 1); } } cv.refresh(); return key; }
  // the thought cloud for a bubble bw x bh: an oval with a ring of round lobes (dr makes the lobes a little smaller: the "breathing" frame).
  // Two pictures: <key>_hole, night sky with the cloud cut out of it, and <key>_rim, the cloud's edge (slate, cream, slate).
  cloud(key, bw, bh, dr) { if (this.textures.exists(key + '_rim')) return; const P = 12, gw = bw + P * 2, gh = bh + P * 2, R = Math.round(Math.min(bw, bh) * .1) + dr, a = bw / 2 - R - 1, b = bh / 2 - R - 1;
    const K = Math.max(10, Math.round(Math.PI * (a + b) / (R * 1.45))), lobes = Array.from({ length: K }, (_, i) => { const t = i / K * Math.PI * 2 + .25; return [gw / 2 + Math.cos(t) * a, gh / 2 + Math.sin(t) * b, R + [3, -2, 0][i % 3]]; });
    let M = new Uint8Array(gw * gh); const ea = bw / 2 - R * .8, eb = bh / 2 - R * .8;
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { const px = x + .5, py = y + .5, ex = (px - gw / 2) / ea, ey = (py - gh / 2) / eb; let inn = ex * ex + ey * ey <= 1;
      for (let k = 0; !inn && k < K; k++) { const L = lobes[k], dx = px - L[0], dy = py - L[1]; inn = dx * dx + dy * dy <= L[2] * L[2]; } M[y * gw + x] = inn ? 1 : 0; }
    const grow = S0 => { const D = new Uint8Array(S0); for (let y = 1; y < gh - 1; y++) for (let x = 1; x < gw - 1; x++) { const i = y * gw + x; if (!S0[i] && (S0[i - 1] || S0[i + 1] || S0[i - gw] || S0[i + gw])) D[i] = 1; } return D; };
    const g1 = grow(M), g4 = grow(grow(grow(g1))), g5 = grow(g4);
    const hc = this.textures.createCanvas(key + '_hole', gw, gh), rc = this.textures.createCanvas(key + '_rim', gw, gh), hx = hc.getContext(), rx = rc.getContext(), hi = hx.createImageData(gw, gh), ri = rx.createImageData(gw, gh);
    for (let i = 0; i < gw * gh; i++) { const o = i * 4; if (!g5[i]) { hi.data[o] = 0x14; hi.data[o + 1] = 0x14; hi.data[o + 2] = 0x20; hi.data[o + 3] = 255; }
      if (g5[i] && !M[i]) { const cream = g4[i] && !g1[i]; ri.data[o] = cream ? 0xF4 : 0x3A; ri.data[o + 1] = cream ? 0xE8 : 0x3A; ri.data[o + 2] = cream ? 0xCC : 0x50; ri.data[o + 3] = 255; } }
    hx.putImageData(hi, 0, 0); rx.putImageData(ri, 0, 0); hc.refresh(); rc.refresh(); }
  skin() { const k = `dream_cloud_${this.bw}x${this.bh}_${this.alt ? 'b' : 'a'}`; this.cloud(k, this.bw, this.bh, this.alt ? -2 : 0); this.hole.setTexture(k + '_hole'); this.rim.setTexture(k + '_rim'); }
  breathe(ms) { if (this.breath) this.breath.remove(); this.breath = this.time.addEvent({ delay: ms, loop: true, callback: () => { if (this.over) return; this.alt = !this.alt; this.skin(); if (this.shaky) this.jx = Phaser.Math.Between(-1, 1); this.place(); } }); }
  place() { if (!this.bub || this.over) return; this.bub.setPosition(this.bx + this.jx, this.by + this.bob); this.puffs.forEach((p, k) => p.setPosition(p.hx, p.hy + (k % 2 ? -this.bob : this.bob) * .5)); }
  // where everything goes. Upright: the cloud above, the house under it. On its side: the house on the left, the cloud beside it. The
  // words sit along the bottom either way. Everything is at one whole-number zoom.
  lay() { if (this.leaving) return; const w = this.scale.width, h = this.scale.height, tall = h > w, z = Math.max(1, tall ? Math.round(w / 400) : Math.floor(h * .62 / 230)), cam = this.cameras.main, sw = w / z, sh = h / z;
    cam.setZoom(z); cam.centerOn(0, 0); this.view.y = -46;   /* the street sits just above the middle of the bubble */
    const RW = this.roomW, RH = this.roomH, bw = this.bw = Math.round(Math.min(tall ? sw * .94 : sw - RW - 60, 440) / 2) * 2, bh = this.bh = Math.round(Math.min(sh * (tall ? .34 : .62), bw * .72) / 2) * 2; this.span = Math.max(0, 300 - bw / 2 - 12);
    let rx, ry; if (tall) { this.bx = 0; this.by = Math.round(-sh / 2 + Math.max(46, sh * .07) + bh / 2); rx = Math.round(-RW / 2); ry = Math.round(this.by + bh / 2 + 26); }
    else { rx = Math.round(-sw / 2 + Math.max(12, sw * .03)); ry = Math.round(-sh / 2 + 8); this.bx = Math.round((rx + RW + sw / 2) / 2); this.by = Math.round(-sh / 2 + 12 + bh / 2); }
    this.room.setPosition(rx, ry); this.skin(); const gw = bw + 24, gh = bh + 24, [wt, wb, wl, wr] = this.walls;
    wt.setPosition(0, -gh / 2 - 1500).setSize(6000, 3000).setOrigin(.5); wb.setPosition(0, gh / 2 + 1500).setSize(6000, 3000).setOrigin(.5); wl.setPosition(-gw / 2 - 1500, 0).setSize(3000, gh).setOrigin(.5); wr.setPosition(gw / 2 + 1500, 0).setSize(3000, gh).setOrigin(.5);
    // the puffs: from under the cloud to just above your pillow
    const hx = rx + this.head.x, hy = ry + this.head.y - 14, sx = this.bx + (tall ? -bw * .28 : -bw * .40), sy = this.by + (tall ? bh / 2 + 2 : bh * .36);
    this.puffs.forEach((p, k) => { const f = [.16, .52, .84][k]; p.hx = Math.round(sx + (hx - sx) * f - (tall ? [10, 6, 0][k] : 0)); p.hy = Math.round(sy + (hy - sy) * f); });
    // a few stars, where there is sky
    for (const s of this.stars.list) this.tweens.killTweensOf(s); this.stars.removeAll(true); let seed = 7; const rnd_ = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 60; k++) { const x = Math.round((rnd_() - .5) * sw), y = Math.round((rnd_() - .5) * sh), ex = (x - this.bx) / (bw / 2 + 16), ey = (y - this.by) / (bh / 2 + 16);
      if (ex * ex + ey * ey < 1 || (x > rx - 6 && x < rx + RW + 6 && y > ry - 6 && y < ry + RH + 6) || y > sh / 2 - sh * .2) continue;
      const s = this.add.rectangle(x, y, 1, 1, k % 5 ? 0xF4E8CC : 0xBFD0FF, 1).setAlpha(.25 + rnd_() * .5); this.stars.add(s); this.tweens.add({ targets: s, alpha: .1, duration: 900 + rnd_() * 1800, yoyo: true, repeat: -1, delay: rnd_() * 2000 }); }
    this.place();
    if (this.pan) { if (this.pan.stop) this.pan.stop(); this.view.x = Math.max(-this.span, Math.min(this.span, this.view.x)); this.pan = this.tweens.add({ targets: this.view, x: this.view.x > 0 ? -this.span : this.span, duration: 22000, ease: 'Sine.easeInOut', yoyo: true, repeat: -1 }); } }
  next() { if (this.over) return; this.i++; if (this.i >= DREAM_LINES.length) return this.knock(); const [txt, mood] = DREAM_LINES[this.i], p = document.querySelector('#dreamT p'); if (p) { p.classList.remove('in'); void p.offsetWidth; p.textContent = txt; p.classList.add('in'); } this.mood(mood); }
  grey(c) { for (const o of [this.rim, ...this.puffs]) o.setTint(c); }
  mood(m) { const tw = (t, o) => this.tweens.add({ targets: t, duration: 1400, ...o });
    if (m === 'glow') { this.tweens.add({ targets: this.glow, fillAlpha: { from: .25, to: .7 }, duration: 900, yoyo: true, repeat: -1 }); }
    if (m === 'dark' || m === 'ruin' || m === 'leave') { this.fallen = true; SND.music('dream_fall'); }
    if (m === 'dark') { this.tweens.killTweensOf(this.glow); tw(this.glow, { fillAlpha: 0 }); tw(this.night, { fillAlpha: .5 }); for (const pt of this.petals) { this.tweens.killTweensOf(pt); tw(pt, { alpha: 0 }); }
      this.grey(0xC2C2D6); this.breathe(380);   /* the cloud pales and quickens */
      if (this.pan && this.pan.stop) this.pan.stop(); this.pan = null; tw(this.view, { x: 0, duration: 1800, ease: 'Sine.easeInOut' }); this.cameras.main.shake(260, .004); if (this.kid && this.anims.exists(this.kidA + 'down')) this.kid.play(this.kidA + 'down'); }
    if (m === 'leave') { this.grey(0xA6A6BE); const near = [...this.folk].sort((p, q) => Math.abs(q.x) - Math.abs(p.x)); near.forEach((f, k) => this.tweens.add({ targets: f, alpha: 0, duration: 800, delay: 300 + k * 260 })); }
    if (m === 'ruin') { this.grey(0x8C8CA8); this.shaky = true; this.breathe(240);   /* grey and trembling */
      tw(this.night, { fillAlpha: .68 }); for (const f of this.folk) { this.tweens.killTweensOf(f); tw(f, { alpha: 0, duration: 600 }); }   /* nobody is left, however fast you tapped */ if (this.old && this.tree && this.old.alpha === 0) { tw(this.old, { alpha: 1 }); tw(this.tree, { alpha: 0 }); } for (const o of this.props) tw(o, { alpha: 0, duration: 2200 }); if (this.town && this.ruin) { this.ruin.setAlpha(1); tw(this.town, { alpha: 0, duration: 2600 }); } if (this.kid) tw(this.kid, { alpha: 0 }); } }
  // the knock: the cloud shudders and pops, puff by puff; the view closes in on your room until it sits where the real one is, and the
  // dream fades off it: you are awake, in the same room
  knock() { if (this.over) return; this.over = true; const box = $('dream'), cam = this.cameras.main; box.removeEventListener('pointerdown', this.tap); box.innerHTML = '<div id="dreamK">KNOCK! KNOCK! KNOCK!</div>';
    cam.shake(700, .012); if (this.zz) this.zz.setText('!');
    this.time.delayedCall(650, () => { this.tweens.add({ targets: this.bub, scale: 0, duration: 260, ease: 'Back.easeIn' }); this.puffs.forEach((p, k) => this.tweens.add({ targets: p, scale: 0, duration: 140, delay: 60 + k * 80 })); });
    this.time.delayedCall(1200, () => { box.style.display = 'none'; box.innerHTML = ''; this.leaving = true; const hs = this.scene.get('house'), hc = hs && hs.cam, R = this.roomO;
      if (hc) { cam.pan(this.room.x + hc.scrollX + hc.width / 2 + R.ox, this.room.y + hc.scrollY + hc.height / 2 + R.oy, 700, 'Sine.easeInOut'); cam.zoomTo(hc.zoom, 700, 'Sine.easeInOut'); } });
    this.time.delayedCall(1950, () => { document.body.classList.remove('dreaming'); const done = this.done; done && done(); this.tweens.add({ targets: cam, alpha: 0, duration: 450, onComplete: () => this.scene.stop() }); }); }
}
class House extends Farm {
  constructor(key = 'house') { super(key); }
  create() {
    window.scene = this; this.sleeping = false; this.going = false;
    if (!this.anims.exists('f_idle_down')) this.makeAnims();
    furnTextures(this);
    S.furn = S.furn || [{ id: 'f_bed', x: 0, y: 2 }];
    if (!S.furn.some(f => f.id === 'f_bed') && !S.inv.some(s => s && s.id === 'f_bed')) S.furn.push({ id: 'f_bed', x: 0, y: 2 });   // never without a bed
    this.add.rectangle(-400, -400, HW * T + 800, HH * T + 800, 0x120d0a).setOrigin(0).setDepth(-11);
    if (ROOM) this.add.image(-ROOM.ox, -ROOM.oy, 'h_room2').setOrigin(0).setDepth(-10);
    else { this.add.image(0, 0, 'h_room').setOrigin(0).setCrop(0, 0, HW * T, HH * T).setDepth(-10);
      this.add.rectangle(HDX * T, HH * T - 2, T, 3, 0x2A1C14).setOrigin(0).setDepth(-9); }   // the doormat edge: walk down here to go out
    this.furnSpr = []; this.drawFurn();
    this.p = { dir: 'up', act: null, step: null, turnT: 0, idleT: 1 };
    if (window._spawn === 'bed') { const bed = S.furn.find(f => f.id === 'f_bed') || { x: 0, y: 2 }; let best = [HDX, HH - 1], bd = 1e9;
      for (let y = 2; y < HH; y++) for (let x = 0; x < HW; x++) if (this.passable(x, y)) { const d = Math.abs(x - bed.x - 2) + Math.abs(y - bed.y - 1); if (d < bd) { bd = d; best = [x, y]; } }
      this.setTile(...best); this.p.dir = 'down'; }
    else if (window._spawn === 'at' && S.at && this.passable(S.at.x, S.at.y)) { this.setTile(S.at.x, S.at.y); this.p.dir = S.at.d || 'down'; }
    else this.setTile(HDX, HH - 1);
    window._spawn = null;
    this.pspr = this.add.sprite(0, 0, 'farmer', 0).setOrigin(.5, 1); this.makeGear(); this.trail = []; this.wilds = []; this.animals = [];
    this.mon = { x: this.p.x + 16, y: this.p.y, dir: 'up', act: null, inv: 0, t: 0 };
    this.mspr = this.monSprite().setVisible(!S.mon.job);
    this.makeGhost(); this.ghostImg.setTexture('fu_f_bed');
    this.pets = Object.keys(myPets()).map((k, i) => { let x = 2 + i * 2, y = 4; for (let n = 0; n < 40 && !this.passable(x, y); n++) { x = Math.floor(rnd(0, HW)); y = Math.floor(rnd(2, HH)); }
      const pt = { k, x: x * T + 8, y: y * T + 14, dir: 'down', t: rnd(0, 2) }; pt.spr = this.add.sprite(pt.x, pt.y, 'pet_' + k, 0).setOrigin(.5, 28 / 32); return pt; });
    this.cam = this.cameras.main; this.cam.setBounds(-200, -200, HW * T + 400, HH * T + 400); this.cam.setRoundPixels(true); this.wireTap();
    this.night = this.add.rectangle(0, 0, 10, 10, 0x1a1f4a).setOrigin(0).setScrollFactor(0).setDepth(9000).setAlpha(0);
    this.applyZoom(); if (!ROOM) this.cam.centerOn(HW * T / 2, HH * T / 2 + 8);   // with the new room, applyZoom places the view
    this.keys = this.input.keyboard.addKeys('UP,DOWN,LEFT,RIGHT,W,A,S,D,SPACE,E');
    this.input.keyboard.on('keydown', ev => { if (modalOpen()) return; const n = '1234567890-='.indexOf(ev.key); if (n >= 0) select(n); });
    this.clockAcc = 0; battleUi(false); ui(); this.light(); this.placeAll();
    if (S.intro === 'wake') this.wakeUp(); else if (window._morning) showMorning(this);
    if (!S.named) this.mspr.setVisible(false);
  }
  // a new game: asleep in bed until someone knocks at the door
  wakeUp() {
    // first the dream (once), with the room dark behind it; the knock that ends it is the knock at your door
    if (!S.dreamt && !this.dreamed) { this.dreamed = true; this.sleeping = true; this.pspr.setVisible(false); this.cam.setAlpha(0);
      if (!S.hero.name && !this.asked) { this.asked = true; this.dreamed = false; return nameHero(() => this.wakeUp()); }
      return this.scene.launch('dream', { done: () => { S.dreamt = 1; this.dreamDone = true; save(); this.cam.setAlpha(1); this.wakeUp(); } }); }
    const bed = S.furn.find(f => f.id === 'f_bed') || { x: 0, y: 2 }, bx = (bed.x + 1) * T, by = (bed.y + .4) * T;
    this.sleeping = true; this.pspr.setVisible(false); this.cam.fadeIn(this.dreamed ? 1 : 1200, 0, 0, 0); const bedS = this.furnSpr.find(o => o.texture && o.texture.key === 'fu_f_bed'); if (bedS) { bedS.setTexture(sleeperBed(this)); this.time.delayedCall(600, () => { if (this.sleeping) bedS.setTexture(sleeperBed(this)); }); }   /* straight from the dream: the dream fades off this same room */
    const zz = this.add.text(bx + 13, by - 7, 'z', { fontFamily: 'Fable, Georgia, serif', fontStyle: 'bold', fontSize: '10px', color: '#F4E8CC', stroke: '#3A3A50', strokeThickness: 3 }).setOrigin(.5).setResolution(4).setDepth(9999);
    const zt = this.time.addEvent({ delay: 650, loop: true, callback: () => { zz.setText(['z', 'z z', 'z z z'][Math.floor(this.time.now / 650) % 3]); } });
    const knock = (say = 'Hello?! Anybody home?!') => { const t = this.add.text(HDX * T + 8, (HH - 1) * T - 4, say, { fontFamily: 'Fable, Georgia, serif', fontStyle: 'bold', fontSize: '9px', color: '#FCE7A8', stroke: '#3A3A50', strokeThickness: 3, align: 'center', wordWrap: { width: 130 } }).setOrigin(.5, 1).setResolution(4).setDepth(9999);
      this.tweens.add({ targets: t, x: t.x + 1.5, duration: 50, yoyo: true, repeat: 5 }); this.tweens.add({ targets: t, alpha: 0, y: t.y - 8, delay: 1500, duration: 500, onComplete: () => t.destroy() }); this.cam.shake(160, .003); };
    const soon = this.dreamed;   /* straight from the dream: the knock has already woken you */
    const t0 = soon ? 500 : 2600; this.time.delayedCall(t0, () => knock());
    this.time.delayedCall(t0 + 2100, () => knock('I hate to be a nuisance, but this is rather urgent!'));
    this.time.delayedCall(t0 + 4000, () => { const g = this.add.text(HDX * T + 8, (HH - 1) * T + 6, 'Grrrrr...', { fontFamily: 'Fable, Georgia, serif', fontStyle: 'bold', fontSize: '8px', color: '#E89A9A', stroke: '#3A3A50', strokeThickness: 3 }).setOrigin(.5).setResolution(4).setDepth(9999); this.tweens.add({ targets: g, alpha: 0, delay: 900, duration: 400, onComplete: () => g.destroy() }); });
    this.time.delayedCall(t0 + 5000, () => knock('VERY urgent, actually!'));
    this.time.delayedCall(soon ? 1500 : 4200, () => { zt.remove(); zz.destroy(); this.sleeping = false; this.pspr.setVisible(true); if (bedS) bedS.setTexture('fu_f_bed'); this.p.dir = 'down';
      questUi(); this.time.delayedCall(t0 + 5600 - (soon ? 1500 : 4200), () => { if (S.intro === 'wake') toast("Walk out at the bottom of the room to answer the door. Your journal (top right) has the settings if you want them first.", 5200); });
      this.knockT = this.time.addEvent({ delay: 12000, loop: true, callback: () => { if (S.intro === 'wake' && !modalOpen()) knock(['Hello?! Anybody home?!', 'Please hurry!', 'VERY urgent, actually!'][Math.floor(Math.random() * 3)]); } }); });
  }
  light() { this.night.setAlpha(S.time >= 20 * 60 ? .18 : 0); for (const g of this.glows || []) if (g.active) g.setAlpha(S.time >= 18 * 60 ? .35 : .15); }
  passable(x, y) { return x >= 0 && y >= 2 && x < HW && y < HH && !this.block.has(x + ',' + y); }
  // the whole room (gable to doorstep) has to fit above the hotbar, so a short landscape screen zooms out a step
  applyZoom() { const w = this.scale.width, h = this.scale.height, dpr = window.devicePixelRatio || 1; let z = Math.max(1, Math.round(Math.min(w, h) / (T * 13)));
    if (ROOM) z = Math.max(1, Math.min(z, Math.floor(w / 184), Math.floor((h - 76 * dpr) / 204))); this.cam.setZoom(z); this.night.setSize(w, h); if (ROOM) this.cam.centerOn(HW * T / 2, HH * T / 2 + (h > w ? -10 : 11)); }   // on a landscape screen the room sits clear of the hotbar
  bump(x, y) { if (y === HH && HDOOR(x) && this.p.dir === 'down') this.leave(); }
  leave() { if (this.going || this.sleeping) return; this.going = true; sfx('door'); if (S.intro === 'wake') { S.intro = 'start'; window._spawn = 'door'; } fadeThen(() => { this.going = false; save(); this.scene.start('farm'); }); }
  drawFurn() {
    for (const o of this.furnSpr) o.destroy(); this.furnSpr = []; this.block = new Set(); this.glows = [];
    for (const f of S.furn) { const F = FURN[f.id], cx = (f.x + F.w / 2) * T, by = (f.y + F.h) * T;
      if (F.flat) { this.furnSpr.push(this.add.image(cx, (f.y + F.h / 2) * T, 'fu_' + f.id).setDepth(-4)); continue; }
      const fim = this.add.image(cx, by, F.use === 'chest' ? chestTex(this, 'fu_' + f.id, f.col) : 'fu_' + f.id).setOrigin(.5, 1).setDepth(by - 1); this.furnSpr.push(fim);
      if (F.use === 'chest') { const lb = chestLabel(this, f, fim, cx); if (lb) this.furnSpr.push(lb); } if (F.use === 'disp') dispDraw(this, f, fim, f.id);
      for (const [a, b] of furnTiles(f)) this.block.add(a + ',' + b);
      if (F.glow) { const g = this.add.circle(cx, by - F.h * 16, F.warm ? 26 : 16, F.warm ? 0xff9a4a : 0xffd27a, .2).setBlendMode(Phaser.BlendModes.ADD).setDepth(9001); this.glows.push(g); this.furnSpr.push(g); } }
  }
  furnAt(x, y) { return S.furn.filter(f => furnTiles(f).some(([a, b]) => a === x && b === y)).sort((a, b) => !!FURN[a.id].flat - !!FURN[b.id].flat)[0]; }
  canFurn(id, x, y) { const F = FURN[id];
    for (let j = 0; j < F.h; j++) for (let i = 0; i < F.w; i++) { const a = x + i, b = y + j;
      if (a < 0 || b < 2 || a >= HW || b >= HH || (HDOOR(a) && b >= HH - 1) || (a === this.p.tx && b === this.p.ty && !F.flat)) return false;
      if (S.furn.some(f => !!FURN[f.id].flat === !!F.flat && furnTiles(f).some(([p, q]) => p === a && q === b))) return false; }
    return true; }
  use() {
    if (this.p.act || this.p.step || this.sleeping) return;
    const [fx, fy] = this.front(this.p), h = held(), f = this.furnAt(fx, fy);
    if (fy === HH && HDOOR(fx)) return this.leave();
    if (h && ITEMS[h.id].furn) { const F = FURN[h.id], x = this.p.dir === 'left' ? fx - F.w + 1 : fx, y = this.p.dir === 'up' ? fy - F.h + 1 : fy;
      if (!this.canFurn(h.id, x, y)) return toast("There's no room for that there");
      return this.act('pick', 0, () => { S.furn.push({ id: h.id, x, y }); h.n--; if (!h.n) S.inv[S.sel] = null; this.drawFurn(); ui(); save(); }); }
    const pet = (this.pets || []).find(q => Math.abs(q.x - (fx * T + 8)) < 12 && Math.abs(q.y - (fy * T + 14)) < 12);
    if (pet) { const P = PETS[pet.k], d = myPets()[pet.k];
      if (d.petted !== S.day) { d.petted = S.day; d.love = Math.min(1000, (d.love || 0) + 20); save(); }
      const hrt = Math.floor((d.love || 0) / 200); return toast(`${P.name} ${P.mood[Math.floor(Math.random() * 3)]}. ${'♥'.repeat(hrt)}${'♡'.repeat(5 - hrt)}`); }
    if (!f) { if (h && (ITEMS[h.id].eat || ITEMS[h.id].mfood)) return eatHeld(); return; }
    const F = FURN[f.id];
    if (h && (toolKind(h.id) === 'axe' || toolKind(h.id) === 'pickaxe')) {
      if (f.id === 'f_bed' && S.furn.filter(g => g.id === 'f_bed').length < 2) return toast("Keep a bed: you'll need somewhere to sleep.");
      if ((f.items && Object.keys(f.items).length) || dispN(f)) return toast('Empty it first');
      if (!invRoom(f.id)) return toast('Your inventory is full!');
      return this.act('chop', 0, () => { S.furn.splice(S.furn.indexOf(f), 1); addItem(f.id, 1); this.drawFurn(); ui(); save(); toast('Picked up the ' + F.name.toLowerCase()); }); }
    if (F.use === 'sleep') return sleepAsk();
    if (F.use === 'chest') return openFurnChest(f);
    if (F.use === 'disp') return openDisp(f);
    if (F.use === 'cook') return openCooking();
    if (F.use === 'craft') return openCraft();
    if (F.use === 'weather') return toast(forecastText());
    if (F.use === 'journal') return toast(`${S.mon.name} the Emberkin, level ${S.mon.lv}. More Bloombeasts to meet in the full game.`);
    if (F.use === 'basket') return toast(S.mon.job ? `${S.mon.name} is out working.` : `${S.mon.name} curls up in the basket for a moment.`);
    toast(F.desc);
  }
  updateGhost() {
    const h = held(), it = h && ITEMS[h.id], p = this.p;
    if (!it || p.step || modalOpen() || !(it.furn || it.eat)) { this.ghostRect.setVisible(false); this.ghostImg.setVisible(false); this.sprinkRect.setVisible(false); return; }
    const [fx, fy] = this.front(p);
    if (!it.furn) return this.ghostRect.setVisible(false);
    const F = FURN[h.id], x = p.dir === 'left' ? fx - F.w + 1 : fx, y = p.dir === 'up' ? fy - F.h + 1 : fy, ok = this.canFurn(h.id, x, y), col = ok ? 0x9cf27a : 0xff6a5a;
    this.ghostRect.setSize(F.w * T, F.h * T).setPosition(x * T, y * T).setVisible(true).setStrokeStyle(1, col, .95).setFillStyle(col, .18);
    this.ghostImg.setTexture('fu_' + h.id).setPosition((x + F.w / 2) * T, (y + F.h) * T).setVisible(true);
  }
  sleep(passedOut) { Farm.prototype.sleep.call(this, passedOut); }
  update(_, ms) { if ((this.musT = (this.musT || 0) - ms / 1000) <= 0) { this.musT = .5; SND.music(musicNow()); }   /* the music follows where you are */
    controls.poll(this, true);
    const dt = Math.min(.05, ms / 1000), p = this.p;
    const [vx, vy] = this.moveVec();
    this.tickClock(dt);
    if (!p.act) { const moving = this.walk(dt, vx, vy); if (moving && (this.stepT = (this.stepT || 0) - dt) <= 0) { this.stepT = .23; sfx('step'); } this.pspr.play((moving ? 'f_walk_' : 'f_idle_') + p.dir, true); }
    const useDown = actHeld || controls.pad.use || this.keys.SPACE.isDown || this.keys.E.isDown;
    if (!useDown) this.useLock = false; else if (!this.useLock && !p.act && !p.step && !modalOpen() && !this.sleeping) { this.use(); if (!p.act) this.useLock = true; }
    const last = this.trail[this.trail.length - 1]; if (!last || Math.hypot(p.x - last[0], p.y - last[1]) >= 1) { this.trail.push([p.x, p.y]); if (this.trail.length > 120) this.trail.shift(); }
    if (!S.mon.job && !partnerMoment(this,dt)) this.followMon(dt);
    for (const q of this.pets || []) this.petWander(q, dt);
    this.updateGhost(); this.placeAll();
    for (const q of this.pets || []) q.spr.setPosition(Math.round(q.x), Math.round(q.y)).setDepth(q.y);
  }
  petWander(q, dt) {
    const P = PETS[q.k]; q.t -= dt;
    if (q.t <= 0) { q.t = rnd(2, 5);
      const bed = S.furn.find(f => P.beds.includes(f.id)); q.goal = null;
      if (bed && Math.random() < .35) { const F = FURN[bed.id]; q.goal = [(bed.x + F.w / 2) * T, (bed.y + F.h) * T + (F.flat ? -4 : 12)]; q.nap = true; }
      else if (Math.random() < .6) { const x = Math.floor(rnd(0, HW)), y = Math.floor(rnd(2, HH)); if (this.passable(x, y)) { q.goal = [x * T + 8, y * T + 14]; q.nap = false; } } }
    if (q.goal) { const dx = q.goal[0] - q.x, dy = q.goal[1] - q.y, d = Math.hypot(dx, dy);
      if (d < 2) q.goal = null; else { const sp = 22 * P.speed * dt; q.x += dx / d * Math.min(sp, d); q.y += dy / d * Math.min(sp, d); q.dir = this.dirOf(dx, dy, q.dir); q.spr.play('pet_' + q.k + '_walk_' + q.dir, true); return; } }
    q.spr.play('pet_' + q.k + '_idle_' + q.dir, true);
  }
}
// ---------- inside a resident's building: one picture, its owner at work, and the door back out ----------
class Shop extends House {
  constructor() { super('shop'); }
  create() {
    window.scene = this; this.sleeping = false; this.going = false; const id = this.shopId = window._shop || 'bram', R = RESIDENTS[id], B = TOWN_B[R.b], I = this.I = B.inside;
    if (!this.anims.exists('f_idle_down')) this.makeAnims(); if (typeof rwAnims === 'function') rwAnims(this);
    this.add.rectangle(-1500, -1500, I.w * T + 3000, I.h * T + 3000, 0x120d0a).setOrigin(0).setDepth(-11); this.add.image(0, 0, I.img).setOrigin(0).setDepth(-10);
    for (const [x, y, r, col] of I.glow || []) { const g = this.add.circle(x, y, r, col, .15).setBlendMode(Phaser.BlendModes.ADD).setDepth(9001); this.tweens.add({ targets: g, alpha: .08, scale: .92, duration: 420 + r * 14, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }); }
    this.furnSpr = []; this.block = new Set(); this.glows = []; this.pets = [];
    this.p = { dir: 'up', act: null, step: null, turnT: 0, idleT: 1 }; this.setTile(...I.in);
    if (window._spawn === 'at') { window._spawn = null; if (S.at && this.passable(S.at.x, S.at.y)) { this.setTile(S.at.x, S.at.y); this.p.dir = S.at.d || 'up'; } }
    this.pspr = this.add.sprite(0, 0, 'farmer', 0).setOrigin(.5, 1); this.makeGear(); this.trail = []; this.wilds = []; this.animals = [];
    this.mon = { x: this.p.x, y: this.p.y + 4, dir: 'up', act: null, inv: 0, t: 0 }; this.mspr = this.monSprite().setVisible(!S.mon.job && !!S.named);
    const nx = I.npcAt ? I.npcAt[0] : I.npc[0] * T + 8, ny = I.npcAt ? I.npcAt[1] : I.npc[1] * T + 14; this.npc = this.textures.exists('npc_' + id) ? this.add.sprite(nx, ny, 'npc_' + id, 75).setOrigin(.5, 1).setDepth(ny) : null; this[R.spr] = this.npc;
    if (this.npc && this.anims.exists(R.anim + 'idle_down')) this.npc.play(R.anim + 'idle_down');
    this.makeGhost(); this.cam = this.cameras.main; this.cam.setBounds(-1400, -1400, I.w * T + 2800, I.h * T + 2800); this.cam.setRoundPixels(true); this.wireTap();
    this.night = this.add.rectangle(0, 0, 10, 10, 0x1a1f4a).setOrigin(0).setScrollFactor(0).setDepth(9000).setAlpha(0); this.applyZoom();
    this.keys = this.input.keyboard.addKeys('UP,DOWN,LEFT,RIGHT,W,A,S,D,SPACE,E');
    this.input.keyboard.on('keydown', ev => { if (modalOpen()) return; const n = '1234567890-='.indexOf(ev.key); if (n >= 0) select(n); });
    this.clockAcc = 0; battleUi(false); ui(); this.light(); this.placeAll();
  }
  passable(x, y) { const I = this.I; return y >= 0 && y < I.h && I.map[y][x] === 'W' && !(x === I.npc[0] && y === I.npc[1]); }
  applyZoom() { const I = this.I, w = this.scale.width, h = this.scale.height, dpr = window.devicePixelRatio || 1;
    const z = Math.max(1, Math.min(Math.round(Math.min(w, h) / (T * 13)), Math.floor(w / (I.w * T + 4)), Math.floor((h - 76 * dpr) / (I.h * T - 8)))); this.cam.setZoom(z); this.night.setSize(w, h); this.cam.centerOn(I.w * T / 2, I.h * T / 2 + (h > w ? 6 : 22)); }
  bump(x, y) { const I = this.I; if (y === I.in[1] + 1 && this.p.dir === 'down') this.leave(); }
  leave() { if (this.going || this.sleeping) return; this.going = true; sfx('door'); fadeThen(() => { this.going = false; window._spawn = 'town:' + this.shopId; save(); this.scene.start('farm'); }); }
  use() {
    if (this.p.act || this.p.step || this.sleeping) return; const I = this.I, [fx, fy] = this.front(this.p), h = held();
    if (fy === I.in[1] + 1 && this.p.dir === 'down') return this.leave();
    if ((fx === I.npc[0] && fy === I.npc[1]) || I.talk.some(([a, b]) => a === fx && b === fy)) return residentTalk(this, this.shopId);
    if (h && (ITEMS[h.id].eat || ITEMS[h.id].mfood)) return eatHeld();
  }
  update(_, ms) { if ((this.musT = (this.musT || 0) - ms / 1000) <= 0) { this.musT = .5; SND.music(musicNow()); }   /* the music follows where you are */
    controls.poll(this, true);
    const dt = Math.min(.05, ms / 1000), p = this.p, [vx, vy] = this.moveVec(); this.tickClock(dt);
    if (!p.act) { const moving = this.walk(dt, vx, vy); if (moving && (this.stepT = (this.stepT || 0) - dt) <= 0) { this.stepT = .23; sfx('step'); } this.pspr.play((moving ? 'f_walk_' : 'f_idle_') + p.dir, true); }
    const useDown = actHeld || controls.pad.use || this.keys.SPACE.isDown || this.keys.E.isDown;
    if (!useDown) this.useLock = false; else if (!this.useLock && !p.act && !p.step && !modalOpen() && !this.sleeping) { this.use(); if (!p.act) this.useLock = true; }
    const last = this.trail[this.trail.length - 1]; if (!last || Math.hypot(p.x - last[0], p.y - last[1]) >= 1) { this.trail.push([p.x, p.y]); if (this.trail.length > 120) this.trail.shift(); }
    if (!S.mon.job) this.followMon(dt); this.ghostRect.setVisible(false); this.ghostImg.setVisible(false); this.sprinkRect.setVisible(false); this.placeAll();
  }
}
function openFurnChest(f) { f.items = f.items || {}; openChest(f); }
function forecastText() {
  const w = S.tomorrow || 'sun', lines = { sun: "Clear skies and plenty of sunshine. Don't forget to water your crops!", rain: 'Rain is rolling in. Your crops will get a good soaking, so leave the watering can at home.', storm: 'Thunderstorms expected. Stay safe out there, though your crops will be watered.', snow: 'Snow is on the way. Bundle up!' };
  const d = S.day; return `Tomorrow, ${WEEK[d % 7]}, Day ${d + 1}: ${WX[w].icon} ${WX[w].name}. ${lines[w]}`;
}
function openCalendar() {   // tap the clock: today and tomorrow (no seasons any more)
  modal(`<h2>${dateStr()}</h2><p><b>Today:</b> ${WX[S.weather || 'sun'].icon} ${WX[S.weather || 'sun'].name}.</p><p>${forecastText()}</p>
    <p style="font-size:13px;opacity:.8">There are no seasons in the valley: every crop grows all year round.</p>${closeBtn}`, () => { $('mClose').onclick = closeModal; });
}

// ---------- staying up to date: phones can hold on to an old copy of the game, so check the tiny version file and reload if a newer build is out ----------
(() => { if (BUILD.startsWith('__') || !/^https?:/.test(location.protocol) || /claude|claudeusercontent/.test(location.host)) return;
  fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(j => { if (!j || !j.v || j.v === BUILD) return;
    let tried = null; try { tried = sessionStorage.getItem('bloomTried'); } catch (e) {} if (tried === j.v) return;
    try { sessionStorage.setItem('bloomTried', j.v); } catch (e) {}
    if (document.body.classList.contains('titling')) location.replace(location.pathname + '?v=' + Date.now() + location.hash);
    else toast('A newer version is ready: close the game and open it again', 4000); }).catch(() => {}); })();
// ---------- save slots ----------
function slotInfo(i) { try { const o = JSON.parse(localStorage.getItem(SLOT_KEYS[i])); if (!o) return null;
    return { day: o.day || 1, lv: (o.hero && o.hero.lv) || 1, gold: o.gold || 0, mon: o.named && o.mon ? o.mon.name : '', who: (o.hero && o.hero.name) || '', bram: !!(o.villagers && o.villagers.bram) }; } catch (e) { return null; } }
function useSlot(i) { saveOff = true; try { localStorage.setItem('bloomSlot', i); sessionStorage.setItem('fmNoTitle', '1'); } catch (e) {} location.reload(); }
function openSlots(note) {
  const card = i => { const f = slotInfo(i), cur = i === SLOT;
    return `<div class="svs${cur ? ' on' : ''}"><div><b>Slot ${i + 1}${f && f.who ? ' · ' + f.who : ''}${cur ? ' · current' : ''}</b><small>${f ? `Day ${f.day} · Level ${f.lv} · ${f.gold.toLocaleString()}g${f.mon ? ' · ' + f.mon : ''}` : 'Empty'}</small></div>
      <span>${f ? `<button class="mbtn" data-del="${i}">Delete</button>` : ''}<button class="mbtn go" data-use="${i}">${f ? 'Play' : 'New game'}</button></span></div>`; };
  modal(`<h2>Save slots</h2>${note ? `<p>${note}</p>` : ''}${[0, 1, 2].map(card).join('')}<p style="font-size:12.5px;opacity:.8">Saves are kept on this device, in this browser. Use Back up in Settings to keep a copy somewhere else.</p>
    <div class="row" style="justify-content:space-between"><button class="mbtn" id="mRestore">Restore a backup</button><button class="mbtn" id="mClose">Close</button></div>`, () => {
    $('mClose').onclick = closeModal; $('mRestore').onclick = () => restoreSave();
    $('mbox').onclick = e => { const u = e.target.closest('[data-use]'), d = e.target.closest('[data-del]');
      if (u) { $('mbox').onclick = null; try { if (+u.dataset.use !== SLOT) save(); } catch (e) {} return useSlot(+u.dataset.use); }
      if (d) { if (!d.dataset.sure) { d.dataset.sure = 1; d.classList.add('danger'); d.textContent = `Delete slot ${+d.dataset.del + 1}?`; d.setAttribute('aria-label', `Tap again to delete slot ${+d.dataset.del + 1} for good`); return; } const i = +d.dataset.del; if (i === SLOT) saveOff = true; localStorage.removeItem(SLOT_KEYS[i]); if (i === SLOT) return useSlot(i); $('mbox').onclick = null; openSlots(); } }; });
}

// ---------- boot ----------
let game = null;
/* typing: the game holds W A S D E and space for moving, which kept those letters out of name boxes; let go of the keyboard while a text box is in use */
addEventListener('focusin', e => { if (game && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) game.input.keyboard.enabled = false; });
addEventListener('focusout', e => { if (game && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) game.input.keyboard.enabled = true; });
// taps landing below where you touch (9 Dec 2026, the developer: "I had to click a fair bit above the thing I wanted"). On iPhones the page
// can be left scrolled (after the keyboard for a name or a search closes, or when the toolbars move) although nothing should scroll here;
// fixed buttons are then hit-tested off from where they are drawn and the game's idea of where its canvas sits goes stale. So the page is
// put back to the top whenever it moves or a text box lets go, and the game checks where its canvas really is at the start of every touch.
const pageHome = () => { if (scrollX || scrollY) scrollTo(0, 0); const se = document.scrollingElement; if (se && (se.scrollTop || se.scrollLeft)) se.scrollTop = se.scrollLeft = 0; if (document.body.scrollTop) document.body.scrollTop = 0; };
const canvasCheck = () => { if (!game || !game.canvas || !game.scale) return; const r = game.canvas.getBoundingClientRect(), b = game.scale.canvasBounds;
  if (Math.abs(r.left + scrollX - b.x) > .5 || Math.abs(r.top + scrollY - b.y) > .5 || Math.abs(r.width - b.width) > .5 || Math.abs(r.height - b.height) > .5) game.scale.refresh(); };
addEventListener('scroll', pageHome, { passive: true });
if (window.visualViewport) visualViewport.addEventListener('scroll', () => { if (!document.activeElement || !/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) pageHome(); }, { passive: true });
addEventListener('focusout', e => { if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) [0, 120, 400].forEach(t => setTimeout(() => { pageHome(); canvasCheck(); }, t)); });
for (const ev of ['touchstart', 'pointerdown']) document.addEventListener(ev, () => { if (!document.activeElement || !/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) pageHome(); canvasCheck(); }, { capture: true, passive: true });
function crashNote(e) { const now = Date.now(), sc = window.scene, k = sc && sc.scene && sc.scene.key;
  const rec = { msg: String(e && e.message || e), where: String(e && e.stack || '').split('\n').slice(0, 4).map(l => l.trim()).join(' | ').slice(0, 500), at: new Date(now).toISOString(), scene: k, room: S.run ? S.run.depth : null, build: typeof BUILD !== 'undefined' ? BUILD : '' };
  console.error('Caught game error', e); if ((crashNote.last || 0) + 4000 > now && crashNote.msg === rec.msg) return; crashNote.last = now; crashNote.msg = rec.msg;
  try { localStorage.setItem('btbErr', JSON.stringify(rec)); } catch (_) {}
  toast('Something went wrong, but the game carried on. Settings › Help has the details for Claude.', 3200); }
function bootGame() { if (game) return; { const f = $('fade'); f.classList.add('on'); setTimeout(() => whenSettled(() => f.classList.remove('on')), 300); }   /* dark until the first scene is really there */
  game = new Phaser.Game({
  type: Phaser.AUTO, backgroundColor: '#47975a', pixelArt: true, roundPixels: true,
  scale: { mode: Phaser.Scale.NONE, width: Math.round(innerWidth * DPR()), height: Math.round(innerHeight * DPR()), zoom: 1 / DPR() },
  scene: [Farm, House, Dream, Shop],
});
  // a mistake in the game's code used to stop the whole game on the frame it happened (Phaser asks for the next frame only after this one
  // finishes): now it is caught, kept in localStorage (btbErr) for Settings > Help, and the game carries on (5 Dec 2026)
  { const step = game.step; game.step = function (t, d) { try { return step.call(this, t, d); } catch (e) { crashNote(e); } }; }
  // if the phone takes the graphics memory back mid-fight, save and offer a reload instead of leaving a frozen screen
  document.addEventListener('webglcontextlost', e => { if (e.target !== game.canvas) return; e.preventDefault(); try { save(); } catch (_) {}
    if ($('ctxLost')) return; const d = document.createElement('div'); d.id = 'ctxLost';
    d.style.cssText = 'position:fixed;inset:0;z-index:99;display:flex;align-items:center;justify-content:center;background:rgba(20,24,30,.8);font-family:Fable,Georgia,serif';
    d.innerHTML = '<div style="background:#F2E6CA;border:3px solid #3A3A50;border-radius:12px;padding:16px 18px;max-width:300px;color:#3A3A50;text-align:center"><b style="font-size:17px">The phone needed its graphics memory back</b><p style="font-size:14px">Your game was saved just now.</p><button style="font:700 15px Fable,Georgia,serif;padding:8px 16px;border:2px solid #3A3A50;border-radius:8px;background:#354F3D;color:#F2E6CA">Reload</button></div>';
    d.querySelector('button').onclick = () => location.reload(); document.body.appendChild(d); }, true); }
addEventListener('resize', () => { if (!game) return; game.scale.resize(Math.round(innerWidth * DPR()), Math.round(innerHeight * DPR())); game.scale.setZoom(1 / DPR()); if (window.scene && scene.cam) scene.applyZoom(); });
// ---------- the title screen: the Beneath the Bloom book on the table; Start opens it to the menu ----------
const TITLE = { L: { book: [60, 900], w: 960, h: 540, start: [428, 402, 105, 28], btn: [518, 132, 250, 42], gap: 68 }, P: { book: [40, 500], w: 540, h: 960, start: [197, 683, 146, 43], btn: [96, 478, 348, 50], gap: 69 } };
function titleScreen() { setTimeout(() => SND.music('title'), 0);
  for (const k of Object.keys(ASSETS)) if (k.startsWith('ui_title')) { const im = new Image(); im.src = ASSETS[k]; if (im.decode) im.decode().catch(() => {}); }   // decoded up front so turning the phone swaps instantly
  document.body.classList.add('titling');
  const el = $('title'), box = $('tbox'), img = $('timg'); let open = false;
  const lay = () => { const t = innerWidth < innerHeight ? 'P' : 'L', D = TITLE[t], s = Math.min(Math.max(innerWidth / D.w, innerHeight / D.h), innerWidth / (D.book[1] - D.book[0]));
    box.style.width = D.w * s + 'px'; box.style.height = D.h * s + 'px'; box.dataset.t = t; box.style.setProperty('--s', s);
    img.src = ASSETS[`ui_title_${t}_${open ? 'open' : 'still'}`];
    const [x, y, w, h] = D.start, st = $('tstart'); Object.assign(st.style, { left: x * s + 'px', top: y * s + 'px', width: w * s + 'px', height: h * s + 'px', display: open ? 'none' : 'block' });
    const [bx, by, bw, bh] = D.btn; [...$('tmenu').children].forEach((b, i) => Object.assign(b.style, { left: bx * s + 'px', top: (by + i * D.gap) * s + 'px', width: bw * s + 'px', height: bh * s + 'px', fontSize: Math.round(bh * s * .42) + 'px' })); };
  const has = !!localStorage.getItem(SAVE);
  $('tmenu').innerHTML = [['go', 'Continue', !has], ['load', 'Load'], ['new', 'New game'], ['set', 'Settings']].map(([k, l, off], i) => `<button class="tb${i === 0 && !off ? ' on' : ''}${off ? ' off' : ''}" data-t="${k}" style="--d:${i * 70}ms"><i>‹</i>${l}<i>›</i></button>`).join('');
  lay(); addEventListener('resize', lay);
  const openBook = () => { if (open) return; open = true; $('tstart').style.display = 'none'; const t = box.dataset.t; img.src = ASSETS[`ui_title_${t}_anim`];
    setTimeout(() => { img.src = ASSETS[`ui_title_${box.dataset.t}_open`]; el.classList.add('menu'); }, 1150); };
  $('tstart').onclick = openBook; img.onclick = () => { if (!open) openBook(); };
  $('tmenu').onclick = e => { const b = e.target.closest('[data-t]'); if (!b || b.classList.contains('off') || modalOpen()) return; const k = b.dataset.t;
    if (k === 'go') play();
    if (k === 'load') openSlots();
    if (k === 'set') openJournal('set');
    if (k === 'new') { if (!has) return play(); const free = SLOT_KEYS.findIndex(q => !localStorage.getItem(q));   // a new game never overwrites: it takes the first empty slot
      if (free >= 0) return useSlot(free); openSlots('All three slots are in use. Delete one to start a new game.'); } };
  const play = () => { removeEventListener('resize', lay); el.classList.add('out'); document.body.classList.remove('titling'); bootGame(); setTimeout(() => { el.style.display = 'none'; }, 700); };
  window._titlePlay = play;
}
// A test save for trying the Bloombeasts: opening the game with #testmons on the end of the address puts a save holding every one drawn
// into the first empty slot (or refreshes the test save if there already is one) and starts it. It never touches a real save.
const testMons = () => { if (!(location.hash + location.search).includes('testmons')) return;   /* ?testmons as well: a new address makes the phone fetch a fresh copy of the game */
  try {
    /* every Bloombeast drawn so far (10 Dec 2026, the developer: "a save with every bloombeast available to use so I can test their animations"): the
       three starters and the ten Rootwood ones at level 5, and the ten level 20 forms (a creature's form follows its level, formAt). Level 40 forms
       borrow the level 20 sheets until drawn, so they aren't added twice. The party is three; the rest wait at home, ready to swap in from the journal. */
    const mk = (sp, i, lv = 5) => ({ id: i + 2, sp, name: SPECIES[formAt(sp, lv)].name, lv, xp: 0, hp: 20 + (MON_BASE.vit + lv - 1) * 6, st: {}, pts: (lv - 1) * 3, bond: 0 });
    const base = RW_LINES.map(L => L[0][0].toLowerCase()), grown = base.filter(sp => ASSETS['mon_' + SPECIES[sp].evo[0]]);
    const all = [...['flickit', 'knellum', 'skimble'].filter(sp => SPECIES[sp]), ...base].map((sp, i) => mk(sp, i)), seen = {};
    grown.forEach((sp, i) => all.push(mk(sp, all.length + i, 20))); SH_LINES.map(L => L[0].toLowerCase()).filter(sp => SPECIES[sp] && !SPECIES[sp].standin).forEach(sp => all.push(mk(sp, all.length, 12)));   /* and the Sunken Hollows eight, at the swamp's levels */ all.forEach((c, i) => { c.id = i + 2; seen[c.sp] = 1; });   /* ids one after another (the grown forms' ids used to skip and could meet the next ones) */
    const o = { v: 2, mapV: 2, intro: 'done', prologue: 'done', dreamt: true, starter: all[0].sp, named: true, day: 3, time: 600, testMons: true, freeMats: true, gold: 999999, monSeq: 60, mon: Object.assign(all[0], { job: null }), team: all.slice(1, TEAM_MAX), ranch: all.slice(TEAM_MAX), seen };
    const info = SLOT_KEYS.map(k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } });
    let i = info.findIndex(q => q && q.testMons); if (i < 0) i = info.findIndex(q => !q);
    history.replaceState(null, '', location.pathname);
    if (i >= 0) { saveOff = true; localStorage.setItem(SLOT_KEYS[i], JSON.stringify(o)); useSlot(i); }
    else setTimeout(() => openSlots('All three slots are in use. Delete one, then open the test link again.'), 600);
  } catch (e) {}
};
testMons(); addEventListener('hashchange', testMons);   /* also when the game is already open in this tab */
{ let skip = location.hash.includes('play'); try { if (sessionStorage.getItem('fmNoTitle')) { skip = true; sessionStorage.removeItem('fmNoTitle'); } } catch (e) {}
  if (skip) { $('title').style.display = 'none'; bootGame(); } else titleScreen(); }
// turning the phone: some phones report the new size a moment late, so lay everything out again a few times after a turn
{ const again = () => [80, 250, 600].forEach(t => setTimeout(() => dispatchEvent(new Event('resize')), t));
  addEventListener('orientationchange', again); if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', again);
  let vw = innerWidth, vh = innerHeight; if (window.visualViewport) visualViewport.addEventListener('resize', () => { if (innerWidth !== vw || innerHeight !== vh) { vw = innerWidth; vh = innerHeight; dispatchEvent(new Event('resize')); } }); }
