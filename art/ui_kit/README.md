# Inventory UI kit (the user's ChatGPT art, 1 Dec 2026)

- `inventory_kit.png`: 288×240 native, every piece at the box given in `pieces.json`. 9-slice pieces: panel (16 px corners), tray (8 px), plaque and gold bar (4 px ends).
- `satchel_open.png`: the satchel opening in 6 frames of 60×60 (closed → open), bottom-aligned, snapped to native pixels (block 7.5) with its own 16 browns and golds.

The game builds the backpack screen from these in `demo/game.js` (`openBag`).

## Menu kit (1 Dec 2026)
- `menu_kit.png` + `menu_pieces.json`: the cream-and-timber kit for the You, Fablemon and Crafting menus and every pop-up. Drawn at native size by `tools/art/make_menu_kit.py` from the sampled palette (Art Bible s.4: slate outline, wood/cream surfaces, green/amber accents), following the layouts of the user's ChatGPT menu mockups. 9-slice pieces: panel (6 px), inset (3 px), buttons (5 px), plaque (6 px).
- `top_icons.png`: the top-right buttons (you, your Fablemon, crafting, settings), 50×50 each, from the user's ChatGPT icon set snapped to its pixel grid (block about 7.4) with its own colours.

## Field journal (2 Dec 2026)
- `journal_kit.png` + `journal_pieces.json`: the journal menu from the user's "Beneath the Bloom" field journal mockup, redrawn at the game's UI pixel size by `tools/art/make_journal_kit.py`: leather cover (9-slice 10, stitching tiles with `round`), brass corners, left/right pages (9-slice 8), spine, straps, brass charm, ribbon bookmarks (normal and open) with 9×9 icons, slots, text box, diamonds, fern corners.
- `top_icons.png` now also holds the journal button (last cell).
