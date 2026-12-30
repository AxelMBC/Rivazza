# demo-replay

## Purpose

Record the bridge's `BridgeMessage` WebSocket stream to a file, and replay it in the browser under a build-time-gated demo mode. A bridge-side recorder captures a live (or mock) session verbatim with relative frame timing; a Vite build flag (`VITE_DEMO_MODE`) then feeds the bundled recording through the existing telemetry data flow so the dashboard runs indistinguishably from a live session — for hosting a public demo where no live bridge exists. A "Demo" indicator makes clear the data is a recorded replay.

## Requirements

### Requirement: Recorder captures the live BridgeMessage stream to a file

The project SHALL provide a bridge-side recorder that connects to the running bridge as an ordinary WebSocket client and saves one take of the `BridgeMessage` stream to a single recording file, each entry stamped with its time in milliseconds since the start of the take, so original inter-frame timing can be reconstructed on replay. The file SHALL open with the session's `status` and `session` messages, followed by every `telemetry` and `cut` message of the take in arrival order. The recorder SHALL NOT modify or depend on the bridge's UDP ingestion or HTTP/WebSocket serving code — it is purely an additional consumer. The recording SHALL preserve message contents verbatim so replay is indistinguishable from the original session at the wire level. Because the track's map metadata and edges travel inside the `session` message, the recording file alone SHALL be sufficient for a demo build to draw the track: the recorder SHALL NOT make HTTP requests to the bridge and SHALL NOT write any companion file.

#### Scenario: Capturing a session

- **WHEN** the recorder completes a take while a real (or mock) driving session streams over the bridge WebSocket
- **THEN** it writes a recording file that opens with one `status` and one `session` message and then holds every `telemetry` and `cut` message of the take in arrival order, each with a relative timestamp

#### Scenario: Recorder does not affect the bridge

- **WHEN** the recorder connects and disconnects
- **THEN** the bridge's telemetry throughput and other WebSocket clients are unaffected, exactly as any other read-only client connecting would be

#### Scenario: Recording carries the track outline

- **WHEN** a demo build replays a recording captured on a track with resolved metadata and edges
- **THEN** the track map draws the metadata-fit viewport and the track-limits ribbon from the replayed `session` message, with no other file fetched

### Requirement: Demo mode is selected at build time, not runtime or by branch

The web app SHALL enter demo replay mode only when the Vite build-time flag `VITE_DEMO_MODE` is truthy (read via `import.meta.env`). When the flag is unset or falsy, the app SHALL behave byte-for-byte as it does today — opening the bridge WebSocket with auto-reconnect — with no demo code path taken. Demo mode SHALL NOT be gated by a separate git branch or by a server-side runtime variable.

#### Scenario: Default build connects to the bridge

- **WHEN** the app is built or run without `VITE_DEMO_MODE`
- **THEN** `useTelemetry` opens the bridge WebSocket and reconnects on close exactly as before this change

#### Scenario: Demo build replays the recording

- **WHEN** the app is built with `VITE_DEMO_MODE` truthy (e.g. on Vercel)
- **THEN** `useTelemetry` replays the bundled recording and never opens a WebSocket

### Requirement: Demo builds interact by click

A demo-replay build SHALL drive its controls by a single click, and SHALL disarm the hover paths those controls use in a live build. The selection SHALL be derived from the same build-time demo flag rather than a second flag or a runtime setting, so a live session can never be configured into click mode. The saved-lap history a live build shows while no session is running is driven by click on its own account (see `saved-lap-review`).

The controls in scope are the track map's follow-camera button, the session lap-list flyout, the lap-analysis panel, and the instrument cluster's tyre overlay. Each SHALL open or activate on the first click and close or deactivate on a second, and SHALL remain in its new state when the pointer moves away.

Interactions that read out information rather than act as controls SHALL remain pointer-driven in a demo build, identically to a live build: lap-list rows, analysis lap chips, the track map's lap-line readout, and analysis trace scrubbing. Wheel zoom and pinch SHALL be unchanged. The track map's zoom buttons SHALL zoom one step per click instead of while hovered, and a mouse drag SHALL move the zoomed map (see `track-map-zoom`).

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

#### Scenario: Clicking a zoom button

- **WHEN** a demo-build viewer clicks the map's zoom-in button
- **THEN** the map zooms in one step, and resting the cursor on the button zooms no further

#### Scenario: Readouts stay on hover

- **WHEN** a demo-build viewer hovers an analysis lap chip or a lap-list row
- **THEN** the selection or map emphasis changes on hover, without a click

### Requirement: Replay feeds the recording through the existing telemetry data flow

In demo mode, `useTelemetry` SHALL fetch the bundled recording from a static path under the web app's public assets and emit its messages to the same state and refs used by the live path (`status`, `session`, `telemetry`/`telemetryRef`, `cutsRef`/`cutSeq`), so all downstream consumers (gauges, lap history, track map, cut markers) operate unchanged. Replay SHALL honor the recorded relative timestamps so playback speed matches the original session, and SHALL loop seamlessly when the recording ends, resetting session-scoped state (frame, cuts) as a fresh session would. In demo mode the WebSocket SHALL never be opened and no reconnection timer SHALL be scheduled.

#### Scenario: Downstream consumers see normal data

- **WHEN** the recording replays in demo mode
- **THEN** gauges, lap history, delta, track map lines, and cut markers render as they would from a live bridge, driven by the same refs and state

#### Scenario: Playback timing matches the original

- **WHEN** two consecutive recorded frames were 16 ms apart during capture
- **THEN** they are emitted ~16 ms apart during replay

#### Scenario: Seamless loop

- **WHEN** the recording reaches its final message
- **THEN** replay restarts from the beginning, resetting session-scoped state so the dashboard shows a clean new session rather than stale data

### Requirement: Demo indicator communicates that data is recorded

While demo mode is active, the dashboard SHALL display a small, non-intrusive indicator (e.g. a "Demo" badge) so viewers understand the telemetry is a recorded replay rather than a live session. The indicator SHALL NOT appear in normal (non-demo) builds.

#### Scenario: Badge visible in demo build

- **WHEN** the app runs in demo mode
- **THEN** a "Demo" indicator is visible in the UI

#### Scenario: Badge absent in live build

- **WHEN** the app runs without `VITE_DEMO_MODE`
- **THEN** no demo indicator is rendered

### Requirement: Connection badge suppressed during replay

While demo/replay mode is active, the dashboard SHALL NOT display the live connection-status badge (the pill reading "Live" / "Waiting for game" / "Connecting to bridge…"). The demo indicator alone SHALL communicate the session's nature — a recorded replay must never be labeled "Live". This applies at every viewport width. In normal (non-demo) builds the connection badge SHALL render exactly as it does today.

#### Scenario: No Live pill in a replay

- **WHEN** the app runs in demo mode and the replay is streaming
- **THEN** the header shows the "Demo replay" indicator and no "Live" pill

#### Scenario: Live build unaffected

- **WHEN** the app runs without demo mode and the bridge is connected to the game
- **THEN** the "Live" connection badge renders as before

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

### Requirement: Demo builds keep no lap history
A demo build SHALL NOT save laps, create or open the lap history's browser storage, or show the history in any state, including while loading, when the recording is unavailable, and between replay loops. This SHALL follow from the same build-time demo flag as the rest of demo mode.

#### Scenario: Portfolio visitor
- **WHEN** a visitor watches the hosted demo through several complete laps and a replay loop
- **THEN** no history appears and the browser holds no lap history database for the site

#### Scenario: Recording unavailable
- **WHEN** the demo's recording cannot be loaded
- **THEN** the demo's unavailable message is shown, with no history

### Requirement: One short command records the demo

Running `npm run record` from the repo root with no arguments SHALL record a take to the demo build's own recording, `web/public/demo/imola.json`. The bridge workspace's `record` script SHALL behave identically, and an explicit `--out` SHALL redirect the file. The recorder SHALL print what it is waiting for, each lap as it ends, and the path it saved to.

#### Scenario: Short command
- **WHEN** the driver runs `npm run record` with the bridge running and drives five laps
- **THEN** `web/public/demo/imola.json` holds the new take, with no argument typed

#### Scenario: Long command
- **WHEN** the driver runs `npm run record -w bridge -- --out web/public/demo/imola.json`
- **THEN** the result is the same as with the short command

### Requirement: A take starts with the car setting off

A take SHALL begin at the first frame in which the car moves, when the recorder finds the car at the start of the session's first lap. Time spent stationary before that SHALL NOT be recorded. When the recorder finds a lap already under way, the take SHALL begin at the start of the next lap instead. A car found stationary on the session's first lap SHALL be taken as being at the start, wherever it is on the track. A take SHALL NOT begin while the game is paused or in a replay.

#### Scenario: Started before driving
- **WHEN** the recorder is started before the game, and the car then waits a minute on the grid before setting off
- **THEN** the recording's first telemetry frame is the car setting off, with none of the wait in it

#### Scenario: Started mid-lap
- **WHEN** the recorder is started halfway round a lap
- **THEN** that lap is not recorded, and the take begins as the next lap starts

#### Scenario: Started while stopped on track
- **WHEN** the recorder is started while the car is stopped halfway round the session's first lap, and the car then drives on
- **THEN** the take begins as the car moves, and the rest of that lap counts as the first of the five

### Requirement: A take ends by itself after the fifth lap

The recorder SHALL save the take and exit, with no input from the driver, once five laps have been completed since the take began. Laps SHALL be counted by the game's lap counter, whatever their validity. The recording SHALL continue for a brief moment past the end of the fifth lap, long enough for the replayed dashboard to list that lap with its time.

#### Scenario: Fifth lap ends
- **WHEN** the car crosses the line to end the fifth lap of the take
- **THEN** within about a second the recorder reports the saved file and exits successfully, while the driver keeps driving

#### Scenario: Fifth lap is listed in the replay
- **WHEN** a demo build replays the recording to its end
- **THEN** the session lap list shows five laps, the fifth with its time, before the replay loops

#### Scenario: Game closed just after the fifth lap
- **WHEN** the fifth lap has ended and the session ends or restarts before the recorder has exited
- **THEN** the take is still saved

### Requirement: Only a full take replaces the recording

The recorder SHALL write its output file only when a take is complete. Any other ending (Ctrl-C, a lost connection, a bridge that is not running) SHALL leave an existing file unchanged, SHALL say that nothing was saved, and SHALL exit with a failure code. A session restart, or the end of the session, SHALL discard the take in progress, and the recorder SHALL then wait for a new take without being run again.

#### Scenario: Ctrl-C during a take
- **WHEN** the driver presses Ctrl-C on lap 3
- **THEN** the existing `imola.json` is unchanged and the recorder says nothing was saved

#### Scenario: Bridge not running
- **WHEN** the recorder is started with no bridge to connect to
- **THEN** it says the bridge is not running, and the existing `imola.json` is unchanged

#### Scenario: Restarting after a mistake
- **WHEN** the driver restarts the session in the game on lap 2 and then drives five laps
- **THEN** the recording holds only the five laps driven after the restart

### Requirement: Pauses are cut out of a take

While the bridge reports the game paused or in a replay, the take's clock SHALL stop, and it SHALL resume with the next telemetry frame, so the replay carries on from where the game was paused. The status changes around the pause SHALL NOT be recorded.

#### Scenario: Pausing mid-lap
- **WHEN** the driver pauses the game for a minute during lap 2 and then resumes
- **THEN** in the recording the frames before and after the pause are about one frame apart, and no `paused` status appears

### Requirement: Re-recording the demo does not break the tests

The unit tests SHALL NOT depend on which laps the published recording holds. Tests that need recorded laps SHALL read a frozen recording that is not deployed with the web app. The published recording itself SHALL still be checked for the current protocol version.

#### Scenario: New recording
- **WHEN** `web/public/demo/imola.json` is replaced by a new take of different laps
- **THEN** `npm test` passes without any test being edited

#### Scenario: Recording from an old protocol
- **WHEN** the published recording's `status` carries a protocol version other than the current one
- **THEN** `npm test` fails and names the recording
