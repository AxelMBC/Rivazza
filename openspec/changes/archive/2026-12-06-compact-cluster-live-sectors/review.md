# Review: compact-cluster-live-sectors

Snapshot: 4d5394c4327ed0db7417fa70b14c250f488a0c8a

1. [minor] web/src/components/InstrumentCluster/index.tsx:97 — the limiter flash reads `engineLimiterOn` from the
   throttled ~30 Hz state (`ShiftBar.tsx:40`), the same state Decision 4 says can skip the one-frame flag; the demo has
   a single limiter frame, so the redline pulse is mostly never seen, and a flag toggling on a held limiter would flip
   bands ↔ redline at the state rate (also under reduced motion) · fixed
   Fix: latch the limiter on the full-rate stream in `useShiftPoint` (or a sibling hook): keep `onLimiter` true until
   ~400 ms pass with no limiter frame, via a timeout the effect cleanup cancels, and feed that to `ShiftBar`.

Re-check (3ad0069 → 2f270ba, shift bar reworked to a learned shift point and `maxRpm`): 1 still open; no new defects.
Re-check (2f270ba → 4d5394c, `useLimiterLatch` feeds `ShiftBar`): 1 fixed; no new defects.
