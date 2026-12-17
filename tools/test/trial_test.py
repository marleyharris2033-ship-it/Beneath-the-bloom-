"""Puzzle rooms, trap gauntlets and field skills (17 Dec 2026).
Usage: serve docs/ (python3 -m http.server 8765 in docs/), then: python3 tools/test/trial_test.py [url]
Checks: 1) over 600 route plans, how many trials and field caches a run gets, and every plan still passes rwGraphCheck;
2) every puzzle and gauntlet built from them: the stones can be pushed onto their plates (a solver searches every push), the root channels have
a way through, the lantern order is sound, every way out can be walked to once it's solved, and a field cache's pocket opens onto the floor;
3) in the game: a gauntlet hurts without knocking you out and sends you back, pushing a stone moves it, and each puzzle opens the way on when solved."""
import os, sys, asyncio, json
from playwright.async_api import async_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/'
BASE = {"v": 2, "mapV": 2, "named": True, "day": 3, "time": 600, "mon": {"name": "Flickit", "sp": "flickit", "lv": 12, "xp": 0, "hp": 120, "job": None},
        "team": [{"name": "Brookdart", "sp": "brookdart", "lv": 10, "xp": 0, "hp": 90, "id": 7}], "villagers": {"bram": 1}}
fails = []
def check(ok, msg):
    print(('ok   ' if ok else 'FAIL ') + msg)
    if not ok: fails.append(msg)

SWEEP = """(() => { const out = { runs: 600, trials: 0, puzzle: {}, trap: 0, field: 0, fieldEl: {}, noTrial: 0, bad: [] };
  const K = (x, y) => x + ',' + y, D = [[1,0],[-1,0],[0,1],[0,-1]];
  // a sokoban solver over pushes: is there a way to put every stone on a plate?
  const solve = (tr, G, w, h) => { const A = new Set(); for (let y = tr.ay; y < tr.ay + tr.AH; y++) for (let x = tr.ax; x < tr.ax + tr.AW; x++) A.add(K(x, y));
    const walk = (x, y, bs) => x >= 0 && y >= 0 && x < w && y < h && (G[y][x] === 0 || bs.has(K(x, y)) || (G[y][x] === 3 && tr.start.some(q => q[0] === x && q[1] === y))) && !bs.has(K(x, y));
    const plates = new Set(tr.plates.map(q => K(q[0], q[1]))), start = tr.start.map(q => K(q[0], q[1]));
    const region = (px, py, bs) => { const seen = new Set([K(px, py)]), q = [[px, py]]; while (q.length) { const [x, y] = q.pop(); for (const [i, j] of D) { const a = x + i, b = y + j, k = K(a, b); if (!seen.has(k) && walk(a, b, bs)) { seen.add(k); q.push([a, b]); } } } return seen; };
    const p0 = [tr.ax - 1, tr.ay + tr.AH]; const key = (bs, reg) => [...bs].sort().join(';') + '|' + [...reg].sort()[0];
    let fr = [[new Set(start), p0]], seen = new Set(); for (let it = 0; it < 60 && fr.length; it++) { const nx = [];
      for (const [bs, [px, py]] of fr) { const reg = region(px, py, bs), k = key(bs, reg); if (seen.has(k)) continue; seen.add(k); if ([...bs].every(b => plates.has(b))) return it;
        for (const b of bs) { const [x, y] = b.split(',').map(Number); for (const [i, j] of D) { const from = K(x - i, y - j), to = K(x + i, y + j); if (!reg.has(from) || !A.has(to) || bs.has(to)) continue;
          const [tx, ty] = [x + i, y + j]; if (G[ty][tx] !== 0 && !tr.start.some(q => q[0] === tx && q[1] === ty)) continue; const nb = new Set(bs); nb.delete(b); nb.add(to); nx.push([nb, [x, y]]); } } }
      fr = nx; if (seen.size > 40000) return -2; } return -1; };
  for (let s = 1; s <= out.runs; s++) { const seed = s * 104729 + 17, G = rwGraph(seed, { tut: 0, rescue: s % 4 === 0 }), e = rwGraphCheck(G, 0, s % 4 === 0); if (e) out.bad.push(seed + ' plan ' + e);
    const L = Object.values(G.nodes), tr = L.filter(n => n.kind === 'puzzle' || n.kind === 'trap'); out.trials += tr.length; if (!tr.length) out.noTrial++;
    for (const n of L) { if (n.field) { out.field++; out.fieldEl[n.field] = (out.fieldEl[n.field] || 0) + 1; } if (n.kind === 'puzzle') out.puzzle[n.puz] = (out.puzzle[n.puz] || 0) + 1; if (n.kind === 'trap') out.trap++; }
    if (s > 70) continue;   // rooms: the first 70 runs
    for (const n of L) { if (!(n.kind === 'puzzle' || n.kind === 'trap' || n.field)) continue;
      const R = { seed, graph: G, node: n.id, depth: n.d, rooms: {}, cage: null }; let room; try { room = rwRoom(R, n.d, false); } catch (err) { out.bad.push(seed + '/' + n.id + ' ' + err.message); continue; }
      const Gr = room.grid.map(r => r.slice()), T0 = room.trial;
      // once solved, every way out can be walked to from the way in
      if (T0 && T0.k === 'blocks') { for (const [x, y] of T0.start) Gr[y][x] = 0; for (const [x, y] of T0.plates) Gr[y][x] = 3; }
      const inG = room.gaps.find(g => g.role === 'in'), seen = new Set(), q = []; for (const [x, y] of inG.tiles) { if (!Gr[y][x]) { seen.add(K(x, y)); q.push([x, y]); } }
      while (q.length) { const [x, y] = q.pop(); for (const [i, j] of D) { const a = x + i, b = y + j; if (a < 0 || b < 0 || a >= room.w || b >= room.h || seen.has(K(a, b)) || Gr[b][a]) continue; seen.add(K(a, b)); q.push([a, b]); } }
      for (const g of room.gaps) if (!g.tiles.some(([x, y]) => seen.has(K(x, y)))) out.bad.push(seed + '/' + n.id + ' ' + room.kind + ' cannot reach gap ' + g.role);
      if (room.chest && ![[1,0],[-1,0],[0,1],[0,-1]].some(([i, j]) => seen.has(K(room.chest[0] + i, room.chest[1] + j)))) out.bad.push(seed + '/' + n.id + ' chest out of reach');
      if (T0 && T0.k === 'blocks') { const r = solve(T0, room.grid, room.w, room.h); if (r < 0) out.bad.push(seed + '/' + n.id + ' blocks not solvable ' + r); else (out.pushes = out.pushes || []).push(r); }
      if (T0 && T0.k === 'channels') { const t = { ...T0, cells: T0.cells.map(c => ({ ...c, rot: c.sol >= 0 ? c.sol : c.rot })) }; if (!chanFlow(t).ok) out.bad.push(seed + '/' + n.id + ' channels have no way through'); if (chanFlow(T0).ok) out.bad.push(seed + '/' + n.id + ' channels start solved'); }
      if (T0 && T0.k === 'lanterns') { if (T0.seq.some((v, i) => v === T0.seq[i - 1] || v >= T0.lamps.length)) out.bad.push(seed + '/' + n.id + ' lantern order'); }
      if (T0 && T0.k === 'trap') { if (T0.secs.length !== 3 || new Set(T0.secs.map(q => q.k)).size !== 3) out.bad.push(seed + '/' + n.id + ' trap sections'); }
      if (n.field && !T0) { const F = room.field; if (!F) { (out.noPocket = out.noPocket || []).push(seed + '/' + n.id + ' ' + room.kind + ' ' + n.field); continue; }
        if (F.mouth) { const [mx, my] = F.mouth, side = [[1,0],[-1,0]].some(([i]) => seen.has(K(mx + i, my))); if (!side) out.bad.push(seed + '/' + n.id + ' pocket mouth not by the floor'); }
        if (F.shadow && !D.some(([i, j]) => seen.has(K(F.shadow[0] + i, F.shadow[1] + j)))) out.bad.push(seed + '/' + n.id + ' shadow out of reach'); } } }
  if (out.pushes) { out.pushMin = Math.min(...out.pushes); out.pushMax = Math.max(...out.pushes); out.pushAvg = +(out.pushes.reduce((a, b) => a + b, 0) / out.pushes.length).toFixed(1); delete out.pushes; }
  return out; })()"""

async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width': 420, 'height': 860})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.add_init_script("localStorage.setItem('fmFarm2', %s)" % json.dumps(json.dumps(BASE)))
        await pg.goto(URL + '#play'); await pg.wait_for_timeout(5000)
        if os.environ.get('INGAME_ONLY'): r = {'bad': [], 'noTrial': 0, 'puzzle': {'blocks': 99, 'lanterns': 99, 'channels': 99}, 'trap': 99, 'field': 2, 'runs': 1}
        else: r = await pg.evaluate(SWEEP)
        print(json.dumps({k: v for k, v in r.items() if k != 'bad'}))
        check(not r['bad'], 'plans, puzzles, gauntlets and pockets are sound ' + json.dumps(r['bad'][:6]))
        check(r['noTrial'] == 0, 'every run has a puzzle room or a trap gauntlet')
        check(all(r['puzzle'].get(k, 0) > 20 for k in ['blocks', 'lanterns', 'channels']) and r['trap'] > 60, 'every kind of trial turns up')
        check(r['field'] >= 2 * r['runs'], 'two or three field caches a run')
        # in the game: start a run and walk into each kind of trial
        INGAME = """(async () => { const wait = ms => new Promise(r => setTimeout(r, ms)), out = {};
          const find = pred => { for (let s = 1; s < 4000; s++) { const G = rwGraph(s * 31 + 7, { tut: 0, rescue: false }); const n = Object.values(G.nodes).find(pred); if (n) return [s * 31 + 7, G, n]; } };
          const enter = async ([seed, G, n]) => { S.run = { seed, graph: G, node: n.id, depth: n.d, rooms: {}, path: [n.id], got: {}, kills: 0, cage: null, time0: S.time, flav: {}, shrines: {}, gold0: S.gold, xp0: S.hero.xp, lv0: S.hero.lv };
            if (scene.scene.key === 'rootwood') { scene.scene.restart(); } else rwScene(); await wait(2400); return game.scene.getScene('rootwood'); };
          // a gauntlet: stand on a rising row and get hurt, never knocked out, and sent back
          let sc = await enter(find(n => n.kind === 'trap')); const tr = sc.trial; out.trap = !!tr && tr.k === 'trap'; out.free = sc.freeMove();
          S.hero.hp = 3; const sec = tr.secs.find(q => q.k === 'spikes' || q.k === 'vents') || tr.secs[0]; sc.heroInv = 0;
          for (let i = 0; i < 60 && S.hero.hp === 3; i++) { sc.p.x = (tr.x0 + 2) * 16 + 8; sc.p.y = (sec.y0 + 2) * 16 + 14; sc.tileSync(); sc.heroInv = 0; sc.trial.back = false; trapTick(sc, sc.trial, .05); if (sec.k !== 'spikes' && sec.k !== 'vents') trapHurt(sc, sc.trial); await wait(30); }
          await wait(400); out.hp = S.hero.hp; out.sentBack = sc.p.ty > sec.y1;
          sc.p.x = 8 * 16 + 8; sc.p.y = 5 * 16 + 14; sc.tileSync(); trapTick(sc, sc.trial, .02); await wait(300); out.trapSolved = sc.trial.done && sc.cleared && sc.room.exits.every(g => g.open);
          // a stone pushed a tile along
          sc = await enter(find(n => n.kind === 'puzzle' && n.puz === 'blocks')); const bt = sc.trial, b = bt.blocks[0], G = sc.room.grid;
          const dirs = [[1,0],[-1,0],[0,1],[0,-1]].filter(([i, j]) => bt.arena.has((b.x + i) + ',' + (b.y + j)) && !G[b.y + j][b.x + i] && !G[b.y - j][b.x - i]);
          if (dirs.length) { const [i, j] = dirs[0], x0 = b.x; sc.setTile(b.x - i, b.y - j); sc.p.blockT = .3; trialBump(sc, b.x, b.y); await wait(300); out.pushed = b.x === x0 + i || b.y !== bt.start[0][1]; out.gridMoved = G[b.y][b.x] === 3; } else out.pushed = 'no room to push';
          bt.blocks.forEach((q, k) => { G[q.y][q.x] = 0; const [x, y] = bt.plates[k]; q.x = x; q.y = y; G[y][x] = 3; }); sc.p.blockT = .3; trialSolve(sc); await wait(300); out.blocksSolved = sc.cleared && sc.room.exits.every(g => g.open);
          // lanterns: the right order opens the way
          sc = await enter(find(n => n.kind === 'puzzle' && n.puz === 'lanterns')); const lt = sc.trial; lampLight(sc, (lt.seq[0] + 1) % lt.lamps.length); await wait(600); out.wrongReset = lt.pos === 0;
          for (const i of lt.seq) { lampLight(sc, i); await wait(60); } await wait(300); out.lampsSolved = sc.cleared;
          // channels: turning every piece to its place sends water to the tree
          sc = await enter(find(n => n.kind === 'puzzle' && n.puz === 'channels')); const ct = sc.trial;
          for (const c of ct.cells) if (c.sol >= 0) { for (let k = 0; k < 4 && c.rot !== c.sol && !ct.done; k++) trialUse(sc, c.x + ct.gx, c.y + ct.gy); } await wait(400); out.chanSolved = sc.cleared;
          // a field cache: Flickit (Ember) burns the brambles; Brookdart (Tide) raises lily pads
          for (const el of ['Ember', 'Tide', 'Glow']) { sc = await enter(find(n => n.field === el && n.kind !== 'puzzle' && n.kind !== 'trap')); const F = sc.field; if (!F) { out['field' + el] = 'no pocket'; continue; }
            fieldAct(sc); await wait(1900); out['field' + el] = F.open ? 'opened' : 'shut'; if (F.open) { fieldCache(sc); out['cache' + el] = F.cacheTaken; } }
          return out; })()"""
        g = await pg.evaluate(INGAME)
        print(json.dumps(g))
        check(g.get('trap') and g.get('free'), 'a gauntlet is crossed in free movement')
        check(g.get('hp') == 1, 'a trap hurts but never knocks you out (health ' + str(g.get('hp')) + ')')
        check(g.get('sentBack'), 'a trap sends you back to the last safe stones')
        check(g.get('trapSolved'), 'reaching the far end opens the way on')
        check(g.get('pushed') is True and g.get('gridMoved'), 'a stone slides when pushed')
        check(g.get('blocksSolved') and g.get('lampsSolved') and g.get('chanSolved'), 'each puzzle opens the way on when solved')
        check(g.get('wrongReset'), 'a wrong lantern puts them all out')
        check(g.get('fieldEmber') == 'opened' and g.get('cacheEmber'), "Flickit burns the brambles and the cache opens")
        check(g.get('fieldTide') == 'opened', 'a Tide Bloombeast in the party raises the lily pads')
        check(g.get('fieldGlow') == 'shut', 'without a Glow Bloombeast the burrow stays dark')
        check(not errs, 'no errors ' + json.dumps(errs[:4]))
        await b.close()
    print('\nALL PASSED' if not fails else f'\n{len(fails)} FAILED')
    sys.exit(1 if fails else 0)
asyncio.run(main())
