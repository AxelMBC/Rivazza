# Add a last-corner card that grades brake release and compares each corner with the best lap

## 1. Recorded samples

- [x] 1.1 In `web/src/hooks/useLapRecordings.ts`, add `lateralG` (from `accGHorizontal`) to `LapTelemetrySample`, extract the frame-to-sample mapping as an exported `toSample(frame)`, and update the memory comment to ten numbers per sample
- [x] 1.2 Add `lateralG` to the sample helper in `web/src/lib/lapAnalysis.test.ts`

## 2. Corner detection

- [x] 2.1 Add `web/src/components/LastCorner/corner.ts`: the thresholds as named constants, `stepCorner(open, sample)` and `cornersOf(samples)`, following the spec's begin, release, pick-up, merge, end and discard rules. A finished corner carries its start position and time, end position and time, minimum speed and its position, release time, mean absolute lateral G over the release, and coasting time
- [x] 2.2 Add `corner.test.ts` beside it with synthetic samples: ordinary corner; 50 ms blip after the release; second dab merges and grades the last release; throttle between two brakings gives two corners; 20% tap and 100 ms tap give none; dropping below 15 km/h discards
- [x] 2.3 In the same test, map the demo recording's frames with `toSample`, split them by lap at the position wrap, and assert that detection grades a corner in each of Tosa and Rivazza 1 on every full lap, and that most releases are under 150 ms

## 3. Grading

- [x] 3.1 Add `gradeCorner.ts`: `releaseVerdict(corner)` (`before-turn-in` / `abrupt` / `short` / `trailed`) and `gradeCorner(corner, currentSamples, reference)`, where `reference` is the recording with its corners or `null`, returning the corner with brake-point metres, minimum-speed difference and corner time, each `null` when it can't be computed
- [x] 3.2 Add `gradeCorner.test.ts`: each verdict and both boundaries (150 and 400 ms); a straight-line release of any length; positive metres when braking later; corner time counted from the earlier brake point; no reference gives nulls; nearest reference corner over 100 m away gives nulls

## 4. Hook and card

- [x] 4.1 Add `useLastCorner.ts` taking `subscribeFrame`, `session`, `reference` and `currentRef`: step every frame, discard the open corner in the pit lane, on a lap tick and on a backwards position jump, clear the result on a restart or a new session, grade with the reference read through a ref, cache the reference's corners by recording identity, and set state only when a corner is graded or cleared
- [x] 4.2 Add `index.tsx`: the three-row card from design Decision 7, with `formatDelta` for the corner time, `sectorLabel(sectorIndexAt(…))` for the name, the release bar, verdict words, placeholders and the same-height empty state
- [x] 4.3 In `web/src/App.tsx`, call `useLapRecordings` before the card's hook runs, render `LastCorner` between `LapTimes` and `DriverInputs`, and change the desktop grid rows as in design Decision 7

## 5. Docs

- [x] 5.1 In `CLAUDE.md`, add a short paragraph on the last-corner card under the web architecture: detection from the pedals, the fixed release target, and why throttle must be held for 100 ms

## 6. Verification

- [x] 6.1 Run `/axl:verify`
- [x] 6.2 Run `npm run dev:demo` at 1920×1080 and watch from the first corner: the card starts empty, fills just after each corner exit, holds through the next straight and the start/finish line without changing height, and shows brake point, speed difference and corner time once a valid lap is complete
- [x] 6.3 At 1366×650 the sidebar doesn't scroll, the card is fully visible, and the G-force card shows either a circular meter or the steering row alone; at 375×667 the card sits between the lap tiles and the G-force card
- [x] 6.4 In AC, dump the brake at turn-in, then bleed it off through the next corner: the card reads "Abrupt" in yellow with a nearly empty bar, then "Trailed" in green with a full one
- [x] 6.5 In AC, drive a few laps in a slower road car: ordinary corners are graded, and a corner braked and released in a straight line reads "Before turn-in"
- [x] 6.6 In AC, restart the session: the card returns to its empty state
