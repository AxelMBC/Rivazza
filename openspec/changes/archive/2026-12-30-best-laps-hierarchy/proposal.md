## Why

In "Best laps" the track name and every lap time share one style, and a category starts at the same left edge as its cars, so no level stands out. A track also lists every car driven there, and since the three fastest laps of each combination are kept for good, those rows only grow.

## What Changes

- The three levels are told apart at a glance: a larger track name with a line between tracks, a small uppercase category heading at the track's left edge, and the cars indented under it.
- In each category only the fastest car is emphasized: its name in the primary color and its time bold with the best-lap accent. The other rows are quieter.
- A category opens and closes from its heading. Closed, it shows its fastest car and says how many rows are hidden. The history opens with only the selected car's category open.
- A category heading also appears on a track with a single category when it has more than one row, since there is something to open.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `saved-lap-review`: how the levels of the best-laps list look, which rows it shows, when a category heading appears, and what a click on it does.

## Out of Scope

- The cars' real names from `ui_car.json` in place of folder names: it touches the bridge, the wire and the saved cards, so it is a change of its own.
- Collapsing whole tracks, and remembering which categories were open.
- The look of "All laps", the review, the live dashboard, and what is saved and for how long.

## Impact

- `web/src/components/DayHistory/`: `index.tsx` keeps which categories are open, `TrackGroup.tsx` and `CarRow.tsx` change, and the category heading becomes a component.
- `web/src/lib/dayHistory.ts` and its tests: which rows of a category are shown, as a pure function.
- `README.md` and `CLAUDE.md`: the day-history lines.
- No change to the bridge, the wire protocol, the stored data or `DB_VERSION`, and no new dependency or design token.
