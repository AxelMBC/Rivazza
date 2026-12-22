## MODIFIED Requirements

### Requirement: Analysis panel with distance-aligned traces
The dashboard SHALL include a lap analysis panel rendering four stacked canvas strips sharing a normalized-track-position x-axis: speed (km/h), pedals (throttle and brake overlaid, 0–100%), time delta (± seconds, zero-centered), and the mini-sector ownership ribbon. All four SHALL be projected from a single shared horizontal mapping so that a given normalized track position falls at the same x in every strip. The three trace strips SHALL plot the selected lap overlaid on the reference lap (speed and pedals show both laps; the delta strip shows selected minus reference). The reference lap SHALL be the all-time best lap, the same one the live delta uses. When it was not recorded in the current session the panel SHALL name it "All-time best" instead of by a lap number, in the header and in the scrub readout, since its number could match one of this session's laps. An invalid lap or a pit lap SHALL never serve as reference or be presented as the session best, even when its raw time is lower. When no reference lap exists the selected lap SHALL render alone and the delta strip SHALL state that there is no valid lap to compare against rather than showing a bare zero line. Before any complete recorded lap exists the panel SHALL show an empty state instead of blank charts. When the selected lap is invalid, the panel's header SHALL mark it in the critical tone; when it is a pit lap, the header SHALL name it with its `OUT` or `IN` tag in the secondary text tone. The ribbon strip SHALL keep a fixed thickness independent of panel height, with the three trace strips absorbing the remaining height at fixed proportions. Canvas rendering SHALL be dirty-gated — repaint only when selection, reference, scrub position, recording contents, or canvas size change — and the ribbon's colors, which depend only on the recordings, SHALL live in the cached trace layer so that a scrub frame remains a blit plus an overlay. Because a lap's status can reach the lap log a few frames after its recording is stored, the ribbon's cache key and the sector tables track lap status directly rather than only the recordings' version.

#### Scenario: Comparing a lap against the reference
- **WHEN** a reference lap exists and the driver selects another complete lap
- **THEN** the speed and pedal strips show both laps' traces aligned by track position and the delta strip shows where the selected lap gained and lost time

#### Scenario: Reference from an earlier session
- **WHEN** the reference is a saved Lap 7 from an earlier session and the driver selects this session's Lap 7
- **THEN** both laps are drawn, the header reads "Lap 7 vs All-time best", and the session best is still this session's own

#### Scenario: No complete laps yet
- **WHEN** the session has no complete recorded lap
- **THEN** the panel shows an empty-state message instead of empty axes

#### Scenario: Selected lap equals the reference
- **WHEN** the selected lap is the reference lap itself
- **THEN** the strips render the single lap and the delta strip renders flat zero

#### Scenario: No valid laps exist
- **WHEN** every complete recorded lap is invalid or a pit lap and no lap is saved for this combination
- **THEN** the panel lists those laps and renders the selected lap's speed and pedal traces, the delta strip states that no valid lap is available as a reference, and no session best is shown

#### Scenario: Invalid lap under analysis
- **WHEN** the selected lap is invalid and a valid reference exists
- **THEN** the header marks the selected lap in the critical tone and the delta strip still compares it against the valid reference

#### Scenario: Out-lap under analysis
- **WHEN** the selected lap is an `out` lap
- **THEN** the header names it with an `OUT` tag in the secondary text tone and nothing in the critical tone

#### Scenario: Ribbon thickness is stable
- **WHEN** the panel is rendered at its smaller and larger height breakpoints
- **THEN** the ribbon has the same thickness in both and only the trace strips grow

#### Scenario: Scrubbing does not rebuild the traces
- **WHEN** the pointer moves across the plotting area without the selection, reference, recordings or canvas size changing
- **THEN** the cached trace layer including the ribbon is reused and only the cursor, band and readout are redrawn
