# corner-feedback

## Purpose

Tell the driver, on the straight after each braking zone, what they did in that corner: how they released the brake, judged against a fixed target, and how their brake point, minimum speed and time compare with the reference lap. It covers corner detection from the pedals and speed, the release verdict, the comparison and the last-corner card that shows them.

## Requirements

### Requirement: Corners are detected from the driver's inputs
The dashboard SHALL detect each corner the driver brakes for from the full-rate telemetry frames, using brake, throttle, speed and track position only, so detection works the same on tracks with and without named sections.

A corner SHALL begin when the brake rises above 10% at more than 40 km/h outside the pit lane. Its brake release SHALL be the moment the brake falls below 5%. Throttle SHALL count as picked up only once it has stayed at or above 10% for at least 100 ms, dated to the start of that stretch, so that an automatic downshift blip is not mistaken for the driver's foot. The corner SHALL end when, after the release, throttle has been picked up and speed has risen at least 2 km/h above the corner's minimum. Braking again before throttle is picked up SHALL continue the same corner, with its last release the one graded; braking again after throttle is picked up SHALL end the corner and begin another.

A corner SHALL NOT be graded when its brake never reached 30%, when less than 200 ms passed from its first braking to its release, or when, before it ended, the car fell below 15 km/h, entered the pit lane, crossed the start/finish line, or jumped backwards in position or lap time.

#### Scenario: Ordinary corner
- **WHEN** the driver brakes from 270 to 110 km/h, releases the brake, then holds the throttle while speed rises
- **THEN** one corner is graded, as soon as speed is 2 km/h above its minimum

#### Scenario: Downshift blip after the release
- **WHEN** the throttle spikes for 50 ms just after the brake release and the driver opens it for good 230 ms after the release
- **THEN** the throttle pick-up is dated 230 ms after the release, not at the spike

#### Scenario: Second dab of the brake
- **WHEN** the driver releases the brake and presses it again without having picked up the throttle
- **THEN** both applications belong to one corner, and the release graded is the second one

#### Scenario: Chicane with throttle between its parts
- **WHEN** the driver picks up the throttle between two braking zones
- **THEN** each braking zone is graded as its own corner

#### Scenario: Light tap
- **WHEN** the driver brushes the brake to 20%, or brakes for 100 ms
- **THEN** no corner is graded

#### Scenario: Spin or pit entry
- **WHEN** the car drops below 15 km/h or enters the pit lane before the corner ends
- **THEN** that corner is discarded and the card keeps the corner it was showing

### Requirement: Brake release verdict against a fixed target
Each graded corner SHALL carry its release time and a verdict on it, judged against fixed targets rather than the reference lap, since the driver's own best lap can share the habit being trained. The release time SHALL run from the last moment the brake was at 90% or more of that brake application's peak pressure until the brake fell below 5%.

The verdict SHALL be "Before turn-in" when the lateral acceleration averaged less than 0.4G over the release, whatever its length, since pressure released in a straight line is not trail braking. Otherwise it SHALL be "Abrupt" under 150 ms, "Short" from 150 ms to under 400 ms, and "Trailed" from 400 ms.

#### Scenario: Pedal dumped at turn-in
- **WHEN** the brake goes from 100% to off in 54 ms while the car pulls 1.5G laterally
- **THEN** the verdict is "Abrupt" and the release time reads 0.05 s

#### Scenario: Pressure bled off into the corner
- **WHEN** the brake falls steadily from its peak to off over 700 ms while lateral acceleration builds to 1.5G
- **THEN** the verdict is "Trailed"

#### Scenario: Braking finished in a straight line
- **WHEN** the brake is released over 500 ms with lateral acceleration below 0.1G
- **THEN** the verdict is "Before turn-in"

### Requirement: Corner compared with the reference lap
Each graded corner SHALL be compared with the same corner on the live delta's reference lap (the fastest complete recorded lap the lap log has marked valid), found by running the same detection over that lap's recording. The matching corner SHALL be the one whose brake point is nearest along the track, provided it lies within 100 m.

The comparison SHALL give the distance in metres between the two brake points (positive when the driver braked later), the difference between the two minimum speeds, and the time won or lost from the earlier of the two brake points to the end of the driver's corner. It SHALL be made once, when the corner ends, against the reference lap at that moment, and SHALL NOT change if a later lap becomes the reference. Any value that can't be computed SHALL be shown as a neutral placeholder, never estimated.

#### Scenario: Braking later and losing the exit
- **WHEN** the driver brakes 11 m later than on the reference lap, reaches a minimum speed 34 km/h lower and loses 0.41 s
- **THEN** the card shows a brake point of +11 m, a minimum speed difference of −34 km/h and a corner time of +0.41

#### Scenario: Time covers the later braking
- **WHEN** the driver brakes later than on the reference lap
- **THEN** the corner time counts from the reference lap's brake point, so the time gained by staying on the throttle is included

#### Scenario: No reference lap yet
- **WHEN** a corner is graded before any valid complete lap has been recorded
- **THEN** the release verdict, minimum speed and coasting time are shown, and the corner time, brake point and speed difference show placeholders

#### Scenario: Reference lap did not brake here
- **WHEN** the reference lap has no brake point within 100 m of the driver's
- **THEN** the comparison values show placeholders

### Requirement: Last-corner card
The dashboard SHALL show a card holding the most recently graded corner, replaced only when another corner is graded, so the driver can read it on the next straight. It SHALL show:

- the name of the sector holding the corner's minimum-speed point, from the session's shared sector division (by its number where the division carries no names), and the corner time as signed seconds with two decimals, in the positive color when time was won and the warning color when it was lost;
- the release verdict in words, the release time in seconds, and a bar that fills in proportion to the release time and is full at 400 ms. "Abrupt" SHALL use the warning color, "Trailed" the positive color, and the other verdicts a neutral one;
- the brake point difference, the minimum speed with its difference, and the coasting time (from the brake release to the throttle pick-up). A coasting time of 300 ms or more SHALL use the warning color. The brake point and speed differences SHALL stay neutral in color, since neither direction is always right.

Color SHALL never be the only signal. The card SHALL keep the same height whatever it shows, including before the first graded corner, when it SHALL say that no corner has been graded yet. It SHALL need no interaction and reveal nothing on hover. It SHALL clear when the session changes or restarts, and SHALL persist across the start/finish line.

#### Scenario: Reading the result on the straight
- **WHEN** the car leaves Tosa and accelerates down the next straight
- **THEN** the card names Tosa with its corner time, release verdict, brake point, minimum speed and coasting time, and keeps them until the next corner is graded

#### Scenario: Track without named sections
- **WHEN** a corner is graded on a track whose division has no names, with its minimum speed in the third slice
- **THEN** the card names it "S3"

#### Scenario: Before the first corner
- **WHEN** the session has just started
- **THEN** the card says no corner has been graded yet, at the same height as with a result

#### Scenario: New lap
- **WHEN** the car crosses the start/finish line after the last corner of the lap
- **THEN** the card still shows that corner

#### Scenario: Session restart
- **WHEN** the session restarts
- **THEN** the card returns to its empty state

### Requirement: Card costs no repaint path
The card SHALL be rendered as DOM elements that update only when a corner is graded or cleared, SHALL NOT add a canvas, a requestAnimationFrame loop or a repaint input to any existing canvas, and SHALL run detection over the reference lap only when the reference recording changes.

#### Scenario: Driving down a straight
- **WHEN** telemetry streams at 60 Hz and no corner is graded
- **THEN** corner detection updates no React state
