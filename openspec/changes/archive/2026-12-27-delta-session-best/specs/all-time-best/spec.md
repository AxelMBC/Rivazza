## REMOVED Requirements

### Requirement: The best lap is saved per combination
**Reason**: Nothing compares with a lap from an earlier session any more, so a saved lap has no reader.
**Migration**: None. Laps live in memory for the session.

### Requirement: The reference lap is the all-time best
**Reason**: Comparing with a lap from an earlier session made the delta disagree with the Best-lap tile.
**Migration**: The live delta requirement in `racer-dashboard` defines the one reference: the session's fastest valid complete lap.

### Requirement: Session statistics stay about the session
**Reason**: With no saved laps, every value is about the session.
**Migration**: None.

### Requirement: Storage failures never affect the live dashboard
**Reason**: The dashboard no longer uses browser storage.
**Migration**: None.

### Requirement: Demo builds save nothing
**Reason**: No build saves laps.
**Migration**: None. The demo's reference stays the replayed session's fastest valid complete lap.
