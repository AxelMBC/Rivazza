# Review: all-time-best-ghost

Snapshot: 05d397ff7c4e36a0c180daa9b3c27ab9ff81d6d7

1. [defect] web/src/hooks/useAllTimeBest.ts:40 — the demo re-emits the same session object on every loop, so the previous loop's best stays as the reference · fixed
   Fix: give each loop a new session identity with `setSession({ ...message })` in `useTelemetry`.
2. [defect] web/src/components/TrackMap/ghost.ts:14 — the ghost appears after pit exit on a lap that crossed the line inside the pit lane, timed by a clock that includes the pit time · fixed
   Fix: hide the ghost for any lap that touched the pit lane (`pitDuring` from the lap log), and tighten the spec to say so.
3. [duplicate] web/src/lib/lapAnalysis.ts:82 — `pointBetween` is repeated by hand in `camera.ts`, and the "starts at the line" test in `ghost.ts`, `sectorTimes` and `coversLap` · open
   Fix: export `pointBetween`, extract `startsAtLine(samples)`, and use them in each place.
4. [minor] web/src/hooks/useTelemetry.ts:107 — in a demo tab hidden for minutes, a throttled loop turn can deliver the session and many frames in one pass; the session effects then erase the start of that loop's first lap · fixed
   Fix: in `replay`, end the pass right after delivering a `session` entry.

## Decisions

- Finding 2: the user chose to hide the ghost on any lap that touched the pit lane; the `ghost-car` spec now says so.
- Stored laps are read without a runtime guard; the `DB_VERSION` bump is the design's protection against old shapes.
- After a restart, the delta and sector strip compare out-laps with the saved lap too; only the ghost is restricted.
