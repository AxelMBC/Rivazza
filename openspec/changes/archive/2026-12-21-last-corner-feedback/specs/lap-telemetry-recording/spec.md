## MODIFIED Requirements

### Requirement: Full-rate per-lap telemetry capture
The web app SHALL record a telemetry trace for every lap driven while the app is open, considering every received WebSocket telemetry frame for sampling (not the ~30 Hz throttled React state, and not a rAF loop subject to background-tab throttling). Each sample SHALL record the frame's `normalizedPos`, `lapTimeMs`, `speedKmh`, `gas`, `brake`, `gear`, `steerAngle`, lateral G (`accGHorizontal`), and world `x`/`z`. A sample SHALL be appended only when `normalizedPos` has advanced by at least a fixed minimum step (on the order of a ten-thousandth of a lap) beyond the previous sample of that lap, so traces stay monotonic in track position and every lap's trace holds a bounded number of samples whatever the track length or lap time. The step SHALL be small enough that on a typical short circuit it is below one frame's travel at racing speed, so such traces still keep every frame.

#### Scenario: Sample captured from a live frame
- **WHEN** a telemetry frame arrives with `normalizedPos` at least the minimum step beyond the last recorded sample's position
- **THEN** the in-progress lap's trace gains a sample carrying that frame's position, elapsed time, speed, throttle, brake, gear, steering angle, lateral G, and world position

#### Scenario: Recording continues while the browser is unfocused
- **WHEN** the browser window is unfocused or occluded (the game has focus) while telemetry frames keep arriving
- **THEN** every frame continues to be considered for sampling at the full stream rate

#### Scenario: Position glitch ignored
- **WHEN** a frame reports a `normalizedPos` less than or equal to the previous sample's position within the same lap
- **THEN** no sample is appended for that frame

#### Scenario: Sub-step advance thinned
- **WHEN** a frame's `normalizedPos` has advanced beyond the previous sample's position by less than the minimum step (a slow corner, or any stretch of a very long track)
- **THEN** no sample is appended for that frame, and the next frame that clears the step is sampled

#### Scenario: Long lap records whole
- **WHEN** a lap lasting several times longer than three minutes (a ~10-minute Nordschleife lap) is driven from line to line
- **THEN** its stored recording covers the whole lap and is flagged complete
