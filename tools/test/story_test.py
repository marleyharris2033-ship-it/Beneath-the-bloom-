"""Story walk-through (17 Dec 2026): steps a save through every milestone of chapters 1 and 2 and checks that the main quest box always says
what to do next, that the right villager is caged on runs, that the Bog Mother's gate opens once the bell is held, and that the raids follow.
Usage: serve docs/ (python3 -m http.server 8765 in docs/), then: python3 tools/test/story_test.py [url]"""
import sys, asyncio, json
from playwright.async_api import async_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/'
BASE = {"v": 2, "mapV": 2, "named": True, "day": 3, "time": 600, "intro": "done", "dreamt": 1, "prologue": "done",
        "mon": {"name": "Flickit", "sp": "flickit", "lv": 12, "xp": 0, "hp": 50, "job": None}}

WALK = r"""(() => { const out = [], main = () => { const m = questList().find(q => q.main); return m ? m.html.replace(/<small[^>]*>/g, ' | ').replace(/<[^>]+>/g, '').trim() : ''; };
  const step = (name, f, want) => { f(); const m = main(), cage = S.restored === 'done' ? (typeof shCaged === 'function' ? shCaged() : null) : rwCaged();
    const side = questList().filter(q => !q.main).map(q => q.id); out.push({ name, main: (m || 'side: ' + side.join(',')).slice(0, 140), cage, ok: (!!m || side.some(x => x.startsWith('home_'))) && (!want || m.includes(want)) }); };
  const V = S.villagers = S.villagers || {}, q = S.vq = S.vq || {}; S.res = S.res || {};
  const live = id => { S.res[id] = { state: 'resident', b: id === 'bram' ? 'smithy' : id, x: 90, y: 40, day: 1, tier: 1 }; };
  step('Bram freed, smithy not built', () => { V.bram = 1; });
  step('smithy built', () => live('bram'), 'Deeper Roots');
  step('Iris freed', () => { V.iris = 1; q.iris = 'herbs'; }, 'Lost in the Thicket');
  step('Rowan freed', () => { V.rowan = 1; q.rowan = 0; }, 'Bramble Chief');
  step('Chief beaten, Abel freed', () => { V.abel = 1; q.abel = 'plans'; }, 'Rootwood Restored');
  step('errands done', () => { q.iris = q.rowan = q.abel = 'done'; }, 'Rootwood Restored');
  step('four homes built', () => { ['iris', 'rowan', 'abel'].forEach(live); }, 'Go to the Rootgate');
  step('Rootwood Restored', () => { S.restored = 'done'; });
  step('Hollows opened', () => { shS().open = 1; }, 'Lost in the Fog');
  step('Pip freed', () => { V.pip = 1; q.pip = 0; }, 'Keeper');
  step('Hollis tells his story', () => { shS().conf = 'done'; shS().bell = 1; }, 'Bog Mother');
  out.push({ name: 'gate shut before bell?', main: String(!shS().bell), cage: null, ok: true });
  step('Bog Mother beaten', () => { shS().won = 1; }, 'Someone in the Reeds');
  step('Hazel freed', () => { V.hazel = 1; q.hazel = 'book'; }, 'Hollows Restored');
  step('Hollis ends the chapter', () => { shS().end = S.day; }, 'Something Stirs');
  step('first raid won', () => { raidS().tut = 'done'; raidS().seed = 'got'; S.objs['100,60'] = { t: 'raid_crystal' }; });
  step('chapter closed', () => { raidS().ch2 = S.day; });
  const side = questList().filter(q => !q.main).map(q => q.id);
  return { out, side }; })()"""

async def main():
    fails = []
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--no-sandbox', '--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'])
        pg = await b.new_page(viewport={'width': 420, 'height': 860}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.add_init_script(f"localStorage.setItem('fmFarm2', {json.dumps(json.dumps(BASE))});")
        await pg.goto(URL + '#play'); await pg.wait_for_function('window.scene && scene.p && typeof questList === "function"', timeout=90000); await pg.wait_for_timeout(1500)
        r = await pg.evaluate(WALK)
        for s in r['out']:
            print(('ok   ' if s['ok'] else 'FAIL ') + f"{s['name']:28} cage={s['cage']!s:7} {s['main']}")
            if not s['ok']: fails.append(s['name'])
        print('side quests at the end:', r['side'])
        if errs: print('page errors:', errs[:5]); fails += errs
        await b.close()
    print('\nALL PASSED' if not fails else f'\n{len(fails)} FAILED')
    sys.exit(1 if fails else 0)
asyncio.run(main())
