## Context

`DayHistory/index.tsx` renders one `TrackGroup` per track and layout, which renders each category's heading and one `CarRow` per saved card. The track heading and every lap time are `text-sm font-semibold` in the same color, and the category heading is padded to the same 36 px as the car names. The sidebar is 24rem wide.

At the time of writing, Imola holds 10 cards in four categories, five of them GT3.

## Goals / Non-Goals

**Goals:** track, category and car recognizable without reading them; a track's height set by its categories, not by its cars; the selected car always visible.

**Non-Goals:** sorting or filtering controls; an all-time ranking per car.

## Decisions

### 1. Emphasis is one row per category, not a bigger step at every level

Only the track name grows, to `text-base`. The category takes the uppercase label style the other panels already use, and the rows stay at `text-sm`. The noise came from weight: with every time in bold, nothing was emphasized. So bold and the primary color stay on the fastest row of each category, and the rest drop to regular weight in the secondary color. A different size and weight at each of the three levels would add contrast between levels but leave ten bold times competing.

`fastestLaps` already holds that row's lap for the accent, so the emphasis needs no new data.

### 2. The category heading is the control

- A "4 more" row after the fastest car would need no heading, but it costs a line per closed category: one with two cars would be no shorter closed than open.
- Opening a category by selecting its top car would need no control and no state. But selecting in another category would then close the first one, moving up to its whole height under the cursor, and looking at a category would change the lap under review.

With the heading as the control, only the rows below it move, and only when it is clicked. It is a `button` with `aria-expanded` inside the `h4`. `<details>` does not fit, because a closed category still shows its first row.

### 3. A heading appears when there is something to separate or to open

The rule so far, only on tracks with several categories, would leave a track with five GT3 cars with no way to open or close them. The heading now also appears on a single category with more than one row. This gives up one line there and saves one per hidden car. A category with one row has nothing to open, so its heading, where the track has others, stays plain text.

### 4. The history opens with the selected car's category open

The lap selected at first is the most recent one, often not the fastest of its category, and its rivals are what the driver compares it with. Everything closed would hide that comparison; everything open would be today's list.

The set of open categories lives in `DayHistory` beside the selection, starts from the first selection, and afterwards changes only from the headings. It is not stored: each time the history opens it starts from the car just driven.

### 5. A closed category keeps the selected row

Closing the category under review must not hide what is on the map, so a closed category shows its first row plus the selected one. The rule is a pure function beside the grouping in `dayHistory.ts`, and the count in the heading is the rows it leaves out. Keeping the category of the selection from closing was the alternative, but then its heading would do nothing when clicked.

## Risks / Trade-offs

- Comparing cars of a category that is not the selected one takes a click → accepted: that is what makes the list short, and the category of the car just driven is already open.
- With every category closed, all the times shown are purple → accepted: each one is the best of its category, and "All laps" uses the same color for the same laps.
- In a closed category, a selected car that is not the fastest disappears when another is selected, moving the rows below by one → the same movement as P2 and P3 closing, and only after closing that category by hand.

## Open Questions

None.
