## ADDED Requirements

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
When the cards of one track and layout belong to more than one category, its group SHALL be split by category, each under a heading with the category's name, below the track's own heading. The category whose fastest ranked lap is quickest SHALL come first, and the categories with no ranked lap last, the most recently driven of them first. When all of the group's cards belong to one category, no category heading SHALL be shown. Category headings SHALL NOT look or act selectable. The split SHALL NOT change the order of the tracks, which lap is selected, or what a click does.

#### Scenario: Formula and GT3 at one track
- **WHEN** a Ferrari SF-25 and three GT3 cars have ranked laps at Imola
- **THEN** Imola shows Formula with one row and, below it, GT3 with three rows, the fastest first, and one lap in each carries the best-lap accent

#### Scenario: Only GT3 cars
- **WHEN** every card at Imola is a GT3
- **THEN** Imola lists its rows with no category heading, and one lap carries the best-lap accent

#### Scenario: Categories on different tracks
- **WHEN** Imola holds only GT3 cards and Magione only Street ones
- **THEN** neither track shows a category heading

#### Scenario: Category with no valid lap
- **WHEN** a track has ranked GT3 laps and one Street card whose laps are all invalid
- **THEN** Street comes after GT3, and its row says it has no valid lap

#### Scenario: Last card of a category expires
- **WHEN** the history is open and the only Street card of a track with GT3 cards is dropped after its 24 hours
- **THEN** the track's category headings disappear and its GT3 rows stay

## MODIFIED Requirements

### Requirement: Cards summarise each combination at a glance
The history SHALL list every saved card, one per saved day and combination, as one row in a single panel grouped by track and layout. Each group SHALL name its track and layout once, writing a layout named like its track only once, and the group with the most recent lap SHALL come first. Within a group, or within each category of a group that is split by category, the rows SHALL be ordered by their P1 time, fastest first, followed by the cards with no ranked lap, latest first. A row SHALL show the car, its P1 lap time and when that lap was driven: the time of day for today's card, "Yesterday" for one from the previous calendar day, and the date for an older one, with the year when it is not the current one. The driver SHALL be shown only when the listed cards hold more than one driver. Only the selected card SHALL show its other ranked laps, under its row, each with its position, its lap time, its gap to P1 and the time of day it finished. Lap times SHALL use tabular numerals and line up vertically across all rows, opened laps included. In this list and in the list of every saved lap, only the fastest ranked lap of each category on each track and layout SHALL carry the best-lap accent. A card with no ranked lap SHALL say that it has no valid lap instead of showing placeholders. Names that do not fit SHALL wrap instead of being cut.

#### Scenario: Reading the day
- **WHEN** the driver drove two GT3 cars at Imola and then one at Magione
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
- **WHEN** four cars of one category have ranked laps on one track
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
