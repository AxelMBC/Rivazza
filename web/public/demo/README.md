# Demo recording

`imola.json` is the recorded session replayed when the app is built with
`VITE_DEMO_MODE=1` (see `web/src/lib/demo.ts` and `web/src/hooks/useTelemetry.ts`).

The recorder captures the exact `BridgeMessage` WebSocket stream (`status` /
`session` / `telemetry` / `cut`), so replay is identical to a live session. The
track outline (`map.ini` bounds as `meta`, AI-spline edges as `edges`) travels
inside the recorded `session` message, so the recording is the only file the demo
needs. When the wire format changes shape, regenerate it by re-recording:

1. Start the bridge (`npm run dev`) and load a session in the game.
2. Run `npm run record` in a second terminal, before setting off.
3. Drive five laps. The recorder saves `imola.json` and exits just after the fifth
   ends.
4. Check it with `npm run dev:demo`, then commit the new `imola.json`.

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
(`npm run record -- --out other.json`).
