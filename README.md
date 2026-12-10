# Beneath the Bloom

A cosy farm, town and expedition game. You restore your family's farm in a hidden valley, build a town for the people you rescue, and step through the Rootgate (an ancient tree) into lands that are different every time you visit.

**Play:** `docs/index.html` (one file, works offline). Once GitHub Pages is turned on for `/docs`, it's at https://marleyharris2033-ship-it.github.io/Beneath-the-bloom-/

## What's in the game so far
- **The opening valley** (144 × 112 tiles): the farmstead, crops, animals, machines, cooking and crafting; the town ground; wild Fablemon; the Rootgate in its ancient site; particles, light and weather.
- **Hollis**, the old keeper of the Rootgate, who walks you through the opening and gives you your starter (Flickit, Knellum or Skimble).
- **Real-time fighting:** nine weapons, armour you can see, your Fablemon fighting beside you by role.
- **Rootwood, the first expedition:** eight depths of forest built from room templates. Rooms seal while you fight; branching exits, shrines, extraction stones, Bram the blacksmith's rescue, and a guardian at the bottom.

## Folders
| Folder | What it is |
|---|---|
| `src/` | The game's code: `game.js` (farm, valley, fighting, menus), `valley.js` (the valley's look), `expedition.js` (Rootwood), `template.html`, Phaser and the Lora font |
| `art/` | Art we own or may share: the Art Bible and palette, the UI kit (`art/ui_bloom`), Fablemon sheets, the farmer's gear, UI kit, title screen, the ancient site and recoloured Pixel Crawler scenery |
| `tools/build/` | `build.py` builds `docs/index.html`; `build_full.py` rebuilds every picture from scratch (needs the private packs) |
| `tools/art/` | Recolouring and character tools |
| `design/` | Master Game Design v1.1, Physical Level Design v1.0 and UI Design Specification v1.0 |
| `docs/` | The playable game |
| `prototypes/` | Early one-off prototypes (Hollow expedition) |

## Building
`python3 tools/build/build.py` puts the current code into `docs/index.html`, keeping every picture already in it and refreshing the valley and Rootwood scenery. Needs Python 3 and Pillow.

Some packs are licensed for use in the game but **not for sharing as files**, so they are never committed. Keep them in `art_private/` (ignored by git): LimeZu Modern Farm, Character Generator, Modern Interiors (townsfolk and the child in the opening dream) and Serene Village (the dream's village), Kenmi's Cute Fantasy Characters, the Minifolks animals, the ASSET v1.0 slimes and the 16×16 item icon pack (tool icons). Without them the build still works; it reuses the pictures already in the game.

## Credits
- Engine: [Phaser](https://phaser.io) (MIT). Font: Lora.
- Farm, characters, generator art and the dream's townsfolk (Modern Farm, Modern Interiors) and the village in the opening dream (Serene Village - revamped): LimeZu (limezu.itch.io).
- Forest, plants, rocks and trees: Pixel Crawler by Anokolisa (anokolisa.itch.io), recoloured to the Art Bible palette.
- Goblins, orcs and knights: Cute Fantasy Characters by Kenmi (kenmi-art.itch.io).
- Forest animals: Minifolks by LYASeeK. Slimes: ASSET v1.0 monster pack.
- Swamp monsters (Mire Fly, Bogeye, Spineshell Snapper, Bog Hydra): Swamp Monsters pack by Ranitaya Studio (ranitayastudio.itch.io).
- Tool, weapon and armour icons (the starting tools and the copper, iron and gold tools, weapons and armour): a free 16×16 item icon pack ("items.zip"), recoloured to the Art Bible palette. Author and store page still to be added here.
- Found weapons, the six newer weapon kinds and the hidden tiers' weapon icons: 16x16 Weapon RPG Icons by Shade (https://merchant-shade.itch.io/free-16x16-weapon-rpg-icons, CC0), recoloured to the palette.
- Guardian armour icons: Armor and Accessory pack by IvoryRed (https://ivoryred.itch.io/ivoryreds-free-armor-and-accessory-pack, CC BY 4.0).
- Kept for later regions (not in the game yet): Weapons Asset 16x16 by DantePixels (credit @pixelahead when used) and Free Pixel Gear by Henry Software (CC0).
- Other art made with ChatGPT image generation and edited for the game; code written with Claude.
