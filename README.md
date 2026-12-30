# Assetto Corsa Live Telemetry

Live dashboard for Assetto Corsa (original): gauges, lap times with live delta,
throttle / brake bars, G-meter, and a 2D track map that draws your driving lines in real time.

```
Assetto Corsa ──UDP 9996──▶ bridge (Node) ──WebSocket :3001──▶ React app :5173
                              │
                              └── serves the track's projection metadata over HTTP
```

- **`bridge/`** — Node + TypeScript. Speaks AC's remote telemetry UDP protocol
  (handshake → subscribe → RTCarInfo stream), rebroadcasts frames over WebSocket at
  60 Hz on port **3001**, and serves the current track's map projection metadata
  over HTTP.
- **`web/`** — React + Vite + Tailwind (TypeScript). Connects to the bridge and renders
  the dashboard, including the canvas track map.

## Features

- Analog speedometer scaled to the current car's real top speed (read from the
  game's car data), plus gear, RPM, and fuel readouts
- Lap time log with validity detection and a live delta against the session's best lap
- Ghost of that best lap on the track map
- Day history between sessions: the last 24 hours' laps per car and track, with each day's three
  fastest to review one at a time on the map, with speed, pedal and delta traces. The three fastest
  of all days stay for good (kept in the browser). Once a track has several cars, its best laps are split
  by car category (Formula, Prototype, GT3, Race, Street or Other), and a click on a category opens
  it or closes it to its fastest car
- Live throttle / brake bars and lateral/longitudinal G-meter
- 2D track map with pedal-colored driving lines (green throttle, red brake,
  yellow coast), per-lap colored history, cursor-anchored wheel zoom, `+`/`−`
  zoom buttons, and a hover speed readout on any lap line. Live, resting the
  cursor on a zoom button zooms without a click; in the day history and the demo
  the buttons take clicks and the mouse drags the zoomed map
- Mock mode to develop and demo without the game running

## Requirements

- **Node.js ≥ 20.19**
- **Assetto Corsa** (the original, not Competizione) — the bridge auto-discovers
  your Steam library; set `AC_PATH` if it's installed somewhere unusual
- No game configuration or mods needed — AC's remote telemetry is built in

## Quick start

```sh
npm install
npm run dev        # starts bridge (:3001) + web app (:5173)
```

Open **http://localhost:5173**, then start Assetto Corsa and enter any session
(practice, race…). The dashboard connects automatically. Exit to the menu and start
a different track/car and it follows along.

## Demo without the game

```sh
npm run mock -w bridge
```

Runs a fake Assetto Corsa on UDP 9996 that streams a car lapping Magione.
**Stop it before playing the real game** — both bind port 9996.

## Hosted demo (Vercel)

The bridge (UDP + WebSocket + native shared memory) can't run on a static host, so
the deployed demo **replays a recorded session** instead of connecting to a bridge.
Nothing about the live path changes — demo mode is a build-time flag, off by default.

**Record a session:**

1. `npm run dev`, and load a session in the game.
2. `npm run record` in a second terminal, before you set off.
3. Drive five laps. Just after the fifth ends, the recorder saves
   `web/public/demo/imola.json` and exits by itself.
4. Check it with `npm run dev:demo`, then commit the file.

The recording starts when the car sets off; the wait before that is left out. If a lap
is already under way, it starts at the next one.

- **Made a mistake?** Restart the session in the game: the take is thrown away and a
  new one begins when you set off. Leaving the session also throws it away.
- **Ctrl-C** before the fifth lap ends saves nothing. Only a full take replaces the
  existing recording.
- **Pauses and in-game replays** are cut out (not with `AC_SHM=0` or a remote
  `AC_HOST`, where the bridge can't see them).
- **Leaving from the pits**, the out lap is one of the five if the game counts it.
  Start from the grid to avoid that.
- **Stopped on track during the first lap?** Starting the recorder there counts the rest
  of that lap as one of the five. Restart the session for a clean take.

`--out`, `--host` and `--port` change the file and the bridge it listens to
(`npm run record -- --out other.json`). The recorder is just another WebSocket client
and touches nothing in the bridge. The track outline (map.ini bounds + AI-spline edges)
travels inside the recorded `session` message, so that one file draws the track in demo
mode.

**Run the demo locally** (replays the recording, no bridge or game needed):

```powershell
# PowerShell (Windows)
$env:VITE_DEMO_MODE=1; npm run dev -w web
```

```sh
# bash / zsh
VITE_DEMO_MODE=1 npm run dev -w web
```

**Deploy to Vercel:** import the repo and set the project's **Root Directory to
`web`** (Settings → General). Vercel then auto-detects Vite (build `npm run
build`, output `dist`) and `web/vercel.json` sets `VITE_DEMO_MODE=1` plus the
SPA rewrite — so any Vercel build is the demo, with no dashboard env var to
configure and no monorepo path juggling. A normal build/dev (without the flag)
is unchanged and connects to the live bridge as always.

## Configuration (env vars for the bridge)

| Variable      | Default                    | Purpose                          |
| ------------- | -------------------------- | -------------------------------- |
| `AC_PATH`     | auto-discovered from Steam | Game folder (for track/car data) |
| `AC_HOST`     | `127.0.0.1`                | Machine running the game         |
| `AC_PORT`     | `9996`                     | AC remote telemetry port         |
| `BRIDGE_PORT` | `3001`                     | Bridge HTTP/WebSocket port       |

## Development

```sh
npm run dev             # bridge + web together (concurrently)
npm run lint -w web     # oxlint
npm run build           # type-checks the bridge, type-checks + builds the web app
```

There is no test framework; the mock server (`npm run mock -w bridge`) is the main
way to exercise the app end-to-end. Architecture notes live in `CLAUDE.md`, and
feature specs in `openspec/specs/` (the project is spec-driven via
[OpenSpec](https://github.com/Fission-AI/OpenSpec)).

## Notes

- The track map draws your driven lines rather than the game's `map.png` — AC's
  map images are stroked at constant width around the AI line, so they misrepresent
  the real track limits. The `data/map.ini` projection metadata alone fixes the
  viewport; tracks without one fall back to an auto-fit view of the driven line.
- The map projection is `pixel = (world + OFFSET) / SCALE_FACTOR` from the track's
  `data/map.ini`. If the dot ever appears mirrored on some track, flip the X term in
  `web/src/components/TrackMap.tsx` (`project`).

## License

[MIT](LICENSE)
