# Continental Connect

A React Native Expo puzzle game inspired by Pacific–Atlantic Water Flow (LeetCode 417). Players start at the Pacific corner, swipe across an elevation grid, and visit every valid target whose downhill route can reach both oceans.

## Run it

```bash
npm install
npm start
```

Scan the QR code with Expo Go, or press `a`, `i`, or `w` in the Expo terminal. The app uses only Expo Go-compatible packages.

## Verification

```bash
npm run generate:levels
npm test
npm run typecheck
npm run lint
npm run export:web
```

## Level pipeline

`scripts/level-generator.mjs` deterministically creates all 50 level configurations. It synthesizes multi-octave, Perlin-like value-noise terrain and then:

1. Runs reverse-flow BFS from the Pacific and Atlantic borders.
2. Intersects both reachability maps to identify every mandatory target.
3. Runs directed Dijkstra from the start and every target using move costs 1 (downhill/level) and 2 (uphill).
4. Runs Held–Karp bitmask DP to find the exact minimum-energy visitation route.
5. Writes four static JSON files under `src/data/levels/` (15, 15, 15, and 5 levels).

The generated JSON includes the terrain, targets, exact energy, time limit, optimal moves, rewards, and reproducible seed. Tests replay every stored optimal route, confirm its energy, and ensure it visits every target.

## Meta-game

- 10-heart maximum; starting or restarting costs one heart.
- One heart regenerates every real-time 10 minutes, including while the app is closed.
- One rewarded ad immediately restores one heart.
- Five rewarded-ad completions grant 5 diamonds; one exact-route hint costs one diamond.
- Level rewards grant coins used for marker styles.
- The discreet `DEV` switch at the top of Levels unlocks all 50 expeditions.
- Level 1 opens the contextual lesson. The help button pauses any level and opens the swipeable guide, with a link to the dedicated How to Play screen.

The Supplies screen currently uses a clearly labeled rewarded-ad simulator. Connect the `watch-diamond-ad` and `watch-heart-ad` actions to your production ad provider and ad-unit IDs before publishing.
