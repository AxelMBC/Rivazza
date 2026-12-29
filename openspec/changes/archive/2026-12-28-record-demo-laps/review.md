# Review: record-demo-laps

Snapshot: 125c19c904e9fd9de5f74e978d8c4f9304f60e30

1. [defect] bridge/scripts/record.ts:46 — a failed write after the fifth lap loses the take, and a write cut short leaves the existing recording partial · fixed
   Fix: reject an output path that is a folder before connecting; write to a sibling file and rename it over the output; on an error print the reason and exit 1.
2. [minor] bridge/scripts/demoTake.ts:84 — pausing within 500 ms of the fifth lap's end holds the save until the driver resumes, since the tail only ends on a telemetry frame · fixed
   Fix: in `stepStatus`, complete the take when the status is held and `fullAt` is set; add the case to the "just after the fifth lap" tests.
3. [duplicate] bridge/scripts/demoTake.ts:13 — `TakeEntry` is the third declaration of the recording's entry shape, with `RecordedEntry` in `useTelemetry.ts` and `Recording` in `demoRecording.testkit.ts` · open
   Fix: declare it once in a type-only web module and `import type` it in all three.
4. [minor] bridge/scripts/record.ts:55 — if the rename fails, the recorder says "Nothing was saved" although the full take is in `<out>.part`; a write that fails partway leaves a truncated `.part` behind · fixed
   Fix: on a failed write delete the `.part` file; on a failed rename keep it and print its path.
5. [minor] bridge/scripts/record.ts:60 — the `rmSync` that cleans up after a failed write can itself throw (the `.part` path is a folder or locked), hiding the real error · open
   Fix: wrap it in its own try/catch that ignores the error.

## Decisions

- Starting the recorder while the car is stopped on track during lap 1 opens the take mid-lap: decision 3 reads any stationary car on `lapCount` 0 as being at the start, while the spec says a lap under way waits for the next one. Either check `normalizedPos` or `inPit` too, or accept it and document it. Accepted by the user and documented in the spec, the design and the README.
