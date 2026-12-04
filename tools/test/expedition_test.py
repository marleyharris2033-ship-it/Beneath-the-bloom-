"""Expedition regression tests (procedural expeditions, stages 1-2).
Usage: serve docs/ (python3 -m http.server 8765 in docs/), then: python3 tools/test/expedition_test.py [url]
Checks: 0) every room template over 720 seeds; 1) 3,000 route plans are valid, reproducible and varied; 2) the tutorial run (3 rooms, Bram, home);
3) full 8-depth runs taking random branches: the room matches the plan, waystones at 4 and 7, the guardian at 8, every exit reachable."""
import sys, asyncio, json
from playwright.async_api import async_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/'
BASE = {"v": 2, "mapV": 2, "named": True, "day": 3, "time": 600, "mon": {"name": "Flickit", "sp": "flickit", "lv": 5, "xp": 0, "hp": 50, "job": None}}
fails = []
def check(ok, msg):
    print(('ok   ' if ok else 'FAIL ') + msg)
    if not ok: fails.append(msg)

GRAPHS = """(() => { const out = { bad: [], kinds: {}, firsts: {}, same: 0, n: 3000 };
  for (let s = 1; s <= out.n; s++) { const seed = s * 7919 + 13, G = rwGraph(seed, { tut: 0, rescue: false }), e = rwGraphCheck(G, 0); if (e) out.bad.push([seed, e]);
    if (JSON.stringify(G) !== JSON.stringify(rwGraph(seed, { tut: 0, rescue: false }))) out.same++;
    for (const n of Object.values(G.nodes)) out.kinds[n.d + ':' + n.kind] = (out.kinds[n.d + ':' + n.kind] || 0) + 1;
    const sig = Object.values(G.nodes).map(n => n.kind + (n.flav || '')).join(','); out.firsts[sig] = 1;
    // no room kind twice in a row on any way through
    for (const n of Object.values(G.nodes)) for (const t of n.to) if (G.nodes[t].kind === n.kind) out.bad.push([seed, 'repeat ' + n.id + '>' + t]); }
  for (let s = 1; s <= 300; s++) { const e = rwGraphCheck(rwGraph(s, { tut: 1 }), 1); if (e) out.bad.push([s, 'tut ' + e]); const e2 = rwGraphCheck(rwGraph(s, { tut: 0, rescue: true }), 0); if (e2) out.bad.push([s, 'rescue ' + e2]); const e3 = rwGraphCheck(rwGraphSafe(s), 0); if (e3) out.bad.push([s, 'safe ' + e3]); }
  out.distinct = Object.keys(out.firsts).length; delete out.firsts; return out; })()"""

# is every way out, foe, node and special thing reachable on foot from the way in?
REACH = """(() => { const sc = game.scene.getScene('rootwood'), room = sc.room, G = room.grid, seen = new Set(), q = [];
  const inG = room.gaps.find(g => g.role === 'in' || g.role === 'back'); for (const [x, y] of inG.tiles) { q.push([x, y]); seen.add(x + ',' + y); }
  while (q.length) { const [x, y] = q.pop(); for (const [i, j] of [[1,0],[-1,0],[0,1],[0,-1]]) { const a = x + i, b = y + j, k = a + ',' + b; if (a < 0 || b < 0 || a >= room.w || b >= room.h || seen.has(k) || G[b][a]) continue; seen.add(k); q.push([a, b]); } }
  const near = (x, y) => [[0,0],[1,0],[-1,0],[0,1],[0,-1]].some(([i, j]) => seen.has((Math.round(x) + i) + ',' + (Math.round(y) + j))), bad = [];
  for (const g of room.gaps) if (!g.tiles.some(([x, y]) => seen.has(x + ',' + y))) bad.push('gap ' + g.role);
  for (const s of room.spawns) if (!near(s.x, s.y)) bad.push('spawn ' + s.k + ' ' + s.x + ',' + s.y);
  for (const nd of room.nodes) if (!near(nd.x, nd.y)) bad.push('node ' + nd.k);
  for (const k of ['extract', 'rescue']) if (room[k] && !near(room[k][0], room[k][1])) bad.push(k);
  const N = S.run.graph.nodes[S.run.node];
  const pt = [sc.p.tx, sc.p.ty]; if (!seen.has(pt[0] + ',' + pt[1])) bad.push('you start off the floor'); const e = rwValid(room); if (e) bad.push(e);
  return { depth: S.run.depth, node: S.run.node, tpl: room.tpl, size: room.w + 'x' + room.h, kind: room.kind, planned: N.kind, flav: room.flav, exits: room.exits.map(g => g.to), to: N.to, extract: !!room.extract, foes: room.spawns.length, bad }; })()"""

# every template, 720 rooms each: how often the first try is good, and that the room handed back is always valid
SWEEP = r"""(()=>{ const out={}; window.rwMk=(tpl,d,seed)=>{ const T0=RW_TPL[tpl], nodes={}; const two=RW_BRANCH.includes(d); nodes.X={id:'X',d,kind:T0.kind,flav:['ore','forage','wood','danger',null][seed%5],seed,to:two?['A','B']:['A'],tpl:T0.classic?null:tpl}; nodes.A={id:'A',d:d+1,kind:'clearing',flav:'ore',seed:1,to:[]}; nodes.B={id:'B',d:d+1,kind:'pond',flav:'forage',seed:2,to:[]}; return {seed, depth:d, node:'X', flav:{}, rooms:{}, got:{}, shrines:{}, kills:0, gold0:0, xp0:0, lv0:1, path:['X'], graph:{v:2,start:'X',nodes}}; };
 for (const T0 of Object.values(RW_TPL)) { if (T0.classic) continue; const o=out[T0.id]={n:0, first:0, fallback:0, why:{}, foes:0};
  for (const d of [2,3,4,5,6,7]) { if (T0.single && RW_BRANCH.includes(d)) continue; for (let s=1;s<=120;s++) { window._rwBad=[]; const R=rwMk(T0.id,d,s*7919+d); let room; try { room=rwRoom(R,d,false); } catch(e) { o.why['ERR '+e.message]=(o.why['ERR '+e.message]||0)+1; continue; }
     o.n++; if (!_rwBad.length) o.first++; if (!room.tpl) o.fallback++; for (const b of _rwBad) o.why[b[3]]=(o.why[b[3]]||0)+1; o.foes+=room.spawns.length; const e2=rwValid(room); if (e2) o.why['FINAL '+e2]=(o.why['FINAL '+e2]||0)+1; } } o.foes=+(o.foes/o.n).toFixed(1); }
 return JSON.stringify(out); })()"""

# into the shrine's side room and back out of a room with a side door
SIDE = """(async () => { const wait = ms => new Promise(r => setTimeout(r, ms)), out = [];
  for (const t of ['clearing_meadow', 'rocky_bowl', 'clearing_classic', 'pond_round']) { S.run = rwMk(t, 2, 4242); S.run.rooms['2'] = { taken: [], cleared: true }; window._rwArrive = 'start'; rwScene(); await wait(1800);
    let sc = game.scene.getScene('rootwood'); const side = !!sc.room.side; window._rwArrive = 'alcove'; rwScene(); await wait(1800); sc = game.scene.getScene('rootwood'); const a = sc.room.kind === 'alcove' && !sc.solidAt(sc.p.tx, sc.p.ty);
    window._rwArrive = 'side'; rwScene(); await wait(1800); sc = game.scene.getScene('rootwood'); out.push([t, side, a, !sc.solidAt(sc.p.tx, sc.p.ty) && sc.p.tx === sc.room.w - 2]); }
  S.run = null; return out; })()"""

async def boot(b, save):
    pg = await b.new_page(viewport={'width': 390, 'height': 844})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    await pg.add_init_script("localStorage.setItem('fmFarm2', %s)" % json.dumps(json.dumps(save)))
    await pg.goto(URL + '#play'); await pg.wait_for_timeout(4000)
    return pg, errs

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--no-sandbox', '--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'])
        # 1. route plans
        pg, errs = await boot(b, dict(BASE, intro='done'))
        g = await pg.evaluate(GRAPHS)
        check(not g['bad'], f"3,000 route plans valid ({g['bad'][:5]})"); check(g['same'] == 0, 'the same seed gives the same plan')
        check(g['distinct'] > 500, f"{g['distinct']} different plans in 3,000"); print('     kinds by depth:', json.dumps(g['kinds'], sort_keys=True))
        sw = json.loads(await pg.evaluate(SWEEP))
        for k, v in sw.items():
            check(v['fallback'] == 0 and not any(x.startswith(('ERR', 'FINAL')) for x in v['why']) and v['first'] >= v['n'] * .9, f"template {k}: {v['first']}/{v['n']} good first try, {v['fallback']} fell back {v['why'] or ''}")
        # 3. full runs
        for run in range(int(sys.argv[2]) if len(sys.argv) > 2 else 4):
            await pg.evaluate("S.villagers = S.villagers || {}; S.villagers.bram = 1; invAdd('wood_sword', 1); rwStart()"); await pg.wait_for_timeout(3500)
            for d in range(1, 9):
                r = await pg.evaluate(REACH)
                check(r['depth'] == d and r['kind'] == r['planned'] and not r['bad'] and r['exits'] == r['to'] and r['extract'] == (d in (4, 7)) and (d < 8 or r['kind'] == 'guardian'),
                      f"run {run} depth {d}: {r['tpl'] or r['kind'] + ' (classic)'} {r['size']}{' / ' + r['flav'] if r['flav'] else ''}, {r['foes']} foes, exits {r['exits']} {r['bad'] or ''}")
                if d == 8: break
                await pg.evaluate("(pick) => { const sc = game.scene.getScene('rootwood'); sc.wilds.forEach(w => { if (w.en) w.hp = 0; }); sc.cleared = true; S.run.rooms[sc.roomKey].cleared = true; const ex = sc.room.exits; sc.nextDepth(ex[pick % ex.length]); }", run + d)
                await pg.wait_for_timeout(2600)
            await pg.evaluate("rwGoHome('extract')"); await pg.wait_for_timeout(3500)
            await pg.evaluate("closeModal()")
        side = await pg.evaluate(SIDE)
        check(all(a and b and c for _, a, b, c in side), f'side room and back in wide, large and standard rooms {side}')
        check(not errs, f'no errors in full runs {errs[:3]}'); await pg.close()
        # 2. the tutorial run
        pg, errs = await boot(b, dict(BASE, intro='gate'))
        await pg.evaluate("invAdd('wood_sword', 1); rwStart()"); await pg.wait_for_timeout(3500)
        kinds = []
        for d in range(1, 4):
            r = await pg.evaluate(REACH); kinds.append(r['kind']); check(r['depth'] == d and not r['bad'] and len(r['exits']) <= 1 and not r['extract'], f"tutorial depth {d}: {r['kind']}, {r['foes']} foes {r['bad'] or ''}")
            if d < 3:
                await pg.evaluate("(() => { const sc = game.scene.getScene('rootwood'); sc.wilds.forEach(w => { if (w.en) w.hp = 0; }); sc.cleared = true; S.run.rooms[sc.roomKey].cleared = true; sc.nextDepth(sc.room.exits[0]); })()"); await pg.wait_for_timeout(2600)
        t = await pg.evaluate("(() => { const sc = game.scene.getScene('rootwood'); return { tut: S.run.tut, rescue: !!sc.room.rescue, bram: !!sc.bram }; })()")
        check(kinds[0] == 'clearing' and kinds[2] == 'workshop' and t['tut'] == 1 and t['rescue'] and t['bram'], f'tutorial is clearing > {kinds[1]} > workshop with Bram caged')
        check(not errs, f'no errors in the tutorial {errs[:3]}')
        await b.close()
    print('\n' + ('ALL PASSED' if not fails else f'{len(fails)} FAILED:\n  ' + '\n  '.join(fails)))
    sys.exit(1 if fails else 0)
asyncio.run(main())
