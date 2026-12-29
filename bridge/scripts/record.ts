import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

import type { BridgeMessage, TelemetryFrame } from "@rivazza/protocol";
import { WebSocket } from "ws";

import { formatLapTime } from "../../web/src/lib/format.js";
import { isLastLapFresh } from "../../web/src/lib/lapTransition.js";

import {
  fullTakeEntries,
  initialTake,
  stepTake,
  TAKE_LAPS,
  type TakeEntry,
  type TakeState,
} from "./demoTake.js";

// npm runs workspace scripts with the workspace as CWD.
const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
);
const LAP_TIME_MAX_FRAMES = 3;
const WAITING_FOR = {
  "first-frame": "waiting for the game…",
  "set-off": "waiting for the car to set off…",
  "next-lap": "a lap is already under way, waiting for the next one…",
} as const;

const { values: args } = parseArgs({
  options: {
    out: { type: "string", default: "web/public/demo/imola.json" },
    host: { type: "string", default: "127.0.0.1" },
    port: { type: "string", default: process.env.BRIDGE_PORT ?? "3001" },
  },
});
const outPath = path.resolve(REPO_ROOT, args.out);
const url = `ws://${args.host}:${args.port}/ws`;

const log = (text: string): void => console.log(`[record] ${text}`);

const fail = (reason: string): never => {
  console.error(`[record] ${reason}. Nothing was saved.`);
  process.exit(1);
};

const errorText = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

const saveAndExit = (entries: TakeEntry[]): never => {
  const partPath = `${outPath}.part`;
  try {
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(partPath, JSON.stringify(entries));
  } catch (error) {
    fs.rmSync(partPath, { force: true });
    return fail(`could not write ${partPath} (${errorText(error)})`);
  }
  try {
    fs.renameSync(partPath, outPath);
  } catch (error) {
    console.error(
      `[record] could not replace ${outPath} (${errorText(error)}). The full take is in ${partPath}.`,
    );
    process.exit(1);
  }
  const counts: Record<string, number> = {};
  for (const { msg } of entries) counts[msg.type] = (counts[msg.type] ?? 0) + 1;
  const summary = Object.entries(counts)
    .map(([type, count]) => `${count} ${type}`)
    .join(", ");
  log(`saved ${outPath}`);
  log(`${formatLapTime(entries[entries.length - 1].t)} long: ${summary}`);
  process.exit(0);
};

let take = initialTake();
let connected = false;
let pendingLap: {
  number: number;
  lastLapBefore: number;
  framesWaited: number;
} | null = null;

const stop = (reason: string): never => {
  const entries = fullTakeEntries(take);
  return entries ? saveAndExit(entries) : fail(reason);
};

const discardReason = (msg: BridgeMessage): string => {
  if (msg.type === "telemetry") return "the session was restarted";
  return msg.type === "session" ? "a new session started" : "the session ended";
};

const reportPhase = (before: TakeState, msg: BridgeMessage): void => {
  const was = before.phase;
  const { phase, session } = take;
  const sameTake =
    was.kind === "recording" &&
    phase.kind !== "waiting" &&
    phase.entries === was.entries;
  if (was.kind === "recording" && !sameTake) {
    pendingLap = null;
    log(`take discarded: ${discardReason(msg)}`);
  }
  if (phase.kind === "recording" && !sameTake)
    log(`recording ${session?.track} in ${session?.car}, ${TAKE_LAPS} laps`);
  if (
    phase.kind === "waiting" &&
    (was.kind !== "waiting" || was.until !== phase.until)
  )
    log(WAITING_FOR[phase.until]);
};

const reportLap = (before: TakeState, frame: TelemetryFrame): void => {
  if (before.phase.kind !== "recording" || take.phase.kind !== "recording")
    return;
  const { lapsDone } = take.phase;
  if (lapsDone > before.phase.lapsDone) {
    pendingLap = {
      number: lapsDone,
      lastLapBefore: before.lastFrame?.lastLapMs ?? 0,
      framesWaited: 0,
    };
  }
  if (!pendingLap) return;
  if (isLastLapFresh(frame, pendingLap, LAP_TIME_MAX_FRAMES)) {
    log(
      `lap ${pendingLap.number} of ${TAKE_LAPS}: ${formatLapTime(frame.lastLapMs)}`,
    );
    pendingLap = null;
  } else {
    pendingLap.framesWaited++;
  }
};

if (fs.statSync(outPath, { throwIfNoEntry: false })?.isDirectory())
  fail(`${outPath} is a folder, not a file`);

log(`connecting to ${url}…`);
const socket = new WebSocket(url);

socket.on("open", () => {
  connected = true;
  log("connected. Ctrl-C stops without saving.");
  log(WAITING_FOR["first-frame"]);
});

socket.on("message", (data) => {
  let msg: BridgeMessage;
  try {
    msg = JSON.parse(data.toString());
  } catch {
    return;
  }
  const before = take;
  take = stepTake(before, msg, performance.now());
  reportPhase(before, msg);
  if (msg.type === "telemetry") reportLap(before, msg);
  if (take.phase.kind === "complete") saveAndExit(take.phase.entries);
});

socket.on("close", () => stop("lost the connection to the bridge"));

socket.on("error", (err) =>
  stop(
    connected
      ? `lost the connection to the bridge (${err.message})`
      : `the bridge isn't running at ${url} (start it with npm run dev)`,
  ),
);

process.on("SIGINT", () => stop("stopped before the fifth lap ended"));
process.on("SIGTERM", () => stop("stopped before the fifth lap ended"));
