## Why

The dashboard shows the car, track and driver but not how the laps were driven: on a wheel or a gamepad, with every
assist on or none. A lap time means little without that, and the public demo (Imola, driven on a wheel with AC's Gamer
preset) currently reads as if it could be a no-assists lap. The page also stops naming Assetto Corsa the moment a session
starts.

## What Changes

- The bridge reads the player's AC config folder (`Documents\Assetto Corsa\cfg`) at each session start: the input
  method from `controls.ini` and the driving aids from `assists.ini`. The Documents folder is the Windows known folder
  from the registry, so a OneDrive-redirected Documents is found.
- The `session` message gains two optional fields, `input` (`wheel` | `gamepad` | `keyboard` | `mouse`) and `aids` (the
  seven driving-aid settings as AC stores them, ABS and TC as `off` | `factory` | `on`). Additive and optional: no
  protocol version bump.
- The session header shows two tags after car · driver: the input device and the assist level. The level is AC's own
  preset name (Gamer, Racer, Pro) when the driving aids match that template, otherwise Custom. Hovering the level lists
  every aid's setting.
- The header names Assetto Corsa on a small line above the track title, in every state.
- The committed Imola recording's `session` message gains `input: "wheel"` and the Gamer preset's aids, entered by hand
  from the driver's own account of the settings used.

## Capabilities

### New Capabilities

- `input-and-assists`: resolving the player's input method and driving aids from AC's config files, carrying them on
  the session message, and naming them in the session header.

### Modified Capabilities

- `racer-dashboard`: the session header names the game (new requirement beside the interaction-mode one).
- `responsive-header`: the header's contents grow a game-name line and session tags, so "Session header adapts to narrow
  viewports" no longer pins the desktop layout to its pre-change pixels.

## Out of Scope

- Removing `topSpeedKmh` from `SessionInfo` (still a pending follow-up; it needs a protocol bump).
- Assists an online server enforces, and aids changed mid-session: the header names the launch settings. The cluster's
  ABS and TC telltales keep showing the live state.
- Damage, fuel rate, tyre wear, tyre blankets and slipstream: they don't decide how a lap is driven and are not sent.
- A Kunos logo or any Assetto Corsa artwork: the game is named in plain text only.
- Per-lap tagging of input or assists in the lap history.

## Impact

- `packages/protocol/src/index.ts`: `InputDevice`, `AidSetting`, `DrivingAids` types; `input?` and `aids?` on
  `SessionInfo`.
- `bridge/src/cfg/` (new data source beside `udp/`, `shm/`, `content/`): config-folder resolution, `controls.ini` and
  `assists.ini` parsers, unit tests.
- `bridge/src/acHost.ts`: gains the loopback test now private to `shm/kernel32.ts` (second consumer).
- `bridge/src/session.ts`: fills the two fields at session start.
- `web/src/components/SessionHeader/`: game-name line, input and level tags, assist-level classifier with unit test.
- `web/public/demo/imola.json` and its README: hand-migrated session fields.
- `CLAUDE.md`: the new `cfg/` data source.
- No new dependency.
