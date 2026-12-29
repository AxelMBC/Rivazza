# Record the demo with one command that stops after five laps

## 1. Free the tests from the published recording

- [x] 1.1 Gzip the current `web/public/demo/imola.json` to `web/src/lib/imolaLaps.fixture.json.gz`, before anything re-records it
- [x] 1.2 Add `loadRecordedLaps` to `web/src/lib/demoRecording.testkit.ts`, reading the fixture through `node:zlib`; keep `loadDemoRecording` for the published file
- [x] 1.3 Switch `useLapHistory`, `lapAnalysis`, `dayHistory`, `corner` and `shiftLights` tests to `loadRecordedLaps`; leave `protocolCheck.test.ts` on `loadDemoRecording`

## 2. The take

- [x] 2.1 Add `bridge/scripts/demoTake.ts` with the pure `stepTake` (design decisions 1 to 5), using `classifyLapTransition` from `web/src/lib/lapTransition.ts`
- [x] 2.2 Add `bridge/scripts/demoTake.test.ts`: opens on setting off and drops the wait; opens within the 3 s allowance; a mid-lap join waits for the tick; completes 500 ms after the fifth lap; a restart, a new `session` and `waiting` each discard; the same three save once the fifth lap has ended; a pause leaves one frame interval and no status, including when frames arrive before `live`; cuts are kept; no take opens while paused
- [x] 2.3 Add `bridge/scripts/**/*.test.ts` to the root `test` script

## 3. The command

- [x] 3.1 Rewrite `bridge/scripts/record.ts` around `stepTake`: write the file only for a complete take, then exit 0; on Ctrl-C, a closed socket or a socket error write nothing, say so and exit 1, unless the fifth lap has already ended; drop `--duration`
- [x] 3.2 Print the state in plain words: waiting for the car to set off, waiting for the next lap, recording with track and car, "lap N of 5" with its time, take discarded and why, saved path with length and message counts
- [x] 3.3 Add `"record": "tsx bridge/scripts/record.ts"` to the root `package.json`, calling `tsx` directly like `dev`

## 4. Docs

- [x] 4.1 `README.md`, hosted demo section: `npm run dev`, `npm run record`, drive five laps, check with `npm run dev:demo`, commit. Cover restarting, Ctrl-C, pauses, and the out lap counting when leaving from the pits
- [x] 4.2 `web/public/demo/README.md`: the same steps, and say the note about hand-added `input` and `aids` applies only to the recording made before this change
- [x] 4.3 `CLAUDE.md`: the `record` command entry, the `npm test` paragraph (tests also in `bridge/scripts`, recorded laps from the fixture), and `demoTake.ts` where the dev tooling is listed

## 5. Verification

- [x] 5.1 Run `/axl:verify`
- [x] 5.2 With no bridge running, run `npm run record`: it says the bridge isn't running, and `git status` shows `imola.json` unchanged
- [x] 5.3 With the mock and the bridge running, run `npm run record -- --out <a scratch file>` and leave it (up to 10 minutes): it waits for the next lap, prints five laps, saves and exits by itself. The file has one `status`, one `session`, no `paused` or `replay`, and no gap over 100 ms between entries
- [x] 5.4 With the mock, press Ctrl-C after the first lap: it says nothing was saved and the output file is not created
- [x] 5.5 Temporarily copy the file from 5.3 over `imola.json` and run `npm test`: green. Restore `imola.json` with `git checkout` afterwards
- [x] 5.6 In AC at Imola, run `npm run record` before setting off, pause once for about 20 seconds, and drive five laps: it saves and exits just after the fifth. `npm run dev:demo` starts with the car setting off, shows no freeze at the pause, and lists five laps before it loops
- [x] 5.7 In AC, restart the session during lap 2 while recording: the recorder says the take was discarded and begins a new one when the car sets off
