## ADDED Requirements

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

## MODIFIED Requirements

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
