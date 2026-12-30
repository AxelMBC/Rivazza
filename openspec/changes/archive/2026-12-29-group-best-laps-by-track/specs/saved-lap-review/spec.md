## MODIFIED Requirements

### Requirement: Cards summarise each combination at a glance
The history SHALL list every saved card, one per saved day and combination, as one row in a single panel grouped by track and layout. Each group SHALL name its track and layout once, writing a layout named like its track only once, and the group with the most recent lap SHALL come first. Within a group the rows SHALL be ordered by their P1 time, fastest first, followed by the cards with no ranked lap, latest first. A row SHALL show the car, its P1 lap time and when that lap was driven: the time of day for today's card, "Yesterday" for one from the previous calendar day, and the date for an older one, with the year when it is not the current one. The driver SHALL be shown only when the listed cards hold more than one driver. Only the selected card SHALL show its other ranked laps, under its row, each with its position, its lap time, its gap to P1 and the time of day it finished. Lap times SHALL use tabular numerals and line up vertically across all rows, opened laps included. In this list and in the list of every saved lap, only the fastest ranked lap of each track and layout SHALL carry the best-lap accent. A card with no ranked lap SHALL say that it has no valid lap instead of showing placeholders. Names that do not fit SHALL wrap instead of being cut.

#### Scenario: Reading the day
- **WHEN** the driver drove two cars at Imola and then one at Magione
- **THEN** Magione is listed first with one row, and Imola below it with two rows, the faster car first

#### Scenario: Two layouts of one track
- **WHEN** the same car has ranked laps on two layouts of one track
- **THEN** each layout is its own group with its own best-lap accent

#### Scenario: Best laps from past days
- **WHEN** a card from 28 December holds a kept lap and the history opens on 31 December
- **THEN** its row reads "28 Dec" beside its lap time

#### Scenario: Same car on two days
- **WHEN** the same car was driven at Imola today and on 28 December
- **THEN** Imola has two rows for that car, the faster one first, told apart by when each lap was driven

#### Scenario: Comparing cars
- **WHEN** four cars have ranked laps on one track
- **THEN** their best times read as one column, fastest first, and only the first carries the best-lap accent

#### Scenario: Opened card
- **WHEN** a card with three ranked laps is selected
- **THEN** P2 and P3 appear under its row with their gaps to P1, and no other card shows more than its row

#### Scenario: Fewer than three valid laps
- **WHEN** the selected card has one valid complete lap and two invalid ones
- **THEN** it shows only its row, with nothing under it

#### Scenario: No valid lap
- **WHEN** every lap of a card is invalid
- **THEN** its row comes after the group's timed rows and says it has no valid lap

#### Scenario: One driver
- **WHEN** every listed card has the same driver
- **THEN** the driver's name does not appear in the list

### Requirement: Clicking selects a lap
Every selection SHALL be made by a single click or tap on a card's row or on one of its opened laps, or by activating it from the keyboard: with no session running there is no game whose input focus a click could steal. Hovering a target SHALL highlight it and SHALL NOT change the selection. A selection SHALL stay until another one is made. Clicking a row SHALL select that card's P1, also when another lap of the card is selected; clicking an opened lap SHALL select that lap. Track headings SHALL NOT look or act selectable. The selected card and lap SHALL be marked by more than color. On the desktop layout, the selected card's row and opened laps SHALL be visible in the list after a selection and when the history opens. On a single-column layout, a selection SHALL also bring the reviewed lap into view. Every target SHALL be at least 24 by 24 CSS pixels.

#### Scenario: Choosing a car
- **WHEN** the driver clicks the row of a card that is not selected
- **THEN** the map and traces show its P1, its P2 and P3 open under it, and the card selected before closes

#### Scenario: Choosing a lap
- **WHEN** the driver clicks the selected card's P2
- **THEN** that lap becomes selected and the map and traces show it

#### Scenario: Hovering
- **WHEN** the cursor rests on another card or lap without clicking
- **THEN** the target is highlighted and the selection does not change

#### Scenario: Back to the best lap
- **WHEN** P3 is selected and the driver clicks the row of the same card
- **THEN** P1 becomes selected and the card stays open

#### Scenario: Keyboard
- **WHEN** a row or an opened lap has keyboard focus and Enter or Space is pressed
- **THEN** its lap is selected

#### Scenario: Selected card outside the list's view
- **WHEN** the history opens on the desktop layout and the selected card's row is below the visible part of the list
- **THEN** the list is scrolled so that the row and its opened laps are visible

#### Scenario: Phone
- **WHEN** a touch user taps a row or an opened lap on a single-column layout
- **THEN** the lap is selected and its map scrolls into view

### Requirement: Every saved lap is listed
The review SHALL list the laps of every card in one list, latest first, with the time of day each finished, its lap time and its status tag where it has one, and SHALL mark the ranked ones with their position within their own card. Consecutive laps of the same card SHALL form a run under one heading with the track, layout and car they were driven on, writing a layout named like its track only once. The heading of a run from the previous calendar day SHALL say so, and that of an older one SHALL show its date as its card does. The list SHALL NOT depend on which card is selected. The list SHALL scroll within its own area by wheel on the desktop layout, without changing the size of the map or moving the cards. Neither its laps nor its headings SHALL look selectable.

#### Scenario: A long run
- **WHEN** 40 laps are saved
- **THEN** all 40 can be read by scrolling the list, and the map and cards stay where they are

#### Scenario: Where a lap was driven
- **WHEN** the driver alternated between a Ferrari SF25 at Imola and an Abarth 500 at Magione
- **THEN** the laps of both appear in one list by the time they finished, each change of car starts a run under a heading naming its track and car, and each combination has its own P1

#### Scenario: One car for a whole evening
- **WHEN** ten consecutive laps were driven with the same car on the same track and day
- **THEN** the track and car are written once above the ten laps

#### Scenario: Selecting another card
- **WHEN** the driver selects a lap of another card
- **THEN** the list keeps the same laps and its scroll position

#### Scenario: Long names
- **WHEN** the track, layout and car do not fit on one line of the list
- **THEN** they wrap instead of being cut

#### Scenario: Invalid lap
- **WHEN** an invalid lap is saved
- **THEN** its row shows its time with the `INV` tag and does not react to the cursor
