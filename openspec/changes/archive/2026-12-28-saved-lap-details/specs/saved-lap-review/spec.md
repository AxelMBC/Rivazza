## MODIFIED Requirements

### Requirement: The reviewed lap is drawn with its pedals
The review SHALL draw the selected lap's exact driven line on its track, from start to finish, colored by throttle, brake and coast like the live current lap. It SHALL be the only lap on the map: the card's other ranked laps SHALL NOT appear as lines, in the legend or in the hover readout. The sector labels SHALL still name the ranked lap that was fastest in each sector. It SHALL use the same track depiction and projection as the live map, including the auto-fitted view on tracks without map data. Wheel zoom, the overview inset and the hover readout SHALL work as on the live map, except that the inset navigates on click (see `track-map-overview`). Hovering the selected lap's line SHALL keep its pedal colors. Selecting another lap of the same card SHALL keep the current zoom, and selecting another card SHALL reset it. Nothing that belongs to a live car SHALL appear: no car, ghost or follow button. The map SHALL stop repainting while nothing changes.

#### Scenario: Braking for a corner
- **WHEN** a saved lap is reviewed and the map is zoomed on a corner
- **THEN** the line shows where the brake was applied, where the car coasted and where the throttle returned

#### Scenario: Same corner, another lap
- **WHEN** the map is zoomed on a corner and the driver selects another ranked lap of the card
- **THEN** the view stays on that corner and the newly selected lap's line replaces the previous one, in the pedal colors

#### Scenario: One lap at a time
- **WHEN** a card has three ranked laps and P2 is selected
- **THEN** the map shows only P2's line and its legend lists only P2

#### Scenario: Track without map data
- **WHEN** the reviewed lap's track has neither map bounds nor edges
- **THEN** the whole line is drawn, fitted to the map area

#### Scenario: Idle review
- **WHEN** a lap is under review and the pointer does not move
- **THEN** the map and the traces do not repaint

### Requirement: Every lap of the selected card is listed
The review SHALL list all the laps of the selected card, latest first, with the time of day each finished, its lap time, its status tag where it has one, and the track, layout and car it was driven on, writing a layout named like its track only once, and SHALL mark the ranked ones with their position. The list SHALL scroll within its own area by wheel on the desktop layout, without changing the size of the map or moving the cards. Laps without a trace SHALL NOT look selectable.

#### Scenario: A long run
- **WHEN** the selected card has 40 laps
- **THEN** all 40 can be read by scrolling the list, and the map and cards stay where they are

#### Scenario: Where a lap was driven
- **WHEN** the selected card is a Ferrari SF25 at Imola
- **THEN** every row names Imola and the Ferrari SF25 under the lap time

#### Scenario: Long names
- **WHEN** the track, layout and car do not fit on one line of the list
- **THEN** they wrap instead of being cut

#### Scenario: Invalid lap
- **WHEN** the card has an invalid lap
- **THEN** its row shows its time with the `INV` tag and does not react to the cursor
