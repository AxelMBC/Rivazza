# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Live telemetry dashboard for Assetto Corsa (original). A Node bridge speaks AC's
remote telemetry UDP protocol and rebroadcasts frames over WebSocket to a React app
that renders gauges, lap times, and a 2D track map with a live position dot.

```
Assetto Corsa ──UDP 9996──▶ bridge (Node) ──WebSocket :3001──▶ React app :5173
                              └── the session message carries the track's map.ini bounds + AI-spline edges
```

## Commands

npm workspaces monorepo (`bridge`, `web`, plus the wire-contract `packages/protocol`). Run from the repo root:

- `npm run dev` — starts bridge (:3001) and web app (:5173) together via concurrently
- `start-rivazza.bat` — the non-programmer entry point the README points at: installs on first run, then runs
  `npm run dev` with `RIVAZZA_OPEN=1`, which makes Vite open the browser once it is ready
- `npm run dev:demo` — web app alone (:5173) replaying the committed recording; no bridge
- `npm run build` — builds both workspaces
- `npm run mock -w bridge` — fake AC on UDP 9996 streaming a car lapping Magione, for developing without the game. **Stop it before running the real game** (both bind 9996).
- `npm run record [-- --out web/public/demo/imola.json --host … --port 3001]` — records five laps of the bridge's
  WebSocket stream (its `session` message carries the track outline) for the demo build, from the car setting off,
  then saves and exits by itself. A session restart discards the take and waits for a new one; Ctrl-C or a lost bridge
  writes nothing. `npm run record -w bridge` is the same command.
- `npm run lint -w web` — oxlint (the only linter; the bridge has none)
- `npm run build -w bridge` — bridge "build" is `tsc --noEmit` (type-check only; it runs via `tsx`, never compiled to JS)
- `npm run build -w web` — `tsc -b && vite build`

`dev`, `dev:demo` and `record` call `tsx` and `vite` **directly** (`tsx watch bridge/src/index.ts`,
`vite web`) instead of delegating through `npm run … -w`. That is deliberate: yarn 1 exports five
`npm_config_*` keys npm 11 rejects, so every nested `npm run` printed five `Unknown env config`
warnings under `yarn dev`. With no npm in the chain there is nothing left to warn, whichever
launcher is used. Both workspaces are fully hoisted (`bridge/node_modules` doesn't exist) and the
bridge reads no `process.cwd()`, so running them from the repo root changes nothing.
`npm run dev -w bridge` and `npm run dev -w web` remain valid per-workspace entry points — the root
script inlines them, so keep the two in step.

`build` deliberately keeps its `npm run … -w` delegation: the root `tsc` is the bridge's 5.9.3,
while `web` pins TypeScript 6.0.3 in `web/node_modules`, and only running with cwd `web/` puts the
right compiler on PATH. `--loglevel=error` silences the same yarn-leaked warnings there instead.

`npm test` runs the unit tests: Node's built-in `node:test` + `node:assert/strict` through
`tsx --test`, no test dependency. A test sits beside the module it tests (`parsers.test.ts` next to
`parsers.ts`) and covers pure logic only — the UDP parsers, the lap-transition classifier, the
lap-analysis maths, the lap log (`stepLapLog`, replayed over recorded Imola laps) and the demo recorder's take
(`bridge/scripts/demoTake.test.ts`). Tests that need recorded laps read the frozen
`web/src/lib/imolaLaps.fixture.json.gz` (`loadRecordedLaps`), never the published `imola.json`, which is re-recorded
at will; only `protocolCheck.test.ts` reads that one. No UI, DOM, canvas or hook-rendering tests. Web test files, and the `*.testkit.ts` helpers they share, type-check under `web/tsconfig.test.json`
(Node types), kept out of the app build. The automated gate is the read-only checks in
`.claude/axl.json`, `npm test` among them. The web typecheck is `npx tsc -b web --noEmit` on purpose: `npm run build -w web`
also runs `vite build` (writes `web/dist/`), and `npm exec -w web -- tsc` swallows tsc's exit code, so
it passes on red.

Type-checking proves little about whether the dot moves. Anything that needs real frames, a canvas
repaint or a hover-revealed panel is a manual check, run with the procedure in
`.claude/skills/verify/SKILL.md` (mock + dev servers + puppeteer against Edge, ~4 minutes).

## Bridge configuration (env vars)

`AC_PATH` (game folder for track maps; auto-discovered from Steam library configs if unset), `AC_HOST` (default `127.0.0.1`), `AC_PORT` (default `9996`), `BRIDGE_PORT` (default `3001`), `AC_SHM` (set `0` to disable every shared-memory feature: cut detection, the yaw stamp and the game-state gate).

## Architecture

`bridge/src/` is grouped by data source: `udp/` (the AC remote telemetry protocol), `shm/`
(the shared-memory page), `content/` (the AC install on disk), `cfg/` (the player's
`Documents\Assetto Corsa\cfg`). `index.ts` only wires them to the
transport modules beside it. Dev tooling lives in `bridge/scripts/`: `mock-ac.js`, and the demo recorder, whose rules
(where a take opens, ends or is discarded, and how a pause is cut out) are the pure `stepTake` in `demoTake.ts`, with
`record.ts` as its shell (arguments, socket, console, file).

**Binary UDP protocol (`bridge/src/udp/parsers.ts`).** The delicate core. AC sends fixed-size
little-endian structs at exact byte offsets: `HANDSHAKE_RESPONSE_SIZE = 408`,
`RT_CAR_INFO_SIZE = 328`. Message type is disambiguated purely by packet length. Offsets
encode MSVC struct alignment/padding — do not "clean up" the magic numbers. AC's UTF-16LE
strings are fixed 50-wchar buffers with trailing garbage (often a stray `%`); `readWideString`
cuts at the first control char or `%`. Corrupt strings here silently break track-folder lookups.

**Session lifecycle (`bridge/src/udp/acClient.ts`).** `ACClient` runs handshake → subscribe →
RTCarInfo stream. AC never signals session end over UDP, so a stale timer (5s of silence) drops back to
handshaking and emits `waiting`. It retries the handshake every 3s while the game is closed.
Where shared memory is readable, the graphics page's `status`@4 adds the game's run state
(`bridge/src/shm/gameState.ts`, polled at 10 Hz through the pure, unit-tested `stepGameWatch`).
Paused or in a replay, AC keeps (or may keep) streaming UDP, so `index.ts` judges each arriving
frame by a fresh 8-byte graphics read and drops it, and the connected `status` carries an optional
`game` (`live` | `paused` | `replay`, rebroadcast on change) that the badge renders. While paused or
in a replay with the page's `packetId` advancing within ~2 s, `holdSession` re-arms the stale timer
instead of dropping the session; a turn to off ends it at once through `endSession()`, but only once
the page has reported a non-off state with an advancing `packetId` during that session, since the
bridge's open handle keeps an exited run's last page alive. Unknown state gates nothing.

**Throttling (`bridge/src/frameThrottle.ts`).** AC floods RTCarInfo packets; the bridge keeps only the
newest frame and flushes to WebSocket clients at 60 Hz (needed for the track map's ~1 m line
sampling). Windows quantizes short timers to ~15.6 ms, so a bare 60 Hz `setInterval` fires at
~32 Hz — delivery is instead driven by packet arrival against a due-time accumulator, with the
interval only sweeping up the trailing frame. On the web side, `useTelemetry` updates
`telemetryRef` on every message but throttles React state to ~30 Hz (with a trailing-edge flush),
so text readouts re-render at half rate while canvas rAF consumers keep full fidelity. New WS
clients get a `hello` (current status + session) on connect.

**Cut detection (`bridge/src/shm/cutDetection.ts`, mapping in `shm/kernel32.ts`).** Windows/same-PC only. `koffi` (the repo's
only native dependency) maps AC's `Local\acpmf_physics` shared-memory page and polls it at
~60 Hz with offset-based Buffer reads (`packetId`@0, `numberOfTyresOut`@244 —
magic numbers in the parsers.ts tradition). `numberOfTyresOut` is the game's own
lap-invalidation counter: like the game, more than 2 wheels out is a cut, re-armed only once the
count is back to 0 (`stepCut`). Each cut across fresh `packetId`s broadcasts a
`{ type: 'cut' }` message stamped with the newest UDP frame's position/lap. Gates (frozen
`packetId`, `inPit`, no live session, game paused or in a replay) suppress
pause/menu/teleport/replay noise. The same page's `heading`@208 is the car's yaw, stamped on each
telemetry frame as it is sent (`shm/yaw.ts`). Each page is mapped once in `index.ts` by
`createLazyPage` (`shm/lazyPage.ts`: maps on first read, retries every 3 s, logs once) and handed to
every consumer; `staticPage.ts` keeps its one-shot read.
Anywhere the page can't be read (non-Windows, `AC_SHM=0`, remote `AC_HOST`, koffi load
failure) the feature is silently off — never let it affect the UDP path. The mock writes the
physics and graphics mappings with periodic fake excursions, a yaw along its path, and a
6-second pause or replay (rewound frames, the case that would wipe the lap log) every minute. Web side: `useTelemetry` accumulates cuts
(`cutsRef` + `cutSeq` signal), `useLapHistory` turns them into authoritative lap invalidity
plus the live current-lap INV cue, and `TrackMap` draws red × markers — ambient only
while the invalid lap is in progress; stored laps reveal theirs on hover (their map
line, or their session-lap-list row via the shared `hoveredLapRef`).

**Track assets (`bridge/src/content/trackAssets.ts`).** Reads `content/tracks/<track>/[<config>/]data/map.ini`
for projection bounds and `ai/fast_lane.ai` for track edges, resolved before `session` is broadcast and
sent on it as `meta` / `edges` (`null` = not available) — the bridge serves no asset routes; its port
is `ws`'s own server, which answers any plain request with 426. `data/sections.ini`, where the track ships
one, gives its named sections (`content/sectionsIni.ts`), sent as the optional `sections` field; the web
turns them into the session's one sector division (`web/src/lib/sectorDivision.ts`), or eight equal slices
without them. `data/traffic.json`, CSP's traffic-lane graph (mod tracks like SRP ship one; no stock track
does), gives lanes the AI line never drives, such as junction ramps (`content/trafficLanes.ts`, bounds-checked
against `map.ini` like the spline in `content/mapBounds.ts`). They are sent as the optional `lanes` field and
drawn as 4 m bands under the ribbon, only where the map already has a fixed fit. The `.ini` bounds alone fix the viewport.
`map.png` is **deliberately ignored** — AC strokes it at constant width around the AI line,
misrepresenting track limits; the driven lines are the track. Tracks without a `map.ini` fall back to an auto-fit view of the
driven line. The AC install itself is resolved once in `content/acPath.ts` (`AC_PATH` env var, else
the Steam library configs), shared by the track and car modules.

**Car assets (`bridge/src/content/carAssets.ts`).** Resolves the car's advertised top speed from
`content/cars/<car>/ui/ui_car.json` (→ `topSpeedKmh` on `SessionInfo`), and the top of its rev range from the
same file's `powerCurve` (→ `maxRpm`, the shift bar's scale until it learns the car's shift point). The web no longer
reads `topSpeedKmh` since the speedometer dial went; removing it is a pending follow-up, since it bumps
`PROTOCOL_VERSION` and needs a demo re-record. The file's `class` and `tags` go out as written (→ `carTraits`): the web
decides which category they mean. These files routinely contain raw control characters that break `JSON.parse`,
so every field is regex-scanned out of the text — same garbage-tolerant philosophy as `parsers.ts`.

**Player config (`bridge/src/cfg/`).** At each session start the bridge reads the input method from the
player's `controls.ini` (→ `input` on `SessionInfo`) and the seven driving aids from `assists.ini` (→ `aids`),
both in `<Documents>\Assetto Corsa\cfg`. Documents is the registry's `User Shell Folders` `Personal` value, so a
OneDrive-redirected folder is found, resolved once at load in `cfg/cfgFolder.ts` (`~/Documents` when it can't be
read). Loopback-only: with a remote `AC_HOST` (`isLoopback` in `acHost.ts`, shared with `shm/`) nothing is read and
both fields are `null`. The wire carries the raw settings; the header's Gamer/Racer/Pro/Custom level is computed in
the web (`SessionHeader/assistLevel.ts`), so relabelling never touches the protocol. Both describe the launch, not
aids toggled mid-session or enforced by a server — the ABS/TC telltales show those live.

**Type contract (`packages/protocol`).** The wire format is declared once, in the workspace
package `@rivazza/protocol`, and both sides import its types with `import type`. The `BridgeMessage`
union (`status` | `session` | `telemetry` | `cut`) is the wire format. Its one runtime export is
`PROTOCOL_VERSION`, stamped on every `status` message; `useTelemetry` ignores a connection (or
replay) whose first `status` doesn't match, so bump it whenever a peer built before a change would
misread it (the rule sits beside the constant). The package has no build
step: its `exports` point at the `.ts` source, and each side's own compiler checks it. Never
re-declare a wire type locally. A local copy compiles and breaks at runtime.

**Web data flow.** `useTelemetry` (`web/src/hooks/useTelemetry.ts`) owns the WebSocket (auto-reconnect
every 1.5s) and exposes telemetry two ways: React state (`telemetry`) for normal components, and a
`telemetryRef` for `requestAnimationFrame` loops (the track map) that must read every frame without
triggering re-renders. When adding high-frequency canvas visuals, read the ref, not the state.

**Derived-data hooks (`web/src/hooks/`).** `useInputHistory` (G-force ring buffer) and
`useLapHistory` (session lap log) follow the same pattern: bookkeeping in an effect keyed on the
throttled `telemetry` state, result exposed as a ref so canvas rAF loops can read it. AC's protocol
sends no lap list and no invalid-lap flag, so `useLapHistory` reconstructs laps from `lapCount`
ticks and infers validity heuristically (a would-be PB the game didn't adopt = cut lap; pit-lane
touch = invalid), with shared-memory cut events as the authoritative override when available. The
live delta has no hook of its own: `LapTimes` reads it off the reference lap (below). Also note: AC's "restart session" does **not**
re-handshake — restarts are detected by the lap counter or lap clock running backwards, a
signature declared once in `classifyLapTransition` (`web/src/lib/lapTransition.ts`) and shared by
`useLapHistory`, `useLapRecordings`, and `TrackMap` (`TrackMap/lineRecorder.ts`).

**Reference lap (`sessionBestLap` in `web/src/lib/lapAnalysis.ts`).** `App` passes one `reference` to every
consumer: the session's fastest valid complete lap, over `useLapRecordings` and the lap log, so the delta and the
ghost agree with the Best-lap tile. A restart or a new session clears it along with the recordings, and until the
next valid complete lap the comparisons show placeholders. Saved laps (below) never feed it.

**Day history (`web/src/lib/dayHistory.ts`, `lib/lapStore.ts`).** The live build saves every finished lap to
IndexedDB (`rivazza`), one card per local day, driver, car, track and layout; only a card's three fastest valid
complete laps keep their trace, packed as one `Float32Array` per field. `useDayHistoryRecorder` saves a lap once the
lap log and the recordings both hold it. 24 h after a card's last lap, `withoutExpired` drops its laps
except those among the combination's three fastest over all days. The rules are pure and tested in `dayHistory.ts`;
`lapStore.ts` only moves data. Raising its `DB_VERSION` deletes every saved lap, the ones kept for good included, so new
data goes in as an optional field that old cards lack, as `carTraits` did. A card keeps the car's raw class and tags, and
`carCategory` (`lib/carCategory.ts`) turns them and the folder name into GT3, Formula, Prototype, Race, Street or Other
each time the list is drawn, so a change to the rule also reaches the laps already saved. `groupByTrack` splits each
track's cards by category, and the fastest lap of each gets the best-lap accent. Category headings appear on
tracks with more than one card. The heading of a category with several is the button that opens and closes it; closed,
the category shows its first card and the selected one (`visibleCards`). Which ones are open is `DayHistory` state,
never stored: it starts with the selected card's category, and selecting a lap never changes it.
Nothing live reads the history, a storage failure is logged once and otherwise ignored, and the demo build never opens
the database.
`components/DayHistory/` is the review screen that `App`'s
`WaitingScreen` shows between sessions. It selects by click, unlike the live dashboard: no session means no game focus
to steal, so the header badge reads "Click mode" until one starts. A saved lap's
rank (1-3) stands in for its lap number, with the text supplied by a `LapNames` pair (`lib/lapNames.ts`).

**Lap traces (`web/src/components/LapTraces/`).** The speed / pedal / delta canvas and its scrubbing, a controlled
component shared by the live `LapAnalysis` panel and the day history.

**Last-corner card (`web/src/components/LastCorner/`).** Grades each braking zone once, at corner exit, and holds
the result until the next one. Corners come from the pedals and speed (`corner.ts`, one pure stepper run over live
frames and the reference lap alike), so they work on tracks without named sections; sections only give the name.
The brake release is judged against fixed targets (`gradeCorner.ts`), not the reference lap: the driver's own best
lap can share the habit being trained. Brake point, minimum speed and corner time are relative to the reference.
Throttle only counts once held for 100 ms, because AC's auto-blip raises `gas` on downshifts during and just after
braking.

**Track map projection (`web/src/components/TrackMap/`).** `pixel = (world + OFFSET) / SCALE_FACTOR`
from `map.ini`. If the dot appears mirrored on some track, flip the X term in `metaProjection`
(`TrackMap/projection.ts`). The map draws
pedal-colored driving lines (coast→throttle/brake color lerp) for the current lap, keeps a bounded
per-lap history with identity colors, and layers cursor-anchored wheel zoom over the base fit
projection. From the second wheel notch in (follow not tracking, fixed-fit modes only) an overview inset in the
top-right corner navigates the zoomed view at constant zoom: a ~250 ms cursor rest on it glides the
view there — one more writer of `zoomRef`, like the follow cam (`web/src/components/TrackMap/overviewInset.ts`
holds its geometry). The `+`/`−` buttons never write `zoomRef` either: they set a run (`zoomControl.ts`; the
arithmetic is the pure, tested `zoomRun.ts`) that `stepZoomRun` in `camera.ts` consumes each frame, before the dirty
gate reads its inputs, around the view centre or, while following, through `zoomFollow`. On the live map a 250 ms
cursor rest zooms until the cursor leaves; in click mode a click zooms one 2× step, and so does a tap in any mode.
A mouse drag pans only in click mode, since a press would take focus from the game. All canvas components (`TrackMap`, `GForceMeter`) dirty-gate their rAF
loops — they only repaint when what's rendered actually changed. Preserve this when editing them.

**Ghost (`TrackMap/ghost.ts`, drawn by `markers.ts`).** A hollow dot where the reference lap was at the drawn car's
lap time. While following, the camera draws the car ~120 ms late, so its trail carries the lap time too. AC wraps
the position up to two frames before it restarts the lap clock: `positionByTime` skips those samples in the
reference, and `comparableLapTime` hides the ghost for a new trace's first samples, so it never jumps at the line,
and for any lap that touched the pit lane.

**Reviewing without a live stream.** `TrackMap`'s optional `review` prop loads finished laps into the line recorder
(`load`), which draws only the selected one, as the current line, so it gets the pedal colors. The others only count
towards the auto-fitted view, so it holds still when the selection changes. The load effect must stay after
the session-reset effect. With no telemetry frame there is no car, ghost or follow button, and no samples are held back
from the end of the line. The review reuses the `track` and `division` objects between cards of one track
(`DayHistory/useSavedCard.ts`), because a new `session` object resets the map's zoom.

**TrackMap's layout.** `index.tsx` is wiring: it owns the one rAF loop and its one dirty-gate
expression, and every other job is a sibling module. State that must outlive the render effect
(which re-runs when map data arrives) lives in component-level stable objects created once with
`useState`: the line recorder (`lineRecorder.ts`: samples, stored laps, lap counter, cut cursor),
the zoom buttons' run (`zoomControl.ts`) and follow control (`useFollowControl.ts`). Everything
scoped to one map is an effect-level `create…` factory, called once per effect with the refs it reads: `camera.ts`, `markers.ts`,
`layers.ts` (offscreen layer caches; the track layer strokes the traffic lanes before the ribbon),
`hitTest.ts` and `gestures.ts`. The pieces communicate
only through refs (`zoomRef`, `navRef`, `insetRef`, …), never through a primitive captured at
creation. A new repaint input is one more term in the gate in `index.tsx`, not a flag in a module.

## Where the rest of the guidance lives

- The **axl** plugin (`.claude/settings.json` enables it) injects the base rules every session —
  no commits, comments, what "verified" means — and runs the commit/worktree guard and the comment check.
- **`.claude/rules/code-style.md`** — functions, imports, types and file layout, Tailwind tokens.
  Loads only for `{bridge,web}/src/**`, `bridge/scripts/**`, `web/*.ts` and `packages/*/src/**`.
- **`.claude/axl.json`** — base branch (`dev`), protected branches, the checks and the formatter.

## Spec workflow

Spec-driven, in the OpenSpec layout: live specs in `openspec/specs/`, changes in `openspec/changes/`,
run through `/axl:explore`, `/axl:propose`, `/axl:tweak`, `/axl:apply`, `/axl:verify` and
`/axl:archive`. `openspec/specs/` is the authoritative record of behaviour — consult the relevant
spec before changing a documented feature.
