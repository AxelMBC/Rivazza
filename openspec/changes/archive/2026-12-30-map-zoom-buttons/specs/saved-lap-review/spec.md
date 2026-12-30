## MODIFIED Requirements

### Requirement: The reviewed lap is drawn with its pedals
The review SHALL draw the selected lap's exact driven line on its track, from start to finish, colored by throttle, brake and coast like the live current lap. It SHALL be the only lap on the map: the card's other ranked laps SHALL NOT appear as lines, in the legend or in the hover readout. The sector labels SHALL still name the ranked lap that was fastest in each sector. It SHALL use the same track depiction and projection as the live map, including the auto-fitted view on tracks without map data. Wheel zoom, the overview inset and the hover readout SHALL work as on the live map, except that the inset navigates on click (see `track-map-overview`); the zoom buttons work by click and the map can be dragged with the mouse (see `track-map-zoom`). Hovering the selected lap's line SHALL keep its pedal colors. Selecting another lap SHALL keep the current zoom and position when it was driven on the same track and layout, whatever its card, car, driver or day; selecting one from another track or layout SHALL reset them to the fit view. On a track without map data, whose fit comes from the card's own laps, the kept view MAY shift by the difference between the two fits. Nothing that belongs to a live car SHALL appear: no car, ghost or follow button. The map SHALL stop repainting while nothing changes.

#### Scenario: Braking for a corner
- **WHEN** a saved lap is reviewed and the map is zoomed on a corner
- **THEN** the line shows where the brake was applied, where the car coasted and where the throttle returned

#### Scenario: Same corner, another lap
- **WHEN** the map is zoomed on a corner and the driver selects another ranked lap of the card
- **THEN** the view stays on that corner and the newly selected lap's line replaces the previous one, in the pedal colors

#### Scenario: Same corner, another car
- **WHEN** the map is zoomed on a corner and the driver selects another car's lap on the same track and layout
- **THEN** the view stays on that corner at the same zoom, that car's line replaces the previous one, and the sector labels name that car's laps

#### Scenario: Another track
- **WHEN** the map is zoomed on a corner and the driver selects a lap from another track, or from another layout of the same track
- **THEN** the map shows that track at its fit view

#### Scenario: One lap at a time
- **WHEN** a card has three ranked laps and P2 is selected
- **THEN** the map shows only P2's line and its legend lists only P2

#### Scenario: Track without map data
- **WHEN** the reviewed lap's track has neither map bounds nor edges
- **THEN** the whole line is drawn, fitted to the map area

#### Scenario: Idle review
- **WHEN** a lap is under review and the pointer does not move
- **THEN** the map and the traces do not repaint
