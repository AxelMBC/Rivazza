## Context

The sidebar's top card is two `AnalogGauge` dials (`web/src/components/InstrumentCluster/index.tsx`): a speedometer
scaled from `topSpeedKmh` and a tachometer hard-coded to 0–10,000 rpm with the redline from 8,500 (wrong for every car
that doesn't rev to exactly that; the Ferrari SF25 in the demo recording reaches 12,987 rpm). Both repeat the car's own
dash. The card is about 260 CSS px tall on desktop, and its height is set by the speedometer.

Everything a live coaching readout needs is already on the web side. `useLapRecordings` exposes the in-progress lap
(`currentRef`, samples with `pos`, `timeMs` and `speedKmh`), `resolveReference` names the live delta's reference lap,
`sectorTimes` turns a recording into per-sector times and returns `null` for sectors it doesn't cover,
`sessionDivision` gives the one shared division, and `sectorIndexAt` / `sectorLabel` locate and name a sector.

Constraints that shape the layout:

- The desktop sidebar is 24rem wide (352 px of content inside `p-4`) and must fit 1366×650 to 1920×1080 with no
  scroll. The G-force card is the only flexible element, and it hides its meter below a 160 px slot.
- The phone fold gives the cluster one third of the fold (at least 128 px), and `useFitScale` scales its content down to fit.
- Information reveals are hover-only in live builds (`Information reveals are focus-safe`).
- The design tokens are in `web/src/index.css` `@theme`. The app already uses more than six type sizes
  (`0.6rem`, `0.65rem`, `xs`, `sm`, `base`, `lg`, `xl`, `2xl`). That's existing debt, and this change must not widen it by more than one size.

## Goals / Non-Goals

**Goals:** a cluster that shows only what the car's dash doesn't (a shift bar right for this car, gear, speed against
the best lap), a live per-sector gain/loss strip, and the freed height given to the G-force card. No new canvas, repaint input or protocol bump; one
additive, optional bridge field (`maxRpm`).

**Non-Goals:** removing `topSpeedKmh` (a follow-up change, since it needs a protocol bump and a demo re-record), reading
`maxRpm` from shared memory, and a next-corner brief.

## Decisions

### 1. Readouts replace both dials, not just the tachometer

Shrinking only the tachometer into a rev strip frees its third of the card, about 120 px wide. That's too narrow for anything
worth showing, so it recovers space without using it. Dropping both dials turns the card into a ~116 px strip and frees
the full width. `AnalogGauge.tsx` and `web/src/lib/speedScale.ts` lose their only consumers and are deleted.

Layout, desktop (352 px content):

```
┌ cluster card · p-3 lg:p-4 ─────────────────────────────────┐
│ ▮▮▮▮▮▮▮▮▮▮▯▯▯▯▯ shift bar · 15 seg · h-2 · gap-0.5  11190 rpm │
│                                          (gap-3)            │
│  6      173 km/h          ABS  TC  PIT      ▮  ▮            │
│         +4 vs best                         THR BRK          │
└─────────────────────────────────────────────────────────────┘
┌ sector tile · px-4 py-2 ────────────────────────────────────┐
│ SECTORS                               Tosa −0.12            │
│ [−0.08][+0.03][−0.21][▒▒▒▒▒][     ][     ][     ][     ]    │
└─────────────────────────────────────────────────────────────┘
[ LAP 4      0:48.885 ] [ DELTA          −1.40 ]
[ LAST LAP   1:30.839 ] [ BEST LAP    1:30.839 ]
```

Readout row: `flex items-center gap-3`. Gear and the speed group sit on the left, then `ml-auto` for the telltales and
the pedal lamps. Row height is set by the pedal lamps (48 px lamp + label ≈ 4rem). Cluster content ≈ 1.25rem bar row
(the rpm readout's line) + 0.75rem gap + 4rem row ≈ 6rem, inside the 8rem cap with room for the tyre overlay (Decision 7).

### 2. Typography and spacing reuse the existing scale

- Gear: `text-5xl leading-none font-bold tabular-nums`, the one new size and the cluster's largest numeral. It is read at a
  glance from the cockpit, so it is the display size. The tach's `text-xl` gear goes away, and the speed unit's `text-[0.65rem]` becomes `text-xs`.
- Speed: `text-2xl font-semibold tabular-nums`, the same size and weight as the timing tiles' values, so the sidebar's
  primary numbers share one size. The unit is `text-xs text-ink-muted`.
- RPM: `text-sm font-semibold tabular-nums` in a fixed `w-20` box right of the bar, so the bar doesn't shift as digits
  change; unit `text-xs text-ink-muted`.
- Speed delta, labels and captions: `text-xs`. Labels follow `TimeTile`: `uppercase tracking-wide text-ink-muted`.
- Spacing stays on the scale already in use: card padding `p-3 lg:p-4`, `gap-3` between groups, `gap-1`/`gap-2` within
  them, sector tile `px-4 py-2` with `mt-1` between label and cells like `TimeTile`.
- Every size is in rem through Tailwind, so the user's font size setting scales the cluster. On phones `useFitScale` keeps it within its third.

### 3. Colour and contrast, computed against the tokens

| Element | Fill | Text | Ratio |
| --- | --- | --- | --- |
| Gained (current lap) | `bg-good` | `text-page` | 5.8:1 |
| Lost (current lap) | `bg-warning` | `text-page` | 10.6:1 |
| Neutral (rounds to 0.00) | `bg-hairline` | `text-ink-secondary` | 7.7:1 |
| Carried over, gained | `bg-good/20` over `surface` | `text-ink-secondary` | 7.4:1 |
| Carried over, lost | `bg-warning/20` over `surface` | `text-ink-secondary` | 6.3:1 |
| Inert / no value | `bg-hairline` | no number | n/a |
| Current sector | `ring-1 ring-ink` on the cell | n/a | n/a |

Lowering the whole cell's opacity for carried-over cells would also lower the number's contrast below 4.5:1, so subdued cells get a 20%
fill and the secondary text color instead. Shift-bar segments: unlit `bg-hairline`; lit segments 1–7 `bg-good`, 8–12 `bg-warning`,
13–15 `bg-critical`; limiter: all `bg-redline`.

The sign in the number (`formatDelta`, "−0.12" / "+0.03") is the non-color signal. Where the number is hidden
(Decision 5), each cell's `aria-label` carries "<sector> <delta>" and the readout carries the last one.

### 4. The shift bar is a whole-range guide that fills at a learned shift point, at the full frame rate

**What it's for.** The bar is a guide, not a precise shift light: a reference for where to shift while learning to
drive a manual street car slowly, and for watching where someone else shifts. Precise race shifting uses the wheel's
own rev LEDs (a Logitech G923 here) or the in-car dash. So the bar runs from **zero** rpm up to the shift point:
gentle driving lights the first green segments (an economy shift at 2,500 of 7,000 rpm lights 5 of 15), and shifting
at the shift point fills it. The first cut's window of `[0.75 × limit, limit]` stayed dark below three quarters of the
range, which read as lag on every corner exit and was useless for street driving; a `[0.6 × point, point]` window
in between still stayed dark at economy rpm.

**The shift point**, in order of preference:
1. The highest `rpm` on the last frame before a full-throttle upshift (gear + 1 from a forward gear, `gas` ≥ 0.9 on
   that frame). The comparison is against the last frame *in a forward gear*, not the previous frame: a live recording
   of the AC Friends Ferrari 296 GT3 shows the gear field passing through neutral for 3–9 frames on every shift
   (3rd → N → 4th), so a frame-to-frame +1 never fires on that car. Taking the maximum makes a part-throttle
   short-shift harmless.
2. The highest `rpm` on a frame with `engineLimiterOn`.
3. The session's `maxRpm`: the top rpm of the car's `ui_car.json` power curve, resolved by the bridge
   (`content/carAssets.ts`) beside the top speed. It gives the bar a scale from the first frame, which gentle driving
   needs, since it never upshifts at full throttle or hits the limiter. 136 of the 137 installed cars with a
   `ui_car.json` have one (MX-5 ND 7,000, GT86 7,250, Abarth 500 6,500); the 296 GT3 mod ships `[[0, 0]]`, which is
   read as `null`. It is an optional, additive wire field, so no `PROTOCOL_VERSION` bump and the demo recording stays
   valid (it falls back to learning).

Why learned values outrank the curve: the limiter rpm used alone was wrong as the full mark. The demo's automatic
gearbox upshifts at 11,131–11,215 rpm in every gear while the limiter fires at 12,673; the 296 GT3 live upshifts at
7,089–7,101 while a "limiter" of 7,992 was learned on a downshift blip, which put the shift at segment 8, the first
yellow. Replayed through rule 1, every full-throttle upshift after the first fills 14–15 segments, in the demo and live.

Both learned values come from `subscribeFrame` (every frame, like `useLapRecordings`), not from the ~30 Hz state: an
upshift is a one-frame gear step, and in the demo the limiter is on for exactly **one** frame of 22,391 (frame 45,
12,673 rpm), either of which the throttled state can skip. `useShiftPoint(subscribeFrame, session)` in
`InstrumentCluster/` keeps them and the last forward-gear frame in effect locals and sets state only when the shift
point changes, a handful of times per session; the cluster falls back to `session.maxRpm` when it returns `null`.

The arithmetic is pure, in `InstrumentCluster/shiftLights.ts` and unit-tested (including a replay of the demo
recording, where every full-throttle upshift lights at least 14 of 15 segments): `learnShift(learned, lastForward,
frame)`, `shiftPointOf(learned)`, and `litSegments(rpm, shiftRpm)` → `floor(rpm / shiftRpm × 15)` clamped to 0..15,
`0` when `shiftRpm` is `null`. The current rpm is also shown as a number beside the bar.

Alternatives it beat:
- **The limiter alone** (the first cut): fills ~1,500 rpm after an automatic gearbox has already shifted.
- **AC's static page `maxRpm`**: the limiter for every car, mods included, but same-PC only and at an offset that
  couldn't be verified with the game closed; the power curve covers the street cars this is for.
- **The car's `drivetrain.ini` `[AUTO_SHIFTER] UP`**: the exact automatic shift rpm, but packed inside the encrypted
  `data.acd` for most cars.
- **Session's highest observed rpm as a scale**: at idle the observed peak is ~900 rpm, so the bar would read full
  while the car stands still.

The limiter pulse is an animation token in `@theme`: `--animate-shift-flash: shift-flash 400ms ease-in-out infinite`
(2.5 cycles per second, under the 3-per-second flash limit), with keyframes on `opacity` (1 → 0.35), plus
`motion-reduce:animate-none` for the steady redline. The gear no longer flashes, so the shift cue lives in one place.
The limiter state is latched at the full frame rate for the same reason the shift point is learned there:
`useLimiterLatch(subscribeFrame)` turns on with any frame reporting `engineLimiterOn` and turns off 400 ms (one
flash cycle) after the last one, through a timeout the effect cleanup cancels. The demo's single limiter frame then
pulses once, and a flag toggling on a held limiter keeps one steady animation instead of restarting it.

### 5. Sector deltas come from `sectorTimes` on both recordings, not from live-delta differencing

Sector delta = `sectorTimes(current)[i] − sectorTimes(reference)[i]`. Differencing the live delta at boundary crossings
would need per-frame state, and at the 30 Hz state rate it would miss the exact boundary by up to ~3 m. `sectorTimes`
interpolates at the boundary and already refuses partial coverage (a lap joined mid-sector, the in-progress sector).

A pure `LapTimes/sectorDeltas.ts` (unit-tested beside it) takes the division's bounds, the current recording's sector times,
the previous lap's sector times, the reference's sector times and the current position, and returns one cell per sector
`{ deltaMs, source: "current" | "previous" | null }` plus the readout `{ index, deltaMs, source } | null`. The memoization
in `SectorStrip.tsx`:

- reference sector times: `useMemo` on the reference recording object and the division (it changes only when a new best
  lap is set);
- previous-lap sector times: `useMemo` on the `latestComplete` recording object and the division (a stored recording
  is never mutated, so its identity changes exactly when a new complete lap lands);
- current-lap sector times: computed per render (about 9 binary searches over ≤12k samples, negligible at 30 Hz).

The previous lap is `latestComplete(recordings)`. A cell switches from `previous` to `current` as soon as the
current recording yields a time for it.

Cells are equal width (`grid` with `repeat(n, minmax(0, 1fr))` from the sector count, the one runtime-computed inline
style), so a 3:1 length ratio between named sections doesn't make the short sector's number illegible. Each cell is an
inline-size container (`[container-type:inline-size]`) and its number is hidden below `2.75rem` (`@container (max-width: 2.75rem)`).
That fits the 8 named sections of Imola at 352 px (~42 px per cell, numbers visible). A 20-sector division shows color alone.

### 6. One reference, resolved once in `App`

`App` already re-renders at the state rate. It resolves `resolveReference(recordingsRef.current, lapHistoryRef.current)`
once per render and passes it to `InstrumentCluster` (speed delta) and `LapTimes` (live delta and sector strip).
`LapTimes` stops resolving it itself, so all three readouts are bound to the same lap by construction rather than by agreement.
`App` also passes `division`, `currentRef` and `recordingsRef` to `LapTimes`, plus `subscribeFrame` to `InstrumentCluster`.

### 7. Tyre overlay compacted to fit

The overlay's 2×2 grid of `w-28` tiles with three stacked lines (~176 px with its title) no longer fits a ~116 px card.
Each wheel becomes one line, `FL  0.42  3.1 kN`, in a 2×2 grid of compact tiles (`px-2 py-1`, label `text-xs`, slip
`text-sm font-semibold`, load `text-xs`), about 90 px with the title. Car layout, grading and thresholds are unchanged.

### 8. Sector strip lives in the timing block

The cluster stays "the car's state", and the timing block becomes "the lap's state": sector strip, lap clock, delta,
last and best. The strip sits directly above the Delta tile it breaks down. `SectorStrip` is a child of `LapTimes`,
rendered as a `col-span-2` row at the top of its grid, so `App`'s grid rows are unchanged.

## Risks / Trade-offs

- A car without a usable power curve (the 296 GT3 mod), driven gently, gets a dark shift bar until a full-throttle
  upshift or a limiter hit. → Accepted: the rpm number still shows; the static page's `maxRpm` is the follow-up if it bites.
- A driver who shifts early at full throttle sets the shift point low until they shift later. → Accepted: it only rises.
- The demo shows the shift bar from ~0.75 s in (frame 45). → No action needed.
- Single-point speed delta is noisy through braking zones. → Rendered in the secondary text color, never the gain/loss colors.
- `topSpeedKmh` stays on the wire with no web consumer until the follow-up. → Recorded in Out of Scope and corrected in `CLAUDE.md`.
- The G-force card's 160 px threshold may now be cleared at 1366×650 (estimate: ~164 px). → The spec scenario is now
  stated by slot height rather than by that viewport; the manual check reports which side 1366×650 lands on.

## Open Questions

- none
