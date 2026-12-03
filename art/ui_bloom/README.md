# Beneath the Bloom UI kit

The master UI art (the developer's six sheets, 3 Dec 2026): forest-green leather, parchment, brass, botanical ornament, slate outlines.

- `source/` holds the six sheets as supplied: journal, controls, nav_icons, badges, stat_icons, action_icons.
- `tools/art/cut_bloom_ui.py` cuts them into the named pieces in this folder, one game pixel per art pixel, and writes `pieces.json` (size and nine-slice margin of each) and `_preview.png`.
- `tools/build/bloom_ui.py` puts them in the game as `bl_<name>`, and under the older journal, slot and panel keys.

Naming: `nav_<chapter>` with `_sel`, `_dn`, `_off` states; `el_<element>` and `role_<role>` badges; `st_<stat>`; `act_<action>`; `btn`/`btn_go`/`pill` with `_sel`, `_dn`, `_off`; `slot_<state or rarity>`; `rib_<colour>` and `_on`; `panel_*` nine-slices.
Pieces are always drawn at whole-number scales. Text, numbers and bar amounts are drawn by the game, never baked into art.

Not used yet (no matching feature in the game): settlement and skills nav icons, block/parry/special/swap/auto/target/extract action icons, the healer/stealth/support roles and the gale/spark/light/frost elements, book covers and page-flip frames.
