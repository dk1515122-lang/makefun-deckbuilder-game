// run.js — one climb of the lighthouse, start to finish.
// Owns everything that persists between rooms: HP, gold, the deck as it
// grows, relics, potions, the act map, and the score. Screens are a small
// state machine the UI mirrors: map → combat → reward → map … → end.

import { Rng, clamp } from './seed-rng.js';
import { CARD_DEFS, makeCard, rollRewardChoices, starterDeck } from './cards.js';
import { ACT_NAMES, BOSS_DEFS, ELITE_DEFS, ENCOUNTERS } from './enemies.js';
import { EVENT_DEFS, POTION_DEFS, RELIC_DEFS, rollPotion, rollRelic } from './relics.js';
import { advanceTo, generateActMap, nodeById } from './map.js';
import { startCombat } from './combat.js';

export const MAX_POTIONS = 3;
export const START_HP = 80;
export const START_GOLD = 55;

/** Start a fresh run from a seed string. Same seed, same lighthouse. */
export function newRun(seed) {
  const root = new Rng(seed);
  const run = {
    seed: String(seed),
    rng: root,
    act: 0,
    map: generateActMap(root.fork('map-act-0'), 0),
    currentNodeId: null,
    hp: START_HP, maxHp: START_HP, gold: START_GOLD,
    deck: starterDeck(),
    relics: [], potions: [rollPotion(root.fork('starting-potion'))],
    screen: 'map',
    combat: null, combatKind: null, reward: null, shop: null,
    event: null, message: 'The tide is coming up the stair. Climb.',
    stats: { floors: 0, fightsWon: 0, elitesSlain: 0, bossesSlain: 0, cardsAdded: 0, goldEarned: 0, damageTaken: 0 },
    result: null, score: 0, grade: '',
  };
  return run;
}

/** Does the run own a relic with this hook? */
export function runRelicHook(run, hook) {
  for (const id of run.relics) {
    const def = RELIC_DEFS[id];
    if (def && def.hook === hook) return def.n;
  }
  return 0;
}

/** Give the run a relic, applying its immediate effects. */
export function gainRelic(run, relicId) {
  if (!relicId || run.relics.includes(relicId)) return null;
  run.relics.push(relicId);
  const def = RELIC_DEFS[relicId];
  if (def.hook === 'maxHp') {
    run.maxHp += def.n;
    run.hp = Math.min(run.maxHp, run.hp + def.n);
  }
  run.message = `Relic gained: ${def.name}.`;
  return def;
}

/** Add a potion if a belt slot is free. Returns true when taken. */
export function gainPotion(run, potionId) {
  if (run.potions.length >= MAX_POTIONS) return false;
  run.potions.push(potionId);
  return true;
}

function goldReward(run, base) {
  const bonus = runRelicHook(run, 'goldBonus');
  return Math.round(base * (1 + bonus));
}

/** Begin the fight a map node (or event) calls for. */
function beginFight(run, kind, enemyIds, extraGold = 0) {
  const rng = run.rng.fork(`fight-${run.act}-${run.stats.floors}-${kind}-${run.stats.fightsWon}`);
  run.combatKind = kind;
  run.combatExtraGold = extraGold;
  run.combat = startCombat({
    deck: run.deck, hp: run.hp, maxHp: run.maxHp,
    relics: run.relics, enemyIds, act: run.act, rng,
  });
  run.screen = 'combat';
}

/** Walk into an available map room and set up whatever is inside. */
export function chooseNode(run, nodeId) {
  const node = nodeById(run.map, nodeId);
  if (!node || !node.available || run.screen !== 'map') return false;
  advanceTo(run.map, nodeId);
  run.currentNodeId = nodeId;
  run.stats.floors++;
  const rng = run.rng.fork(`node-${run.act}-${nodeId}`);
  switch (node.kind) {
    case 'fight': {
      const group = rng.pick(ENCOUNTERS[run.act]);
      run.message = 'Something wet is waiting on the landing.';
      beginFight(run, 'fight', group);
      break;
    }
    case 'elite': {
      const eliteId = rng.pick(Object.keys(ELITE_DEFS));
      run.message = 'The air changes. Something old is here.';
      beginFight(run, 'elite', [eliteId]);
      break;
    }
    case 'boss': {
      run.message = `${BOSS_DEFS[run.act].name} fills the doorway of the light.`;
      beginFight(run, 'boss', [BOSS_DEFS[run.act].id]);
      break;
    }
    case 'rest':
      run.screen = 'rest';
      run.message = 'A dry landing, a kettle, a whetstone for cards.';
      break;
    case 'shop':
      run.shop = makeShop(run, rng);
      run.screen = 'shop';
      run.message = 'The tide-merchant rows in through the window.';
      break;
    case 'event':
      run.event = { def: rng.pick(EVENT_DEFS), resolved: false };
      run.screen = 'event';
      run.message = 'A strange room.';
      break;
    case 'treasure': {
      const relicId = rollRelic(rng, run.relics);
      const gold = goldReward(run, rng.int(35, 60));
      run.gold += gold;
      run.stats.goldEarned += gold;
      if (relicId) gainRelic(run, relicId);
      run.reward = { gold, choices: [], relic: relicId, potion: null, title: 'Sea-Chest' };
      run.screen = 'reward';
      run.message = 'The chest was unguarded after all.';
      break;
    }
    default: break;
  }
  return true;
}

/**
 * Called by the UI when a fight ends. On victory: roll gold, card choices,
 * relic (elite/boss) and maybe a potion. On defeat: the run ends.
 */
export function resolveCombat(run) {
  const combat = run.combat;
  if (!combat || combat.phase === 'player') return;
  run.hp = combat.player.hp;
  run.stats.damageTaken += combat.damageTaken;
  if (combat.phase === 'lost') {
    endRun(run, false);
    return;
  }
  run.stats.fightsWon++;
  const kind = run.combatKind;
  if (kind === 'elite') run.stats.elitesSlain++;
  if (kind === 'boss') run.stats.bossesSlain++;
  const heal = (kind === 'elite' || kind === 'boss') ? runRelicHook(run, 'eliteHeal') : 0;
  if (heal) run.hp = Math.min(run.maxHp, run.hp + heal);

  const rng = run.rng.fork(`reward-${run.act}-${run.stats.fightsWon}`);
  const baseGold = kind === 'boss' ? rng.int(65, 85)
    : kind === 'elite' ? rng.int(32, 48) : rng.int(13, 24);
  const gold = goldReward(run, baseGold + (run.combatExtraGold || 0));
  run.gold += gold;
  run.stats.goldEarned += gold;

  const choiceCount = 3 + (runRelicHook(run, 'extraChoice') ? 1 : 0);
  let choices = rollRewardChoices(rng, kind === 'boss' ? 40 : kind === 'elite' ? 18 : 0);
  while (choices.length < choiceCount) {
    const extra = rollRewardChoices(rng, 10)[0];
    if (!choices.some((c) => c.defId === extra.defId)) choices.push(extra);
  }
  choices = choices.slice(0, choiceCount);

  let relic = null;
  if (kind === 'elite' || kind === 'boss') {
    relic = rollRelic(rng, run.relics);
    if (relic) gainRelic(run, relic);
  }
  const potion = rng.chance(0.35) ? rollPotion(rng) : null;
  run.reward = {
    gold, choices, relic, potion,
    title: kind === 'boss' ? 'The Act Is Lit' : kind === 'elite' ? 'Elite Slain' : 'Victory',
    kind,
  };
  run.combat = null;
  run.screen = 'reward';
  run.message = 'The stair is clear — for now.';
}

/** Take one of the reward card choices (or null to skip). Then move on. */
export function pickReward(run, cardUid) {
  if (run.screen !== 'reward') return false;
  const reward = run.reward;
  if (cardUid != null) {
    const card = reward.choices.find((c) => c.uid === cardUid);
    if (card) {
      run.deck.push(card);
      run.stats.cardsAdded++;
      run.message = `${CARD_DEFS[card.defId].name} joins your deck (${run.deck.length} cards).`;
    }
  }
  if (reward.potion) gainPotion(run, reward.potion);
  const wasBoss = reward.kind === 'boss';
  run.reward = null;
  if (wasBoss) {
    if (run.act >= 2) {
      endRun(run, true);
      return true;
    }
    run.act++;
    run.hp = Math.min(run.maxHp, run.hp + Math.round(run.maxHp * 0.3));
    run.map = generateActMap(run.rng.fork(`map-act-${run.act}`), run.act);
    run.currentNodeId = null;
    run.message = `${ACT_NAMES[run.act]}. The water is higher here.`;
  }
  run.screen = 'map';
  return true;
}

/** Stock the tide-merchant's boat: cards, a relic, potions, card removal. */
export function makeShop(run, rng) {
  const cards = rollRewardChoices(rng, 6).map((card) => ({
    card, price: rng.int(45, 75) + (CARD_DEFS[card.defId].rarity === 'rare' ? 55 : CARD_DEFS[card.defId].rarity === 'uncommon' ? 25 : 0),
    sold: false,
  }));
  const relicId = rollRelic(rng, run.relics);
  return {
    cards,
    relic: relicId ? { id: relicId, price: rng.int(140, 190), sold: false } : null,
    potions: [0, 1].map(() => ({ id: rollPotion(rng), price: rng.int(28, 42), sold: false })),
    removalPrice: 75, removalUsed: false,
  };
}

/** Buy a shop item by kind + index. Returns a message for the UI. */
export function shopBuy(run, kind, index) {
  const shop = run.shop;
  if (!shop) return 'Nothing to buy.';
  if (kind === 'card') {
    const item = shop.cards[index];
    if (!item || item.sold) return 'Already sold.';
    if (run.gold < item.price) return 'Not enough gold.';
    run.gold -= item.price;
    item.sold = true;
    run.deck.push(item.card);
    run.stats.cardsAdded++;
    return `${CARD_DEFS[item.card.defId].name} joins your deck.`;
  }
  if (kind === 'relic' && shop.relic && !shop.relic.sold) {
    if (run.gold < shop.relic.price) return 'Not enough gold.';
    run.gold -= shop.relic.price;
    shop.relic.sold = true;
    gainRelic(run, shop.relic.id);
    return `${RELIC_DEFS[shop.relic.id].name} is yours.`;
  }
  if (kind === 'potion') {
    const item = shop.potions[index];
    if (!item || item.sold) return 'Already sold.';
    if (run.gold < item.price) return 'Not enough gold.';
    if (!gainPotion(run, item.id)) return 'Your belt is full.';
    run.gold -= item.price;
    item.sold = true;
    return `${POTION_DEFS[item.id].name} corked and pocketed.`;
  }
  return 'The merchant shrugs.';
}

/** Pay the merchant to take a card out of the deck for good. */
export function shopRemoveCard(run, cardUid) {
  const shop = run.shop;
  if (!shop || shop.removalUsed) return 'The merchant has done enough cutting.';
  if (run.gold < shop.removalPrice) return 'Not enough gold.';
  const at = run.deck.findIndex((c) => c.uid === cardUid);
  if (at < 0) return 'That card is not in your deck.';
  run.gold -= shop.removalPrice;
  const [removed] = run.deck.splice(at, 1);
  shop.removalUsed = true;
  return `${CARD_DEFS[removed.defId].name} feeds the gulls.`;
}

/** Leave the shop / rest / event and return to the map. */
export function leaveRoom(run) {
  if (['shop', 'rest', 'event'].includes(run.screen)) {
    run.screen = 'map';
    run.shop = null;
    run.event = null;
    return true;
  }
  return false;
}

/** Rest: heal 30% of Max HP. */
export function restHeal(run) {
  const amount = Math.round(run.maxHp * 0.3);
  run.hp = Math.min(run.maxHp, run.hp + amount);
  run.message = `You sleep dry for once. +${amount} HP.`;
  if (runRelicHook(run, 'restUpgrade')) {
    const rng = run.rng.fork(`rest-ring-${run.stats.floors}`);
    upgradeRandomCards(run, rng, 1);
    run.message += ' The Keeper’s Ring hums: a card is forged brighter.';
  }
  leaveRoom(run);
  return amount;
}

/** Rest: forge one chosen card into its upgraded form. */
export function restUpgrade(run, cardUid) {
  const card = run.deck.find((c) => c.uid === cardUid);
  if (!card || card.upgraded) return false;
  card.upgraded = true;
  run.message = `${CARD_DEFS[card.defId].name}+ burns brighter now.`;
  leaveRoom(run);
  return true;
}

function upgradeRandomCards(run, rng, count) {
  const pool = run.deck.filter((c) => !c.upgraded);
  for (const card of rng.sample(pool, count)) card.upgraded = true;
}

/** Take one choice in a "?" room; applies its effects, may start a fight. */
export function eventChoice(run, index) {
  if (run.screen !== 'event' || !run.event || run.event.resolved) return false;
  const choice = run.event.def.choices[index];
  if (!choice) return false;
  run.event.resolved = true;
  const fx = choice.fx;
  const rng = run.rng.fork(`event-${run.act}-${run.stats.floors}-${index}`);
  if (fx.gold) { run.gold += fx.gold; run.stats.goldEarned += fx.gold; }
  if (fx.hp) run.hp = clamp(run.hp + fx.hp, 1, run.maxHp);
  if (fx.maxHp) { run.maxHp = Math.max(10, run.maxHp + fx.maxHp); run.hp = clamp(run.hp, 1, run.maxHp); }
  if (fx.heal) run.hp = Math.min(run.maxHp, run.hp + fx.heal);
  if (fx.relic) gainRelic(run, rollRelic(rng, run.relics));
  if (fx.potions) for (let i = 0; i < fx.potions; i++) gainPotion(run, rollPotion(rng));
  if (fx.upgradeRandom) upgradeRandomCards(run, rng, fx.upgradeRandom === true ? 1 : fx.upgradeRandom);
  if (fx.rareCard || fx.uncommonCard) {
    const rarity = fx.rareCard ? 'rare' : 'uncommon';
    const pool = Object.keys(CARD_DEFS).filter((id) => CARD_DEFS[id].rarity === rarity);
    run.deck.push(makeCard(rng.pick(pool)));
    run.stats.cardsAdded++;
  }
  if (fx.removeRandom && run.deck.length > 5) {
    run.deck.splice(rng.int(0, run.deck.length - 1), 1);
  }
  run.message = choice.detail;
  if (fx.fight) {
    beginFight(run, 'fight', rng.pick(ENCOUNTERS[run.act]), fx.goldBonus || 0);
  } else if (fx.eliteFight) {
    beginFight(run, 'elite', [rng.pick(Object.keys(ELITE_DEFS))]);
  }
  return true;
}

/** Score and grade the run, win or lose. */
export function endRun(run, won) {
  run.result = won ? 'won' : 'lost';
  run.screen = 'end';
  const s = run.stats;
  run.score = s.floors * 25 + s.fightsWon * 40 + s.elitesSlain * 120
    + s.bossesSlain * 300 + run.deck.length * 5 + run.relics.length * 60
    + (won ? 1000 + run.hp * 10 : 0);
  run.grade = !won ? (s.bossesSlain >= 2 ? 'C' : s.bossesSlain >= 1 ? 'D' : 'E')
    : run.hp >= run.maxHp * 0.6 ? 'S' : run.hp >= run.maxHp * 0.35 ? 'A' : 'B';
  run.message = won
    ? 'Dawn. The lamp still burns, and so do you.'
    : 'The sea keeps the light tonight.';
}
