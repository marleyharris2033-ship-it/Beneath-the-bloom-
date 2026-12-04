// ---------- Rootwood room templates (procedural expeditions, stage 3; 4 Dec 2026) ----------
// Each entry is plain data. The generator (rwBuild in expedition.js) carves the shape, adds the landmarks, then dresses the room and
// fills the sockets from the room's own seed; rwValid checks the result and the classic layout is the fallback.
//   kind      which kind of room this is a layout for (the route picks the kind first, then one of its templates)
//   w, h      size in tiles. 24x24 standard, 32x32 large, 40x24 wide, 16x32 long
//   classic   use the original generator for this kind (kept in the pool, and always the fallback)
//   single    only one way on fits (long rooms are too narrow for two): never used at a branch
//   d0, d1    the depths it may appear at
//   floor     open ground, as shapes: ['e', cx, cy, rx, ry] an ellipse with a ragged edge, ['r', x, y, w, h] a rectangle
//   wall      thickets put back inside the floor;   water   ponds (a path that has to cross becomes a causeway)
//   in / out / outs / side   where the ways in and on sit (left tile of a 4-tile gap; side is the y of the east door)
//   hub       where the paths meet;   via   points a path winds through on its way to the hub
//   feat      landmarks: ['log', x, y, length 2-4] ['boulder', x, y] ['wall', x, y] ['lantern'|'sign'|'crystal'|'rune'|'stones', x, y] ['forge'|'anvil', x, y]
//   spawns, nodes   sockets for foes and resources (the seed picks which are used);   cage, stone   where a rescue and the waystone go
// A template may be mirrored left to right (noflip: true stops that).
const RW_TPL = Object.fromEntries([
  { id: 'clearing_classic', kind: 'clearing', classic: true }, { id: 'logs_classic', kind: 'logs', classic: true }, { id: 'pond_classic', kind: 'pond', classic: true },
  { id: 'rocky_classic', kind: 'rocky', classic: true }, { id: 'ruins_classic', kind: 'ruins', classic: true }, { id: 'workshop_classic', kind: 'workshop', classic: true },
  { id: 'crossroads_classic', kind: 'crossroads', classic: true }, { id: 'roots_classic', kind: 'roots', classic: true }, { id: 'guardian_classic', kind: 'guardian', classic: true },

  // --- open clearings ---
  { id: 'clearing_twin', kind: 'clearing', w: 24, h: 24, floor: [['e', 8, 16, 6, 5.5], ['e', 16, 8, 6, 5.5]], hub: [12, 12],
    spawns: [[15, 6], [18, 8], [13, 9], [17, 11], [8, 13], [5, 15]], nodes: [[19, 6], [4, 17], [10, 18], [14, 5]] },
  { id: 'clearing_ring', kind: 'clearing', w: 24, h: 24, floor: [['e', 12, 12, 9.5, 9.5]], wall: [['e', 12, 11, 3, 2.6]], hub: [12, 18], via: [[5, 11], [19, 11]],
    spawns: [[6, 7], [18, 7], [4, 12], [20, 12], [8, 5], [16, 5]], nodes: [[12, 15], [7, 16], [17, 16], [12, 6]] },
  { id: 'clearing_meadow', kind: 'clearing', w: 40, h: 24, floor: [['e', 20, 12, 16.5, 8.6]], wall: [['e', 10, 9, 2, 1.6], ['e', 30, 14, 2, 1.6]], hub: [20, 13],
    feat: [['log', 14, 15, 3], ['log', 24, 8, 4]], spawns: [[8, 12], [13, 7], [20, 7], [27, 8], [32, 12], [25, 15], [15, 11]], nodes: [[6, 13], [34, 11], [20, 17], [17, 6], [28, 16]] },

  // --- fallen logs ---
  { id: 'logs_lanes', kind: 'logs', w: 24, h: 24, floor: [['e', 12, 12, 9.5, 9.5]], hub: [12, 12],
    feat: [['log', 5, 9, 4], ['log', 15, 9, 4], ['log', 9, 13, 3], ['log', 4, 16, 3], ['log', 16, 16, 4], ['log', 14, 6, 2]],
    spawns: [[7, 7], [17, 7], [12, 6], [6, 12], [18, 12], [12, 10]], nodes: [[5, 11], [19, 14], [9, 16], [16, 5]] },
  { id: 'logs_windfall', kind: 'logs', w: 40, h: 24, floor: [['e', 11, 12, 8.4, 8.4], ['e', 29, 12, 8.4, 8.4], ['r', 11, 9, 18, 6]], hub: [20, 12],
    feat: [['log', 7, 8, 4], ['log', 14, 15, 3], ['log', 17, 10, 2], ['log', 22, 13, 3], ['log', 27, 7, 4], ['log', 30, 15, 4], ['log', 5, 14, 3]],
    spawns: [[8, 11], [12, 6], [28, 10], [32, 13], [24, 10], [16, 13], [30, 6]], nodes: [[5, 10], [35, 12], [11, 17], [29, 17], [20, 9]] },

  // --- water ---
  { id: 'pond_round', kind: 'pond', w: 24, h: 24, floor: [['e', 12, 12, 9.6, 9.6]], water: [['e', 12, 10, 4.2, 3.2]], hub: [12, 18], via: [[5, 10], [19, 10]],
    spawns: [[5, 7], [19, 7], [4, 13], [20, 13], [9, 5], [15, 5]], nodes: [[7, 15], [17, 15], [12, 5], [12, 15]] },
  { id: 'pond_shore', kind: 'pond', w: 40, h: 24, floor: [['r', 4, 4, 32, 16], ['e', 20, 12, 17, 8.8]], water: [['e', 20, 7, 9, 3.2], ['e', 9, 15, 2.6, 2]], hub: [20, 15],
    feat: [['log', 27, 14, 3], ['boulder', 12, 9]], spawns: [[7, 8], [33, 8], [30, 12], [10, 11], [24, 13], [15, 13], [34, 14]], nodes: [[6, 12], [34, 16], [28, 17], [14, 17], [30, 9]], stone: [32, 6] },

  // --- rocky ground ---
  { id: 'rocky_ravine', kind: 'rocky', w: 16, h: 32, single: true, floor: [['r', 3, 3, 10, 26]], hub: [8, 15],
    feat: [['boulder', 3, 8], ['boulder', 10, 12], ['boulder', 4, 17], ['boulder', 11, 21], ['boulder', 4, 24], ['crystal', 12, 6], ['stones', 6, 10], ['stones', 9, 19]],
    spawns: [[6, 6], [10, 8], [5, 11], [8, 13], [6, 15], [10, 17], [7, 20], [11, 10]], nodes: [[12, 9], [3, 13], [12, 15], [3, 21]] },
  { id: 'rocky_bowl', kind: 'rocky', w: 32, h: 32, floor: [['e', 16, 16, 12.6, 12.6]], hub: [16, 18],
    feat: [['boulder', 9, 10], ['boulder', 21, 10], ['boulder', 7, 17], ['boulder', 23, 18], ['boulder', 12, 22], ['boulder', 19, 23], ['boulder', 15, 13], ['crystal', 16, 8], ['stones', 11, 15], ['stones', 20, 15]],
    spawns: [[10, 7], [22, 7], [6, 13], [26, 13], [13, 10], [19, 10], [16, 15], [9, 19], [23, 21]], nodes: [[16, 5], [5, 16], [27, 16], [12, 12], [21, 13], [9, 23]] },

  // --- old ruins ---
  { id: 'ruins_court', kind: 'ruins', w: 32, h: 32, floor: [['e', 16, 16, 12.6, 12.6], ['r', 8, 8, 16, 16]], hub: [16, 16],
    feat: [['wall', 8, 9], ['wall', 20, 9], ['wall', 6, 15], ['wall', 22, 15], ['wall', 8, 22], ['wall', 20, 22], ['lantern', 13, 12], ['lantern', 19, 12], ['lantern', 13, 20], ['lantern', 19, 20], ['rune', 16, 12], ['stones', 11, 17], ['stones', 21, 18], ['stones', 15, 23]],
    spawns: [[11, 11], [21, 11], [16, 9], [9, 17], [23, 17], [13, 15], [19, 15], [16, 6]], nodes: [[6, 12], [26, 12], [16, 14], [10, 24], [22, 24], [16, 20]] },
  { id: 'ruins_cloister', kind: 'ruins', w: 16, h: 32, single: true, floor: [['r', 3, 3, 10, 26]], hub: [8, 15],
    feat: [['wall', 3, 8], ['wall', 9, 13], ['wall', 3, 18], ['wall', 9, 23], ['lantern', 9, 8], ['lantern', 6, 13], ['lantern', 9, 18], ['rune', 4, 5], ['stones', 11, 10], ['stones', 5, 21]],
    spawns: [[7, 5], [11, 7], [5, 10], [10, 11], [6, 15], [11, 16], [5, 20]], nodes: [[12, 5], [3, 12], [12, 20], [3, 15]] },

  // --- the ruined workshop ---
  { id: 'workshop_yard', kind: 'workshop', w: 32, h: 24, floor: [['e', 16, 12, 12.6, 8.6]], hub: [16, 14], cage: [16, 7], stone: [21, 5],
    feat: [['wall', 9, 6], ['wall', 20, 6], ['wall', 6, 13], ['forge', 10, 11], ['anvil', 21, 10], ['lantern', 13, 9], ['lantern', 19, 9], ['stones', 12, 15], ['stones', 22, 14], ['stones', 17, 17]],
    spawns: [[13, 8], [19, 8], [8, 10], [24, 12], [11, 14], [21, 15], [16, 10]], nodes: [[6, 11], [26, 11], [9, 16], [23, 16]] },

  // --- a crossroads: two glades at the top, one on each way on ---
  { id: 'crossroads_fork', kind: 'crossroads', w: 24, h: 24, floor: [['e', 12, 16, 8, 5], ['e', 6, 8, 3.4, 4.6], ['e', 18, 8, 3.4, 4.6]], hub: [12, 15], stone: [20, 8], noflip: true,
    feat: [['sign', 13, 12], ['log', 10, 18, 3]], spawns: [[6, 7], [18, 7], [7, 10], [17, 10], [8, 14], [16, 14], [12, 13]], nodes: [[5, 16], [19, 16], [12, 19], [5, 6]] },

  // --- a winding tunnel of roots ---
  { id: 'roots_bend', kind: 'roots', w: 16, h: 32, single: true, floor: [['r', 3, 16, 7, 13], ['r', 6, 3, 7, 16]], in: 4, out: 8, hub: [8, 17], via: [[6, 23], [10, 9]],
    feat: [['log', 3, 21, 2], ['log', 10, 12, 2], ['log', 6, 7, 2], ['stones', 5, 19], ['stones', 9, 6]], spawns: [[8, 6], [11, 9], [7, 11], [10, 14], [5, 18], [8, 20], [11, 5]], nodes: [[12, 7], [3, 24], [12, 14], [3, 18]] },
].map(t => [t.id, t]));
