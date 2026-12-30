## Context

`groupByTrack` in `web/src/lib/dayHistory.ts` groups the saved cards by track and layout and sorts each group by best lap; `fastestOfEachTrack` picks the laps that carry the accent. A card knows its car only by folder name. The history must work without the bridge, so whatever decides the category has to be on the card.

The 137 installed cars that have a `ui_car.json` were checked for this design. `class` is `race` or `street` in 131 of them. Tags are uneven: the BMW M4 GT3 has no `gt3` tag, and `#GTE-GT3` covers GT2 cars too. No single field is enough, but class, tags and folder name together sort them into Formula 9, Prototype 4, GT3 9, Race 19, Street 94 and Other 2.

## Goals / Non-Goals

**Goals:** one best lap per category on each track; no change on tracks with a single category; no saved lap lost.

**Non-Goals:** a category for every racing series; a perfect answer for every mod car; editing a car's category.

## Decisions

### 1. Category inside the track, not above it

Categories as the top level would repeat every track under each category and separate laps of the same track. Times are only comparable on one track and layout, so that stays the first level.

### 2. The heading appears only when there is something to separate

A "GT3" heading above five GT3 cars says nothing and costs a line in a list that must fit at 1366×650. With one category, the panel stays as it is.

### 3. The wire and the card carry the class and tags; the web decides the category

The alternative was a ready-made category computed by the bridge. Then a card would keep the label it was saved with, and fixing the rule or adding a category would leave old cards wrong for good. With the raw values on the card, the rule runs each time the list is drawn. It is the same split as the driving aids, whose level is computed in the web.

Working only from the folder name would need no bridge change and finds all nine GT3 cars, but it misses the SF-25 and takes the McLaren F1 GTR for a Formula 1 car.

### 4. An optional field on the card, and `DB_VERSION` stays at 2

Raising `DB_VERSION` deletes every store, including the laps kept for good. An optional field that old cards lack needs no upgrade: they read as "unknown", and the folder-name rule still places the GT3 ones. The comment above `DB_VERSION` and the line in `CLAUDE.md` say to bump on any shape change and call the loss cheap; both are corrected here, since following them would wipe the kept laps.

### 5. Categories ordered by their fastest lap

It keeps the reading order the list already has, fastest first. A fixed order (Formula, Prototype, GT3…) would need no comparison but would put a category with no valid lap above one with times.

### 6. The accent rule is one function for both lists

`fastestOfEachTrack` becomes one lap per category, and "All laps" keeps taking the same set, so a lap never has two colors. "All laps" may then show two accented laps for one track; its run headings already name the car.

## Risks / Trade-offs

- Race and Street are broad: an MX-5 Cup and a 458 GT2 share Race → accepted. A finer category is one more rule in the web and also applies to the laps already saved.
- A mod car with poor data ends up in Other → accepted: it is still listed and gets an accent of its own within Other.
- The same car can have an old card without class and tags and a new one with them, which would fall in two categories → only for cars that are not GT3 by folder name and were saved before this change.
- A second heading level adds lines to mixed tracks → the list already scrolls on its own.

## Open Questions

None.
