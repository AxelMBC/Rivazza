## Context

`useLapRecordings` holds this session's traces in memory and clears them on a new session or restart. `App.tsx` resolves one reference with `resolveReference(recordings, laps)`, joining recordings to validity by session lap number, and passes it to the cluster, lap times and last-corner card. `LapAnalysis` calls the same function itself. The bridge's WebSocket is one-way, and the hosted demo has no bridge.

## Goals / Non-Goals

**Goals:** one reference lap for the whole dashboard that outlives the session; a ghost that is honest about the gap to the car; no added repaints while idle.

**Non-Goals:** a lap library, cross-device history, or any change to session-only statistics.

## Decisions

### 1. Save in the browser with IndexedDB

The recordings already live in the web app, so nothing crosses the wire. It beat files written by the bridge, which would share bests across devices but need a two-way protocol. It beat `localStorage`, which is synchronous and usually capped near 5 MB, only a few laps. Native IndexedDB is enough for one store with one get and one put, so no wrapper library is added.

The store holds `{ savedAt, recording }`. The database version is bumped, dropping old entries, whenever the shape of `LapRecording` or its samples changes; a comment beside the constant says so.

### 2. Key by driver, car, track and layout

`[driver, car, track, trackConfig]`, all from `SessionInfo`. The driver is included because the mock reports a real combination (`abarth500` at `magione`) as "Mock Driver", and without it a mock lap could become the player's record. It also separates people sharing a PC. The cost is that changing the AC driver name starts a fresh history.

### 3. Compare and write in one transaction

A save reads the stored lap and writes only if the new one is faster, inside one `readwrite` transaction. That covers a lap finishing before the initial load returns, and two tabs open at once. Loads are ignored if the session changed while they were pending.

### 4. One hook owns the reference

`useAllTimeBest(session, sessionBest)` keeps the best known lap in state, tagged with its session key, and returns the faster of it and `sessionBest`. `resolveReference` keeps its logic but is renamed `sessionBestLap`, since it still decides the pinned recording and the session-best accent. If storage is unavailable or fails, the hook logs once and the best known lap lives in memory only.

A lap reaches `sessionBest` only after the lap log marks it valid, so nothing unsettled is saved.

### 5. A lap is "from this session" if the recordings contain it

A saved lap's number means nothing in a new session and can equal a current one. Labels therefore test `recordings.includes(reference)`: if true, "Lap N"; otherwise "All-time best". This needs no extra field on `LapRecording`. `LapAnalysis` must also stop using `ref.lap` in its trace-layer cache key, or saved Lap 7 and session Lap 7 would share a cached image.

### 6. Find the ghost by lap time, skipping the stale clock at the line

AC wraps the track position before it resets the lap clock. In the committed Imola recording, the first two frames of every new lap still carry the old time (99,921 ms and 99,933 ms, then 18 ms), and they are stored as that lap's first samples. A binary search by time needs rising times, so the ghost's lookup first skips every leading sample up to the point where the clock drops (the stale times rise among themselves, so only the last of them is higher than its successor). This is done once per reference. `lowerIndex` is reused for the search and position is interpolated between the two samples around the time.

Trimming those samples at recording time was the alternative. It would change every trace consumer and `coversLap` for a problem only this lookup has.

### 7. The ghost uses the displayed car's time

While following, the camera draws the car about 120 ms behind the stream. A ghost at the newest frame's time would look about 8 m too far ahead at 250 km/h. The camera's trail therefore also stores `lapTimeMs`, and the camera exposes the lap time that belongs to the drawn dot. Where that time runs backwards between two trail points (the line), it takes the newer value instead of interpolating.

### 8. Show the ghost only on laps that started at the line

On an out-lap the clock and the position don't describe the same lap, so the ghost would run away from a car in its box. It shows only when the current trace starts within `COVERAGE_START`, the lap has not touched the pit lane (its clock would include the pit time), and the time falls inside the reference trace. It also stays hidden for a new trace's first three samples, while the clock may still be the previous lap's: otherwise an out-lap's clock would flash the ghost elsewhere on the track for a frame or two at the line. After the reference finishes, it disappears instead of parking on the line.

### 9. A dot, not a second wedge

A hollow ring-like dot in the best-lap colour, smaller than the car and drawn beneath it, can't be confused with the white wedge. It has no heading or steering tick. The gate in `TrackMap/index.tsx` gains one term, the reference; everything else the ghost depends on already arrives with a frame or the follow animation.

## Risks / Trade-offs

- A lap wrongly judged valid is saved for good, with no reset control → cut detection from shared memory is authoritative on the game PC. Against a remote AC only the heuristic applies, and that remains a known limit.
- The all-time best may come from a different setup or grip level → accepted; the Best-lap tile and lap list still show today's pace.
- The browser may evict site data, or a phone and PC may hold different bests → accepted with the choice of browser storage.
- Leaving the session within a few frames of crossing the line can lose that lap, as it does today → accepted.
- IndexedDB has no automated test without a new dependency → comparison and lookup are pure and tested; persistence is a manual check.

## Open Questions

- none
