## Why

The dashboard says where on the lap time is won or lost, but not what the driver did to cause it. In the committed Imola recording nearly every brake release goes from 90% to off in under 100 ms, a habit no current readout names and the driver's own best lap shares, so comparing against that lap can't reveal it.

## What Changes

- A new **last-corner card** in the sidebar grades each braking zone just after the car leaves the corner, and holds the result until the next one is graded, so it can be read on the following straight.
- It shows the corner's name and the time won or lost there against the reference lap, a **brake release** verdict judged against a fixed target, the brake point and minimum speed against the reference lap, and the coasting time between brake and throttle.
- Corners are detected from the pedals and speed, so the card works on every track, with or without named sections.
- Recorded lap samples also carry lateral G, which separates a release made while turning from one made in a straight line.
- The sidebar gains one fixed-height element. The G-force card gives up that height, so on short windows (1366×650) the G-force meter hides, as the current spec already allows.

## Capabilities

### New Capabilities

- `corner-feedback`: corner detection from driver inputs, the last-corner card, its release verdict and its comparison with the reference lap.

### Modified Capabilities

- `racer-dashboard`: "Motorsport visual restyle" and "Phone layout keeps the cluster and track map on the first screen" (the card's place in both layouts).
- `lap-telemetry-recording`: "Full-rate per-lap telemetry capture" (samples also record lateral G).

## Out of Scope

- Sound cues, and any feedback shown during the corner itself.
- A history or per-lap summary of corner grades, and marking them on the track map or the analysis traces.
- Grading corners taken without braking, throttle application on exit, steering smoothness, or tyre slip.
- User-adjustable thresholds.
- Any bridge or wire-format change.

## Impact

- New `web/src/components/LastCorner/`: the card, its hook, and the pure detection and grading modules with tests over the Imola recording.
- `web/src/hooks/useLapRecordings.ts`: `LapTelemetrySample` gains lateral G (about 10% more memory per stored lap), and the frame-to-sample mapping is exported.
- `web/src/App.tsx`: one more sidebar row.
- `web/src/lib/lapAnalysis.test.ts`: its sample helper gains the new field.
- `CLAUDE.md`: one paragraph on the card. No new dependency, canvas or repaint input. The demo recording stays valid.
