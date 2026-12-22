# Invalidate laps for cuts at any speed, like the game

## 1. Bridge

- [x] 1.1 Drop the 10 km/h gate from `stepCut` and its caller, with its test and the `CLAUDE.md` note

## 2. Verification

- [x] 2.1 Run `/axl:verify`
- [x] 2.2 In AC with penalties on, creep three wheels over the limit below 10 km/h: the Current-lap tile shows INV as the game invalidates the lap; do the same at racing speed
