## Why

Every lap trace is lost when the session ends, so each visit starts with no reference lap: no delta, sector deltas, speed delta or corner comparison until a new valid lap is set. Keeping the fastest valid lap makes all of that work from the first corner, and lets the track map show where that lap was at this moment as a ghost.

## What Changes

- The fastest valid complete lap for each driver, car, track and layout is saved in the browser (IndexedDB) and loaded when a session starts.
- The reference lap used by the live delta, speed delta, sector strip, last-corner card and lap-analysis comparison becomes the all-time best. Until now it was the session's best.
- A session restart no longer clears the reference: the all-time best stays.
- The track map draws a ghost dot at the reference lap's position for the current lap time, with a key showing that lap's time.
- Session-only values stay session-only: the Best-lap tile, the lap lists, "Session best", the theoretical best and sector ownership.

## Capabilities

### New Capabilities

- `all-time-best`: saving, loading and replacing the best lap per combination, and choosing the reference lap from it.
- `ghost-car`: the ghost dot on the track map, when it shows, its key and its repaint cost.

### Modified Capabilities

- `racer-dashboard`: the live delta's reference is the all-time best and survives a restart; the speed delta follows it.
- `live-sector-delta`: the strip's reference is the all-time best, and it is inert only when no reference exists at all.
- `corner-feedback`: corners are compared with the all-time best.
- `lap-analysis`: the overlaid reference is the all-time best, named as such when it was not driven in this session; the session best keeps its own meaning.

## Out of Scope

- Sharing bests between browsers or devices, and saving them in the bridge.
- A control to delete a saved best. Clearing the browser's site data is the way out.
- Separate bests by setup, tyres, fuel, assists or weather.
- Listing or browsing saved laps, and keeping more than one per combination.
- Drawing the saved lap's line on the map, or the ghost on the overview inset.
- Saving anything in demo builds.
- Importing AC's `personalbest.ini` or `.ghost` files.

## Impact

- `web/src/lib/`: a new IndexedDB module for best laps, and a time-based position lookup with tests.
- `web/src/hooks/`: a new hook that loads and saves the best lap and returns the reference.
- `web/src/App.tsx`: passes that one reference to every consumer, now including `LapAnalysis` and `TrackMap`.
- `web/src/components/LapAnalysis/`: takes the reference as a prop, names it, and keys its cached layer on the lap itself rather than its number.
- `web/src/components/TrackMap/`: `camera.ts` (lap time behind the displayed dot), `markers.ts`, `palette.ts`, `constants.ts`, `index.tsx` and the map key.
- No bridge or protocol change, and no new dependency. Each saved lap holds at most 12,000 samples, an estimated 1–2 MB.
