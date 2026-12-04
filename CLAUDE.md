# Working on Beneath the Bloom

## Art: read the Art Bible first (every time)
Before any art work (prompts, cutting, cleaning, recolouring, importing or replacing any sprite, tile, icon, UI or portrait) read `art/ART_BIBLE.md` and follow it, including its acceptance steps (section 7). Anything that breaks it does not ship; say so instead.
- Style reference: LimeZu **Modern Farm v1.3** at native 16×16. Palette: `art/fablemon_sampled_palette.gpl`.
- New itch.io packs are recoloured to the palette (outline #3A3A50) and checked side by side with the farmer before use.
- Licensed packs that may not be shared as files (LimeZu, Kenmi, Minifolks, ASSET v1.0) **must never be committed**: this repo is public. Keep them in `art_private/` (git-ignored). Credit every author in README and in the game.

## Design
- `design/Master_Game_Design_v1.1.docx` is the source of truth; `design/Physical_Level_Design_v1.0.docx` covers expedition rooms (v1.1 wins where they differ: no Root Blessings, villager rescues are guaranteed).

- `design/Skill_Tree_Design_v1.0.docx` covers the six skill trees. Nodes live as data in `SK_TREES` (src/game.js); a node with `fx: null` waits on a mechanic the game doesn't have yet and can't take points. Give it an fx name and read it with `sk('name')` when that mechanic is built.

- Expedition rooms: the route is planned at the Rootgate (`rwGraph` in src/expedition.js) and rooms are built from templates in `src/rooms.js` (plain data; the format is described at the top of that file). After changing either, serve `docs/` and run `python3 tools/test/expedition_test.py`.
- `design/Rootwood_Fablemon_v1.0.docx` covers the ten rescuable Fablemon (`RW_LINES`, `RW_CREATURES`, `monGrant` in src/game.js; `freeCreature` in src/expedition.js). Their own art isn't drawn yet: each uses a stand-in sheet (`art:` in its species record) and is marked `standin`. `design/Procedural_Expeditions_v1.0.docx` covers the expedition engine.

## Standing rules from the developer
- Ask before balance changes. Old saves must never break (add new save fields; never rename or remove old ones).
- Everything must work the same in portrait and landscape; it's played mostly on phones.
- One font everywhere (Lora / "Fable").
- Fighting is real time.
- Build with `python3 tools/build/build.py`, test in a browser, then push to main when done.
