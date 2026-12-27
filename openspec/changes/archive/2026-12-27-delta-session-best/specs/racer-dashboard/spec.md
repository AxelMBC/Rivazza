## MODIFIED Requirements

### Requirement: Instrument cluster with gear, RPM bar, and speed
The dashboard SHALL show an instrument cluster built from digital readouts and a shift bar, with no analog dial: the car's own dash and AC's HUD already show a speedometer and a tachometer, and the cluster's space is spent on what they don't show.

**Shift bar.** A horizontal bar of equal segments (on the order of a dozen to sixteen) SHALL run across the cluster's width, with the current engine speed beside it as a digital readout in whole rpm with tabular numerals and its unit. The bar is a guide across the whole rev range, not a precise shift light: the segments SHALL light from the left in proportion to rpm, from zero up to the car's shift point, every segment lit at or above it, so that shifting at that point fills the whole bar and gentle driving lights only the first ones. The leftmost segments SHALL light in the positive color, the middle ones in the warning color and the last ones in the critical color, over an unlit track. The shift point SHALL be, in order of preference: the highest `rpm` seen during the current session on the last frame before a full-throttle upshift (the gear rising by one from a forward gear with the throttle nearly fully open on that frame, whether or not the gearbox reports neutral for a few frames in between, as some sequential gearboxes do mid-shift), so it matches where the automatic gearbox, or the driver, actually shifts; else the highest `rpm` seen during the session on a frame with `engineLimiterOn` true; else the session's `maxRpm` (the top of the car's power curve), so the bar has a scale from the first frame even when the car is driven gently. The learned values SHALL be forgotten when a new session starts, since the car may have changed. With none of the three available, every segment SHALL stay unlit. While `engineLimiterOn` is true, and for one pulse after the last frame that reported it, every segment SHALL render in the redline color and pulse at no more than three cycles per second, to signal the driver to shift. The limiter state SHALL be read from every telemetry frame, not only from the throttled state, so a hit lasting a single frame still shows and a flag toggling on a held limiter keeps one steady pulse rather than flickering. Under `prefers-reduced-motion: reduce` the segments SHALL stay steadily lit in the redline color instead of pulsing.

**Gear.** The current gear SHALL be the largest numeral in the cluster, shown as "R", "N" or the forward gear number.

**Speed.** The exact current speed SHALL be shown as a digital readout in whole km/h with tabular numerals and its unit. Beneath it the cluster SHALL show the **speed delta**: the current speed minus the reference lap's recorded speed at the recorded sample nearest the car's current `normalizedPos`, as a signed whole number of km/h labelled as relative to the best lap. The reference lap SHALL be the live delta's reference. The speed delta SHALL render in the secondary text color, not in the gain/loss colors, because a speed difference at a single point (a later braking point, for example) is not by itself a gain or a loss. While no reference lap exists, or the reference has no sample near the current position, the speed delta SHALL show a neutral placeholder.

#### Scenario: Normal driving
- **WHEN** telemetry reports fourth gear and 142 km/h, and the reference lap was doing 138 km/h at the same track position
- **THEN** the cluster shows "4" as its largest numeral, "142" km/h, and a speed delta of "+4" km/h in the secondary text color

#### Scenario: Gentle driving in a street car
- **WHEN** the session's `maxRpm` is 7,000, nothing has been learned yet, and telemetry reports 2,500 rpm
- **THEN** about a third of the shift bar's segments are lit from the left, all in the positive color, and the rpm readout shows "2500"

#### Scenario: Idle
- **WHEN** the car idles at 850 rpm against a 7,000 rpm scale
- **THEN** at most the first segment is lit

#### Scenario: Shifting at the shift point fills the bar
- **WHEN** the automatic gearbox upshifts at full throttle at the same rpm in every gear
- **THEN** every shift-bar segment is lit on the last frame before each of those upshifts after the first

#### Scenario: What was learned outranks the power curve
- **WHEN** the session's `maxRpm` is 9,000, the limiter then fires at 8,500 rpm, and later the car upshifts at full throttle from 7,700 rpm
- **THEN** the bar fills at 9,000 rpm until the limiter fires, at 8,500 rpm until that upshift, and at 7,700 rpm from then on

#### Scenario: Upshift through neutral
- **WHEN** the car reports third gear at 7,100 rpm with the throttle fully open, then neutral for a few frames, then fourth gear
- **THEN** the shift point becomes 7,100 rpm

#### Scenario: A part-throttle upshift teaches nothing
- **WHEN** the driver short-shifts with the throttle half open
- **THEN** the learned shift point is unchanged

#### Scenario: Limit not learned yet
- **WHEN** the session carries no `maxRpm`, no full-throttle upshift has happened and no frame has yet reported `engineLimiterOn`
- **THEN** every shift-bar segment is unlit, whatever the rpm, and the rpm readout still shows the current rpm

#### Scenario: On the limiter
- **WHEN** `engineLimiterOn` is true
- **THEN** every shift-bar segment renders in the redline color and pulses at no more than three cycles per second

#### Scenario: One-frame limiter hit
- **WHEN** a single telemetry frame reports `engineLimiterOn` between frames that don't
- **THEN** the shift bar pulses in the redline color for about one pulse, then returns to its rpm segments

#### Scenario: Reduced motion on the limiter
- **WHEN** `engineLimiterOn` is true and the user prefers reduced motion
- **THEN** every segment is lit steadily in the redline color without pulsing

#### Scenario: New session, new car
- **WHEN** a new session starts after the shift point was learned in the previous one
- **THEN** the shift bar scales to the new session's `maxRpm`, or stays unlit without one, until a full-throttle upshift or the limiter in the new session

#### Scenario: No reference lap for the speed delta
- **WHEN** no valid complete lap has been recorded in the session
- **THEN** the speed readout shows the current speed and the speed delta shows a neutral placeholder

#### Scenario: No telemetry
- **WHEN** no telemetry frame has been received
- **THEN** the shift bar is unlit and the rpm, gear, speed and speed delta show placeholders, without errors

### Requirement: Live delta to best lap
The dashboard SHALL display a live delta (in seconds, signed, e.g. "−0.42" / "+1.03") comparing the current lap's elapsed time at the current `normalizedPos` with the reference lap's elapsed time at the same position. The reference SHALL be the session's fastest valid complete recorded lap — the same lap the analysis panel and the track map's ghost use — so the delta agrees with the Best-lap tile whenever that tile's lap was recorded, and neither an invalidated lap nor a pit lap SHALL ever become the delta reference, however fast. A just-completed lap SHALL qualify only once the lap log has recorded its status, so a lap later found not valid never drives the delta, even for a frame. When the session restarts and its recordings are discarded, the reference SHALL be discarded with them. Negative (faster) deltas SHALL render in a distinct positive color and positive (slower) deltas in a warning color. While no reference exists, the delta SHALL show a neutral placeholder.

#### Scenario: Faster than best lap
- **WHEN** the current lap is 0.42s ahead of the reference lap at the same track position
- **THEN** the delta reads "−0.42" in the faster color

#### Scenario: Delta at the line agrees with the Best-lap tile
- **WHEN** the session's best recorded lap is 1:36.200, the driver went faster in an earlier session, and the driver now finishes a lap in 1:36.700
- **THEN** the delta reads about "+0.50" as the car reaches the line

#### Scenario: First lap of the session
- **WHEN** no complete lap has been recorded yet in the session
- **THEN** the delta area shows a neutral placeholder (e.g., "––.––") instead of a number

#### Scenario: New best lap completed
- **WHEN** a valid lap completes with a time lower than the current reference
- **THEN** that lap's recording becomes the reference for subsequent deltas

#### Scenario: Only lap so far is not valid
- **WHEN** the only complete lap of the session was marked invalid (a cut) or recorded as a pit lap (the out-lap)
- **THEN** the delta shows the neutral placeholder, matching the Best-lap tile

#### Scenario: Invalid lap faster than the reference
- **WHEN** an invalidated lap completes faster than the current reference
- **THEN** the reference stays on the faster valid lap

#### Scenario: Session restart
- **WHEN** the session restarts after a valid lap was set
- **THEN** the delta shows the neutral placeholder until a valid complete lap is recorded after the restart

#### Scenario: Crossing the line on an invalid lap
- **WHEN** an invalid lap completes and its validity has not yet been recorded in the lap log
- **THEN** the delta keeps its previous reference (or placeholder) throughout, never showing a delta against that lap
