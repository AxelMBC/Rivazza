## Why

Since `all-time-best-ghost`, the live delta compares with the fastest lap ever saved for the car and track, while the Best-lap tile beside it shows only the session's best. In a session slower than the saved lap the two disagree, so the delta looks wrong.

The delta arithmetic is not at fault. Replayed over the committed Imola recording (`ferrari_sf25`), it matches the gap measured from world positions to within 14 ms at every sampled point, and the laps saved in the browser have no gaps.

## What Changes

- One reference lap for everything: the session's fastest valid complete lap. The live delta, the ghost, the speed delta, the sector strip, the last-corner card and the lap analysis all use it.
- Until the session has a valid complete lap, and again after a restart, the comparisons show their placeholders and there is no ghost.
- Laps are no longer saved in the browser. With the ghost on the session's best too, nothing would read them.
- The analysis panel loses its "All-time best" label, since its reference is always one of the session's laps.

## Capabilities

### New Capabilities

- none

### Modified Capabilities

- `racer-dashboard`: the live delta's reference is the session's best and is cleared by a restart; the speed delta follows it.
- `live-sector-delta`: the strip's reference is the session's best.
- `corner-feedback`: corners are compared with the session's best.
- `lap-analysis`: the reference is always a lap of this session, named by its number.
- `ghost-car`: the ghost races the live delta's reference.
- `all-time-best`: removed entirely.

## Out of Scope

- A setting to choose the reference lap.
- The delta arithmetic, lap recording, and how laps are judged valid.
- The case where the game's best lap was set before the dashboard connected: the Best-lap tile shows it, but no trace exists to compare with.
- Deleting the `rivazza` database already in the browser. It stays there unused until the site data is cleared.

## Impact

- `web/src/App.tsx`: `reference` is the `sessionBestLap` result again, passed to the same consumers as today.
- Deleted: `web/src/hooks/useAllTimeBest.ts` and `web/src/lib/bestLapStore.ts`.
- `web/src/components/LapAnalysis/`: drops the "All-time best" naming in `index.tsx`, and the separate reference name in `scrubOverlay.ts`.
- `CLAUDE.md` and `README.md`: the reference-lap descriptions.
- No bridge, protocol or dependency change.
- `openspec/specs/all-time-best/`: the folder goes when this change is archived, since no requirement is left in it.
