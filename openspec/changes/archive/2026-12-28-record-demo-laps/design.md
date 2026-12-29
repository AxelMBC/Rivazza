## Context

`bridge/scripts/record.ts` appends every message it receives and writes the file however it ends: Ctrl-C, `--duration`, a closed socket, even a refused connection, which replaces the demo with `[]`.

The committed `imola.json` is the target shape: `status` (connected, live) at 0 ms, `session` at 3 ms, then telemetry from the car setting off (1.8 km/h, `lapCount` 0, `lapTimeMs` 1092). It holds four full laps and ends 0.4 s after the fourth.

Five suites read lap data out of that file. `useLapHistory.test.ts` asserts its four exact lap times. `lapAnalysis.test.ts` asserts that the clock restarts on the third sample after a wrap. `corner.test.ts` asserts how quickly this driver releases the brakes. `dayHistory.test.ts` and `shiftLights.test.ts` need less but use the same loader.

## Goals / Non-Goals

**Goals:** start the command, drive, and end up with a file ready to commit. Never lose a good recording.

**Non-Goals:** a general-purpose session recorder.

## Decisions

### 1. The take is a pure stepper, `bridge/scripts/demoTake.ts`

`stepTake(state, msg, atMs)` returns the next state, and `record.ts` keeps only the arguments, the socket, the console and the file. `state.phase` is a union the shell switches on: waiting, recording, complete. This is the repo's pattern (`stepCut`, `stepGameWatch`, `stepLapLog`) and lets the rules be tested without a socket. The stepper may append to the take's own entries array instead of copying it, since a take is about 28,000 messages.

`bridge/scripts/**/*.test.ts` joins the root `test` glob. The alternative, putting the stepper in `bridge/src/` where the glob already looks, would put dev tooling in the bridge's source.

### 2. Restarts and lap ends come from `classifyLapTransition`

The script imports it from `web/src/lib/lapTransition.ts` by relative path. That module is the one declaration of AC's restart signature, and it imports only a type from the protocol package. The bridge's TypeScript 5.9 and `tsx` both accept the import (checked). A second copy could drift from what the replayed dashboard does with the same frames. Moving it into `packages/protocol` would add logic to a package that holds only the wire format.

### 3. Where a take opens

Judged on the first frame after connecting, after a new `session`, or after a restart:

- `lapCount` is 0 and the car is stationary (under 1 km/h) or the lap clock is under 3 s: the car is at the start. The take opens at the first frame at 1 km/h or more.
- Anything else is a lap under way: the take opens at the next `tick`.

The 3 s allowance covers launching the recorder just as the car leaves, which is how the committed recording begins. No take opens while the latest `status` says `paused` or `replay`.

On opening, the entries are the latest `status` and `session` at `t` 0, then the opening frame.

### 4. Where a take ends

The take is full once `lapCount` reaches its opening value plus 5. Comparing counters rather than counting ticks survives a dropped frame. It then runs on for 500 ms of its own clock. The replay needs that tail: the lap log settles a lap up to three throttled state updates after the counter moves (about 100 ms), and the loop clears the screen at the last entry. From the moment the take is full, a restart, `waiting`, a pause or replay, a closed socket or Ctrl-C ends the tail early and saves; none of them discards. A pause has to: the bridge sends no frames while the game is held, so the tail would not end until the driver resumed.

### 5. Pauses

The bridge stops sending frames as soon as the game is held, and reports `paused` or `replay` within about 100 ms. On resuming, frames can arrive before the `live` status does. So a held status freezes the take's clock at the last entry, and the next telemetry frame restarts it one 60 Hz interval later, whether or not `live` has arrived. No `status` after the opening one is recorded.

### 6. The tests read a frozen, gzipped copy

`web/src/lib/imolaLaps.fixture.json.gz` is today's `imola.json`, gzipped (17.2 MB to 4.1 MB). The testkit gains `loadRecordedLaps`, and the lap-reading suites switch to it. `protocolCheck.test.ts` keeps `loadDemoRecording`, since the published file is what it checks.

- Gzipped, because Tailwind's scanner reads every `.json` under `web/` (checked: it already reads `imola.json`) and skips `.gz`.
- Rewriting the assertions to hold for any laps was rejected: they would lose the hand-checked lap times, and would still depend on how the driver brakes.

### 7. `--duration` goes

It ends a recording on time rather than on laps, which can only produce what decision 4 refuses to save. Keeping it would need a second set of saving rules.

## Risks / Trade-offs

- Five laps make a file of about 21 MB, against 17 MB now, and every committed recording adds 4 to 5 MB to the git history → accepted; payload size is out of scope.
- Joining mid-lap 1, then stopping on track, could look like a start → it can't: only the first frame is judged, and a lap under way waits for its tick.
- Starting the recorder while already stopped on track during lap 1 does look like a start, and the partial lap counts as one of the five → accepted and documented. The lap clock can't tell the two apart, since a long wait on the grid runs it up too, and restarting the session gives a clean take.
- Setting off from the pits makes the out lap one of the five if the game counts it → documented in the README. A start from the grid, like the current demo's, avoids it.
- A recording made on another track is still saved as `imola.json` → the recorder prints the track and car when a take starts.

## Open Questions

- none
