# Keep the three fastest laps of each car and track past 24 hours

## 1. Expiry

- [x] 1.1 In `web/src/lib/dayHistory.ts`, add `withoutExpired`: past a card's 24 hours it keeps only the laps among the combination's three fastest over all days, with unit tests
- [x] 1.2 Make `lapStore.ts` delete what it drops, after a new lap is added, without changing `DB_VERSION` so the laps already saved survive
- [x] 1.3 Expire laps on the open history screen without reloading the lap under review

## 2. Wording

- [x] 2.1 Date the cards and laps older than yesterday, with a unit test
- [x] 2.2 Update the empty-history line, the cards' heading, `README.md` and `CLAUDE.md`

## 3. Verification

- [x] 3.1 Run `/axl:verify`
- [x] 3.2 In the browser, open the dashboard more than 24 hours after a card's last lap: only its ranked laps remain, and each still opens on the map with its traces
