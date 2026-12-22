# Review: last-corner-feedback

Snapshot: 4101b67f121d10b7881c7db177bc1140bf08b220

1. [minor] web/src/components/LastCorner/corner.ts:101 — the release is timed against the peak of the last brake application, while the spec says 90% of the corner's peak. They differ only when the brake is pressed again before the throttle · fixed
   Fix: keep the code and change the spec to "that brake application's peak pressure" (see Decisions).
2. [duplicate] web/src/components/LastCorner/useLastCorner.ts:44 — the "position wrapped without a lap tick" check and its 0.5 threshold repeat useLapRecordings.ts:154; corner.test.ts has a third copy · fixed
   Fix: export one predicate from web/src/lib/lapTransition.ts and use it in all three.
3. [duplicate] web/src/components/LastCorner/index.tsx:44 — `deltaClass` repeats the delta colour mapping in LapTimes/index.tsx:112, and `formatSignedInt` repeats `formatSpeedDelta` in InstrumentCluster/index.tsx:54 (they differ on zero: "0" against "+0") · fixed
   Fix: share a signed-integer formatter in web/src/lib/format.ts and one delta-colour helper.

## Decisions

- Which peak times the release when a corner has a second, lighter brake application: settled, that application's own peak. The spec now says so.
- Open: whether a very light re-press (about 12%) should count as an application at all. Today its release is the one graded, so a trailed corner followed by such a touch can read "Abrupt".
