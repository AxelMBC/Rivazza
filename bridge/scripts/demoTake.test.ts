import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type {
  BridgeMessage,
  CutEvent,
  GameState,
  SessionInfo,
  TelemetryFrame,
} from "@rivazza/protocol";

import {
  fullTakeEntries,
  initialTake,
  stepTake,
  type TakeEntry,
  type TakeState,
} from "./demoTake";

type Arrival = { at: number; msg: BridgeMessage };

const FRAME_MS = 20;
const LAP_MS = 10_000;

const status = (game: GameState = "live"): BridgeMessage => ({
  type: "status",
  state: "connected",
  protocol: 1,
  game,
});
const WAITING: BridgeMessage = {
  type: "status",
  state: "waiting",
  protocol: 1,
};
const session = (track = "imola"): BridgeMessage => ({
  type: "session",
  ...({ track, car: "ferrari_sf25" } as SessionInfo),
});
const frame = (
  lapCount: number,
  lapTimeMs: number,
  speedKmh = 150,
): BridgeMessage => ({
  type: "telemetry",
  ...({ lapCount, lapTimeMs, speedKmh } as TelemetryFrame),
});
const CUT: BridgeMessage = {
  type: "cut",
  ...({ lapCount: 0, lapTimeMs: 500 } as CutEvent),
};

const GREETING: Arrival[] = [
  { at: 0, msg: status() },
  { at: 0, msg: session() },
];

// Laps of LAP_MS from a clock of 0 on `lapCount` 0, one frame every FRAME_MS; `from` and `to` are driving time.
const driving = (at: number, from: number, to: number): Arrival[] =>
  Array.from({ length: Math.ceil((to - from) / FRAME_MS) }, (_, i) => {
    const time = from + i * FRAME_MS;
    return {
      at: at + i * FRAME_MS,
      msg: frame(Math.floor(time / LAP_MS), time % LAP_MS),
    };
  });

const run = (arrivals: Arrival[], from = initialTake()): TakeState =>
  arrivals.reduce((state, { at, msg }) => stepTake(state, msg, at), from);

const recorded = ({ phase }: TakeState): TakeEntry[] => {
  assert.ok(phase.kind !== "waiting", "no take is open");
  return phase.entries;
};
const framesOf = (entries: TakeEntry[]): (TelemetryFrame & { t: number })[] =>
  entries.flatMap(({ t, msg }) =>
    msg.type === "telemetry" ? [{ ...msg, t }] : [],
  );

describe("where a take opens", () => {
  test("the wait before setting off is dropped", () => {
    const opening = frame(0, 60_020, 1.8);
    const state = run([
      ...GREETING,
      { at: 100, msg: frame(0, 0, 0) },
      { at: 60_000, msg: frame(0, 60_000, 0.4) },
      { at: 60_020, msg: opening },
      { at: 60_040, msg: frame(0, 60_040, 3) },
    ]);
    assert.deepEqual(recorded(state), [
      { t: 0, msg: status() },
      { t: 0, msg: session() },
      { t: 0, msg: opening },
      { t: 20, msg: frame(0, 60_040, 3) },
    ]);
  });

  test("a car already moving opens the take while the lap clock is under 3 s", () => {
    const opened = run([...GREETING, { at: 0, msg: frame(0, 2999, 80) }]);
    assert.equal(opened.phase.kind, "recording");
    const late = run([...GREETING, { at: 0, msg: frame(0, 3000, 80) }]);
    assert.deepEqual(late.phase, { kind: "waiting", until: "next-lap" });
  });

  test("a mid-lap join waits for the tick, even after stopping on track", () => {
    const joined = run([
      ...GREETING,
      { at: 0, msg: frame(0, 5000) },
      { at: 20, msg: frame(0, 5020, 0) },
      { at: 40, msg: frame(0, 5040) },
    ]);
    assert.deepEqual(joined.phase, { kind: "waiting", until: "next-lap" });
    const opened = run([{ at: 60, msg: frame(1, 10) }], joined);
    assert.deepEqual(
      framesOf(recorded(opened)).map(({ t, lapCount }) => [t, lapCount]),
      [[0, 1]],
    );
  });

  test("a stationary car past the first lap is not at the start", () => {
    const state = run([...GREETING, { at: 0, msg: frame(2, 0, 0) }]);
    assert.deepEqual(state.phase, { kind: "waiting", until: "next-lap" });
  });

  test("no take opens while the game is paused or in a replay", () => {
    for (const game of ["paused", "replay"] as const) {
      const held = run([
        { at: 0, msg: status(game) },
        { at: 0, msg: session() },
        { at: 20, msg: frame(0, 100) },
      ]);
      assert.equal(held.phase.kind, "waiting");
      const live = run(
        [
          { at: 40, msg: status() },
          { at: 60, msg: frame(0, 120) },
        ],
        held,
      );
      assert.equal(live.phase.kind, "recording");
    }
  });
});

describe("where a take ends", () => {
  test("it completes 500 ms after the fifth lap", () => {
    const fifthLapEnd = 5 * LAP_MS;
    const running = run([...GREETING, ...driving(0, 0, fifthLapEnd + 500)]);
    assert.equal(running.phase.kind, "recording");
    const state = run(
      driving(fifthLapEnd + 500, fifthLapEnd + 500, fifthLapEnd + 520),
      running,
    );
    assert.equal(state.phase.kind, "complete");
    const last = framesOf(recorded(state)).at(-1);
    assert.equal(last?.t, fifthLapEnd + 500);
    assert.equal(last?.lapCount, 5);
  });

  test("laps count from the one the take opened on", () => {
    const joined = [...GREETING, ...driving(0, 5000, 6 * LAP_MS)];
    assert.equal(fullTakeEntries(run(joined)), null);
    const full = run([
      ...joined,
      ...driving(55_000, 6 * LAP_MS, 6 * LAP_MS + 20),
    ]);
    assert.ok(fullTakeEntries(full));
  });

  const interruptions: [string, Arrival["msg"]][] = [
    ["a restart", frame(0, 0, 0)],
    ["a new session", session("monza")],
    ["the end of the session", WAITING],
  ];

  for (const [name, msg] of interruptions) {
    test(`${name} discards an unfinished take`, () => {
      const state = run([
        ...GREETING,
        ...driving(0, 0, 2 * LAP_MS),
        { at: 2 * LAP_MS, msg },
      ]);
      assert.equal(state.phase.kind, "waiting");
      assert.equal(fullTakeEntries(state), null);
    });

    test(`${name} just after the fifth lap completes the take`, () => {
      const end = 5 * LAP_MS + 100;
      const before = run([...GREETING, ...driving(0, 0, end)]);
      const count = recorded(before).length;
      const state = run([{ at: end, msg }], before);
      assert.equal(state.phase.kind, "complete");
      assert.equal(recorded(state).length, count);
    });
  }

  test("a pause just after the fifth lap completes the take", () => {
    const end = 5 * LAP_MS + 100;
    const state = run([
      ...GREETING,
      ...driving(0, 0, end),
      { at: end, msg: status("paused") },
    ]);
    assert.equal(state.phase.kind, "complete");
    const statuses = recorded(state).filter(({ msg }) => msg.type === "status");
    assert.equal(statuses.length, 1);
  });

  test("after a restart the new take holds only what follows it", () => {
    const state = run([
      ...GREETING,
      ...driving(0, 0, LAP_MS + 3000),
      { at: 20_000, msg: frame(0, 0, 0) },
      ...driving(30_000, 20, 5 * LAP_MS + 1000),
    ]);
    assert.equal(state.phase.kind, "complete");
    const frames = framesOf(recorded(state));
    assert.deepEqual([frames[0].t, frames[0].lapTimeMs], [0, 20]);
    assert.equal(
      recorded(state).filter(({ msg }) => msg.type === "session").length,
      1,
    );
  });
});

describe("pauses and cuts", () => {
  const frameTimes = (arrivals: Arrival[]): number[] => {
    const entries = recorded(run([...GREETING, ...arrivals]));
    assert.equal(entries.filter(({ msg }) => msg.type === "status").length, 1);
    return framesOf(entries).map(({ t }) => t);
  };

  test("a pause leaves one frame interval", () => {
    const times = frameTimes([
      { at: 0, msg: frame(0, 100) },
      { at: 20, msg: frame(0, 120) },
      { at: 80, msg: status("paused") },
      { at: 60_000, msg: status() },
      { at: 60_050, msg: frame(0, 140) },
      { at: 60_070, msg: frame(0, 160) },
    ]);
    assert.deepEqual(times, [0, 20, 37, 57]);
  });

  test("frames that beat the live status resume the clock", () => {
    const times = frameTimes([
      { at: 0, msg: frame(0, 100) },
      { at: 80, msg: status("replay") },
      { at: 60_000, msg: frame(0, 120) },
      { at: 60_017, msg: frame(0, 137) },
      { at: 60_020, msg: status() },
      { at: 60_034, msg: frame(0, 154) },
      { at: 60_054, msg: frame(0, 174) },
    ]);
    assert.deepEqual(times, [0, 17, 34, 51, 71]);
  });

  test("a frame trailing the paused status does not let the pause in", () => {
    const times = frameTimes([
      { at: 0, msg: frame(0, 100) },
      { at: 10, msg: status("paused") },
      { at: 15, msg: frame(0, 115) },
      { at: 60_000, msg: status() },
      { at: 60_010, msg: frame(0, 130) },
    ]);
    assert.deepEqual(times, [0, 17, 34]);
  });

  test("cuts are kept in arrival order", () => {
    const entries = recorded(
      run([
        ...GREETING,
        { at: 0, msg: frame(0, 100) },
        { at: 10, msg: CUT },
        { at: 20, msg: frame(0, 120) },
      ]),
    );
    assert.deepEqual(entries.slice(3), [
      { t: 10, msg: CUT },
      { t: 20, msg: frame(0, 120) },
    ]);
  });
});
