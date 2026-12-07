## ADDED Requirements

### Requirement: Cluster is a compact strip
On the desktop layout (at and above the large breakpoint), the instrument cluster SHALL be laid out as two stacked parts and nothing else: the shift bar with its rpm readout across its full width, and beneath it a single readout row holding, from left to right, the gear, the speed readout with its speed delta, the ABS/TC/PIT telltale row and the THR/BRK pedal lamps. The cluster's content (inside the card's padding) SHALL be no taller than 8rem, and its height SHALL NOT depend on the viewport height, so the height it frees goes to the G-force card, the sidebar's only flexible element.

#### Scenario: Desktop cluster
- **WHEN** the dashboard renders with a session active at 1920×1080
- **THEN** the cluster shows the shift bar above one readout row, and its content is no taller than 8rem

#### Scenario: Laptop cluster
- **WHEN** the dashboard renders with a session active at 1366×650
- **THEN** the cluster has the same height as at 1920×1080, with its readout row on a single line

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

### Requirement: Status lights for driving aids and pit
The dashboard SHALL show status lights for ABS, TC, and PIT as a single row of telltales in the instrument cluster's readout row, between the speed readout and the pedal lamps. ABS and TC lights SHALL appear dim/idle when the aid is enabled but inactive, brightly lit when the aid is actively intervening (`absInAction` / `tcInAction`), and off/muted when disabled. The PIT light SHALL be lit while `inPit` is true. An unlit telltale (idle, off or muted) SHALL render as its label alone, with no filled background: the idle state in the secondary text colour, the off/muted state in the muted text colour at reduced opacity. Only a lit telltale SHALL render with a filled background (warning colour for ABS and TC, accent colour for PIT).

#### Scenario: TC intervenes on corner exit
- **WHEN** `tcEnabled` is true and `tcInAction` becomes true
- **THEN** the TC light switches from its idle state to brightly lit for the duration of the intervention

#### Scenario: Driving aids disabled
- **WHEN** `absEnabled` is false
- **THEN** the ABS light renders in its off/muted state

#### Scenario: Unlit telltales carry no fill
- **WHEN** ABS and TC are enabled but not intervening and the car is not in the pit lane
- **THEN** ABS, TC and PIT render as text labels in one row with no filled background

#### Scenario: Entering the pit lane
- **WHEN** `inPit` becomes true
- **THEN** the PIT telltale renders filled in the accent colour

### Requirement: Pedal input lights
The dashboard SHALL show throttle and brake as two level lamps at the end of the instrument cluster's readout row, right of the ABS/TC/PIT telltale row, shaped as thin vertical lamps standing side by side: throttle on the left, brake on the right. Each lamp SHALL carry a small visible label ("THR" and "BRK") and SHALL be at least 48 CSS px tall. Each lamp SHALL fill from its bottom in proportion to its input (`gas` for THR, `brake` for BRK), from empty at 0 to its full height at 1, with the input clamped to that range, and SHALL render empty while the input is at or below a small dead zone (5%); the fill SHALL use the positive color for THR and the critical color for BRK (the driving-line convention) over the lamp's unlit track. The fill SHALL follow the input without an animated transition, SHALL show no percentage, and SHALL update with the throttled telemetry state.

#### Scenario: Flat out
- **WHEN** telemetry reports `gas` 1.0 and `brake` 0
- **THEN** THR is filled over its full height in the positive color and BRK is empty

#### Scenario: Trail braking
- **WHEN** telemetry reports `brake` 0.6 and `gas` 0.15
- **THEN** BRK is filled to 60% of its height in the critical color and THR to 15% of its height

#### Scenario: Partial throttle fills part of the lamp
- **WHEN** telemetry reports `gas` 0.3
- **THEN** the THR lamp is filled from its bottom to 30% of its height, not over its full height

#### Scenario: Resting a foot on the pedal
- **WHEN** telemetry reports `gas` 0.02 and `brake` 0.03
- **THEN** both lamps stay empty

#### Scenario: Lamps stand together after the telltales
- **WHEN** the cluster renders with a session active
- **THEN** THR and BRK stand side by side at the end of the readout row, right of the ABS/TC/PIT row, THR on the left, with no car glyph between them

#### Scenario: No telemetry
- **WHEN** no telemetry frame has been received
- **THEN** both lamps render empty, without errors

### Requirement: Motorsport visual restyle
The dashboard layout SHALL be reorganized into a dense, race-engineering style: instrument cluster and lap timing prominent, track map dominant, G-meter and steering as supporting panels, using the existing dark theme tokens with tabular numerals for all timing and numeric readouts. The pre-session waiting screen behavior SHALL remain unchanged.

On the desktop layout (at and above the large breakpoint) the sidebar SHALL be arranged, top to bottom, as: the instrument cluster, laid out as the compact strip defined by the "Cluster is a compact strip" requirement; the lap-timing block, led by the live sector-delta strip with the lap-timing tiles beneath it; and a single supporting card holding the G-force meter, with the wheel-slip car glyph drawn behind it, and the steering indicator as a single full-width row along its bottom. The supporting card SHALL be the sidebar's only element whose height follows the available space — it fills what the fixed-height elements leave, and the meter resizes with it — so the sidebar never needs to scroll. When that leftover height is too small for a legible meter (a card slot below about 160 px), the G-force meter SHALL hide rather than render collapsed rings, and the card SHALL show the steering row alone, led by the compact car glyph, vertically centred. The G-force meter SHALL stay square (a circle of rings, never an ellipse) at every card size. Below the large breakpoint the dashboard SHALL follow the phone layout defined by the "Phone layout keeps the cluster and track map on the first screen" requirement.

#### Scenario: Session active
- **WHEN** a session is connected and telemetry is flowing on a viewport at or above the large breakpoint
- **THEN** the dashboard shows the cluster with its shift bar and rpm readout, gear and speed readouts, status and pedal lights, the live sector-delta strip, the lap times with delta, the wheel-slip car glyph, the steering indicator, the G-meter, and the gradient track map in a single non-scrolling viewport

#### Scenario: Desktop and laptop viewports fit without scrolling
- **WHEN** the dashboard renders with a session active at any viewport from 1366×650 up to 1920×1080 CSS pixels
- **THEN** the sidebar's content height does not exceed its visible height — no sidebar scrollbar appears, the steering indicator and one copy of the car glyph are visible, and the G-force meter is either fully visible and circular or hidden entirely

#### Scenario: Supporting card absorbs the leftover height
- **WHEN** the viewport height changes between those sizes
- **THEN** only the G-force card changes height; the cluster, the sector strip and the timing tiles keep their size, and the G-force meter remains circular

#### Scenario: Too little height for a legible G-force meter
- **WHEN** the viewport is short enough that the sidebar leaves the supporting card less than about 160 px
- **THEN** the card shows only the steering row, led by the compact car glyph — no collapsed rings — and the G-force meter, with the full-size glyph behind it, reappears above it as soon as the viewport is tall enough

#### Scenario: Waiting for the sim
- **WHEN** no session is active
- **THEN** the existing waiting screen is shown as before

### Requirement: Phone layout keeps the cluster and track map on the first screen
Below the large breakpoint the dashboard SHALL render as a single column that scrolls as one page, ordered top to bottom: the instrument cluster, the track map, the lap-timing block (the live sector-delta strip and the lap-timing tiles), the supporting G-force/steering card, and the lap analysis. No dashboard card SHALL scroll inside its own box in this layout; the page scroll is the only scroll.

The first screen — the visible viewport height left under the session header — SHALL be a fold split by height one third to the instrument cluster and two thirds to the track map. The cluster SHALL be rendered in full (shift bar and rpm readout, gear, speed readout and speed delta, status lights and pedal lamps, none clipped) by scaling its contents down uniformly to fit its third, keeping their proportions and the gear's place as the cluster's largest numeral; it SHALL never scale up beyond its desktop size. The fold SHALL be sized against the small (browser-chrome-visible) viewport height, so the map's bottom edge stays on screen while a mobile browser's toolbars are showing. When the viewport is too short for a usable fold (below about 384 px of fold height, for example a phone in landscape), the fold SHALL keep that minimum height and the page scrolls to reach the rest.

The lap-timing block, the supporting card and the lap analysis SHALL follow below the fold at their natural heights, each fully reachable by scrolling the page. The supporting card's G-force meter SHALL stay square in this layout, with the wheel-slip car glyph behind it. The desktop layout at and above the large breakpoint SHALL be unaffected by this requirement.

#### Scenario: iPhone SE shows speed and position at once
- **WHEN** the dashboard renders with a session active at 375×667 CSS pixels, and again at 375×553 (the same phone with the browser's toolbars showing)
- **THEN** the whole instrument cluster and the whole track map card are visible without scrolling, the cluster has no internal scrollbar, and the track map card is about twice as tall as the cluster card

#### Scenario: Scrolling reveals the rest of the dashboard
- **WHEN** the user scrolls the page down from the first screen on a phone-width viewport
- **THEN** the live sector-delta strip and lap-timing tiles, the G-force/steering card with the car glyph and the lap analysis appear below the track map in that order, and the page scroll reaches the bottom of the lap analysis

#### Scenario: Short landscape viewport degrades to scrolling
- **WHEN** the dashboard renders at a phone landscape viewport such as 667×375
- **THEN** the fold keeps its minimum height with the same one-third/two-thirds split, nothing is clipped, and the content past the viewport is reached by scrolling the page

#### Scenario: Track-map gestures stay on the map
- **WHEN** a touch user pinches or pans on the track map in the phone layout
- **THEN** the map zooms or pans as before and the page does not scroll; a swipe that starts on the cluster, the header, or a below-fold card scrolls the page

#### Scenario: Desktop unaffected by the phone layout
- **WHEN** the dashboard renders at or above the large breakpoint
- **THEN** the two-column layout and the no-scroll sidebar fit of the Motorsport visual restyle requirement apply, with no phone-layout fold or page scroll

### Requirement: Hover-revealed tyre detail overlay on the instrument cluster
Hovering the instrument cluster SHALL fade in an overlay showing per-wheel tyre data in car layout (front-left / front-right on top, rear-left / rear-right below): tyre slip and wheel load (kN) from the telemetry frame's `tyreSlip` and `wheelLoad` arrays (ordered FL, FR, RL, RR). Slip values SHALL be color-graded from normal through warning to critical as slip magnitude rises, with the warning grade starting at the wheel-slip lamps' slip-on threshold, so the overlay and the lamps never disagree about which wheel is slipping. The overlay SHALL fit inside the cluster card, title and all four wheels, without clipping at every viewport the dashboard supports. The overlay SHALL not intercept pointer events (informational only), SHALL update live while visible, and SHALL disappear when the pointer leaves the cluster. The readouts and shift bar beneath SHALL keep updating while the overlay is shown.

#### Scenario: Overlay appears on hover
- **WHEN** the pointer moves over the instrument cluster
- **THEN** the per-wheel overlay fades in showing four tiles in FL/FR/RL/RR car layout with live slip and load values

#### Scenario: Overlay fits the compact cluster
- **WHEN** the overlay is shown on the desktop layout at 1366×650 and at 1920×1080
- **THEN** its title and all four wheels' slip and load values are fully visible inside the cluster card

#### Scenario: High slip highlighted
- **WHEN** a wheel's slip magnitude is high (e.g. wheelspin or lock-up) while the overlay is visible
- **THEN** that wheel's slip value renders in the warning/critical grading

#### Scenario: Overlay agrees with the lamps
- **WHEN** a wheel's slip crosses the slip-on threshold while the overlay is visible
- **THEN** that wheel's slip value enters the warning grade at the same moment its lamp lights

#### Scenario: Pointer leaves
- **WHEN** the pointer leaves the cluster
- **THEN** the overlay fades out and the readouts remain unchanged

## REMOVED Requirements

### Requirement: Cluster height follows the speedometer
**Reason**: There is no speedometer any more; the cluster's height is now fixed by its own compact layout rather than by a dial.
**Migration**: The "Cluster is a compact strip" requirement caps the cluster's content height and keeps it independent of the viewport.
