import type { TelemetryFrame } from "@rivazza/protocol";

const RESTART_CLOCK_SLACK_MS = 1000;
const WRAP_MIN_DROP = 0.5;

type LapTransition =
  | { kind: "first" }
  | { kind: "restart" }
  | { kind: "tick"; completedLap: number }
  | { kind: "same" };

export const classifyLapTransition = (
  prevLapCount: number | null,
  prevLapTimeMs: number,
  frame: Pick<TelemetryFrame, "lapCount" | "lapTimeMs">,
): LapTransition => {
  if (prevLapCount === null) return { kind: "first" };
  const restarted =
    frame.lapCount < prevLapCount ||
    (frame.lapCount === prevLapCount &&
      frame.lapTimeMs + RESTART_CLOCK_SLACK_MS < prevLapTimeMs);
  if (restarted) return { kind: "restart" };
  if (frame.lapCount > prevLapCount)
    return { kind: "tick", completedLap: prevLapCount + 1 };
  return { kind: "same" };
};

// AC wraps the position a frame or two before the lap counter ticks.
export const hasPositionWrapped = (previousPos: number, pos: number): boolean =>
  pos < previousPos - WRAP_MIN_DROP;

export const isLastLapFresh = (
  frame: Pick<TelemetryFrame, "lastLapMs">,
  pending: { lastLapBefore: number; framesWaited: number },
  maxFrames: number,
): boolean =>
  frame.lastLapMs > 0 &&
  (frame.lastLapMs !== pending.lastLapBefore ||
    pending.framesWaited >= maxFrames);
