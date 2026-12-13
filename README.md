# LANTERNFALL — a roguelike deckbuilder in a drowning lighthouse

[![make.fun bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/dk1515122-lang/makefun-deckbuilder-game/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/dk1515122-lang/makefun-deckbuilder-game/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

The sea is climbing the lighthouse stair, room by room. You are the Keeper:
you hold the light, a harpoon, and a **deck** of lamp-craft. Climb the
branching **map of rooms** through three acts — the Flooded Stair, the
Sunken Chapel, the Lamp Room — drafting cards after every fight, reading
each drowned thing's telegraphed **intent**, and spending your **Flame**
(energy) on a **hand** of cards each turn. Relight all three acts, or go
dark trying. Every run is seeded: share the seed, share the lighthouse.

![Mid-combat: hand fanned, Flame counter, enemy intents telegraphed](screenshots/1-combat.jpg)

## Play

Open `game/index.html` in desktop Chrome — it plays fully offline, no
build step, no network requests, no assets: every picture is drawn by
canvas/SVG code and every sound is synthesized with WebAudio.
Or serve it: `node serve.ts`, then http://localhost:8080

- **Mouse:** click a card, then click its target if it needs one. Click a
  glowing room to climb. Potions in the top bar are clickable in combat.
- **Keys:** `1`–`9` play a hand card · `Space`/`E` end turn · `D` view
  deck · `M` mute · `Esc` cancel/close.
- **Seed:** `?seed=TIDE-4821` replays an exact run; the title screen shows
  and rerolls the seed.

## The game

- **32 cards** (attacks, skills, powers; common/uncommon/rare), each with
  an upgraded "+" form forged at rest sites and events. Keywords: Sear,
  Dim, Exposed, Kindled, Frail, Barbs, Exhaust.
- **13 drowned things** with intent machines — brine imps, glass eels,
  drowned choristers, tide widows, bell wraiths — plus 3 elites guarding
  relics and 3 act bosses, ending with the First Keeper.
- **Branching map:** 12 floors per act of fights, elites, mystery rooms
  (6 written events), rests, the tide-merchant's shop and treasure,
  every path ending at the boss.
- **12 relics, 6 potions**, gold, card removal, score and grade (S–E)
  on the run-end card.
- **Complete loop:** title → map → combat → card reward → … → boss →
  next act → victory/defeat, with a persistent HUD (HP, gold, deck,
  relics, potions, seed) and a combat log.

## Source layout

One clear job per file under `game/src/`:

| File | Job |
|---|---|
| `seed-rng.js` | Deterministic seeded randomness; named streams per system |
| `cards.js` | The 32-card table: costs, effects as data, upgrades, reward rolls |
| `enemies.js` | 13 intent machines, encounter tables, elites and bosses |
| `relics.js` | 12 relics, 6 potions, 6 mystery-room events |
| `map.js` | Branching room-map generation, reachability guarantees |
| `combat.js` | Pure fight engine: turns, Flame, hand/draw/discard, statuses |
| `run.js` | Run state machine: map → combat → reward/shop/rest/event → end |
| `art.js` | All pictures drawn by code: backdrop, Keeper, creatures, glyphs |
| `render.js` | Every screen as DOM over the painted stage; persistent HUD |
| `input.js` | Delegated mouse + keyboard, stage fitting |
| `audio.js` | Synthesized WebAudio sound: sea bed, card snaps, bell tolls |
| `shots.js` | Staged real states for the maker's screenshots (`?shot=…`) |
| `main.js` | Boot, wiring, event draining into damage numbers and sound |

`main.ts` (Node 22, standard library only) hands the game in: it copies
`game/` and `screenshots/` to `/output` and writes `dossier.json` with
the kit's `buildDossier` from `vendor/makefun-game.ts`.

## Screenshots

Real renders of the game's own code in headless Chromium, staged through
`game/src/shots.js` (`?shot=combat|map|reward|boss&seed=LANTERN-1`):
mid-combat cover, the branching room map, the card-reward choice, and
the final boss fight.

## License

MIT — see `LICENSE`. An original game: theme, names, art, sounds and
code were made for this bounty; no existing game's material is used.
Entered in the make.fun bounty at
https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600
