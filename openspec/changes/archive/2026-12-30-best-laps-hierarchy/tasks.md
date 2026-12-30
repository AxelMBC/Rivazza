# Give the best laps a clear hierarchy and close each category to its fastest car

## 1. Which rows are shown

- [x] 1.1 In `web/src/lib/dayHistory.ts`, add the id of a category on a track and layout, and a pure function that takes a category's cards, whether it is open and the selected card's id, and returns the cards to show: all when open; the first, plus the selected one, when closed. Test in `dayHistory.test.ts`: open, closed with the first selected, closed with the third selected, closed with the selection in another category, one card, and the same category on two tracks having different ids

## 2. Opening and closing

- [x] 2.1 In `DayHistory/index.tsx`, keep the set of open categories beside the selection. It starts with the category of the card selected at first, and only the headings change it. Opening or closing touches neither the selection nor any scroll position
- [x] 2.2 Add `DayHistory/CategoryHeading.tsx`: an `h4` that holds a `button` with `aria-expanded`, the number of hidden rows when there are any, and an open/closed mark hidden from screen readers. With a single row it is plain text. The button is at least 24 px tall, with the row's hover and focus styles
- [x] 2.3 In `TrackGroup.tsx`, show the heading when the track has more than one category or the category more than one row, and render only the rows from 1.1

## 3. Hierarchy

- [x] 3.1 In `TrackGroup.tsx`, make the track name `text-base font-semibold`, and give the category heading the uppercase label style, the track's left padding and more space above it than below it. In `index.tsx`, separate the tracks with a hairline
- [x] 3.2 In `CarRow.tsx`, keep the primary color and the bold time for the row whose lap is in `fastestLaps`. Every other row, P2 and P3 included, uses regular weight and `text-ink-secondary`; the date, the gaps and the driver stay muted

## 4. Docs

- [x] 4.1 Update the day-history paragraph of `CLAUDE.md` and the day-history lines of `README.md`: when the category heading appears, and that it opens and closes the category

## 5. Verification

- [x] 5.1 Run `/axl:verify`
- [x] 5.2 Open the dashboard between sessions with the laps already saved: the category of the last car driven is open with that car selected, and every other category with several cars shows only its fastest one and the number hidden
- [x] 5.3 Click a closed category's heading: its other cars appear under the first, and the map and traces keep the lap they had. Click it again: they hide
- [x] 5.4 Select a car that is not the fastest of its category and close that category: the fastest car and the selected one stay visible
- [x] 5.5 With two categories open, select a car in each: neither closes
- [x] 5.6 Tab to a category heading: the focus ring is visible, Enter and Space open and close it, and the focus stays on it
- [x] 5.7 At 375×667, tap a category heading: it opens and the page does not scroll to the map
- [x] 5.8 At 1366×650 and at 1920×1080: track, category and car read as three levels, times still line up in one column, and only the best-laps list scrolls when it does not fit
