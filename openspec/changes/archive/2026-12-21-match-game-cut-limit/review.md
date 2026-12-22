# Review: match-game-cut-limit

Snapshot: 7f2f169916da76a7f5fbbffbe1998057179119bb

1. [minor] .claude/skills/verify/SKILL.md:18 — tells the reader to expect `[shm] cut: 4 tyres out...` from the mock, which now logs 3 · fixed
   Fix: change it to `[shm] cut: 3 tyres out...`
2. [rule] openspec/specs/cut-markers/spec.md:24 — the "One excursion, one marker" scenario still has one excursion firing several cuts by dipping below four wheels, which the new rule rules out · fixed
   Fix: add a `cut-markers` delta rewording the trigger to several cut events in one lap (separate excursions, or a recording made under the earlier rule)
