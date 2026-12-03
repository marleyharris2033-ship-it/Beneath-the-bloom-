# Fablemon: Wild Roots — Art Bible v1.1

> **This is the rulebook for every piece of art in the game.** Read it before making, requesting, cutting, cleaning or importing any art, and check every new asset against it before it goes in. Anything that breaks it does not ship. (v1.0 was drafted on 30 Nov 2026; v1.1 adds the changes for real-time battles, phone readability and the confirmed engine settings, marked **[v1.1]**.)

**Canonical reference:** LimeZu, Modern Farm v1.3 (user-supplied archive) and the included Farmer_Generator_Pieces. This direction supersedes the previous high-detail painted aesthetic. Internal production guide, 30 November 2026.

## 1. Visual identity
Compact, colourful, handcrafted-looking low-resolution pixel art. Build with deliberate square pixels, readable silhouettes, discrete colour ramps and an elevated front-facing orthographic RPG camera. The environment is cheerful and earthy, with green grass, golden soil, blue-green water, terracotta roofs, honey-brown timber and slate-blue shadows. Fantasy comes from shapes, elemental motifs and materials, not rendering complexity.

Observed in the reference: the farmhouse and barn have prominent roofs, visible front façades, vertical walls and horizontal bases. Rounded props expose their upper surfaces. Animals use small eyes, short legs and clear anatomy. Characters have large rounded heads, compact torsos and short limbs. Terrain uses irregular pixel edges and restrained texture, not realistic noise. Most illustrated objects use dark cool outlines; seamless terrain does not need a dark border. Light is suggested by upper surfaces and selective highlights, not a fixed dramatic spotlight. Local shading is material-dependent.

## 2. Pixel and export standards
- Draw world artwork on the 16×16 native terrain grid. The supplied 32×32 terrain, crop and prop/building sheets were verified as exact nearest-neighbour 2× enlargements of their 16×16 versions. 48×48 versions also exist; do not assume every sheet is identical without checking.
- If the game uses 32px tiles, export 2× with nearest-neighbour. If it uses 48px tiles, export 3×. Do not mix native pixel densities within a view. Confirm the engine's actual configuration before replacing assets.
- PNG RGBA; hard edges, transparent background. Use no anti-aliasing, filtering, JPEG, subpixel movement baked into sprites, texture noise or smooth gradients. Some original props contain small shadows: match the relevant reference; keep new ground shadows on a separate layer when feasible.
- Align every animation to a fixed cell and common ground/feet anchor. Keep untrimmed frames; record frame size, order, duration and pivot in metadata. Do not stretch a sprite to fit a cell.
- Magenta is acceptable only as a temporary generation background if alpha is unavailable. Remove it fully before import; no pink fringe.
- Test at native size and integer zoom. A large generated picture that resembles pixel art is not a finished asset; redraw, palette clean-up and alignment may be required.

## 3. Reference colour ramps
The following are sampled exact RGB values from representative native PNGs. They are a curated working subset, not the creator's official full palette. See `fablemon_sampled_palette.gpl` for a paint-editor palette.

| Material | Dark → light (selected colours) |
|---|---|
| Common outline / slate | #3A3A50, #46465E, #565972, #6C6E85, #7D7F99, #8B8BAB, #9DA3B7 |
| Pale fur | #8B8BAB, #B2AECB, #C6BDD5, #D8D0E0, #EBE4F2, #F8F8F8 |
| Grass | #37854E, #479757, #53A65D |
| Leaf | #1A5249, #17704B, #268B49, #49A92F, #64B63B, #9BC246 |
| Water | #34555D, #3A93B0, #3CA3B2, #5BC9D2 |
| Soil / sand | #6B4B30, #7B5B3A, #AA8F5A, #CA8854, #E6AE55, #E8BB5B |
| Timber | #5C4A44, #6B5052, #A85F46, #B5754D, #C18452, #DAA463, #E0B870 |
| Stone | #5E5051, #716467, #978072, #B69C85, #C3AC90 |
| Terracotta | #6B383B, #7D3846, #943C3F, #A14F44, #AB4A36 |
| Skin example | #AA5E56, #B57972, #BF8B78, #C49D85 |
| Accent examples | #CB2A2A, #941366, #F2B22B, #F8D239 |

Use approximately 3–5 shades per material as a starting point, with more where justified by large structures. The sampled sprinkler has 7 opaque colours; crate 16; farmhouse 43. Do not force all assets into a universal colour count or eliminate existing skin-tone variations. Add new elemental ramps only when the reference cannot express the design; keep a shared project palette and log changes.

## 4. Asset-specific standards

| Category | Native authoring proposal / observed reference |
|---|---|
| Terrain | 16×16 tiles; seamless centres, edges, inner and outer corners; check 3×3 or larger repeated layouts. |
| Props | Typical 16×16, 16×32, 32×32 or 48×48 canvases as needed. Reference sprinkler 16×16, crate and well 32×32, scarecrow 48×48. |
| Buildings | Multiples of 16; reference farmhouse and small barn canvases 128×160. Preserve front door, roof projection and ground footprint across upgrade stages. Dimensions are canvas sizes, not collision footprints. |
| Crops | Start with supplied crop sheets and growth states. Example ripe berry canvas 16×32. Preserve planted anchor across growth stages. |
| NPC/player | Use actual generator layers: bodies, eyes, hairstyles, outfits and accessories. Body_1 native sheet is 1792×352, with 32×32 frame cells (56 columns × 11 rows); first four frames are side/right, back, side/left, front. Sample bare body is 22px tall. Keep identical sheet dimensions and anchors for all layers. |
| Animal/Fablemon overworld | Proposed 32×32 cell for small/medium creatures; 48×48 or 64×64 for larger designs if engine and collision support them. Compare against animal sprites and the 22px character, not against a giant concept image. |
| Fablemon battle **[v1.1]** | Battles are **real-time and happen on the map**, so there are no separate front/back battle pictures. Each Fablemon's overworld sheet carries its battle animations as extra rows: **attack** (4 frames per direction), **hit** (2 frames) and **faint** (4 frames, front only), on the same cell size and feet anchor as the walk. An optional 64×64 still (front view) may be made for the Journal and menus, drawn in the same pixel style. |
| Items / skills / type icons | Use native 16×16 for small inventory icons; optional independently drawn 24×24 and 32×32 variants. The pack explicitly says its 24/32 icons are handmade, not upscaled. |
| UI / portraits | Original pixel UI: restrained slate outline, wood/cream surfaces, green/amber accents; 9-slice frames, simple state changes, pixel-aligned text. Portraits can use more pixels but must retain discrete ramps, facial design and clean pixel edges. This UI is a proposed extension, not an observed interface in the supplied farm pack. |
| Effects | Clustered pixels, short readable animations, limited palettes, minimal translucent effects. Keep effects separate from base creature sprite. |

## 4b. Phone readability **[v1.1]**
The game is played mostly on phones, in fights that happen in real time. Every Fablemon, NPC and interactable must:
- be recognisable at its **real in-game size** on a phone screen (test at the game's actual zoom, not enlarged), including mid-fight with effects drawn over it;
- have a silhouette that stays distinct from the other creatures it can share a screen with, and from the ground it stands on;
- show its type at a glance through one clear elemental motif (leaves, flame, wave, etc.) rather than small details;
- keep attack and hit frames readable without colour alone (shape or movement must change too).
If an asset only reads well enlarged, it fails.

## 5. Character animation and creature continuity
The included generator guide shows static directional poses, idle, walk, harvest, dig, watering, chopping and fishing phases (throw, idle, pull, caught). Preserve the generator's actual frame layout rather than inventing a new 4×4 grid for modular humans. The reference guide lays out actions in rows and directions in horizontal groups; verify exact import indices against the actual exported sheet, especially for tools.

For custom Fablemon, use a 4-direction sheet in a fixed row order: walk down, walk left, walk right, walk up (4 frames each), then **[v1.1]** attack down/left/right/up (4 frames each), hit (2 frames), faint (4 frames). Equal cells, one feet anchor for every frame. First approve the front and side silhouette, then back, then animate. Each frame retains anatomy, colour, feet anchor and proportions. Store metadata. For evolution lines, approve the complete line first: preserve eye shape, face structure, markings, elemental motif, recurring anatomy and colour family. Change scale, stance, silhouette and features deliberately. Build Fabled variants by controlled palette substitution, not unrelated redraws.

## 6. Master prompt — copy for every new asset
Create an original game-ready asset for Fablemon: Wild Roots using the attached LimeZu Modern Farm v1.3 reference as the canonical visual standard. Match the reference's native 16px world tile density, crisp square pixel clusters, dark desaturated indigo outline (#3A3A50 where appropriate), compact forms, discrete material colour ramps and elevated front-facing orthographic RPG perspective. Match the reference's level of detail, scale and lighting; use broad colour clusters and selective highlights. The subject must look like it belongs beside the supplied farmhouse, farmer, crops and animals in the same game.

ASSET: [name and function]
GAME CONTEXT [v1.1]: a cosy creature-collecting farm game played on phones; Fablemon fight in real time on the map, so the creature must read clearly at its true small size.
CATEGORY: [terrain / building / NPC / creature / item / UI / effect]
REFERENCE: [exact attached source image and approved preceding asset, if applicable]
NATIVE CANVAS: [width × height px]
FOOTPRINT / ANCHOR: [tile footprint, pivot, baseline]
VIEWS / STATES: [front/back/side, upgrade states or animation frames]
LAYOUT: [rows, columns, frame order, padding]
PALETTE: [approved colour ramps and any justified new accents]
DESIGN: [subject silhouette, materials, key features and features to preserve]
OUTPUT: transparent PNG, integer pixel grid, no text, no labels, no ornamental frame unless requested. Keep each asset or frame isolated and fully within its cell. If the system cannot output native pixel dimensions, use a precise integer-grid preview and reconstruct the final PNG at native resolution.

Avoid: painterly rendering, soft or blurred edges, gradients, semi-realistic proportions, glossy 3D, isometric diamonds, excessive detail, random colours, oversized eyes or inconsistent eyes, changing anatomy between frames, mixed pixel sizes, heavy glows, cinematic lighting, noisy texture, labels and decorative background. Do not use older Fablemon artwork as a style reference; use it only for character identity or design continuity where needed.

## 7. Production workflow / acceptance gate
1. Select the exact reference file(s) from the original archive. Inspect at native scale, then integer zoom.
2. Define dimensions, footprint, pivot, colour ramps and asset-specific design. Use the blank request template.
3. Create one representative still first. Compare beside the existing farmer, grass and nearby props. Approve before variants or animations.
4. Redraw / clean up on the actual pixel grid; check alpha, palette, silhouette, and frame anchors. Generate further frames from the approved master rather than independent prompts.
5. Test in a single reference scene, at actual game zoom, both in daylight and in any engine lighting; check collision, sorting, clipping and UI legibility.
6. Reject anything that appears from a different game, even if attractive in isolation. Save approved masters and metadata in version control. Do not batch-generate the entire creature catalogue until the pilot evolution line passes.

**Mandatory [v1.1]:** no art goes into the game without passing steps 1–6. Claude must read this file at the start of any art task and check each asset against it before importing.

Suggested migration order: lock the farm terrain and character scale; produce one playable Smallroot farm scene; redesign one three-stage starter line (overworld + battle); standardise UI and battle screens; migrate NPCs and the remaining creature lines; then expand environments and special assets.

## 8. Sources and scope
Inspected `Modern_Farm_v1.3.zip`: 16x16 terrain, props/buildings, crop, tree and icon sheets; representative farmer, body and animal sprites; generator animation guide; license. The separate `Farmer Generator Setup.exe` is a Windows Inno Setup executable; it was identified but not run. Generator layer PNGs in the ZIP were directly inspected instead. **[v1.1] Engine confirmed:** the game runs on Phaser 3 with a 16-pixel tile (`T = 16` in `src/game.js`) and whole-number camera zoom, so the 16×16 sheets are used at native size with nearest-neighbour scaling. Fablemon-specific sizes above should still be checked in the test scene.

The included Modern Farm licence allows editing and using the assets in commercial and non-commercial projects, but prohibits redistribution or resale of the assets, including edited resale. Credit is appreciated: LimeZu (limezu.itch.io). Keep purchased source art private; this template contains only a written guide and sampled colour values, not copied sprite sheets. **[v1.1] The GitHub repository is public, so the Modern Farm files are never committed as source sheets.** Keep the pack outside the repo (`art_private/` is git-ignored) and only build the cut, in-game pieces into the game; add the LimeZu credit to the game's credits.
