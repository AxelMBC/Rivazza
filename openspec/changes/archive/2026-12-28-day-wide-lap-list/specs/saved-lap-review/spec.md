## REMOVED Requirements

### Requirement: Every lap of the selected card is listed
**Reason**: The list covers every card, not only the selected one.
**Migration**: Replaced by "Every saved lap is listed".

## ADDED Requirements

### Requirement: Every saved lap is listed
The review SHALL list the laps of every card in one list, latest first, with the time of day each finished, its lap time, its status tag where it has one, and the track, layout and car it was driven on, writing a layout named like its track only once, and SHALL mark the ranked ones with their position within their own card. A lap from the previous calendar day SHALL say so. The list SHALL NOT depend on which card is selected. The list SHALL scroll within its own area by wheel on the desktop layout, without changing the size of the map or moving the cards. Laps without a trace SHALL NOT look selectable.

#### Scenario: A long run
- **WHEN** 40 laps are saved
- **THEN** all 40 can be read by scrolling the list, and the map and cards stay where they are

#### Scenario: Where a lap was driven
- **WHEN** the driver alternated between a Ferrari SF25 at Imola and an Abarth 500 at Magione
- **THEN** the laps of both appear in one list by the time they finished, each naming its own track and car under the lap time, and each combination has its own P1

#### Scenario: Selecting another card
- **WHEN** the driver selects a lap of another card
- **THEN** the list keeps the same laps and its scroll position

#### Scenario: Long names
- **WHEN** the track, layout and car do not fit on one line of the list
- **THEN** they wrap instead of being cut

#### Scenario: Invalid lap
- **WHEN** an invalid lap is saved
- **THEN** its row shows its time with the `INV` tag and does not react to the cursor
