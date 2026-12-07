import type { TelemetryFrame } from "@rivazza/protocol";

export const SHIFT_SEGMENTS = 15;

const GOOD_UNTIL = 7;
const WARNING_UNTIL = 12;
const FULL_THROTTLE = 0.9;
const FIRST_GEAR = 2;

export type ShiftBand = "good" | "warning" | "critical";

export type LearnedShift = {
  upshiftRpm: number | null;
  limiterRpm: number | null;
};

export const NOTHING_LEARNED: LearnedShift = {
  upshiftRpm: null,
  limiterRpm: null,
};

type ShiftFrame = Pick<
  TelemetryFrame,
  "gear" | "gas" | "rpm" | "engineLimiterOn"
>;

const raise = (current: number | null, rpm: number): number =>
  current === null ? rpm : Math.max(current, rpm);

export const isForwardGear = (gear: number): boolean => gear >= FIRST_GEAR;

export const learnShift = (
  learned: LearnedShift,
  lastForward: ShiftFrame | null,
  frame: ShiftFrame,
): LearnedShift => {
  const isFullThrottleUpshift =
    lastForward !== null &&
    isForwardGear(lastForward.gear) &&
    frame.gear === lastForward.gear + 1 &&
    lastForward.gas >= FULL_THROTTLE;
  const upshiftRpm = isFullThrottleUpshift
    ? raise(learned.upshiftRpm, lastForward.rpm)
    : learned.upshiftRpm;
  const limiterRpm = frame.engineLimiterOn
    ? raise(learned.limiterRpm, frame.rpm)
    : learned.limiterRpm;
  return upshiftRpm === learned.upshiftRpm && limiterRpm === learned.limiterRpm
    ? learned
    : { upshiftRpm, limiterRpm };
};

export const shiftPointOf = (learned: LearnedShift): number | null =>
  learned.upshiftRpm ?? learned.limiterRpm;

export const litSegments = (rpm: number, shiftRpm: number | null): number => {
  if (shiftRpm === null || shiftRpm <= 0) return 0;
  return Math.min(
    SHIFT_SEGMENTS,
    Math.max(0, Math.floor((rpm / shiftRpm) * SHIFT_SEGMENTS)),
  );
};

export const segmentBand = (segment: number): ShiftBand =>
  segment <= GOOD_UNTIL
    ? "good"
    : segment <= WARNING_UNTIL
      ? "warning"
      : "critical";
