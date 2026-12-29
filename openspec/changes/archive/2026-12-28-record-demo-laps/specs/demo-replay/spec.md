## MODIFIED Requirements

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

## ADDED Requirements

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
