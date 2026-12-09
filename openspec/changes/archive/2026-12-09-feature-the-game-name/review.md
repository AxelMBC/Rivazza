# Review: feature-the-game-name

Snapshot: 95d7b814e4570440317fec219e62ddfb83d706d3

No findings.

## Decisions

- Three close reds: `--color-brand` (#c52125) sits beside `--color-critical` (#d03b3b) and `--color-redline` (#ff2d2d). `brand` is a distinct role (identity, not status), but red already means critical/invalid on the dashboard, so the red-tinted session tags and the brand dots may read as warnings. The brand dots appear only in demo builds, where the critical connection dot never shows.
- Type scale: web/src already used seven sizes before this change (xs, sm, base, lg, xl, 2xl, 5xl); the responsive game line adds 3xl and 4xl. Accept them as display sizes or trim the scale.
