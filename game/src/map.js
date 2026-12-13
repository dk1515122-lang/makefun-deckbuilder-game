// map.js — the lighthouse stair: a branching map of rooms per act.
// Twelve floors of choices climb to the act boss. Every path is walkable
// (each room leads upward, each upper room can be reached), and room kinds
// follow the house rules: fights early, treasure mid-climb, a rest before
// the boss, elites where the brave can reach them.

export const FLOORS_PER_ACT = 12;
export const MAP_COLUMNS = 7;

export const NODE_KINDS = {
  fight: { label: 'Fight', icon: 'swords', hint: 'A drowned thing bars the stair.' },
  elite: { label: 'Elite', icon: 'skull', hint: 'Something old and strong. It guards a relic.' },
  event: { label: 'Mystery', icon: 'question', hint: 'A strange room. Anything could be inside.' },
  rest: { label: 'Rest', icon: 'campfire', hint: 'A dry landing. Heal, or forge a card brighter.' },
  shop: { label: 'Shop', icon: 'coin', hint: 'The tide-merchant sells what the sea gave up.' },
  treasure: { label: 'Treasure', icon: 'chest', hint: 'A sea-chest, unguarded. Probably.' },
  boss: { label: 'Boss', icon: 'crown', hint: 'The top of this act. The light, or the dark.' },
};

/**
 * Generate one act's map. Returns { floors: node[][], boss } where a node is
 * { id, floor, col, kind, next: [nodeId…], visited, available }.
 */
export function generateActMap(rng, act) {
  const floors = [];
  let id = 0;
  for (let floor = 0; floor < FLOORS_PER_ACT; floor++) {
    const count = floor === 0 ? 3 : rng.int(3, 5);
    const cols = rng.sample([...Array(MAP_COLUMNS).keys()], count).sort((a, b) => a - b);
    floors.push(cols.map((col) => ({
      id: id++, floor, col, kind: 'fight', next: [], visited: false, available: floor === 0,
    })));
  }
  const boss = { id: id++, floor: FLOORS_PER_ACT, col: 3, kind: 'boss', next: [], visited: false, available: false };

  // Wire each floor to the next: nearest neighbours first, then patch any
  // orphan so every room is reachable and every room leads somewhere.
  const wire = (lower, upper) => {
    for (const node of lower) {
      const sorted = upper.slice().sort((a, b) => Math.abs(a.col - node.col) - Math.abs(b.col - node.col));
      node.next.push(sorted[0].id);
      if (sorted[1] && rng.chance(0.45)) node.next.push(sorted[1].id);
    }
    for (const up of upper) {
      if (!lower.some((n) => n.next.includes(up.id))) {
        const nearest = lower.slice().sort((a, b) => Math.abs(a.col - up.col) - Math.abs(b.col - up.col))[0];
        if (!nearest.next.includes(up.id)) nearest.next.push(up.id);
      }
    }
    for (const node of lower) node.next = [...new Set(node.next)];
  };
  for (let floor = 0; floor < FLOORS_PER_ACT - 1; floor++) wire(floors[floor], floors[floor + 1]);
  for (const node of floors[FLOORS_PER_ACT - 1]) node.next = [boss.id];

  assignKinds(rng, floors, act);
  return { floors, boss, act };
}

/** Paint room kinds onto a wired map, honouring the placement rules. */
function assignKinds(rng, floors, act) {
  const all = floors.flat();
  for (const node of all) {
    if (node.floor === 0) node.kind = 'fight';
    else if (node.floor === FLOORS_PER_ACT - 1) node.kind = 'rest';
    else if (node.floor === 5) node.kind = rng.chance(0.5) ? 'treasure' : 'fight';
    else {
      node.kind = rng.weighted([
        ['fight', 46], ['event', 20], ['elite', node.floor >= 3 ? 13 : 0],
        ['rest', 11], ['shop', 10],
      ]);
    }
  }
  // Guarantee the act offers at least two elites, a shop and two rests
  // somewhere a path can actually reach (they all can, by construction).
  const ensure = (kind, atLeast, floorRange) => {
    let have = all.filter((n) => n.kind === kind).length;
    const candidates = rng.shuffled(all.filter(
      (n) => n.kind === 'fight' && n.floor >= floorRange[0] && n.floor <= floorRange[1],
    ));
    while (have < atLeast && candidates.length) {
      candidates.pop().kind = kind;
      have++;
    }
  };
  ensure('elite', 2, [3, 10]);
  ensure('shop', 1, [2, 10]);
  ensure('rest', 2, [4, 10]);
  ensure('treasure', 1, [5, 5]);
  void act;
}

/** Every node of a map, boss included, as one flat list. */
export function allNodes(map) {
  return [...map.floors.flat(), map.boss];
}

/** Look a node up by id. */
export function nodeById(map, id) {
  return allNodes(map).find((n) => n.id === id) || null;
}

/**
 * Mark where the Keeper stands: the visited node and the rooms one step
 * above it become the only available choices.
 */
export function advanceTo(map, nodeId) {
  const node = nodeById(map, nodeId);
  for (const n of allNodes(map)) n.available = false;
  node.visited = true;
  for (const nextId of node.next) {
    const next = nodeById(map, nextId);
    if (next) next.available = true;
  }
  return node;
}

/** True when every room can reach the boss (checked by the test suite). */
export function bossReachableFromAll(map) {
  const byId = new Map(allNodes(map).map((n) => [n.id, n]));
  const reaches = (node, seen) => {
    if (node.kind === 'boss') return true;
    if (seen.has(node.id)) return false;
    seen.add(node.id);
    return node.next.some((id) => reaches(byId.get(id), seen));
  };
  return allNodes(map).every((n) => reaches(n, new Set()));
}

/** Count rooms by kind, for the map legend and balance checks. */
export function kindCounts(map) {
  const counts = {};
  for (const n of allNodes(map)) counts[n.kind] = (counts[n.kind] || 0) + 1;
  return counts;
}
