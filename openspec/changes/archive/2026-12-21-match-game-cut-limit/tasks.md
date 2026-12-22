# Invalidate laps at the game's own limit of more than two wheels out

## 1. Bridge

- [x] 1.1 Replace the four-wheel onset in `cutDetection.ts` with the game's rule (more than 2 out, re-armed at 0) as a pure, unit-tested `stepCut`
- [x] 1.2 Make the mock's excursions three wheels out, and update the cut-detection note in `CLAUDE.md`

## 2. Verification

- [x] 2.1 Run `/axl:verify`
- [x] 2.2 In AC with penalties on, put exactly three wheels over the limit: the game invalidates the lap and the Current-lap tile shows INV at the same moment; two wheels over does neither
