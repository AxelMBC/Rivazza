# ghost-car

## Purpose

Show on the track map where the reference lap was at the current lap time, as a dot whose distance from the car is the gap on track, and only while that comparison means something.

## Requirements

### Requirement: Ghost of the reference lap on the track map
The track map SHALL draw a ghost dot where the reference lap was at the current lap's elapsed time, so its distance from the car shows the gap on track.

The ghost's reference lap SHALL be exactly the live delta's reference, the session's fastest valid complete lap, so the ghost and the delta always describe the same gap. The position SHALL be interpolated between the reference samples on either side of that time, and samples recorded at the start of the lap with the previous lap's clock SHALL NOT affect it. While the follow camera draws the car behind the live stream, the ghost SHALL use the lap time belonging to the drawn car position, so both are shown at the same moment. The ghost SHALL work in every projection mode, including mirrored ones.

#### Scenario: Car behind its best lap
- **WHEN** the live delta reads +0.50
- **THEN** the ghost is ahead of the car, by the distance the reference lap covered in that half second

#### Scenario: Crossing the line
- **WHEN** the car starts a new lap
- **THEN** the ghost starts again from the line together with it and does not jump elsewhere on the track

#### Scenario: Following the car
- **WHEN** follow mode is tracking the car and the live delta is 0.00
- **THEN** the ghost is drawn at the car's track position, not ahead of it

#### Scenario: New reference
- **WHEN** a faster valid lap becomes the reference
- **THEN** the ghost follows that lap from then on, and the live delta compares with that same lap

#### Scenario: Session restart
- **WHEN** the session restarts after a valid lap was set
- **THEN** there is no ghost until a valid complete lap is recorded after the restart

### Requirement: Ghost shows only when the comparison is meaningful
The ghost SHALL be drawn only while a reference exists, the current lap's trace began at the start/finish line, the car has not been in the pit lane during the current lap, and the lap time falls within the reference lap's trace. Otherwise it SHALL NOT be drawn. An invalidated current lap SHALL keep its ghost.

#### Scenario: Out-lap
- **WHEN** the car leaves the pits partway round the lap
- **THEN** no ghost is drawn until the car crosses the line

#### Scenario: Line crossed in the pit lane
- **WHEN** the car crosses the line inside the pit lane and then rejoins the track
- **THEN** no ghost is drawn until the next lap starts

#### Scenario: Slower than the reference
- **WHEN** the current lap time passes the reference lap's total time
- **THEN** the ghost disappears until the next lap starts

#### Scenario: Lap invalidated
- **WHEN** the current lap is invalidated by a cut
- **THEN** the ghost keeps running

### Requirement: Ghost is distinct from the car and named
The ghost SHALL be a hollow dot in the best-lap color, smaller than the car marker, of constant screen size at every zoom level, and drawn above the lap lines and beneath the car marker. While a reference exists, the map's key SHALL include an entry with the ghost's symbol, the word "Ghost" and the reference lap's time. The ghost SHALL NOT react to the pointer or appear on the overview inset.

#### Scenario: Car and ghost overlap
- **WHEN** the car and the ghost are at the same place
- **THEN** the car marker is drawn on top and stays fully readable

#### Scenario: Key without a reference
- **WHEN** no reference exists
- **THEN** the map's key has no ghost entry

### Requirement: Ghost preserves render idling
The ghost SHALL add no animation loop or timer, and the only repaint it adds SHALL be the one when the reference lap changes.

#### Scenario: Game paused
- **WHEN** telemetry stops and nothing else is moving on the map
- **THEN** the ghost holds its position and the map stops repainting

#### Scenario: Reference changes
- **WHEN** a lap just completed becomes the reference
- **THEN** the map repaints with the new ghost and key, with no loop or timer of its own
