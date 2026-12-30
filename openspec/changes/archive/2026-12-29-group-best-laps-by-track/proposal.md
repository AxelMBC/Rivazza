## Why

The "Best laps" list between sessions is a stack of bordered cards, latest first, that repeat the track, the layout and the driver and put the lap time on their third line, so times can't be compared and four cars already overflow the sidebar. Since the three fastest laps per car and track are kept for good, the stack only grows.

## What Changes

- "Best laps" becomes one panel grouped by track and layout, with one row per saved card: the car, when its best lap was driven, and that lap's time, fastest first.
- Only the selected row opens, to show its P2 and P3. The row itself is P1, so clicking the selected row goes back to P1.
- The best-lap accent marks only the fastest lap of each track and layout, in both lists.
- A layout named like its track is written once, the driver appears only when the history holds more than one, and the lap count is dropped.
- "All laps" writes the track and car once per run of consecutive laps instead of under every lap.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `saved-lap-review`: how the best laps are listed, ordered and opened, what a click on the selected card does, and how the list of every lap names the track and car.

## Out of Scope

- Merging the days of one car into a single all-time ranking: each saved day keeps its own row and its own P1 to P3.
- What is saved and for how long (`day-lap-history`), the map and the traces.
- Prettier car names ("Bmw", "Mp412c"): the live header shares that formatter.

## Impact

- `web/src/lib/dayHistory.ts` and its tests: the grouping, the order and the runs of laps, as pure functions.
- `web/src/components/DayHistory/`: `HistoryCard.tsx` is replaced by a track group and a car row; `DayLapList.tsx` and `index.tsx` change.
- No change to the bridge, the wire protocol, the stored data or `DB_VERSION`, and no new dependency.
