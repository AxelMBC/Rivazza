## MODIFIED Requirements

### Requirement: Motorsport visual restyle
The dashboard layout SHALL be reorganized into a dense, race-engineering style: instrument cluster and lap timing prominent, track map dominant, G-meter and steering as supporting panels, using the existing dark theme tokens with tabular numerals for all timing and numeric readouts. Before a session, the live build SHALL show its waiting message, or the day's lap history when there is one (see `saved-lap-review`).

On the desktop layout (at and above the large breakpoint) the sidebar SHALL be arranged, top to bottom, as: the instrument cluster, laid out as the compact strip defined by the "Cluster is a compact strip" requirement; the lap-timing block, led by the live sector-delta strip with the lap-timing tiles beneath it; the last-corner card, at a fixed height; and a single supporting card holding the G-force meter, with the wheel-slip car glyph drawn behind it, and the steering indicator as a single full-width row along its bottom. The supporting card SHALL be the sidebar's only element whose height follows the available space — it fills what the fixed-height elements leave, and the meter resizes with it — so the sidebar never needs to scroll. When that leftover height is too small for a legible meter (a card slot below about 160 px), the G-force meter SHALL hide rather than render collapsed rings, and the card SHALL show the steering row alone, led by the compact car glyph, vertically centred. The G-force meter SHALL stay square (a circle of rings, never an ellipse) at every card size. Below the large breakpoint the dashboard SHALL follow the phone layout defined by the "Phone layout keeps the cluster and track map on the first screen" requirement.

#### Scenario: Session active
- **WHEN** a session is connected and telemetry is flowing on a viewport at or above the large breakpoint
- **THEN** the dashboard shows the cluster with its shift bar and rpm readout, gear and speed readouts, status and pedal lights, the live sector-delta strip, the lap times with delta, the last-corner card, the wheel-slip car glyph, the steering indicator, the G-meter, and the gradient track map in a single non-scrolling viewport

#### Scenario: Desktop and laptop viewports fit without scrolling
- **WHEN** the dashboard renders with a session active at any viewport from 1366×650 up to 1920×1080 CSS pixels
- **THEN** the sidebar's content height does not exceed its visible height — no sidebar scrollbar appears, the last-corner card, the steering indicator and one copy of the car glyph are visible, and the G-force meter is either fully visible and circular or hidden entirely

#### Scenario: Supporting card absorbs the leftover height
- **WHEN** the viewport height changes between those sizes
- **THEN** only the G-force card changes height; the cluster, the sector strip, the timing tiles and the last-corner card keep their size, and the G-force meter remains circular

#### Scenario: Too little height for a legible G-force meter
- **WHEN** the viewport is short enough that the sidebar leaves the supporting card less than about 160 px
- **THEN** the card shows only the steering row, led by the compact car glyph — no collapsed rings — and the G-force meter, with the full-size glyph behind it, reappears above it as soon as the viewport is tall enough

#### Scenario: Waiting for the sim
- **WHEN** no session is active
- **THEN** the live build shows the waiting message, or the day's lap history with the waiting status above it when saved laps exist

### Requirement: Information reveals are focus-safe
While a session is running in a live build, any dashboard interaction that reveals additional information SHALL be driven exclusively by pointer hover or wheel scroll — never by click, keyboard input, or window focus — so the reveal works while Assetto Corsa holds input focus and clicking the browser would steal control inputs from the game.

Before a session, the live build's saved-lap history has no game to protect and SHALL be driven by click (see `saved-lap-review`). A demo-replay build has no live session and no game to protect (see `demo-replay`), and SHALL instead drive its controls by click. Even there, no information SHALL be reachable only through a keyboard shortcut or a focused element.

#### Scenario: Reveal while the game has focus
- **WHEN** the browser window is unfocused in a live build and the pointer hovers a reveal trigger (Last-lap or Best-lap tile, instrument cluster, track-map lap line)
- **THEN** the associated information appears without requiring a click or focusing the window

#### Scenario: No click-gated information
- **WHEN** reviewing a live build's interactive surfaces while a session is running
- **THEN** no information is reachable only through a click, keyboard shortcut, or focused element

#### Scenario: No keyboard-gated information in either mode
- **WHEN** reviewing a demo build's interactive surfaces
- **THEN** every reveal is reachable by pointer alone, with no keyboard shortcut or focused element required

### Requirement: The active interaction mode is named in the header
The session header SHALL display the interaction model in force as a labeled indicator, reading "Click mode" when controls activate on click and "Hover mode" when they activate on hover or dwell. The indicator SHALL be present in every build, not only the exceptional one, because in hover mode it is the only thing distinguishing "clicks do nothing by design" from a broken page. It SHALL carry an explanation of the mode reachable without interaction beyond hover.

#### Scenario: Live session
- **WHEN** a session is running in a live build
- **THEN** the header shows "Hover mode" alongside the connection badge

#### Scenario: No session
- **WHEN** a live build has no session
- **THEN** the header shows "Click mode", and it changes to "Hover mode" as soon as a session starts

#### Scenario: Click-mode build
- **WHEN** the dashboard is a demo-replay build
- **THEN** the header shows "Click mode" alongside the demo badge
