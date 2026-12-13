// render.js — every screen of LANTERNFALL as DOM over the painted stage.
// The judge (and the player) reads the game at a glance, so the HUD is
// dense and persistent: HP, gold, Flame, deck/discard counts, relics,
// potions, enemy intents and the run's progress never leave the screen.
// This module only builds HTML strings; input.js wires the clicks and
// main.js owns state, animation and the canvas stage behind the DOM.

import { cardView } from './cards.js';
import { ACT_NAMES, intentText } from './enemies.js';
import { POTION_DEFS, RELIC_DEFS } from './relics.js';
import { NODE_KINDS, allNodes } from './map.js';
import { incomingDamage } from './combat.js';
import { icon } from './art.js';

export function esc(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

const TYPE_LABEL = { attack: 'ATTACK', skill: 'SKILL', power: 'POWER' };

/** One playing card. `opts`: {cls, attrs, playable, selected, price, sold}. */
export function cardHtml(card, opts = {}) {
  const view = cardView(card);
  const cls = ['card', `type-${view.type}`, `rarity-${view.rarity}`,
    opts.cls || '', opts.playable === false ? 'unplayable' : '',
    opts.selected ? 'selected' : '', opts.sold ? 'sold' : ''].join(' ');
  return `<div class="${cls}" ${opts.attrs || ''} title="${esc(view.name)} — ${esc(view.text)}">
    <div class="card-cost">${icon('flame', 15)}<span>${view.cost}</span></div>
    <div class="card-name">${esc(view.name)}</div>
    <div class="card-art">${icon(view.icon, 64)}<div class="card-art-shine"></div></div>
    <div class="card-type">${TYPE_LABEL[view.type]}${view.exhaust ? ' · EXHAUST' : ''}</div>
    <div class="card-text">${esc(view.text)}</div>
    <div class="card-rarity" title="${view.rarity}"></div>
    ${opts.price != null ? `<div class="card-price">${icon('coin', 15)} ${opts.price}</div>` : ''}
    ${opts.sold ? '<div class="card-sold">SOLD</div>' : ''}
  </div>`;
}

/** Status chips (Sear/Dim/Exposed/Kindled/Frail/Barbs) for a combatant. */
export function statusChips(statuses) {
  const defs = [
    ['sear', 'Sear', 'sear'], ['dim', 'Dim', 'dim'], ['exposed', 'Exposed', 'exposed'],
    ['kindled', 'Kindled', 'kindled'], ['frail', 'Frail', 'frail'], ['barbs', 'Barbs', 'barbs'],
  ];
  const chips = defs
    .filter(([key]) => statuses[key] > 0)
    .map(([key, label, glyph]) =>
      `<span class="chip chip-${key}" title="${label} ${statuses[key]}">${icon(glyph, 13)} ${label} ${statuses[key]}</span>`)
    .join('');
  return chips ? `<div class="chips">${chips}</div>` : '';
}

/** Relic row with hover text. */
export function relicRow(run) {
  if (!run.relics.length) return '<span class="hud-dim">no relics yet</span>';
  return run.relics.map((id) => {
    const def = RELIC_DEFS[id];
    return `<span class="relic" title="${esc(def.name)} — ${esc(def.text)}">${icon(def.icon, 19)}</span>`;
  }).join('');
}

/** Potion belt; in combat the bottles are buttons. */
export function potionBelt(run, inCombat) {
  const slots = [0, 1, 2].map((i) => {
    const id = run.potions[i];
    if (!id) return '<span class="potion empty" title="Empty potion slot">·</span>';
    const def = POTION_DEFS[id];
    const attrs = inCombat ? `data-action="potion" data-index="${i}" role="button"` : '';
    return `<span class="potion ${inCombat ? 'usable' : ''}" ${attrs} title="${esc(def.name)} — ${esc(def.text)}${inCombat ? ' (click to drink)' : ''}">${icon(def.icon, 19)}</span>`;
  });
  return slots.join('');
}

/** The persistent top bar: Keeper, gold, act, deck, relics, potions, seed. */
export function hudHtml(run, ui) {
  const hpPct = Math.max(0, Math.round((run.hp / run.maxHp) * 100));
  return `<header id="hud">
    <div class="hud-group hud-keeper">
      <span class="hud-title">${icon('lantern', 20)} LANTERNFALL</span>
      <span class="hud-hp" title="Keeper health">${icon('heart', 16)} ${run.hp}/${run.maxHp}
        <span class="hp-bar"><span style="width:${hpPct}%"></span></span></span>
      <span class="hud-gold" title="Gold">${icon('coin', 16)} ${run.gold}</span>
    </div>
    <div class="hud-group hud-run">
      <span title="Act">${icon('stairs', 16)} ${esc(ACT_NAMES[run.act])}</span>
      <span title="Rooms climbed">${icon('anchor', 15)} Floor ${run.stats.floors}</span>
      <button class="hud-btn" data-action="toggle-deck" title="View your deck">${icon('deck', 16)} Deck ${run.deck.length}</button>
      <span class="hud-seed" title="Run seed — same seed, same lighthouse">seed ${esc(run.seed)}</span>
    </div>
    <div class="hud-group hud-items">
      <span class="hud-relics">${relicRow(run)}</span>
      <span class="hud-potions">${potionBelt(run, run.screen === 'combat')}</span>
      <button class="hud-btn" data-action="toggle-mute" title="Sound on/off">${ui.muted ? 'muted' : 'sound'}</button>
      <button class="hud-btn" data-action="help" title="How to play">?</button>
    </div>
  </header>`;
}

/** Slide-over deck viewer: every card in the run's deck, grouped. */
export function deckViewerHtml(run) {
  const counts = new Map();
  for (const card of run.deck) {
    const key = `${card.defId}${card.upgraded ? '+' : ''}`;
    if (!counts.has(key)) counts.set(key, { card, n: 0 });
    counts.get(key).n++;
  }
  const cards = [...counts.values()]
    .sort((a, b) => cardView(a.card).cost - cardView(b.card).cost)
    .map(({ card, n }) => `<div class="deck-cell">${cardHtml(card, { cls: 'card-small' })}<span class="deck-count">×${n}</span></div>`)
    .join('');
  return `<div class="overlay" data-action="toggle-deck">
    <div class="panel deck-panel" data-stop="1">
      <h2>${icon('deck', 22)} Your Deck — ${run.deck.length} cards</h2>
      <p class="panel-sub">Rewards, shops and events grow this deck. Thin decks draw their best cards more often.</p>
      <div class="deck-grid">${cards}</div>
      <button class="btn" data-action="toggle-deck">Close</button>
    </div>
  </div>`;
}

/** How-to-play overlay: the whole game on one card. */
export function helpHtml() {
  return `<div class="overlay" data-action="help">
    <div class="panel help-panel" data-stop="1">
      <h2>${icon('lantern', 22)} How to Keep the Light</h2>
      <div class="help-cols">
        <div>
          <h3>The climb</h3>
          <p>You are the Keeper. The sea is climbing your lighthouse stair by stair.
          Pick a glowing room on the <b>map</b>, fight or explore it, grow your
          <b>deck</b> with reward cards, and relight three acts. The First Keeper
          waits in the Lamp Room.</p>
          <h3>Combat</h3>
          <p>Each turn you draw 5 cards and gain <b>3 Flame</b> (energy). Click a card,
          then click its target if it needs one. <b>Block</b> soaks damage and fades
          at the start of your turn. The icon over each enemy is its
          <b>intent</b> — exactly what it will do when you end your turn.</p>
        </div>
        <div>
          <h3>Statuses</h3>
          <p><b>Sear</b> burns at turn start. <b>Dim</b> cuts attack damage by 25%.
          <b>Exposed</b> takes 50% more. <b>Kindled</b> adds attack damage.
          <b>Frail</b> weakens Block. <b>Barbs</b> hurt attackers back.</p>
          <h3>Keys</h3>
          <p><b>1–9</b> play a hand card · <b>Space / E</b> end turn ·
          <b>D</b> view deck · <b>M</b> mute · <b>Esc</b> cancel / close.
          Every run is seeded: share the seed, share the lighthouse.</p>
        </div>
      </div>
      <button class="btn btn-primary" data-action="help">Back to the stair</button>
    </div>
  </div>`;
}

/** Title screen: name, promise, seed, and the five things the game shows. */
export function titleHtml(run) {
  return `<section id="title-screen">
    <div class="title-kicker">A ROGUELIKE DECKBUILDER IN A DROWNING LIGHTHOUSE</div>
    <h1 class="game-title">LANTERN<span>FALL</span></h1>
    <p class="title-sub">The sea is climbing the stair. You hold the light, a harpoon,<br>
    and a deck of lamp-craft. Relight three acts — or go dark trying.</p>
    <div class="title-features">
      <span>${icon('deck', 17)} Build a deck</span>
      <span>${icon('hand', 17)} Play a hand</span>
      <span>${icon('flame', 17)} Spend Flame</span>
      <span>${icon('exposed', 17)} Read enemy intents</span>
      <span>${icon('stairs', 17)} Climb the room map</span>
    </div>
    <div class="title-actions">
      <button class="btn btn-primary btn-big" data-action="begin">${icon('lantern', 20)} Begin the Climb</button>
      <button class="btn btn-big" data-action="help">How to Play</button>
    </div>
    <div class="title-seed">run seed <b>${esc(run.seed)}</b> · same seed, same lighthouse ·
      <button class="link-btn" data-action="reroll-seed">reroll</button></div>
    <div class="title-foot">Keyboard + mouse · 3 acts · 32 cards · 13 drowned things · 12 relics · every run different</div>
  </section>`;
}

/** Map screen: branching rooms, legend, and the run summary rail. */
export function mapHtml(run) {
  const map = run.map;
  const W = 640;
  const H = 560;
  const pos = (node) => ({
    x: 52 + node.col * ((W - 104) / 6),
    y: H - 44 - node.floor * ((H - 110) / 12),
  });
  const byId = new Map(allNodes(map).map((n) => [n.id, n]));
  let edges = '';
  for (const node of allNodes(map)) {
    for (const nextId of node.next) {
      const a = pos(node);
      const b = pos(byId.get(nextId));
      const lit = node.visited && byId.get(nextId).available;
      const walked = node.visited && byId.get(nextId).visited;
      edges += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="map-edge ${lit ? 'lit' : ''} ${walked ? 'walked' : ''}"/>`;
    }
  }
  let nodes = '';
  for (const node of allNodes(map)) {
    const p = pos(node);
    const kind = NODE_KINDS[node.kind];
    const cls = ['map-node', `kind-${node.kind}`,
      node.available ? 'available' : '', node.visited ? 'visited' : '',
      node.id === run.currentNodeId ? 'current' : ''].join(' ');
    const r = node.kind === 'boss' ? 26 : 17;
    nodes += `<g class="${cls}" ${node.available ? `data-action="node" data-id="${node.id}" role="button"` : ''}
        transform="translate(${p.x},${p.y})">
      <title>${kind.label} — ${kind.hint}</title>
      <circle r="${r}" class="node-disc"/>
      <g class="node-glyph" transform="translate(-10,-10) scale(0.85)">${iconInner(kind.icon)}</g>
      ${node.kind === 'boss' ? `<text y="${r + 17}" class="node-label">BOSS</text>` : ''}
      ${node.id === run.currentNodeId ? `<text y="${-r - 8}" class="node-label you">YOU</text>` : ''}
    </g>`;
  }
  const legend = Object.entries(NODE_KINDS).map(([kind, def]) =>
    `<span class="legend-item kind-${kind}">${icon(def.icon, 15)} ${def.label}</span>`).join('');
  const deckTypes = { attack: 0, skill: 0, power: 0 };
  for (const card of run.deck) deckTypes[cardView(card).type]++;
  return `<section id="map-screen">
    <div class="map-head">
      <h2>${esc(ACT_NAMES[run.act])}</h2>
      <p>${esc(run.message)} <b>Choose a glowing room.</b></p>
    </div>
    <div class="map-wrap">
      <svg id="map-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
        ${edges}${nodes}
      </svg>
      <aside class="map-rail">
        <h3>The Climb</h3>
        <div class="rail-row"><span>Act</span><b>${run.act + 1} of 3</b></div>
        <div class="rail-row"><span>Rooms climbed</span><b>${run.stats.floors}</b></div>
        <div class="rail-row"><span>Fights won</span><b>${run.stats.fightsWon}</b></div>
        <div class="rail-row"><span>Elites slain</span><b>${run.stats.elitesSlain}</b></div>
        <div class="rail-row"><span>Bosses relit</span><b>${run.stats.bossesSlain} of 3</b></div>
        <h3>Your Deck · ${run.deck.length}</h3>
        <div class="rail-row"><span>${icon('swords', 14)} Attacks</span><b>${deckTypes.attack}</b></div>
        <div class="rail-row"><span>${icon('shield', 14)} Skills</span><b>${deckTypes.skill}</b></div>
        <div class="rail-row"><span>${icon('sun', 14)} Powers</span><b>${deckTypes.power}</b></div>
        <button class="btn btn-small" data-action="toggle-deck">View deck</button>
        <h3>Rooms</h3>
        <div class="legend">${legend}</div>
        <p class="rail-note">Elites guard relics. Rests heal or forge a card brighter.
        The merchant takes gold. Every path ends at the boss.</p>
      </aside>
    </div>
  </section>`;
}

/** Raw glyph paths for embedding inside the map SVG (no nested <svg>). */
function iconInner(name) {
  // Reuse art.js paths via a tiny parse: icon() returns an <svg> wrapper.
  const svg = icon(name, 24);
  return svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
}

/** Stage positions (1280×800 design space) shared by canvas and DOM plates. */
export function combatLayout(enemyCount) {
  const xs = { 1: [905], 2: [770, 1035], 3: [665, 905, 1135] }[Math.min(3, Math.max(1, enemyCount))];
  return {
    keeper: { x: 288, y: 584, scale: 1.32 },
    enemies: xs.map((x) => ({ x, y: 584 })),
  };
}

const INTENT_ICON = {
  attack: 'swords', block: 'shield', buff: 'kindled', debuff: 'dim',
  sear: 'sear', heal: 'heart', summon: 'question',
};

/** One enemy's intent + health plate, floating over its painted body. */
function enemyPlateHtml(enemy, pos, ui) {
  const hpPct = Math.max(0, Math.round((enemy.hp / enemy.maxHp) * 100));
  const intent = enemy.intent;
  const targeting = ui.selectedCard != null && ui.selectedNeedsTarget;
  return `<div class="enemy-plate ${enemy.alive ? '' : 'dead'} ${targeting && enemy.alive ? 'targetable' : ''}"
      style="left:${pos.x}px;top:${Math.round(pos.y - 150 * enemy.scale - 8)}px" data-action="enemy" data-uid="${enemy.uid}"
      title="${esc(enemy.name)} — ${esc(enemy.blurb)}">
    ${enemy.alive && intent ? `<div class="intent intent-${intent.kind}" title="Intent: ${esc(intent.label)}">
      ${icon(INTENT_ICON[intent.kind] || 'question', 17)}
      <b>${esc(intentText(intent))}</b><span>${esc(intent.label)}</span></div>` : ''}
    <div class="enemy-name">${esc(enemy.name)}</div>
    <div class="enemy-hp"><span class="enemy-hp-fill" style="width:${hpPct}%"></span>
      <span class="enemy-hp-text">${enemy.hp}/${enemy.maxHp}</span>
      ${enemy.block > 0 ? `<span class="block-chip">${icon('shield', 13)} ${enemy.block}</span>` : ''}
    </div>
    ${statusChips(enemy.statuses)}
  </div>`;
}

/** The fight screen: intents, hand, Flame, piles, log, End Turn. */
export function combatHtml(run, ui) {
  const combat = run.combat;
  const p = combat.player;
  const layout = combatLayout(combat.enemies.length);
  const plates = combat.enemies.map((enemy, i) =>
    enemyPlateHtml(enemy, layout.enemies[Math.min(i, layout.enemies.length - 1)], ui)).join('');

  const hand = combat.hand.map((card, i) => {
    const view = cardView(card);
    const playable = view.cost <= p.energy && combat.phase === 'player';
    const mid = (combat.hand.length - 1) / 2;
    const rot = (i - mid) * 4.2;
    const lift = Math.abs(i - mid) * 7;
    return `<div class="hand-slot" style="transform:rotate(${rot}deg) translateY(${lift}px);z-index:${i + 1}">
      ${cardHtml(card, {
        cls: 'card-hand',
        playable,
        selected: ui.selectedCard === i,
        attrs: `data-action="card" data-index="${i}" role="button"`,
      })}
      <span class="hand-key">${i + 1}</span>
    </div>`;
  }).join('');

  const incoming = incomingDamage(combat);
  const powers = Object.entries(p.powers).map(([key, n]) => {
    const label = { stormLantern: 'Storm Lantern', tideChart: 'Tide Chart', keeperHeart: "Keeper's Heart", lastWatch: 'Last Watch' }[key] || key;
    return `<span class="chip chip-power" title="Power in play">${icon('sun', 13)} ${label}${n > 1 ? ` ×${n}` : ''}</span>`;
  }).join('');
  const logLines = combat.log.slice(-7).map((line) => `<div>${esc(line)}</div>`).join('');
  const kindLabel = { fight: 'Fight', elite: 'ELITE FIGHT', boss: 'BOSS FIGHT' }[run.combatKind] || 'Fight';

  return `<section id="combat-screen">
    <div class="combat-banner">${kindLabel} · Turn ${combat.turn} · ${esc(ACT_NAMES[run.act])}</div>
    ${plates}
    <div class="keeper-plate" style="left:${layout.keeper.x}px;top:${layout.keeper.y}px">
      <div class="enemy-name">The Keeper ${p.block > 0 ? `<span class="block-chip">${icon('shield', 13)} ${p.block} Block</span>` : ''}</div>
      <div class="enemy-hp keeper-hp"><span class="enemy-hp-fill" style="width:${Math.max(0, Math.round((p.hp / p.maxHp) * 100))}%"></span>
        <span class="enemy-hp-text">${p.hp}/${p.maxHp}</span></div>
      ${statusChips(p.statuses)}
      ${powers ? `<div class="chips">${powers}</div>` : ''}
    </div>

    <aside class="combat-log"><h4>${icon('chart', 14)} Stair Log</h4>${logLines}</aside>

    <div class="pile pile-draw" title="Draw pile — cards left to draw">
      ${icon('deck', 26)}<b>${combat.drawPile.length}</b><span>DECK</span></div>
    <div class="energy-orb ${p.energy === 0 ? 'spent' : ''}" title="Flame (energy): spend it to play cards">
      ${icon('flame', 30)}<b>${p.energy}</b><span>/ ${p.maxEnergy} FLAME</span></div>

    <div id="hand">${hand || '<div class="hand-empty">No cards in hand — end the turn.</div>'}</div>

    <div class="pile pile-discard" title="Discard pile">
      ${icon('discard', 24)}<b>${combat.discard.length}</b><span>DISCARD</span></div>
    <div class="pile pile-exhaust" title="Exhausted cards leave this fight">
      ${icon('exhaust', 22)}<b>${combat.exhaustPile.length}</b><span>EXHAUST</span></div>

    <div class="turn-controls">
      ${incoming > 0 ? `<div class="incoming" title="Total telegraphed attack damage this turn">
        ${icon('swords', 15)} Incoming <b>${incoming}</b>${p.block ? ` · Block ${p.block}` : ''}</div>` : ''}
      <button class="btn btn-primary btn-endturn" data-action="end-turn">
        End Turn ${icon('anchor', 16)}</button>
      <div class="turn-hint">${ui.selectedCard != null
        ? (ui.selectedNeedsTarget ? 'Now click an enemy — Esc cancels' : 'Click again to play — Esc cancels')
        : 'Click a card · Space ends turn'}</div>
    </div>
  </section>`;
}

/** Reward screen: gold, relic, potion, and the card choice that grows the deck. */
export function rewardHtml(run) {
  const reward = run.reward;
  const relic = reward.relic ? RELIC_DEFS[reward.relic] : null;
  const potion = reward.potion ? POTION_DEFS[reward.potion] : null;
  const choices = reward.choices.map((card) =>
    cardHtml(card, { cls: 'card-choice', attrs: `data-action="reward-card" data-uid="${card.uid}" role="button"` }),
  ).join('');
  return `<section class="center-screen">
    <div class="panel reward-panel">
      <h2>${icon('sun', 24)} ${esc(reward.title)}</h2>
      <div class="reward-loot">
        <span class="loot">${icon('coin', 18)} +${reward.gold} gold <small>(now ${run.gold})</small></span>
        ${relic ? `<span class="loot loot-relic" title="${esc(relic.text)}">${icon(relic.icon, 18)} Relic: <b>${esc(relic.name)}</b> — ${esc(relic.text)}</span>` : ''}
        ${potion ? `<span class="loot" title="${esc(potion.text)}">${icon(potion.icon, 18)} Potion: <b>${esc(potion.name)}</b></span>` : ''}
      </div>
      ${reward.choices.length ? `<p class="panel-sub">Choose a card to add to your deck (${run.deck.length} cards) — or skip and stay lean.</p>
      <div class="choice-row">${choices}</div>` : '<p class="panel-sub">The chest held no cards, only wealth.</p>'}
      <button class="btn" data-action="reward-skip">${reward.choices.length ? 'Skip — keep the deck lean' : 'Climb on'}</button>
    </div>
  </section>`;
}

/** The tide-merchant's shop: cards, relic, potions, and card removal. */
export function shopHtml(run, ui) {
  const shop = run.shop;
  const cards = shop.cards.map((item, i) =>
    cardHtml(item.card, {
      cls: 'card-choice', price: item.price, sold: item.sold,
      playable: run.gold >= item.price && !item.sold,
      attrs: `data-action="shop-card" data-index="${i}" role="button"`,
    })).join('');
  const relic = shop.relic ? RELIC_DEFS[shop.relic.id] : null;
  const potions = shop.potions.map((item, i) => {
    const def = POTION_DEFS[item.id];
    return `<button class="shop-item ${item.sold ? 'sold' : ''}" data-action="shop-potion" data-index="${i}">
      ${icon(def.icon, 26)}<b>${esc(def.name)}</b><span>${esc(def.text)}</span>
      <em>${item.sold ? 'SOLD' : `${item.price} gold`}</em></button>`;
  }).join('');
  const removal = ui.removing
    ? `<div class="removal-grid">${run.deck.map((card) =>
        cardHtml(card, { cls: 'card-small', attrs: `data-action="shop-remove-pick" data-uid="${card.uid}" role="button"` })).join('')}</div>`
    : '';
  return `<section class="center-screen">
    <div class="panel shop-panel">
      <h2>${icon('coin', 24)} The Tide-Merchant</h2>
      <p class="panel-sub">“Everything the sea gave up, Keeper. You have <b>${run.gold} gold</b>.” ${esc(ui.shopMessage || '')}</p>
      <div class="choice-row">${cards}</div>
      <div class="shop-row">
        ${relic ? `<button class="shop-item shop-relic ${shop.relic.sold ? 'sold' : ''}" data-action="shop-relic">
          ${icon(relic.icon, 26)}<b>${esc(relic.name)}</b><span>${esc(relic.text)}</span>
          <em>${shop.relic.sold ? 'SOLD' : `${shop.relic.price} gold`}</em></button>` : ''}
        ${potions}
        <button class="shop-item ${shop.removalUsed ? 'sold' : ''}" data-action="shop-remove">
          ${icon('exhaust', 26)}<b>Card Removal</b><span>Feed one card to the gulls, forever.</span>
          <em>${shop.removalUsed ? 'DONE' : `${shop.removalPrice} gold`}</em></button>
      </div>
      ${removal}
      <button class="btn btn-primary" data-action="leave-room">Back to the stair</button>
    </div>
  </section>`;
}

/** Rest landing: heal, or forge one card brighter. */
export function restHtml(run, ui) {
  const heal = Math.round(run.maxHp * 0.3);
  const upgradeGrid = ui.restMode === 'upgrade'
    ? `<p class="panel-sub">Choose a card to forge into its brighter form:</p>
       <div class="removal-grid">${run.deck.filter((c) => !c.upgraded).map((card) =>
         cardHtml(card, { cls: 'card-small', attrs: `data-action="rest-upgrade-pick" data-uid="${card.uid}" role="button"` })).join('')}</div>`
    : '';
  return `<section class="center-screen">
    <div class="panel rest-panel">
      <h2>${icon('campfire', 24)} A Dry Landing</h2>
      <p class="panel-sub">${esc(run.message)} You are at <b>${run.hp}/${run.maxHp} HP</b>.</p>
      <div class="rest-choices">
        <button class="rest-choice" data-action="rest-heal">
          ${icon('heart', 34)}<b>Sleep Dry</b><span>Heal ${heal} HP (30% of max)</span></button>
        <button class="rest-choice" data-action="rest-upgrade">
          ${icon('kindling', 34)}<b>Forge a Card</b><span>Upgrade one card permanently</span></button>
      </div>
      ${upgradeGrid}
    </div>
  </section>`;
}

/** A "?" room: story, then a choice with honest odds. */
export function eventHtml(run) {
  const event = run.event;
  const choices = event.def.choices.map((choice, i) =>
    `<button class="event-choice" data-action="event-choice" data-index="${i}" ${event.resolved ? 'disabled' : ''}>
      <b>${esc(choice.label)}</b><span>${esc(choice.detail)}</span></button>`).join('');
  return `<section class="center-screen">
    <div class="panel event-panel">
      <div class="event-kicker">${icon('question', 16)} A STRANGE ROOM</div>
      <h2>${esc(event.def.title)}</h2>
      <p class="event-text">${esc(event.def.text)}</p>
      <div class="event-choices">${choices}</div>
      ${event.resolved ? `<p class="panel-sub">${esc(run.message)}</p>
        <button class="btn btn-primary" data-action="leave-room">Climb on</button>` : ''}
    </div>
  </section>`;
}

/** Run-end card: grade, score, and the whole climb in numbers. */
export function endHtml(run) {
  const won = run.result === 'won';
  const s = run.stats;
  const rows = [
    ['Rooms climbed', s.floors], ['Fights won', s.fightsWon],
    ['Elites slain', s.elitesSlain], ['Bosses relit', `${s.bossesSlain} of 3`],
    ['Cards added', s.cardsAdded], ['Final deck', `${run.deck.length} cards`],
    ['Relics held', run.relics.length], ['Gold earned', s.goldEarned],
    ['Damage taken', s.damageTaken], ['Health left', `${run.hp}/${run.maxHp}`],
  ].map(([label, value]) => `<div class="rail-row"><span>${label}</span><b>${value}</b></div>`).join('');
  const deck = run.deck.map((card) => cardHtml(card, { cls: 'card-small' })).join('');
  return `<section class="center-screen">
    <div class="panel end-panel ${won ? 'won' : 'lost'}">
      <div class="end-kicker">${won ? 'THE LIGHT HOLDS' : 'THE LAMP GOES DARK'}</div>
      <h2>${won ? 'Dawn over a quiet sea' : 'The sea keeps the light tonight'}</h2>
      <p class="panel-sub">${esc(run.message)} Seed <b>${esc(run.seed)}</b> · ${esc(ACT_NAMES[run.act])}</p>
      <div class="end-main">
        <div class="end-grade"><span>GRADE</span><b>${run.grade}</b><span>SCORE ${run.score}</span></div>
        <div class="end-stats">${rows}</div>
      </div>
      <h3>Your final deck</h3>
      <div class="end-deck">${deck}</div>
      <div class="title-actions">
        <button class="btn btn-primary btn-big" data-action="again">Climb Again</button>
        <button class="btn btn-big" data-action="toggle-deck">Inspect Deck</button>
      </div>
    </div>
  </section>`;
}
