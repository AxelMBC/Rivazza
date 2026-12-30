## Why

"Best laps" ranks every car of a track in one column and gives the best-lap accent to the fastest one only. As soon as a Formula car sets a lap at Imola, it takes the accent from every GT3, although the two were never comparable, and the driver's best GT3 lap no longer stands out.

## What Changes

- On a track whose saved cars belong to more than one category, "Best laps" splits the track's rows by category: Formula, Prototype, GT3, Race, Street or Other. A track with a single category looks exactly as it does today.
- The best-lap accent marks the fastest lap of each category on each track, in "Best laps" and in "All laps".
- The bridge sends the car's class and tags, as written in its `ui_car.json`, and each saved card keeps them. The category is worked out from them when the list is drawn.
- The laps already saved stay.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `car-spec-resolution`: the bridge also reports the car's class and tags.
- `day-lap-history`: a card also keeps its car's class and tags.
- `saved-lap-review`: how the rows of a track are grouped and ordered, and which laps carry the best-lap accent.

## Out of Scope

- Grouping by brand: almost every name in the list already contains it, and it would split the column of times into groups of one or two cars.
- Choosing or correcting a car's category by hand, and filtering or collapsing categories.
- Finer categories (GT2, GT4, touring, decades of Formula cars).
- The live dashboard, the demo recording, what is saved and for how long, and prettier car names.

## Impact

- `packages/protocol`: one optional field on `SessionInfo`. No `PROTOCOL_VERSION` bump and no demo re-record.
- `bridge/src/content/carAssets.ts` and `bridge/src/session.ts`: read and send the class and tags.
- `web/src/lib/`: a new pure module for the category rule, and `dayHistory.ts`, `lapStore.ts` and their tests.
- `web/src/hooks/useDayHistoryRecorder.ts` and `web/src/components/DayHistory/`.
- One optional field on the stored cards, without raising `DB_VERSION`, since raising it deletes every saved lap.
- No new dependency.
