MASTER SPECIFICATION / 01

# Beneath the Bloom

Game design bible & development roadmap

Version 1.1 \| 3 December 2026 \| Owner review decisions applied

A survivor returns to their childhood home and restores an abandoned
settlement beside an ancient tree. Beyond its roots lie dangerous
connected realms, missing villagers and monsters in need of rescue.
Fight, gather, rebuild, defend and return stronger.

## Design pillars

- Challenging real-time expeditions with manual combat and meaningful
  permanent progression.

- A cosy existing farm that supplies the economy and preparation loop.

- A freely constructed settlement whose rescued specialists unlock
  useful services.

- Collectible elemental creatures (name TBD) with permanent roles in
  combat, farming or defence.

- A finite, complete offline game with optional post-story challenges
  and no recurring monetisation.

## Reading this specification

Approved = the player’s decisions across rounds 1–12 and the initial six
decisions. Proposed = a concrete implementation or content suggestion,
not yet locked. TBD = requires balancing, asset/code inspection or owner
approval. Later answers override earlier drafts (v0.1/v0.2). The v1.1
owner review (3 Dec 2026) overrides v1.0 wherever they differ.

This is a design baseline, not a claim that features are already
implemented. Farming is an existing system and must be integrated rather
than rewritten. The source code, assets, licences and live economy have
not been audited for this document.

NAVIGATION / 02

# Contents & design boundaries

| **Page** | **Section**                              |
|----------|------------------------------------------|
| 3        | Core loop, scope and experience          |
| 4–5      | 01 Expeditions and procedural generation |
| 6        | 02 Combat and controls                   |
| 7        | 03 Weapons, armour and equipment         |
| 8        | 04 Character progression                 |
| 9        | 05 Monster recruitment and progression   |
| 10       | 06 Opening, guide and starters           |
| 11       | 07 Enemies and guardians                 |
| 12–13    | 08 Town raids and defence                |
| 14–15    | 09 Town construction and 20 specialists  |
| 16       | 10 Resources, crafting and economy       |
| 17–18    | 11 Story and regional progression        |
| 19       | 12 Endgame, saves and product model      |
| 20–21    | Technical architecture and persistence   |
| 22       | Balancing and unresolved specifications  |
| 23       | Content and asset production             |
| 24–25    | Development roadmap and acceptance gates |
| 26       | Decision register and references         |

## Scope guardrails

No multiplayer, live-service obligations, extra main regions, new game
plus, overall completion percentage, equipment durability, friendship
simulation, festivals, offline raids or run-only blessings/boons. Every
screen must work in both portrait and landscape. No AI-generated
full-map backgrounds. Do not introduce a rejected mechanic as a default
or silently change an approved one.

PRODUCT DESIGN / 03

# The interconnected gameplay loop

| **Phase**          | **Player action / outcome**                                                                                               |
|--------------------|---------------------------------------------------------------------------------------------------------------------------|
| Prepare            | Farm, cook, manage equipment, select up to three combat monsters, allocate points and build defences.                     |
| Enter tree         | Choose unlocked region and Normal / Hard / Nightmare; generate a fresh expedition.                                        |
| Explore and fight  | Navigate linked rooms and branching levels, defeat enemies, discover treasure, puzzles and hidden areas.                  |
| Gather and rescue  | After combat clear, harvest nodes and collect treasure; rescue the next eligible villager or recruit monsters.            |
| Return             | Extract at designated points or beat guardian; defeat retains half of gathered resources. Permanent progression persists. |
| Restore and defend | Place buildings, unlock services, upgrade equipment, assign monsters, complete requests and survive night raids.          |
| Repeat             | Stronger preparations, deeper regions and harder optional difficulties.                                                   |

## Three distinct experiences

Farm: retain existing crop, animal, processing and day-cycle mechanics
unless separately approved. Town: build freely and manage services
without relationship micromanagement. Expeditions: deliberate manual
combat, resource risk and permanent growth through levels, gear and
creatures (no run-only buffs). Raids: active or automated defence, not
an offline punishment.

## Success measures (proposed)

First complete region takes 10–20 minutes; first rescue and forge loop
works even after a failed run; returning to early regions feels easier
with stronger gear. All systems work with touch controls in portrait and
landscape and saved offline progress. Do not force combat to be trivial
for a high-level farmer: equipment, mastery and player skill still
matter.

ROUND 01 / APPROVED RULES / 04

# Expeditions and exploration

An expedition is a sequence of increasingly deep levels. Each level
contains interconnected rooms, with branching choices between levels.
Longer regions have more levels; the final level contains the regional
guardian. A beginner run targets 10–20 minutes.

## Run contract

- Generate a new random layout on entry; no user-facing seed replay. Use
  handcrafted room templates that are procedurally connected and
  populated.

- Ordinary combat rooms contain multiple mobs. Seal the combat area
  until required enemies and any waves are defeated. Harvesting is
  blocked until the relevant encounter is clear; ordinary exits reopen
  once objectives are satisfied.

- Random resources appear in every level; safe rooms, treasures, secret
  passages and puzzles add variety. Occasional defence, survival, rescue
  and puzzle objectives supplement normal combat.

- Designated extraction points allow voluntary return. Guardian victory
  ends the standard run and unlocks the next region on Normal, plus
  harder variants of the cleared region. Cleared rooms stay safe within
  the current run.

- One villager rescue is guaranteed in every region run until that
  region’s villagers are all found; fixed sequence, first is the
  blacksmith. Monster recruitment is separate and has no fixed cap. Both
  can occur in one run.

| **Outcome** | **Permanent / temporary result**                                                              |
|-------------|-----------------------------------------------------------------------------------------------|
| Victory     | Keep gathered loot and permanent progress; guardian materials and possible equipment.         |
| Extraction  | Keep gathered loot and permanent progress; no guardian reward if not defeated.                |
| Defeat      | Keep 50% of gathered resources, equipped gear, XP and committed rescues.                      |
| Suspend     | Proposed: save active run, not an extraction. Resume without rerolling the layout or rewards. |

IMPLEMENTATION PROPOSAL • Blacksmith rescue at depth 3 of the first run;
extraction after depths 4 and 7 in Rootwood. Each later region run
places one rescue at a random eligible level (approved: guaranteed, not
chance-based). Gold, unequipped loot and rounding on defeat need
confirmation.

ROUND 01 / IMPLEMENTATION / 05

# Procedural room architecture

Use actual licensed tile and prop assets. A level is a small graph of
rooms; a region route is a graph of levels. Branches rejoin or lead to
the next depth. Do not count each internal room as a level.

| **Generation step** | **Proposed algorithm / validation**                                                                                         |
|---------------------|-----------------------------------------------------------------------------------------------------------------------------|
| 1\. Route           | Choose depth count and branch slots. Reserve start, extraction, guardian and required rescue opportunities.                 |
| 2\. Templates       | Pick biome-compatible handcrafted templates with matching door anchors, collision and traversal constraints.                |
| 3\. Populate        | Apply threat budget, enemy roles, waves, resource anchors, optional treasure rooms, rescue markers and secrets.             |
| 4\. Verify          | Flood-fill walkable path from entry to exit; verify goals, spawn clearance, companion route, safe zones and no softlocks.   |
| 5\. Persist         | Save internal seed, RNG state, template IDs, graph, loot and room flags. Retry bounded times; fall back to valid templates. |

## Room state machine

Unvisited → entering → active encounter → objective cleared → harvesting
/ interaction → cleared. Safe rooms skip combat. For a multi-room level,
the next-level exit requires all mandatory encounter objectives;
optional secret rooms cannot block progression.

## Template metadata

Tile layers, collision mask, entrances and widths, camera bounds,
resource and rescue sockets, enemy spawn polygons, encounter tags,
traversal hooks, merchant anchors, optional puzzle triggers. Every
required route must be traversable with base movement; gear-specific
paths may be optional only.

IMPLEMENTATION PROPOSAL • Start with 8–12 reusable Rootwood templates
and at most 1–2 mandatory combat rooms per early level; tune against the
10–20 minute goal. Internal seeds enable save/resume and testing only,
not player replay. Node Roguelike is a connectivity reference, not an
engine dependency.

ROUND 02 / APPROVED RULES / 06

# Combat and movement

| **Mechanic**   | **Approved behaviour**                                                                                                                                        |
|----------------|---------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Attack         | Manual directional aiming; tap attack. Switch weapons through the hotbar.                                                                                     |
| Dodge / sprint | Dodge button consumes stamina and grants brief invulnerability. Sprint by pushing the stick fully; drains stamina. Attacks and blocking do not spend stamina. |
| Shield         | Hold attack with a shield equipped to block; a well-timed hold parries and opens a counterattack. No separate block button. Suitable one-handed weapons only. |
| Companions     | Three in expedition roster, one active. Automatic attacks; player triggers special abilities. Fainted monsters remain unconscious until home.                 |
| Enemy attacks  | Telegraphed melee, projectiles, charges and area attacks.                                                                                                     |
| Recovery       | Player health carries between levels; food and potions restore it.                                                                                            |
| Difficulty     | Challenging from the very first expedition. No global difficulty setting.                                                                                     |

## Mobile input proposal

Approved: simple controls. Left movement stick; right side has four
buttons only: attack (with directional drag aim), dodge, weapon skill
and companion special. Sprint, block/parry and the single ultimate fold
into these (stick push, hold attack, hold weapon skill when charged).
Weapon and companion swaps live on the hotbar. Same layout must work in
portrait and landscape; avoid accidental item use.

## Combat simulation proposal

Use time-based attack phases (wind-up, active hit, recovery),
hitbox/hurtbox collision and per-attack hit IDs. Dodge changes velocity
and enables an invulnerable time window; a parry tests timing and facing
before block resolution. Enemies show wind-up and danger geometry before
damage. Companion AI follows, repositions, targets and returns when
separated.

IMPLEMENTATION PROPOSAL • Starting test values: 100 stamina, dodge cost
25, sprint drain 15/s, regeneration 20/s after 0.7 s, 0.18 s dodge
invulnerability, 0.15 s parry window. All tunable. No stamina cost for
attacks or blocking. Switch cooldown and companion recovery details TBD.

ROUND 03 / APPROVED RULES / 07

# Equipment and weapon mastery

| **Weapon class** | **Proposed class special**      |
|------------------|---------------------------------|
| Sword            | Sweeping slash                  |
| Spear            | Long thrust                     |
| Hammer           | Ground slam                     |
| Slingshot        | Ricochet shot                   |
| Bow              | Piercing arrow                  |
| Boomerang        | Returning throw that hits twice |
| Staff            | Elemental burst                 |
| Wand             | Rapid bolts                     |
| Orb              | Orbiting elemental pulse        |

Approved: exactly nine weapons in three families — melee (sword, spear,
hammer), ranged (slingshot, bow, boomerang) and magic (staff, wand,
orb). Each has its own farmer animation and one special. Weapon mastery
advances by use to level 50, unlocking damage, passives and improved
specials (not additional fighting styles by default).

## Equipment rules

Nine slots: helmet, chestplate, leggings, boots, weapon, shield, two
rings and necklace. All equipped armour and weapons appear on the
character; accessories require a visual design decision. Light, medium
and heavy armour affect movement and stamina. Shields only pair with
suitable one-handed weapons. Basic ammunition (stones, arrows) and basic
magical attacks are unlimited; special ammunition is craftable, powerful
spells have cooldowns.

Crafting, random drops and exclusive guardian loot all provide gear.
Material tier and rarity are independent; base stats fixed, bonus
attributes random and permanent. Rarity tops out at Legendary. Upgrade
up to +5, always successful; choose enchantments, capacity determined by
rarity. No durability; all equipped gear retained on defeat. Salvage or
sell unwanted gear.

IMPLEMENTATION PROPOSAL • Define handedness, stat tables, visual overlay
alignment, mastery XP triggers, enchantment caps and hotbar/equipment
interaction before content production. Nine weapons are the full set.

ROUND 04 / APPROVED RULES / 08

# Character progression

Level cap 100. All gameplay activities grant XP, including combat,
farming, crafting, building, exploration and quests. Players manually
distribute attribute points. No permanent classes; limited skill points
force meaningful specialisation. Respec using gold or a special item.

| **Attribute**      | **Proposed effect**                   |
|--------------------|---------------------------------------|
| Strength           | Physical melee damage                 |
| Dexterity          | Ranged damage and precision           |
| Intelligence       | Magic damage and spell effects        |
| Vitality           | Maximum health                        |
| Endurance          | Stamina pool and defensive resilience |
| Luck               | Bounded loot/critical modifiers       |
| Companion affinity | Companion effectiveness               |

| **Skill branch** | **Proposed focus**                 |
|------------------|------------------------------------|
| Warrior          | Melee, parries, counterattacks     |
| Ranger           | Projectiles, criticals, ammunition |
| Arcanist         | Magic and elemental status         |
| Beastmaster      | Companion abilities and switching  |
| Survivor         | Health, stamina, dodging           |
| Explorer         | Resources, rare loot and discovery |

Skill points from levels, major quests and bosses. Trees branch with
prerequisites and powerful terminal skills. One ultimate ability is
equipped at a time (fits the simple controls). All relevant combat
skills function in town raids. Rare achievements grant unique passive
abilities, cosmetics and titles. No progression beyond character level
100 or mastery 50.

IMPLEMENTATION PROPOSAL • Attribute budgets, base stats, number of skill
nodes, ultimate slot count and respec price TBD. Prevent repetitive
craft/sell or place/remove loops from generating unlimited XP;
achievement passives must fit the limited-build philosophy.

ROUND 05 / APPROVED RULES / 09

# Monsters: recruitment and roles

Recruit through rare rescue encounters or cleanse defeated monsters.
There is no fixed recruitment cap; opportunities are independent of
villager rescues. Duplicate species are allowed, with individual
attributes and freely allocated level-up points. Players may name every
monster.

| **System**   | **Approved rule**                                                                                                                 |
|--------------|-----------------------------------------------------------------------------------------------------------------------------------|
| Elements     | Full strengths/weaknesses and dual elements; shared with enemies.                                                                 |
| Combat roles | Melee, ranged, magic, tank, support, assassin, controller; hybrids allowed.                                                       |
| Progression  | Level 100 cap; XP through assigned activities and training facilities; evolve at specific levels; abilities unlock automatically. |
| Bonding      | Time together and feeding; no personality traits, no monster equipment, no monster skill trees.                                   |
| Collection   | Rare alternative colours only; no stat advantage from colour. Compatible monsters can breed.                                      |
| Housing      | Expandable ranch; monsters work indefinitely without tiredness.                                                                   |
| Assignment   | Farm, town defence or combat. Jobs can be changed at the ranch for a gold or item cost.                                           |
| Defeat       | Expedition fainting lasts until home; raid defenders recover when raid ends.                                                      |

## Existing starters and job integration

Starters: Flickit (fire fox) melee; Skimble (water otter that skips
stones with its tail) ranged; Knellum (grass/elm spirit that knocks to
call up roots) magic. Roles proposed to suit each concept. Starter art
follows the Art Bible. Farm workers integrate with existing farming
tasks; defenders patrol or guard posts; combat roster holds three, one
active. The creature group name is TBD: a new name and concept is needed
(not “Fablemon”).

IMPLEMENTATION PROPOSAL • New creatures wait unassigned at the ranch
until the player picks a job. Reassignment cost (proposed: gold scaling
with level, or a crafted item) TBD. Exact rescue/cleansing odds, ranch
capacity and overflow behaviour, breeding compatibility, timing,
offspring assignment, evolution levels, elemental chart and bond effects
TBD. Do not add hunger, work fatigue, personality modifiers or gear.

OPENING / APPROVED RULES / 10

# Opening, guide and starters

Root Blessings are removed (v1.1): there are no run-only boons. The
player gets stronger only through levels, gear, weapon mastery and
creatures. The opening is a guided starting quest that explains every
core system in story terms.

| **Step**  | **What happens (approved flow)**                                                           |
|-----------|--------------------------------------------------------------------------------------------|
| Wake      | Player starts asleep in their childhood home; settings can be opened before anything else. |
| Knock     | A knock at the door: the guide NPC arrives (stand-in art for now).                         |
| Explain   | Guide explains the situation, the dormant tree and the core systems.                       |
| Starter   | Choose Flickit, Skimble or Knellum through the guide.                                      |
| Farm      | Guide walks the player through the existing farm basics as a starting quest.               |
| Jobs      | Player chooses where their creature works.                                                 |
| The tree  | Guide walks the player to the ancient tree, which opens the first expedition.              |
| Town site | Guide shows the town-building area; the player decides where buildings go.                 |

The guide stays with the player through each part of the game until the
first loop (expedition → rescue → forge) is complete. Everything must
make sense story-wise: why the player came home, who the guide is and
why the tree matters.

## Open questions

Guide identity, name and final art; whether the guide becomes a
permanent villager; how the opening hints at the villain; how long the
starting quest runs before the player is free.

IMPLEMENTATION PROPOSAL • Build the opening as a step-based quest with
save points after each step, so quitting mid-tutorial never loses the
starter or repeats rewards. Settings must be reachable before the first
knock.

ROUND 07 / APPROVED RULES / 11

# Enemies, elites and guardians

Each of ten main regions has 8–12 unique enemy species and a unique
guardian. Ordinary combat rooms contain 4–10 enemies, with occasional
extra waves. Fixed regional difficulty increases with depth; no
player-level scaling. Hard and Nightmare increase enemy health and
damage only.

| **Archetype** | **Behaviour / counterplay**                 |
|---------------|---------------------------------------------|
| Grunt         | Melee pressure; dodge or block              |
| Marksman      | Ranged projectiles; close gap or use cover  |
| Brute         | Slow heavy strikes; punish recovery         |
| Stalker       | Fast dash or ambush; maintain spacing       |
| Caster        | Telegraphed area attacks and status effects |
| Supporter     | Heals or buffs enemies; priority target     |
| Summoner      | Spawns bounded reinforcements               |
| Exploder      | Telegraphed explosion; disengage            |

Elites are stronger variants with random special modifiers and improved
loot. Mini-bosses randomly appear in ordinary rooms. Status effects
include burn, poison, freeze and bleed. Environmental hazards affect
both enemies and player, but enemy attacks cannot damage other enemies.
Cleared rooms never respawn during a run. No treasure mimics.

## Guardian contract

Short introductory animation; early guardians (regions 1–3) keep one
attack pattern; later guardians change pattern at low health; the final
guardian has 2–3 phases. Guardians are permanently hostile and never
recruitable. Victory grants guaranteed crafting materials and a chance
of exclusive guardian-inspired gear. Basic bestiary information is
recorded for discovered enemies.

IMPLEMENTATION PROPOSAL • Use a threat budget with a 4–10 base enemy
count, cap summoning and concurrent telegraphs, and ensure fair entrance
spacing. Mini-boss probability, elite modifiers and harder-mode
multipliers remain open.

ROUND 08 / APPROVED RULES / 12

# Town raids

The first guardian defeat enables raids: hostile monsters pass only
through the ancient tree, at night. Random raid interval is 3–7 in-game
days, with a full day of warning. Raids are unavoidable, but never occur
offline. Town time pauses during expeditions; any pending raid waits
until the player returns.

| **Component** | **Approved rule**                                                                                          |
|---------------|------------------------------------------------------------------------------------------------------------|
| Targets       | Buildings, defending monsters and the magical settlement crystal.                                          |
| Scaling       | Deepest region unlocked; randomised wave counts by difficulty; occasional mini-bosses.                     |
| Defenders     | Capacity determined by guard post count and tier; patrol or assigned positions; automatic combat.          |
| Player        | May join with one active expedition companion. Certain villagers can help.                                 |
| Damage        | Buildings can be damaged, never destroyed; farmland and crops are protected. Villagers always recoverable. |
| Victory       | Gold, XP and enemy materials.                                                                              |
| Loss          | Temporary loss of building services until repaired. Defenders knocked out recover at raid end.             |
| Controls      | All management directly in world; no dedicated defence management menu.                                    |

## Raid lifecycle (proposed)

Schedule → warn → wait for eligible night at home → spawn wave at tree →
path toward legal targets → resolve combat → more waves or win/loss →
grant rewards / mark repairs → recover defenders → schedule next raid.
Persist warnings and wave state to avoid quitting to bypass raids.

IMPLEMENTATION PROPOSAL • Crystal health reaching zero is proposed loss
condition; all waves defeated is proposed victory. Decide whether player
defeat alone ends raid or defenders can continue. Warn at least one full
playable day even after expedition return. No ability to seal, delay or
skip raids.

ROUND 08 / CONTENT / 13

# Defensive construction

| **Structure (approved roster)** | **Purpose**                    |
|---------------------------------|--------------------------------|
| Wooden barricade                | Early obstruction              |
| Stone wall                      | Stronger perimeter             |
| Reinforced wall                 | Advanced perimeter             |
| Gate                            | Controlled access              |
| Archer tower                    | Automatic ranged attack        |
| Ballista                        | Heavy single-target damage     |
| Magic tower                     | Elemental attack               |
| Cannon                          | Area damage                    |
| Spike trap                      | Damage on crossing             |
| Snare trap                      | Slow enemies                   |
| Guard post                      | Defender capacity / position   |
| Watchtower                      | Warning display / surveillance |
| Alarm bell                      | Raid start signal              |
| Healing shrine                  | Heal nearby defenders          |

All fourteen structures plus additional advanced structures are in
scope. All operate automatically without consuming ammunition or other
resources. Placement is free, subject to collision and access checks.

## Advanced examples (proposed)

Root ward (temporary protection aura), lightning obelisk (chain damage),
reinforced gate, barrier projector. Do not create an infinite-block
exploit: if enemies cannot reach the crystal, they should attack
intervening destructible defences or follow a validated route. Damage
disables services; repair restores them without deleting buildings,
upgrades or residents.

Crystal starts beside the ancient tree; upgrades increase health and
defensive bonuses. Crystal position/movement, repair prices, tower
range, defender capacity and active raid placement restrictions require
balancing. No automatic ammunition logistics.

ROUND 09 / APPROVED RULES / 14

# Town construction & services

Twenty named specialists arrive in an entirely fixed rescue order,
blacksmith first. Each has a distinct profession, introductory quest,
personal requests and a specialist building with an interior. No
ordinary residents. No separate housing: villagers live at their
workplaces and remain there. Services are always accessible unless not
built or temporarily damaged by raids.

| **Construction** | **Approved rule**                                                                                                                |
|------------------|----------------------------------------------------------------------------------------------------------------------------------|
| Placement        | Free across entire available settlement from start; no fixed plots. Buildings face forward; no rotation.                         |
| Build            | Instant on payment. Three upgrade tiers per building; functionality changes only, appearance stays the same.                     |
| Relocate         | Free, no loss of tier or resident.                                                                                               |
| Production       | Most specialist production buildings can automate via upgrades; small daily business income.                                     |
| Requests         | Individual requests and communal request board; one introductory quest per villager.                                             |
| Social           | No friendship levels/system, romance, marriage, schedules, profession levels, happiness or festivals. Narrative milestones only. |
| Decor            | Freely place paths, fences, lights, furniture, plants and ornaments. No town level.                                              |

## Placement transaction (proposed)

Select plan → preview footprint and door → validate terrain, collision,
access and raid path rules → calculate cost → confirm → atomically
deduct and place. Cancel spends nothing. Move retains building ID, tier,
stock, production and quest state. Keep tree, crystal and essential
routes accessible. Provide first forge construction before carpenter
rescue.

IMPLEMENTATION PROPOSAL • Use shared storage for material costs at home.
Rescued villagers without constructed buildings can wait at a temporary
safe location; exact location TBD. No requirement to create additional
exterior sprites for each tier.

ROUND 09 / PROPOSED ROSTER / 15

# Twenty specialists & introductory quests

Names, exact order after blacksmith, building functions and region gates
are proposed. The approved rule is one fixed sequence, gradually
unlocked by region. The quest below is a single introductory quest per
NPC, not a friendship progression chain. All 20 are required for the
full scope.

| **\# / specialist**  | **Building / service**   | **Introductory quest**        |
|----------------------|--------------------------|-------------------------------|
| 01 Bram Ironwood     | Forge / gear             | Recover family hammer         |
| 02 Mabel Ashgrove    | Workshop / construction  | Recover building plans        |
| 03 Pip Thistledown   | Store / trade            | Recover lost trade goods      |
| 04 Iris Fenwick      | Clinic / medicine        | Gather medicinal herbs        |
| 05 Fern Mossley      | Greenhouse / seeds       | Find lost seed cache          |
| 06 Rowan Vale        | Ranch / training         | Find missing companion traces |
| 07 Hazel Copperpot   | Tavern / food            | Prepare a village meal        |
| 08 Silas Reed        | Expedition Hall / advice | Survey a cleared route        |
| 09 Magnus Flint      | Quarry / minerals        | Gather sample ore             |
| 10 Willow Greenbough | Lumber mill / timber     | Recover saw blade             |
| 11 Elara Moonveil    | Enchanting tower         | Find a charged crystal        |
| 12 Gideon Stoneward  | Barracks / defences      | Recover guard insignia        |
| 13 Professor Alder   | Lab / monster research   | Study a rescued species       |
| 14 Poppy Honeywell   | Bakery / recipes         | Bring flour and fruit         |
| 15 Tobias Goldleaf   | Jeweller / accessories   | Recover a gemstone            |
| 16 Marigold Bloom    | Florist / decoration     | Find rare flowers             |
| 17 Arthur Deepwell   | Fisherman’s hut          | Recover fishing supplies      |
| 18 Felix Coppergear  | Engineering / machines   | Find machine components       |
| 19 Luna Silverthread | Tailor / cosmetics       | Bring rare cloth              |
| 20 Elder Hawthorn    | Town Hall / requests     | Recover village records       |

Cartographer advises and reveals information, not rejected challenge
modes. Town Hall provides requests and services, not town levels or land
expansion. Researcher and ranch do not add rejected monster equipment or
skill trees.

ROUND 10 / APPROVED RULES / 16

# Resources, crafting and economy

| **System** | **Approved rule**                                                                                                                        |
|------------|------------------------------------------------------------------------------------------------------------------------------------------|
| Currency   | Gold only permanent; find gold in enemies, treasure and breakables.                                   |
| Resources  | Seven material tiers; regions have exclusive resources plus basic materials; nodes randomly regenerate in town/farm.                     |
| Tools      | Upgrades improve speed, yields and access to harder materials.                                                                           |
| Crafting   | Instant at individual specialist workstations; recipes from building upgrades, blueprints and quests; no crafting in expeditions.        |
| Inventory  | Limited slots; backpack upgrades; stack identical resources to 99. Connected craftable chests; home crafting accesses shared storage.    |
| Equipment  | Sell or dismantle for tier/rarity-based materials; +5 upgrades guaranteed; choose enchantment; capacity by rarity; no attribute rerolls. |
| Shops      | Fixed prices; basic raw resources sold; limited stock refreshes daily.                                                                   |
| Machines   | Manual insertion and collection, no connected production systems. Specialist building automation is separate.                            |
| Treasures  | Sell or donate to collection. Basic resources convertible into advanced materials.                                                       |

## Economy implementation proposal

Central item catalogue: ID, stack limit, category, tier, rarity,
sell/buy price, recipe tags. Equipment is unique-instance inventory with
stable bonus attributes and enchantments. Crafting draws from shared
chests and backpack atomically; cannot double-spend. Processing recipes
consume inputs and expose output for manual collection. Processing
duration is TBD; all crafting itself is instant.

Seven proposed tiers: wood/stone, copper, iron, steel, mithril,
adamantite, rootsteel. Conversion must be lossy or gated so exclusive
regional resources and guardian materials remain valuable. Prices,
conversion ratios, machine timings, income and repair costs require live
economy testing.

ROUND 11 / APPROVED RULES / 17

# Story, world and progression

The player is a survivor returning to their childhood home, an abandoned
settlement beside an ancient tree. The tree once linked worlds where
people and creatures coexisted. A corruption made guardians hostile,
trapped people and creatures and left the tree dormant. Its reactivation
allows expeditions; defeating the first guardian triggers the threat of
night raids.

The corruption is caused by a villain (identity TBD), hinted at through
villagers and environments and revealed and confronted at the end. Story
is delivered through short cutscenes, villagers’ dialogue and
environmental storytelling, not collectible expedition lore. There is no
main questline: progress is player-directed. The settlement crystal
already exists beside the tree, and can be upgraded for health and
defensive bonuses.

## World rules

- Ten main regions, each with one guardian. Select a region through the
  tree’s menu; tree appearance stays unchanged.

- Normal guardian victory automatically unlocks the next region. Hard
  and Nightmare are optional; greater gold, XP and improved loot
  chances. Earlier regions remain useful for materials and recruitment.

- Gradually unlock villagers across regions, in fixed order. Missed
  villagers remain available on future runs; no permanent misses.

- Occasional peaceful rooms with merchants or rescued creatures;
  regional hazards, traversal mechanics and environmental puzzles;
  hidden optional regions found through exploration.

- Town time pauses during expeditions. Defeating the final guardian and
  confronting the villain gives a definitive ending, then free play.
  Corruption is contained, not eradicated; expedition threats and
  occasional raids remain.

IMPLEMENTATION PROPOSAL • Treat the proposed ten-region map on the next
page as a content plan, not final lore. No main questline must be
required to unlock regions beyond guardian victory; introductory quests
are optional service-related progression.

ROUND 11 / PROPOSED ROSTER / 18

# Ten-region content plan

| **Region / depth**        | **Theme / guardian**            | **Tier / rescue IDs** |
|---------------------------|---------------------------------|-----------------------|
| 01 Rootwood / 8           | Woodland / Hollow Stag          | Copper / 01–04        |
| 02 Sunken Hollows / 10    | Swamp / Miremaw                 | Iron / 05–08          |
| 03 Dustfall Canyon / 12   | Sandstone / Sand Colossus       | Iron / 09–10          |
| 04 Emberdeep / 14         | Volcanic mines / Ash Titan      | Steel / 11–12         |
| 05 Frostveil / 16         | Ice / Frostbound Behemoth       | Steel / 13            |
| 06 Gloamreach / 18        | Fungi & shadow / Dreadweaver    | Mithril / 14–15       |
| 07 Stormspire / 20        | Mountains / Tempest Roc         | Mithril / 16          |
| 08 Deep Roots / 22        | Crystals / Crystal Wyrm         | Adamantite / 17–18    |
| 09 Forgotten Kingdom / 24 | Ruins / Forsaken King           | Adamantite / 19       |
| 10 Hollow Heart / 26      | Corrupted roots / Root Devourer | Rootsteel / 20        |

The proposed route total is 170 levels across ten full standard runs
(not 170 handmade maps). Length increases with depth; level counts need
playtesting, especially on mobile. Later regions may use more extraction
points. Seven material tiers include the home wood/stone tier; multiple
regions share advanced tiers but still have exclusive materials.

## Fixed rescue sequence across regions

Region gates are cumulative: if the next specialist was unlocked
earlier, eligible earlier regions remain available and later eligible
regions may also spawn that villager (proposal). Do not skip a missing
earlier specialist. The proposed distribution adapts the earlier
six-region plan to ten; the user has approved gradual distribution, not
these exact allocations.

Optional secret regions are separate from the ten main regions. Their
count, names, guardians, loot and place in boss rush are TBD; boss rush
currently uses only the ten main guardians. Do not plan future main
regions beyond this complete game.

ROUND 12 / APPROVED RULES / 19

# Endgame and product model

| **Feature**       | **Approved rule**                                                                                                                                   |
|-------------------|-----------------------------------------------------------------------------------------------------------------------------------------------------|
| Endless dungeon   | Unlock after final guardian; endless depth, checkpoints and exclusive rewards.                                                                      |
| Boss rush         | Fight all ten main guardians consecutively.                                                                                                         |
| Caps              | Character/monster 100, weapon mastery 50, Legendary maximum rarity. No prestige.                                                                    |
| Guardian gear     | Sets and weapons inspired by each guardian.                                                                                                         |
| Collections       | Species, evolutions, rare colours, basic bestiary and donated treasures.                                                                            |
| Achievements      | 100 total, journal only; selected rare achievements grant passives, cosmetics and titles. No settlement trophies.                                   |
| Replay            | Standard random expeditions only outside endless/boss rush. No seed replay, timed challenges, daily/weekly goals, login rewards, NG+ or town arena. |
| Progress tracking | No overall completion percentage or leaderboards. Players set their own goals.                                                                      |
| Saves             | Three separate slots; entire core game offline; single-player only.                                                                                 |
| Business model    | Free demo; one-time full-game unlock. No new main regions planned; ten plus secret areas form the complete game.                                    |

## Endgame implementation proposals

Endless checkpoints must specify banking, resume, extraction and defeat
risk; no checkpoint reward duplication. Boss rush should reuse each
guardian’s normal patterns and phases; healing between fights, gear
restrictions, unlock timing and reward rules are TBD. No new rarity or
progression cap is needed to support exclusive rewards.

Demo boundary, price, distribution platform and purchase verification
are undecided. Offline core play must not depend on remote services.
Platform-specific purchase validation may need an initial connection;
cache entitlement locally using platform-approved mechanisms.

TECHNICAL SPECIFICATION / 20

# System architecture & contracts

Implementation proposal: retain the current game engine and farming
code, use data-driven services around it. Do not choose a new framework
without inspecting the repository. Separate immutable catalogue
definitions from mutable save state.

| **Module**  | **Responsibility / interfaces**                                                                                   |
|-------------|-------------------------------------------------------------------------------------------------------------------|
| World clock | Advance only during home simulation; pause during expedition, offline and full pause. Emit day/night transitions. |
| Expedition  | Generate graph; track objectives, rooms, encounters, extraction and guardian result.                              |
| Combat      | Movement, AI, attacks, hit resolution, statuses, stamina, companion state, equipment modifiers.                   |
| Progression | XP and capped levels; point allocation; skills, mastery, unlocks and respec.                                      |
| Recruitment | Eligible next specialist, rescue commit, monster instances, ranch capacity, jobs and reassignment.                       |
| Settlement  | Placement, tiers, services, income, repairs, interior transitions, resource nodes.                                |
| Raid        | Schedule, warning, waves, crystal/structure damage, guard posts, defender AI, win/loss.                           |
| Economy     | Inventory, item instances, shared storage, recipes, shop stock, upgrade and enchant transactions.                 |
| Journal     | Bestiary, monster collection, treasures and achievements; no completion score.                                    |
| Persistence | Three independent slots, schema migration, atomic saves and run recovery.                                         |

## Events and ownership

Emit domain events such as RoomCleared, VillagerRescued,
MonsterRecruited, GuardianDefeated, DayStarted, RaidResolved and
ItemCrafted. One authoritative service owns each resource or unlock;
consumers subscribe without awarding duplicate rewards. Combat and town
defence share the same attack/stat resolver.

Keep all numeric balancing and content definitions external to gameplay
logic. Stable IDs enable asset replacement, migration and test fixtures.
No network dependency for core simulation.

TECHNICAL SPECIFICATION / 21

# Save data & transaction integrity

| **Record**        | **Required fields (illustrative schema)**                                                                                        |
|-------------------|----------------------------------------------------------------------------------------------------------------------------------|
| SaveHeader        | slotId, schemaVersion, gameVersion, revision, lastSavedAt, entitlement metadata                                                  |
| Player            | level, XP, unspent points, attributes, skills, mastery, ultimate slots, equipment IDs                                            |
| Inventory / item  | container ID, stack counts; unique gear ID, definition, tier, rarity, affixes, upgrade, enchants                                 |
| Monster           | instance ID, species/evolution, colour, name, level/XP, attributes, bond, job, HP, assigned post                       |
| Town              | clock, layout, building ID/type/position/tier, damage, repair state, residents, shop stock, ranch and crystal                    |
| World progress    | region/difficulty wins, next specialist index, committed rescues, requests, collection IDs, achievements                         |
| Active expedition | region/mode, seed/RNG state, depth/graph, visited/cleared rooms, enemies, HP/stamina, provisional loot, roster, extraction flags |
| Active raid       | next due day, warning state, wave, enemies, damage, defender status, resolution ID                                               |

## Atomic operations

Use transaction IDs for rescue, loot settlement, crafting, building
movement, upgrade, guardian completion and raid rewards. Save before
acknowledging committed actions. Re-entering the game must never
duplicate rewards or reroll gear. Maintain a last-known-good save and
recover interrupted writes. Save slots must not share mutable state.

## Suggested defeat settlement

Keep permanent XP, equipment owned on entry and committed rescue
records. Apply resource retention to unbanked gathered materials using a
defined rounding policy; reset the active run once. Decide gold, newly
found gear and treasure policy before coding. Preserve pre-run inventory
and prevent penalty from touching home storage.

BALANCING FRAMEWORK / 22

# Initial tuning & open numeric values

These are prototype seeds, not approved balance. Keep in configuration
and tune with measured farming output and playtests. Avoid hard-coding
unapproved values.

| **Variable**        | **Prototype / evaluation**                                                                                                             |
|---------------------|----------------------------------------------------------------------------------------------------------------------------------------|
| Beginner route      | 8 levels; 10–20 minutes approved target; measure total combat, navigation and harvesting time.                                         |
| Rescue              | Guaranteed one rescue per region run until that region’s villagers are found; blacksmith at depth 3 of first run (proposed placement). |
| Difficulty          | Normal HP/damage 1.0/1.0; Hard 1.35/1.2; Nightmare 1.75/1.45. Rewards increase independently; test fairness.                           |
| Encounter budget    | Base 4–10 enemies; role weights grunt 1, ranged 2, brute 3, elite +2. Mini-boss and waves separately capped.                           |
| XP / skill points   | Example cumulative XP to next level = round(100 × level^1.35); test 100-level pace. Define total skill budget below total tree cost.   |
| Damage              | Proposed damage = attack × skill coefficient × element × modifiers × mitigation; use bounded defence reduction and minimum damage.     |
| Job change          | Reassignment cost: proposed gold scaling with creature level, or a crafted item. Must feel fair, not punishing.                        |
| Forge cost          | Example 20 wood + 15 stone + 8 copper ore; avoid requiring a resource not accessible before first forge.                               |
| Equipment / economy | Define tier and rarity tables, enchant caps, sale/salvage values, conversion ratios, shop stock, repair costs and daily income.        |

Measure clear times, death causes, resource yield per minute, first
forge time, gold inflow/outflow, raid crystal damage, inventory overflow
and frame time. Test with starting gear, high-level gear, each
weapon/companion role and different touch-control experience. No
requirement for online telemetry; local debug logs suffice.

CONTENT & ART PRODUCTION / 23

# Asset requirements and catalogue scope

| **Content**     | **Full-game requirement / production note**                                                                                                                                                                                   |
|-----------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Maps            | 10 main biome sets plus secret areas; handcrafted connected room templates, paths, collision, hazards, props and doors.                                                                                                       |
| Enemies         | 80–120 regional enemy entries (8–12 × 10), plus 10 main guardians, mini-bosses and elite variants. Unique art count may vary with approved reuse.                                                                             |
| Monsters        | Three starters (Flickit, Skimble, Knellum) plus recruitable species; evolutions, rare colour palettes, roles, attack/faint/special and walk animations; total species TBD.                                                    |
| Player / gear   | 9 weapons (3 melee, 3 ranged, 3 magic), each with its own farmer animation and special; nine slots; armour overlay sets for supported body types/directions; match existing character rig.                                    |
| Town            | 20 specialist exteriors and interiors, NPC sprites/portraits, 14 base defence structures plus advanced designs, crystal, ranch, decorations. Three functional tiers reuse building appearance.                                |
| Items / effects | Seven tiers, rarity visuals, materials, recipes, 10 guardian-inspired gear families, status indicators.                                                                                                                       |
| UI / journal    | Existing field-journal page-turn menu style; region map, inventory, gear, stats/skills, monster/ranch, crafting, build, journal, raid warnings, 3 save slots, demo entitlement. Every screen works in portrait and landscape. |
| Audio           | Regional ambience/music, combat telegraphs, hit/harvest feedback, UI, guardian intros and raid alarm; licensed or original.                                                                                                   |

## Art integration gate

Use the supplied itch.io packs and canonical 16-pixel world art
direction, crisp pixel clusters and consistent perspective; tilemaps
built from real assets rather than generated full backgrounds. Catalogue
sprite sizes, pivots, animation frames, collision and source/licence. Do
not assume ownership or commercial-use rights without checking the
original licences. Existing asset ZIPs and current code are not
inventoried here.

DEVELOPMENT ROADMAP / 24

# Milestones 0–4: playable foundation

Sequence by dependencies, not a calendar promise. Each milestone must be
playable, testable and saved before the next expands scope.

| **Milestone**               | **Work and exit criteria**                                                                                                                                                                                                                                                           |
|-----------------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| 0\. Audit & baseline        | Inspect repository, engine, assets/licences, current farm/save/controls. Freeze farming regression fixtures; document integration adapters. Exit: current farm works unchanged and builds reproducibly.                                                                              |
| 1\. Expedition engine       | One Rootwood biome; hybrid graph, tile templates, collision, room objectives, random resources, clear locks, branching, extraction, seed persistence. Exit: all generated routes reachable; no harvesting before clear; no room respawns.                                            |
| 2\. Combat vertical slice   | Manual aim, movement, stamina dodge/sprint, simple four-button layout with hold-to-block, hotbar, enemy telegraphs, 4–10 enemies, starter companion AI and 3-slot roster. Exit: reliable mobile controls in portrait and landscape; companion faint/swap; full first guardian fight. |
| 3\. Persistent loop & forge | Guided opening and starter choice; run outcomes and defeat settlement; first blacksmith rescue; instant free forge placement and recipe; shared storage; XP/gear retention. Exit: rescue → build → craft → next run; repeat after defeat and reload without duplicate rewards.       |
| 4\. Progression & gear      | Character XP/attributes, skill trees and mastery framework; equipment affixes, upgrades and enchants; journal discovery. Exit: permanent stats persist, point budgets and item transactions validated.                                                                               |

## Vertical slice definition

Milestones 0–3 are the first deliverable: an existing farm, eight-level
proposed Rootwood route, one guardian, three starter roles, blacksmith
rescue and working forge. Use a small subset of content while building
extensible systems. Do not fabricate missing sprites or claim the full
feature set is ready.

DEVELOPMENT ROADMAP / 25

# Milestones 5–9: content and release

| **Milestone**          | **Work and exit criteria**                                                                                                                                                                                                                                                                                  |
|------------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| 5\. Monsters & ranch   | Rescue/cleansing, individual stats, jobs with paid reassignment, ranch expansion, breeding, evolution, bonding, automatic ability unlocks and training. Exit: duplicate species, rare colours and jobs persist; reassignment charges correctly; no fatigue.                                                 |
| 6\. Settlement & raids | Fixed specialist sequence, interiors, tiered services, requests, production, income; crystal, warning, guard posts, automatic defences and repairs. Exit: raids start only after first guardian; night timing, loss/recovery and protected crops verified.                                                  |
| 7\. Regional expansion | Add remaining nine regions, shared content pipeline, enemy roster, mini-bosses, guardians, hazards/puzzles, secret regions, Normal/Hard/Nightmare and equipment tiers. Exit: all main regions reachable in order; harder mode modifies only enemy HP/damage; prior regions remain useful.                   |
| 8\. Endgame & polish   | Endless checkpoints, boss rush, guardian sets and phases, villain reveal and ending, 20 villagers, 100 achievements, collections and balance. Exit: all ten guardians in rush, endless unlock after final guardian; no new caps, timed content or leaderboard.                                              |
| 9\. Release readiness  | Three offline save slots, demo gate and one-time purchase integration, touch UI in portrait and landscape, performance, accessibility/readability, migrations and licence audit. Exit: device playtests, offline persistence, no save corruption, farming regression suite and full progression smoke test. |

## Cross-system acceptance tests

Generate at least 1,000 candidate maps per region in automated
validation; test route and rescue reachability. Test run
death/extraction/reload at every transaction boundary. Test raids with
blocked paths, unattended defenders, damaged services and pending
expeditions. Verify no offline time accrual; fixed recruitment order;
exactly one villager per region run until that region’s villagers are
found; gear and resource retention; no duplicate rewards.

Release only after testing on target mobile devices, with measured
performance budgets and supported platforms defined after code audit. No
deadlines or cost estimate assumed.

GOVERNANCE / 26

# Decision register & research references

| **Topic**              | **Resolution / outstanding decision**                                                                                                                                                                                                                                                                                                                                                                                  |
|------------------------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Earlier drafts         | v1.1 owner review (3 Dec): Root Blessings dropped; nine weapons; guaranteed rescues; paid job reassignment; simple four-button controls; one ultimate; villain revealed at the end; phases for later guardians; Flickit/Skimble/Knellum starters; guided opening; portrait and landscape; creature name TBD. Earlier: multi-room levels, 3-companion roster, fixed NPC order, 3 building tiers, full land, 10 regions. |
| Farming vs new systems | Existing farm retained. Specialist automated production is separate from manually loaded individual machines; no conveyor systems.                                                                                                                                                                                                                                                                                     |
| Rescues / defeat       | One guaranteed villager per region run vs unlimited rare monster recruitment. Confirm exact loot retention and capacity overflow.                                                                                                                                                                                                                                                                                      |
| Progression            | Seven tiers across ten regions; region names/depths/gates proposed. Exact element chart, monster count, skills, XP, loot and enchant caps TBD.                                                                                                                                                                                                                                                                         |
| Raid / endgame         | Crystal loss rule, repairs, defender cap, advanced towers, raid timing edge cases, boss-rush unlock/healing and endless checkpoint banking TBD.                                                                                                                                                                                                                                                                        |
| Release                | Demo endpoint, price, platform, engine, save migrations, supported devices and asset licences TBD.                                                                                                                                                                                                                                                                                                                     |

## Previously reviewed reference material

Node Roguelike — room connectivity and procedural layouts:
https://github.com/tlhunter/node-roguelike  
Red Blob Games — room generation experiments:
https://www.redblobgames.com/x/2126-roguelike-dev/  
Hades — repeatable runs:
https://store.steampowered.com/app/1145360/Hades/  
Cult of the Lamb — settlement and expedition interplay:
https://www.devolverdigital.com/games/cult-of-the-lamb  
Moonlighter — dungeon loot and town economy:
https://store.steampowered.com/app/606150/Moonlighter/

Reference links carried forward from the earlier design draft; not a new
research or licence audit. This master document consolidates approved
design responses and clearly marked implementation proposals. Any change
to an approved rule requires owner approval.
