## Context

`DayHistory/index.tsx` maps the cards, latest first, to one `HistoryCard` each. A card is one local day, driver, car, track and layout. The selection is a card id plus a rank, and `useSavedCard` loads the traces of that one card. The sidebar is 24rem wide, about 350 px inside a panel's padding.

## Goals / Non-Goals

**Goals:** lap times in one column that can be compared by eye; four or five cars without scrolling at 1366×650; no change to storage or to how a review loads.

**Non-Goals:** an all-time ranking per car; sorting or filtering controls.

## Decisions

### 1. Rows grouped by track and layout, not restyled cards

Tidying the cards would remove the repeated names but keep one box per car and day, with times that don't line up. Grouping writes the track once and leaves one line per card. The group key is track plus layout, because times on two layouts are not comparable.

### 2. One row per saved card, not per car over all days

One row per car over all days would be the truer "best", but `loadCard` and the ranks belong to one day's card, and today's pace would disappear behind an older record. The same car on two days gives two rows, told apart by their day. Merging later stays possible: it changes what a row stands for, not the layout.

### 3. The row is P1; P2 and P3 open under the selected row

A row that opened to P1, P2 and P3 would show the best time twice. With the row as P1, a click always means one lap, so a click on the selected row selects P1; before, it kept the selected rank. Opening is part of selecting, with no separate toggle or state.

### 4. Order

Groups go by their latest lap, so the track just driven is on top. Rows go by best time, and cards with no ranked lap go last, latest first. The default selection is still the latest card with a ranked lap, which can now sit anywhere in its group, so the list scrolls itself to the selected row. It adjusts its own `scrollTop` rather than calling `scrollIntoView`, which would also scroll the page on the single-column layout and fight the scroll to the review.

### 5. The accent marks the best of the track

Every row is a P1, so an accent on each would mark nothing. Both lists take it from the same function, so one lap never has two colors.

### 6. What "when" shows

A row shows the time of day of its best lap if that was today, and otherwise the day alone, which fits the column. Opened P2 and P3 rows show the time of day. "All laps" shows the day in the run's heading and the time of day on every lap, so nothing is lost.

## Risks / Trade-offs

- Selecting a row below the open one closes two lines above it, so the clicked row moves up under the cursor → accepted: the rows' heights are fixed and the selected row is marked. The change is not animated, so targets never move after the click has been handled.
- Kept laps from many days can still fill the list → the list scrolls on its own, as before, and holds several times more cards per screen.

## Open Questions

None.
