# Rivazza: live telemetry for Assetto Corsa

A free dashboard for your second monitor. While you drive Assetto Corsa, it draws your racing line on
a map of the track and shows where you gain or lose time against your best lap.

Version 0.1.0, the first public release. Ideas and problem reports are [welcome](https://github.com/AxelMBC/Rivazza/issues).

**[Try the live demo](https://rivazza-web.vercel.app)**: five recorded laps of Imola, in your browser. Nothing to install.

[![The dashboard during a lap of Imola: track map with the driven lines, sector times, live delta and G-force](web/public/preview.png)](https://rivazza-web.vercel.app)

## What it shows

- **Track map**: your line, green on throttle, red on the brakes, yellow when coasting. Earlier laps
  stay on the map in their own colors, and you can zoom in or follow the car.
- **Ghost and live delta**: where your best lap of the session was at this moment, and how far ahead or behind you are.
- **Sectors**: which parts of the track you are winning or losing, by corner name where the track has them.
- **Last corner**: after each braking zone, how you released the brake, and your brake point and
  minimum speed against your best lap.
- **Lap analysis**: speed, pedals and time gap of any lap against your best one, along the whole track.
- **Car**: gear, speed, shift lights, pedals, steering, G-force and tyre slip.
- **Lap history**: between sessions, review the laps of the last 24 hours. Your three fastest for each
  car and track are kept for good.

## Install it (no programming needed)

You need a Windows PC with **Assetto Corsa** (the original, not Competizione, EVO or Rally). No mods or
game settings are needed.

1. Install **Node.js**, the free program Rivazza runs on: download the LTS version from
   [nodejs.org](https://nodejs.org) and accept the default options.
2. **[Download Rivazza](https://github.com/AxelMBC/Rivazza/archive/refs/heads/master.zip)**, right-click the
   ZIP file and choose **Extract All**.
3. In the extracted folder, double-click **`start-rivazza.bat`**. If Windows warns about a file from the
   internet, choose **More info → Run anyway**. The first start takes a minute or two and needs an internet connection.
4. The dashboard opens in your browser. Start Assetto Corsa and enter any session: it connects by itself.

Keep the black window open while you drive, and close it when you finish. Next time, only step 3 is needed.

While you drive, **point at things instead of clicking them**: rest the mouse on a panel, a lap or a map
button and it responds. A click would take the focus away from the game.

Everything stays on your PC: there is no account, and your laps are saved only in your browser.

### If something doesn't work

| What you see                                      | What to do                                                                                                                                                                       |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "Node.js was not found"                           | Do step 1, then open `start-rivazza.bat` again.                                                                                                                                  |
| "Waiting for Assetto Corsa"                       | Normal in the game's menus. It connects once you are in a session, on track or in the pits.                                                                                      |
| "Connecting to telemetry bridge…" doesn't go away | Close every Rivazza window and open `start-rivazza.bat` once.                                                                                                                    |
| The map has no track outline                      | The black window says "AC install not found" if the game is in an unusual folder. Set `AC_PATH` to it ([Configuration](#configuration)). Some mod tracks don't include map data. |
| Windows Firewall asks about Node.js               | You can cancel. Rivazza works inside your own PC.                                                                                                                                |

Still stuck? [Open an issue](https://github.com/AxelMBC/Rivazza/issues) and paste the text from the black window.

## For developers

Needs Node.js ≥ 20.19 (≥ 22.12 to run the tests).

```sh
git clone https://github.com/AxelMBC/Rivazza.git
cd Rivazza
npm install
npm run dev        # bridge (:3001) + web app (http://localhost:5173)
```

**Without the game**, either replay the recorded session with `npm run dev:demo`, or run
`npm run mock -w bridge` next to `npm run dev`: a fake Assetto Corsa that laps Magione. Stop the mock
before you play, since both use UDP port 9996.

### How it works

```
Assetto Corsa ──UDP 9996──▶ bridge (Node) ──WebSocket :3001──▶ React app :5173
```

- **`bridge/`** (Node, TypeScript) speaks the game's binary UDP telemetry protocol and rebroadcasts
  it as JSON at 60 Hz. On the same Windows PC it also reads the game's shared memory (track cuts, pauses, the
  car's heading) and its files (track outline, corner names, car data).
- **`web/`** (React, Vite, Tailwind) draws the dashboard. The map and gauges are canvas, repainted only when something changed.
- **`packages/protocol/`** is the message contract both sides import.

The map draws your driven lines instead of the game's `map.png`, which is stroked at constant width
around the AI line and misrepresents the track limits.

### Configuration

Environment variables, read by the bridge:

| Variable      | Default                    | Purpose                                             |
| ------------- | -------------------------- | --------------------------------------------------- |
| `AC_PATH`     | auto-discovered from Steam | Game folder, for track and car data                 |
| `AC_HOST`     | `127.0.0.1`                | Machine running the game                            |
| `AC_PORT`     | `9996`                     | Port of the game's UDP telemetry                    |
| `BRIDGE_PORT` | `3001`                     | WebSocket port. The web app always connects to 3001 |
| `AC_SHM`      | on                         | `0` turns off everything read from shared memory    |

To set the game folder for good on Windows, run this with your own path, then start Rivazza again:

```powershell
setx AC_PATH "D:\Games\assettocorsa"
```

### Checks

```sh
npm test                # unit tests
npm run lint -w web     # oxlint
npm run format:check    # prettier
npm run build           # type-checks the bridge, type-checks and builds the web app
```

[`CLAUDE.md`](CLAUDE.md) has the architecture notes, and [`openspec/specs/`](openspec/specs) describes each
feature's behavior (the project is spec-driven with [OpenSpec](https://github.com/Fission-AI/OpenSpec)).
Issues and pull requests are welcome.

### Hosted demo

A static host can't run the bridge, so the [public demo](https://rivazza-web.vercel.app) replays a recorded
session. To deploy your own on Vercel, import the repo and set **Root Directory** to `web`;
`web/vercel.json` does the rest. To record your own laps, see
[`web/public/demo/README.md`](web/public/demo/README.md).

## License

[MIT](LICENSE). A fan project, not affiliated with or endorsed by Kunos Simulazioni. Assetto Corsa is their trademark.
