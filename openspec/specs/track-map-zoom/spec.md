# track-map-zoom

## Purpose
TBD - created by syncing change improve-racing-line-comparison. Update Purpose after review.

## Requirements

### Requirement: Scroll-wheel zoom anchored at the cursor
The track map SHALL zoom in and out with the mouse wheel while the cursor hovers the map canvas, keeping the world point under the cursor fixed on screen as the zoom changes. Zoom SHALL step exponentially per wheel notch and SHALL be clamped between 1× (the existing fit-to-canvas framing) and an upper bound that is the larger of 40× and the zoom at which about 30 m of world spans the canvas's smaller dimension, so the deepest zoom shows a similar stretch of road on every track however large its map. Wheel events over the canvas SHALL NOT scroll the page. This cursor-anchored behavior applies whenever the follow camera is not tracking — that is, with follow mode off, including after a touch pan has ended follow mode. While the follow camera is tracking, wheel input instead retargets the camera's framing around the car and the cursor position is ignored (see `track-map-follow-cam`); the per-notch proportion SHALL be the same in both cases.

#### Scenario: Zooming into a corner
- **WHEN** the cursor hovers a corner of the track and the wheel scrolls forward
- **THEN** the view magnifies around that corner and the point under the cursor stays under the cursor

#### Scenario: Zoom upper clamp
- **WHEN** the user keeps scrolling forward past the maximum zoom
- **THEN** the zoom stops at the maximum and the view no longer changes

#### Scenario: Large map zooms to road scale
- **WHEN** the user scrolls to the maximum zoom on a track whose fit framing spans many kilometres, as SRP's does
- **THEN** about 30 m of world spans the canvas's smaller dimension

#### Scenario: Small track keeps 40×
- **WHEN** the fit framing at 40× already shows less than 30 m across the canvas's smaller dimension
- **THEN** the maximum zoom is 40×, as before

#### Scenario: Cursor anchoring after a touch pan ended follow
- **WHEN** a touch pan has ended follow mode and the wheel scrolls with the cursor over a corner
- **THEN** the view magnifies around the cursor exactly as it does with follow mode off

#### Scenario: Follow tracking overrides cursor anchoring
- **WHEN** the follow camera is tracking the car and the wheel scrolls with the cursor away from the car
- **THEN** the framing changes around the car and no cursor-anchored zoom occurs

### Requirement: Scrolling fully out restores the fit view
Zooming out to 1× SHALL restore exactly the default fit-to-canvas framing, discarding any accumulated zoom focus, so scrolling out is the reset gesture. No dedicated reset control SHALL be required. While the follow camera is tracking, scrolling out SHALL reach the same end state through the follow camera's own path: widening past the widest follow framing ends follow mode and animates to exactly the fit framing (see `track-map-follow-cam`), so scrolling out is the reset gesture in every mode.

#### Scenario: Return to full view
- **WHEN** the user scrolls backward until zoom reaches 1×
- **THEN** the map shows the same framing as before any zooming, with no residual offset

#### Scenario: Scrolling out of follow mode
- **WHEN** the user keeps scrolling out while the follow camera is tracking
- **THEN** follow mode ends and the map settles on exactly the same fit framing, with no residual offset

### Requirement: Zoom requires no click, keyboard, or window focus
On the live map of a live build, all zoom and navigation interaction SHALL work with hover and scroll-wheel alone: no click, drag, double-click, keyboard, or browser-window focus is required at any point. This covers wheel zoom on the map, the zoom buttons, and navigating a zoomed view through the overview inset (see `track-map-overview`), so a mouse user can reach any part of the track at the current zoom without zooming out. This preserves controller input to the running game. Demo builds and the saved-lap review have no running game to protect, so they MAY add click and drag gestures.

#### Scenario: Zooming with the game focused
- **WHEN** the browser window is unfocused (the game has focus) and the cursor hovers the map while the wheel scrolls
- **THEN** the map zooms, and the game continues to receive controller input

#### Scenario: Moving a zoomed view with the game focused
- **WHEN** the browser window is unfocused, the map is zoomed in with follow mode off, and the cursor rests on another part of the track in the overview inset
- **THEN** the main view moves there at the same zoom, and the game continues to receive controller input

### Requirement: Zoom applies in every projection mode
The zoom transform SHALL compose over all three rendering modes — map image, bounds-only (map.ini without image), and fallback driven-line mode — magnifying the map image (when present), all lap lines, and the car dot together so they stay registered. Lap-line stroke widths, the car dot radius, and the hover pick radius SHALL remain constant in screen pixels regardless of zoom. Lap lines SHALL be re-projected from raw world-coordinate samples at every zoom level (never scaled as a raster), preserving full positional precision.

#### Scenario: Zoom on a bounds-only track
- **WHEN** the current track has map.ini bounds but no map.png and the user zooms in
- **THEN** the lap lines and car dot magnify around the cursor exactly as they would with an image

#### Scenario: Lines stay crisp at high zoom
- **WHEN** the view is at high zoom over a corner
- **THEN** lap lines render as sharp vector strokes of unchanged pixel width while only the background image (if any) may appear blurred

### Requirement: Zoom state resets with the session
The zoom level and focus SHALL reset to the 1× fit view when the session changes or a session restart is detected, together with the existing lap-line reset. Zoom SHALL NOT reset on lap completion.

#### Scenario: Session restart while zoomed
- **WHEN** the user is zoomed into a corner and restarts the session in game
- **THEN** the map returns to the full fit view as the lines clear

#### Scenario: Lap completes while zoomed
- **WHEN** a lap completes while the user is zoomed into a corner
- **THEN** the view stays where it is and the finished lap's line appears in place

### Requirement: Pinch-to-zoom anchored at the pinch midpoint
On touch devices, a two-finger pinch on the map canvas SHALL zoom the view, keeping the world point under the pinch midpoint fixed on screen as the zoom changes (movement of the midpoint during the gesture pans the view correspondingly). Pinch zoom SHALL respect the same bounds as wheel zoom — clamped between 1× (the fit-to-canvas framing) and the same upper bound — and SHALL compose over all projection modes with the same screen-pixel-constant stroke widths, dot radius, and pick radius as wheel zoom. This midpoint-anchored behavior applies whenever the follow camera is not tracking. While the follow camera is tracking, a pinch instead retargets the camera's framing around the car and midpoint movement does not pan (see `track-map-follow-cam`).

#### Scenario: Pinching into a corner
- **WHEN** two fingers spread apart over a corner of the track
- **THEN** the view magnifies around the pinch midpoint and the track point between the fingers stays between the fingers

#### Scenario: Pinch upper clamp
- **WHEN** the user keeps spreading past the maximum zoom
- **THEN** the zoom stops at the maximum

#### Scenario: Moving pinch pans
- **WHEN** the user pinches and drags both fingers across the canvas together
- **THEN** the view zooms and pans following the midpoint, platform-map style

#### Scenario: Follow tracking overrides midpoint anchoring
- **WHEN** the follow camera is tracking the car and two fingers spread apart away from the car
- **THEN** the framing tightens around the car and the view does not anchor to the pinch midpoint

### Requirement: Pinching fully out restores the fit view
Pinching out until the zoom reaches 1× SHALL restore exactly the default fit-to-canvas framing, discarding any accumulated offset — the same reset semantics as scrolling fully out. Gestures ending within a small epsilon above 1× SHALL snap to the exact fit framing rather than leaving a residual sub-pixel offset. While the follow camera is tracking, pinching out past the widest follow framing SHALL end follow mode and animate to exactly the fit framing instead, reaching the same end state.

#### Scenario: Pinch out to reset
- **WHEN** the user pinches out until the zoom reaches the minimum
- **THEN** the map shows the same framing as before any zooming, with no residual offset

#### Scenario: Pinch out of follow mode
- **WHEN** the user pinches out past the widest follow framing while the camera is tracking
- **THEN** follow mode ends and the map settles on exactly the fit framing

### Requirement: One-finger drag pans while zoomed
On touch devices, while the zoom level is above 1×, a single-finger drag on the map canvas SHALL pan the view by the drag delta. At exactly 1× (fit view), a single-finger drag SHALL NOT move the view, so taps and incidental touches leave the fit framing stable.

#### Scenario: Panning a zoomed view
- **WHEN** the view is pinch-zoomed into one part of the track and a finger drags across the canvas
- **THEN** the view pans with the finger, letting the user reach any other part of the track at the same zoom

#### Scenario: Drag at fit view
- **WHEN** the view is at 1× and a finger drags across the canvas
- **THEN** the framing does not move

### Requirement: Zoom buttons
The track map SHALL show a zoom-in and a zoom-out button in its bottom-left corner, in every build and in the saved-lap review. They SHALL work in every projection mode and within the same bounds as wheel zoom: 1× and the map's maximum. Their position SHALL NOT change when other map controls appear or disappear. Each SHALL be at least 24 by 24 CSS pixels and SHALL have an accessible name. A button at its limit SHALL do nothing.

#### Scenario: Follow button appears
- **WHEN** the first telemetry frame arrives and the follow button appears
- **THEN** the zoom buttons stay where they were

#### Scenario: Already at the fit view
- **WHEN** the map is at 1× and the zoom-out button is used
- **THEN** the view does not change

### Requirement: Zoom buttons act on hover on the live dashboard
On the live map of a live build, resting the cursor on a zoom button for about 250 ms SHALL start a smooth zoom at about 2× per second, which SHALL continue until the cursor leaves the button or the zoom reaches its limit. Crossing a button without resting SHALL NOT zoom. A mouse click SHALL have no effect of its own, and no click, keyboard input or browser-window focus SHALL be needed.

#### Scenario: Resting on zoom in
- **WHEN** the cursor rests on the zoom-in button for about 3 seconds from the fit view
- **THEN** the map zooms in smoothly to roughly 7×, and stops as soon as the cursor leaves

#### Scenario: Brushing past
- **WHEN** the cursor crosses a zoom button on its way to the follow button without stopping
- **THEN** the zoom does not change

#### Scenario: Zooming with the game focused
- **WHEN** the browser window is unfocused and the cursor rests on a zoom button
- **THEN** the map zooms and the game keeps receiving controller input

#### Scenario: Session restart under a resting cursor
- **WHEN** the session restarts while the cursor rests on the zoom-in button
- **THEN** the map returns to the fit view and stays there until the cursor leaves the button and rests on it again

### Requirement: Zoom buttons act on click where clicks are allowed
In a demo build, and on the map of a saved lap under review, one click on a zoom button SHALL zoom by one step of 2×, as a short glide. Clicks made during the glide SHALL add up, and a click on the opposite button SHALL reverse it. Enter and Space SHALL do the same on a focused button. Resting the cursor on a button SHALL NOT zoom. A tap SHALL zoom one step in every build, and SHALL NOT also start the hover zoom.

#### Scenario: Clicking three times
- **WHEN** a saved lap is under review at the fit view and the driver clicks zoom in three times quickly
- **THEN** the map glides to 8×

#### Scenario: Hovering in click mode
- **WHEN** the cursor rests on a zoom button in a demo build or in the saved-lap review
- **THEN** the zoom does not change

#### Scenario: Tapping on a live build
- **WHEN** a touch user taps zoom in on the live dashboard
- **THEN** the map zooms in one step and stops

### Requirement: Zoom buttons keep the view centre
While the follow camera is not driving the view, the buttons SHALL zoom around the centre of the current view. Zooming out SHALL reach exactly the fit framing with no jump at the end, and MAY shift the centre toward the fit view on the way so that it does. While a button zoom runs, the map SHALL repaint only as long as the view changes: with the zoom at its limit and nothing else changing, it SHALL stop repainting even if the cursor stays on the button.

#### Scenario: Zooming in on a centred corner
- **WHEN** a corner is at the centre of a zoomed view and the zoom-in button is used
- **THEN** the corner stays at the centre

#### Scenario: Zooming out from the edge of the track
- **WHEN** the view is zoomed on a corner at the edge of the map and is zoomed out with the button to 1×
- **THEN** the view arrives smoothly at the default framing, with no residual offset

#### Scenario: Resting at the maximum
- **WHEN** no telemetry arrives and the cursor stays on the zoom-in button after the maximum zoom is reached
- **THEN** the map stops repainting

### Requirement: Mouse drag moves a zoomed map where clicks are allowed
In a demo build, and on the map of a saved lap under review, dragging with the primary mouse button on a zoomed map SHALL move the view with the cursor, in every projection mode. At exactly 1× a drag SHALL NOT move the view. A press that moves no more than the tap slop SHALL count as a click, not a drag. A drag SHALL end when the button is released, also outside the map, SHALL NOT act as a click where it ends, and SHALL NOT show a lap-line readout while it lasts. A drag that starts on the overview inset SHALL NOT move the view. A drag while the follow camera is tracking SHALL end follow mode in place, as a one-finger pan does. The cursor SHALL show when the map can be dragged. On the live map of a live build a mouse drag SHALL have no effect.

#### Scenario: Moving to the next corner
- **WHEN** a saved lap is under review at 8× and the driver drags the map
- **THEN** the view follows the cursor at 8× and stays where it is released

#### Scenario: Track without map data
- **WHEN** the reviewed track has no map data, so there is no overview inset, and the zoomed map is dragged
- **THEN** any part of the driven line can be reached

#### Scenario: Releasing over the inset
- **WHEN** a drag that started on the map is released over the overview inset
- **THEN** the view stays where the drag left it

#### Scenario: Releasing outside the map
- **WHEN** the button is released outside the map and the cursor comes back over it
- **THEN** the view does not follow the cursor

#### Scenario: Live dashboard
- **WHEN** the mouse is pressed and moved over the zoomed live map of a live build
- **THEN** the view does not move
