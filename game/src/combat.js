// combat.js — the fight engine: turns, Flame (energy), the hand/draw/discard
// cycle, telegraphed enemy intents, and every status the cards can inflict.
// Pure logic with no DOM: the UI renders state and drains `events` for
// animation (damage numbers, shakes, flashes), and the test suite drives
// whole fights headlessly to prove the maths.

import { cardView } from './cards.js';
import { makeEnemy, rollIntent } from './enemies.js';
import { POTION_DEFS, RELIC_DEFS } from './relics.js';

export const BASE_ENERGY = 3;
export const BASE_DRAW = 5;
export const MAX_HAND = 10;

function freshStatuses() {
  return { sear: 0, dim: 0, exposed: 0, kindled: 0, frail: 0, barbs: 0 };
}

function log(state, text) {
  state.log.push(text);
  if (state.log.length > 60) state.log.shift();
}

function emit(state, event) {
  state.events.push(event);
}

/** Does the run own a relic with this hook? Returns its magnitude or 0. */
function relicHook(state, hook) {
  for (const id of state.relics) {
    const def = RELIC_DEFS[id];
    if (def && def.hook === hook) return def.n;
  }
  return 0;
}

/**
 * Begin a fight. `deck` is the run's card instances (not mutated);
 * `enemyIds` are definition ids; hp carries in from the run.
 */
export function startCombat({ deck, hp, maxHp, relics, enemyIds, act, rng }) {
  const state = {
    rng, act, turn: 0, phase: 'player', relics: relics.slice(),
    player: {
      hp, maxHp, block: 0, energy: 0, maxEnergy: BASE_ENERGY,
      statuses: freshStatuses(), powers: {},
    },
    enemies: enemyIds.map((id) => makeEnemy(id, rng, act)),
    drawPile: rng.shuffled(deck), hand: [], discard: [], exhaustPile: [],
    log: [], events: [], cardsPlayed: 0, damageDealt: 0, damageTaken: 0,
  };
  const startBlock = relicHook(state, 'startBlock');
  if (startBlock) state.player.block += startBlock;
  state.player.statuses.barbs += relicHook(state, 'startBarbs');
  for (const enemy of state.enemies) {
    enemy.statuses.sear += relicHook(state, 'startSear');
    enemy.statuses.dim += relicHook(state, 'startDim');
    rollIntent(enemy, rng, state.enemies.length);
  }
  log(state, `The ${state.enemies.map((e) => e.name).join(' and ')} bar${state.enemies.length > 1 ? '' : 's'} the stair.`);
  beginPlayerTurn(state, true);
  return state;
}

/** Living enemies, in stair order. */
export function livingEnemies(state) {
  return state.enemies.filter((e) => e.alive);
}

/** Draw n cards, reshuffling the discard into the draw pile when it runs out. */
export function drawCards(state, n) {
  for (let i = 0; i < n; i++) {
    if (state.hand.length >= MAX_HAND) return;
    if (!state.drawPile.length) {
      if (!state.discard.length) return;
      state.drawPile = state.rng.shuffled(state.discard);
      state.discard = [];
      log(state, 'The discard is shuffled back into the deck.');
      emit(state, { type: 'reshuffle' });
    }
    state.hand.push(state.drawPile.pop());
  }
}

/** Start-of-turn upkeep: Sear ticks, Block fades, Flame refills, draw up. */
function beginPlayerTurn(state, first = false) {
  state.turn++;
  const p = state.player;
  if (p.statuses.sear > 0) {
    hurtPlayer(state, p.statuses.sear, 'sear');
    p.statuses.sear--;
    if (state.phase !== 'player') return;
  }
  p.block = 0;
  p.maxEnergy = BASE_ENERGY + (p.powers.keeperHeart || 0);
  p.energy = p.maxEnergy + (first ? relicHook(state, 'startEnergy') : 0);
  const zap = relicHook(state, 'turnZap');
  if (zap && livingEnemies(state).length) {
    damageEnemy(state, state.rng.pick(livingEnemies(state)), zap, 'relic');
  }
  if (p.powers.stormLantern) {
    for (const enemy of livingEnemies(state)) enemy.statuses.sear += p.powers.stormLantern;
    log(state, 'The Storm Lantern breathes embers over the stair.');
  }
  const draw = BASE_DRAW + (p.powers.tideChart || 0) + (first ? relicHook(state, 'firstDraw') : 0);
  drawCards(state, draw);
  emit(state, { type: 'turnStart', turn: state.turn });
}

/** Attack damage after Kindled / Dim / Exposed, before Block. */
export function attackDamage(base, attackerStatuses, defenderStatuses) {
  let dmg = base + (attackerStatuses.kindled || 0);
  if (attackerStatuses.dim > 0) dmg = Math.floor(dmg * 0.75);
  if (defenderStatuses.exposed > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}

/** Block gained after Frail. */
export function blockGain(base, statuses) {
  return statuses.frail > 0 ? Math.floor(base * 0.75) : base;
}

/** Deal raw damage to an enemy (Block absorbs first). Returns HP lost. */
export function damageEnemy(state, enemy, amount, source = 'card') {
  if (!enemy.alive || amount <= 0) return 0;
  const blocked = Math.min(enemy.block, amount);
  enemy.block -= blocked;
  const hpLoss = amount - blocked;
  enemy.hp -= hpLoss;
  state.damageDealt += hpLoss;
  emit(state, { type: 'enemyHit', uid: enemy.uid, n: amount, hpLoss, blocked, source });
  if (enemy.hp <= 0) {
    enemy.hp = 0;
    enemy.alive = false;
    log(state, `${enemy.name} goes out like a snuffed candle.`);
    emit(state, { type: 'enemyDied', uid: enemy.uid });
    if (!livingEnemies(state).length) {
      state.phase = 'won';
      log(state, 'The stair is clear. The light holds.');
    }
  }
  return hpLoss;
}

/** Deal raw damage to the Keeper (Block absorbs; Sear bypasses Block). */
export function hurtPlayer(state, amount, source = 'attack') {
  const p = state.player;
  if (amount <= 0 || state.phase !== 'player') return 0;
  let hpLoss = amount;
  let blocked = 0;
  if (source !== 'sear' && source !== 'self') {
    blocked = Math.min(p.block, amount);
    p.block -= blocked;
    hpLoss = amount - blocked;
  }
  p.hp -= hpLoss;
  state.damageTaken += hpLoss;
  emit(state, { type: 'playerHit', n: amount, hpLoss, blocked, source });
  if (p.hp <= 0) {
    p.hp = 0;
    state.phase = 'lost';
    log(state, 'The lamp goes dark.');
    emit(state, { type: 'playerDied' });
  }
  return hpLoss;
}

/** Resolve one card/potion effect op against its targets. */
function applyOp(state, op, targetEnemy) {
  const p = state.player;
  const targets = () => {
    if (op.target === 'all') return livingEnemies(state);
    if (op.target === 'random') {
      const alive = livingEnemies(state);
      return alive.length ? [state.rng.pick(alive)] : [];
    }
    return targetEnemy && targetEnemy.alive ? [targetEnemy] : [];
  };
  switch (op.op) {
    case 'damage': {
      const hits = op.hits || 1;
      for (let h = 0; h < hits; h++) {
        for (const enemy of targets()) {
          if (enemy.alive) damageEnemy(state, enemy, attackDamage(op.n, p.statuses, enemy.statuses));
        }
        if (state.phase !== 'player') return;
      }
      break;
    }
    case 'damageFromBlock': {
      for (const enemy of targets()) {
        damageEnemy(state, enemy, attackDamage(p.block + (op.bonus || 0), p.statuses, enemy.statuses));
      }
      break;
    }
    case 'block': p.block += blockGain(op.n, p.statuses); emit(state, { type: 'playerBlock', n: p.block }); break;
    case 'doubleBlock': p.block *= 2; emit(state, { type: 'playerBlock', n: p.block }); break;
    case 'draw': drawCards(state, op.n); break;
    case 'energy': p.energy += op.n; emit(state, { type: 'energy', n: p.energy }); break;
    case 'heal': p.hp = Math.min(p.maxHp, p.hp + op.n); emit(state, { type: 'playerHeal', n: op.n }); break;
    case 'loseHp': hurtPlayer(state, op.n, 'self'); break;
    case 'kindled': p.statuses.kindled += op.n; break;
    case 'barbs': p.statuses.barbs += op.n; break;
    case 'sear': for (const e of targets()) { e.statuses.sear += op.n; emit(state, { type: 'status', uid: e.uid, status: 'sear', n: e.statuses.sear }); } break;
    case 'dim': for (const e of targets()) { e.statuses.dim += op.n; emit(state, { type: 'status', uid: e.uid, status: 'dim', n: e.statuses.dim }); } break;
    case 'exposed': for (const e of targets()) { e.statuses.exposed += op.n; emit(state, { type: 'status', uid: e.uid, status: 'exposed', n: e.statuses.exposed }); } break;
    case 'doubleSear': for (const e of targets()) e.statuses.sear *= 2; break;
    case 'power':
      p.powers[op.power] = (p.powers[op.power] || 0) + op.n;
      emit(state, { type: 'power', power: op.power, n: p.powers[op.power] });
      break;
    default: break;
  }
}

/** Can this hand card be played right now (Flame, phase, living target)? */
export function canPlay(state, handIndex) {
  if (state.phase !== 'player') return false;
  const card = state.hand[handIndex];
  if (!card) return false;
  return cardView(card).cost <= state.player.energy;
}

/**
 * Play the card at handIndex, optionally at an enemy uid.
 * Returns true when the play happened.
 */
export function playCard(state, handIndex, targetUid = null) {
  if (!canPlay(state, handIndex)) return false;
  const card = state.hand[handIndex];
  const view = cardView(card);
  let target = null;
  if (view.target === 'enemy') {
    target = livingEnemies(state).find((e) => e.uid === targetUid) || livingEnemies(state)[0];
    if (!target) return false;
  }
  state.hand.splice(handIndex, 1);
  state.player.energy -= view.cost;
  state.cardsPlayed++;
  log(state, `You play ${view.name}.`);
  emit(state, { type: 'cardPlayed', name: view.name, cardType: view.type });
  for (const op of view.ops) {
    applyOp(state, op, target);
    if (state.phase !== 'player') break;
  }
  if (view.type === 'power' || view.exhaust) state.exhaustPile.push(card);
  else state.discard.push(card);
  return true;
}

/** Drink a potion (free action, does not cost Flame). */
export function usePotion(state, potionId, targetUid = null) {
  if (state.phase !== 'player') return false;
  const def = POTION_DEFS[potionId];
  if (!def) return false;
  const target = livingEnemies(state).find((e) => e.uid === targetUid) || livingEnemies(state)[0] || null;
  log(state, `You drink the ${def.name}.`);
  emit(state, { type: 'potionUsed', name: def.name });
  for (const op of def.ops) applyOp(state, op, target);
  return true;
}

/** One enemy executes its telegraphed intent. */
function enemyActs(state, enemy) {
  const intent = enemy.intent;
  const p = state.player;
  enemy.lastMoveKind = intent.kind;
  log(state, `${enemy.name}: ${intent.label}.`);
  emit(state, { type: 'enemyActs', uid: enemy.uid, kind: intent.kind, label: intent.label });
  switch (intent.kind) {
    case 'attack': {
      const hits = intent.hits || 1;
      for (let h = 0; h < hits && state.phase === 'player'; h++) {
        hurtPlayer(state, attackDamage(intent.n, enemy.statuses, p.statuses), 'attack');
        if (p.statuses.barbs > 0 && enemy.alive) {
          damageEnemy(state, enemy, p.statuses.barbs, 'barbs');
        }
      }
      break;
    }
    case 'block': enemy.block += blockGain(intent.n, enemy.statuses); break;
    case 'buff': enemy.statuses.kindled += intent.n; break;
    case 'debuff': p.statuses[intent.status] += intent.n; emit(state, { type: 'playerStatus', status: intent.status, n: p.statuses[intent.status] }); break;
    case 'sear': p.statuses.sear += intent.n; emit(state, { type: 'playerStatus', status: 'sear', n: p.statuses.sear }); break;
    case 'heal': enemy.hp = Math.min(enemy.maxHp, enemy.hp + intent.n); emit(state, { type: 'enemyHeal', uid: enemy.uid, n: intent.n }); break;
    case 'summon': {
      const summoned = makeEnemy(intent.summon, state.rng, state.act);
      rollIntent(summoned, state.rng, state.enemies.length + 1);
      state.enemies.push(summoned);
      log(state, `${summoned.name} hauls itself up the stair!`);
      emit(state, { type: 'summoned', uid: summoned.uid });
      break;
    }
    default: break;
  }
}

/**
 * End the Keeper's turn: hand discards, durations tick down, then every
 * living enemy executes the intent it telegraphed, and rolls a new one.
 */
export function endTurn(state) {
  if (state.phase !== 'player') return;
  const p = state.player;
  if (p.powers.lastWatch) {
    p.block += blockGain(p.powers.lastWatch, p.statuses);
    log(state, 'The Last Watch sets its shield.');
  }
  state.discard.push(...state.hand);
  state.hand = [];
  for (const key of ['dim', 'exposed', 'frail']) {
    if (p.statuses[key] > 0) p.statuses[key]--;
  }
  emit(state, { type: 'enemyPhase' });

  for (const enemy of livingEnemies(state)) {
    if (state.phase !== 'player') return;
    if (enemy.statuses.sear > 0) {
      damageEnemy(state, enemy, enemy.statuses.sear, 'sear');
      enemy.statuses.sear--;
      if (!enemy.alive) continue;
    }
    enemy.block = 0;
    enemyActs(state, enemy);
    for (const key of ['dim', 'exposed', 'frail']) {
      if (enemy.statuses[key] > 0) enemy.statuses[key]--;
    }
    if (enemy.alive) rollIntent(enemy, state.rng, livingEnemies(state).length);
  }
  if (state.phase === 'player') beginPlayerTurn(state);
}

/** Total incoming attack damage telegraphed for this turn (UI warning). */
export function incomingDamage(state) {
  let total = 0;
  for (const enemy of livingEnemies(state)) {
    const intent = enemy.intent;
    if (intent && intent.kind === 'attack') {
      total += attackDamage(intent.n, enemy.statuses, state.player.statuses) * (intent.hits || 1);
    }
  }
  return total;
}
