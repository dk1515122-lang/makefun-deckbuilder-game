// cards.js — the Keeper's deck: every card definition in LANTERNFALL.
// A card is data, not code: `ops` is a small effect list that combat.js
// interprets (damage, block, draw, statuses…), so balance lives in one
// table and the engine stays generic. `up` is the upgraded ("lit") version
// a rest site or event can forge. Icons are keys into art.js glyphs.
//
// Keywords used in card text:
//   Sear    — burning damage at the start of the victim's turn, then -1.
//   Dim     — the victim deals 25% less attack damage while it lasts.
//   Exposed — the victim takes 50% more attack damage while it lasts.
//   Kindled — +1 attack damage per stack, for the rest of the fight.
//   Barbs   — attackers take damage back when they hit you.
//   Exhaust — the card leaves the fight instead of going to the discard.

export const CARD_DEFS = {
  // ---- starter deck -------------------------------------------------------
  harpoon: {
    name: 'Harpoon', cost: 1, type: 'attack', rarity: 'starter', target: 'enemy', icon: 'harpoon',
    text: 'Deal 6 damage.',
    ops: [{ op: 'damage', n: 6 }],
    up: { text: 'Deal 9 damage.', ops: [{ op: 'damage', n: 9 }] },
  },
  oilskin: {
    name: 'Oilskin Coat', cost: 1, type: 'skill', rarity: 'starter', target: 'none', icon: 'coat',
    text: 'Gain 5 Block.',
    ops: [{ op: 'block', n: 5 }],
    up: { text: 'Gain 8 Block.', ops: [{ op: 'block', n: 8 }] },
  },
  flare: {
    name: 'Signal Flare', cost: 1, type: 'attack', rarity: 'starter', target: 'enemy', icon: 'flare',
    text: 'Deal 4 damage. Apply 2 Sear.',
    ops: [{ op: 'damage', n: 4 }, { op: 'sear', n: 2 }],
    up: { text: 'Deal 6 damage. Apply 3 Sear.', ops: [{ op: 'damage', n: 6 }, { op: 'sear', n: 3 }] },
  },
  trim_wick: {
    name: 'Trim the Wick', cost: 0, type: 'skill', rarity: 'starter', target: 'none', icon: 'wick',
    text: 'Draw 1 card.',
    ops: [{ op: 'draw', n: 1 }],
    up: { text: 'Draw 2 cards.', ops: [{ op: 'draw', n: 2 }] },
  },

  // ---- commons ------------------------------------------------------------
  gaff_hook: {
    name: 'Gaff Hook', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', icon: 'hook',
    text: 'Deal 8 damage.',
    ops: [{ op: 'damage', n: 8 }],
    up: { text: 'Deal 11 damage.', ops: [{ op: 'damage', n: 11 }] },
  },
  lantern_swing: {
    name: 'Lantern Swing', cost: 1, type: 'attack', rarity: 'common', target: 'all', icon: 'lantern',
    text: 'Deal 5 damage to ALL enemies.',
    ops: [{ op: 'damage', n: 5, target: 'all' }],
    up: { text: 'Deal 7 damage to ALL enemies.', ops: [{ op: 'damage', n: 7, target: 'all' }] },
  },
  brine_shield: {
    name: 'Brine Shield', cost: 1, type: 'skill', rarity: 'common', target: 'none', icon: 'shield',
    text: 'Gain 8 Block.',
    ops: [{ op: 'block', n: 8 }],
    up: { text: 'Gain 11 Block.', ops: [{ op: 'block', n: 11 }] },
  },
  shutter: {
    name: 'Shutter the Light', cost: 1, type: 'skill', rarity: 'common', target: 'enemy', icon: 'shutter',
    text: 'Apply 2 Dim.',
    ops: [{ op: 'dim', n: 2 }],
    up: { text: 'Apply 3 Dim.', ops: [{ op: 'dim', n: 3 }] },
  },
  salt_toss: {
    name: 'Salt Toss', cost: 0, type: 'attack', rarity: 'common', target: 'enemy', icon: 'salt',
    text: 'Deal 3 damage. Apply 1 Exposed.',
    ops: [{ op: 'damage', n: 3 }, { op: 'exposed', n: 1 }],
    up: { text: 'Deal 5 damage. Apply 1 Exposed.', ops: [{ op: 'damage', n: 5 }, { op: 'exposed', n: 1 }] },
  },
  rope_knot: {
    name: 'Rope & Knot', cost: 1, type: 'skill', rarity: 'common', target: 'none', icon: 'rope',
    text: 'Gain 6 Block. Draw 1 card.',
    ops: [{ op: 'block', n: 6 }, { op: 'draw', n: 1 }],
    up: { text: 'Gain 9 Block. Draw 1 card.', ops: [{ op: 'block', n: 9 }, { op: 'draw', n: 1 }] },
  },
  kindling: {
    name: 'Kindling', cost: 1, type: 'skill', rarity: 'common', target: 'none', icon: 'kindling',
    text: 'Gain 2 Kindled.',
    ops: [{ op: 'kindled', n: 2 }],
    up: { text: 'Gain 3 Kindled.', ops: [{ op: 'kindled', n: 3 }] },
  },
  double_strike: {
    name: 'Twin Gaffs', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', icon: 'twin',
    text: 'Deal 4 damage twice.',
    ops: [{ op: 'damage', n: 4, hits: 2 }],
    up: { text: 'Deal 6 damage twice.', ops: [{ op: 'damage', n: 6, hits: 2 }] },
  },
  ember_jar: {
    name: 'Ember Jar', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', icon: 'jar',
    text: 'Apply 5 Sear.',
    ops: [{ op: 'sear', n: 5 }],
    up: { text: 'Apply 8 Sear.', ops: [{ op: 'sear', n: 8 }] },
  },
  steady_hand: {
    name: 'Steady Hand', cost: 1, type: 'skill', rarity: 'common', target: 'none', icon: 'hand',
    text: 'Draw 2 cards.',
    ops: [{ op: 'draw', n: 2 }],
    up: { text: 'Draw 3 cards.', ops: [{ op: 'draw', n: 3 }] },
  },

  // ---- uncommons ----------------------------------------------------------
  fresnel_lens: {
    name: 'Fresnel Lens', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy', icon: 'lens',
    text: 'Deal 13 damage. Apply 2 Exposed.',
    ops: [{ op: 'damage', n: 13 }, { op: 'exposed', n: 2 }],
    up: { text: 'Deal 17 damage. Apply 2 Exposed.', ops: [{ op: 'damage', n: 17 }, { op: 'exposed', n: 2 }] },
  },
  fog_bell: {
    name: 'Fog Bell', cost: 1, type: 'skill', rarity: 'uncommon', target: 'all', icon: 'bell',
    text: 'Apply 1 Dim to ALL enemies. Gain 5 Block.',
    ops: [{ op: 'dim', n: 1, target: 'all' }, { op: 'block', n: 5 }],
    up: { text: 'Apply 2 Dim to ALL enemies. Gain 7 Block.', ops: [{ op: 'dim', n: 2, target: 'all' }, { op: 'block', n: 7 }] },
  },
  oil_flask: {
    name: 'Oil Flask', cost: 0, type: 'skill', rarity: 'uncommon', target: 'none', icon: 'flask', exhaust: true,
    text: 'Gain 2 Flame. Exhaust.',
    ops: [{ op: 'energy', n: 2 }],
    up: { text: 'Gain 3 Flame. Exhaust.', ops: [{ op: 'energy', n: 3 }] },
  },
  barnacle_wall: {
    name: 'Barnacle Wall', cost: 2, type: 'skill', rarity: 'uncommon', target: 'none', icon: 'wall',
    text: 'Gain 14 Block. Gain 3 Barbs.',
    ops: [{ op: 'block', n: 14 }, { op: 'barbs', n: 3 }],
    up: { text: 'Gain 18 Block. Gain 4 Barbs.', ops: [{ op: 'block', n: 18 }, { op: 'barbs', n: 4 }] },
  },
  undertow: {
    name: 'Undertow', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy', icon: 'wave',
    text: 'Deal damage equal to your Block.',
    ops: [{ op: 'damageFromBlock', n: 1 }],
    up: { text: 'Deal damage equal to your Block + 6.', ops: [{ op: 'damageFromBlock', n: 1, bonus: 6 }] },
  },
  glass_eel_lure: {
    name: 'Glass Lure', cost: 1, type: 'skill', rarity: 'uncommon', target: 'none', icon: 'lure',
    text: 'Draw 2 cards. Gain 1 Flame.',
    ops: [{ op: 'draw', n: 2 }, { op: 'energy', n: 1 }],
    up: { cost: 0, text: 'Draw 2 cards. Gain 1 Flame.', ops: [{ op: 'draw', n: 2 }, { op: 'energy', n: 1 }] },
  },
  storm_lantern: {
    name: 'Storm Lantern', cost: 2, type: 'power', rarity: 'uncommon', target: 'none', icon: 'storm',
    text: 'Power: at the start of your turn, apply 2 Sear to ALL enemies.',
    ops: [{ op: 'power', power: 'stormLantern', n: 2 }],
    up: { text: 'Power: at the start of your turn, apply 3 Sear to ALL enemies.', ops: [{ op: 'power', power: 'stormLantern', n: 3 }] },
  },
  tide_chart: {
    name: 'Tide Chart', cost: 1, type: 'power', rarity: 'uncommon', target: 'none', icon: 'chart',
    text: 'Power: draw 1 extra card each turn.',
    ops: [{ op: 'power', power: 'tideChart', n: 1 }],
    up: { cost: 0, text: 'Power: draw 1 extra card each turn.', ops: [{ op: 'power', power: 'tideChart', n: 1 }] },
  },
  blood_oil: {
    name: 'Blood & Oil', cost: 1, type: 'skill', rarity: 'uncommon', target: 'none', icon: 'blood',
    text: 'Lose 3 HP. Draw 3 cards. Gain 1 Flame.',
    ops: [{ op: 'loseHp', n: 3 }, { op: 'draw', n: 3 }, { op: 'energy', n: 1 }],
    up: { text: 'Lose 3 HP. Draw 4 cards. Gain 1 Flame.', ops: [{ op: 'loseHp', n: 3 }, { op: 'draw', n: 4 }, { op: 'energy', n: 1 }] },
  },
  chain_lightning: {
    name: 'Chain of Sparks', cost: 2, type: 'attack', rarity: 'uncommon', target: 'random', icon: 'spark',
    text: 'Deal 5 damage to a random enemy 3 times.',
    ops: [{ op: 'damage', n: 5, hits: 3, target: 'random' }],
    up: { text: 'Deal 7 damage to a random enemy 3 times.', ops: [{ op: 'damage', n: 7, hits: 3, target: 'random' }] },
  },

  // ---- rares --------------------------------------------------------------
  first_light: {
    name: 'First Light', cost: 3, type: 'attack', rarity: 'rare', target: 'all', icon: 'sun',
    text: 'Deal 18 damage to ALL enemies. Apply 3 Sear to ALL.',
    ops: [{ op: 'damage', n: 18, target: 'all' }, { op: 'sear', n: 3, target: 'all' }],
    up: { text: 'Deal 24 damage to ALL enemies. Apply 4 Sear to ALL.', ops: [{ op: 'damage', n: 24, target: 'all' }, { op: 'sear', n: 4, target: 'all' }] },
  },
  keeper_heart: {
    name: "Keeper's Heart", cost: 2, type: 'power', rarity: 'rare', target: 'none', icon: 'heart',
    text: 'Power: gain 1 extra Flame each turn.',
    ops: [{ op: 'power', power: 'keeperHeart', n: 1 }],
    up: { cost: 1, text: 'Power: gain 1 extra Flame each turn.', ops: [{ op: 'power', power: 'keeperHeart', n: 1 }] },
  },
  white_whale: {
    name: 'The White Leviathan', cost: 3, type: 'attack', rarity: 'rare', target: 'enemy', icon: 'whale',
    text: 'Deal 26 damage.',
    ops: [{ op: 'damage', n: 26 }],
    up: { text: 'Deal 34 damage.', ops: [{ op: 'damage', n: 34 }] },
  },
  iron_tide: {
    name: 'Iron Tide', cost: 2, type: 'skill', rarity: 'rare', target: 'none', icon: 'iron',
    text: 'Gain 10 Block. Double your Block.',
    ops: [{ op: 'block', n: 10 }, { op: 'doubleBlock', n: 1 }],
    up: { text: 'Gain 14 Block. Double your Block.', ops: [{ op: 'block', n: 14 }, { op: 'doubleBlock', n: 1 }] },
  },
  last_watch: {
    name: 'The Last Watch', cost: 1, type: 'power', rarity: 'rare', target: 'none', icon: 'watch',
    text: 'Power: at the end of your turn, gain 6 Block.',
    ops: [{ op: 'power', power: 'lastWatch', n: 6 }],
    up: { text: 'Power: at the end of your turn, gain 9 Block.', ops: [{ op: 'power', power: 'lastWatch', n: 9 }] },
  },
  pyre_of_names: {
    name: 'Pyre of Names', cost: 2, type: 'attack', rarity: 'rare', target: 'enemy', icon: 'pyre',
    text: 'Deal 10 damage. Double its Sear.',
    ops: [{ op: 'damage', n: 10 }, { op: 'doubleSear', n: 1 }],
    up: { text: 'Deal 14 damage. Double its Sear.', ops: [{ op: 'damage', n: 14 }, { op: 'doubleSear', n: 1 }] },
  },
  second_dawn: {
    name: 'Second Dawn', cost: 1, type: 'skill', rarity: 'rare', target: 'none', icon: 'dawn', exhaust: true,
    text: 'Heal 8 HP. Draw 2 cards. Exhaust.',
    ops: [{ op: 'heal', n: 8 }, { op: 'draw', n: 2 }],
    up: { text: 'Heal 12 HP. Draw 2 cards. Exhaust.', ops: [{ op: 'heal', n: 12 }, { op: 'draw', n: 2 }] },
  },
  gale_force: {
    name: 'Gale Force', cost: 2, type: 'attack', rarity: 'rare', target: 'all', icon: 'gale',
    text: 'Deal 9 damage to ALL enemies twice.',
    ops: [{ op: 'damage', n: 9, hits: 2, target: 'all' }],
    up: { text: 'Deal 12 damage to ALL enemies twice.', ops: [{ op: 'damage', n: 12, hits: 2, target: 'all' }] },
  },
};

/** Rarity weights for a card reward roll (before elite/boss bonuses). */
export const RARITY_WEIGHTS = { common: 62, uncommon: 30, rare: 8 };

let nextUid = 1;

/** Make a deck instance of a card definition. */
export function makeCard(defId, upgraded = false) {
  return { uid: nextUid++, defId, upgraded };
}

/** The 10-card deck every run starts with. */
export function starterDeck() {
  const ids = ['harpoon', 'harpoon', 'harpoon', 'harpoon', 'oilskin', 'oilskin', 'oilskin', 'oilskin', 'flare', 'trim_wick'];
  return ids.map((id) => makeCard(id));
}

/** Resolved view of a card instance: definition merged with its upgrade. */
export function cardView(card) {
  const def = CARD_DEFS[card.defId];
  if (!card.upgraded) return { ...def, defId: card.defId, upgraded: false };
  return {
    ...def,
    defId: card.defId,
    upgraded: true,
    cost: def.up.cost ?? def.cost,
    text: def.up.text,
    ops: def.up.ops,
    name: `${def.name}+`,
  };
}

/** Roll one reward card id of a rolled rarity (never a starter card). */
export function rollRewardCard(rng, rareBonus = 0) {
  const rarity = rng.weighted([
    ['common', RARITY_WEIGHTS.common],
    ['uncommon', RARITY_WEIGHTS.uncommon],
    ['rare', RARITY_WEIGHTS.rare + rareBonus],
  ]);
  const pool = Object.keys(CARD_DEFS).filter((id) => CARD_DEFS[id].rarity === rarity);
  return rng.pick(pool);
}

/** Three distinct reward choices. */
export function rollRewardChoices(rng, rareBonus = 0) {
  const chosen = new Set();
  let guard = 0;
  while (chosen.size < 3 && guard++ < 60) chosen.add(rollRewardCard(rng, rareBonus));
  return [...chosen].map((id) => makeCard(id));
}
