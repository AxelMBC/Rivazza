# Review: saved-lap-details

Snapshot: 73992d905b971962d86447c2a76c40266bb41edd

1. [minor] web/src/components/DayHistory/DayLapList.tsx:10 — the track/layout dedupe compared raw ids, so `ks_nordschleife` + `nordschleife` read "Nordschleife Nordschleife" · fixed
   Fix: prettify first, then dedupe.
2. [rule] web/src/components/TrackMap/index.tsx:69 — comment describes the repo's own behaviour · fixed
   Fix: delete it; `CLAUDE.md` already covers it.
