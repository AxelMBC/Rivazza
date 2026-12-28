## Context

`useLapRecordings` and `useLapHistory` hold the session's traces and lap log in memory and clear both on a new session or restart. While there is no session, `App.tsx` renders a centred `WaitingScreen` and nothing else; the demo branches away before reaching it (`App.tsx`, the `IS_DEMO` case).

The browser held one saved lap per combination between 22 and 27 December (`all-time-best-ghost`). `delta-session-best` removed it because the live delta disagreed with the Best-lap tile. Its database, `rivazza` at version 1, is still in the browser.

Measured on the committed Imola recording (about 1:40 a lap, ~5,000 samples): a lap is ~1 MB as JSON and ~200 KB as 32-bit columns; the session's track data is ~130 KB.

## Goals / Non-Goals

**Goals:** a day's laps that survive sessions, bounded in size without upkeep; a review screen built from the live map and traces rather than a second copy of them; no cost to the live dashboard.

**Non-Goals:** a permanent archive, review during a session, animated replay, sharing between devices.

## Decisions

### 1. IndexedDB in the browser

The traces already live in the web app. Files written by the bridge would be visible from every device, but its WebSocket is one-way and it serves no HTTP, so that needs a two-way protocol. Replaying the raw stream, as the demo does, would reuse everything but costs ~2.8 MB per minute driven. `localStorage` is synchronous and usually capped near 5 MB. Native IndexedDB is enough; no wrapper library.

### 2. Three stores: cards, traces, tracks

| Store | Key | Value |
| --- | --- | --- |
| `cards` | `[day, driver, car, track, trackConfig]` | the key's fields and `laps: { finishedAt, timeMs, status, complete, hasTrace }[]` |
| `traces` | card key + `finishedAt` | the packed samples |
| `tracks` | `[track, trackConfig]` | `meta`, `edges`, `sections`, `lanes` from `SessionInfo` |

The card list then loads without touching a trace, and only the selected card's three traces and track are read. `day` is the local date as `YYYY-MM-DD`. The driver is in the key because the mock reports a real car and track as "Mock Driver".

`DB_VERSION` becomes 2. The upgrade deletes every existing store and creates these three, which also removes the old `best-laps`. Bump it whenever a stored shape changes; a day's laps are cheap to lose, so there is no migration.

### 3. Pack traces as one `Float32Array` per field

AC sends every sampled field as a 32-bit float, except the lap time and gear, which are integers far below 2^24, so this loses nothing and takes a fifth of the JSON size. A test packs and unpacks a lap of the Imola recording and expects equality. Compression would save another 40% but makes every read and write asynchronous twice over, for a few megabytes a day.

### 4. Save when a lap settles, in one transaction

`useDayHistoryRecorder` runs in `App` beside the lap hooks and does nothing when `IS_DEMO`. The lap log and the recordings settle a lap independently and in either order, so it saves a lap once the log has its record and the recordings hold the same lap number; a lap still missing one of them is retried on the next update. It counts what it has saved from the current log and starts again when the log empties (restart or new session).

One `readwrite` transaction reads the card, applies the pure `addLap` rule, writes the card, puts or deletes traces, stores the track, and removes expired cards. Doing it in a transaction covers two tabs: `addLap` ignores a lap whose time equals one already finished within the last 5 seconds, which is the same lap seen by the other tab, unless the saved copy was recorded only in part and the new one is complete: then the new one replaces it. The track is written once per session object, after which a failed write is retried with the next lap.

The rules (`addLap`, ranking, expiry, packing) are pure functions in `lib/dayHistory.ts` and hold the tests; `lib/lapStore.ts` only moves data.

### 5. Expire whole cards

A card goes 24 hours after its last lap. Expiring laps one by one would empty the ranking from the middle: the fourth-fastest lap has no trace left to take the free place. Splitting cards by day keeps a combination driven every day from living forever.

### 6. Two-pane screen, in the waiting state only

```
● Waiting for Assetto Corsa · start a session and the dashboard takes over
┌ Today's laps ────────┐ ┌ Track map ───────────────────────────────┐
│▌Imola · GP     18:42 │ │                                          │
│▌SF25 · Axel · 14 laps│ │     selected line, pedal colors          │
│▌P1 1:39.902          │ │     P2 and P3 beneath                    │
│▌P2 1:40.210   +0.31  │ │                                          │
│▌P3 1:40.655   +0.75  │ │                                          │
├ Magione        16:05 ┤ ├──────────────────────────────────────────┤
│ …                    │ │ P2 · 18:31 vs P1 · 18:42 (ref)           │
├ All laps ────────────┤ │ speed / pedals / delta / sectors         │
│ 18:42 1:39.902 P1    │ │                                          │
└──────────────────────┘ └──────────────────────────────────────────┘
```

Showing it during a session was the alternative. Swapping the live view out would unmount `TrackMap` and lose its drawn laps, and overlaying it would keep two sets of canvases painting. Between sessions the space is empty and the question ("how was that?") is asked.

The lap list sits in its own area rather than expanding inside the card: a card that grows under the cursor pushes the next one into its place and selects it by accident.

### 7. Interaction rules, and where they come from

- **Click to select.** The hover-only rule protects the input focus of a running game, and this screen exists only while no session runs. A click is also unambiguous: crossing or scrolling the cards never changes the lap, so no rest timer is needed. The first version selected on a 0.3 s rest; the user changed it after trying it. Should the game be loading behind the browser, the live dashboard replaces the history as soon as the session starts, and is hover-only.
- **Selection sticks.** Nothing has to be held open by the pointer, so WCAG 1.4.13's rules for hover content ([hoverable, persistent, dismissible](https://www.w3.org/WAI/WCAG21/Understanding/content-on-hover-or-focus)) have nothing to catch.
- **Never blank.** The latest card's P1 is selected on opening, and the empty state says what will appear and how ([empty states](https://www.nngroup.com/articles/empty-state-interface-design)).
- **Plain buttons.** Targets are real `<button>`s with `aria-pressed` and `onClick`, so touch and the keyboard work without extra code. The trace scrub and the map's hover readout stay on the pointer, as in the demo, because they read out rather than act. `TrackMap` treats a `review` as click mode, so the overview inset navigates on click, and the header badge follows whether there is a session.
- **Color is never alone.** The selected card has a left bar and its lap row a marker as well as the accent; status uses the existing tags; positions are written P1–P3.
- **One accent.** The best-lap violet marks P1 only; the blue accent marks the selection only.

### 8. Extract the traces from the analysis panel

`LapAnalysis` mixes the reveal bar, its own selection and the trace canvas. The canvas, `traceLayer.ts`, `scrubOverlay.ts`, `scrubInput.ts` and their constants move to `components/LapTraces/`, a controlled component (`selected`, `reference`, `recordings`, `laps`, `division`, `scrubRef`). `LapAnalysis` keeps the bar, header and chips and renders it. The live panel must look and behave the same afterwards.

### 9. Give `TrackMap` finished laps instead of building a second map

A separate review map would repeat the rAF loop, dirty gate, zoom, inset and layers. Instead `TrackMap` takes an optional `review: { laps, selected }`; the live-only props receive constant empty refs and a no-op `subscribeFrame`.

- `lineRecorder` gains `load(laps, selected)`: all ranked laps go in `previousLapsRef`, and the selected lap's sample array also becomes `currentRef`. The existing current-line layer then paints the pedal colors, and hover, legend and sector owners work on the stored laps as they are. It also sets the bounds, so the auto-fit view frames the finished laps.
- A pure `storedLapOf(recording)` turns recording samples into map samples and marks jumps with the recorder's own distance rule.
- `drawLaps` skips the emphasis stroke when the focused lap is the one in `currentRef`, or hovering would paint over its pedal colors.
- The last 16 samples are held back from the current-line layer so it never pokes ahead of the delayed car. With no frame there is no car, so nothing is held back.
- The auto-fit branch returns early without a frame. It must draw the laps anyway and skip only the car and ghost.
- The dirty gate gains one term, `lines.lapsVersion()`. Laps already change with a frame in a live session, so it adds no repaint there.
- Loading laps for the same session object keeps the zoom; a new session object resets it through the existing effect, which must run before the load.

### 10. Rank as the lap number, with a naming prop

`LapRecording`, `LapRecord` and `StoredLap` identify laps by `lap`. The review builds them with the rank (1–3) as `lap`, which gives each a stable, distinct palette color. The text comes from a `LapNames` pair, `{ full, short }`, functions from lap number to string, defaulting to today's "Lap N" and "LN" and passed to the legend, hover readout, sector labels, trace header and scrub readout. Adding a name to every record would touch the live hooks for something only the review needs.

### 11. `DayHistory` is a screen

Features do not import each other, but `DayHistory/` composes `TrackMap` and `LapTraces` as `App` does. It lives in `components/` and nothing except `App` imports it.

## Risks / Trade-offs

- Touching `TrackMap` and splitting `LapAnalysis` can break the live dashboard → the live paths get no new branches beyond those listed, and the verification repeats the live checks.
- A lap crossing the line moments before the game exits may never settle → it is lost, as it is from today's lap log.
- A lap wrongly judged valid (remote AC, no shared memory) ranks for up to a day → accepted; it expires.
- The browser may evict site data under disk pressure → accepted for one-day data.
- A phone has its own history, holding only laps finished while it was connected → accepted with browser storage.
- `INV` in the critical tone has 3.6:1 contrast on a card, under the 4.5:1 for small text → kept to match every other lap list, and the tag's text carries the meaning; changing the token is a change of its own.
- IndexedDB has no automated test without a new dependency → the rules are pure and tested; storage is a manual check.

## Open Questions

- none
