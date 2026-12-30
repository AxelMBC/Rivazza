# Review: map-zoom-buttons

Snapshot: de50cd21b00ab2b860d87652b1361c098d6f55e5

1. [duplicate] web/src/components/TrackMap/gestures.ts:120 — `onMouseDown` copies the "is this point over the inset" check from `onWheel` (:154); it is also at :204, and `hitTest.ts:68` names it `isOverInset` only for itself · fixed
   Fix: one `isOverInset(inset, p)` helper beside `insideRect` in `overviewInset.ts`, used at gestures.ts:120, :154, :204 and in `hitTest.ts`.
