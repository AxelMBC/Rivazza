## Context

AC writes the player's choices to `Documents\Assetto Corsa\cfg` before it starts a session; Content Manager writes the
same files when it launches the game (`assists.ini` carries the launch's timestamp, identical to `race.ini`'s). Two of
them say how the car is driven:

- `controls.ini` `[HEADER] INPUT_METHOD=` is `WHEEL`, `X360` (the game's "Gamepad") or `KEYBOARD` (the shipped default);
  under `KEYBOARD`, `[KEYBOARD] MOUSE_STEER=1` is mouse steering.
- `assists.ini` `[ASSISTS]` holds the aids. `ABS` and `TRACTION_CONTROL` are 0 off, 1 factory (the car's real
  electronics), 2 forced on; `STABILITY_CONTROL` is 0–100 with a trailing `; 0-100 %` comment.

AC's presets ship in the install as `cfg/templates/{gamer,racer,pro,custom}.ini`. The driving-aid values of the three
named ones:

| preset | ideal line | auto shifter | auto clutch | auto blip | stability | ABS | TC |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Gamer | on | on | on | on | 100 | on | on |
| Racer | off | off | on | on | 50 | on | factory |
| Pro | off | off | off | off | 0 | factory | factory |

The bridge already reads one per-PC source (shared memory) behind a loopback test private to `shm/kernel32.ts`, and the
AC install (`content/`) once per session.

## Goals / Non-Goals

**Goals:** name the input device and the assist level in the header, from the files AC itself launched with; name the
game; keep the wire factual so the labels can change without a protocol bump.

**Non-Goals:** live tracking of aids toggled mid-session or enforced by an online server (the ABS/TC telltales already
show the live state); damage, fuel, wear, blankets, slipstream.

## Decisions

### 1. Config files, not shared memory

The static shared-memory page carries stability, auto clutch and auto blip, and the physics page the auto shifter, but
neither can tell ABS/TC `factory` from forced `on`, and that is exactly what separates Pro from a forced-ABS Custom on a
car without real ABS. Neither page names the input device at all, so the config folder has to be read anyway. One
source for both fields beats two mechanisms for a marginal live-ness gain.

### 2. A new `bridge/src/cfg/` data source

`bridge/src/` is grouped by data source and `content/` is the AC install; the player's config folder is a different
place with a different lookup. `cfg/` holds:

- `cfgFolder.ts`: resolves `<Documents>\Assetto Corsa\cfg` once at load (like `content/acPath.ts`), or `null` when
  `AC_HOST` isn't loopback. Documents comes from
  `reg query "HKCU\Software\Microsoft\Windows\CurrentVersion\Explorer\User Shell Folders" /v Personal` via
  `execFileSync` (`windowsHide`), its `REG_EXPAND_SZ` value expanded against `process.env`; on any failure,
  `os.homedir()/Documents`. The reg-output parse and the expansion are a pure function with a test. `User Shell
  Folders` rather than `Shell Folders`: the latter is a legacy compatibility copy Microsoft says not to rely on. A
  `koffi` call to `SHGetKnownFolderPath` was the alternative; it would tie a plain file read to the native module that
  is allowed to fail.
- `ini.ts`: a minimal `[SECTION]` / `KEY=VALUE` reader that drops `;` comments, used by both parsers.
- `controlsIni.ts` and `assistsIni.ts`: pure text → `InputDevice | null` and text → `DrivingAids | null`, each with a
  test beside it, plus a `read…` wrapper that returns `null` on a missing file.

`isLoopback` moves from `shm/kernel32.ts` to `acHost.ts`, its second consumer.

### 3. Raw aids on the wire, the level computed in the web

`aids` carries the seven settings, not a preset name. The web turns them into Gamer/Racer/Pro/Custom with a pure
`assistLevel(aids)` beside its only consumer (`web/src/components/SessionHeader/assistLevel.ts`, test beside it,
picked up by `web/tsconfig.test.json`). The hover text needs the individual settings anyway, and renaming a level or
adding one never touches the protocol.

```ts
export type InputDevice = "wheel" | "gamepad" | "keyboard" | "mouse";
export type AidSetting = "off" | "factory" | "on";
export type DrivingAids = {
  idealLine: boolean;
  autoShifter: boolean;
  autoClutch: boolean;
  autoBlip: boolean;
  stabilityPct: number;
  abs: AidSetting;
  tc: AidSetting;
};
// on SessionInfo, beside maxRpm:
input?: InputDevice | null;
aids?: DrivingAids | null;
```

### 4. Header layout

```
ASSETTO CORSA                                         ← text-xs semibold uppercase, widest tracking, accent, every state
Imola  Imola                       ● Live  Hover mode  Source
Ferrari SF25 · B4RR4Z4  [Wheel] [Gamer]               ← tags shrink-0; the text span truncates
```

The car · driver `<p>` becomes a flex row: the text in a `min-w-0 truncate` span, the tags `shrink-0`, so a long name
truncates before a tag does. Tags are small accent-tinted labels (`border-accent/40 bg-accent/10 text-accent`, the demo
badge's treatment; accent text on that tint measures 4.85:1). Accent rather than another hue: purple, green and amber
already mean best, gain and loss on this dashboard, and red means a cut or the limiter.
The level tag carries the aids as a `title`, one per line (`Ideal line: off`, `Stability control: 0%`, `ABS: factory`,
…), the same hover mechanism as the interaction-mode badge, so it works in hover and click builds without stealing
focus. Input and level sit on the left with the session, not among the right-hand pills, which describe the app.

Pre-session the title reads "Telemetry" under the "Assetto Corsa" line, so the header keeps one height across states
and never says the game's name twice. The game line costs the fold about 16 px of height.

### 5. Demo recording migrated by hand

The Imola recording predates the fields. The driver confirms it was driven on a wheel with the Gamer preset, which its
frames corroborate (ABS and TC enabled throughout on an F1 car that has neither in reality). A one-off script, not
committed, parses `web/public/demo/imola.json`, adds `input: "wheel"` and the Gamer aids to the one `session` message
and writes it back with `JSON.stringify` (the file is already compact, one line). The demo README records that these two
fields were added by hand. Re-recording would need new laps for no gain in truth here.

## Risks / Trade-offs

- Settings changed after launch, or enforced by an online server, make the header describe the launch, not the drive
  → stated as out of scope; the ABS/TC telltales keep showing what is live.
- A future AC or CM writing other values (a fourth `INPUT_METHOD`, `ABS=3`) → the parser returns `null` and the tag
  disappears rather than lying.
- `reg.exe` missing or the key absent (non-Windows dev box) → home-folder fallback; files absent → both fields `null`.
- The registry read spawns a process → once per bridge start, not per session.

## Open Questions

- none
