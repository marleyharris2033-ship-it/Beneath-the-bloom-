# Working on Beneath the Bloom

## Art: read the Art Bible first (every time)
Before any art work (prompts, cutting, cleaning, recolouring, importing or replacing any sprite, tile, icon, UI or portrait) read `art/ART_BIBLE.md` and follow it, including its acceptance steps (section 7). Anything that breaks it does not ship; say so instead.
- Style reference: LimeZu **Modern Farm v1.3** at native 16×16. Palette: `art/fablemon_sampled_palette.gpl`.
- New itch.io packs are recoloured to the palette (outline #3A3A50) and checked side by side with the farmer before use.
- Licensed packs that may not be shared as files (LimeZu, Kenmi, Minifolks, ASSET v1.0) **must never be committed**: this repo is public. Keep them in `art_private/` (git-ignored). Credit every author in README and in the game.
- **Pixelising Fablemon art (the recipe the developer approved, 4 Dec 2026).** ChatGPT draws; these tools reduce. Don't invent side or back views or animate from one picture.
  - Portraits (96×96, from a concept picture in `art/fablemon/source/portraits/`): `python3 tools/art/cut_rootwood_portraits.py`. It averages each block (keeps thin face lines), cuts the palette, makes near-black the slate outline. Check the eyes afterwards; fix colours by hand in `TOUCH`.
  - Map sprites (from an 8×8 ChatGPT animation sheet in `art/fablemon/source/sheets/<name>.png`; two rows per direction in the order front, left, right, back: idle 4 + walk 4, then attack 4 + faint 4): `python3 tools/art/cut_rootwood_sheets.py <name>`. Reduces the whole sheet at once to 40 px cells (feet on y=37), finds each eye in the full-size picture (a bright glint walled in by dark, or else a compact dark dot low on the face) and keeps it as one white pixel over a dark one, the same number in the same place on every frame of a direction (2 from the front, 1 from the side; override in `EYES`). If a colour goes muddy, raise that creature's count in `NCOL`. Check each row faces the way it should: ChatGPT sometimes draws a row the wrong way round or repeats a side view for the back; point those cells at good ones in `SWAP` (mirrored if need be). Each direction's eyes are held at their usual place across its frames, loose droplets and thrown things are dropped, and a crest that pokes over the grid line is kept whole. A creature drawn small in its frame gets a bigger cell (`CELLS` in the tool and `RW_CELL` in src/game.js must match), and where the finder puts eyes in the wrong place (slanted eyes under a brow, green eyes, small soft pictures) give each eye's spot once in `EYE_SRC` (its middle in the first idle frame of each direction, in source pixels); the tool then follows that eye by sight through every frame. Always compare source, old and new heads at high zoom before shipping eyes. A very dark creature needs a lower outline cut-off (`DARK`) or its body goes slate; breath and sparks stuck to the mouth are effects: drop them (`LOOSE`) or point that frame at a clean one (`SWAP`); a sleepy eye with no white uses the `lid` shape. A coloured eye (yellow iris, dark pupil, white glint) uses the `iris` shape; a bolt stuck to the ground under a creature is rubbed out per frame (`BOLT`). Then `build.py` picks up `art/fablemon/<name>_sheet.png` by itself.
  - Always view the result at game size beside the farmer before shipping, and check the build printed "demo rebuilt".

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
