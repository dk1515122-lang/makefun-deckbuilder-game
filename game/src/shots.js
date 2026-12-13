// shots.js — staged, honest game states for screenshots (?shot=combat etc).
// Nothing here fakes a picture: each stage builds a real run through the
// same engine the player uses, plays real turns with a simple policy, and
// hands the live state to the normal renderer. The maker uses these to
// take the entry's screenshots; players can peek with the same URLs.

import { Rng } from './seed-rng.js';
import { cardView, makeCard } from './cards.js';
import { startCombat, playCard, endTurn, livingEnemies } from './combat.js';
import { newRun, gainRelic } from './run.js';
import { advanceTo, generateActMap } from './map.js';

/** A mid-run deck: starter cards plus the rewards a climb would have added. */
function grownDeck() {
  const run = newRun('stage');
  const additions = ['fresnel_lens', 'lantern_swing', 'kindling', 'fog_bell', 'ember_jar', 'steady_hand'];
  for (const id of additions) run.deck.push(makeCard(id));
  run.deck[0].upgraded = true;
  run.deck[4].upgraded = true;
  return run;
}

/** Play up to n sensible cards: powers and buffs first, then attacks. */
function playPolicy(state, maxPlays, keepHand = 0) {
  let played = 0;
  while (played < maxPlays && state.hand.length > keepHand && state.phase === 'player') {
    const order = state.hand
      .map((card, i) => ({ i, view: cardView(card) }))
      .filter(({ view }) => view.cost <= state.player.energy)
      .sort((a, b) => {
        const rank = (v) => (v.type === 'power' ? 0 : v.type === 'skill' ? 1 : 2);
        return rank(a.view) - rank(b.view) || b.view.cost - a.view.cost;
      });
    if (!order.length) break;
    const target = livingEnemies(state).sort((a, b) => a.hp - b.hp)[0];
    if (!playCard(state, order[0].i, target ? target.uid : null)) break;
    played++;
  }
  return played;
}

function stageRun(seed, act) {
  const run = grownDeck();
  run.seed = seed;
  run.act = act;
  run.map = generateActMap(new Rng(seed).fork(`map-act-${act}`), act);
  run.gold = 168;
  run.hp = 54;
  run.maxHp = 84;
  gainRelic(run, 'brass_key');
  gainRelic(run, 'salt_crown');
  gainRelic(run, 'chart_of_teeth');
  run.potions = ['ember_tonic', 'spark_bottle'];
  run.stats.floors = act * 13 + 7;
  run.stats.fightsWon = act * 9 + 5;
  run.stats.elitesSlain = act + 1;
  run.stats.bossesSlain = act;
  return run;
}

/** Shot 1 (cover): mid-combat — hand fanned, intents up, statuses live. */
export function stageCombat(seed) {
  const run = stageRun(seed, 0);
  run.combatKind = 'elite';
  run.combat = startCombat({
    deck: run.deck, hp: run.hp, maxHp: run.maxHp, relics: run.relics,
    enemyIds: ['drowned_chorister', 'lantern_moth'], act: 0,
    rng: new Rng(seed).fork('shot-combat'),
  });
  // Two real turns, then a partial third: damage dealt, Sear ticking,
  // Block up, Flame partly spent, a full readable hand.
  playPolicy(run.combat, 3);
  endTurn(run.combat);
  playPolicy(run.combat, 3);
  endTurn(run.combat);
  playPolicy(run.combat, 2, 4);
  run.hp = run.combat.player.hp;
  run.screen = 'combat';
  return run;
}

/** Shot 2: the branching room map mid-run, path walked, boss ahead. */
export function stageMap(seed) {
  const run = stageRun(seed, 1);
  // Walk a real path up the first six floors so visited/lit states show.
  let node = run.map.floors[0][1] || run.map.floors[0][0];
  advanceTo(run.map, node.id);
  run.currentNodeId = node.id;
  for (let step = 0; step < 5; step++) {
    const nextId = node.next[Math.min(step % 2, node.next.length - 1)];
    node = run.map.floors.flat().find((n) => n.id === nextId) || node;
    advanceTo(run.map, node.id);
    run.currentNodeId = node.id;
  }
  run.message = 'Act II is lit behind you. The chapel bells are ringing themselves.';
  run.screen = 'map';
  return run;
}

/** Shot 3: the reward choice — deck growth, relic and potion in hand. */
export function stageReward(seed) {
  const run = stageRun(seed, 1);
  run.reward = {
    gold: 44,
    choices: [makeCard('first_light'), makeCard('tide_chart'), makeCard('barnacle_wall'), makeCard('chain_lightning')],
    relic: 'fog_horn',
    potion: 'clear_sight',
    title: 'Elite Slain',
    kind: 'elite',
  };
  gainRelic(run, 'fog_horn');
  run.screen = 'reward';
  return run;
}

/** Shot 4: the final boss, mid-fight, with her summoned wraith. */
export function stageBoss(seed) {
  const run = stageRun(seed, 2);
  run.deck.push(makeCard('keeper_heart'), makeCard('white_whale'), makeCard('iron_tide'));
  run.hp = 61;
  run.combatKind = 'boss';
  run.combat = startCombat({
    deck: run.deck, hp: run.hp, maxHp: run.maxHp, relics: run.relics,
    enemyIds: ['first_keeper', 'bell_wraith'], act: 2,
    rng: new Rng(seed).fork('shot-boss'),
  });
  playPolicy(run.combat, 3);
  endTurn(run.combat);
  playPolicy(run.combat, 3);
  endTurn(run.combat);
  playPolicy(run.combat, 2, 4);
  run.hp = run.combat.player.hp;
  run.screen = 'combat';
  return run;
}

/** Dispatch ?shot=<name>&seed=<seed> to a staged run (null = normal game). */
export function stagedRunFromUrl(search) {
  const params = new URLSearchParams(search);
  const shot = params.get('shot');
  if (!shot) return null;
  const seed = params.get('seed') || 'LANTERN-1';
  const stages = { combat: stageCombat, map: stageMap, reward: stageReward, boss: stageBoss };
  return stages[shot] ? stages[shot](seed) : null;
}
