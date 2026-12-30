## MODIFIED Requirements

### Requirement: The waiting screen shows the day's history
While the live build has no session, because it is waiting for the game or for the bridge, and at least one saved card exists, the screen SHALL show the history in place of the centred waiting message, with the same connection status and instruction kept visible as a compact line above it. It SHALL NOT need the bridge. A change between waiting for the game and connecting to the bridge SHALL NOT reset the selection. When a session starts, the live dashboard SHALL replace the history at once. While no card exists, the centred waiting message SHALL be shown with one added line telling the driver that finished laps will appear there for 24 hours and that the three fastest with each car and track stay.

#### Scenario: Between two sessions
- **WHEN** the driver leaves a session after finishing laps
- **THEN** the history appears with that session's card, including its last saved lap, and a line saying the dashboard is waiting for Assetto Corsa

#### Scenario: Bridge not running
- **WHEN** the web app is open, cards exist and the bridge is stopped
- **THEN** the history, its map and its traces are usable, and the line above says the dashboard is connecting to the bridge

#### Scenario: A new session starts
- **WHEN** a session starts while a saved lap is under review
- **THEN** the live dashboard appears immediately

#### Scenario: First use
- **WHEN** no card exists
- **THEN** the usual waiting message is shown with the line about where finished laps will appear

#### Scenario: History is being read
- **WHEN** the screen opens and the saved cards have not been read yet
- **THEN** neither the empty message nor an empty list flashes before the cards

### Requirement: Cards summarise each combination at a glance
The history SHALL list one card per saved day and combination, the most recently driven first. A card SHALL show the track and layout, the car and driver, the number of laps it holds, the time of day of its last lap, and its ranked laps from P1 to P3, each with its lap time and, from P2 on, its gap to P1. A card from the previous calendar day SHALL say so, and an older one SHALL show its date, with the year when it is not the current one. Times and gaps SHALL use tabular numerals and line up vertically across the ranked laps, and P1 SHALL carry the best-lap accent. A card with no ranked lap SHALL say that it has no valid complete lap instead of showing placeholders.

#### Scenario: Reading the day
- **WHEN** the driver drove two cars at Imola and one at Magione
- **THEN** three cards are listed, latest first, each with its lap count and its own ranked times

#### Scenario: Best laps from past days
- **WHEN** a card from 28 December holds a kept lap and the history opens on 31 December
- **THEN** the card is listed below the more recent ones and reads "28 Dec" beside the time of day

#### Scenario: Fewer than three valid laps
- **WHEN** a card has one valid complete lap and two invalid ones
- **THEN** it shows three laps in its count and only a P1 row

#### Scenario: No valid lap
- **WHEN** every lap of a card is invalid
- **THEN** the card says there is no valid complete lap to review

### Requirement: Every saved lap is listed
The review SHALL list the laps of every card in one list, latest first, with the time of day each finished, its lap time, its status tag where it has one, and the track, layout and car it was driven on, writing a layout named like its track only once, and SHALL mark the ranked ones with their position within their own card. A lap from the previous calendar day SHALL say so, and an older one SHALL show its date as its card does. The list SHALL NOT depend on which card is selected. The list SHALL scroll within its own area by wheel on the desktop layout, without changing the size of the map or moving the cards. Laps without a trace SHALL NOT look selectable.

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
