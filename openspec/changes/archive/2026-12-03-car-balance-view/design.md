## Context

The wheel-slip car glyph (`InstrumentCluster/CarSlipGlyph.tsx`, a 48×82 SVG) sits between the THR
and BRK lamps in the cluster's right column. Its tyres light on `tyreSlip` through
`useWheelSlipLamps` (hysteresis, `SLIP_ON` 1.2 / `SLIP_OFF` 0.9, `SLIP_CRITICAL` 3 in
`InstrumentCluster/constants.ts`). `wheelLoad` reaches the page in every frame but is only read by
`TyreOverlay`, the cluster's hover panel.

The G-force card (`DriverInputs/`) holds a dirty-gated canvas meter over the steering row. It is
the sidebar's only elastic element, and the meter hides under a `[@container(max-height:160px)]`
query on the card's container (1366×650 leaves it ~68 px). The meter's dot sits toward the outside
of a corner and up under braking (racer-dashboard, "G-force meter").

`wheel-slip-lamps` (archived) rejected the meter's centre for the slip glyph for two reasons: the
meter is hidden under 160 px, and slip would become a repaint input to the dirty-gated canvas.
Decisions 2 and 3 answer each one.

## Goals / Non-Goals

**Goals:** one place where the driver reads G load, weight transfer and tyre slip together; slip
warning visible at every card size; no new canvas or repaint input.

**Non-Goals:** understeer/oversteer (needs `slipAngle`, unverified in AC); moving the hover
overlay; reusing the freed cluster slot.

## Decisions

### 1. The car is drawn behind the meter, scaled to it

`GForceMeter` gains an optional `children` slot rendered in an absolutely positioned layer behind
the canvas, inside a `relative` wrapper that takes the canvas's current `flex-1` box. The canvas
already clears to transparent, so the car shows through the rings. `DriverInputs` passes the glyph.

The glyph's SVG fills that layer with `preserveAspectRatio="xMidYMid meet"` and a square viewBox
centred on the car, so it centres and scales on the same square the canvas uses for its radius
(`min(width, height) / 2 - 6`; the 6 px edge inset is ignored, a ~3% size difference). Car length
is about 1.1 × the meter radius: on the starting 2.5G edge the front axle lands near 0.7G above
centre and every tyre centre inside the 1G ring (0.4 × radius). The ring scale may grow later; the
car stays sized to the meter, not to the rings, so it never jumps.

The car is drawn quieter than today (chassis in the outline colour at reduced opacity) so the
rings, path and dot stay on top visually.

*Alternative rejected:* drawing the car inside the canvas. It would make `wheelLoad` and slip
repaint inputs to the meter's dirty gate and put a React-state signal into a ref-driven rAF loop.
The SVG re-renders with the throttled telemetry state exactly like the current glyph.

### 2. A compact copy leads the steering row when the meter hides

Two copies of the glyph render: the backdrop one inside the meter's wrapper, hidden with the meter
by the existing container query, and a compact one at the start of the steering row that is
visible only under that same query (`hidden [@container(max-height:160px)]:block` or equivalent),
sized `h-full` against the row, capped at the current `h-18`. At 1366×650 the card's inner height
is ~36 px, enough to read four lit tyres.

*Alternative rejected:* moving the glyph back into the cluster when the meter hides. The cluster
can't query the G-force card's container, so it would need a ResizeObserver in `DriverInputs` and
state lifted through `App` into the cluster, or a viewport media query that only approximates the
slot height. The compact copy uses the one container query that already decides the meter's
visibility, so the two can never disagree.

`useWheelSlipLamps` is called once in `DriverInputs`; both copies take its lamps and the frame's
slip and load as props. Two ~10-element SVGs re-rendering at ~30 Hz is the same order of cost as
today's single glyph.

### 3. Load shading is a pure share-to-opacity map with CSS easing

A pure `tyreLoadShares(wheelLoad): number[]` returns each wheel's share of the frame's total, or
four quarters when the total isn't positive. `tyreLoadOpacity(share)` maps it linearly so a 0.25
share gives 0.5 and 0.5 or more gives 1, floored at `LOAD_OPACITY_FLOOR` (~0.12) so an unloaded
tyre stays visible. Both live in `DriverInputs/tyreLoad.ts` with a `node:test` file beside it.

Shares, not newtons: downforce raises every wheel's load with speed, and an absolute scale would
brighten the whole car on a straight and say nothing about transfer. The share keeps the car's
static distribution visible (a rear-heavy car shows brighter rears at rest), which is the truth the
driver should learn against.

*Alternative rejected:* intensity relative to a calibrated static share per car. It needs a
calibration phase and state, and the baseline itself moves with fuel and downforce.

Easing is a `fill-opacity` CSS transition of ~100 ms on each tyre. It stops single-frame kerb
spikes from flashing without adding the EMA state `useInputHistory` keeps for G.

Colour: unlit tyres use the primary text colour (`ink`, white), so the accent blue stays reserved
for the meter's dot and its trail, which cross the car. A lit tyre's warning/critical fill replaces
the shading, because the slide is the more urgent signal and a stroke-only cue would vanish at the
compact size.

*Alternative rejected:* shading in the accent colour (the dot's colour, "where the load is"). The
trail is drawn in the same blue over the car, so blue tyres and the trail blur into one shape.

### 4. Shared slip constants move to `web/src/lib/`

With the glyph and hook in `DriverInputs/` and `TyreOverlay` staying in `InstrumentCluster/`, both
features read `SLIP_ON`, `SLIP_CRITICAL` and `WHEEL_LABELS`. Features don't import from each other,
so `InstrumentCluster/constants.ts` becomes `web/src/lib/wheelSlip.ts` (its comments travel with
it). `CarSlipGlyph.tsx` and `useWheelSlipLamps.ts` move to `DriverInputs/`; the glyph is renamed
`CarBalanceGlyph` since it now shows load too.

### 5. Mock load is derived from the mock's own signals

`mock-ac.js` writes no G and no load today, so the shading would sit at the quarter-share fallback
under the mock. It writes `wheelLoad` at offset 180 from a static ~2500 N per wheel plus
longitudinal transfer from its brake and gas signals and lateral transfer from `steerAngle`,
moving load between wheels so the total stays constant and clamping at zero.

## Risks / Trade-offs

- [The car clutters the meter's centre, where the dot spends most of its time] → reduced-opacity
  chassis; the dot and path are drawn on the canvas above it. If it still reads as noise in the
  manual check, drop the chassis opacity further before touching layout.
- [Load shading reads too subtle on a 0.4–0.6 share swing] → the linear map puts a 0.25→0.35 shift
  at 0.5→0.7 opacity; tune the slope constant during the manual check, no spec change needed.
- [The compact copy at ~36 px makes load shading unreadable] → accepted: at that size it is a slip
  warning; the full view returns on any taller viewport.
- [The demo build has no game behind it] → the committed Imola recording carries real `wheelLoad`
  values, so the shading works in the demo build too.

## Open Questions

- none
