# racer-dashboard

## Purpose

Live race-engineering dashboard for an active Assetto Corsa session: instrument cluster, driving-aid status lights, lap timing with live delta, throttle/brake pedal lights, G-force meter, and steering indicator, arranged in a dense motorsport-style layout around the track map.

## Requirements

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

### Requirement: Wheel slip lamps
The dashboard SHALL show wheel slip on a single top-down car glyph: a chassis outline with four tyres in car layout (front-left and front-right at the top, rear-left and rear-right below), drawn as inline vector graphics using the gauges' outline and idle colours. The glyph SHALL sit in the supporting G-force card, behind the G-force meter's rings, path and dot, centred on the meter's zero-G point with its nose up, and scaled with the meter so that on the meter's starting scale (1G and 2G rings) every tyre's centre sits inside the 1G ring and the front axle sits about 0.7G above the centre. Because the meter's dot moves toward the side carrying the load, the dot then lies over the tyres taking it. While the G-force meter is hidden for lack of height, a compact copy of the glyph SHALL sit at the start of the steering row instead, sized to the row's available height; exactly one copy SHALL be visible at any card size. The tyres SHALL carry no FL/FR/RL/RR text labels; a tyre's position on the glyph identifies its wheel. A tyre SHALL light in the warning color while its wheel's `tyreSlip` value is above the slip-on threshold, and SHALL go dark again only once that value falls below a lower slip-off threshold. The gap between the two thresholds stops a wheel hovering at the limit from flickering at the telemetry state rate. The slip-on threshold SHALL sit just past the tyre's grip peak (normalised slip ~1). A lit tyre whose slip is at or above the tyre overlay's critical threshold SHALL render in the critical color instead of the warning color. A lit tyre's fill SHALL replace its load shading. Before any telemetry frame has been received, all four tyres SHALL render in a muted state. The glyph SHALL update with the throttled telemetry state, SHALL NOT draw into the G-force meter's canvas, and SHALL NOT add a canvas or a repaint input.

#### Scenario: Glyph behind the meter
- **WHEN** the G-force meter is visible
- **THEN** the car glyph is drawn beneath its rings and dot, centred on the meter's centre with its nose toward the top, and the meter remains circular

#### Scenario: Braking dot over the front tyres
- **WHEN** the car brakes in a straight line at about 0.7G on the meter's starting scale
- **THEN** the dot sits above the centre, level with the glyph's front axle

#### Scenario: Short card keeps the slip warning
- **WHEN** the supporting card is too short for the G-force meter and a rear wheel's slip rises above the slip-on threshold
- **THEN** the compact car glyph at the start of the steering row shows that rear tyre lit

#### Scenario: Rear wheelspin
- **WHEN** telemetry reports rear-left and rear-right slip above the slip-on threshold and fronts below it
- **THEN** the two rear tyres of the car glyph are lit and the two front tyres are dark

#### Scenario: Front lock-up under braking
- **WHEN** telemetry reports front-left slip above the slip-on threshold while braking
- **THEN** the front-left tyre is lit and the others are dark

#### Scenario: Severe slide
- **WHEN** a wheel's slip reaches the overlay's critical threshold
- **THEN** that tyre renders in the critical color, and the overlay shows the same wheel's slip in its critical grade

#### Scenario: Slip hovering at the limit
- **WHEN** a lit wheel's slip dips below the slip-on threshold but stays above the slip-off threshold
- **THEN** its tyre stays lit

#### Scenario: Cornering at the limit without sliding
- **WHEN** every wheel's slip stays below the slip-on threshold through a corner taken at the grip limit
- **THEN** all four tyres stay dark

#### Scenario: No telemetry
- **WHEN** no telemetry frame has been received
- **THEN** all four tyres render in the muted state, without errors

### Requirement: G-force meter
The dashboard SHALL show a G-force meter plotting lateral (`accGHorizontal`) versus longitudinal (`accGFrontal`) acceleration as a dot inside concentric reference rings (at least 1G and 2G), with the dot's recent path faintly visible. The meter SHALL plot each sample's lateral and longitudinal G after smoothing them with an exponential moving average of about 50 ms, so single-frame kerb and bump spikes neither jerk the dot nor widen the ring scale, while sustained loads read within ~0.15G of the car's real acceleration. The dot SHALL show the load the driver feels: toward the outside of a corner, upward under braking and downward under acceleration. The meter's scale SHALL start with 1G and 2G rings and an outer edge 0.5G beyond the outermost ring. Each time the combined acceleration exceeds that edge, the meter SHALL add the next whole-G ring and move the edge out by 1G, up to a 5G outermost ring, so a crash spike cannot balloon the scale. The scale SHALL NOT shrink back while the dashboard stays mounted, so the rings never jump during a session.

#### Scenario: Hard cornering
- **WHEN** the car corners with sustained lateral acceleration of ~1.5G
- **THEN** the dot sits between the 1G and 2G rings on the side away from the corner (right of centre in a left-hander)

#### Scenario: High-downforce car exceeds the default scale
- **WHEN** the combined acceleration first exceeds 2.5G
- **THEN** a 3G ring appears, the edge moves to 3.5G, and the scale stays widened for the rest of the session even after the car slows down

#### Scenario: Car keeps pulling harder
- **WHEN** the combined acceleration later exceeds 3.5G
- **THEN** a 4G ring appears and the edge moves to 4.5G

#### Scenario: Crash spike
- **WHEN** a wall hit produces a single 12G sample
- **THEN** the scale grows no further than a 5G outermost ring (edge at 5.5G) and the dot clamps to the edge

#### Scenario: Road car never exceeds 2.5G
- **WHEN** the combined acceleration stays at or below 2.5G for the whole session
- **THEN** the meter keeps only the 1G and 2G rings, exactly as before

#### Scenario: Braking
- **WHEN** the car brakes in a straight line at ~3G
- **THEN** the dot sits about 3G above the centre

#### Scenario: Kerb strike
- **WHEN** a single telemetry frame reads 1.5G more than the frames around it
- **THEN** the dot moves roughly half as far as that frame's spike and settles back within about 100 ms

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

### Requirement: Steering indicator
The dashboard SHALL show the current steering input as a horizontal indicator centered at zero, deflecting left/right proportionally to `steerAngle`.

#### Scenario: Left turn
- **WHEN** `steerAngle` is negative (left)
- **THEN** the indicator deflects to the left proportionally

### Requirement: Motorsport visual restyle
The dashboard layout SHALL be reorganized into a dense, race-engineering style: instrument cluster and lap timing prominent, track map dominant, G-meter and steering as supporting panels, using the existing dark theme tokens with tabular numerals for all timing and numeric readouts. Before a session, the live build SHALL show its waiting message, or the day's lap history when there is one (see `saved-lap-review`).

On the desktop layout (at and above the large breakpoint) the sidebar SHALL be arranged, top to bottom, as: the instrument cluster, laid out as the compact strip defined by the "Cluster is a compact strip" requirement; the lap-timing block, led by the live sector-delta strip with the lap-timing tiles beneath it; the last-corner card, at a fixed height; and a single supporting card holding the G-force meter, with the wheel-slip car glyph drawn behind it, and the steering indicator as a single full-width row along its bottom. The supporting card SHALL be the sidebar's only element whose height follows the available space — it fills what the fixed-height elements leave, and the meter resizes with it — so the sidebar never needs to scroll. When that leftover height is too small for a legible meter (a card slot below about 160 px), the G-force meter SHALL hide rather than render collapsed rings, and the card SHALL show the steering row alone, led by the compact car glyph, vertically centred. The G-force meter SHALL stay square (a circle of rings, never an ellipse) at every card size. Below the large breakpoint the dashboard SHALL follow the phone layout defined by the "Phone layout keeps the cluster and track map on the first screen" requirement.

#### Scenario: Session active
- **WHEN** a session is connected and telemetry is flowing on a viewport at or above the large breakpoint
- **THEN** the dashboard shows the cluster with its shift bar and rpm readout, gear and speed readouts, status and pedal lights, the live sector-delta strip, the lap times with delta, the last-corner card, the wheel-slip car glyph, the steering indicator, the G-meter, and the gradient track map in a single non-scrolling viewport

#### Scenario: Desktop and laptop viewports fit without scrolling
- **WHEN** the dashboard renders with a session active at any viewport from 1366×650 up to 1920×1080 CSS pixels
- **THEN** the sidebar's content height does not exceed its visible height — no sidebar scrollbar appears, the last-corner card, the steering indicator and one copy of the car glyph are visible, and the G-force meter is either fully visible and circular or hidden entirely

#### Scenario: Supporting card absorbs the leftover height
- **WHEN** the viewport height changes between those sizes
- **THEN** only the G-force card changes height; the cluster, the sector strip, the timing tiles and the last-corner card keep their size, and the G-force meter remains circular

#### Scenario: Too little height for a legible G-force meter
- **WHEN** the viewport is short enough that the sidebar leaves the supporting card less than about 160 px
- **THEN** the card shows only the steering row, led by the compact car glyph — no collapsed rings — and the G-force meter, with the full-size glyph behind it, reappears above it as soon as the viewport is tall enough

#### Scenario: Waiting for the sim
- **WHEN** no session is active
- **THEN** the live build shows the waiting message, or the day's lap history with the waiting status above it when saved laps exist

### Requirement: Phone layout keeps the cluster and track map on the first screen
Below the large breakpoint the dashboard SHALL render as a single column that scrolls as one page, ordered top to bottom: the instrument cluster, the track map, the lap-timing block (the live sector-delta strip and the lap-timing tiles), the last-corner card, the supporting G-force/steering card, and the lap analysis. No dashboard card SHALL scroll inside its own box in this layout; the page scroll is the only scroll.

The first screen — the visible viewport height left under the session header — SHALL be a fold split by height one third to the instrument cluster and two thirds to the track map. The cluster SHALL be rendered in full (shift bar and rpm readout, gear, speed readout and speed delta, status lights and pedal lamps, none clipped) by scaling its contents down uniformly to fit its third, keeping their proportions and the gear's place as the cluster's largest numeral; it SHALL never scale up beyond its desktop size. The fold SHALL be sized against the small (browser-chrome-visible) viewport height, so the map's bottom edge stays on screen while a mobile browser's toolbars are showing. When the viewport is too short for a usable fold (below about 384 px of fold height, for example a phone in landscape), the fold SHALL keep that minimum height and the page scrolls to reach the rest.

The lap-timing block, the last-corner card, the supporting card and the lap analysis SHALL follow below the fold at their natural heights, each fully reachable by scrolling the page. The supporting card's G-force meter SHALL stay square in this layout, with the wheel-slip car glyph behind it. The desktop layout at and above the large breakpoint SHALL be unaffected by this requirement.

#### Scenario: iPhone SE shows speed and position at once
- **WHEN** the dashboard renders with a session active at 375×667 CSS pixels, and again at 375×553 (the same phone with the browser's toolbars showing)
- **THEN** the whole instrument cluster and the whole track map card are visible without scrolling, the cluster has no internal scrollbar, and the track map card is about twice as tall as the cluster card

#### Scenario: Scrolling reveals the rest of the dashboard
- **WHEN** the user scrolls the page down from the first screen on a phone-width viewport
- **THEN** the live sector-delta strip and lap-timing tiles, the last-corner card, the G-force/steering card with the car glyph and the lap analysis appear below the track map in that order, and the page scroll reaches the bottom of the lap analysis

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

### Requirement: Information reveals are focus-safe
While a session is running in a live build, any dashboard interaction that reveals additional information SHALL be driven exclusively by pointer hover or wheel scroll — never by click, keyboard input, or window focus — so the reveal works while Assetto Corsa holds input focus and clicking the browser would steal control inputs from the game.

Before a session, the live build's saved-lap history has no game to protect and SHALL be driven by click (see `saved-lap-review`). A demo-replay build has no live session and no game to protect (see `demo-replay`), and SHALL instead drive its controls by click. Even there, no information SHALL be reachable only through a keyboard shortcut or a focused element.

#### Scenario: Reveal while the game has focus
- **WHEN** the browser window is unfocused in a live build and the pointer hovers a reveal trigger (Last-lap or Best-lap tile, instrument cluster, track-map lap line)
- **THEN** the associated information appears without requiring a click or focusing the window

#### Scenario: No click-gated information
- **WHEN** reviewing a live build's interactive surfaces while a session is running
- **THEN** no information is reachable only through a click, keyboard shortcut, or focused element

#### Scenario: No keyboard-gated information in either mode
- **WHEN** reviewing a demo build's interactive surfaces
- **THEN** every reveal is reachable by pointer alone, with no keyboard shortcut or focused element required

### Requirement: The active interaction mode is named in the header
The session header SHALL display the interaction model in force as a labeled indicator, reading "Click mode" when controls activate on click and "Hover mode" when they activate on hover or dwell. The indicator SHALL be present in every build, not only the exceptional one, because in hover mode it is the only thing distinguishing "clicks do nothing by design" from a broken page. It SHALL carry an explanation of the mode reachable without interaction beyond hover.

#### Scenario: Live session
- **WHEN** a session is running in a live build
- **THEN** the header shows "Hover mode" alongside the connection badge

#### Scenario: No session
- **WHEN** a live build has no session
- **THEN** the header shows "Click mode", and it changes to "Hover mode" as soon as a session starts

#### Scenario: Click-mode build
- **WHEN** the dashboard is a demo-replay build
- **THEN** the header shows "Click mode" alongside the demo badge

### Requirement: Tyre load shading
Each tyre of the car glyph that is not lit for slip SHALL be filled in the primary text colour, not the accent colour that the G-force meter's dot and trail use over the car, at an intensity proportional to its wheel's share of the four wheels' total `wheelLoad`: a quarter share (an evenly loaded car) at mid intensity, half of the total or more at full intensity, and an unloaded wheel at a faint floor that keeps the tyre visible. The share SHALL be taken against the same frame's total, so downforce raising every wheel's load does not brighten the whole car, and the car's static weight distribution shows as it is. When the total load is not positive (no load data, or every wheel in the air) every tyre SHALL render at the quarter-share intensity. Intensity changes SHALL ease over about 100 ms, so a single-frame kerb spike does not flash a tyre. The shading SHALL update with the throttled telemetry state and SHALL NOT add a canvas or a repaint input. Before any telemetry frame has been received, the tyres SHALL keep the muted state of the Wheel slip lamps requirement.

#### Scenario: Braking loads the front tyres
- **WHEN** the car brakes in a straight line and the front wheels carry more of the total load than the rears
- **THEN** both front tyres render brighter than both rear tyres

#### Scenario: Throttle loads the rear tyres
- **WHEN** the driver accelerates out of a corner and the rear wheels carry more of the total load than the fronts
- **THEN** both rear tyres render brighter than both front tyres

#### Scenario: Corner loads the outside tyres
- **WHEN** the car takes a right-hand corner and the left wheels carry more of the total load than the right
- **THEN** both left tyres render brighter than both right tyres, on the same side as the G-force meter's dot

#### Scenario: Wheel lifted on a kerb
- **WHEN** one wheel's load falls to zero while the others carry the car
- **THEN** that tyre renders at the faint floor intensity, still visible

#### Scenario: Downforce does not brighten the car
- **WHEN** speed rises and every wheel's load grows in the same proportion
- **THEN** every tyre keeps its intensity

#### Scenario: Slip overrides the shading
- **WHEN** a heavily loaded wheel's slip rises above the slip-on threshold
- **THEN** that tyre renders in the warning colour, not the load shading

#### Scenario: No load data
- **WHEN** telemetry frames arrive with every `wheelLoad` value at zero
- **THEN** all four tyres render at the quarter-share intensity, without errors

### Requirement: Cluster is a compact strip
On the desktop layout (at and above the large breakpoint), the instrument cluster SHALL be laid out as two stacked parts and nothing else: the shift bar with its rpm readout across its full width, and beneath it a single readout row holding, from left to right, the gear, the speed readout with its speed delta, the ABS/TC/PIT telltale row and the THR/BRK pedal lamps. The cluster's content (inside the card's padding) SHALL be no taller than 8rem, and its height SHALL NOT depend on the viewport height, so the height it frees goes to the G-force card, the sidebar's only flexible element.

#### Scenario: Desktop cluster
- **WHEN** the dashboard renders with a session active at 1920×1080
- **THEN** the cluster shows the shift bar above one readout row, and its content is no taller than 8rem

#### Scenario: Laptop cluster
- **WHEN** the dashboard renders with a session active at 1366×650
- **THEN** the cluster has the same height as at 1920×1080, with its readout row on a single line

### Requirement: The header names the game

The session header SHALL carry, centred across its width and as its most prominent text, the line "Telemetry for Assetto Corsa": "Assetto Corsa" set larger and heavier than the track title and in the two tones of the game's own logo ("Assetto" in white, "Corsa" in the logo's red), with "Telemetry for" as a small line above it, so a visitor sees at a glance that the page is a telemetry tool made for that game. It SHALL appear in every state: before a session, during one, and in demo builds. The track title, with its layout config and the car · driver line, SHALL appear beside it only while a session is active; before a session the game line stands alone, with no placeholder title. The game SHALL be named in text only, with no logo or game artwork.

#### Scenario: Live session

- **WHEN** a session is active on Imola at 1920×1080
- **THEN** "Telemetry for Assetto Corsa" is centred in the header, larger than the "Imola" title on its left, with "Corsa" in red

#### Scenario: Before a session

- **WHEN** the dashboard is waiting for the game or the bridge
- **THEN** the header shows "Telemetry for Assetto Corsa" centred, and no track title
