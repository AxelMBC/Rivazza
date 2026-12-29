## Why

The portfolio demo is re-recorded often, and each time the driver has to type a long command and then stop the recorder by hand at the right moment. Stopping also overwrites the published recording with whatever was captured, even a bad take or an empty one.

## What Changes

- `npm run record`, from the repo root, records the demo. The long form (`npm run record -w bridge -- --out web/public/demo/imola.json`) behaves the same.
- The recorder saves and exits by itself just after the 5th lap ends.
- The take starts where the committed demo's does: when the car sets off. The wait in the garage or on the grid is not recorded, so the command can be started before driving. If it is started mid-lap, the take begins at the next lap.
- Restarting the session in AC, or leaving it, throws the take away and the recorder waits for a new one.
- A pause or an in-game replay during the take is cut out of the recording.
- Only a full take replaces the recording. Ctrl-C, a lost bridge or a bridge that isn't running leaves the existing file untouched. Today all three overwrite it.
- **BREAKING** `--duration` is removed: a timed recording is an unfinished take. `--out`, `--host` and `--port` stay.
- The unit tests stop reading the published recording for their lap data. Five suites read the laps in it (one asserts their exact times), so a new recording could turn `npm test` red. They read a frozen copy of today's recording instead.

## Capabilities

### New Capabilities

- none

### Modified Capabilities

- `demo-replay`: the recorder's capture requirement changes (a take of five laps, pauses cut out, saved only when full), and gains requirements for the command, the start of a take and what discards one.

## Out of Scope

- Committing, pushing or deploying the new recording. The recorder writes the file; publishing it stays a manual commit.
- A setting for the number of laps.
- Judging the laps: an invalid lap or a pit lap counts towards the five, as it does in the game's own lap counter.
- Cutting out pauses where the bridge can't read shared memory (`AC_SHM=0`, a remote `AC_HOST`). It doesn't know about them there.
- The size of the recording.
- Recording `imola.json` again. The driver does that once this is in.

## Impact

- `bridge/scripts/record.ts`, plus a new `bridge/scripts/demoTake.ts` and its test.
- Root `package.json`: a `record` script, and `bridge/scripts` added to the `test` glob.
- `web/src/lib/demoRecording.testkit.ts`, the five test files that read laps from it, and a new 4 MB gzipped fixture beside it.
- `README.md`, `CLAUDE.md`, `web/public/demo/README.md`.
- No change to the bridge, the protocol, the web app or dependencies.
