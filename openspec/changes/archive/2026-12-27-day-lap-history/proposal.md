## Why

Laps live in memory only, so a day spent across several tracks and cars leaves nothing to look back at: the next session, or a restart, wipes the last one. The driver wants to revisit the day's times and see how the best laps were driven, without a heavy archive.

## What Changes

- Every finished lap's time, status and finish time is saved in the browser, grouped into one card per day, driver, car, track and layout.
- Each card also keeps the full trace (line, pedals, speed, gear) of its three fastest valid laps. A lap that drops out of the top three loses its trace but keeps its time.
- A card is deleted 24 hours after its last lap. There is nothing to manage by hand.
- While no session is running, the live build's waiting screen shows the history: the cards on one side, and the selected lap on the track map with its speed, pedal and delta traces on the other. Scrubbing the traces moves a marker along the line.
- The history is driven by click or tap: with no session running there is no game focus to steal. The header says "Click mode" until a session starts, and the live dashboard stays hover-only.
- The demo build neither saves laps nor shows the history.
- The unused `best-laps` store left in the browser by `all-time-best-ghost` is removed.

## Capabilities

### New Capabilities

- `day-lap-history`: which laps are saved, how they are grouped and ranked, and when they are deleted.
- `saved-lap-review`: the history screen, from the cards to the reviewed lap on the map and its traces.

### Modified Capabilities

- `racer-dashboard`: the pre-session waiting screen shows the history when there is one, instead of staying unchanged; the hover-only rule and the header's mode label follow whether a session is running.
- `demo-replay`: demo builds save no laps and never show the history; the live build's waiting screen is no longer described as frozen, and click mode is no longer the demo's alone.
- `track-map-overview`: the overview inset navigates on click while a saved lap is under review.

## Out of Scope

- Opening the history while a session is running.
- An animated replay of a saved lap. The saved samples carry their time, so it can be added later without new data.
- Feeding a saved lap to the live delta, the ghost, the Best-lap tile or any other live comparison. `delta-session-best` removed exactly that.
- Comparing laps from different cards, exporting laps, or deleting them by hand.
- Sharing the history between devices: it belongs to the browser that recorded it.

## Impact

- New: `web/src/lib/dayHistory.ts` (pure rules), `web/src/lib/lapStore.ts` (IndexedDB), `web/src/hooks/useDayHistoryRecorder.ts`, `web/src/components/DayHistory/`.
- `web/src/components/LapAnalysis/`: its trace canvas and scrubbing move to `web/src/components/LapTraces/`, used by both the live panel and the review. The live panel's behaviour does not change.
- `web/src/components/TrackMap/`: can be given finished laps to draw without a live stream, and a way to name them.
- `web/src/App.tsx`: runs the recorder and shows the history on the waiting screen.
- `CLAUDE.md` and `README.md`: laps are no longer memory-only.
- No bridge, protocol or dependency change.
