# Two Oceans: Logic Puzzle economy contract

This document mirrors the authoritative constants in `src/data/shop-catalog.ts`.

## Fixed exchange rate

- 5 completed diamond ads = 5 diamonds.
- Partial progress persists; all 5 diamonds are granted together after the fifth completion.
- New players receive a one-time onboarding allowance of 2 Surveys and 1 Trail Step.
- Level 1 Surveys and level 6 Trail Steps use an unlimited level-local lesson supply. Lesson uses never modify saved inventory and vanish when the level screen closes.
- In Supplies, a Survey costs 1 diamond and a Trail Step costs 1 diamond. Supplies offers no hint ads or coin purchases.
- During gameplay only, tapping an empty usable hint offers 1 rewarded ad to use that hint immediately.
- Legacy diamond balances are multiplied by 5 once. Retired partial hint-ad progress converts one-for-one into stored hints.

## Level completion coin map

Coins are awarded once per level. Replays award zero coins. A complete 50-level run awards exactly 825 coins.

| Level | Coins | Level | Coins | Level | Coins | Level | Coins | Level | Coins |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | 12 | 11 | 14 | 21 | 16 | 31 | 18 | 41 | 20 |
| 2 | 12 | 12 | 14 | 22 | 16 | 32 | 18 | 42 | 20 |
| 3 | 12 | 13 | 14 | 23 | 16 | 33 | 18 | 43 | 20 |
| 4 | 12 | 14 | 14 | 24 | 16 | 34 | 18 | 44 | 20 |
| 5 | 12 | 15 | 14 | 25 | 16 | 35 | 18 | 45 | 20 |
| 6 | 13 | 16 | 15 | 26 | 17 | 36 | 19 | 46 | 21 |
| 7 | 13 | 17 | 15 | 27 | 17 | 37 | 19 | 47 | 21 |
| 8 | 13 | 18 | 15 | 28 | 17 | 38 | 19 | 48 | 21 |
| 9 | 13 | 19 | 15 | 29 | 17 | 39 | 19 | 49 | 21 |
| 10 | 13 | 20 | 15 | 30 | 17 | 40 | 19 | 50 | 21 |

## Catalog rules

- Themes: diamond-only; 24 paid themes cost 10–90 diamonds.
- Gameplay tile palettes: diamond-only; 14 paid palettes cost 10–70 diamonds.
- Standard markers: catalog positions 1–40 (including the free default) use coins.
- Exotic markers: the final 10 catalog positions use diamonds only, priced 15, 15, 20, 20, 25, 30, 35, 40, 50, and 60 diamonds.
- The cheapest paid standard marker costs 80 coins. At 8 coins per rewarded ad, it requires at least 10 ads if funded only by ads.

## Transaction safeguards

The reducer accepts item identifiers, never caller-provided prices or quantities. It resolves price and currency from the catalog, derives level rewards from the level ID, rejects repeat completion rewards, migrates the economy only once, and grants rewarded currency only from the ad provider's earned-reward callback.
