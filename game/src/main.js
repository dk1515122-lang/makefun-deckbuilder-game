// main.js — boot and wiring: owns the run, renders DOM screens over the
// painted canvas stage, drains combat events into damage numbers, shakes
// and sound, and routes every click/key from input.js into the engine.

import { Rng, freshSeedWord } from './seed-rng.js';
import { cardView } from './cards.js';
import { playCard, endTurn, usePotion, livingEnemies } from './combat.js';
import {
  newRun, chooseNode, resolveCombat, pickReward, shopBuy, shopRemoveCard,
  leaveRoom, restHeal, restUpgrade, eventChoice,
} from './run.js';
import {
  hudHtml, titleHtml, mapHtml, combatHtml, rewardHtml, shopHtml, restHtml,
  eventHtml, endHtml, deckViewerHtml, helpHtml, combatLayout, esc,
} from './render.js';
import { drawBackdrop, drawKeeper, drawCreature } from './art.js';
import { bindInput, fitStage } from './input.js';
import { ensureAudio, toggleMute, isMuted, sfx } from './audio.js';
import { stagedRunFromUrl } from './shots.js';

const stageEl = document.getElementById('stage');
const uiEl = document.getElementById('ui');
const floatersEl = document.getElementById('floaters');
const bgCanvas = document.getElementById('bg');
const actorCanvas = document.getElementById('actors');
const statusEl = document.getElementById('status');

window.addEventListener('error', (event) => {
  document.title = `ERROR: ${event.message}`;
  if (statusEl) statusEl.textContent = `Error: ${event.message}`;
});

const params = new URLSearchParams(location.search);
let seed = params.get('seed') || freshSeedWord(new Rng(String(Date.now())));
let run = stagedRunFromUrl(location.search) || newRun(seed);
let screen = params.get('shot') ? run.screen : 'title';
const ui = {
  selectedCard: null, selectedNeedsTarget: false,
  deckOpen: false, helpOpen: false, muted: false,
  removing: false, restMode: null, shopMessage: '',
};
const flashes = new Map(); // enemy uid -> flash expiry timestamp
let keeperFlashUntil = 0;
let shakeUntil = 0;

/** Rebuild the DOM for the current screen (canvas paints every frame). */
function render() {
  let html = hudHtml(run, ui);
  if (screen === 'title') html += titleHtml(run);
  else if (run.screen === 'map') html += mapHtml(run);
  else if (run.screen === 'combat') html += combatHtml(run, ui);
  else if (run.screen === 'reward') html += rewardHtml(run);
  else if (run.screen === 'shop') html += shopHtml(run, ui);
  else if (run.screen === 'rest') html += restHtml(run, ui);
  else if (run.screen === 'event') html += eventHtml(run);
  else if (run.screen === 'end') html += endHtml(run);
  if (ui.deckOpen) html += deckViewerHtml(run);
  if (ui.helpOpen) html += helpHtml();
  uiEl.innerHTML = html;
  const announce = run.screen === 'combat' && run.combat
    ? `Turn ${run.combat.turn}. ${run.combat.hand.length} cards in hand, ${run.combat.player.energy} Flame.`
    : run.message;
  if (statusEl) statusEl.textContent = announce;
}

/** Floating combat text over the stage, then gone. */
function floater(x, y, text, cls = '') {
  const el = document.createElement('div');
  el.className = `floater ${cls}`;
  el.textContent = text;
  el.style.left = `${x + (Math.random() - 0.5) * 36}px`;
  el.style.top = `${y}px`;
  floatersEl.appendChild(el);
  setTimeout(() => el.remove(), 1150);
}

function enemyPos(uid) {
  if (!run.combat) return { x: 900, y: 400 };
  const layout = combatLayout(run.combat.enemies.length);
  const index = run.combat.enemies.findIndex((e) => e.uid === uid);
  const pos = layout.enemies[Math.min(Math.max(index, 0), layout.enemies.length - 1)];
  return { x: pos.x, y: pos.y - 190 };
}

/** Turn engine events into numbers, flashes, shakes and sound. */
function drainEvents() {
  if (!run.combat) return;
  const events = run.combat.events.splice(0);
  events.forEach((event, i) => {
    const delay = Math.min(i * 130, 900);
    setTimeout(() => {
      switch (event.type) {
        case 'enemyHit': {
          const pos = enemyPos(event.uid);
          flashes.set(event.uid, performance.now() + 220);
          if (event.hpLoss > 0) floater(pos.x, pos.y, `-${event.hpLoss}`, event.hpLoss >= 14 ? 'big' : '');
          else if (event.blocked > 0) floater(pos.x, pos.y, 'BLOCKED', 'blocked');
          if (event.source === 'sear') sfx.sear(); else if (event.hpLoss >= 14) sfx.bigHit(); else sfx.hit();
          break;
        }
        case 'playerHit': {
          keeperFlashUntil = performance.now() + 220;
          if (event.hpLoss > 0) {
            floater(248, 400, `-${event.hpLoss}`, 'hurt');
            shakeUntil = performance.now() + 260;
            sfx.hurt();
          } else if (event.blocked > 0) {
            floater(248, 400, 'BLOCKED', 'blocked');
            sfx.block();
          }
          break;
        }
        case 'playerHeal': floater(248, 400, `+${event.n} HP`, 'heal'); sfx.heal(); break;
        case 'enemyHeal': { const p = enemyPos(event.uid); floater(p.x, p.y, `+${event.n}`, 'heal'); break; }
        case 'cardPlayed': floater(640, 470, event.name, 'card-name'); sfx.card(); break;
        case 'power': sfx.power(); break;
        case 'enemyDied': { const p = enemyPos(event.uid); floater(p.x, p.y - 30, 'SNUFFED', 'big'); sfx.death(); break; }
        case 'summoned': sfx.bell(); break;
        case 'turnStart': sfx.turn(); break;
        default: break;
      }
    }, delay);
  });
}

/** After any engine action: animate, sync HP, resolve fight end, repaint. */
function afterAction() {
  drainEvents();
  if (run.combat) {
    run.hp = run.combat.player.hp;
    if (run.combat.phase !== 'player') {
      const won = run.combat.phase === 'won';
      setTimeout(() => {
        resolveCombat(run);
        ui.selectedCard = null;
        if (won && run.screen === 'reward') sfx.reward();
        render();
      }, 850);
    }
  }
  render();
}

function tryPlayCard(index, targetUid = null) {
  const combat = run.combat;
  if (!combat || combat.phase !== 'player') return;
  const card = combat.hand[index];
  if (!card) return;
  const view = cardView(card);
  if (view.cost > combat.player.energy) {
    floater(640, 520, 'Not enough Flame', 'hurt');
    sfx.error();
    return;
  }
  if (view.target === 'enemy' && targetUid == null && livingEnemies(combat).length > 1) {
    ui.selectedCard = index;
    ui.selectedNeedsTarget = true;
    sfx.click();
    render();
    return;
  }
  ui.selectedCard = null;
  ui.selectedNeedsTarget = false;
  if (playCard(combat, index, targetUid)) afterAction();
}

const handlers = {
  begin() { ensureAudio(); sfx.bell(); screen = 'game'; run.screen = 'map'; render(); },
  again() {
    seed = freshSeedWord(new Rng(String(Date.now())));
    run = newRun(seed);
    screen = 'game';
    ui.selectedCard = null;
    render();
  },
  'reroll-seed'() {
    seed = freshSeedWord(new Rng(String(Date.now() + Math.random())));
    run = newRun(seed);
    render();
  },
  help() { ui.helpOpen = !ui.helpOpen; render(); },
  'toggle-deck'() { ui.deckOpen = !ui.deckOpen; render(); },
  'toggle-mute'() { ensureAudio(); ui.muted = toggleMute(); render(); },
  node(dataset) {
    ensureAudio();
    if (chooseNode(run, Number(dataset.id))) {
      ui.removing = false;
      ui.restMode = null;
      ui.shopMessage = '';
      sfx.click();
      drainEvents();
      render();
    }
  },
  card(dataset) { ensureAudio(); tryPlayCard(Number(dataset.index)); },
  enemy(dataset) {
    if (ui.selectedCard != null) tryPlayCard(ui.selectedCard, Number(dataset.uid));
  },
  'end-turn'() {
    ensureAudio();
    if (!run.combat || run.combat.phase !== 'player') return;
    ui.selectedCard = null;
    ui.selectedNeedsTarget = false;
    endTurn(run.combat);
    afterAction();
  },
  potion(dataset) {
    ensureAudio();
    const index = Number(dataset.index);
    const potionId = run.potions[index];
    if (!potionId || !run.combat) return;
    if (usePotion(run.combat, potionId)) {
      run.potions.splice(index, 1);
      afterAction();
    }
  },
  'reward-card'(dataset) { ensureAudio(); pickReward(run, Number(dataset.uid)); sfx.coin(); render(); },
  'reward-skip'() { pickReward(run, null); render(); },
  'shop-card'(dataset) { ui.shopMessage = shopBuy(run, 'card', Number(dataset.index)); sfx.coin(); render(); },
  'shop-relic'() { ui.shopMessage = shopBuy(run, 'relic', 0); sfx.coin(); render(); },
  'shop-potion'(dataset) { ui.shopMessage = shopBuy(run, 'potion', Number(dataset.index)); sfx.coin(); render(); },
  'shop-remove'() { ui.removing = !ui.removing; render(); },
  'shop-remove-pick'(dataset) {
    ui.shopMessage = shopRemoveCard(run, Number(dataset.uid));
    ui.removing = false;
    render();
  },
  'leave-room'() { leaveRoom(run); ui.removing = false; ui.restMode = null; render(); },
  'rest-heal'() { restHeal(run); sfx.heal(); render(); },
  'rest-upgrade'() { ui.restMode = ui.restMode === 'upgrade' ? null : 'upgrade'; render(); },
  'rest-upgrade-pick'(dataset) { if (restUpgrade(run, Number(dataset.uid))) { ui.restMode = null; sfx.power(); } render(); },
  'event-choice'(dataset) {
    ensureAudio();
    if (eventChoice(run, Number(dataset.index))) {
      drainEvents();
      render();
    }
  },
};

bindInput(stageEl, handlers, {
  endTurn() { if (screen !== 'title') handlers['end-turn'](); },
  playHand(index) { if (run.screen === 'combat') tryPlayCard(index); },
  toggleDeck() { handlers['toggle-deck'](); },
  toggleMute() { handlers['toggle-mute'](); },
  escape() {
    if (ui.helpOpen) ui.helpOpen = false;
    else if (ui.deckOpen) ui.deckOpen = false;
    else { ui.selectedCard = null; ui.selectedNeedsTarget = false; }
    render();
  },
  confirm() { if (screen === 'title') handlers.begin(); },
});
fitStage(stageEl);

/** Paint the backdrop and actors; DOM screens float above this stage. */
function paintStage(now) {
  const t = now / 1000;
  const bg = bgCanvas.getContext('2d');
  const actors = actorCanvas.getContext('2d');
  bg.clearRect(0, 0, 1280, 800);
  actors.clearRect(0, 0, 1280, 800);
  const shake = now < shakeUntil ? (Math.random() - 0.5) * 9 : 0;
  bg.save();
  bg.translate(shake, shake * 0.6);
  drawBackdrop(bg, 1280, 800, run.act, t);
  bg.restore();
  actors.save();
  actors.translate(shake, shake * 0.6);

  if (screen === 'title') {
    drawKeeper(actors, 300, 640, 1.55, t);
    drawCreature(actors, 'widow', 880, 640, 1.35, t);
    drawCreature(actors, 'imp', 1045, 645, 1.0, t);
    drawCreature(actors, 'moth', 735, 650, 0.95, t);
  } else if (run.screen === 'combat' && run.combat) {
    const layout = combatLayout(run.combat.enemies.length);
    drawKeeper(actors, layout.keeper.x, layout.keeper.y, layout.keeper.scale, t,
      now < keeperFlashUntil ? 1 : 0);
    run.combat.enemies.forEach((enemy, i) => {
      if (!enemy.alive) return;
      const pos = layout.enemies[Math.min(i, layout.enemies.length - 1)];
      const flash = now < (flashes.get(enemy.uid) || 0) ? 1 : 0;
      drawCreature(actors, enemy.art, pos.x, pos.y, enemy.scale * 1.18, t, flash);
    });
  } else if (run.screen !== 'map') {
    drawKeeper(actors, 170, 660, 1.25, t);
    if (run.screen === 'end' && run.result === 'lost') {
      drawCreature(actors, 'hollowtide', 1080, 660, 1.3, t);
    } else if (run.screen === 'event') {
      drawCreature(actors, 'chorister', 1090, 655, 1.05, t);
    } else if (run.screen === 'shop') {
      drawCreature(actors, 'crab', 1085, 660, 1.1, t);
    }
  }
  actors.restore();
  requestAnimationFrame(paintStage);
}

render();
requestAnimationFrame(paintStage);
// Exposed for the maker's screenshot/debug tooling; harmless in play.
window.__lanternfall = { get run() { return run; }, esc };
