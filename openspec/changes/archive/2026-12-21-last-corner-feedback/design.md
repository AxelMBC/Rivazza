## Context

Every input this needs is already on the web side. `useLapRecordings` stores full-rate samples per lap, `resolveReference` picks the reference lap, `interpolateTimeAt` aligns laps by position, and `sectorIndexAt` / `sectorLabel` name a position. The sidebar's G-force card is its only flexible element.

The rules below were prototyped on `web/public/demo/imola.json` (an F1 car, wheel, ABS, TC and auto-blip on). They grade 47 corners over its laps. Releases there run about 40–85 ms with one of 267 ms, and coasting is typically 200–260 ms.

The driver has the dashboard on a second screen and an analog brake pedal.

## Goals / Non-Goals

**Goals:** name the braking habit behind a lost tenth, readable in one glance on the next straight, on any track and car.

**Non-Goals:** live guidance inside the corner; a complete driving coach; a judgement on brake point or minimum speed, which trade against each other.

## Decisions

### 1. Grade after the corner, not during it

The card updates once, at corner exit. A live trail-braking gauge was rejected: the driver can't read a second screen while turning in, and the G-force meter's 2 s trail already draws the live shape.

### 2. A fixed target for release, the reference lap for everything else

The reference is the driver's own best lap. If that lap also dumps the brake, a relative release reads "same as best" and hides the problem. Release is therefore absolute. Brake point, minimum speed and time have no universal target, so they are relative. Coasting is shown as measured, with a fixed warning at 300 ms, above this driver's usual 200–260 ms.

### 3. Detect corners from the pedals, not from track sections

Sections exist only where a track ships `sections.ini`, and one section can hold two braking zones. They are used only for the name.

### 4. Throttle must be held for 100 ms

Auto-blip raises `gas` on downshifts, during and just after braking. Taking the first `gas ≥ 0.1` put the recording's typical coasting time near 100 ms; requiring 100 ms of sustained throttle moves it to 200–260 ms. 150 ms gives almost the same result, so the shorter wait is used.

### 5. One pure stepper for both laps

`corner.ts` exports `stepCorner(open, sample)`, returning the open corner and, when one ends, the finished one. The hook feeds it live samples; `cornersOf(samples)` folds it over the reference recording. Both take `LapTelemetrySample`, so the live path maps frames with the same `toSample` that `useLapRecordings` uses (exported from there).

That is why lateral G joins the sample instead of staying live-only: one shape, one code path, about 10% more memory on a store of about 20 MB at worst. `inPit` is not recorded, so the hook handles the pit lane, the line and restarts by discarding the open corner before stepping. It uses `classifyLapTransition` for restarts and ticks, plus the same backwards-position check as the recorder, because the position wraps a frame or two before the lap counter ticks.

### 6. Compare once, when the corner ends

`gradeCorner(corner, currentSamples, reference)` runs in the frame listener, where the in-progress recording still belongs to the corner's lap, and the result goes into state. Computing it at render time would read the wrong lap after the next line crossing. The hook reads the current reference through a ref and caches `cornersOf(reference)` by recording identity.

The corner time runs from the earlier brake point. Starting at the driver's own would drop the gain from braking later. The driver's end time comes from the corner itself, since the recorder may have skipped the newest frame under its minimum step.

Brake-point distance is the path length along the reference lap's samples between the two positions, so no track length is needed.

### 7. Component and layout

`web/src/components/LastCorner/` holds `index.tsx`, `useLastCorner.ts`, `corner.ts` and `gradeCorner.ts`; nothing else consumes them. The card is a sidebar tile like `SectorStrip` (`rounded-lg border border-edge bg-surface px-4 py-2`) with three rows: name and corner time, release, then a three-column row of brake point, minimum speed and coasting. The empty state fills the same three rows.

In `App.tsx` the desktop grid becomes `lg:grid-rows-[auto_auto_auto_minmax(0,1fr)_auto]`: the card takes row 3, `DriverInputs` starts at row 4, `TrackMap` spans four rows, and `LapAnalysis` moves to row 5.

## Risks / Trade-offs

- The 150 ms and 400 ms targets are coaching judgements, checked only against one driver in one car. → Named constants in one module; a manual check covers a second car.
- Some corners are rightly taken without trail braking. → "Before turn-in" stays neutral, and the corner time beside it shows whether the choice paid off.
- With ABS on, full pressure into the corner carries little penalty, so better releases may not gain time at once. → The verdict judges the input, not the time.
- A corner that spans the start/finish line is never graded. → Accepted; joining two laps' clocks isn't worth it for the few tracks affected.
- The G-force meter hides at 1366×650. → The driver chose the card over the meter there.

## Open Questions

- none
