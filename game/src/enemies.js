// enemies.js — the drowned things that climb the lighthouse stairs.
// Each enemy is a small intent machine: a weighted move table the combat
// engine rolls one step ahead, so the player always sees what is coming
// (the telegraphed intent above its head) and can plan the hand around it.
// Move kinds: attack (n damage, hits times), block, buff (Kindled),
// debuff (Dim/Exposed/Frail on the Keeper), sear (burn the Keeper),
// heal, summon (call a lesser thing up the stairs).

export const ENEMY_DEFS = {
  brine_imp: {
    name: 'Brine Imp', hp: [20, 26], art: 'imp', scale: 0.82,
    blurb: 'It giggles through a mouthful of seawater.',
    moves: [
      { kind: 'attack', n: 5, weight: 5, label: 'Claw' },
      { kind: 'attack', n: 3, hits: 2, weight: 3, label: 'Scramble' },
      { kind: 'debuff', status: 'dim', n: 1, weight: 2, label: 'Spit Brine' },
    ],
  },
  glass_eel: {
    name: 'Glass Eel', hp: [22, 29], art: 'eel', scale: 0.9,
    blurb: 'You can see last week’s ships through it.',
    moves: [
      { kind: 'attack', n: 6, weight: 4, label: 'Lunge' },
      { kind: 'block', n: 8, weight: 3, label: 'Coil' },
      { kind: 'attack', n: 7, weight: 2, label: 'Shatterbite' },
    ],
  },
  drowned_chorister: {
    name: 'Drowned Chorister', hp: [29, 36], art: 'chorister', scale: 1.0,
    blurb: 'Still singing the hymn that sank the chapel.',
    moves: [
      { kind: 'attack', n: 6, weight: 4, label: 'Dirge Note' },
      { kind: 'buff', n: 2, weight: 2, label: 'Swell the Chorus' },
      { kind: 'debuff', status: 'frail', n: 1, weight: 2, label: 'Cold Verse' },
      { kind: 'heal', n: 6, weight: 1, label: 'Remember Air' },
    ],
  },
  kelp_hound: {
    name: 'Kelp Hound', hp: [26, 32], art: 'hound', scale: 0.95,
    blurb: 'All teeth and harbour rope.',
    moves: [
      { kind: 'attack', n: 4, hits: 2, weight: 4, label: 'Snap Snap' },
      { kind: 'attack', n: 9, weight: 3, label: 'Drag Under' },
      { kind: 'block', n: 7, weight: 2, label: 'Shake Off' },
    ],
  },
  lantern_moth: {
    name: 'Lantern Moth', hp: [19, 24], art: 'moth', scale: 0.8,
    blurb: 'It wants the light more than you do.',
    moves: [
      { kind: 'sear', n: 2, weight: 3, label: 'Wing Dust' },
      { kind: 'attack', n: 5, weight: 4, label: 'Flutter Cut' },
      { kind: 'debuff', status: 'exposed', n: 1, weight: 2, label: 'Dazzle' },
    ],
  },
  tide_widow: {
    name: 'Tide Widow', hp: [34, 42], art: 'widow', scale: 1.05,
    blurb: 'She counts the ships that did not come home.',
    moves: [
      { kind: 'attack', n: 8, weight: 4, label: 'Cold Embrace' },
      { kind: 'debuff', status: 'dim', n: 2, weight: 2, label: 'Grief' },
      { kind: 'block', n: 12, weight: 2, label: 'Veil of Foam' },
      { kind: 'attack', n: 5, hits: 3, weight: 2, label: 'Keening' },
    ],
  },
  rust_crab: {
    name: 'Rust Crab', hp: [37, 46], art: 'crab', scale: 1.0,
    blurb: 'Armoured in a century of wrecked hulls.',
    moves: [
      { kind: 'attack', n: 7, weight: 4, label: 'Hull Claw' },
      { kind: 'block', n: 14, weight: 3, label: 'Batten Down' },
      { kind: 'buff', n: 2, weight: 2, label: 'Sharpen' },
    ],
  },
  bell_wraith: {
    name: 'Bell Wraith', hp: [32, 39], art: 'wraith', scale: 1.0,
    blurb: 'The fog bell tolls itself, now.',
    moves: [
      { kind: 'attack', n: 10, weight: 3, label: 'Toll' },
      { kind: 'debuff', status: 'frail', n: 2, weight: 2, label: 'Muffled' },
      { kind: 'attack', n: 6, weight: 3, label: 'Clapper Strike' },
      { kind: 'sear', n: 3, weight: 2, label: 'Phosphor Breath' },
    ],
  },
  reef_golem: {
    name: 'Reef Golem', hp: [49, 60], art: 'golem', scale: 1.15,
    blurb: 'Coral grew around something that used to pray.',
    moves: [
      { kind: 'attack', n: 11, weight: 4, label: 'Reef Fist' },
      { kind: 'block', n: 16, weight: 2, label: 'Grow Over' },
      { kind: 'attack', n: 6, hits: 2, weight: 3, label: 'Twin Breakers' },
    ],
  },
  storm_petrel: {
    name: 'Storm Petrel', hp: [24, 31], art: 'petrel', scale: 0.85,
    blurb: 'It rides the gale through broken glass.',
    moves: [
      { kind: 'attack', n: 5, hits: 2, weight: 4, label: 'Wing Slash' },
      { kind: 'buff', n: 3, weight: 2, label: 'Catch the Gale' },
      { kind: 'attack', n: 10, weight: 2, label: 'Dive' },
    ],
  },
};

/** Elites: bigger, meaner, and they guard a relic. */
export const ELITE_DEFS = {
  admiral_drowned: {
    name: 'The Drowned Admiral', hp: [78, 88], art: 'admiral', scale: 1.25,
    blurb: 'His fleet is the reef now. He still gives orders.',
    moves: [
      { kind: 'attack', n: 10, weight: 4, label: 'Broadside' },
      { kind: 'summon', summon: 'brine_imp', weight: 2, label: 'All Hands!' },
      { kind: 'buff', n: 3, weight: 2, label: 'Rally the Drowned' },
      { kind: 'block', n: 15, weight: 2, label: 'Brace' },
    ],
  },
  mother_of_moths: {
    name: 'Mother of Moths', hp: [71, 82], art: 'mothmother', scale: 1.3,
    blurb: 'Every lantern on the coast is her nursery.',
    moves: [
      { kind: 'sear', n: 3, weight: 3, label: 'Ember Brood' },
      { kind: 'attack', n: 7, hits: 2, weight: 4, label: 'Thousand Wings' },
      { kind: 'summon', summon: 'lantern_moth', weight: 2, label: 'Hatch' },
      { kind: 'debuff', status: 'exposed', n: 2, weight: 2, label: 'Blinding Bloom' },
    ],
  },
  keeper_before: {
    name: 'The Keeper Before You', hp: [83, 94], art: 'oldkeeper', scale: 1.2,
    blurb: 'He kept the light for ninety years. Then the sea kept him.',
    moves: [
      { kind: 'attack', n: 10, weight: 4, label: 'His Old Harpoon' },
      { kind: 'block', n: 18, weight: 2, label: 'Oilskin & Iron' },
      { kind: 'attack', n: 6, hits: 3, weight: 3, label: 'Trim, Light, Burn' },
      { kind: 'heal', n: 10, weight: 1, label: 'One More Night' },
    ],
  },
};

/** One boss crowns each act; the third ends the run, one way or another. */
export const BOSS_DEFS = [
  {
    id: 'hollow_tide', name: 'The Hollow Tide', hp: [109, 109], art: 'hollowtide', scale: 1.45,
    blurb: 'The sea, standing up to look at the light.',
    moves: [
      { kind: 'attack', n: 12, weight: 4, label: 'Breaker' },
      { kind: 'attack', n: 6, hits: 3, weight: 3, label: 'Three Waves' },
      { kind: 'debuff', status: 'frail', n: 2, weight: 2, label: 'Undertow Grip' },
      { kind: 'buff', n: 2, weight: 2, label: 'The Tide Rises' },
    ],
  },
  {
    id: 'glass_leviathan', name: 'The Glass Leviathan', hp: [143, 143], art: 'leviathan', scale: 1.55,
    blurb: 'A cathedral window that learned to swim.',
    moves: [
      { kind: 'attack', n: 14, weight: 4, label: 'Cathedral Jaw' },
      { kind: 'block', n: 22, weight: 2, label: 'Stained Armour' },
      { kind: 'attack', n: 8, hits: 3, weight: 3, label: 'Shard Rain' },
      { kind: 'sear', n: 4, weight: 2, label: 'Furnace Gullet' },
    ],
  },
  {
    id: 'first_keeper', name: 'The First Keeper', hp: [183, 183], art: 'firstkeeper', scale: 1.6,
    blurb: 'She lit the first lamp to keep the dark out. The dark moved in.',
    moves: [
      { kind: 'attack', n: 16, weight: 4, label: 'Extinguish' },
      { kind: 'attack', n: 7, hits: 4, weight: 3, label: 'Four Winds' },
      { kind: 'summon', summon: 'bell_wraith', weight: 2, label: 'Ring Them Up' },
      { kind: 'buff', n: 3, weight: 2, label: 'Relight Herself' },
      { kind: 'debuff', status: 'dim', n: 2, weight: 2, label: 'Shutter Your Light' },
    ],
  },
];

/** Encounter tables per act: lists of enemy-id groups for normal rooms. */
export const ENCOUNTERS = [
  // Act I — The Flooded Stair
  [['brine_imp'], ['glass_eel'], ['brine_imp', 'brine_imp'], ['kelp_hound'],
   ['lantern_moth', 'brine_imp'], ['drowned_chorister'], ['glass_eel', 'lantern_moth'],
   ['kelp_hound', 'brine_imp']],
  // Act II — The Sunken Chapel
  [['tide_widow'], ['rust_crab'], ['bell_wraith', 'lantern_moth'], ['drowned_chorister', 'drowned_chorister'],
   ['reef_golem'], ['storm_petrel', 'storm_petrel'], ['tide_widow', 'brine_imp'], ['rust_crab', 'glass_eel']],
  // Act III — The Lamp Room
  [['reef_golem', 'storm_petrel'], ['bell_wraith', 'bell_wraith'], ['tide_widow', 'rust_crab'],
   ['reef_golem', 'lantern_moth'], ['storm_petrel', 'bell_wraith'], ['tide_widow', 'drowned_chorister']],
];

/** Act names shown on the map and the run-end card. */
export const ACT_NAMES = ['I · The Flooded Stair', 'II · The Sunken Chapel', 'III · The Lamp Room'];

let nextEnemyUid = 1;

/** Instantiate an enemy from a definition, rolling its HP in range. */
export function makeEnemy(defId, rng, act = 0) {
  const def = ENEMY_DEFS[defId] || ELITE_DEFS[defId] || BOSS_DEFS.find((b) => b.id === defId);
  const hp = rng.int(def.hp[0], def.hp[1]) + act * 4;
  return {
    uid: nextEnemyUid++, defId, name: def.name, art: def.art, scale: def.scale,
    blurb: def.blurb, maxHp: hp, hp, block: 0,
    statuses: { sear: 0, dim: 0, exposed: 0, kindled: 0, frail: 0, barbs: 0 },
    intent: null, lastMoveKind: null, alive: true,
  };
}

/** Roll the enemy's next telegraphed move (never summoning into a full room). */
export function rollIntent(enemy, rng, roomSize) {
  const def = ENEMY_DEFS[enemy.defId] || ELITE_DEFS[enemy.defId] || BOSS_DEFS.find((b) => b.id === enemy.defId);
  let moves = def.moves.filter((m) => m.kind !== 'summon' || roomSize < 3);
  // Avoid the same non-attack trick twice in a row; fights should breathe.
  if (enemy.lastMoveKind && enemy.lastMoveKind !== 'attack') {
    const varied = moves.filter((m) => m.kind !== enemy.lastMoveKind);
    if (varied.length) moves = varied;
  }
  const move = rng.weighted(moves.map((m) => [m, m.weight]));
  enemy.intent = { ...move };
  return enemy.intent;
}

/** Human-readable intent line, e.g. "⚔ 8×2" or "🛡 Block 12" (icons drawn in UI). */
export function intentText(intent) {
  if (!intent) return '…';
  switch (intent.kind) {
    case 'attack': return intent.hits > 1 ? `${intent.n}×${intent.hits}` : `${intent.n}`;
    case 'block': return `Block ${intent.n}`;
    case 'buff': return `+${intent.n} Kindled`;
    case 'debuff': return `${intent.status === 'dim' ? 'Dim' : intent.status === 'frail' ? 'Frail' : 'Exposed'} ${intent.n}`;
    case 'sear': return `Sear ${intent.n}`;
    case 'heal': return `Heal ${intent.n}`;
    case 'summon': return 'Summon';
    default: return intent.label;
  }
}
