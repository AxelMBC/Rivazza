# saved-lap-review

## Purpose

The screen the live build shows between sessions to look back at the day's saved laps: the cards, the selected lap drawn on the track map with its pedals, its speed, pedal and delta traces, and the list of every saved lap. It covers how laps are selected and named, and how the screen fits each viewport; what is saved, and for how long, is `day-lap-history`.

## Requirements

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
The history SHALL list every saved card, one per saved day and combination, as one row in a single panel grouped by track and layout; a closed category hides some of its rows (see "A category opens and closes from its heading"). Each group SHALL name its track and layout once, writing a layout named like its track only once, and the group with the most recent lap SHALL come first. Within a group, or within each category of a group that is split by category, the rows SHALL be ordered by their P1 time, fastest first, followed by the cards with no ranked lap, latest first. A row SHALL show the car, its P1 lap time and when that lap was driven: the time of day for today's card, "Yesterday" for one from the previous calendar day, and the date for an older one, with the year when it is not the current one. The driver SHALL be shown only when the listed cards hold more than one driver. Only the selected card SHALL show its other ranked laps, under its row, each with its position, its lap time, its gap to P1 and the time of day it finished. Lap times SHALL use tabular numerals and line up vertically across all rows, opened laps included. In this list and in the list of every saved lap, only the fastest ranked lap of each category on each track and layout SHALL carry the best-lap accent. A card with no ranked lap SHALL say that it has no valid lap instead of showing placeholders. Names that do not fit SHALL wrap instead of being cut.

#### Scenario: Reading the day
- **WHEN** the driver drove two GT3 cars at Imola and then one at Magione
- **THEN** Magione is listed first, and Imola below it with the faster car first

#### Scenario: Two layouts of one track
- **WHEN** the same car has ranked laps on two layouts of one track
- **THEN** each layout is its own group with its own best-lap accent

#### Scenario: Best laps from past days
- **WHEN** a card from 28 December holds a kept lap and the history opens on 31 December
- **THEN** its row reads "28 Dec" beside its lap time

#### Scenario: Same car on two days
- **WHEN** the same car was driven at Imola today and on 28 December
- **THEN** with its category open, Imola has two rows for that car, the faster one first, told apart by when each lap was driven

#### Scenario: Comparing cars
- **WHEN** four cars of one category have ranked laps on one track and the category is open
- **THEN** their best times read as one column, fastest first, and only the first carries the best-lap accent

#### Scenario: Opened card
- **WHEN** a card with three ranked laps is selected
- **THEN** P2 and P3 appear under its row with their gaps to P1, and no other card shows more than its row

#### Scenario: Fewer than three valid laps
- **WHEN** the selected card has one valid complete lap and two invalid ones
- **THEN** it shows only its row, with nothing under it

#### Scenario: No valid lap
- **WHEN** every lap of a card is invalid
- **THEN** its row comes after the timed rows of its group, or of its category where the group is split, and says it has no valid lap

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

### Requirement: Something is always under review
When the history opens, the most recently driven card that has a ranked lap SHALL be selected with its P1, so the map and traces are filled before any interaction. While another card's data is being read, the previous review SHALL stay on screen. When a saved lap cannot be read, the review SHALL say so and the rest of the history SHALL stay usable. When the selected card has no ranked lap, the review SHALL show the track and say that there is no lap to draw.

#### Scenario: Opening the history
- **WHEN** the history appears and no pointer has moved
- **THEN** the latest card's fastest lap is drawn on its track with its traces

#### Scenario: Switching cards
- **WHEN** another card is selected
- **THEN** the review changes from one lap to the other with no blank in between

#### Scenario: Saved data cannot be read
- **WHEN** reading a saved lap fails
- **THEN** the review shows a message in place of the map and traces, and other cards can still be selected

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

### Requirement: Scrubbing the traces locates the car on the line
Below the map the review SHALL show the selected lap's speed, pedal and delta traces and the sector ribbon, always open, with the card's P1 as the reference. Moving the pointer along the traces, or dragging a finger, SHALL show the values of both laps at that track position and move a marker to the matching point of the line on the map, exactly as in the live lap analysis. Before any scrubbing, the review SHALL show a hint that the traces can be scrubbed.

#### Scenario: Finding a braking point
- **WHEN** the pointer moves along the traces to where the brake trace rises
- **THEN** the marker sits on the line where the car braked, and the readout gives the speed, gear and pedal there

#### Scenario: Comparing with the best
- **WHEN** P2 is selected
- **THEN** the delta trace shows where P2 lost and gained time against P1

### Requirement: Saved laps are named by position and time of day
Lap numbers restart with every session, so the review SHALL name a ranked lap by its position and the time of day it finished ("P1 · 18:42") wherever the live dashboard would write "Lap N": the traces' header and readout, the map's legend and its hover readout. Where there is no room for both, as in the map's sector labels, the position alone SHALL be used. The live dashboard's lap names SHALL NOT change.

#### Scenario: Two laps with the same number
- **WHEN** a card ranks lap 3 of the morning session and lap 3 of the evening session
- **THEN** they read as two different laps everywhere in the review, each with its own time of day

### Requirement: The history fits the dashboard's viewports
On the desktop layout the history SHALL fit the viewport without page scrolling from 1366×650 up to 1920×1080 CSS pixels: the cards and the lap list in a sidebar as wide as the live dashboard's, the map taking the remaining area, and the traces below it. When the cards do not fit, only their list SHALL scroll. Below the large breakpoint it SHALL be a single column that scrolls as one page: cards, map, traces and lap list, with no horizontal scroll at 320 CSS pixels.

#### Scenario: Laptop
- **WHEN** the history shows three cards at 1366×650
- **THEN** the cards' list, the map, the traces and the lap list are all on screen without page scrolling

#### Scenario: More rows than fit
- **WHEN** the rows shown do not fit in the card list on the desktop layout
- **THEN** the wheel scrolls the card list, and the map, traces and lap list stay in place

#### Scenario: Phone
- **WHEN** the history is shown at 375×667
- **THEN** everything is reached by scrolling the page vertically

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

### Requirement: Cars belong to one category
The history SHALL place each card in exactly one category, from its car's class, tags and folder name, by the first of these rules that matches, ignoring upper and lower case:

1. **GT3**: a word of the folder name is `gt3` or `gt3r`, a tag is `gt3`, or the class starts with the word `GT3`.
2. **Formula**: a tag is `f1`, `formula 1` or `singleseater`.
3. **Prototype**: the class is `LMH` or `LMDh`, or a tag is an LMP class or `Proto C`, with or without a leading `#`.
4. **Race**: the class is `race`.
5. **Street**: the class is `street`.
6. **Other**: anything else, including a car whose class and tags are unknown.

Words of a folder name are separated by `_` or `-`. A folder name alone SHALL never place a car in Formula, because `f1` is also part of a road car's name.

#### Scenario: GT3 without the tag
- **WHEN** a card's car is `bmw_m4_gt3_acc`, whose class is `race` and whose tags do not include `gt3`
- **THEN** its category is GT3

#### Scenario: Road car named after GT3
- **WHEN** a card's car is `cky_porsche911_gt3rs_23_weissach`, whose class is `track` and whose tags include `992 GT3 RS`
- **THEN** its category is Other, not GT3

#### Scenario: Formula car whose folder does not say so
- **WHEN** a card's car is `ferrari_sf25`, tagged `Formula 1`
- **THEN** its category is Formula

#### Scenario: McLaren F1 GTR
- **WHEN** a card's car is `ks_mclaren_f1_gtr`, whose class is `race` and which has no Formula tag
- **THEN** its category is Race

#### Scenario: Card saved before class and tags were kept
- **WHEN** a card without class and tags holds laps of `mercedes_sls_gt3`
- **THEN** its category is GT3

### Requirement: A track with several categories is split by category
When the cards of one track and layout belong to more than one category, its group SHALL be split by category, each under a heading with the category's name, below the track's own heading. The category whose fastest ranked lap is quickest SHALL come first, and the categories with no ranked lap last, the most recently driven of them first. When all of the group's cards belong to one category, its heading SHALL be shown only if it has more than one row. A category heading SHALL NOT select a lap. The split SHALL NOT change the order of the tracks or which lap is selected.

#### Scenario: Formula and GT3 at one track
- **WHEN** a Ferrari SF-25 and three GT3 cars have ranked laps at Imola
- **THEN** Imola shows Formula and, below it, GT3, each with its fastest car first, and one lap in each carries the best-lap accent

#### Scenario: Only GT3 cars
- **WHEN** Imola has five cards and all are GT3
- **THEN** Imola shows one GT3 heading above its rows, and one lap carries the best-lap accent

#### Scenario: Only one car
- **WHEN** a track has a single card
- **THEN** its row is listed under the track with no category heading

#### Scenario: Categories on different tracks
- **WHEN** Imola holds several GT3 cards and Magione one Street card
- **THEN** Imola shows a GT3 heading and Magione shows none

#### Scenario: Category with no valid lap
- **WHEN** a track has ranked GT3 laps and one Street card whose laps are all invalid
- **THEN** Street comes after GT3, and its row says it has no valid lap

#### Scenario: Last card of a category expires
- **WHEN** the history is open and the only Street card of a track with one GT3 card is dropped after its 24 hours
- **THEN** the track's category headings disappear and its GT3 row stays

### Requirement: A category opens and closes from its heading
A category with more than one row SHALL be either open, showing all its rows, or closed, showing only its first row and, when it is another one, the selected card's row. A click or tap on its heading, or Enter or Space with the heading focused, SHALL open or close it. The heading SHALL highlight under the cursor, SHALL show whether the category is open by more than color, and SHALL say how many rows are hidden while there are any. When the history opens, the selected card's category SHALL be the only open one. After that, a category SHALL open or close only from its own heading: selecting a lap SHALL NOT open or close any. Opening or closing a category SHALL NOT change the selected lap, the review or the scroll position of the page. The heading of a category with one row SHALL NOT look or act clickable.

#### Scenario: Opening the history
- **WHEN** Imola has five GT3 cards and two Formula ones, and the last lap was driven with the fourth fastest GT3
- **THEN** GT3 is open with its five rows and that car selected, and Formula shows only its faster car and says that one row is hidden

#### Scenario: Seeing the other cars
- **WHEN** the driver clicks the heading of a closed category
- **THEN** its other rows appear under the first, fastest first, and the map and traces keep the lap under review

#### Scenario: Closing the category under review
- **WHEN** the selected car is the third fastest of an open category and the driver clicks its heading
- **THEN** the fastest car's row and the selected car's row stay, the others are hidden, and the review does not change

#### Scenario: Selecting in another category
- **WHEN** GT3 is open, Formula is closed and the driver selects Formula's fastest car
- **THEN** its lap is reviewed, GT3 stays open and Formula stays closed

#### Scenario: One car in a category
- **WHEN** a track has several categories and Prototype holds one card
- **THEN** its heading names the category, gives no number and does not react to the cursor

#### Scenario: Keyboard
- **WHEN** a category heading has keyboard focus and Enter or Space is pressed
- **THEN** the category opens or closes and the heading keeps the focus

#### Scenario: Phone
- **WHEN** a touch user taps a category heading on a single-column layout
- **THEN** the category opens and the page does not scroll to the map

### Requirement: The levels of the best-laps list are told apart
In the best-laps list, track names, category headings and rows SHALL be told apart by size or letter case and by position, never by color alone: the track name SHALL be the largest text, a category heading SHALL start at the track name's left edge, and the car names SHALL be indented under both. Consecutive tracks SHALL be separated by a line. Within a category only the fastest ranked row SHALL be emphasized, with its car in the primary text color and its lap time in bold; every other row, opened laps included, SHALL use regular weight and a quieter color that keeps a contrast of at least 4.5:1.

#### Scenario: Scanning for the best
- **WHEN** a track shows an open category with five cars
- **THEN** one lap time of the five is bold, and it is the fastest

#### Scenario: Selected car that is not the fastest
- **WHEN** the selected car is the third fastest of its category
- **THEN** it carries the selection mark and its time is not bold

#### Scenario: Category with no valid lap
- **WHEN** no card of a category has a ranked lap
- **THEN** none of its rows is emphasized
