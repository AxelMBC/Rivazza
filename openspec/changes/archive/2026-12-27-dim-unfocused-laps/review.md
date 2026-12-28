# Review: dim-unfocused-laps

Snapshot: 4d46cfe5da504531c993b226bfb30257d47f8ab2

No findings.

## Decisions

- Grey laps (older than the 5 colored ones) come out near 0.11 white when dimmed, while the delta says dimmed laps stay visible. Check task 2.2 with more than 5 laps stored; if they vanish, raise `UNFOCUSED_LAPS_ALPHA`.
- The focused lap's 5 px outline can cover the current lap where the two lines nearly coincide, likely at fit zoom. Read as intended; confirm by eye.
- The live requirement "Cursor picking is suspended while the follow camera drives the view" still mentions brake ticks and is not in this delta, so it stays stale after archive.
