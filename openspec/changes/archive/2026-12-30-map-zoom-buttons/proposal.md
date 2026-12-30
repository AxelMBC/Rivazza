## Why

Comparing racing lines corner by corner is awkward: the map can only be zoomed with the wheel, and in the lap history the zoom is lost every time another car is selected. With a mouse, a zoomed view can only be moved through the overview inset, which tracks without map data don't have.

## What Changes

- The lap history keeps the zoomed view when another lap, car or day of the **same track and layout** is selected. Another track still opens at the fit view.
- The track map gets `+` and `−` buttons, on every build:
  - Live dashboard: resting the cursor on one zooms continuously until it leaves. No click.
  - Lap history and demo: one click zooms one step.
  - Touch, everywhere: one tap zooms one step.
- While the follow camera is tracking, the buttons change its framing around the car, as the wheel does.
- In the lap history and the demo, dragging with the mouse moves a zoomed map. The live dashboard gets no drag, since a press would take focus from the game.

Follow mode had `+`/`−` buttons until 2026-07-31. They were removed because each step cost a 1.5 s dwell and leaving the button, so the wheel did the job better. These zoom continuously after a short rest, and exist outside follow mode too.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `track-map-zoom`: adds the zoom buttons and the mouse drag; the "no click" rule now names the live dashboard as its scope.
- `track-map-follow-cam`: the overlay is no longer limited to the exit button; the zoom buttons retarget the follow camera.
- `saved-lap-review`: the zoom survives selecting another card of the same track and layout.
- `demo-replay`: the zoom buttons work by click, and a mouse drag moves the map.

## Out of Scope

- Drawing two cars' lines at once in the lap history. It still shows only the selected lap.
- Jumping to a named corner or sector.
- Remembering the zoom per track, across sessions or page loads.
- Zooming at the cursor from the buttons, or a keyboard shortcut for zoom.
- Any change to wheel, pinch, touch pan or overview inset behaviour.

## Impact

- `web/src/components/DayHistory/useSavedCard.ts`: keeps the track and sector division between cards of one track.
- `web/src/components/TrackMap/`: a new buttons component and a pure zoom-step module with its test; `index.tsx`, `gestures.ts`, `hitTest.ts`, `useFollowControl.ts` and `constants.ts` change.
- `README.md` and `CLAUDE.md`: the map's interactions.
- No bridge, protocol, storage or dependency change.
