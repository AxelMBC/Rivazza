## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: Pedal input lights
The dashboard SHALL show throttle and brake as two level lamps in the instrument cluster's status-light group, shaped as thin vertical lamps standing side by side and centred beneath the ABS/TC/PIT telltale row: throttle on the left, brake on the right. Each lamp SHALL carry a small visible label ("THR" and "BRK") and SHALL be at least 48 CSS px tall. Each lamp SHALL fill from its bottom in proportion to its input (`gas` for THR, `brake` for BRK), from empty at 0 to its full height at 1, with the input clamped to that range, and SHALL render empty while the input is at or below a small dead zone (5%); the fill SHALL use the positive color for THR and the critical color for BRK (the driving-line convention) over the lamp's unlit track. The fill SHALL follow the input without an animated transition, SHALL show no percentage, and SHALL update with the throttled telemetry state.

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

#### Scenario: Lamps stand together under the telltales
- **WHEN** the cluster renders with a session active
- **THEN** THR and BRK stand side by side beneath the ABS/TC/PIT row, THR on the left, with no car glyph between them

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

### Requirement: Cluster height follows the speedometer
On the desktop layout (at and above the large breakpoint), the instrument cluster's right-hand column (the tachometer plus the status-light group: the telltale row and the pedal lamps) SHALL be no taller than the speedometer beside it, so the speedometer's size sets the cluster's height and the status lights never push the sidebar's lower cards down.

#### Scenario: Desktop cluster
- **WHEN** the dashboard renders with a session active at 1920×1080
- **THEN** the right-hand column's height does not exceed the speedometer's rendered height

#### Scenario: Laptop cluster
- **WHEN** the dashboard renders with a session active at 1366×650
- **THEN** the right-hand column's height does not exceed the speedometer's rendered height

### Requirement: Motorsport visual restyle
The dashboard layout SHALL be reorganized into a dense, race-engineering style: instrument cluster and lap timing prominent, track map dominant, G-meter and steering as supporting panels, using the existing dark theme tokens with tabular numerals for all timing and numeric readouts. The pre-session waiting screen behavior SHALL remain unchanged.

On the desktop layout (at and above the large breakpoint) the sidebar SHALL be arranged, top to bottom, as: the instrument cluster, with the speedometer on the left and, in a column to its right, the tachometer on top and the status lights (including the pedal lights) beneath it; the lap-timing tiles; and a single supporting card holding the G-force meter, with the wheel-slip car glyph drawn behind it, and the steering indicator as a single full-width row along its bottom. The supporting card SHALL be the sidebar's only element whose height follows the available space — it fills what the fixed-height elements leave, and the meter resizes with it — so the sidebar never needs to scroll. When that leftover height is too small for a legible meter (a card slot below about 160 px), the G-force meter SHALL hide rather than render collapsed rings, and the card SHALL show the steering row alone, led by the compact car glyph, vertically centred. The G-force meter SHALL stay square (a circle of rings, never an ellipse) at every card size. Below the large breakpoint the dashboard SHALL follow the phone layout defined by the "Phone layout keeps the cluster and track map on the first screen" requirement.

#### Scenario: Session active
- **WHEN** a session is connected and telemetry is flowing on a viewport at or above the large breakpoint
- **THEN** the dashboard shows cluster, status and pedal lights, the wheel-slip car glyph, steering indicator, lap times with delta, G-meter, and the gradient track map in a single non-scrolling viewport

#### Scenario: Desktop and laptop viewports fit without scrolling
- **WHEN** the dashboard renders with a session active at any viewport from 1366×650 up to 1920×1080 CSS pixels
- **THEN** the sidebar's content height does not exceed its visible height — no sidebar scrollbar appears, the steering indicator and one copy of the car glyph are visible, and the G-force meter is either fully visible and circular or hidden entirely

#### Scenario: Supporting card absorbs the leftover height
- **WHEN** the viewport height changes between those sizes
- **THEN** only the G-force card changes height; the cluster and timing tiles keep their size, and the G-force meter remains circular

#### Scenario: Too little height for a legible G-force meter
- **WHEN** the dashboard renders at 1366×650, where the sidebar leaves the supporting card less than about 160 px
- **THEN** the card shows only the steering row, led by the compact car glyph — no collapsed rings — and the G-force meter, with the full-size glyph behind it, reappears above it as soon as the viewport is tall enough

#### Scenario: Waiting for the sim
- **WHEN** no session is active
- **THEN** the existing waiting screen is shown as before

### Requirement: Phone layout keeps the cluster and track map on the first screen
Below the large breakpoint the dashboard SHALL render as a single column that scrolls as one page, ordered top to bottom: the instrument cluster, the track map, the lap-timing tiles, the supporting G-force/steering card, and the lap analysis. No dashboard card SHALL scroll inside its own box in this layout; the page scroll is the only scroll.

The first screen — the visible viewport height left under the session header — SHALL be a fold split by height one third to the instrument cluster and two thirds to the track map. The cluster SHALL be rendered in full (speedometer, tachometer, status lights and pedal lamps, none clipped) by scaling its contents down uniformly to fit its third, keeping their proportions and the speedometer's dominance over the tachometer; it SHALL never scale up beyond its desktop size. The fold SHALL be sized against the small (browser-chrome-visible) viewport height, so the map's bottom edge stays on screen while a mobile browser's toolbars are showing. When the viewport is too short for a usable fold (below about 384 px of fold height, for example a phone in landscape), the fold SHALL keep that minimum height and the page scrolls to reach the rest.

The lap-timing tiles, the supporting card and the lap analysis SHALL follow below the fold at their natural heights, each fully reachable by scrolling the page. The supporting card's G-force meter SHALL stay square in this layout, with the wheel-slip car glyph behind it. The desktop layout at and above the large breakpoint SHALL be unaffected by this requirement.

#### Scenario: iPhone SE shows speed and position at once
- **WHEN** the dashboard renders with a session active at 375×667 CSS pixels, and again at 375×553 (the same phone with the browser's toolbars showing)
- **THEN** the whole instrument cluster and the whole track map card are visible without scrolling, the cluster has no internal scrollbar, and the track map card is about twice as tall as the cluster card

#### Scenario: Scrolling reveals the rest of the dashboard
- **WHEN** the user scrolls the page down from the first screen on a phone-width viewport
- **THEN** the lap-timing tiles, the G-force/steering card with the car glyph and the lap analysis appear below the track map in that order, and the page scroll reaches the bottom of the lap analysis

#### Scenario: Short landscape viewport degrades to scrolling
- **WHEN** the dashboard renders at a phone landscape viewport such as 667×375
- **THEN** the fold keeps its minimum height with the same one-third/two-thirds split, nothing is clipped, and the content past the viewport is reached by scrolling the page

#### Scenario: Track-map gestures stay on the map
- **WHEN** a touch user pinches or pans on the track map in the phone layout
- **THEN** the map zooms or pans as before and the page does not scroll; a swipe that starts on the cluster, the header, or a below-fold card scrolls the page

#### Scenario: Desktop unaffected by the phone layout
- **WHEN** the dashboard renders at or above the large breakpoint
- **THEN** the two-column layout and the no-scroll sidebar fit of the Motorsport visual restyle requirement apply, with no phone-layout fold or page scroll
