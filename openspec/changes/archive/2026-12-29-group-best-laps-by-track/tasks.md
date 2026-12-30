# Group the best laps by track, with one row per car

## 1. Rules

- [x] 1.1 In `web/src/lib/dayHistory.ts`, add the grouping of cards by track and layout: groups by latest lap, cards by best time, cards with no ranked lap last (latest first). Test the order, two layouts of one track, the same car on two days, and a card with no ranked lap
- [x] 1.2 In the same file, add the set of fastest ranked laps, one per track and layout, for the accent. Test that two cars on one track give one lap, and that of two equal times the earlier one wins
- [x] 1.3 Replace `lapsLatestFirst` with a function that returns runs of consecutive laps of one card, latest first, each lap with its rank. Update its test: alternating cars split into runs, and two sessions in the same card with nothing between them stay one run

## 2. Best laps

- [x] 2.1 Move `drivenOn` out of `DayLapList.tsx` into its own module in `DayHistory/`, so both lists write a layout named like its track once
- [x] 2.2 Replace `HistoryCard.tsx` with a track group (heading and rows) and a car row: car, day or time of day, best time; "No valid lap" in place of the time when there is none; the driver only when the cards hold more than one
- [x] 2.3 Open P2 and P3 under the selected row, with their gap, time of day and lap time in the same time column. Keep `aria-pressed`, a mark besides color, and targets at least 24 px high
- [x] 2.4 In `index.tsx`, render the groups in one panel, make a click on a car row select P1, and scroll the list, not the page, so the selected row and its opened laps are visible, also when the history opens

## 3. All laps

- [x] 3.1 In `DayLapList.tsx`, write the day, track, layout and car once above each run, with one line per lap and the accent from 1.2

## 4. Verification

- [x] 4.1 Run `/axl:verify`
- [x] 4.2 In the browser with no session running and laps saved for several cars on one track: the times line up, fastest first, only the fastest is purple, and only the selected car shows P2 and P3
- [x] 4.3 Click a car, its P3, then the car again: the map and traces show P1, P3 and P1. Repeat with Tab and Enter
- [x] 4.4 At 1366×650 with more cars than fit: the wheel scrolls only the best-laps list, and the selected row is visible when the history opens
- [x] 4.5 At 320 px wide: long car names wrap, nothing scrolls sideways, and tapping a lap brings its map into view
