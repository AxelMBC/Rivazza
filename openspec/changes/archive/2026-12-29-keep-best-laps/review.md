# Review: keep-best-laps

Snapshot: 98ecea7d36d0037310c30351400ac3dc6967b673

1. [minor] web/src/lib/lapStore.ts:24 — the comment above `DB_VERSION` still says "losing a day's laps is cheap", but the stores now hold laps meant to stay for good, so following it would wipe them · open
   Fix: drop that clause and say a bump deletes the kept best laps.
2. [minor] web/src/components/DayHistory/useSavedCard.ts:63 — with the history open, a card that reaches 24 h and loses only unranked laps becomes a new object, so the lap under review reloads and the map zoom resets, against task 1.3 · open
   Fix: key the load on the card id plus its ranked laps' `finishedAt`, and use the same key for the `saved.reviewed.card === card` check in `index.tsx`.
3. [minor] web/src/components/DayHistory/useDayCards.ts:37 — the minute tick trims cards without sorting them again, so a card whose last lap was dropped can stay above a more recent one until the screen is reopened · open
   Fix: move the sort into a pure function in `dayHistory.ts` and use it in both `listCards` and the tick.
4. [rule] web/src/components/DayHistory/index.tsx:25, web/src/lib/dayHistory.ts:153 — two comments say what the code or its tests already say · open
   Fix: remove both, and move the second one's reason into the name of the test that pins it.

## Decisions

- Should the next `DB_VERSION` bump migrate the kept laps instead of dropping everything? `CLAUDE.md` still documents that the upgrade drops everything.
- The browser may evict the database under storage pressure, because nothing calls `navigator.storage.persist()`. Request persistence, or soften "stay for good" in the README.
