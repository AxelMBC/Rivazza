# List every saved lap across all cars and tracks

## 1. Lap list

- [x] 1.1 In `web/src/lib/dayHistory.ts`, add `lapsLatestFirst`: the laps of every card, latest first, each with its card and its rank within it, with a unit test
- [x] 1.2 Make `DayLapList` take all the cards and mark the laps from the previous day

## 2. Verification

- [x] 2.1 Run `/axl:verify`
- [x] 2.2 In the browser with no session running and two cards saved: "All laps" mixes both by time, and selecting another card changes neither the list nor its scroll
