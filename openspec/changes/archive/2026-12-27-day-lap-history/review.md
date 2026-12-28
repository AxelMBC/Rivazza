# Review: day-lap-history

Snapshot: e2cb7e2439c152659163d2a35eebabab678e26ba

1. [defect] web/src/lib/dayHistory.ts:81 — when two tabs save the same lap, the first save wins even if its copy is partial, so the full recording's trace, rank and status are lost · fixed
   Fix: record `complete` on the saved lap and let a complete copy replace a partial one; test "partial copy first, full copy second".
2. [minor] web/src/hooks/useDayHistoryRecorder.ts:37 — the track is written once per session object, so if site data is cleared mid-session, or the track expires during a 24 h idle session, later laps are saved without one and the card cannot be read · open
   Fix: always pass the track to `saveLap` and `put` it only when its key is absent, which also removes `trackSavedRef`.

## Decisions

- Values read from IndexedDB are typed by annotation, with no runtime guard; the design relies on bumping `DB_VERSION`.
- Resolved: card and lap buttons had no `onClick`, and a wheel scroll could select a card by resting. The history now selects by click.
