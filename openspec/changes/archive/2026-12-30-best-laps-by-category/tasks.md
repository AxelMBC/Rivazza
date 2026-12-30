# Split the best laps of a track by car category

## 1. Bridge

- [x] 1.1 In `packages/protocol/src/index.ts`, add the optional `carTraits` (class and tags, or `null`) to `SessionInfo`, with the "absent on a session that predates the field" note its neighbours have. `PROTOCOL_VERSION` stays at 1
- [x] 1.2 In `bridge/src/content/carAssets.ts`, extract the class and tags by regex, as the other fields are. Test: both present, no tags, raw control characters, neither present
- [x] 1.3 Send `carTraits` from `bridge/src/session.ts`

## 2. Saved cards

- [x] 2.1 Add the optional `carTraits` to `DayCard` and pass it from `useDayHistoryRecorder` through `saveLap`, so a card takes the session's when it has them and keeps its own otherwise. The card and combination keys do not change. Test the pure part in `dayHistory.test.ts`
- [x] 2.2 Leave `DB_VERSION` at 2 and correct the comment above it: an optional field needs no bump, and a bump deletes the kept best laps

## 3. Category rule

- [x] 3.1 Add `web/src/lib/carCategory.ts`: folder name plus class and tags to one of the six categories, in the order the spec gives. Test it with the real values of `bmw_m4_gt3_acc`, `trr_porsche_992_gt3r`, `cky_porsche911_gt3rs_23_weissach`, `ks_mclaren_f1_gtr`, `ferrari_sf25`, `ac_friends_ferrari_499p_lmh`, `ks_mazda_787b`, `bmw_m3_gt2` and `mclaren_mp412c`, and with a card that has no class or tags
- [x] 3.2 In `dayHistory.ts`, split each track's group by category, ordered by fastest ranked lap, and make the accent set one lap per category. Test: mixed track, single category, a category with no ranked lap, two layouts

## 4. History screen

- [x] 4.1 In `TrackGroup.tsx`, show a category heading (`h4`, muted, aligned with the car names) above each category's rows only when the track has more than one. Rows, selection and scrolling to the selected row stay as they are
- [x] 4.2 In `index.tsx`, pass the new accent set to both lists

## 5. Docs

- [x] 5.1 Update `CLAUDE.md` (car assets, day history, the `DB_VERSION` rule) and the day-history lines of `README.md`

## 6. Verification

- [x] 6.1 Run `/axl:verify`
- [x] 6.2 Before driving, open the dashboard between sessions with the laps already saved: every lap is still listed, the ranked ones open on the map, and Imola, with only GT3 cars, shows no category heading
- [x] 6.3 In AC, finish a valid lap at Imola with the Ferrari SF-25 and leave the session: Imola shows Formula with the SF-25 and GT3 with the other cars, and the fastest lap of each is purple, also in "All laps"
- [x] 6.4 Stop the bridge and reload the page: the same categories are shown
- [x] 6.5 At 1366×650 with Imola split: the wheel scrolls only the best-laps list, and the selected row is visible when the history opens
