## MODIFIED Requirements

### Requirement: Corner compared with the reference lap
Each graded corner SHALL be compared with the same corner on the live delta's reference lap (the all-time best lap), found by running the same detection over that lap's recording. The matching corner SHALL be the one whose brake point is nearest along the track, provided it lies within 100 m.

The comparison SHALL give the distance in metres between the two brake points (positive when the driver braked later), the difference between the two minimum speeds, and the time won or lost from the earlier of the two brake points to the end of the driver's corner. It SHALL be made once, when the corner ends, against the reference lap at that moment, and SHALL NOT change if a later lap becomes the reference. Any value that can't be computed SHALL be shown as a neutral placeholder, never estimated.

#### Scenario: Braking later and losing the exit
- **WHEN** the driver brakes 11 m later than on the reference lap, reaches a minimum speed 34 km/h lower and loses 0.41 s
- **THEN** the card shows a brake point of +11 m, a minimum speed difference of −34 km/h and a corner time of +0.41

#### Scenario: Time covers the later braking
- **WHEN** the driver brakes later than on the reference lap
- **THEN** the corner time counts from the reference lap's brake point, so the time gained by staying on the throttle is included

#### Scenario: No reference lap yet
- **WHEN** a corner is graded with no lap saved for this combination and no valid complete lap recorded
- **THEN** the release verdict, minimum speed and coasting time are shown, and the corner time, brake point and speed difference show placeholders

#### Scenario: Reference lap did not brake here
- **WHEN** the reference lap has no brake point within 100 m of the driver's
- **THEN** the comparison values show placeholders
