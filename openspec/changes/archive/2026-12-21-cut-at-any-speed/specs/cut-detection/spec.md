## MODIFIED Requirements

### Requirement: Bridge reads AC's physics shared-memory page on Windows
On Windows, unless disabled via `AC_SHM=0`, the bridge SHALL open the game's `Local\acpmf_physics` memory-mapped page read-only through FFI (koffi → `OpenFileMappingW` / `MapViewOfFile`) and poll it at ~60 Hz, reading `packetId` (offset 0, int32) and `numberOfTyresOut` (offset 244, int32) with offset-based buffer reads. The ~60 Hz SHALL be the rate actually achieved under Windows' ~15.6 ms timer granularity, so the poll interval SHALL be shorter than one timer tick: an interval of one tick or longer (16 ms included) rounds up to two ticks and polls at ~32 Hz. A poll tick whose `packetId` has not advanced SHALL be treated as no new data (game paused, in menus, replay, or closed) and consume no sample. While the mapping cannot be opened, the bridge SHALL retry every ~3 s without affecting the UDP/WebSocket path, logging its availability once rather than repeatedly.

#### Scenario: Game running and unpaused
- **WHEN** AC is running a session on the same machine and the physics page updates
- **THEN** the bridge's poller observes advancing `packetId` values and current `numberOfTyresOut` counts

#### Scenario: Poll rate under Windows' coarse timer
- **WHEN** the physics page is mapped on a Windows machine whose timer ticks every ~15.6 ms
- **THEN** the poller runs about 60 or more times per second, not the ~32 Hz a 16 ms interval yields

#### Scenario: Game paused or in menus
- **WHEN** `packetId` stops advancing between poll ticks
- **THEN** no samples are consumed and no cut events can be produced until it advances again

#### Scenario: Mapping not yet available
- **WHEN** the bridge starts before AC (or AC is closed)
- **THEN** the open is retried every ~3 s, telemetry bridging continues unaffected, and availability is logged once

### Requirement: Cut onset detection with gating
The bridge SHALL apply the game's own cut rule and emit exactly one cut event per off-track excursion: an excursion begins when `numberOfTyresOut` exceeds 2, the limit AC applies offline with penalties enabled and by default on servers, and ends only once the count returns to 0, evaluated only across polls with fresh `packetId` values. The limit SHALL be fixed: shared memory does not carry the session's own, so a session with penalties off or a different server limit is judged by the same rule. An event SHALL be emitted only while a session is live with a telemetry frame available, the game state (see `game-state`) is neither paused nor replay, and the latest frame's `inPit` is false — so garage states, frozen pages and replays never produce events. The car's speed SHALL NOT matter, as it does not to the game. An excursion that starts in the pit lane SHALL emit none.

#### Scenario: Third wheel leaves the track
- **WHEN** `numberOfTyresOut` reads 2 on one fresh sample and 3 on the next while driving at speed
- **THEN** exactly one cut event is emitted at that transition

#### Scenario: Sustained excursion emits once
- **WHEN** `numberOfTyresOut` stays above 2, or drops to 1 or 2 and rises above 2 again
- **THEN** no additional events are emitted until the count has returned to 0 and exceeds 2 again

#### Scenario: Two wheels over the line
- **WHEN** `numberOfTyresOut` reaches 2 and goes no higher
- **THEN** no cut event is emitted

#### Scenario: Creeping off the track
- **WHEN** a third wheel leaves the track at walking pace, or the car comes to rest there
- **THEN** exactly one cut event is emitted as the third wheel goes out

#### Scenario: Teleport to pits
- **WHEN** the driver teleports to the pit lane and the latest telemetry frame reports `inPit` true
- **THEN** no cut event is emitted regardless of transient counter values

#### Scenario: Replay shows an excursion
- **WHEN** the game is in a replay and the physics page shows three or more tyres out at speed
- **THEN** no cut event is emitted
