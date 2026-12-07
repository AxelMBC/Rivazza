# Turn the instrument cluster into a shift bar and readouts and add a live sector-delta strip

## 1. Shared wiring

- [x] 1.1 In `web/src/App.tsx`, resolve the reference once per render (`resolveReference(recordingsRef.current, lapHistoryRef.current)`), take `currentRef` from `useLapRecordings`, and pass `reference`, `subscribeFrame` to `InstrumentCluster` and `reference`, `division`, `currentRef`, `recordingsRef` to `LapTimes` (no `recVersion`: see 4.4)
- [x] 1.2 In `web/src/components/LapTimes/index.tsx`, compute the live delta from the passed `reference` instead of calling `resolveReference` itself (behaviour of the Delta tile unchanged)

## 2. Shift bar

- [x] 2.1 Add `web/src/components/InstrumentCluster/shiftLights.ts`: the segment count (15), `learnShift` / `shiftPointOf` (full-throttle upshift rpm, else the limiter rpm), `litSegments(rpm, shiftRpm)` (`floor(rpm / shiftRpm × 15)`, 0 when `shiftRpm` is null, clamped to 0..15), and the segment → color band mapping (1–7 good, 8–12 warning, 13–15 critical)
- [x] 2.2 Add `shiftLights.test.ts` beside it: null shift point → 0; 0 rpm → 0 and idle → at most 1; rpm at/over the shift point → 15; 2,500 rpm against 7,000 → 5 (all positive band); full-throttle upshift learns, also through neutral; part-throttle/downshift/leaving neutral don't; limiter stands in until the first upshift; the point only rises; over the demo recording every full-throttle upshift lights ≥ 14 segments
- [x] 2.3 Add `useShiftPoint(subscribeFrame, session)` in `InstrumentCluster/`: per frame, `learnShift` against the last forward-gear frame; reset when `session` changes; set state only when the shift point changes
- [x] 2.4 Add the `--animate-shift-flash` token and its `opacity` keyframes (400 ms, 1 → 0.35) to `web/src/index.css` `@theme`
- [x] 2.5 Add `ShiftBar.tsx`: 15 equal segments (`h-2`, `gap-0.5`, `rounded-sm`), unlit `bg-hairline`, lit by band, all `bg-redline` with `animate-shift-flash motion-reduce:animate-none` while `engineLimiterOn`; `role="img"` with an accessible name stating rpm and the shift state
- [x] 2.6 Show the current rpm beside the shift bar (`text-sm font-semibold tabular-nums` in a `w-20` box, `text-xs` unit), "–" without telemetry
- [x] 2.7 In `bridge/src/content/carAssets.ts`, resolve `maxRpm` from the `ui_car.json` power curve (highest rpm, numbers or strings, `null` below 1,000 or without a curve), with `carAssets.test.ts`; add the optional `maxRpm` to `SessionInfo` in `@rivazza/protocol` (no version bump) and set it in `bridge/src/session.ts`
- [x] 2.8 In the cluster, fall back to `session.maxRpm` when `useShiftPoint` has learned nothing
- [x] 2.9 Add `useLimiterLatch(subscribeFrame)` in `InstrumentCluster/`: on with any limiter frame, off 400 ms after the last one (timeout cancelled on cleanup), fed to `ShiftBar` instead of the throttled `engineLimiterOn` (review finding 1)

## 3. Cluster readouts

- [x] 3.1 Rewrite `InstrumentCluster/index.tsx` to Decision 1's layout: `ShiftBar` on top, then one `flex items-center gap-3` row with the gear (`text-5xl leading-none font-bold tabular-nums`, `formatGear`), the speed group (`text-2xl font-semibold` value + `text-xs` unit, speed delta beneath), and at `ml-auto` the existing telltale row and the pedal lamps side by side; keep `useFitScale`, the hover group and the tyre overlay toggle
- [x] 3.2 Speed delta: `Math.round(telemetry.speedKmh − sampleNear(reference.samples, telemetry.normalizedPos).speedKmh)` with a sign, `text-xs text-ink-secondary`, labelled "vs best"; neutral placeholder when there is no reference, no nearby sample or no telemetry
- [x] 3.3 Delete `InstrumentCluster/AnalogGauge.tsx` and `web/src/lib/speedScale.ts`, and the `RPM_MAX` / `REDLINE_FROM_RPM` constants
- [x] 3.4 Compact `TyreOverlay.tsx` to one line per wheel (Decision 7): `px-2 py-1` tiles, label `text-xs`, slip `text-sm font-semibold` with the existing grading, load `text-xs`; car layout unchanged

## 4. Live sector-delta strip

- [x] 4.1 Add `web/src/components/LapTimes/sectorDeltas.ts`: from the division bounds, current-lap, previous-lap and reference sector times and the current position, return one cell per sector `{ deltaMs, source: "current" | "previous" | null }` (all `null` without a reference) and the readout (last completed current-lap sector, else the previous lap's last sector, else null)
- [x] 4.2 Add `sectorDeltas.test.ts` beside it: gain and loss signs; a sector the current lap doesn't cover falls back to the previous lap; no previous value → null; no reference → every cell null and no readout; readout before and after the first completed sector; the previous lap being the reference → zero deltas
- [x] 4.3 Add `LapTimes/SectorStrip.tsx`: tile matching `TimeTile` (`rounded-lg border border-edge bg-surface px-4 py-2`), label "Sectors" with the readout (`sectorLabel` + `formatDelta` in the cell's color; "No reference lap" in `text-ink-muted` without one); cells in an equal-width grid (`repeat(n, minmax(0, 1fr))`, `gap-0.5`, `h-7`, `rounded-sm`) styled per Decision 3; current sector (`sectorIndexAt`) with `ring-1 ring-ink`; each cell an inline-size container hiding its number below 2.75rem, with an `aria-label` of "<sector> <delta>"
- [x] 4.4 Memoize per Decision 5: reference sector times on the reference and the division, previous-lap sector times on the `latestComplete` recording object and the division (its identity changes exactly when a new complete lap is stored, so the version counter isn't needed and oxlint's exhaustive-deps stays quiet); current-lap sector times per render from `currentRef.current`
- [x] 4.5 Render `SectorStrip` as the first, `col-span-2` row of the `LapTimes` grid

## 5. Docs

- [x] 5.1 In `CLAUDE.md`, correct the car-assets paragraph: `topSpeedKmh` is still resolved and sent but no longer read by the web (removal is a pending follow-up)

## 6. Verification

- [x] 6.1 Run `/axl:verify`
- [x] 6.2 In AC, in a stock street car (MX-5 ND), drive gently out of the pits: the bar lights its first green segments from the start and grows with rpm (≈5 of 15 at 2,500 rpm); in the 296 GT3 the bar stays dark until the first full-throttle upshift (or limiter hit), then is fully lit right as each full-throttle upshift happens; the rpm number tracks the engine; on the limiter it pulses red (steady red with Windows' "Show animations" turned off)
- [x] 6.3 Complete a valid lap, then on the next lap watch the sector strip: each cell turns green or yellow with a signed number as you leave that sector, cells ahead show the previous lap's values subdued, your current sector is outlined, and the readout names the sector just completed with its delta
- [x] 6.4 On the same lap, check the speed delta under the speed: it shows a signed km/h against the best lap, and a placeholder on the first lap of the session
- [x] 6.5 At 1920×1080 and 1366×650: the cluster is one shift bar plus one readout row, the sidebar doesn't scroll, the G-force card is taller than before, and hovering the cluster shows all four tyres in the overlay without clipping; note whether the G-force meter shows at 1366×650
- [x] 6.6 At 375×667 (browser device emulation, demo build): the whole cluster fits its third of the fold, and the sector strip sits above the lap tiles below the map
