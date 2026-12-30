# Zoom the track map with buttons and keep the zoom between laps of one track

## 1. Keep the zoom in the lap history

- [x] 1.1 In `web/src/components/DayHistory/useSavedCard.ts`, reuse the previous review's `track` and `division` when the loaded card has the same track and layout (`trackKey`)

## 2. Zoom run

- [x] 2.1 Add a pure module in `web/src/components/TrackMap/` for the zoom run: consume part of it by elapsed time, add a click's doubling, replace it on the opposite direction; with unit tests
- [x] 2.2 In the same module, compute the zoom around the view centre, clamped to the map's limits and kept inside the fit framing while zooming out; unit-test that it ends exactly at `ZOOM_RESET` without a jump, also from a view at the track's edge
- [x] 2.3 Step the run in the rAF loop of `index.tsx`, before the dirty gate reads its inputs, which already include `zoomRef` and `followWindowRef`, so it needs no term of its own; at a limit it leaves `zoomRef` and `followWindowRef` untouched
- [x] 2.4 While the follow camera drives the view, send the step through `zoomFollow`
- [x] 2.5 Clear the run in `resetLines` and on unmount; after a reset, a cursor still on the button has to leave and come back

## 3. Buttons

- [x] 3.1 Add the `+`/`−` buttons at the bottom left, before the follow button and at a fixed position, at least 24×24 CSS px, with accessible names and a tooltip for the gesture the map accepts
- [x] 3.2 Without click mode: 250 ms rest, then a continuous run until the cursor leaves; a mouse click adds nothing
- [x] 3.3 With click mode (the map's `clickMode`, not the global one): one step per click, Enter or Space; hover does nothing
- [x] 3.4 Touch in any mode: one step per tap, ignoring the mouse events that follow it

## 4. Mouse drag

- [x] 4.1 In `gestures.ts`, share the one-finger pan with a mouse drag attached only in click mode: primary button, past `TAP_SLOP_PX`, not started on the inset, ended by a release anywhere
- [x] 4.2 Swallow the click that follows a drag, and hide the lap-line readout while dragging
- [x] 4.3 Show a grab cursor while the map can be dragged and a grabbing one during the drag; a lap line under the cursor keeps the pointer

## 5. Documentation

- [x] 5.1 Update the map's interactions in `README.md` and `CLAUDE.md`

## 6. Verification

- [x] 6.1 Run `/axl:verify`
- [x] 6.2 Lap history, two cars with three laps each on one track: zoom on a corner, then switch P1/P2/P3 and cars. The view stays on the corner, the line changes, and the sector labels change to the new car's laps
- [x] 6.3 Lap history: select a car on another track. The map opens at its fit view
- [x] 6.4 Lap history: click `+` three times (about 8×), drag to a corner, release over the overview inset. The map follows the cursor and does not jump on release
- [x] 6.5 Lap history: from a zoomed corner at the edge of the track, click `−` until the fit view. No jump at the end
- [x] 6.6 Live with the mock, follow off: sweep the cursor across `+` (nothing happens), then rest on it. It zooms until the cursor leaves, and clicking changes nothing
- [x] 6.7 Live with the mock, following: rest on `+`, then on `−`. The car stays centred, and `−` ends at the fit view with follow off
- [x] 6.8 Live with the mock, zoomed to the maximum before its 6-second pause (once a minute), resting on `+` through the pause, once with follow off and once following: the map stops repainting while paused
- [x] 6.9 In the real game: rest on both buttons while driving. The game keeps the controller input, and 250 ms and 2×/s feel right
