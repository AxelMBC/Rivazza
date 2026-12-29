import type { BridgeMessage } from "@rivazza/protocol";

import { classifyLapTransition } from "../../web/src/lib/lapTransition.js";

export const TAKE_LAPS = 5;
// The replayed lap log settles a lap up to three throttled state updates after the counter moves, and the replay
// clears the screen at the last entry.
const TAIL_MS = 500;
const MOVING_KMH = 1;
const START_CLOCK_MS = 3000;
const FRAME_INTERVAL_MS = 1000 / 60;

export type TakeEntry = { t: number; msg: BridgeMessage };

type MessageOf<T extends BridgeMessage["type"]> = Extract<
  BridgeMessage,
  { type: T }
>;
type StatusMessage = MessageOf<"status">;
type SessionMessage = MessageOf<"session">;
type FrameMessage = MessageOf<"telemetry">;

type Waiting = {
  kind: "waiting";
  until: "first-frame" | "set-off" | "next-lap";
};

type Recording = {
  kind: "recording";
  // Appended to in place: a take holds about 28,000 messages.
  entries: TakeEntry[];
  openingLapCount: number;
  lapsDone: number;
  zeroAtMs: number;
  clockStopped: boolean;
  fullAt: number | null;
};

type Complete = { kind: "complete"; entries: TakeEntry[] };

export type TakeState = {
  status: StatusMessage | null;
  session: SessionMessage | null;
  lastFrame: FrameMessage | null;
  phase: Waiting | Recording | Complete;
};

export const initialTake = (): TakeState => ({
  status: null,
  session: null,
  lastFrame: null,
  phase: { kind: "waiting", until: "first-frame" },
});

const isHeld = (status: StatusMessage | null): boolean =>
  status?.state === "connected" &&
  (status.game === "paused" || status.game === "replay");

const isAtStart = (frame: FrameMessage): boolean =>
  frame.lapCount === 0 &&
  (frame.speedKmh < MOVING_KMH || frame.lapTimeMs < START_CLOCK_MS);

const lastEntryTime = ({ entries }: Recording): number =>
  entries[entries.length - 1].t;

export const fullTakeEntries = ({ phase }: TakeState): TakeEntry[] | null => {
  if (phase.kind === "complete") return phase.entries;
  return phase.kind === "recording" && phase.fullAt !== null
    ? phase.entries
    : null;
};

const interruptTake = (state: TakeState): TakeState => {
  const entries = fullTakeEntries(state);
  return {
    ...state,
    lastFrame: null,
    phase: entries
      ? { kind: "complete", entries }
      : { kind: "waiting", until: "first-frame" },
  };
};

const stepStatus = (state: TakeState, status: StatusMessage): TakeState => {
  if (status.state === "waiting")
    return interruptTake({ ...state, status, session: null });
  const { phase } = state;
  const next = { ...state, status };
  if (phase.kind !== "recording" || !isHeld(status)) return next;
  return phase.fullAt === null
    ? { ...next, phase: { ...phase, clockStopped: true } }
    : interruptTake(next);
};

const stepWaiting = (
  state: TakeState,
  phase: Waiting,
  frame: FrameMessage,
  atMs: number,
): TakeState => {
  const { status, session, lastFrame } = state;
  if (!status || !session || isHeld(status)) return state;

  const startOrNextLap = isAtStart(frame) ? "set-off" : "next-lap";
  const until = phase.until === "first-frame" ? startOrNextLap : phase.until;
  const opens =
    until === "set-off"
      ? frame.speedKmh >= MOVING_KMH
      : lastFrame !== null && frame.lapCount > lastFrame.lapCount;

  return {
    ...state,
    lastFrame: frame,
    phase: opens
      ? {
          kind: "recording",
          entries: [status, session, frame].map((msg) => ({ t: 0, msg })),
          openingLapCount: frame.lapCount,
          lapsDone: 0,
          zeroAtMs: atMs,
          clockStopped: false,
          fullAt: null,
        }
      : { kind: "waiting", until },
  };
};

const stepRecording = (
  state: TakeState,
  phase: Recording,
  frame: FrameMessage,
  atMs: number,
): TakeState => {
  const { entries, openingLapCount, clockStopped } = phase;
  const elapsed = clockStopped
    ? lastEntryTime(phase) + FRAME_INTERVAL_MS
    : atMs - phase.zeroAtMs;
  const t = Math.round(elapsed);
  entries.push({ t, msg: frame });

  const lapsDone = frame.lapCount - openingLapCount;
  const fullAt = phase.fullAt ?? (lapsDone >= TAKE_LAPS ? t : null);
  const tailDone = fullAt !== null && t - fullAt >= TAIL_MS;
  return {
    ...state,
    lastFrame: frame,
    phase: tailDone
      ? { kind: "complete", entries }
      : {
          ...phase,
          lapsDone,
          fullAt,
          zeroAtMs: atMs - elapsed,
          // The bridge's trailing frame can land just after the held status, so only a frame under a live status
          // restarts the clock for good.
          clockStopped: clockStopped && isHeld(state.status),
        },
  };
};

const stepFrame = (
  state: TakeState,
  frame: FrameMessage,
  atMs: number,
): TakeState => {
  const { lastFrame } = state;
  const transition = classifyLapTransition(
    lastFrame?.lapCount ?? null,
    lastFrame?.lapTimeMs ?? 0,
    frame,
  );
  const current = transition.kind === "restart" ? interruptTake(state) : state;
  switch (current.phase.kind) {
    case "waiting":
      return stepWaiting(current, current.phase, frame, atMs);
    case "recording":
      return stepRecording(current, current.phase, frame, atMs);
    case "complete":
      return current;
  }
};

export const stepTake = (
  state: TakeState,
  msg: BridgeMessage,
  atMs: number,
): TakeState => {
  const { phase } = state;
  if (phase.kind === "complete") return state;
  switch (msg.type) {
    case "status":
      return stepStatus(state, msg);
    case "session":
      return interruptTake({ ...state, session: msg });
    case "telemetry":
      return stepFrame(state, msg, atMs);
    case "cut":
      if (phase.kind === "recording") {
        const t = phase.clockStopped
          ? lastEntryTime(phase)
          : Math.round(atMs - phase.zeroAtMs);
        phase.entries.push({ t, msg });
      }
      return state;
  }
};
