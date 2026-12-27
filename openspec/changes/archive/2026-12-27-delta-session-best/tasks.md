# Compare the delta and the ghost with the session's best lap

## 1. Reference

- [x] 1.1 In `web/src/App.tsx`, set `reference` to the `sessionBestLap(...)` result, still passed to every current consumer, `TrackMap` included
- [x] 1.2 Delete `web/src/hooks/useAllTimeBest.ts` and `web/src/lib/bestLapStore.ts`; keep `fasterLap`, which `sessionBestLap` uses
- [x] 1.3 In `web/src/components/LapAnalysis/index.tsx`, remove `referenceName` and its "All-time best" branch so the header always reads "vs Lap N (ref)", and pass `reference` to `LapChips` instead of computing the session best again
- [x] 1.4 In `scrubOverlay.ts`, take the reference recording directly and name it by its lap number

## 2. Docs

- [x] 2.1 Rewrite the "Reference lap" paragraph in `CLAUDE.md` (the session's best, cleared by a restart, nothing saved)
- [x] 2.2 Update the README feature list: the delta and the ghost use the session's best lap, and nothing is saved in the browser

## 3. Verification

- [x] 3.1 Run `/axl:verify`
- [x] 3.2 In AC, start a session on a car and track driven before: no ghost and a placeholder delta until the first valid lap is completed
- [x] 3.3 Drive another lap: the "Ghost" key shows the Best-lap tile's time, the ghost is ahead of the car while the delta is positive and behind it while negative, and just before the line the delta is within a few hundredths of that lap's time minus the Best-lap tile
- [x] 3.4 Beat the best lap: from the next lap, the ghost key, the Best-lap tile and the delta all use the new lap
- [x] 3.5 Restart the session: the ghost disappears and the delta returns to its placeholder
- [x] 3.6 Hover the lap analysis with two valid laps: the header and scrub readout name the reference by its lap number, never "All-time best"
