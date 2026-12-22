## MODIFIED Requirements

### Requirement: Motorsport visual restyle
The dashboard layout SHALL be reorganized into a dense, race-engineering style: instrument cluster and lap timing prominent, track map dominant, G-meter and steering as supporting panels, using the existing dark theme tokens with tabular numerals for all timing and numeric readouts. The pre-session waiting screen behavior SHALL remain unchanged.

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
- **THEN** the existing waiting screen is shown as before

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
