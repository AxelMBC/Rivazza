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
   ends. Restarting the session throws the take away and starts over; Ctrl-C before
   the fifth lap ends saves nothing.
4. Check it with `npm run dev:demo`, then commit the new `imola.json`.

The four-lap Imola recording made before `npm run record` stopped by itself predates
the session's `input` and `aids` fields. They were added to its `session` message by
hand, from the driver's account of the settings used: a wheel, with AC's Gamer preset
(its frames agree: ABS and TC stay enabled on an F1 car that has neither). Every other
message is as recorded. A newer, five-lap recording carries both fields from the
bridge, and this note no longer applies to it.
