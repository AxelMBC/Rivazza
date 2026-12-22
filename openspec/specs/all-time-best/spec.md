# all-time-best

## Purpose

Keep the driver's fastest valid lap for each combination of driver, car, track and layout in the browser, and use it as the one reference lap the whole dashboard compares against, so a session starts with a delta from the first corner instead of waiting for a new valid lap.

## Requirements

### Requirement: The best lap is saved per combination
The web app SHALL save, in the browser's own storage, the full recording of the fastest valid, complete lap for each combination of driver, car, track and layout.

A lap SHALL be saved only once the session lap log has marked it valid, and only when it is faster than the lap already saved for that combination. The comparison and the write SHALL be atomic, so a lap that finishes before the saved one has loaded, or in a second tab, never replaces a faster lap. Invalid laps, pit laps and incomplete recordings SHALL never be saved. A saved lap SHALL be kept until a faster one replaces it or the browser's site data is cleared.

#### Scenario: First valid lap on a combination
- **WHEN** a valid complete lap finishes and nothing is saved for this driver, car, track and layout
- **THEN** that lap is saved

#### Scenario: Slower lap
- **WHEN** a valid lap finishes slower than the saved one
- **THEN** the saved lap is unchanged

#### Scenario: Invalid lap
- **WHEN** a lap faster than the saved one is invalidated by a cut
- **THEN** the saved lap is unchanged

#### Scenario: Another layout
- **WHEN** the driver sets a lap with the same car on a different layout of the same track
- **THEN** each layout keeps its own saved lap

#### Scenario: Mock session
- **WHEN** the mock streams laps on a car and track the player has also driven
- **THEN** the player's saved lap is unchanged, because the mock reports another driver name

### Requirement: The reference lap is the all-time best
The dashboard SHALL use one reference lap everywhere it compares against a lap: the faster of the saved lap for the session's combination and the session's fastest valid complete lap.

The saved lap SHALL be loaded when a session starts, and SHALL serve as reference as soon as it has loaded, without waiting for a lap to be completed. A lap that beats the reference SHALL become the reference once the lap log has marked it valid. A session restart SHALL keep the all-time best as reference, including one set before the restart. A saved lap SHALL never be used for another combination, even if its load finishes after the session has changed.

#### Scenario: Returning to a known combination
- **WHEN** a session starts on a combination with a saved lap
- **THEN** that lap is the reference before any lap has been completed

#### Scenario: Beating the all-time best
- **WHEN** the driver completes a valid lap faster than the saved one
- **THEN** that lap becomes the reference and is the one loaded in the next session

#### Scenario: Restart after a new best
- **WHEN** the driver sets a new all-time best and then restarts the session
- **THEN** that lap is still the reference

#### Scenario: Changing car
- **WHEN** a new session starts with a car that has no saved lap on this track
- **THEN** there is no reference until a valid complete lap is recorded

### Requirement: Session statistics stay about the session
The Best-lap tile, the session lap lists, the session best shown by the analysis panel, the theoretical best and sector ownership SHALL be computed from the current session's laps only, never from a saved lap.

#### Scenario: Session start with a saved lap
- **WHEN** a session starts with a saved lap and no lap has been completed
- **THEN** the Best-lap tile shows its placeholder and the lap lists are empty

### Requirement: Storage failures never affect the live dashboard
When browser storage is unavailable, full or fails, the dashboard SHALL keep working with the best lap it knows in memory and SHALL report the failure in the console without interrupting telemetry.

#### Scenario: Storage blocked
- **WHEN** the browser refuses access to storage
- **THEN** the reference is the fastest valid lap driven on this combination since its session started, restarts included, and everything else behaves normally

### Requirement: Demo builds save nothing
A demo-replay build SHALL neither read nor write saved laps, so every loop of the recording starts from the same state. Its reference SHALL be the replayed session's fastest valid complete lap.

#### Scenario: Demo loop
- **WHEN** the recording restarts from its beginning
- **THEN** there is no reference until the first valid lap of the replay completes
