## Why

Weight transfer and front/rear grip are the concepts a new sim driver most needs to see, and the
dashboard splits them: the G-force meter shows the load the driver feels, the wheel-slip car glyph
sits in the cluster, and the per-wheel load (`wheelLoad`, already in every frame) is only reachable
as numbers in the cluster's hover overlay. The meter's dot already moves the way weight moves
(up under braking, toward the outside of a corner), so a nose-up car drawn behind it shows which
tyres are carrying the car, and which are sliding, in one glance.

## What Changes

- The wheel-slip car glyph moves out of the instrument cluster into the G-force card, drawn behind
  the meter's rings and dot, centred on zero G with its nose up.
- Each tyre that isn't sliding is shaded in the primary text colour (white) with an intensity proportional to its
  share of the car's total wheel load, so braking brightens the fronts, throttle the rears and a
  corner the outside pair. A sliding tyre keeps today's warning/critical fill, which overrides the
  shading.
- Where the card is too short for the meter (the existing ~160 px container threshold), the meter
  still hides, but a compact copy of the car sits at the start of the steering row, so the slip
  warning never disappears.
- The cluster's THR and BRK lamps stand side by side beneath the telltale row, with nothing
  between them.
- The mock writes per-wheel load derived from its own pedal and steering signals, so the shading
  can be checked without the game.

## Capabilities

### New Capabilities

none

### Modified Capabilities

- `racer-dashboard`: Wheel slip lamps (placement and colouring), Pedal input lights, Cluster
  height follows the speedometer, Motorsport visual restyle (supporting card contents), Phone
  layout (cluster contents); adds Tyre load shading.
- `extended-telemetry`: adds Mock produces wheel load.

## Out of Scope

- An understeer/oversteer indicator. It needs per-axle slip angle; RTCarInfo carries `slipAngle`
  at offset 100 but the parser doesn't decode it, and other fields in that block are left at zero
  by AC. Confirming AC fills it is a separate spike, and a change of its own if it does.
- Moving the hover tyre overlay off the instrument cluster. It stays where it is, with its slip
  grading still tied to the lamps' threshold.
- Using the cluster slot the glyph leaves for anything new.
- Any change to the G-force meter's canvas, scale, smoothing or dirty gate.

## Impact

- `web/src/components/DriverInputs/`: the card composes the car behind the meter and in the
  steering row; `GForceMeter` gains a backdrop slot (JSX only, rAF loop untouched).
- `web/src/components/InstrumentCluster/`: `CarSlipGlyph` and `useWheelSlipLamps` move to
  `DriverInputs/`; the slip thresholds and wheel labels move to `web/src/lib/` because both
  features read them.
- `bridge/scripts/mock-ac.js`: writes `wheelLoad` at RTCarInfo offset 180.
- No protocol change: `wheelLoad` and `tyreSlip` are already on the wire.
