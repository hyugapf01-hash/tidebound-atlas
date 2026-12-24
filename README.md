# tidebound-atlas

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/hyugapf01-hash/tidebound-atlas/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/hyugapf01-hash/tidebound-atlas/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

**Tidebound Atlas** is an open-world parcel run across the Sable Isles: six wobbled
islands, nine named landmarks — Port Sable, Lantern Market, Gullspire Lighthouse,
Brinewood Village, Copperwind Mill, Mistral Observatory, Ember Chapel, Saltpan Docks
and the Driftwood Teahouse — and **eight parcels** to deliver between dawn and sunset.
Walk the villages, ride a bicycle down the coast roads, board a sailboat at the docks
and cross the channels; every hand-over chains to the next, fast legs pay bonus coins,
and the last run carries lamp oil to the lighthouse before its light is lit.

The world is original and procedural from a fixed seed: sand-rimmed islands, pine and
orchard trees, roofed villages, market stalls with bunting, a turning windmill, a
rotating lighthouse beam at dusk, villagers with advice, a travelling rain shower,
drifting cloud shadows and a full day cycle from dawn warmth to amber dusk. The HUD
never leaves you lost — task ledger with distance, compass with a target tick, sunset
clock, a live minimap with the gold route dashed in, an edge arrow naming the next
landmark, and a full unfoldable atlas (M) naming every island and landmark. Sound is
synthesised WebAudio: sea wash, gulls, footsteps and delivery chimes. No images, no
libraries, no network: static files only.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. Controls: WASD/arrows or hold
the mouse to steer, Shift sprint, E to ride a bicycle / board a sailboat / step
ashore, M atlas, P pause, N sound, R restart after the day ends. Deliver all eight
parcels before the six-minute day runs out; coins plus time left earn up to three stars.

## Files

- `main.ts` — hands the game in: copies `game/` + `screenshots/` to `/output` and writes the dossier
- `game/` — the playable game, static files only (`game/index.html` + ES modules in `game/src/`: config, world, quests, player, render, hud, audio, input, shots, main)
- `screenshots/` — real renders of the game in a browser
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `LICENSE` — MIT
- `.makefun/owner.json` — payout wallet claim

---

<sub>Entered on [make.fun](https://make.fun/?ref=xj0pp6s9&utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
