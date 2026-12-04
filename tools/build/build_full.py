"""Build the Modern Farm test demo -> docs/demo/index.html (one self-contained file).
Reads the LimeZu pack from art_private/ (never committed) and packs only the pieces the demo uses."""
import base64, io, json, os
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
P = os.path.join(ROOT, 'art_private', 'modern_farm', '16x16')
SF = os.path.join(P, 'Single_Files_16x16')
ICO = os.path.join(ROOT, 'art_private', 'modern_farm', 'Icons', 'Icons_16x16', 'Icons_16x16_Singles')

def uri(im):
    b = io.BytesIO(); im.save(b, 'PNG', optimize=True); return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
def L(p): return Image.open(p).convert('RGBA')

A = {}
A['terrain'] = uri(L(f'{P}/1_Terrains_16x16.png'))
# pickaxe swing: the user's ChatGPT edit of the axe swing, snapped to native pixels (art_private/pilot/pickaxe_native.png)
A['farmer_mine'] = uri(L(os.path.join(ROOT, 'art_private', 'pilot', 'pickaxe_native.png')))
A['farmer'] = uri(L(f'{P}/Characters_16x16/Farmer_1_16x16.png').crop((0, 0, 56 * 48, 10 * 64)))
A['npc_guide'] = uri(L(f'{P}/Characters_16x16/Farmer_2_16x16.png').crop((0, 0, 56 * 48, 3 * 64)))   # stand-in for Hollis
A['cow'] = uri(L(f'{P}/Animals_16x16/Cows/Cow_16x16.png'))
A['henW'] = uri(L(f'{P}/Animals_16x16/Chickens_and_Roosters/Chicken_White_16x16.png'))
A['henB'] = uri(L(f'{P}/Animals_16x16/Chickens_and_Roosters/Chicken_Brown_16x16.png'))
CROP_ROWS = ('Turnip', 'Carrot', 'Tomato', 'Corn', 'Pumpkin')
crops = Image.new('RGBA', (112, 32 * len(CROP_ROWS)))
for r, n in enumerate(CROP_ROWS):
    s = L(f'{P}/Crops_Growth_16x16/{n}_Growth_Stages_16x16.png'); h = 32 if s.height >= 64 else 16
    crops.paste(s.crop((0, 0, 112, h)), (0, r * 32 + 32 - h))
_c2 = Image.open(os.path.join(ROOT, 'art', 'farm_batch2', '13_crops.png')).convert('RGBA')
crops2 = Image.new('RGBA', (112, 32 * (len(CROP_ROWS) + 3))); crops2.paste(crops, (0, 0))
for i in range(3): crops2.paste(_c2.crop((0, i * 32, 112, i * 32 + 32)), (0, (len(CROP_ROWS) + i) * 32))
A['crops'] = uri(crops2)
for k, f in {'house': 'Props_and_Buildings_16x16/Farmer_House_1', 'chest': 'Props_and_Buildings_16x16/Trunk_Closed_1',
             'well': 'Props_and_Buildings_16x16/Well_Usable', 'scarecrow': 'Props_and_Buildings_16x16/Scarecrow',
             'rock': 'Props_and_Buildings_16x16/Rock_Medium', 'treeA': 'Trees_16x16/Tree_Oak_Brown_Big',
             'treeB': 'Trees_16x16/Tree_Birch_Green_Medium', 'treeC': 'Trees_16x16/Tree_Oak_Blue_Green_Big',
             'hay': 'Props_and_Buildings_16x16/Hay_Fresh_Pile', 'stand': 'Props_and_Buildings_16x16/Market_Stand_Green_Small',
             'pebble': 'Props_and_Buildings_16x16/Rock_Small', 'rocks': 'Props_and_Buildings_16x16/Rock_Medium', 'boulder': 'Props_and_Buildings_16x16/Rock_Big',
             'oak': 'Trees_16x16/Tree_Oak_Green_Medium', 'pine': 'Trees_16x16/Tree_Pine_Green_Medium', 'birch': 'Trees_16x16/Tree_Birch_Green_Medium',
             'bush': 'Trees_16x16/Tree_Oak_Green_Small', 'stump_oak': 'Trees_16x16/Tree_Trunk_Oak_Medium', 'stump_pine': 'Trees_16x16/Tree_Trunk_Pine_Medium',
             'stump_birch': 'Trees_16x16/Tree_Trunk_Birch_Medium', 'stump': 'Trees_16x16/Tree_Trunk_Oak_Small', 'treeP': 'Trees_16x16/Tree_Pine_Dark_Green_Big',
             'i_wood': 'Props_and_Buildings_16x16/Wood_Board_Load'}.items():
    A[k] = uri(L(f'{SF}/{f}_16x16.png'))
for i in range(1, 12): A[f'tuft{i}'] = uri(L(f'{SF}/Props_and_Buildings_16x16/Grass_Tufts_Flowers_{i}.png'))
for k, f in {'i_shovel': 'Tools_Shovel', 'i_can': 'Tools_Watering_Can', 'i_s_carrot': 'Seed_Bags_Carrot', 'i_s_tomato': 'Seed_Bags_Tomato',
             'i_s_pumpkin': 'Seed_Bags_Pumpkin', 'i_carrot': 'Crops_ Carrot', 'i_tomato': 'Crops_Tomato', 'i_pumpkin': 'Crops_Pumpkin',
             'i_axe': 'Tools_Axe', 'i_bag': 'Tools_Bag', 'i_s_turnip': 'Seed_Bags_turnip', 'i_s_corn': 'Seed_Bags_Corn', 'i_turnip': 'Crops_Turnip', 'i_corn': 'Crops_ Corn',
             'i_fiber': 'Resources_Wool_Yellow', 'i_seeds': 'Seed_Bags_Empty'}.items():
    A[k] = uri(L(f'{ICO}/Icons_16x16_{f}.png'))
# hand-placed 16x16 pixel icons in the project palette (the pack has no pickaxe, scythe or stone icon)
INK, D, M, Lt, W1, W2, ST1, ST2, ST3 = (58, 58, 80), (86, 89, 114), (139, 139, 171), (198, 189, 213), (181, 117, 77), (218, 164, 99), (113, 100, 103), (151, 128, 114), (195, 172, 144)
def pix(rows, pal):
    im = Image.new('RGBA', (16, 16))
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            if ch in pal: im.putpixel((x, y), pal[ch] + (255,))
    return im
PAL = {'o': INK, 'd': D, 'm': M, 'l': Lt, 'w': W1, 'W': W2, 'a': ST1, 'b': ST2, 'c': ST3}
A['i_pickaxe'] = uri(pix([
 '................', '....oooooooo....', '..oolllmmmmdoo..', '.olmmoowwoodmmo.', '.olo..owWo..odo.', '.oo...owWo...oo.',
 '......owWo......', '......owWo......', '......owWo......', '......owWo......', '......owWo......', '......owWo......',
 '......owWo......', '......owwo......', '......oooo......', '................'], PAL))
A['i_scythe'] = uri(pix([
 '................', '..oooooooo......', '.ollllmmmdoo....', 'olmmoooooodwo...', 'oo.......owWo...', '.........owWo...',
 '..........owWo..', '..........owWo..', '..........owWo..', '...........owWo.', '...........owWo.', '...........owWo.',
 '............owWo', '............owwo', '............oooo', '................'], PAL))
A['i_stone'] = uri(pix([
 '................', '................', '................', '......oooo......', '....oocccboo....', '...ocllccbbao...',
 '..ocllcccbbbao..', '..occcccbbbaao..', '.ocbcccbbbbaao..', '.obbbbbbbbaaaao.', '.oabbbbbaaaaado.', '..oaaaaaaaaddo..',
 '...ooddddddoo...', '.....oooooo.....', '................', '................'], PAL))

# ---- farm buildings, placeables, animals' things (1 Dec 2026) ----
A['fences'] = uri(L(f'{P}/2_Fences_16x16.png'))
for k, f in {'barn': 'Barn_Small', 'coop': 'Chicken_Coop', 'bench': 'Woodwork_Crafting_Table', 'chest2': 'Trunk_Closed_2', 'sprinkler': 'Sprinkler',
             'manger_f': 'Hay_Manger_Horizontal_Full', 'manger_e': 'Hay_Manger_Horizontal_Empty', 'crate': 'Box_Single', 'animal_stand': 'Market_Stand_Yellow_Small',
             'sign': 'Sign_1', 'i_hay': 'Hay_Fresh_Pile_Small', 'compost': 'Crate_Dark_Brown_Empty', 'beehive': 'Wood_Box_Woodwork_Crafting_Table',
             'fishhut': 'Fish_Sign_Market_Stand', 'i_milk_can': 'Milk_Can_1', 'egg_big': 'Egg_Big'}.items():
    A[k] = uri(L(f'{SF}/Props_and_Buildings_16x16/{f}_16x16.png'))
for k, f in {'i_minnow': 'Blue_Fish', 'i_brook_trout': 'Green_Fish', 'i_silver_perch': 'Orange_Fish'}.items():
    A[k] = uri(L(f'{SF}/Pickup_Items_16x16/Pickup_Fishing_{f}_16x16.png'))
for k, f in {'sap_oak': 'Tree_Oak_Green_Small', 'sap_pine': 'Tree_Pine_Green_Small'}.items():
    A[k] = uri(L(f'{SF}/Trees_16x16/{f}_16x16.png'))
for k, f in {'i_egg': 'Food_Egg', 'i_milk': 'Tools_Bucket_Milk', 'i_fertiliser': 'Food_Grain_Bag'}.items():
    A[k] = uri(L(f'{ICO}/Icons_16x16_{f}.png'))
fs = L(f'{P}/2_Fences_16x16.png'); A['i_fence'] = uri(fs.crop((11 * 16, 3 * 16, 12 * 16, 4 * 16)))
A['i_path'] = uri(L(f'{P}/1_Terrains_16x16.png').crop((16, 16, 32, 32)))
# placeholder (no pack art): honey jar in the project palette
A['i_honey'] = uri(pix([
 '................', '................', '.....oooooo.....', '....owwWWwwo....', '.....oooooo.....', '....oYYYYYYo....',
 '...oYyyYYYYYo...', '...oYyYYYYYYo...', '...oYYYYYYYgo...', '...oYYYYYYggo...', '...oYYYYYgggo...', '....oggggggo....',
 '.....oooooo.....', '................', '................', '................'], dict(PAL, Y=(242, 178, 43), y=(255, 226, 120), g=(201, 130, 33))))

# ---- batch 1 (1 Dec 2026): the rest of the original game's craftable farm objects ----
from PIL import ImageDraw
for k, f in {'well_stone': 'Props_and_Buildings_16x16/Well_Stone', 'trough_f': 'Props_and_Buildings_16x16/Drinking_Trough_Horizontal_Full',
             'trough_e': 'Props_and_Buildings_16x16/Drinking_Trough_Horizontal_Empty', 'farmstand': 'Props_and_Buildings_16x16/Market_Stand_Pink_Small',
             'rockery': 'Props_and_Buildings_16x16/Rock_Small_Silver_Stone', 'sap_apple': 'Fruit_Trees_16x16/Fruit_Tree_Small_Apple',
             'apple_tree': 'Fruit_Trees_16x16/Fruit_Tree_Apple_Fruitless', 'stump_apple': 'Fruit_Trees_16x16/Tree_Trunk_Apple'}.items():
    A[k] = uri(L(f'{SF}/{f}_16x16.png'))
mine = Image.new('RGBA', (48, 32))
mine.alpha_composite(L(f'{SF}/Props_and_Buildings_16x16/Rock_Big_Blue_Stone_16x16.png'), (0, 0))
mine.alpha_composite(L(f'{SF}/Props_and_Buildings_16x16/Rock_Medium_Gold_Stone_16x16.png'), (16, 0))
A['o_mine'] = uri(mine)
# placeholders (no pack art yet): simple shapes in the project palette, flagged for replacement
INKc = (58, 58, 80, 255); WD = (181, 117, 77, 255); WL = (218, 164, 99, 255); WK = (120, 78, 58, 255)
SA, SB, SC = (113, 100, 103, 255), (151, 128, 114, 255), (195, 172, 144, 255); IR, IM = (86, 89, 114, 255), (139, 139, 171, 255)
G1, G2, G3 = (46, 95, 58, 255), (64, 135, 63, 255), (100, 182, 59, 255); FR, FY, FW = (224, 82, 94, 255), (242, 178, 43, 255), (240, 236, 220, 255)
def ph(w, h, f):
    im = Image.new('RGBA', (w, h)); d = ImageDraw.Draw(im); f(d); return im
def box(d, x0, y0, x1, y1, fill): d.rectangle([x0, y0, x1, y1], fill=INKc); d.rectangle([x0 + 1, y0 + 1, x1 - 1, y1 - 1], fill=fill)
def flowers(d, xs, y):
    for i, x in enumerate(xs): c = (FR, FY, FW)[i % 3]; d.rectangle([x, y, x + 1, y + 1], fill=c)
A['o_lantern'] = uri(ph(16, 32, lambda d: (box(d, 6, 10, 9, 31, WK), box(d, 3, 2, 12, 11, IR), d.rectangle([5, 4, 10, 9], fill=FY))))
A['o_lamp'] = uri(ph(16, 48, lambda d: (box(d, 6, 12, 9, 47, IR), box(d, 4, 44, 11, 47, IR), box(d, 2, 2, 13, 13, IR), d.rectangle([4, 5, 11, 11], fill=FY))))
A['o_barrel'] = uri(ph(16, 20, lambda d: (d.rounded_rectangle([2, 1, 13, 19], 3, fill=INKc), d.rounded_rectangle([3, 2, 12, 18], 2, fill=WD), d.rectangle([3, 5, 12, 6], fill=IR), d.rectangle([3, 14, 12, 15], fill=IR), d.rectangle([5, 3, 6, 17], fill=WL))))
A['o_bench'] = uri(ph(48, 20, lambda d: (box(d, 2, 2, 45, 7, WD), box(d, 1, 9, 46, 13, WL), box(d, 4, 13, 7, 19, WK), box(d, 40, 13, 43, 19, WK))))
A['o_planter'] = uri(ph(48, 22, lambda d: (d.ellipse([3, 2, 44, 12], fill=G2), flowers(d, range(6, 42, 4), 4), flowers(d, range(8, 42, 5), 8), box(d, 1, 10, 46, 21, SB), d.rectangle([2, 11, 45, 12], fill=SC))))
A['o_flowerbed'] = uri(ph(48, 26, lambda d: (d.ellipse([1, 2, 46, 25], fill=INKc), d.ellipse([2, 3, 45, 24], fill=SB), d.ellipse([6, 6, 41, 20], fill=G2), flowers(d, range(10, 38, 4), 9), flowers(d, range(12, 38, 5), 14))))
A['o_hedge'] = uri(ph(32, 24, lambda d: (d.rounded_rectangle([0, 2, 31, 23], 4, fill=INKc), d.rounded_rectangle([1, 3, 30, 22], 3, fill=G2), d.rectangle([3, 5, 28, 9], fill=G3), d.rectangle([1, 18, 30, 22], fill=G1))))
A['o_gbush'] = uri(ph(16, 16, lambda d: (d.ellipse([1, 2, 14, 15], fill=INKc), d.ellipse([2, 3, 13, 14], fill=G2), d.ellipse([4, 4, 9, 8], fill=G3))))
A['o_wildflowers'] = uri(ph(16, 12, lambda d: ([d.rectangle([x, 6, x, 11], fill=G2) for x in (2, 5, 8, 11, 13)], flowers(d, (1, 4, 7, 10, 12), 4), flowers(d, (3, 9), 1))))
A['o_wall'] = uri(ph(64, 24, lambda d: (box(d, 0, 4, 63, 23, SB), d.rectangle([1, 5, 62, 7], fill=SC), [d.line([x, 8, x, 22], fill=SA) for x in range(8, 64, 12)], d.line([1, 15, 62, 15], fill=SA))))
A['o_pillar'] = uri(ph(16, 28, lambda d: (box(d, 2, 4, 13, 27, SB), box(d, 1, 1, 14, 6, SC))))
A['o_pot'] = uri(ph(16, 20, lambda d: (d.rectangle([3, 17, 12, 19], fill=WK), d.polygon([(5, 17), (8, 12), (11, 17)], fill=FY), d.ellipse([2, 3, 13, 14], fill=INKc), d.ellipse([3, 4, 12, 13], fill=IR), d.rectangle([3, 4, 12, 6], fill=IM))))
A['gate_c'] = uri(ph(16, 16, lambda d: (box(d, 0, 2, 3, 15, WD), box(d, 12, 2, 15, 15, WD), box(d, 3, 5, 12, 7, WL), box(d, 3, 10, 12, 12, WL), d.line([4, 11, 11, 6], fill=WK))))
A['gate_o'] = uri(ph(16, 16, lambda d: (box(d, 0, 2, 3, 15, WD), box(d, 12, 2, 15, 15, WD), box(d, 3, 4, 5, 13, WL))))
A['i_cpath'] = uri(L(f'{P}/1_Terrains_16x16.png').crop((9 * 16, 16, 10 * 16, 32)))
def meal(base):
    im = Image.new('RGBA', (16, 16)); d = ImageDraw.Draw(im); d.ellipse([0, 8, 15, 15], fill=INKc); d.ellipse([1, 9, 14, 14], fill=FW)
    b = L(f'{ICO}/Icons_16x16_{base}.png').resize((12, 12), Image.NEAREST); im.alpha_composite(b, (2, 0)); return im
for k, f in {'i_roast_turnip': 'Crops_Turnip', 'i_glazed_carrots': 'Crops_ Carrot', 'i_tomato_salad': 'Crops_Tomato', 'i_pumpkin_pie': 'Crops_Pumpkin', 'i_corn_chowder': 'Crops_ Corn'}.items():
    A[k] = uri(meal(f))

# ---- animals batch: the other animals, babies, machines (1 Dec 2026) ----
AN = f'{P}/Animals_16x16'
for k, f in {'sheep': 'Sheeps/Sheep_White', 'lamb': 'Sheeps/Sheep_Baby_White', 'goat': 'Sheeps/Sheep_Gray', 'kid': 'Sheeps/Sheep_Baby_Brown',
             'calf': 'Cows/Cow_Baby', 'chick': 'Chickens_and_Roosters/Chick', 'duck': 'Chickens_and_Roosters/Chicken_White', 'duckling': 'Chickens_and_Roosters/Chick'}.items():
    A['an_' + k] = uri(L(f'{AN}/{f}_16x16.png'))
for k, f in {'i_egg_brown': 'Egg', 'i_egg_golden': 'Egg_Golden_Outlined', 'i_duck_egg': 'Egg_White_Outlined', 'cheese_m': 'Cheese_Machine_Empty', 'cheese_mf': 'Cheese_Machine_Full',
             'incubator': 'Nest_Chicken', 'i_milk2': 'Milk_Can_2', 'i_cheese_wheel': 'Cheese_1', 'loom_m': 'Sewing_Machine_Tailor_Crafting_Machine', 'churn_m': 'Milk_Can_3'}.items():
    A[k] = uri(L(f'{SF}/Props_and_Buildings_16x16/{f}_16x16.png'))
for k, f in {'i_shears': 'Shears_Wool', 'i_wool': 'Resources_Wool_White', 'i_yarn': 'Resources_Wool_Brown', 'i_cheese': 'Food_Cheese', 'i_pail': 'Tools_Bucket_Milk'}.items():
    A[k] = uri(L(f'{ICO}/Icons_16x16_{f}.png'))
# placeholders (no pack art): brush, butter, mayonnaise, feather, goat milk, cloth, preserves, mayo machine, preserves jar, spinning wheel
A['i_brush'] = uri(ph(16, 16, lambda d: (box(d, 2, 3, 13, 8, WD), [d.line([x, 9, x, 13], fill=WK) for x in range(3, 13, 2)])))
A['i_butter'] = uri(ph(16, 16, lambda d: (box(d, 1, 9, 14, 13, FW), box(d, 3, 5, 12, 10, FY))))
A['i_mayonnaise'] = uri(ph(16, 16, lambda d: (box(d, 4, 3, 11, 14, FW), box(d, 4, 1, 11, 4, FR))))
A['i_feather'] = uri(ph(16, 16, lambda d: (d.polygon([(3, 14), (12, 2), (14, 4), (5, 14)], fill=INKc), d.polygon([(4, 13), (12, 3), (13, 4), (5, 13)], fill=FW))))
A['i_goat_milk'] = uri(ph(16, 16, lambda d: (box(d, 4, 4, 11, 14, FW), box(d, 5, 1, 10, 4, SB))))
A['i_cloth'] = uri(ph(16, 16, lambda d: (box(d, 1, 3, 14, 13, G2), [d.line([1, y, 14, y], fill=G3) for y in (6, 9, 12)])))
A['i_jar'] = uri(ph(16, 16, lambda d: (box(d, 3, 4, 12, 14, FR), box(d, 4, 2, 11, 5, WD), d.rectangle([5, 8, 10, 11], fill=FW))))
A['mayo_m'] = uri(ph(16, 22, lambda d: (box(d, 2, 6, 13, 21, IM), box(d, 4, 1, 11, 7, FW), d.rectangle([5, 12, 10, 15], fill=FY))))
A['jar_m'] = uri(ph(16, 20, lambda d: (box(d, 1, 12, 14, 19, WD), box(d, 3, 2, 12, 13, FR), box(d, 4, 0, 11, 3, WK))))
A['spinner_m'] = uri(ph(24, 24, lambda d: (d.ellipse([2, 1, 19, 18], fill=INKc), d.ellipse([4, 3, 17, 16], fill=WL), d.ellipse([8, 7, 13, 12], fill=WK), box(d, 14, 14, 23, 23, WD))))

# ---- pets (old pets.js): idle and walk rows only, 32x32 cells, 6 frames per direction (right, up, left, down) ----
def pet_rows(path, y_idle, y_walk):
    im = L(path); out = Image.new('RGBA', (768, 64)); out.paste(im.crop((0, y_idle, 768, y_idle + 32)), (0, 0)); out.paste(im.crop((0, y_walk, 768, y_walk + 32)), (0, 32)); return out
A['pet_bramble'] = uri(pet_rows(f'{AN}/Dogs/Dog_Basenji_Brown_16x16.png', 64, 128))
A['pet_marmalade'] = uri(pet_rows(f'{AN}/Cats/Cat_Rengy.png', 64, 128))
A['pet_clover'] = uri(pet_rows(f'{AN}/Rabbits/Rabbit_White_16x16.png', 32, 64))
A['pet_pip'] = uri(pet_rows(f'{AN}/Rabbits/Rabbit_Brown_16x16.png', 32, 64))      # placeholder: no ferret in the pack
A['pet_hazel'] = uri(pet_rows(f'{AN}/Rabbits/Rabbit_Gray_16x16.png', 32, 64))     # placeholder: no hedgehog in the pack
ch = L(f'{AN}/Chickens_and_Roosters/Chick_16x16.png'); dk = Image.new('RGBA', (768, 64))
for r, sy in ((0, 16), (1, 32)):
    for c in range(24): dk.alpha_composite(ch.crop((c * 16, sy, c * 16 + 16, sy + 16)), (c * 32 + 8, r * 32 + 15))
A['pet_puddle'] = uri(dk)

# ---- the user's ChatGPT farm sheets (1 Dec 2026), already native and on the palette; replace the placeholders above ----
NB = os.path.join(ROOT, 'art', 'farm_batch1'); FJ = json.load(open(os.path.join(NB, 'frames.json')))
def cut(sheet, name): x, y, w, h = FJ[sheet][name]; return L(os.path.join(NB, sheet)).crop((x, y, x + w, y + h))
for sheet, m in {'04_Farm_objects.png': {'lantern_post': 'o_lantern', 'street_lamp': 'o_lamp', 'barrel': 'o_barrel', 'garden_bench': 'o_bench', 'flower_planter': 'o_planter',
        'round_flower_bed': 'o_flowerbed', 'trimmed_hedge': 'o_hedge', 'round_bush': 'o_gbush', 'wildflowers': 'o_wildflowers', 'low_stone_wall': 'o_wall', 'stone_pillar': 'o_pillar',
        'cooking_fire': 'o_pot', 'closed_gate': 'gate_c', 'open_gate': 'gate_o', 'beehive': 'beehive', 'fishing_hut': 'fishhut'},
    '05_Machines.png': {'butter_churn': 'churn_m', 'mayonnaise_machine': 'mayo_m', 'preserves_station': 'jar_m', 'spinning_wheel': 'spinner_m', 'loom': 'loom_m', 'incubator': 'incubator'},
    '06_Items.png': {'roasted_turnip': 'i_roast_turnip', 'honey_carrots': 'i_glazed_carrots', 'tomato_salad': 'i_tomato_salad', 'corn_chowder': 'i_corn_chowder', 'pumpkin_pie': 'i_pumpkin_pie',
        'honey_jar': 'i_honey', 'butter': 'i_butter', 'mayonnaise': 'i_mayonnaise', 'duck_feather': 'i_feather', 'goat_milk': 'i_goat_milk', 'cloth_roll': 'i_cloth', 'preserves': 'i_jar',
        'animal_brush': 'i_brush', 'duck_egg': 'i_duck_egg', 'golden_egg': 'i_egg_golden', 'goat_cheese': 'i_cheese_wheel', 'potato': 'i_potato', 'potato_seeds': 'i_s_potato'},
    '07_Farmhouse_room.png': {'dark_oak': 'room_floor', 'wall': 'room_wall', 'window': 'room_window', 'door': 'room_door'}}.items():
    for n, k in m.items(): A[k] = uri(cut(sheet, n))
FURN_IDS = {'patchwork_bed': 'f_bed', 'bedside_cabinet': 'f_bedside', 'sage_armchair': 'f_armchair', 'braided_rug': 'f_rug', 'acorn_chest': 'f_chest', 'flower_stool': 'f_stool',
    'trestle_table': 'f_table', 'ladderback_chair': 'f_chair', 'stone_cookstove': 'f_stove', 'farmhouse_sink': 'f_sink', 'crockery_dresser': 'f_dresser', 'oak_bench': 'f_bench',
    'carpenters_workbench': 'f_workbench', 'bookcase': 'f_bookcase', 'writing_desk': 'f_desk', 'potted_fern': 'f_fern', 'fablemon_basket': 'f_basket', 'standing_lantern': 'f_lamp',
    'sage_sofa': 'f_sofa', 'coffee_table': 'f_coffeetable', 'wardrobe': 'f_wardrobe', 'oval_mirror': 'f_mirror', 'rocking_chair': 'f_rocker', 'woven_runner': 'f_runner',
    'cottage_fireplace': 'f_fireplace', 'tea_trolley': 'f_trolley', 'enamel_icebox': 'f_icebox', 'kitchen_island': 'f_island', 'bakers_rack': 'f_bakersrack', 'parlour_churn': 'f_churn',
    'parlour_loom': 'f_loom', 'potters_wheel': 'f_potwheel', 'sewing_table': 'f_sewing', 'parlour_spinning_wheel': 'f_spinning', 'herb_rack': 'f_herbrack', 'potting_station': 'f_potting',
    'cat_tree': 'f_cattree', 'kennel': 'f_kennel', 'feeding_bowls': 'f_bowls', 'scratching_post': 'f_scratcher', 'moss_terrarium': 'f_terrarium', 'window_seat': 'f_windowseat'}
for sheet in ('08_Furniture_A.png', '09_Furniture_B.png'):
    for n in FJ[sheet]: A['fu_' + FURN_IDS[n]] = uri(cut(sheet, n))
# animals: the pack's layout has a static row first, so pad one empty row above idle and walk
def an_rows(sheet, r0, cell):
    im = L(os.path.join(NB, sheet)); out = Image.new('RGBA', (24 * cell, 3 * cell)); out.paste(im.crop((0, r0 * cell, 24 * cell, (r0 + 2) * cell)), (0, cell)); return out
A['an_duck'] = uri(an_rows('01_Animals_A.png', 0, 16)); A['an_duckling'] = uri(an_rows('01_Animals_A.png', 2, 16))
A['an_goat'] = uri(an_rows('02_Animals_B.png', 0, 32)); A['an_kid'] = uri(an_rows('02_Animals_B.png', 2, 32))
pets = L(os.path.join(NB, '03_Pets.png')); A['pet_pip'] = uri(pets.crop((0, 0, 768, 64))); A['pet_hazel'] = uri(pets.crop((0, 64, 768, 128)))
dl = L(os.path.join(NB, '01_Animals_A.png')); dk = Image.new('RGBA', (768, 64))
for r in range(2):
    for c in range(24): dk.alpha_composite(dl.crop((c * 16, (2 + r) * 16, c * 16 + 16, (3 + r) * 16)), (c * 32 + 8, r * 32 + 15))
A['pet_puddle'] = uri(dk)

# ---- RPG stand-ins (placeholders until there's a weapons and armour sheet) ----
RP = dict(PAL, s=(198, 189, 213), r=(224, 82, 94), y=(242, 178, 43), g=(100, 182, 59), f=(240, 236, 220), k=(120, 78, 58))
def ic(rows): return uri(pix(rows, RP))
A['i_wood_sword'] = ic(['................', '............oo..', '...........owo..', '..........owWo..', '.........owWo...', '........owWo....', '.......owWo.....', '......owWo......', '..o..owWo.......', '..ookoWo........', '...okko.........', '..okkoo.........', '.okko.oo........', '.oko............', '..o.............', '................'])
A['i_stone_sword'] = ic(['................', '............oo..', '...........olo..', '..........olmo..', '.........olmo...', '........olmo....', '.......olmo.....', '......olmo......', '..o..olmo.......', '..ookomo........', '...okko.........', '..okkoo.........', '.okko.oo........', '.oko............', '..o.............', '................'])
A['i_slingshot'] = ic(['................', '..oo......oo....', '.okwo....owko...', '.okwo....owko...', '..okwo..owko....', '...offfffffo....', '....okwwwko.....', '.....okwko......', '.....okwko......', '.....okwko......', '.....okwko......', '.....okwko......', '.....okwko......', '......ooo.......', '................', '................'])
A['i_oak_staff'] = ic(['................', '...........ooo..', '..........oyyyo.', '..........oyfyo.', '..........oyyyo.', '.........okooo..', '........okwo....', '.......okwo.....', '......okwo......', '.....okwo.......', '....okwo........', '...okwo.........', '..okwo..........', '..oko...........', '...o............', '................'])
A['i_straw_hat'] = ic(['................', '................', '................', '.....oooooo.....', '....oyyyyyyo....', '....oyyyyyyo....', '....orrrrrro....', '..ooyyyyyyyyoo..', '.oyyyyyyyyyyyyo.', '..oooooooooooo..', '................', '................', '................', '................', '................', '................'])
A['i_stone_helm'] = ic(['................', '................', '.....oooooo.....', '....ollllllo....', '...olmmmmmmlo...', '...olmmmmmmmo...', '...omdddddddo...', '...omo....omo...', '...omo....omo...', '...ooo....ooo...', '................', '................', '................', '................', '................', '................'])
A['i_fiber_tunic'] = ic(['................', '...ooo....ooo...', '..oyyyooooyyyo..', '.oyyyyyyyyyyyyo.', '.oyyoyyyyyyoyyo.', '..ooyyyyyyyyoo..', '...oyyyyyyyyo...', '...oyyyyyyyyo...', '...okkkkkkkko...', '...oyyyyyyyyo...', '...oyyyyyyyyo...', '...oooooooooo...', '................', '................', '................', '................'])
A['i_bark_armour'] = ic(['................', '...ooo....ooo...', '..okkkooookkko..', '.okwkkkkkkkkwko.', '.okkokwwwwkokko.', '..ookkkkkkkkoo..', '...okwkkkkwko...', '...okkkwwkkko...', '...omdddddddo...', '...okkwkkwkko...', '...okkkkkkkko...', '...oooooooooo...', '................', '................', '................', '................'])
A['i_fiber_boots'] = ic(['................', '................', '................', '................', '...ooo....ooo...', '...oyo....oyo...', '...oyo....oyo...', '...oyo....oyo...', '...oyoo...oyoo..', '..oyyyyo.oyyyyo.', '..okkkko.okkkko.', '..oooooo.oooooo.', '................', '................', '................', '................'])
# ---- Fablemon masters (Art Bible s.7): Emberkin's line and the wild ones; 4 columns x 10 rows, cell size per sheet ----
for n in ('emberkin', 'cinderclaw', 'blazeback', 'whirlsprig', 'leafskiff', 'bladebloom', 'ribbonfin', 'sailray', 'tidewyrm', 'cobbleshell', 'rippletail', 'mossgrunt', 'pipsprout', 'gloamfox', 'flickit', 'knellum', 'skimble'):
    A['mon_' + n] = uri(L(os.path.join(ROOT, 'art', 'fablemon', n + '_sheet.png')))
for n in ('emberkin', 'whirlsprig', 'ribbonfin', 'flickit', 'knellum', 'skimble'):   # starter picture for the new-game choice (front-facing frame, doubled)
    sh = L(os.path.join(ROOT, 'art', 'fablemon', n + '_sheet.png')); c = sh.width // 4; f = sh.crop((c, 0, 2 * c, c)); f = f.crop(f.getbbox())
    A['pv_' + n] = uri(f.resize((f.width * 2, f.height * 2), Image.NEAREST))

# ---- batch 2 (the user's ChatGPT sheets, 1 Dec 2026), native and on the palette: masters in art/farm_batch2 ----
B2 = os.path.join(ROOT, 'art', 'farm_batch2'); FJ2 = json.load(open(os.path.join(B2, 'frames.json')))
def cut2(sheet, name): x, y, w, h = FJ2[sheet][name]; return L(os.path.join(B2, sheet)).crop((x, y, x + w, y + h))
A['farmer_sword'] = uri(L(os.path.join(B2, '01_farmer_sword.png')))
rg = L(os.path.join(B2, '02_farmer_ranged.png')); A['farmer_sling'] = uri(rg.crop((0, 0, 480, 256))); A['farmer_staff'] = uri(rg.crop((0, 256, 480, 512)))
for n in ('spear', 'hammer', 'bow', 'boomerang', 'wand', 'orb'): A['farmer_' + n] = uri(L(os.path.join(B2, 'weapon_attacks', 'farmer_' + n + '.png')))
A['fx'] = uri(L(os.path.join(B2, '05_combat_effects.png'))); A['fx_pebble'] = uri(cut2('05_combat_effects.png', 'pebble_shot_01'))
WMAP = {'wooden_sword': 'wood_sword'}
for n in FJ2['03_weapons.png']: A['i_' + WMAP.get(n, n)] = uri(cut2('03_weapons.png', n))
for n in FJ2['04_armour.png']: A['i_' + n] = uri(cut2('04_armour.png', n))
for n in FJ2['10_skills.png']: A['sk_' + n] = uri(cut2('10_skills.png', n))
for n in FJ2['11_mining.png']: A[('o_' if n.endswith('_rock') or n in ('mine_entrance', 'minecart', 'ladder_down') else 'i_') + n] = uri(cut2('11_mining.png', n))
for n in FJ2['12_fishing.png']: A['i_' + n] = uri(cut2('12_fishing.png', n))
for n in FJ2['14_foraging.png']: A[('o_' if n.endswith('_bush') else 'i_') + ('wild_feather' if n == 'feather' else n)] = uri(cut2('14_foraging.png', n))
for n in FJ2['15_village.png']: A['o_' + n] = uri(cut2('15_village.png', n))
for n in FJ2['16_interiors.png']: A['in_' + n] = uri(cut2('16_interiors.png', n))
def meal2(icon):
    im = Image.new('RGBA', (16, 16)); d = ImageDraw.Draw(im); d.ellipse([0, 8, 15, 15], fill=INKc); d.ellipse([1, 9, 14, 14], fill=FW)
    im.alpha_composite(cut2('13_crops.png', icon).resize((12, 12), Image.NEAREST), (2, 0)); return im
A['i_jacket_potato'] = uri(meal2('potato'))   # placeholder plate until there's meal art
vs = Image.new('RGBA', (16, 16)); dv = ImageDraw.Draw(vs); dv.ellipse([0, 5, 15, 15], fill=INKc); dv.ellipse([1, 6, 14, 14], fill=WD); dv.ellipse([2, 6, 13, 10], fill=(208, 138, 58, 255)); dv.rectangle([5, 7, 6, 8], fill=G3); dv.rectangle([9, 7, 10, 8], fill=FR)
A['i_veg_soup'] = uri(vs)                       # placeholder bowl
for c in ('potato', 'cabbage', 'strawberry'):
    A['i_' + c] = uri(cut2('13_crops.png', c)); A['i_s_' + c] = uri(cut2('13_crops.png', c + '_seed_bag'))

# ---- the Rootgate (placeholder until the user's art): the pack's huge oak with a glowing hollow cut into its trunk ----
rg = L(f'{SF}/Trees_16x16/Tree_Oak_Blue_Green_Huge_16x16.png'); d = ImageDraw.Draw(rg)
d.rounded_rectangle([47, 103, 64, 127], 6, fill=INKc); d.rounded_rectangle([49, 106, 62, 127], 5, fill=(31, 42, 52, 255)); d.rounded_rectangle([51, 110, 60, 127], 4, fill=(48, 96, 92, 255))
for (x, y) in ((45, 110), (66, 112), (50, 100), (61, 101)): d.rectangle([x, y, x + 1, y + 1], fill=(127, 224, 200, 255))
A['rootgate'] = uri(rg)
# ---- inventory UI kit and satchel opening (art/ui_kit) ----
UK = os.path.join(ROOT, 'art', 'ui_kit'); kit = L(os.path.join(UK, 'inventory_kit.png'))
for k, (x, y, w, h) in json.load(open(os.path.join(UK, 'pieces.json'))).items(): A['ui_' + k] = uri(kit.crop((x, y, x + w, y + h)))
sat = L(os.path.join(UK, 'satchel_open.png'))
for i in range(6): A['ui_bag%d' % i] = uri(sat.crop((i * 60, 0, i * 60 + 60, 60)))
# ---- menu kit (tools/art/make_menu_kit.py, drawn at native size) and the top-right button icons (the user's ChatGPT set, snapped) ----
mk = L(os.path.join(UK, 'menu_kit.png'))
for k, v in json.load(open(os.path.join(UK, 'menu_pieces.json'))).items(): x, y, w, h = v[:4]; A['mk_' + k] = uri(mk.crop((x, y, x + w, y + h)))
TT = os.path.join(ROOT, 'art', 'title')   # the title screen (tools/art/make_title.py)
for t in 'LP':
    for n in ('still', 'anim', 'open'): A[f'ui_title_{t}_{n}'] = 'data:image/webp;base64,' + base64.b64encode(open(os.path.join(TT, f'{t}_{n}.webp'), 'rb').read()).decode()
jk = L(os.path.join(UK, 'journal_kit.png'))
for k, v in json.load(open(os.path.join(UK, 'journal_pieces.json'))).items(): x, y, w, h = v[:4]; A['jk_' + k] = uri(jk.crop((x, y, x + w, y + h)))
ti = L(os.path.join(UK, 'top_icons.png'))
for i, k in enumerate(('hero', 'mon', 'craft', 'gear', 'map', 'journal')): A['ui_top_' + k] = uri(ti.crop((i * 50, 0, i * 50 + 50, 50)))

# ---- gear on the farmer (tools/art/farmer_layers.py): hatless farmer sheets, a head anchor per frame, and armour/boots layer sheets ----
import sys; sys.path.insert(0, os.path.join(ROOT, 'tools', 'art'))
import numpy as np, farmer_layers as FL
def arr(k): return np.asarray(Image.open(io.BytesIO(base64.b64decode(A[k].split(',', 1)[1]))).convert('RGBA')).astype(np.int16)
GEAR_SHEETS = {'farmer': (arr('farmer'), 'pack')}
for k in ('farmer_mine', 'farmer_sword', 'farmer_sling', 'farmer_staff', 'farmer_spear', 'farmer_hammer', 'farmer_bow', 'farmer_boomerang', 'farmer_wand', 'farmer_orb'):
    GEAR_SHEETS[k] = (arr(k), 'gpt')
hatless, ginfo, gmask = FL.build(GEAR_SHEETS, os.path.join(ROOT, 'tools', 'art', 'gear_matches.json'))
for k, a in hatless.items(): A[k] = uri(Image.fromarray(a.astype(np.uint8)))
WL = FL.worn_layers(os.path.join(ROOT, 'art', 'farmer_gear', 'worn_armour.png'))
for piece, which in [('fiber_tunic', 1), ('leather_vest', 1), ('bark_armour', 1), ('iron_chestplate', 1), ('wool_cloak', 1), ('fiber_boots', 2), ('leather_boots', 2), ('iron_boots', 2)]:
    rmp = FL.ramp(WL[piece])
    for k in hatless: A[f'ar_{piece}_{k}'] = uri(Image.fromarray(FL.paint(hatless[k], gmask[k], ginfo[k], which, WL[piece], rmp).astype(np.uint8)))
hg = Image.open(os.path.join(ROOT, 'art', 'farmer_gear', 'headgear.png')).convert('RGBA')
for r, item in enumerate(['hair', 'straw_hat', 'leather_cap', 'stone_helm', 'iron_helm', 'flower_crown', 'wooden_shield']):
    for c, d in enumerate(['down', 'left', 'right', 'up']): A[f'hg_{item}_{d}'] = uri(hg.crop((c * 32, r * 32, c * 32 + 32, r * 32 + 32)))
# Hollis (stand-in): the pack's second farmer with his hat taken off the same way; the game puts a cap on him
_F1 = FL.F; FL.F = np.asarray(Image.open(f'{P}/Characters_16x16/Farmer_2_16x16.png').convert('RGBA')).astype(np.int16)[:640, :56 * 48]
gh, gi, _ = FL.build({'npc_guide': (FL.F[:192].copy(), 'pack')}, os.path.join(ROOT, 'tools', 'art', 'gear_matches.json')); FL.F = _F1
A['npc_guide'] = uri(Image.fromarray(gh['npc_guide'].astype(np.uint8))); ginfo['npc_guide'] = gi['npc_guide']
from hollis import hollis_sheet
_hs = hollis_sheet()
if _hs is not None: A['npc_guide'] = uri(_hs); ginfo.pop('npc_guide', None)   # Hollis (generator art) wears his own hat
A['ui_gear'] = json.dumps(ginfo)

# the valley's extra art: the Rootgate in bloom and ground plants (Pixel Crawler, recoloured; see valley_assets.py)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from valley_assets import valley_assets
from rootwood_assets import rootwood_assets
from bloom_ui import bloom_ui_assets
A.update(valley_assets(uri))
A.update(rootwood_assets(uri))   # Rootwood: enemies, forest scenery, Bram
A.update(bloom_ui_assets(uri, A))   # the green-leather field journal UI kit (art/ui_bloom)

def b64(p): return base64.b64encode(open(p, 'rb').read()).decode()
html = open(os.path.join(ROOT, 'src', 'template.html')).read()
html = html.replace('__PHASER__', open(os.path.join(ROOT, 'src', 'vendor', 'phaser.min.js')).read())
html = html.replace('__ASSETS__', json.dumps(A)).replace('__GAME__', open(os.path.join(ROOT, 'src', 'game.js')).read() + '\n' + open(os.path.join(ROOT, 'src', 'valley.js')).read() + '\n' + open(os.path.join(ROOT, 'src', 'expedition.js')).read() + '\n' + open(os.path.join(ROOT, 'src', 'journal.js')).read())
html = html.replace('__F5__', 'data:font/woff;base64,' + b64(os.path.join(ROOT, 'src', 'ui', 'lora500.woff')))
html = html.replace('__F7__', 'data:font/woff;base64,' + b64(os.path.join(ROOT, 'src', 'ui', 'lora700.woff')))
os.makedirs(os.path.join(ROOT, 'docs'), exist_ok=True)
open(os.path.join(ROOT, 'docs', 'index.html'), 'w').write(html)
print('demo built', round(len(html) / 1e6, 2), 'MB')
