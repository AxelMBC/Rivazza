# Keep the day's laps and review them between sessions

## 1. History rules

- [x] 1.1 Add `web/src/lib/dayHistory.ts`: the card and lap types, the card key with its local day, and `addLap(card, lap)`, which returns the updated card and the traces to add and delete (top three valid complete laps, earlier lap first on a tie, duplicate within 5 s ignored)
- [x] 1.2 Add expiry (24 h after the last lap) and the lookup of tracks no card uses
- [x] 1.3 Add trace packing and unpacking as one `Float32Array` per sample field
- [x] 1.4 Test 1.1–1.3 against the `day-lap-history` scenarios, including midnight, and a pack/unpack round trip of an Imola lap

## 2. Storage and recording

- [x] 2.1 Add `web/src/lib/lapStore.ts`: database `rivazza` at version 2 with `cards`, `traces` and `tracks`, dropping old stores on upgrade, with the version-bump comment
- [x] 2.2 Add its operations: save a lap in one transaction (card, traces, track, expiry), list the cards after deleting expired ones, and load one card's traces and track
- [x] 2.3 Add `web/src/hooks/useDayHistoryRecorder.ts`: save each lap once its record and recording are both in, handle restarts and new sessions, log a storage failure once, and do nothing when `IS_DEMO`
- [x] 2.4 Run it in `App.tsx`

## 3. Shared traces

- [x] 3.1 Move the trace canvas, scrub input, scrub overlay, trace layer and constants from `LapAnalysis/` to `web/src/components/LapTraces/` as a controlled component, with `LapAnalysis` rendering it unchanged
- [x] 3.2 Add the lap names pair with the live defaults, and use it in the trace header and scrub readout

## 4. Map without a live session

- [x] 4.1 Add `storedLapOf(recording)` with tests for the copied fields and the jump rule
- [x] 4.2 Add `load` to `lineRecorder.ts`, and the `review` prop to `TrackMap` that calls it after the session reset
- [x] 4.3 Draw without a frame: no holdback at the end of the line, the auto-fit branch draws the laps, and the selected line keeps its pedal colors under the cursor
- [x] 4.4 Add `lines.lapsVersion()` to the dirty gate
- [x] 4.5 Use the lap names in the legend, hover readout and sector labels

## 5. History screen

- [x] 5.1 Select cards and laps by click, navigate the overview inset by click during a review, and show "Click mode" in the header while there is no session
- [x] 5.2 Add `web/src/components/DayHistory/` with the cards: order, counts, "Yesterday", ranked rows with gaps, the no-valid-lap text and the selected state
- [x] 5.3 Add the review: selection defaults, loading a card while keeping the previous one, map, traces with the scrub hint, and the read-failure and no-lap messages
- [x] 5.4 Add the lap list with time of day, status tags and positions
- [x] 5.5 Lay it out for desktop (sidebar and map, no page scroll) and for a single column, with a selection scrolling the review into view
- [x] 5.6 Show it from the waiting screen in `App.tsx` with the compact status line, keep it mounted between waiting and connecting, and add the empty-state line

## 6. Docs

- [x] 6.1 Update `CLAUDE.md` (day history, `LapTraces`, `TrackMap`'s review input, and the "nothing is saved in the browser" sentence) and the README's feature list

## 7. Verification

- [x] 7.1 Run `/axl:verify`
- [x] 7.2 With the mock and `AC_SHM=0`, finish four laps, then stop the mock: within about 5 s the history opens with one Magione card, its lap count, P1 to P3, and P1 drawn on the map with its traces
- [x] 7.3 In that history, hover the rows and nothing changes; click P2 and it is selected; the header says "Click mode", and "Hover mode" once a session starts
- [x] 7.4 Zoom on a corner, select P3 and the view stays; scrub the traces and the marker follows the line; leave the pointer still and the map stops repainting
- [x] 7.5 Stop the bridge and reload: the history still opens and draws; start the bridge and the mock again and the live dashboard replaces it
- [x] 7.6 With cut detection on, the mock's invalid laps are listed with `INV`, are not ranked, and the card says it has no valid complete lap
- [x] 7.7 Check 1366×650, 1920×1080, 375×667 and 320 px wide: no page scroll on the first two, one vertical scroll and no horizontal scroll on the others
- [x] 7.8 With the mock running, the live map, lap analysis (bar, chips, scrub) and lap names look and behave as before, and the delta and ghost ignore saved laps
- [x] 7.9 Run `npm run dev:demo` through a full loop in a clean browser profile: no history, and no `rivazza` database under Application › IndexedDB
- [x] 7.10 In AC, drive two cars on one track and one car on another, restarting once: three cards with the right counts and times, and each P1's line matches the lap driven
- [x] 7.11 Open the dashboard more than 24 hours after the last lap: the cards are gone and the `cards`, `traces` and `tracks` stores are empty
