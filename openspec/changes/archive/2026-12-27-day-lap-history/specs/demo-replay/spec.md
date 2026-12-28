## ADDED Requirements

### Requirement: Demo builds keep no lap history
A demo build SHALL NOT save laps, create or open the lap history's browser storage, or show the history in any state, including while loading, when the recording is unavailable, and between replay loops. This SHALL follow from the same build-time demo flag as the rest of demo mode.

#### Scenario: Portfolio visitor
- **WHEN** a visitor watches the hosted demo through several complete laps and a replay loop
- **THEN** no history appears and the browser holds no lap history database for the site

#### Scenario: Recording unavailable
- **WHEN** the demo's recording cannot be loaded
- **THEN** the demo's unavailable message is shown, with no history

## MODIFIED Requirements

### Requirement: Demo builds show a demo-specific pre-session state

While demo mode is active and no session has been established yet, the dashboard SHALL NOT render the live build's connecting or waiting screens. A demo viewer has neither a bridge nor a copy of the game, so copy instructing them to start Assetto Corsa or to check that the bridge is running SHALL never appear in a demo build — the same principle that suppresses the "Live" connection badge during replay.

In its place the demo build SHALL show a loading indicator (a spinner or equivalent motion cue with brief accompanying text) while the recording is being fetched and parsed. When the recording cannot be loaded, contains no messages, or was captured under a different protocol version than the build's own, the demo build SHALL show a demo-specific failure message describing that the recorded session is unavailable, with no instruction the viewer cannot act on, and SHALL stop replaying. The live build's version-mismatch screen SHALL never appear in a demo build.

Once the replay establishes a session the pre-session state SHALL disappear and the dashboard SHALL render exactly as it does today. Non-demo builds SHALL render their own connecting and waiting screens, never the demo's.

#### Scenario: Recording is loading

- **WHEN** a demo build starts and the bundled recording has not finished fetching and parsing
- **THEN** a loading indicator is shown, and no text mentions the telemetry bridge or starting Assetto Corsa

#### Scenario: Recording cannot be loaded

- **WHEN** the recording fetch fails, or the fetched recording contains no messages
- **THEN** the demo build shows a demo-specific unavailable message rather than the live "Waiting for Assetto Corsa" screen

#### Scenario: Recording from another protocol version

- **WHEN** the recording's first `status` message carries a `protocol` different from the build's, or none
- **THEN** the demo build shows the demo-specific unavailable message, the console shows one error naming both versions, and replay does not loop

#### Scenario: Replay begins

- **WHEN** the recording's session message is replayed
- **THEN** the pre-session state is replaced by the dashboard, as in a live session

#### Scenario: Live build unaffected

- **WHEN** the app runs without `VITE_DEMO_MODE` and no session exists
- **THEN** the existing "Connecting to telemetry bridge…" and "Waiting for Assetto Corsa" screens render, with the day's lap history when saved laps exist, and none of the demo's messages appear

### Requirement: Demo builds interact by click

A demo-replay build SHALL drive its controls by a single click, and SHALL disarm the hover paths those controls use in a live build. The selection SHALL be derived from the same build-time demo flag rather than a second flag or a runtime setting, so a live session can never be configured into click mode. The saved-lap history a live build shows while no session is running is driven by click on its own account (see `saved-lap-review`).

The controls in scope are the track map's follow-camera button, the session lap-list flyout, the lap-analysis panel, and the instrument cluster's tyre overlay. Each SHALL open or activate on the first click and close or deactivate on a second, and SHALL remain in its new state when the pointer moves away.

Interactions that read out information rather than act as controls SHALL remain pointer-driven in a demo build, identically to a live build: lap-list rows, analysis lap chips, the track map's lap-line readout, and analysis trace scrubbing. Wheel zoom and pinch SHALL be unchanged, a click having no meaning as a zoom gesture.

#### Scenario: Clicking the follow-camera button

- **WHEN** a demo-build viewer clicks the follow button
- **THEN** follow mode activates immediately, with no dwell period and no progress fill

#### Scenario: Hovering a control in a demo build

- **WHEN** a demo-build viewer rests the cursor on the follow button for longer than the live build's dwell
- **THEN** nothing activates and no progress indicator appears

#### Scenario: A revealed panel stays put

- **WHEN** a demo-build viewer clicks the lap-analysis bar and then moves the pointer off it entirely
- **THEN** the panel remains open until it is clicked closed

#### Scenario: Interacting inside an open panel

- **WHEN** a demo-build viewer clicks inside the open session-lap flyout
- **THEN** the flyout stays open

#### Scenario: Readouts stay on hover

- **WHEN** a demo-build viewer hovers an analysis lap chip or a lap-list row
- **THEN** the selection or map emphasis changes on hover, without a click
