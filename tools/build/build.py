"""Rebuild docs/demo/index.html without the private LimeZu pack.

Takes every picture already built into docs/demo/index.html, adds the valley art (valley_assets.py),
and puts in the current demo/template.html, demo/game.js and demo/valley.js. Use this when art_private/
isn't on the machine and only code or the valley art changed; use build_demo.py for a full rebuild.
"""
import base64, io, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from valley_assets import valley_assets, ROOT
from rootwood_assets import rootwood_assets
from bloom_ui import bloom_ui_assets

OUT = os.path.join(ROOT, 'docs', 'index.html')
built = open(OUT, encoding='utf-8').read()
i = built.index('<script>const ASSETS = ') + len('<script>const ASSETS = '); j = built.index(';</script>', i)
A = json.loads(built[i:j])

from PIL import Image as _Img
def _pal(im):   # a picture of at most 256 colours with hard edges (alpha 0 or 255) is saved as a palette PNG: the same pixels, a third of the size
    import numpy as np
    if im.mode != 'RGBA': return im
    a = np.asarray(im); al = a[..., 3]
    if ((al != 0) & (al != 255)).any(): return im
    a = a.copy(); a[al == 0] = 0; flat = a.reshape(-1, 4).view(np.uint32).ravel(); cols, idx = np.unique(flat, return_inverse=True)
    if len(cols) > 256:   # a few thousand near-identical shades (the softened Bloombeast outlines): 255 colours, kept only if no pixel moves by more than 4
        if len(cols) > 8192: return im
        q = im.convert('RGB').quantize(255, method=_Img.Quantize.MAXCOVERAGE, dither=_Img.Dither.NONE)
        if np.abs(np.asarray(q.convert('RGB')).astype(int) - a[..., :3].astype(int)).max(-1)[al == 255].max() > 4: return im
        qi = np.asarray(q).copy(); qi[al == 0] = 255; p = _Img.fromarray(qi, 'P'); pal = q.getpalette()[:765]; p.putpalette(pal + [0, 0, 0])
        p.info['transparency'] = bytes([255] * 255 + [0]); return p
    c4 = cols.view(np.uint8).reshape(-1, 4); p = _Img.fromarray(idx.reshape(al.shape).astype(np.uint8), 'P'); p.putpalette(c4[:, :3].ravel().tolist())
    p.info['transparency'] = bytes(c4[:, 3].tolist()); return p
def uri(im):
    b = io.BytesIO(); q = _pal(im); q.save(b, 'PNG', optimize=True, **({'transparency': q.info['transparency']} if q is not im else {})); return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
A.update(valley_assets(uri))
A.update(rootwood_assets(uri))   # without art_private this only refreshes the scenery; the enemies already in the build stay
A.update(bloom_ui_assets(uri, A))   # the green-leather field journal UI kit (art/ui_bloom)
# the starters' sheets are the repo's own art (art/fablemon), so they refresh here too (recut 4 Dec 2026)
from PIL import Image as _I
for n in ('flickit', 'knellum', 'skimble'):
    sh = _I.open(os.path.join(ROOT, 'art', 'fablemon', n + '_sheet.png')).convert('RGBA'); A['mon_' + n] = uri(sh)
    c = sh.width // 4; f = sh.crop((c, 0, 2 * c, c)); f = f.crop(f.getbbox()); A['pv_' + n] = uri(f.resize((f.width * 2, f.height * 2), _I.NEAREST))
# the Rootwood Fablemon whose animation sheets have arrived (cut by tools/art/cut_rootwood_sheets.py), 40 px cells
# and their level 20 forms (8 Dec 2026, 48 px cells: RW_CELL in src/game.js)
for n in ('cragbadger', 'acorrel', 'brookdart', 'fernhart', 'sootander', 'joltpick', 'timberusk', 'duskowl', 'whisperlynx', 'quartzstag',
          'flintburrow', 'oakwhisk', 'riverlance', 'briarhart', 'cindermander', 'voltdrum', 'barkboar', 'gloamwing', 'mistpounce', 'geodestag',
          'lilyshell', 'croakle', 'snapjaw', 'eelspark', 'glimmerfly', 'skimwing', 'murkheron', 'bogwhisk',   # and the Sunken Hollows eight (10 Dec 2026, 40 px)
          # grown forms from Bloom_Artwork.zip (14 Dec 2026): level 20 at 48 px, level 40 at 56 (GROWN and RW_CELL in src/game.js)
          'flarekit', 'boughbell', 'rillter', 'lotushell', 'ridgejaw', 'reedwhisk', 'dusquill', 'lamplume',
          'pyrevixen', 'elderchime', 'crestide', 'reefbloom', 'cragjaw', 'fencrest', 'nightplume', 'beaconmoth', 'canopyrr', 'ironroot', 'torrentwing', 'thunderknock', 'elderhart'):
    f = os.path.join(ROOT, 'art', 'fablemon', n + '_sheet.png')
    if os.path.exists(f): A['mon_' + n] = uri(_I.open(f).convert('RGBA'))
    else: A.pop('mon_' + n, None)   # no sheet yet: drop any old try left in the build, so the game uses the stand-in
for n in ('skimble',):   # a thing a Fablemon plays with while idle, lifted off its sheet by cut_rootwood_sheets.py (Skimble's stone)
    f = os.path.join(ROOT, 'art', 'fablemon', n + '_toy.png')
    if os.path.exists(f): A['toy_' + n] = uri(_I.open(f).convert('RGBA'))
for k, f in (('bag_anim', 'hollis_satchel_sheet.png'), ('o_hbag', 'hollis_bag_map.png')):   # Hollis's bag: the opening animation (6 frames a row of 128px) and the map prop
    A[k] = uri(_I.open(os.path.join(ROOT, 'art', 'opening', f)).convert('RGBA'))
for k, f in (('dlg_l', 'chat_l.png'), ('dlg_m', 'chat_m.png'), ('dlg_r', 'chat_r.png'), ('dlg_next', 'chat_next.png'), ('dlg_hollis', 'hollis_faces.png'), ('dlg_bram', 'bram_faces.png'), ('dlg_iris', 'iris_faces.png'), ('dlg_rowan', 'rowan_faces.png'), ('dlg_abel', 'abel_faces.png'), ('dlg_fern', 'fern_faces.png'), ('dlg_arthur', 'arthur_faces.png'), ('dlg_pip', 'pip_faces.png'), ('dlg_hazel', 'hazel_faces.png')):   # the talk box and Hollis's faces (tools/art/cut_dialogue.py)
    A[k] = uri(_I.open(os.path.join(ROOT, 'art', 'ui_dialogue', f)).convert('RGBA'))
A['h_room2'] = uri(_I.open(os.path.join(ROOT, 'art', 'house', 'room.png')).convert('RGBA')); A['ui_room'] = open(os.path.join(ROOT, 'art', 'house', 'room.json')).read()   # the farmhouse room (tools/art/cut_house.py)
for _k in [k for k in A if k.startswith('fxs_') and not os.path.exists(os.path.join(ROOT, 'art', 'combat', k + '.png'))]: A.pop(_k)   # an attack-effect sheet that was tried and not chosen
for _f in sorted(os.listdir(os.path.join(ROOT, 'art', 'combat'))):   # combat icons (tools/art/cut_combat_icons.py): st_<status>, gem_<element>, rar_<rarity>
    if _f.endswith('.png'): A[_f[:-4]] = uri(_I.open(os.path.join(ROOT, 'art', 'combat', _f)).convert('RGBA'))
for _n in ('weapon_rack', 'armour_stand'): A['fu_f_' + _n] = uri(_I.open(os.path.join(ROOT, 'art', 'props', _n + '.png')).convert('RGBA'))   # displays (tools/art/draw_displays.py, 10 Dec 2026)
for _n in ('tw_watch', 'tw_brazier', 'tw_trap', 'raid_crystal', 'i_lake_crab'): A[_n] = uri(_I.open(os.path.join(ROOT, 'art', 'props', _n + '.png')).convert('RGBA'))   # night-raid defences (tools/art/draw_towers.py)
_RD = os.path.join(ROOT, 'art', 'props', 'raid')   # raid defences, crystal, seed and bud (tools/art/cut_raid_defences.py, 14 Dec 2026); over the older tw_watch, tw_brazier, tw_trap, raid_crystal
for _f in sorted(os.listdir(_RD)):
    if _f.endswith('.png'): A[_f[:-4]] = uri(_I.open(os.path.join(_RD, _f)).convert('RGBA'))
A['i_toy_ball'] = uri(_I.open(os.path.join(ROOT, 'art', 'props', 'toy_ball.png')).convert('RGBA'))
A['i_fishing_rod'] = uri(_I.open(os.path.join(ROOT, 'art', 'props', 'fishing_rod.png')).convert('RGBA'))   # the Fishing Rod's icon (draw_displays.py)
A['chest_s'] = uri(_I.open(os.path.join(ROOT, 'art', 'props', 'chest_small.png')).convert('RGBA'))   # the one-tile Chest (tools/art/draw_chest.py, 9 Dec 2026); the Big Chest keeps 'chest2'
for _n in ('journal', 'map', 'bag', 'craft'): A['hud_' + _n] = uri(_I.open(os.path.join(ROOT, 'art', 'ui_hud', _n + '.png')).convert('RGBA'))   # the top-right buttons (tools/art/cut_hud_icons.py)
for _n in ('health', 'energy', 'fablemon'): A['ui_hb_' + _n] = uri(_I.open(os.path.join(ROOT, 'art', 'ui_hud', 'bar_' + _n + '.png')).convert('RGBA'))   # the bars by the clock (tools/art/cut_hud_bars.py): frame and icon with a window for the fill
for _n in ('wx_sun', 'wx_cloud', 'wx_rain', 'wx_storm', 'wx_snow', 'wx_night', 'coin'): A['ui_hud_' + _n] = uri(_I.open(os.path.join(ROOT, 'art', 'ui_hud', _n + '.png')).convert('RGBA'))   # HUD glyphs (tools/art/hud_glyphs.py, stand-ins)
A['ui_hudbars'] = open(os.path.join(ROOT, 'art', 'ui_hud', 'bars.json')).read()
_BU = os.path.join(ROOT, 'art', 'ui_bloomui')   # the developer's interface pack (9 Dec 2026): buttons, tabs, slots, glyphs, joystick, icons (tools/art/cut_bloomui_pack.py)
for _f in sorted(os.listdir(_BU)):
    if _f.endswith('.png'): A['bu_' + _f[:-4]] = uri(_I.open(os.path.join(_BU, _f)).convert('RGBA'))
if 'bu_coin16' in A: A['ui_hud_coin'] = A['bu_coin16']   # the pack's coin, at 16 px, by your gold
sys.path.insert(0, os.path.join(ROOT, 'tools', 'art'))
from treat_icons import treat_icons
A.update(treat_icons(A, uri))   # stand-in icons for Bloombeast food
for _f in ('ui_tb', 'ui_tb_tl', 'ui_tb_br'):   # the plain text box and its leaves (tools/art/cut_textbox.py)
    A[_f] = uri(_I.open(os.path.join(ROOT, 'art', 'ui_textbox', _f + '.png')).convert('RGBA'))
for _f in sorted(os.listdir(os.path.join(ROOT, 'art', 'camp'))):   # Hollis's camp: tent and props (tools/art/cut_camp.py)
    if _f.endswith('.png'): A[_f[:-4]] = uri(_I.open(os.path.join(ROOT, 'art', 'camp', _f)).convert('RGBA'))
for _b in ('blacksmith', 'clinic', 'ranch', 'workshop'):   # town buildings and the rooms inside them (tools/art/cut_town_building.py)
    A['tb_' + _b] = uri(_I.open(os.path.join(ROOT, 'art', 'town', _b + '.png')).convert('RGBA'))
    A['ti_' + _b] = uri(_I.open(os.path.join(ROOT, 'art', 'town', _b + '_inside.png')).convert('RGBA'))
from hollows_homes import hollows_homes
A.update(hollows_homes(uri))   # stand-in buildings for the Sunken Hollows villagers (11 Dec 2026)
for _b in ('store', 'greenhouse', 'angler', 'tavern'):   # the Sunken Hollows four, the developer's own pictures (14 Dec 2026), over the stand-ins
    for _k, _f in (('tb_', _b), ('ti_', _b + '_inside')):
        _p = os.path.join(ROOT, 'art', 'town', _f + '.png')
        if os.path.exists(_p): A[_k + _b] = uri(_I.open(_p).convert('RGBA'))
# Rootwood's farm art (tools/art/cut_farm_rootwood.py): the Ironbark tree, its sapling and stump, Glowroot's growth stages and the icons
for k, f in (('ironbark', 'ironbark'), ('sap_ironbark', 'sap_ironbark'), ('stump_ironbark', 'stump_ironbark'), ('crops_rw', 'crops_rootwood'), ('i_ironbark_log', 'i_ironbark_log'), ('i_ironbark_seed', 'i_ironbark_seed'), ('i_glowroot', 'i_glowroot'), ('i_s_glowroot', 'i_s_glowroot')):
    A[k] = uri(_I.open(os.path.join(ROOT, 'art', 'farm', f + '.png')).convert('RGBA'))
from treat_icons import herb_art
A.update(herb_art(A, uri))   # the farm herb crop, its seed and the new dishes (stand-ins, 10 Dec 2026)
A['rw_glowroot'] = uri(_I.open(os.path.join(ROOT, 'art', 'farm', 'crops_rootwood.png')).convert('RGBA').crop((48, 0, 64, 32)))   # the ripe plant, as it grows wild in Rootwood
for k in ('i_hoe', 'i_pickaxe', 'i_scythe'): A[k] = uri(_I.open(os.path.join(ROOT, 'art', 'icons', k + '.png')).convert('RGBA'))   # our own tool icons, one matching set (tools/art/draw_tools.py); the hoe used to borrow the shovel's
from dream_town import dream_town_assets
A.update(dream_town_assets(uri))   # the village in the opening dream, laid out from LimeZu's Serene Village (kept in art_private)
from dead_rootgate import dead_rootgate_assets
A.update(dead_rootgate_assets(uri))   # the Rootgate recoloured dead, for the end of the opening dream
from townsfolk import townsfolk_assets
A.update(townsfolk_assets(uri))   # townsfolk and a child for the opening dream (LimeZu Modern Interiors, kept in art_private)
from item_pack import item_pack_assets
A.update(item_pack_assets(uri))   # hoe, axe, pickaxe and scythe from the free 16x16 item pack (kept in art_private), over our own drawings
from item_pack import hidden_tier_icons
A.update(hidden_tier_icons(A, uri))   # steel to rootsteel gear, hidden until the smithy reaches those tiers: stand-ins recoloured from the gold pieces
from worn_gear import worn_gear_assets
A.update(worn_gear_assets(A, uri))   # the drawn head pieces, how worn pieces are recoloured (ui_wear) and where the hand is (ui_hand)
from gear_packs import gear_pack_assets
A.update(gear_pack_assets(uri))   # found gear, the six new kinds, the hidden tiers' weapons and the Chief's set (packs kept in art_private)

# the developer's extras sheet (10 Dec 2026, cut by tools/art/cut_extras.py into art/extras/): drawn over the older stand-ins
_EX = os.path.join(ROOT, 'art', 'extras')
for _f in sorted(os.listdir(_EX)) if os.path.isdir(_EX) else []:
    if not _f.endswith('.png'): continue
    _n, _im = _f[:-4], _I.open(os.path.join(_EX, _f)).convert('RGBA')
    if _n == 'den': A['farm_den'] = uri(_im)
    elif _n.startswith('wx_'): A['ui_hud_' + _n] = uri(_im)
    elif _n == 'legs_slot' and 'ui_slot' in A:   # the empty Legs slot: the drawn trousers shape, faint, on the plain slot
        _s = _I.open(io.BytesIO(base64.b64decode(A['ui_slot'].split(',')[1]))).convert('RGBA'); _sh = _im.copy(); _sh.putalpha(_im.getchannel('A').point(lambda v: v * 150 // 255))
        _s.alpha_composite(_sh, ((_s.width - 16) // 2, (_s.height - 16) // 2)); A['ui_eq_legs'] = uri(_s)
    else: A[_n] = uri(_im)
# Sunken Hollows (10 Dec 2026): the developer's swamp tiles and props, cut by tools/art/cut_swamp.py (sh_t_ tiles, sh_e_ water edges, sh_w_ water frames, sh_ props)
_SH = os.path.join(ROOT, 'art', 'sunken_hollows')
for _f in sorted(os.listdir(_SH)) if os.path.isdir(_SH) else []:
    if _f.startswith('sh_') and _f.endswith('.png'): A[_f[:-4]] = uri(_I.open(os.path.join(_SH, _f)).convert('RGBA'))
from hollows_assets import hollows_assets
A.update(hollows_assets(A, uri))   # Sunken Hollows foes (Ranitaya's swamp pack in art_private, older foes recoloured) and bog trainers
_IB = os.path.join(ROOT, 'art', 'items_bloom')   # the developer's item sheets (14 Dec 2026, tools/art/cut_bloom_items.py): the swamp's items, training treats, eggs, the nest, over the stand-ins
for _f in sorted(os.listdir(_IB)) if os.path.isdir(_IB) else []:
    if _f.endswith('.png'): A[_f[:-4]] = uri(_I.open(os.path.join(_IB, _f)).convert('RGBA'))
pdir = os.path.join(ROOT, 'art', 'fablemon', 'portraits')   # 96px menu portraits (tools/art/cut_portraits.py)
for f in sorted(os.listdir(pdir)) if os.path.isdir(pdir) else []:
    if f.endswith('.png'): A['pt_' + f[:-4]] = uri(_I.open(os.path.join(pdir, f)).convert('RGBA'))
from hollis import hollis_sheet
hs = hollis_sheet()
if hs is not None:   # Hollis wears his own hat now, so he has no gear anchors (no leather cap drawn on top)
    A['npc_guide'] = uri(hs); g = json.loads(A['ui_gear']); g.pop('npc_guide', None); A['ui_gear'] = json.dumps(g)

def b64(p): return base64.b64encode(open(p, 'rb').read()).decode()
# every Fablemon's map sheet gets softer dark lines, to sit beside the LimeZu people (tools/art/soften_outline.py). Always from the sheet as
# it was cut (art/fablemon/<name>_sheet.png), never from the copy in the last build, so building twice changes nothing.
import io as _io, base64 as _b64
sys.path.insert(0, os.path.join(ROOT, 'tools', 'art')); from soften_outline import soften as _soften
for _k in [k for k in A if k.startswith('mon_')]:
    _f = os.path.join(ROOT, 'art', 'fablemon', _k[4:] + '_sheet.png')
    if not os.path.exists(_f): continue
    _im = _I.open(_f).convert('RGBA')
    if _im.size == _I.open(_io.BytesIO(_b64.b64decode(A[_k].split(',', 1)[1]))).size: A[_k] = uri(_soften(_im))
html = open(os.path.join(ROOT, 'src', 'template.html'), encoding='utf-8').read()
html = html.replace('__PHASER__', open(os.path.join(ROOT, 'src', 'vendor', 'phaser.min.js'), encoding='utf-8').read())
html = html.replace('__ASSETS__', json.dumps(A)).replace('__GAME__', open(os.path.join(ROOT, 'src', 'game.js'), encoding='utf-8').read() + '\n' + open(os.path.join(ROOT, 'src', 'valley.js'), encoding='utf-8').read() + '\n' + open(os.path.join(ROOT, 'src', 'rooms.js'), encoding='utf-8').read() + '\n' + open(os.path.join(ROOT, 'src', 'expedition.js'), encoding='utf-8').read() + '\n' + open(os.path.join(ROOT, 'src', 'journal.js'), encoding='utf-8').read() + '\n' + open(os.path.join(ROOT, 'src', 'hollows.js'), encoding='utf-8').read() + '\n' + open(os.path.join(ROOT, 'src', 'displays.js'), encoding='utf-8').read() + '\n' + open(os.path.join(ROOT, 'src', 'fishing.js'), encoding='utf-8').read() + '\n' + open(os.path.join(ROOT, 'src', 'fun.js'), encoding='utf-8').read() + '\n' + open(os.path.join(ROOT, 'src', 'training.js'), encoding='utf-8').read() + '\n' + open(os.path.join(ROOT, 'src', 'raids.js'), encoding='utf-8').read() + '\n' + open(os.path.join(ROOT, 'src', 'places.js'), encoding='utf-8').read() + '\n' + open(os.path.join(ROOT, 'src', 'trials.js'), encoding='utf-8').read())   # hollows.js: the Sunken Hollows story (10 Dec 2026)
html = html.replace('__F5__', 'data:font/woff;base64,' + b64(os.path.join(ROOT, 'src', 'ui', 'lora500.woff')))
html = html.replace('__F7__', 'data:font/woff;base64,' + b64(os.path.join(ROOT, 'src', 'ui', 'lora700.woff')))
import datetime
STAMP = datetime.datetime.now(datetime.timezone.utc).strftime('%d %b %H:%M')
html = html.replace('__BUILD__', STAMP)
open(os.path.join(os.path.dirname(OUT), 'version.json'), 'w').write(json.dumps({'v': STAMP}))   # shown in Settings so you can tell which version you're playing
open(OUT, 'w', encoding='utf-8').write(html)
print('demo rebuilt (lite)', round(len(html) / 1e6, 2), 'MB')
