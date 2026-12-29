# Show the car and track of each saved lap, and only the selected lap on the map

## 1. Lap list

- [x] 1.1 In `web/src/components/DayHistory/DayLapList.tsx`, take the card and show its track, layout and car under every lap

## 2. Track map

- [x] 2.1 In `web/src/components/TrackMap/lineRecorder.ts`, make `load` keep only the selected lap, with the auto-fit bounds still over all of them
- [x] 2.2 Update "Reviewing without a live stream" in `CLAUDE.md`

## 3. Verification

- [x] 3.1 Run `/axl:verify`
- [x] 3.2 In the browser with no session running, click P1, P2 and P3 of a card: the map and its legend show only that lap, the zoom stays, and every row under "All laps" names the track, layout and car
