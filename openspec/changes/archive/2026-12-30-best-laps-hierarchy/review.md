# Review: best-laps-hierarchy

Snapshot: d5df39d43db9f69082dc5458ace2aa855915e55f

No findings.

## Decisions

- Closing a two-row category while its slower car is selected hides nothing: the first and the selected row both stay,
  so the click only turns the open mark. The code follows the spec, but design decision 5 rejects another option for
  having nearly the same effect. Accept it, or add it to the design's trade-offs.
