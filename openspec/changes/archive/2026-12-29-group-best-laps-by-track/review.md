# Review: group-best-laps-by-track

Snapshot: 74259ff0bd489aad10055f90c2230202259e518c

1. [minor] web/src/components/DayHistory/index.tsx:69 — on the single-column layout, `scrollIntoView` runs before the old card's P2 and P3 close and the new card's open, so the scroll can miss the top of the map by up to about 56 px · fixed
   Fix: scroll after the new layout is committed, with `flushSync` around `setPicked` or from the layout effect when `picked` is not null
2. [minor] web/src/components/DayHistory/index.tsx:109 — the read error says "The other laps can still be opened", but a card's laps load together, so its own P2 and P3 fail too · fixed
   Fix: say that the other cars can still be opened

## Decisions

- "No valid lap" also covers a card whose only laps are valid but recorded in part, which "All laps" lists without an `INV` tag. The wording follows the spec; the old text said "No valid complete lap to review".
