BENEATH THE BLOOM | Interface assets
65 individual RGBA PNG files in png/. The same 65 sprites are packed in bloom.png.
Choose the individual files or the Phaser atlas. The artwork contains no baked-in labels.
For the offline game, include PNGs via the existing build asset dictionary and keep names unique.

Phaser 3 example when serving this folder:
preload() { this.load.atlas('bloomUI','bloom.png','bloom.json'); }
create() { this.add.image(100,100,'bloomUI','icon_craft').setScale(2); }

Draw at integer coordinates with nearest-neighbour filtering. For HTML set image-rendering: pixelated.
slices.json gives the fixed inset in source pixels on EACH edge for nine-slicing.
Use panel_* for filled windows or border_* for a transparent centre. Keep contents 10px inside.
Button and tab suffixes: normal, pressed, selected, disabled. Use dark ink on pale surfaces and
cream on deep green. Move label down 1 native pixel on press. Block input when disabled.
Place a live text label over title_plaque. Layer item art in the centre of slot_* at up to 20x20.
Draw meter_empty at (x,y), then draw fill_hp, fill_energy, fill_companion or fill_xp at (x+4,y+4).
Crop fill width to round(72 * clamped fraction), height 6. Keep each value and label dynamic.
Layer a tool on action_* and centre stick_thumb on stick_base. Apply joystick opacity at runtime.
icon_farm, icon_camp, icon_rootgate, icon_smithy and icon_pin are separate map markers.
Icons are 32x32. Glyphs are 16x16. Maintain touch areas of at least 44 CSS pixels.
