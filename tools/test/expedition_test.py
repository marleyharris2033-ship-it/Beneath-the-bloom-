"""Expedition regression tests (procedural expeditions, stages 1-2).
Usage: serve docs/ (python3 -m http.server 8765 in docs/), then: python3 tools/test/expedition_test.py [url]
Checks: 0) every room template over 720 seeds; 1) 3,000 route plans are valid, reproducible and varied; 2) the tutorial run (3 rooms, Bram, home);
3) whole webs explored: every room entered, cleared, left by every passage and walked back into; rooms match the plan, stay cleared, and give no hint of what lies beyond."""
import sys, asyncio, json
from playwright.async_api import async_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/'
BASE = {"v": 2, "mapV": 2, "named": True, "day": 3, "time": 600, "mon": {"name": "Flickit", "sp": "flickit", "lv": 5, "xp": 0, "hp": 50, "job": None}}
fails = []
def check(ok, msg):
    print(('ok   ' if ok else 'FAIL ') + msg)
    if not ok: fails.append(msg)

GRAPHS = """(() => { const out = { bad: [], rooms: 0, dead: 0, two: 0, shapes: {}, same: 0, n: 3000, lateRescue: 0 };
  for (let s = 1; s <= out.n; s++) { const seed = s * 7919 + 13, o = { tut: 0, rescue: s % 3 === 0 }, G = rwGraph(seed, o), e = rwGraphCheck(G, 0, o.rescue); if (e) out.bad.push([seed, e]);
    if (JSON.stringify(G) !== JSON.stringify(rwGraph(seed, o))) out.same++;
    const L = Object.values(G.nodes); out.rooms += L.length; out.dead += L.filter(n => n.dead).length; out.two += L.filter(n => n.to.length === 2).length;
    out.shapes[L.map(n => n.id + n.kind + (n.flav || '') + n.to.join('')).join(',')] = 1;
    if (o.rescue && L.some(n => n.kind === 'workshop' && n.d >= 6)) out.lateRescue++;
    if (Object.keys(G.nodes).length < 12) out.bad.push([seed, 'fell back to the safe route']); }
  for (let s = 1; s <= 300; s++) { const e = rwGraphCheck(rwGraph(s, { tut: 1 }), 1); if (e) out.bad.push([s, 'tut ' + e]); const e3 = rwGraphCheck(rwGraphSafe(s, { rescue: true }), 0, true); if (e3) out.bad.push([s, 'safe ' + e3]); }
  out.distinct = Object.keys(out.shapes).length; delete out.shapes; return out; })()"""

# walk the whole web: into every room, clear it, down every passage, and back out again the way we came
EXPLORE = """(async () => { const wait = ms => new Promise(r => setTimeout(r, ms)), log = [], bad = [], sc0 = () => game.scene.getScene('rootwood'), N = S.run.graph.nodes;
  const settle = async () => { await wait(900); for (let i = 0; i < 80 && (!sc0().room || sc0().going || sc0().room.node !== S.run.node || !sc0().p || sc0().p.tx == null); i++) await wait(150); await wait(250); };
  const visit = async (id, from) => { let sc = sc0(); const room = sc.room, n = N[id];
    if (S.run.node !== id || room.node !== id || S.run.depth !== n.d) bad.push('wrong room at ' + id);
    const e = rwValid(room); if (e) bad.push(id + ' ' + e); if (sc.solidAt(sc.p.tx, sc.p.ty)) bad.push(id + ' arrive in a wall');
    if (room.kind !== n.kind || room.exits.map(g => g.to).join() !== n.to.join() || !!room.extract !== [4, 7].includes(n.d) || !!room.side !== !!n.shrine) bad.push(id + ' does not match the plan');
    if (room.exits.some(g => g.flav || g.sign)) bad.push(id + ' shows where a passage goes');
    if (!sc.cleared && !room.spawns.length && !room.trial) bad.push(id + ' has no foes');
    log.push(id + ':' + (room.tpl || room.kind) + (n.dead ? ' (dead end)' : ''));
    sc.wilds.forEach(w => { if (w.en) w.hp = 0; }); sc.wilds = sc.wilds.filter(w => !w.en); sc.afterClear(true); if (!S.run.rooms[sc.roomKey].cleared) bad.push(id + ' not saved as cleared');
    for (const t of n.to) { sc = sc0(); if (S.run.rooms[t] && S.run.rooms[t].cleared) continue; const g = sc.room.exits.find(q => q.to === t); if (!g) { bad.push(id + ' has no passage to ' + t + ': in ' + S.run.node + '/' + sc.room.node + ' exits ' + sc.room.exits.map(q => q.to) + ' kind ' + sc.room.kind + ' tpl ' + sc.room.tpl + ' modal ' + modalOpen()); return; } if (!g.open) bad.push(id + ' passage shut'); sc.nextDepth(g); await settle(); await visit(t, id);
      sc0().goBack(); await settle(); sc = sc0(); if (S.run.node !== id) bad.push('back from ' + t + ' landed in ' + S.run.node); const bg = sc.room.exits.find(q => q.to === t); if (!bg) { bad.push('back from ' + t + ' to ' + id + ': node ' + S.run.node + ' room ' + sc.room.node + ' from ' + JSON.stringify(S.run.from) + ' modal ' + modalOpen() + ' going ' + sc.going); return; }
      if (sc.p.tx !== bg.at + 1 || sc.p.ty !== 1 || sc.solidAt(sc.p.tx, sc.p.ty)) bad.push('back from ' + t + ' not at its passage'); if (!sc.cleared || sc.wilds.some(w => w.en && w.hp > 0)) bad.push(id + ' was not still cleared'); } };
  await settle(); await visit(S.run.graph.start, null);
  const all = Object.keys(N).length, seen = Object.keys(N).filter(id => S.run.rooms[id] && S.run.rooms[id].cleared).length; if (seen !== all) bad.push('only reached ' + seen + ' of ' + all);
  return { rooms: all, dead: Object.values(N).filter(n => n.dead).length, log: log.join(' > '), bad }; })()"""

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
SWEEP = r"""(()=>{ const out={}; window.rwMk=(tpl,d,seed)=>{ const T0=RW_TPL[tpl], nodes={}; const two=RW_BRANCH.includes(d); nodes.X={id:'X',d,kind:T0.kind,flav:['ore','forage','wood','danger',null][seed%5],seed,to:two?['A','B']:(seed%7===0?[]:['A']),dead:!two&&seed%7===0,shrine:d===2||d===6,tpl:T0.classic?null:tpl}; nodes.A={id:'A',d:d+1,kind:'clearing',flav:'ore',seed:1,to:[]}; nodes.B={id:'B',d:d+1,kind:'pond',flav:'forage',seed:2,to:[]}; return {seed, depth:d, node:'X', flav:{}, rooms:{}, got:{}, shrines:{}, kills:0, gold0:0, xp0:0, lv0:1, path:['X'], from:{}, graph:{v:3,start:'X',nodes}}; };
 for (const T0 of Object.values(RW_TPL)) { if (T0.classic) continue; const o=out[T0.id]={n:0, first:0, fallback:0, why:{}, foes:0};
  for (const d of [2,3,4,5,6,7]) { if (T0.single && RW_BRANCH.includes(d)) continue; for (let s=1;s<=120;s++) { window._rwBad=[]; const R=rwMk(T0.id,d,s*7919+d); let room; try { room=rwRoom(R,d,false); } catch(e) { o.why['ERR '+e.message]=(o.why['ERR '+e.message]||0)+1; continue; }
     o.n++; if (!_rwBad.length) o.first++; if (!room.tpl) o.fallback++; for (const b of _rwBad) o.why[b[3]]=(o.why[b[3]]||0)+1; o.foes+=room.spawns.length; const e2=rwValid(room); if (e2) o.why['FINAL '+e2]=(o.why['FINAL '+e2]||0)+1; } } o.foes=+(o.foes/o.n).toFixed(1); }
 return JSON.stringify(out); })()"""

# into the shrine's side room and back out of a room with a side door
SIDE = """(async () => { const wait = ms => new Promise(r => setTimeout(r, ms)), out = [];
  for (const t of ['clearing_meadow', 'rocky_bowl', 'clearing_classic', 'pond_round']) { S.run = rwMk(t, 2, 4242); S.run.rooms['X'] = { taken: [], cleared: true }; window._rwArrive = 'start'; rwScene(); await wait(1800);
    let sc = game.scene.getScene('rootwood'); const side = !!sc.room.side; window._rwArrive = 'alcove'; rwScene(); await wait(1800); sc = game.scene.getScene('rootwood'); const a = sc.room.kind === 'alcove' && !sc.solidAt(sc.p.tx, sc.p.ty);
    window._rwArrive = 'side'; rwScene(); await wait(1800); sc = game.scene.getScene('rootwood'); out.push([t, side, a, !sc.solidAt(sc.p.tx, sc.p.ty) && sc.p.tx === sc.room.w - 2]); }
  S.run = null; return out; })()"""

# the trapped Fablemon: where and what, over 3,000 runs
CREATURES = """(() => { const by = {}, depth = {}, bad = []; let fabled = 0, fits = 0;
  for (let s = 1; s <= 3000; s++) { const G = rwGraph(s * 104729 + 7, { tut: 0, rescue: s % 4 === 0 }), c = Object.values(G.nodes).filter(n => n.creature); if (c.length !== 1) { bad.push(s); continue; }
    const n = c[0], q = RW_CREATURES.find(q => q.sp === n.creature.sp); by[q.sp] = (by[q.sp] || 0) + 1; depth[n.d] = (depth[n.d] || 0) + 1; if (n.creature.fabled) fabled++; if (q.kinds.includes(n.kind)) fits++; if (n.d < 6 || n.d > 7 || n.d < q.d0 || n.d > q.d1) bad.push(s); }
  return { by, depth, fabled, fits, bad, forms: RW_LINES.every(L => L[0].every((nm, i) => { const P = SPECIES[nm.toLowerCase()]; return P && P.stage === i + 1 && JOBS[P.type] && ROLES[P.role] && (P.art ? SPECIES[P.art] && P.standin : ASSETS['mon_' + nm.toLowerCase()]) && (i === 2 ? !P.evo : SPECIES[P.evo[0]] && P.evo[1] === (i ? 40 : 20)); })) }; })()"""

# walk to the trapped Fablemon, free it, and check it is given exactly once
RESCUE = """(async () => { const wait = ms => new Promise(r => setTimeout(r, ms)), sc0 = () => game.scene.getScene('rootwood'), N = S.run.graph.nodes, bad = [], out = {};
  const settle = async () => { await wait(900); for (let i = 0; i < 80 && (!sc0().room || sc0().going || sc0().room.node !== S.run.node || !sc0().p || sc0().p.tx == null); i++) await wait(150); await wait(250); };
  const target = Object.values(N).find(n => n.creature), par = {}; for (const n of Object.values(N)) for (const t of n.to) if (!par[t]) par[t] = n.id;
  const route = []; for (let id = target.id; id; id = par[id]) route.unshift(id);
  const clear = () => { const sc = sc0(); sc.wilds.forEach(w => { if (w.en) w.hp = 0; }); sc.wilds = sc.wilds.filter(w => !w.en); sc.afterClear(true); };
  await settle(); for (const id of route.slice(1)) { clear(); const sc = sc0(); sc.nextDepth(sc.room.exits.find(g => g.to === id)); await settle(); }
  let sc = sc0(); const C = sc.room.creature; out.sp = target.creature.sp; out.kind = target.kind; out.depth = target.d;
  if (!C || !sc.crit || C.sp !== target.creature.sp) bad.push('no cage in the room'); if (!sc.room.spawns.some(q => q.k === 'en_orc_grunt')) bad.push('no captor');
  if (sc.room.grid[C.y][C.x] !== 3) bad.push('cage tile not blocked'); const before = monAll().length;
  sc.freeCreature(); if (monAll().length !== before || target.creature.done) bad.push('freed before its captors were beaten');
  clear(); sc.freeCreature(); await wait(300); if (!target.creature.done) bad.push('not marked freed'); document.querySelector('#mClose').click(); await wait(400);
  out.team = (S.team || []).map(c => c.sp + ' L' + c.lv); if (monAll().length !== before + 1 || !S.team.some(c => c.sp === out.sp)) bad.push('not added to the team');
  sc.freeCreature(); await wait(200); if (monAll().length !== before + 1) bad.push('given twice');
  if (sc.room.grid[C.y][C.x] !== 0) bad.push('cage tile still blocked');
  // out and back in: no cage, nothing more to give; the room is the same shape
  const g0 = JSON.stringify(sc.room.grid.map(r => r.map(v => v === 3 ? 0 : v))); sc.goBack(); await settle(); sc = sc0(); sc.nextDepth(sc.room.exits.find(g => g.to === target.id)); await settle(); sc = sc0();
  if (sc.crit) bad.push('cage is back'); if (monAll().length !== before + 1) bad.push('given again on return'); if (sc.room.grid[C.y][C.x] !== 0) bad.push('freed tile blocked on return');
  // swap it out to fight, then a full team: the choice of who goes home
  const first = S.mon.name; monSwap(S.team.findIndex(c => c.sp === out.sp)); if (S.mon.sp !== out.sp || !S.team.some(c => c.name === first) || sc.mspr.texture.key !== monTex(monSp())) bad.push('swap failed'); out.active = S.mon.name + ' hp ' + S.mon.hp + '/' + monMax();
  S.team.push(monNew('acorrel', 5)); monGrant(monNew('duskowl', 6)); await wait(300); const btns = [...document.querySelectorAll('#mbox [data-w]')]; if (btns.length !== 3) bad.push('no choice when the team is full'); else { btns[1].click(); await wait(200); }
  if (S.team.length !== 2 || !S.team.some(c => c.sp === 'duskowl') || (S.ranch || []).length !== 1) bad.push('choice not applied'); out.ranch = (S.ranch || []).map(c => c.name);
  out.ids = new Set(monAll().map(c => c.id)).size === monAll().filter(c => c.id).length; out.summary = /Bloombeasts freed/.test(rwSummary('extract'));
  return { out, bad }; })()"""

async def boot(b, save):
    pg = await b.new_page(viewport={'width': 390, 'height': 844})
    errs = []; pg.on('pageerror', lambda e: errs.append((getattr(e, 'stack', None) or str(e))[:500]))
    await pg.add_init_script("localStorage.setItem('fmFarm2', %s)" % json.dumps(json.dumps(save)))
    await pg.goto(URL + '#play'); await pg.wait_for_timeout(4000)
    return pg, errs

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--no-sandbox', '--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'])
        # 1. route plans
        pg, errs = await boot(b, dict(BASE, intro='done'))
        g = await pg.evaluate(GRAPHS)
        check(not g['bad'], f"3,000 route webs valid ({g['bad'][:5]})"); check(g['same'] == 0, 'the same seed gives the same web')
        check(g['distinct'] > 2900, f"{g['distinct']} different webs in 3,000; {g['rooms'] / 3000:.1f} rooms, {g['dead'] / 3000:.1f} dead ends and {g['two'] / 3000:.1f} forks a run")
        check(g['lateRescue'] == 1000, f"a villager still to rescue is always at depth 6 or 7 ({g['lateRescue']}/1000)")
        sw = json.loads(await pg.evaluate(SWEEP))
        for k, v in sw.items():
            check(v['fallback'] == 0 and not any(x.startswith(('ERR', 'FINAL')) for x in v['why']) and v['first'] >= v['n'] * .9, f"template {k}: {v['first']}/{v['n']} good first try, {v['fallback']} fell back {v['why'] or ''}")
        cr = await pg.evaluate(CREATURES)
        check(not cr['bad'] and cr['forms'] and len(cr['by']) == 5, f"one trapped Fablemon a run at depth 6-7, all 5 of the Rootwood's caged ({len(cr['by'])}) and their forms defined {cr['bad'][:5]}")   # five a region since 11 Dec 2026
        print('     species:', json.dumps(cr['by'], sort_keys=True), '| depths', cr['depth'], '| in a room it likes', cr['fits'], '| fabled', cr['fabled'])
        # 3. full runs
        for run in range(int(sys.argv[2]) if len(sys.argv) > 2 else 3):
            await pg.evaluate("S.villagers = S.villagers || {}; S.villagers.bram = 1; invAdd('wood_sword', 1); rwStart()"); await pg.wait_for_timeout(2500)
            try: r = await pg.evaluate(EXPLORE)
            except Exception as e: r = {'rooms': 0, 'dead': 0, 'log': '', 'bad': [str(e)[:300]]}
            if errs: print('     page errors:', errs[:4])
            check(not r['bad'], f"run {run}: explored all {r['rooms']} rooms ({r['dead']} dead ends), there and back {r['bad'][:6] or ''}"); print('     ' + r['log'])
            await pg.evaluate("rwGoHome('extract')"); await pg.wait_for_timeout(3500); await pg.evaluate("closeModal()")
        await pg.evaluate("S.villagers = S.villagers || {}; S.villagers.bram = 1; rwStart()"); await pg.wait_for_timeout(2500)
        rs = await pg.evaluate(RESCUE)
        check(not rs['bad'] and rs['out']['ids'] and rs['out']['summary'], f"rescue: {rs['out']} {rs['bad'] or ''}")
        await pg.evaluate("closeModal(); rwGoHome('extract')"); await pg.wait_for_timeout(3500); await pg.evaluate("closeModal()")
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
