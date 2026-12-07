# Show the input device, assist level and game name in the session header

## 1. Wire contract

- [x] 1.1 Add `InputDevice`, `AidSetting` and `DrivingAids` to `packages/protocol/src/index.ts`, and optional `input?: InputDevice | null` and `aids?: DrivingAids | null` on `SessionInfo` with the "absent on a session that predates the field; read it as `null`" note the other optional fields carry. `PROTOCOL_VERSION` stays 1

## 2. Bridge: the player's config folder

- [x] 2.1 Move `isLoopback` from `bridge/src/shm/kernel32.ts` to `bridge/src/acHost.ts` and import it back in `kernel32.ts`
- [x] 2.2 `bridge/src/cfg/ini.ts`: read `[SECTION]` / `KEY=VALUE` text into section → key → value, dropping `;` comments and surrounding whitespace, section and key names upper-cased
- [x] 2.3 `bridge/src/cfg/cfgFolder.ts`: pure parse of `reg query … /v Personal` output plus `%VAR%` expansion against an env object; resolve `<Documents>\Assetto Corsa\cfg` once at load via `execFileSync` (`windowsHide`), falling back to `os.homedir()/Documents`, and `null` when `AC_HOST` is not loopback; log the folder used once
- [x] 2.4 `bridge/src/cfg/cfgFolder.test.ts`: a `REG_EXPAND_SZ` line with `%USERPROFILE%`, an already-expanded `REG_SZ` OneDrive path, and output without a `Personal` line (→ `null`)
- [x] 2.5 `bridge/src/cfg/controlsIni.ts`: `parseControlsIni(text)` → `InputDevice | null` (`WHEEL`, `X360`, `KEYBOARD`, `KEYBOARD` + `MOUSE_STEER=1` → mouse, anything else → `null`) and `readInputDevice()` reading `controls.ini` from the config folder, `null` on a missing folder or file
- [x] 2.6 `bridge/src/cfg/controlsIni.test.ts`: each of the four devices, an unknown method, a file without `[HEADER]`
- [x] 2.7 `bridge/src/cfg/assistsIni.ts`: `parseAssistsIni(text)` → `DrivingAids | null` over the seven keys (0/1 booleans, stability 0–100, ABS/TC 0/1/2 → off/factory/on; any missing or out-of-range key → `null`) and `readDrivingAids()` reading `assists.ini`, `null` on a missing folder or file
- [x] 2.8 `bridge/src/cfg/assistsIni.test.ts`: AC's `gamer.ini`, `racer.ini` and `pro.ini` texts verbatim (inline `; 0-100 %` comment included), a missing `AUTO_CLUTCH`, `ABS=3`
- [x] 2.9 `bridge/src/session.ts`: set `input: readInputDevice()` and `aids: readDrivingAids()` on the session in `start`, beside `maxRpm`

## 3. Web: session header

- [x] 3.1 `web/src/components/SessionHeader/assistLevel.ts`: the Gamer, Racer and Pro templates as `DrivingAids` constants, `assistLevel(aids)` → `"Gamer" | "Racer" | "Pro" | "Custom"`, and the per-aid hover lines (`Ideal line: on`, `Stability control: 50%`, `ABS: factory`, …)
- [x] 3.2 `web/src/components/SessionHeader/assistLevel.test.ts`: each template classifies as its preset; Pro with auto blip on is Custom; Racer with stability 70 is Custom
- [x] 3.3 `SessionHeader/index.tsx`: "Assetto Corsa" line (`text-xs` semibold uppercase, accent) above the `h1` in every state; pre-session `h1` reads "Telemetry"
- [x] 3.4 `SessionHeader/index.tsx`: car · driver line becomes a flex row, text in a truncating `min-w-0` span, then an input tag (Wheel / Gamepad / Keyboard / Mouse) and a level tag with the aid lines as its `title`, each `shrink-0` and rendered only when its field is present and non-null

## 4. Demo recording

- [x] 4.1 With a one-off script in the scratchpad (not committed), add `input: "wheel"` and the Gamer aids to the `session` message of `web/public/demo/imola.json`, rewriting it compact with `JSON.stringify`; confirm the message count and every other field are unchanged
- [x] 4.2 `web/public/demo/README.md`: note that the Imola session's `input` and `aids` were added by hand from the driver's account (wheel, Gamer preset) because the recording predates them

## 5. Docs

- [x] 5.1 `CLAUDE.md`: name `cfg/` (the player's `Documents\Assetto Corsa\cfg`, registry-resolved, loopback-only) beside `udp/`, `shm/`, `content/`, and the two `session` fields

## 6. Verification

- [x] 6.1 Run `/axl:verify`
- [x] 6.2 Demo build (`npm run dev:demo`): the header shows "ASSETTO CORSA" above "Imola" and `Wheel` `Gamer` after car · driver; hovering `Gamer` lists ideal line, auto shifter, auto clutch, auto blip on, stability 100%, ABS on, TC on
- [x] 6.3 Live, launched from Content Manager with the Pro preset and a wheel: the header shows `Wheel` `Pro`; switch the preset to Gamer, start a new session, and the tag reads `Gamer`
- [x] 6.4 Phone width (demo build): game name, title, car · driver with both tags and the pills stack without overlap; a long car name truncates before the tags
- [x] 6.5 Before a session (bridge running, game closed): the header reads "Assetto Corsa" above "Telemetry"
