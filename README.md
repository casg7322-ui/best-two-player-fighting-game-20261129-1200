# Cinder Clash — Ashes of the Twin Forge

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/casg7322-ui/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/casg7322-ui/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

A complete, original two-player fighting game that plays offline in a desktop
browser from its own files. No network requests, no external assets, no
libraries — vanilla JavaScript on a 1280×720 canvas, with synthesized WebAudio
sound effects.

**Bounty:** [best-two-player-fighting-game-20261129-1200](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
· Built with [make.fun](https://make.fun/r/e0ar5hn0)

## The fight

**KIRA — the Ember Swift** (crimson, fast, long reach) vs **DORU — the Stone
Bulwark** (teal, slow, heavy hits). Best of three rounds, first to two wins.
60-second rounds, 100 HP each, a meter that fills as you deal and take damage.

| System | How it works |
| --- | --- |
| Strikes | Jab, kick and sweep — each with its own startup, range, damage, stun and knockback |
| Projectiles | Ember Bolt / Stone Shot — a fireball with a cooldown, blocked or jumped |
| Rush | A lunging heavy attack that costs 50 meter — the comeback button |
| Block | Hold to block: chip damage only, no stun |
| Knockdown | Sweeps put the foe on the floor for 42 frames |
| Draws | A tied round replays once at 30 seconds; a second tie goes to a judge decision on meter |

## Controls

| | Move | Jump | Block | Jab | Kick | Sweep | Bolt | Rush |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **P1 — Kira** | A / D | W | S | F | G | H | R | T |
| **P2 — Doru** | ← / → | ↑ | ↓ | K | L | ; | O | P |

Title screen: **1** = 1P vs CPU, **2** = 2P local, **0** = CPU demo (click works
too). **P** pauses a fight; at the end, **R** rematches and **T** returns to
the title.

## CPU opponent

A range state machine with a seeded RNG: it closes distance from far away,
throws bolts, rushes a hurt foe when the meter is full, blocks winding-up
attacks, and sometimes just freezes — easy, normal and hard reaction speeds.
Two CPUs can play each other, so every match is provable end to end.

## Verification

Every match is provable headlessly: the pure simulation in `game/js/engine.js`
runs in Node with the CPU autopilot from `game/js/brain.js`, so CPU-vs-CPU
matches on fixed seeds always finish with a match winner, hard beats easy,
and an idle-vs-idle match terminates through a draw, a 30-second replay and a
judge decision instead of looping forever.

## Play it

Serve the `game/` folder with any static server and open `index.html`:

```sh
npx serve game
# or: python3 -m http.server -d game
```

## Files

```
game/index.html        canvas + stylesheet/script tags
game/css/arena.css     page frame and screenshot-fit rules
game/js/fighters.js    arena constants, move tables, seeded RNG
game/js/engine.js      pure 60 Hz simulation (no DOM)
game/js/brain.js       CPU autopilot
game/js/render.js      stage, fighters, HUD, banners, particles
game/js/sound.js       WebAudio synth effects
game/js/input.js       keyboard, edge-triggered attacks
game/js/main.js        loop, modes, ?shot= staging
main.ts                hands game/ + screenshots/ in, writes dossier.json
vendor/makefun-game.ts make.fun dossier library (kit copy, unchanged)
```

## License

MIT — see [LICENSE](LICENSE).
