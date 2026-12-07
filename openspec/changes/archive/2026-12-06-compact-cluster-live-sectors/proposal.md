## Why

The top of the sidebar spends most of its height repeating what the car's own dash and AC's HUD already show (an analog speedometer and a tachometer fixed at 0–10,000 rpm, wrong for nearly every car) while the one thing a coach asks for, *where on this lap am I winning or losing time*, is visible only after the lap, behind a hover. The data to answer it live is already on the web side.

## What Changes

- The instrument cluster becomes a compact strip: a full-width segmented **shift bar** on top, then one readout row with the **gear** (the cluster's largest numeral), the digital **speed** with a **speed delta vs the reference lap** at the same track position, the ABS/TC/PIT telltales and the THR/BRK lamps.
- The shift bar is a guide across the whole rev range: it lights from zero rpm and fills at the car's shift point, **learned from the telemetry** (the highest rpm on the last frame before a full-throttle upshift, even through a neutral step; else the limiter rpm), with the top of the car's power curve from `ui_car.json` as the scale until something is learned. So it fits every car with no per-car data, shows gentle street driving in its first green segments, and fills exactly where the automatic gearbox or the driver shifts. A digital rpm readout sits beside it. It pulses at no more than 3 Hz on the limiter (steady under reduced motion).
- Both analog dials (`AnalogGauge`) and the speed-scale helper are removed. **BREAKING** for the spec's "speedometer is the dominant gauge" rule.
- A new **live sector-delta strip** heads the lap-timing block: one equal-width cell per sector of the session's division, each showing what the current lap gained or lost against the reference lap in that sector (green/yellow with a signed number), carrying the previous lap's values over (subdued) for sectors not yet driven, marking the sector the car is in, and naming the last completed sector with its delta.
- The tyre overlay is re-laid out compactly to fit the shorter cluster.
- The height freed (about 75 CSS px on desktop, net of the new strip) goes to the G-force card, which is the sidebar's only flexible element.

## Capabilities

### New Capabilities

- `live-sector-delta`: the per-sector gain/loss strip for the lap in progress, against the live delta's reference lap.

### Modified Capabilities

- `car-spec-resolution`: the bridge also resolves the car's rev range (`maxRpm`) from its `ui_car.json` power curve.

- `racer-dashboard`: "Instrument cluster with gear, RPM bar, and speed" (dials replaced by shift bar, gear and speed readouts, speed delta); "Status lights for driving aids and pit" and "Pedal input lights" (placement in the readout row); "Cluster height follows the speedometer" (removed, replaced by a compact-height rule); "Motorsport visual restyle" and "Phone layout keeps the cluster and track map on the first screen" (new cluster contents, sector strip in the timing block); "Hover-revealed tyre detail overlay on the instrument cluster" (fits the compact cluster).

## Out of Scope

- Removing `topSpeedKmh` and the bridge's top-speed resolution (`car-spec-resolution`, `bridge/src/content/carAssets.ts`). After this change nothing on the web reads it, but removing a wire field bumps `PROTOCOL_VERSION`, which invalidates the committed Imola demo recording until it is re-recorded. It is a follow-up change of its own.
- Reading the car's max rpm from AC's static shared-memory page. The power curve covers stock cars and the learned shift point covers the rest, with no new shared-memory offset.
- A next-corner brief (reference entry/min speed and gear for the upcoming section).
- Any change to the live delta tile, the analysis panel, the track map's sector labels or the theoretical best.

## Impact

- `web/src/components/InstrumentCluster/`: `index.tsx` rewritten; `AnalogGauge.tsx` deleted; new `ShiftBar.tsx` and pure `shiftLights.ts` (+ test); `TyreOverlay.tsx` compacted; `PedalLamp.tsx` unchanged.
- `web/src/lib/speedScale.ts` deleted (its only consumer was the speedometer).
- `web/src/components/LapTimes/`: new `SectorStrip.tsx` and pure `sectorDeltas.ts` (+ test); `index.tsx` renders the strip.
- `web/src/App.tsx`: passes `division`, the in-progress recording (`currentRef` from `useLapRecordings`) and the recordings to the cluster and the timing block.
- Bridge: `content/carAssets.ts` also resolves `maxRpm` from the `ui_car.json` power curve, sent on `session` as an optional, additive field (`@rivazza/protocol`, no `PROTOCOL_VERSION` bump, the demo recording stays valid). No new canvas, repaint input or dependency.
- `CLAUDE.md`: the car-assets paragraph says `topSpeedKmh` scales the speedometer; it gets corrected.
