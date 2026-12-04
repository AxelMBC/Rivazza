# Show weight transfer and wheel slip on a car behind the G-force meter

## 1. Shared slip constants

- [x] 1.1 Move `InstrumentCluster/constants.ts` to `web/src/lib/wheelSlip.ts` (comments included) and repoint `TyreOverlay` and the slip glyph and hook at it

## 2. Load shading

- [x] 2.1 Add `DriverInputs/tyreLoad.ts` with `tyreLoadShares(wheelLoad)` (share of the frame's total; four quarters when the total isn't positive) and `tyreLoadOpacity(share)` (0.25 → 0.5, ≥ 0.5 → 1, floored at `LOAD_OPACITY_FLOOR`)
- [x] 2.2 Add `DriverInputs/tyreLoad.test.ts`: even load gives quarters, a zero or negative total gives quarters, front-heavy load gives larger front shares, a zero-load wheel maps to the floor, scaling every load by the same factor leaves the shares unchanged

## 3. Car glyph in the G-force card

- [x] 3.1 Move `CarSlipGlyph.tsx` and `useWheelSlipLamps.ts` to `DriverInputs/`, renaming the component `CarBalanceGlyph`
- [x] 3.2 `CarBalanceGlyph` takes `lamps`, `slip` and `wheelLoad`: unlit tyres fill with the `ink` colour at `tyreLoadOpacity` of their share, with a ~100 ms `fill-opacity` transition; lit tyres keep the warning/critical fill; no telemetry keeps the muted state; the chassis drops to reduced opacity
- [x] 3.3 Give the glyph a square, car-centred viewBox with `preserveAspectRatio="xMidYMid meet"` and a size prop or class so it can fill a box or cap at `h-18`
- [x] 3.4 `GForceMeter` wraps its canvas in a `relative` `flex-1 min-h-0` box and renders `children` in an absolute layer behind the canvas; its rAF loop and dirty gate stay untouched
- [x] 3.5 Size the backdrop car so its length is about 1.1 × the meter radius (front axle near 0.7G on the starting scale, every tyre centre inside the 1G ring)
- [x] 3.6 `DriverInputs` calls `useWheelSlipLamps` once, passes the backdrop glyph to `GForceMeter`, and puts the compact glyph at the start of the steering row, visible only under the existing `max-height:160px` container query

## 4. Cluster

- [x] 4.1 Remove the glyph and `useWheelSlipLamps` from `InstrumentCluster/index.tsx`; THR and BRK stand side by side, centred beneath the telltale row

## 5. Mock

- [x] 5.1 `mock-ac.js` writes `wheelLoad` at offset 180: ~2500 N static per wheel, forward transfer from brake, rearward from gas, outside transfer from `steerAngle`, constant total, clamped at zero

## 6. Verification

- [x] 6.1 Run `/axl:verify`
- [x] 6.2 In AC on a straight, brake hard: the meter's dot rises toward the car's nose and the two front tyres brighten while the rears dim; on the exit, full throttle brightens the rears
- [x] 6.3 In AC through a right-hander at the limit: the dot moves left and the left tyres brighten; push past the limit and the sliding tyres switch to warning/critical, matching the cluster's hover overlay
- [x] 6.4 At 1920×1080 the car sits centred behind the rings, the meter stays circular and the cluster shows THR and BRK side by side with no glyph; at 1366×650 the meter hides and the compact car leads the steering row, lighting a tyre when it slides
- [x] 6.5 On a phone-width viewport (375×667) the cluster fold shows no car glyph and the G-force card below the fold shows the car behind the meter
