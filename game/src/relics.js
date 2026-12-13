// relics.js — keepsakes, bottled tides, and the strange rooms between fights.
// Relics are passive run-long rules (checked by name in combat.js / run.js);
// potions are one-shot combat buttons; events are the "?" rooms on the map,
// each a small gamble written for this lighthouse and no other.

export const RELIC_DEFS = {
  brass_key: { name: 'Brass Key', icon: 'key', text: 'Start each fight with 6 Block.', hook: 'startBlock', n: 6 },
  whale_oil: { name: 'Whale-Oil Cask', icon: 'cask', text: 'Start each fight with 1 extra Flame.', hook: 'startEnergy', n: 1 },
  gull_feather: { name: 'Gull Feather', icon: 'feather', text: 'Draw 1 extra card on turn 1 of each fight.', hook: 'firstDraw', n: 1 },
  iron_heart: { name: 'Iron Heart', icon: 'ironheart', text: '+12 Max HP. Heal 12 now.', hook: 'maxHp', n: 12 },
  salt_crown: { name: 'Salt Crown', icon: 'crown', text: 'Enemies start each fight with 2 Sear.', hook: 'startSear', n: 2 },
  fog_horn: { name: 'Fog Horn', icon: 'horn', text: 'Enemies start each fight with 1 Dim.', hook: 'startDim', n: 1 },
  lucky_doubloon: { name: 'Lucky Doubloon', icon: 'coin', text: 'Gain 25% more gold from fights.', hook: 'goldBonus', n: 0.25 },
  thorn_net: { name: 'Thorn Net', icon: 'net', text: 'Start each fight with 3 Barbs.', hook: 'startBarbs', n: 3 },
  spare_wick: { name: 'Spare Wick', icon: 'wick', text: 'Heal 6 HP after each elite or boss.', hook: 'eliteHeal', n: 6 },
  chart_of_teeth: { name: 'Chart of Teeth', icon: 'chart', text: 'Card rewards offer a 4th choice.', hook: 'extraChoice', n: 1 },
  bottled_storm: { name: 'Bottled Storm', icon: 'storm', text: 'At the start of your turn, deal 2 damage to a random enemy.', hook: 'turnZap', n: 2 },
  keepers_ring: { name: "Keeper's Ring", icon: 'ring', text: 'Rest sites also upgrade a card when you heal.', hook: 'restUpgrade', n: 1 },
};

export const POTION_DEFS = {
  ember_tonic: { name: 'Ember Tonic', icon: 'flask', text: 'Gain 2 Flame.', ops: [{ op: 'energy', n: 2 }] },
  brine_salve: { name: 'Brine Salve', icon: 'salve', text: 'Heal 12 HP.', ops: [{ op: 'heal', n: 12 }] },
  iron_draught: { name: 'Iron Draught', icon: 'iron', text: 'Gain 12 Block.', ops: [{ op: 'block', n: 12 }] },
  spark_bottle: { name: 'Spark Bottle', icon: 'spark', text: 'Deal 10 damage to ALL enemies.', ops: [{ op: 'damage', n: 10, target: 'all' }] },
  clear_sight: { name: 'Clear Sight', icon: 'lens', text: 'Draw 3 cards.', ops: [{ op: 'draw', n: 3 }] },
  kindle_oil: { name: 'Kindle Oil', icon: 'kindling', text: 'Gain 3 Kindled.', ops: [{ op: 'kindled', n: 3 }] },
};

/** Roll a relic the run does not already own (null when the shelf is bare). */
export function rollRelic(rng, ownedIds) {
  const pool = Object.keys(RELIC_DEFS).filter((id) => !ownedIds.includes(id));
  return pool.length ? rng.pick(pool) : null;
}

/** Roll a potion id. */
export function rollPotion(rng) {
  return rng.pick(Object.keys(POTION_DEFS));
}

/**
 * The "?" rooms. Each choice is data: `fx` keys are applied by run.js
 * (gold, hp, maxHp, heal, card, relic, upgrade, remove, potion, fight).
 */
export const EVENT_DEFS = [
  {
    id: 'wrecked_lifeboat', title: 'The Wrecked Lifeboat',
    text: 'A lifeboat hangs in the stairwell, full of rainwater and one dry oilskin bundle. Something glints under the thwart.',
    choices: [
      { label: 'Take the bundle', detail: 'Gain a relic. Lose 6 HP to splinters and cold.', fx: { relic: true, hp: -6 } },
      { label: 'Bail it out for salvage', detail: 'Gain 55 gold.', fx: { gold: 55 } },
      { label: 'Leave it to the tide', detail: 'Heal 8 HP in the quiet.', fx: { heal: 8 } },
    ],
  },
  {
    id: 'logbook', title: "The Keeper's Logbook",
    text: 'Ninety years of weather in a steady hand. The last page is dated tomorrow, in yours.',
    choices: [
      { label: 'Read the last page', detail: 'Upgrade a random card. Lose 4 Max HP.', fx: { upgradeRandom: true, maxHp: -4 } },
      { label: 'Study the old charts', detail: 'Add a random rare card to your deck.', fx: { rareCard: true } },
      { label: 'Close it gently', detail: 'Gain 30 gold tucked in the binding.', fx: { gold: 30 } },
    ],
  },
  {
    id: 'gull_court', title: 'The Gull Court',
    text: 'Forty gulls sit in judgement on the railing. The eldest wears a wedding ring on one leg.',
    choices: [
      { label: 'Offer your rations', detail: 'Lose 5 HP. Gain a relic.', fx: { hp: -5, relic: true } },
      { label: 'Bow to the court', detail: 'Heal 10 HP. They approve.', fx: { heal: 10 } },
      { label: 'Shoo them off', detail: 'Fight! (a normal encounter, richer gold)', fx: { fight: true, goldBonus: 40 } },
    ],
  },
  {
    id: 'oil_reserve', title: 'The Oil Reserve',
    text: 'Barrels of lamp oil, still sealed, stacked like a small fort. One is already open and breathing slow bubbles.',
    choices: [
      { label: 'Fill every flask', detail: 'Gain 2 potions.', fx: { potions: 2 } },
      { label: 'Drink to the light', detail: 'Gain 6 Max HP and heal 6.', fx: { maxHp: 6, heal: 6 } },
      { label: 'Sell the reserve on', detail: 'Gain 70 gold.', fx: { gold: 70 } },
    ],
  },
  {
    id: 'mirror_room', title: 'The Mirror Room',
    text: 'The great lens, unlit, shows you standing behind yourself — older, and holding a different deck.',
    choices: [
      { label: 'Trade decks with her', detail: 'Remove a card, add a random uncommon.', fx: { removeRandom: true, uncommonCard: true } },
      { label: 'Ask her name', detail: 'Upgrade 2 random cards. Lose 8 HP.', fx: { upgradeRandom: 2, hp: -8 } },
      { label: 'Cover the lens', detail: 'Heal 12 HP.', fx: { heal: 12 } },
    ],
  },
  {
    id: 'drowned_bell', title: 'The Drowned Bell',
    text: 'A ship’s bell green with age. Ringing it would tell the whole sea exactly where you are.',
    choices: [
      { label: 'Ring it once', detail: 'Fight an elite. Its relic is yours if you win.', fx: { eliteFight: true } },
      { label: 'Melt it for fittings', detail: 'Gain 45 gold and a potion.', fx: { gold: 45, potions: 1 } },
      { label: 'Listen, hand on bronze', detail: 'Heal 8 HP. The sea listens back.', fx: { heal: 8 } },
    ],
  },
];
