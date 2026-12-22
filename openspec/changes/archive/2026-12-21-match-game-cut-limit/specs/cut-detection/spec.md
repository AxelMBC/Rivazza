## MODIFIED Requirements

### Requirement: Cut onset detection with gating
The bridge SHALL apply the game's own cut rule and emit exactly one cut event per off-track excursion: an excursion begins when `numberOfTyresOut` exceeds 2, the limit AC applies offline with penalties enabled and by default on servers, and ends only once the count returns to 0, evaluated only across polls with fresh `packetId` values. The limit SHALL be fixed: shared memory does not carry the session's own, so a session with penalties off or a different server limit is judged by the same rule. An event SHALL be emitted only while a session is live with a telemetry frame available, the game state (see `game-state`) is neither paused nor replay, the latest frame's `inPit` is false, and the shared-memory speed is at or above a small threshold (~10 km/h) — so teleports, garage states, frozen pages and replays never produce events. An excursion that starts below the speed threshold SHALL emit its event once the speed reaches it, while one that starts in the pit lane SHALL emit none.

#### Scenario: Third wheel leaves the track
- **WHEN** `numberOfTyresOut` reads 2 on one fresh sample and 3 on the next while driving at speed
- **THEN** exactly one cut event is emitted at that transition

#### Scenario: Sustained excursion emits once
- **WHEN** `numberOfTyresOut` stays above 2, or drops to 1 or 2 and rises above 2 again
- **THEN** no additional events are emitted until the count has returned to 0 and exceeds 2 again

#### Scenario: Two wheels over the line
- **WHEN** `numberOfTyresOut` reaches 2 and goes no higher
- **THEN** no cut event is emitted

#### Scenario: Slow excursion picks up speed
- **WHEN** a third wheel leaves the track at 5 km/h and the car reaches 10 km/h with three wheels still out
- **THEN** exactly one cut event is emitted at that point

#### Scenario: Teleport to pits
- **WHEN** the driver teleports to the pit lane and the latest telemetry frame reports `inPit` true (or speed is below the threshold)
- **THEN** no cut event is emitted regardless of transient counter values

#### Scenario: Replay shows an excursion
- **WHEN** the game is in a replay and the physics page shows three or more tyres out at speed
- **THEN** no cut event is emitted

### Requirement: Mock simulates the physics mapping
On Windows, the mock AC script SHALL create and write the same `Local\acpmf_physics` mapping: an advancing `packetId`, a speed mirroring its UDP speed, a `heading` (offset 208) that points along its car's direction of travel under the same yaw convention the web app converts, and periodic simulated excursions where `numberOfTyresOut` reads 3 for a short window (otherwise 0), so the bridge's real reader and detection path can be exercised end to end without the game. During a simulated pause the physics `packetId` SHALL stop advancing. On other platforms, or when koffi cannot load, the mock SHALL log one line and stream UDP exactly as today.

#### Scenario: Mock drives cut detection
- **WHEN** the mock and bridge run together on Windows
- **THEN** the bridge periodically emits `cut` messages at the mock car's position without the game installed

#### Scenario: Mock drives the yaw path
- **WHEN** the mock and bridge run together on Windows
- **THEN** telemetry messages carry `heading`, and the track-map wedge points along the mock car's path

#### Scenario: Mock on unsupported platform
- **WHEN** the mock runs where the mapping cannot be created
- **THEN** it streams UDP telemetry exactly as before, noting once that shared memory is off
