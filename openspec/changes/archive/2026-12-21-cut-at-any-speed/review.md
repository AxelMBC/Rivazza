# Review: cut-at-any-speed

Snapshot: 2ec2c6b78f1bee755079b1a2a0d7e2985f9bd87c

1. [minor] bridge/src/shm/cutDetection.ts:51-67 — the teleport guard now rests only on `frame.inPit`, which can be a frame retained from before a pause; pause → back to pits → resume could emit a false cut if AC reports more than 2 tyres out in that window (not shown to happen) · open
   Fix: check it in the game first; if it fires, skip samples after a hold until `getFrame()` returns a newer frame than the one held
