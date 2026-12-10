# Sunken Hollows: plan and art prompts (7 Dec 2026)

Region 2 of the master design: **Sunken Hollows**, a swamp, 10 rooms deep, guardian **the Bog Mother**, the iron tier, and villagers 5 to 8. It opens once the Bramble Chief is beaten. Nothing here is built yet: the game needs the art first. Everything below is a proposal for the developer to change, and every number is a starting value.

## 1. What the land is like

Marsh islands joined by boardwalks and rope bridges, flooded stone, reed beds and poison pools. The Physical Level Design calls for "marsh islands, bridges, poison pools and flooded stone".

**New ground rules (proposal):**
- **Shallow water:** you can wade through it, but you move at 80% and can't dodge-dash.
- **Deep water:** blocks you, like walls.
- **Poison pools:** green-black bog. Standing in one leaves **Withered** on you (Shade: you deal 20% less damage) and costs a little health each second. Foes avoid the pools, so you can fight with one between you.
- **Boardwalks:** narrow paths over water. They are the only way across some rooms, which makes them good places to fight.
- **Fog rooms (from depth 6):** the edges of the screen are dark until you reach a lantern post and light it.

**Room kinds:** boardwalk, reed bed, lily pond, sunken ruins, stilt village (ruined huts on stilts), bog, crossroads, workshop (a cage room), shrine, and the guardian's lair.

## 2. Foes

| Foe | Element | Role | What it does |
|---|---|---|---|
| Bog Toad | Tide | magic | Lobs a bubble that bursts where it lands |
| Mire Leech | Wild | melee | Slow; latches on and makes you bleed |
| Reed Lurker | Leaf | melee | Hides in reeds and lunges out |
| Marsh Wisp | Glow | ranged | Floats over water and fires sparks |
| Drowned Goblin | Shade | melee | The Rootwood's goblins, soaked and grey; a new picture, the same moves |
| Snapping Gator | Stone | tank | Charges in a straight line, like the Chief does |

Elites get the same twists as in the Rootwood: burning, shielding and splitting.

**The Bog Mother, the guardian:** a huge, ancient swamp creature that rises out of a bog in the middle of its lair. It is slow and mostly stays put. It has three moves, telegraphed like the Chief's:
- **Bog Wave:** a ring of mud spreads out, and you have to dodge through it.
- **Swallow:** it sucks in hard. Foes and loose things slide towards it, and so do you if you aren't moving.
- **Spit:** poison globs land on marked spots and leave small poison pools behind.

From half health, the water in the lair rises, so there is less dry ground to stand on. The Bog Mother uses the same stagger bar as the Chief.

**Foe art on hand (10 Dec 2026, the developer):** Ranitaya Studio's Swamp Monsters pack, kept in `art_private/swamp_monsters/` (git-ignored; never commit it). Four top-down monsters, each with front, back and side sheets (idle or fly, walk, attack, hit, death) and Aseprite sources: a **Fly** (48 px cells; fits the Marsh Wisp's ranged role), a **Spiky Turtle** (48 px, with going-inside and coming-out frames; a tank like the Snapping Gator), a **Three Eyed Ball** (about 32 px; a magic or ranged lobber like the Bog Toad) and a **Plant Monster** (three heads, front, left and right attacks, no walk: a rooted foe, like a Reed Lurker that stays put). The pack has no licence file; the creator's only word on the itch.io page is a comment saying "you can do whatever you want with it", so credit Ranitaya Studio in the README and the game's credits and keep the files out of the public repo. When the Hollows are built: recolour to the palette and slate outline, cut into the game's foe sheets, and check each beside the farmer (Art Bible section 7).

## 3. Bloombeasts to rescue (8 lines, base forms first)

(10 Dec 2026: the drawn sheets came with their own types and roles, now in the game: Lilyshell Tide magic, Croakle Ember ranged, Snapjaw Wild melee, Eelspark Spark ranged, Glimmerfly Glow magic, Skimwing Gale melee, Murkheron Shade ranged, Bogwhisk Leaf magic. The table below is the original proposal.)

| Name | Element | Role | Look |
|---|---|---|---|
| Lilyshell | Tide | tank | A turtle hatchling whose shell is a lily pad, with a pink flower bud on top |
| Croakle | Tide | magic | A round frog whose throat swells into a big bubble |
| Snapjaw | Wild | melee | A baby crocodile with reed-green ridges and a cheeky underbite |
| Eelspark | Spark | melee | A stubby yellow-and-teal eel that crackles at the tail |
| Glimmerfly | Glow | magic | A moth with a lantern belly that glows warm gold |
| Skimwing | Gale | ranged | A dragonfly nymph with four clear wings and big round eyes |
| Murkheron | Shade | ranged | A grey-violet heron chick that throws shadow darts |
| Bogwhisk | Leaf | ranged | A newt with a leafy frill that spits seed pods |

Each line also needs two grown forms, named later. Until they are drawn, the grown forms borrow the base form's sheet, as in the Rootwood.

## 4. Villagers 5 to 8 (from the villager plan)

| # | Villager | Building | Their trade | Rescue and first quest (proposal) |
|---|---|---|---|---|
| 5 | Fern Mossley | Greenhouse | Grows swamp plants, seeds | Caged in a stilt village. Quest: bring her 3 Marshlily bulbs. |
| 6 | Arthur Deepwell | Fisherman's hut | Rods, bait, fish meals | Caged at a lily pond. Quest: catch him a Glowfin. |
| 7 | Pip Thistledown | General store | Buys and sells everyday goods | Lost in the fog rooms. Quest: find his three scattered satchels on runs. |
| 8 | Hazel Copperpot | Tavern | Meals that last a whole run | The Bog Mother's prisoner, freed when it's beaten. Quest: recover her recipe book. |

Their walking sprites come from the LimeZu Character Generator, like the Rootwood villagers. Claude builds those, so no prompt is needed. Their talk-box faces (12 moods) and their buildings, outside and inside, are ChatGPT pictures, like Iris's.

## 5. Farm tie-in (one tree and one crop per land)

- **Mirewillow:** a drooping swamp tree on runs. You need the **Iron Axe**, made at Bram's smithy, to chop it. It gives Mirewillow logs, which go into Fern's greenhouse, Arthur's hut and iron-tier gear.
- **Marshlily:** a rare crop grown from bulbs found on runs. It only grows on watered soil next to water. It is used in Bog Stew (a run-long meal from Hazel's tavern) and in a Bloombeast treat.

## 6. Music to make

Exploring the swamp, swamp fights, the Bog Mother, the fog rooms, and one theme each for the greenhouse, fisherman's hut, general store and tavern. The prompts will go into the music plan when the time comes.

## 7. Order of work (Art Bible section 7: one approved still before the rest)

1. **Pilot:** one swamp room picture (prompt A). Check it beside the farmer and the Rootwood at game size before anything else.
2. Then the tileset (B) and props (C).
3. **One foe (D: Bog Toad):** approve it, then the other five, using the approved toad as the reference.
4. **One Bloombeast (E: Lilyshell):** approve it, then the other seven.
5. **The Bog Mother (F).**
6. Mirewillow and Marshlily (G), the villagers' faces (H) and their buildings (I), as each villager is reached.

When each picture arrives, Claude cuts it with the same tools as the Rootwood (`cut_rootwood_sheets.py` for creatures) and checks it at game size before it ships.

---

## The prompts

Attach the LimeZu Modern Farm v1.3 reference picture every time. Once you have approved a Sunken Hollows picture, attach that too. Copy each block whole; every block starts with the Art Bible's master prompt.

### A. Pilot room still

```
Create an original game-ready asset for Fablemon: Wild Roots using the attached LimeZu Modern Farm v1.3 reference as the canonical visual standard. Match the reference's native 16px world tile density, crisp square pixel clusters, dark desaturated indigo outline (#3A3A50 where appropriate), compact forms, discrete material colour ramps and elevated front-facing orthographic RPG perspective. Match the reference's level of detail, scale and lighting; use broad colour clusters and selective highlights. The subject must look like it belongs beside the supplied farmhouse, farmer, crops and animals in the same game.

ASSET: Sunken Hollows sample room (style pilot for a new swamp region)
GAME CONTEXT: a cosy creature-collecting farm game played on phones; creatures fight in real time on the map, so everything must read clearly at its true small size.
CATEGORY: terrain
REFERENCE: the attached Modern Farm reference
NATIVE CANVAS: 320 × 240 px (20 × 15 tiles of 16 px)
FOOTPRINT / ANCHOR: top-down room seen from the front, like the reference farm
VIEWS / STATES: one still, daylight
LAYOUT: one complete room picture
PALETTE: the reference's grass and water ramps pushed towards murky olive, teal-green water, brown mud, grey-violet stone; small accents of pink lily flowers and pale yellow reeds
DESIGN: a swamp clearing: two grassy marsh islands joined by a wooden boardwalk, shallow teal water around them, a patch of darker deep water, one small green-black poison pool with a few bubbles, reeds along the banks, lily pads, a half-sunken mossy stone pillar, a dead grey tree. Clear walkable ground on the islands and boardwalk.
OUTPUT: PNG at native pixel size on an integer grid, no text, no labels, no frame. If the system cannot output native pixel dimensions, use a precise integer-grid preview.

Avoid: painterly rendering, soft or blurred edges, gradients, semi-realistic proportions, glossy 3D, isometric diamonds, excessive detail, random colours, mixed pixel sizes, heavy glows, cinematic lighting, noisy texture, labels and decorative background.
```

### B. Swamp tileset

```
Create an original game-ready asset for Fablemon: Wild Roots using the attached LimeZu Modern Farm v1.3 reference as the canonical visual standard. Match the reference's native 16px world tile density, crisp square pixel clusters, dark desaturated indigo outline (#3A3A50 where appropriate), compact forms, discrete material colour ramps and elevated front-facing orthographic RPG perspective. Match the reference's level of detail, scale and lighting; use broad colour clusters and selective highlights. The subject must look like it belongs beside the supplied farmhouse, farmer, crops and animals in the same game.

ASSET: Sunken Hollows terrain tileset
GAME CONTEXT: a cosy creature-collecting farm game played on phones.
CATEGORY: terrain
REFERENCE: the attached Modern Farm reference and the approved Sunken Hollows sample room
NATIVE CANVAS: 256 × 256 px
FOOTPRINT / ANCHOR: 16 × 16 px tiles on a strict grid
VIEWS / STATES: one row each: 1) marsh grass (4 plain variants, 4 with small details), 2) mud (4 + 4), 3) shallow water (4 animated frames of the same tile, then 4 edge pieces where it meets grass), 4) deep water (4 frames, then 4 edges), 5) poison pool (4 bubbling frames, then 4 edges), 6) wooden boardwalk (horizontal, vertical, two ends, a corner, a broken plank, two posts), 7) flooded stone floor (4 variants, 4 with puddles), 8) grass-to-water edges: the 8 outer and inner corners
LAYOUT: 16 columns × 16 rows of 16 px cells; rows as listed from the top, the rest left empty
PALETTE: as in the approved sample room
DESIGN: tiles must join seamlessly with their neighbours; water edges with a thin dark bank like the reference pond
OUTPUT: transparent PNG at native size, integer grid, no text, no labels, no grid lines drawn.

Avoid: painterly rendering, soft or blurred edges, gradients, glossy 3D, isometric diamonds, excessive detail, random colours, mixed pixel sizes, heavy glows, noisy texture, labels.
```

### C. Swamp props

```
Create an original game-ready asset for Fablemon: Wild Roots using the attached LimeZu Modern Farm v1.3 reference as the canonical visual standard. Match the reference's native 16px world tile density, crisp square pixel clusters, dark desaturated indigo outline (#3A3A50 where appropriate), compact forms, discrete material colour ramps and elevated front-facing orthographic RPG perspective. Match the reference's level of detail, scale and lighting; use broad colour clusters and selective highlights. The subject must look like it belongs beside the supplied farmhouse, farmer, crops and animals in the same game.

ASSET: Sunken Hollows props
GAME CONTEXT: a cosy creature-collecting farm game played on phones.
CATEGORY: props
REFERENCE: the attached Modern Farm reference and the approved Sunken Hollows tileset
NATIVE CANVAS: 256 × 256 px
FOOTPRINT / ANCHOR: each prop sits on its own ground line, bottom-centre pivot
VIEWS / STATES: reed clump (2 sizes), cattails, lily pads with a flower (3), a dead grey tree (2 × 3 tiles), a mossy half-sunken stone pillar, a broken stilt hut (3 × 3 tiles), an unlit and a lit lantern post, a rope bridge section, a rotting log, a cluster of swamp mushrooms, a bubbling poison vent, a wooden cage with a rusted iron lock (2 × 2 tiles, for a caged villager or Bloombeast)
LAYOUT: props spaced out with at least 4 px of empty space between them, none touching
PALETTE: as in the approved tileset
DESIGN: compact readable silhouettes; the lit lantern has a small warm glow drawn in pixels, not a soft blur
OUTPUT: transparent PNG at native size, integer grid, no text, no labels.

Avoid: painterly rendering, soft or blurred edges, gradients, glossy 3D, isometric diamonds, excessive detail, random colours, mixed pixel sizes, heavy glows, noisy texture, labels and decorative background.
```

### D. First foe: Bog Toad (use this layout for every foe)

```
Create an original game-ready asset for Fablemon: Wild Roots using the attached LimeZu Modern Farm v1.3 reference as the canonical visual standard. Match the reference's native 16px world tile density, crisp square pixel clusters, dark desaturated indigo outline (#3A3A50 where appropriate), compact forms, discrete material colour ramps and elevated front-facing orthographic RPG perspective. Match the reference's level of detail, scale and lighting; use broad colour clusters and selective highlights. The subject must look like it belongs beside the supplied farmhouse, farmer, crops and animals in the same game.

ASSET: Bog Toad, an enemy in the swamp region
GAME CONTEXT: a cosy creature-collecting farm game played on phones; creatures fight in real time on the map, so it must read clearly at its true small size (about 28 px tall in game).
CATEGORY: creature (enemy)
REFERENCE: the attached Modern Farm reference
NATIVE CANVAS: one sheet of 8 columns × 8 rows of equal square cells
FOOTPRINT / ANCHOR: feet on the same line near the bottom of every cell, centred
VIEWS / STATES: two rows per direction, in this order: facing the camera, facing left, facing right, facing away. For each direction the first row is idle (4 frames) then walk (4 frames); the second row is attack (4 frames: wind up, throat swells, a bubble launches, recover) then faint (4 frames: flinch, slump, flat, faded).
LAYOUT: 8 × 8 grid, every frame fully inside its cell, the same size and position in every cell
PALETTE: murky olive-green back with darker warts, pale yellow belly, orange eyes, outline #3A3A50
DESIGN: a squat grumpy toad, wide mouth, small arms; the same anatomy in every frame
OUTPUT: transparent PNG, integer pixel grid, no text, no labels, no grid lines.

Avoid: painterly rendering, soft or blurred edges, gradients, semi-realistic proportions, glossy 3D, excessive detail, random colours, oversized or inconsistent eyes, changing anatomy between frames, mixed pixel sizes, heavy glows, labels and decorative background.
```

For the other foes, use the same block with these changed (and attach the approved Bog Toad):
- **Mire Leech:** a fat brown-red leech with a round sucker mouth; attack is a lunge and latch.
- **Reed Lurker:** a lanky reed-green creature with grass for hair that crouches low; attack is a spring forward with both claws.
- **Marsh Wisp:** a floating pale-green flame with a small face and no feet (keep its bottom on the same line); attack throws a spark.
- **Drowned Goblin:** a soaked grey-green goblin with weed in its hair and a rusty cleaver.
- **Snapping Gator:** a low stony-backed alligator, wider than the others (about 40 px long in game); attack is a jaw snap after a short charge.

### E. First Bloombeast: Lilyshell (use this layout for every Bloombeast)

```
Create an original game-ready asset for Fablemon: Wild Roots using the attached LimeZu Modern Farm v1.3 reference as the canonical visual standard. Match the reference's native 16px world tile density, crisp square pixel clusters, dark desaturated indigo outline (#3A3A50 where appropriate), compact forms, discrete material colour ramps and elevated front-facing orthographic RPG perspective. Match the reference's level of detail, scale and lighting; use broad colour clusters and selective highlights. The subject must look like it belongs beside the supplied farmhouse, farmer, crops and animals in the same game.

ASSET: Lilyshell, a friendly Tide creature the player rescues and keeps
GAME CONTEXT: a cosy creature-collecting farm game played on phones; creatures fight in real time on the map, so it must read clearly at its true small size (about 30 px tall in game).
CATEGORY: creature (companion)
REFERENCE: the attached Modern Farm reference and the attached approved Rootwood creature sheet (for size and finish only, not design)
NATIVE CANVAS: one sheet of 8 columns × 8 rows of equal square cells
FOOTPRINT / ANCHOR: feet on the same line near the bottom of every cell, centred
VIEWS / STATES: two rows per direction, in this order: facing the camera, facing left, facing right, facing away. For each direction the first row is idle (4 frames) then walk (4 frames); the second row is attack (4 frames) then faint (4 frames).
LAYOUT: 8 × 8 grid, every frame fully inside its cell, the same size and position in every cell
PALETTE: soft teal-blue skin, a bright green lily-pad shell with darker veins, a small pink flower bud on top, cream belly, outline #3A3A50
DESIGN: a round turtle hatchling with stubby legs and a lily pad for a shell; brave and sturdy; attack is a shell bash forward; two simple eyes (one white glint each) from the front, one from the side
OUTPUT: transparent PNG, integer pixel grid, no text, no labels, no grid lines.

Avoid: painterly rendering, soft or blurred edges, gradients, semi-realistic proportions, glossy 3D, excessive detail, random colours, oversized or inconsistent eyes, changing anatomy between frames, mixed pixel sizes, heavy glows, labels and decorative background.
```

For the other seven, use the same block with ASSET, PALETTE and DESIGN changed to the look in section 3, and attach the approved Lilyshell.

### F. The Bog Mother, the guardian

```
Create an original game-ready asset for Fablemon: Wild Roots using the attached LimeZu Modern Farm v1.3 reference as the canonical visual standard. Match the reference's native 16px world tile density, crisp square pixel clusters, dark desaturated indigo outline (#3A3A50 where appropriate), compact forms, discrete material colour ramps and elevated front-facing orthographic RPG perspective. Match the reference's level of detail, scale and lighting; use broad colour clusters and selective highlights. The subject must look like it belongs beside the supplied farmhouse, farmer, crops and animals in the same game.

ASSET: the Bog Mother, the boss of the swamp region
GAME CONTEXT: a cosy creature-collecting farm game played on phones; the boss rises out of a bog in the middle of its arena and fights in real time.
CATEGORY: creature (boss)
REFERENCE: the attached Modern Farm reference and the approved Bog Toad sheet (for finish and outline only)
NATIVE CANVAS: one sheet of 6 columns × 5 rows of equal square cells; the boss is about 4 tiles wide and 3 tiles tall in game
FOOTPRINT / ANCHOR: the waterline at the same height in every cell; the bottom of the body is hidden in bog water
VIEWS / STATES: facing the camera only. Row 1: idle (6 frames, slow breathing, bubbles). Row 2: rising out of the bog (6 frames). Row 3: Bog Wave slam (6 frames). Row 4: Swallow, sucking in with its mouth wide (6 frames). Row 5: Spit (3 frames), then hurt (1), then sinking defeated (2).
LAYOUT: 6 × 5 grid, every frame fully inside its cell, the same size and position in every cell
PALETTE: dark mossy green and brown hide, a pale yellow-green mouth inside, lily pads and reeds growing on its back, small glowing orange eyes, outline #3A3A50
DESIGN: a huge round swamp maw, mostly mouth, with a mossy hump and stubby front claws on the bank; menacing but still cute enough for a cosy game; the same anatomy in every frame
OUTPUT: transparent PNG, integer pixel grid, no text, no labels, no grid lines.

Avoid: painterly rendering, soft or blurred edges, gradients, semi-realistic proportions, glossy 3D, excessive detail, gore, random colours, changing anatomy between frames, mixed pixel sizes, heavy glows, labels and decorative background.
```

### G. Mirewillow and Marshlily

```
Create an original game-ready asset for Fablemon: Wild Roots using the attached LimeZu Modern Farm v1.3 reference as the canonical visual standard. Match the reference's native 16px world tile density, crisp square pixel clusters, dark desaturated indigo outline (#3A3A50 where appropriate), compact forms, discrete material colour ramps and elevated front-facing orthographic RPG perspective. Match the reference's level of detail, scale and lighting; use broad colour clusters and selective highlights. The subject must look like it belongs beside the supplied farmhouse, farmer, crops and animals in the same game.

ASSET: Mirewillow tree and Marshlily crop
GAME CONTEXT: a cosy creature-collecting farm game played on phones.
CATEGORY: terrain props and crop
REFERENCE: the attached Modern Farm reference (match its trees and its crop growth stages exactly in size)
NATIVE CANVAS: 192 × 96 px
FOOTPRINT / ANCHOR: bottom-centre pivot on the ground line
VIEWS / STATES: left: the Mirewillow tree (3 × 4 tiles) and its stump (1 × 1 tile). Right: Marshlily in 4 growth stages in a row (16 × 32 px each, seedling to a flowering lily with a pale violet bloom), then its icons: bulb (16 × 16), flower (16 × 16), log (16 × 16).
LAYOUT: items spaced apart, none touching
PALETTE: Mirewillow: grey-brown bark, long drooping blue-green leaves; Marshlily: teal leaves, pale violet and white petals, a gold centre
DESIGN: the willow droops like a weeping willow with moss hanging from it; the lily stands in a little patch of wet soil
OUTPUT: transparent PNG, integer pixel grid, no text, no labels.

Avoid: painterly rendering, soft or blurred edges, gradients, glossy 3D, excessive detail, random colours, mixed pixel sizes, heavy glows, labels and decorative background.
```

### H. Villager faces (one sheet per villager)

Use the same prompt you used for Iris's and Rowan's face sheets: 12 moods in the same order and layout as `art/ui_dialogue/source/iris_faces.png`, with that sheet attached. Describe the villager:
- **Fern Mossley:** a gentle gardener in her 30s, curly auburn hair tied up with a green scarf, freckles, a moss-green apron.
- **Arthur Deepwell:** an old fisherman, white beard, a yellow oilskin hat, a navy jumper.
- **Pip Thistledown:** a cheerful young shopkeeper, messy blond hair, round glasses, a striped waistcoat.
- **Hazel Copperpot:** a warm tavern keeper in her 50s, a grey-brown bun, rosy cheeks, a copper-coloured apron.

### I. Their buildings

Use the same prompts as the clinic, ranch and workshop (an outside picture and an inside room for each), with these changes:
- **Greenhouse:** glass panes, wooden frame, plants pressed against the glass; inside, raised beds, hanging pots and a potting bench.
- **Fisherman's hut:** a weathered blue hut on short stilts, nets and a rod by the door; inside, a stove, nets on the walls and a barrel of bait.
- **General store:** a cosy shop with a striped awning and crates outside; inside, a counter and shelves of jars, sacks and tools.
- **Tavern:** two storeys, a hanging sign with a pot on it, warm windows; inside, a bar, round tables, a hearth and a stew pot.

## Art received (10 Dec 2026)

The developer's ChatGPT sheets for prompts B (tileset) and C (props), plus a nature sheet (willows, dead tree, reeds, cattails, ferns, lily pads, mushrooms, rocks, logs), are in `art/sunken_hollows/source/`. `python3 tools/art/cut_swamp.py` cuts them to the 16 px pixel into `art/sunken_hollows/` (`sh_t_<row>_<n>` tiles, `sh_<name>` props) and `preview.png` is a sample room with the farmer (Art Bible step 3; not in the game yet). Found in the check:
- The props and trees cut well at the world's pixel and sit right beside the farmer and the Rootwood's sizes.
- The terrain only has water edges with grass above (shallow, deep, poison) plus 8 loose corner pieces; a pond also needs left, right and bottom edges and corners that line up with them. The "4 animated frames" of each water came as 4 different tiles, so the water can't animate yet. The marsh grass row was painted as one strip, so its tiles don't all repeat cleanly.
- The poison vent's bubbles are left off (an effect, drawn separately).
- 10 Dec 2026: the second tile sheet (`swamp_edges.png`: all water edges, 4 water frames each, 7 marsh grass tiles) came, and swamp rooms now draw in the game behind a developer preview (see CLAUDE.md, "Sunken Hollows rooms, the look"). The sheet has no inner-corner pieces for the water, so the one-corner pieces are mirrored for the other side; the banks don't always meet exactly at the tile edges, which shows now and then as a small step.
- 10 Dec 2026: foes, levels and bog trainers are in for the preview (see CLAUDE.md, "Sunken Hollows foes, levels and trainers"). Roster: Mire Fly (Gale, ranged), Drowned Goblin (Shade), Sludge Slime (Shade), Fen Hound (Wild), Bogeye (Tide, magic), Drowned Spearman (Tide), Bog Hunter (Gale, ranged), Spineshell Snapper (Stone, tank), Bog Hydra (Leaf, rooted magic), Mire Ogre (elite, Tide); guardian stand-in the Drowned Warlord. Levels 11 to 20 across the rooms, elites +2, guardian 24. Still waiting on art: the Bog Mother, the Hollows Bloombeasts (the developer is making them), the villagers' faces and buildings.
