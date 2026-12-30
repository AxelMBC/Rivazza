## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: Zoom requires no click, keyboard, or window focus
On the live map of a live build, all zoom and navigation interaction SHALL work with hover and scroll-wheel alone: no click, drag, double-click, keyboard, or browser-window focus is required at any point. This covers wheel zoom on the map, the zoom buttons, and navigating a zoomed view through the overview inset (see `track-map-overview`), so a mouse user can reach any part of the track at the current zoom without zooming out. This preserves controller input to the running game. Demo builds and the saved-lap review have no running game to protect, so they MAY add click and drag gestures.

#### Scenario: Zooming with the game focused
- **WHEN** the browser window is unfocused (the game has focus) and the cursor hovers the map while the wheel scrolls
- **THEN** the map zooms, and the game continues to receive controller input

#### Scenario: Moving a zoomed view with the game focused
- **WHEN** the browser window is unfocused, the map is zoomed in with follow mode off, and the cursor rests on another part of the track in the overview inset
- **THEN** the main view moves there at the same zoom, and the game continues to receive controller input
