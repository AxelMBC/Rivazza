# Review: best-laps-by-category

Snapshot: 13808abb36773a57d6500c4c21713ffe25bd0bcb

1. [duplicate] web/src/lib/dayHistory.ts:212 — `fastestOfAllDays` still groups cards by hand, the job this change extracted as `groupBy` in the same file · open
   Fix: group with `groupBy(cards, combinationId)` and take the ranked laps of each group.

## Decisions

- **Road cars named GT3.** Rule 1 takes a folder word `gt3` as enough, so the DLC Porsche `ks_porsche_911_gt3_rs` (class `street`) lands in GT3, against the intent of the "Road car named after GT3" scenario, which only covers the `gt3rs` spelling. `ks_porsche_911_gt3_cup_2017` (class `race`) does too. Neither has a `ui_car.json` in this install. Possible fix: ignore the folder name when the class is `street`; it needs rule 1 amended.
- **Kept laps saved before this change.** A lap only adds the class and tags to its own day's card, so an older card of a car that is not GT3 by name stays in Other, with an accent of its own, for as long as its laps are kept. Possible fix: `saveLap` also fills in the other saved cards of the same car; it needs a line in the `day-lap-history` spec.
