# Keep the all-time best lap and race its ghost on the track map

## 1. Pure logic

- [x] 1.1 Rename `resolveReference` to `sessionBestLap` in `web/src/lib/lapAnalysis.ts` and its callers, and add a helper that returns the faster of two recordings, with tests
- [x] 1.2 Add the ghost lookup: from a recording, a function from lap time to world position that skips the stale-clock samples at the start and returns null outside the trace
- [x] 1.3 Test the lookup: interpolation, both ends, a lap starting with two stale-clock samples, and a lap from the committed Imola recording

## 2. Saved lap and reference

- [x] 2.1 Add the IndexedDB module: load by `[driver, car, track, trackConfig]`, and save-if-faster in one `readwrite` transaction, with the version-bump comment
- [x] 2.2 Add `useAllTimeBest(session, sessionBest)`: load per session, ignore stale loads, save new bests, survive restarts, fall back to memory on failure, and skip storage when `IS_DEMO`
- [x] 2.3 Use its result in `App.tsx` as the one `reference`, passed to the cluster, lap times, last corner, lap analysis and track map

## 3. Lap analysis

- [x] 3.1 Take `reference` as a prop, and keep the chips' best-lap accent on the session's fastest valid lap
- [x] 3.2 Show "All-time best" in the header and scrub readout when the reference is not one of the session's recordings
- [x] 3.3 Invalidate the cached trace layer by the reference recording itself, not its lap number

## 4. Track map

- [x] 4.1 Store `lapTimeMs` in the follow camera's trail and expose the lap time of the drawn dot, taking the newer value where the clock runs backwards
- [x] 4.2 Draw the ghost dot in `markers.ts` beneath the car, under the conditions in the `ghost-car` spec, in all projection modes
- [x] 4.3 Add the reference to the dirty gate in `index.tsx`, read through a ref so the render effect does not re-run
- [x] 4.4 Add the ghost entry with the reference time to the map's key

## 5. Docs

- [x] 5.1 Update `CLAUDE.md` (reference lap, saved best, ghost) and the README's feature list

## 6. Verification

- [x] 6.1 Run `/axl:verify`
- [x] 6.2 With the mock, complete a valid lap and reload the page: the delta, sector strip and "Ghost" key work before another lap is completed, while the Best-lap tile ignores the saved lap
- [x] 6.3 With the mock, watch a line crossing at 1× and in follow mode: the ghost restarts with the car, never jumps across the track, and in follow mode sits on the car when the delta is near 0.00
- [x] 6.4 With the mock paused, confirm the map stops repainting with the ghost visible
- [x] 6.5 In AC, set a valid lap, restart the session, then quit and return to the same car and track: the ghost and delta use that lap both times; on the out-lap no ghost is drawn until the line, nor after a pit stop that crossed the line in the pit lane
- [x] 6.6 In AC, switch to another car: no ghost or delta from the previous car appears
- [x] 6.7 Run `npm run dev:demo`: no ghost on the first lap, a ghost after the first valid lap, no ghost again when the recording loops, and no saved-lap database created
