import type { LapTelemetrySample } from "../../hooks/useLapRecordings";

const BRAKE_ON = 0.1;
const BRAKE_OFF = 0.05;
const THROTTLE_ON = 0.1;
// AC's automatic downshift blip raises `gas` for less than this.
const THROTTLE_HOLD_MS = 100;
const FULL_PRESSURE_SHARE = 0.9;
const MIN_ENTRY_KMH = 40;
const MIN_CORNER_KMH = 15;
const EXIT_SPEED_GAIN_KMH = 2;
const MIN_PEAK_BRAKE = 0.3;
const MIN_BRAKING_MS = 200;

export type Corner = {
  startPos: number;
  startMs: number;
  endPos: number;
  endMs: number;
  minSpeedKmh: number;
  minSpeedPos: number;
  releaseMs: number;
  releaseLateralG: number;
  coastMs: number;
};

type Entry = {
  startPos: number;
  startMs: number;
  peakBrake: number;
  minSpeedKmh: number;
  minSpeedPos: number;
};

type Braking = Entry & {
  phase: "braking";
  applicationPeak: number;
  fullPressureMs: number;
  lateralSum: number;
  lateralCount: number;
};

type Released = Entry & {
  phase: "released";
  releasedAtMs: number;
  releaseMs: number;
  releaseLateralG: number;
  throttleSinceMs: number | null;
  pickedUpAtMs: number | null;
};

type AwaitingLift = { phase: "awaiting-lift" };

export type OpenCorner = Braking | Released | AwaitingLift | null;

export type CornerStep = { open: OpenCorner; finished: Corner | null };

// The state after a discard: a pedal still held must be lifted before a new corner can begin.
export const DISCARDED: OpenCorner = { phase: "awaiting-lift" };

const applyBrake = (entry: Entry, sample: LapTelemetrySample): Braking => ({
  startPos: entry.startPos,
  startMs: entry.startMs,
  peakBrake: Math.max(entry.peakBrake, sample.brake),
  minSpeedKmh: entry.minSpeedKmh,
  minSpeedPos: entry.minSpeedPos,
  phase: "braking",
  applicationPeak: sample.brake,
  fullPressureMs: sample.timeMs,
  lateralSum: Math.abs(sample.lateralG),
  lateralCount: 1,
});

const beginCorner = (sample: LapTelemetrySample): OpenCorner => {
  if (sample.brake <= BRAKE_ON) return null;
  if (sample.speedKmh <= MIN_ENTRY_KMH) return DISCARDED;
  return applyBrake(
    {
      startPos: sample.pos,
      startMs: sample.timeMs,
      peakBrake: 0,
      minSpeedKmh: sample.speedKmh,
      minSpeedPos: sample.pos,
    },
    sample,
  );
};

const withMinSpeed = <T extends Entry>(
  corner: T,
  sample: LapTelemetrySample,
): T =>
  sample.speedKmh < corner.minSpeedKmh
    ? { ...corner, minSpeedKmh: sample.speedKmh, minSpeedPos: sample.pos }
    : corner;

const stepBraking = (
  corner: Braking,
  sample: LapTelemetrySample,
): Braking | Released => {
  const applicationPeak = Math.max(corner.applicationPeak, sample.brake);
  if (sample.brake >= applicationPeak * FULL_PRESSURE_SHARE)
    return {
      ...corner,
      peakBrake: Math.max(corner.peakBrake, sample.brake),
      applicationPeak,
      fullPressureMs: sample.timeMs,
      lateralSum: Math.abs(sample.lateralG),
      lateralCount: 1,
    };

  const lateralSum = corner.lateralSum + Math.abs(sample.lateralG);
  const lateralCount = corner.lateralCount + 1;
  if (sample.brake >= BRAKE_OFF) return { ...corner, lateralSum, lateralCount };

  return {
    startPos: corner.startPos,
    startMs: corner.startMs,
    peakBrake: corner.peakBrake,
    minSpeedKmh: corner.minSpeedKmh,
    minSpeedPos: corner.minSpeedPos,
    phase: "released",
    releasedAtMs: sample.timeMs,
    releaseMs: sample.timeMs - corner.fullPressureMs,
    releaseLateralG: lateralSum / lateralCount,
    throttleSinceMs: sample.gas >= THROTTLE_ON ? sample.timeMs : null,
    pickedUpAtMs: null,
  };
};

const withThrottle = (
  corner: Released,
  sample: LapTelemetrySample,
): Released => {
  if (corner.pickedUpAtMs !== null) return corner;
  if (sample.gas < THROTTLE_ON) return { ...corner, throttleSinceMs: null };
  const throttleSinceMs = corner.throttleSinceMs ?? sample.timeMs;
  const isHeld = sample.timeMs - throttleSinceMs >= THROTTLE_HOLD_MS;
  return {
    ...corner,
    throttleSinceMs,
    pickedUpAtMs: isHeld ? throttleSinceMs : null,
  };
};

const finishCorner = (
  corner: Released,
  pickedUpAtMs: number,
  sample: LapTelemetrySample,
): Corner | null => {
  const isGradeable =
    corner.peakBrake >= MIN_PEAK_BRAKE &&
    corner.releasedAtMs - corner.startMs >= MIN_BRAKING_MS;
  if (!isGradeable) return null;
  return {
    startPos: corner.startPos,
    startMs: corner.startMs,
    endPos: sample.pos,
    endMs: sample.timeMs,
    minSpeedKmh: corner.minSpeedKmh,
    minSpeedPos: corner.minSpeedPos,
    releaseMs: corner.releaseMs,
    releaseLateralG: corner.releaseLateralG,
    coastMs: pickedUpAtMs - corner.releasedAtMs,
  };
};

const stepReleased = (
  previous: Released,
  sample: LapTelemetrySample,
): CornerStep => {
  const corner = withThrottle(previous, sample);
  const { pickedUpAtMs } = corner;
  const isBraking = sample.brake > BRAKE_ON;

  if (pickedUpAtMs === null)
    return {
      open: isBraking ? applyBrake(corner, sample) : corner,
      finished: null,
    };

  const isAccelerating =
    sample.speedKmh >= corner.minSpeedKmh + EXIT_SPEED_GAIN_KMH;
  if (!isBraking && !isAccelerating) return { open: corner, finished: null };
  return {
    open: beginCorner(sample),
    finished: finishCorner(corner, pickedUpAtMs, sample),
  };
};

export const stepCorner = (
  open: OpenCorner,
  sample: LapTelemetrySample,
): CornerStep => {
  if (open === null) return { open: beginCorner(sample), finished: null };
  if (open.phase === "awaiting-lift")
    return { open: sample.brake > BRAKE_ON ? open : null, finished: null };
  if (sample.speedKmh < MIN_CORNER_KMH)
    return { open: DISCARDED, finished: null };
  if (open.phase === "braking")
    return {
      open: stepBraking(withMinSpeed(open, sample), sample),
      finished: null,
    };
  return stepReleased(withMinSpeed(open, sample), sample);
};

export const cornersOf = (samples: readonly LapTelemetrySample[]): Corner[] => {
  const corners: Corner[] = [];
  let open: OpenCorner = DISCARDED;
  for (const sample of samples) {
    const step = stepCorner(open, sample);
    open = step.open;
    if (step.finished) corners.push(step.finished);
  }
  return corners;
};
