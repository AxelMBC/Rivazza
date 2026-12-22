import type { LapRecord } from "../hooks/useLapHistory";
import type {
  LapRecording,
  LapTelemetrySample,
} from "../hooks/useLapRecordings";

import { isPitLap } from "./lapStatus";

export const COVERAGE_START = 0.05;
export const COVERAGE_END = 0.95;

export const coversLap = (samples: readonly { pos: number }[]): boolean =>
  samples.length >= 2 &&
  samples[0].pos <= COVERAGE_START &&
  samples[samples.length - 1].pos >= COVERAGE_END;

// The equal split for tracks that name no sections, and the basis of the
// theoretical best on every track: 8 puts a sector at ~600 m on a typical
// circuit, and finer slices splice a lap no driver could string together.
export const SECTOR_COUNT = 8;

export type ScrubPoint = {
  x: number;
  z: number;
  color: string;
  slice: number;
};

type PosTimed = { pos: number; timeMs: number };

export const lowerIndex = (
  length: number,
  valueAt: (index: number) => number,
  pos: number,
): number => {
  let lo = 0;
  let hi = length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (valueAt(mid) <= pos) lo = mid;
    else hi = mid;
  }
  return lo;
};

const bracket = (samples: readonly PosTimed[], pos: number): number => {
  if (
    samples.length < 2 ||
    pos < samples[0].pos ||
    pos > samples[samples.length - 1].pos
  )
    return -1;
  return lowerIndex(samples.length, (i) => samples[i].pos, pos);
};

export const interpolateTimeAt = (
  samples: readonly PosTimed[],
  pos: number,
): number | null => {
  const lo = bracket(samples, pos);
  if (lo < 0) return null;
  const a = samples[lo];
  const b = samples[lo + 1];
  const span = b.pos - a.pos;
  if (span <= 0) return a.timeMs;
  return a.timeMs + ((pos - a.pos) / span) * (b.timeMs - a.timeMs);
};

export const sampleNear = (
  samples: readonly LapTelemetrySample[],
  pos: number,
): LapTelemetrySample | null => {
  const lo = bracket(samples, pos);
  if (lo < 0) return null;
  const a = samples[lo];
  const b = samples[lo + 1];
  return pos - a.pos <= b.pos - pos ? a : b;
};

type WorldPoint = { x: number; z: number };

const pointBetween = (
  a: WorldPoint,
  b: WorldPoint,
  fraction: number,
): WorldPoint => ({
  x: a.x + (b.x - a.x) * fraction,
  z: a.z + (b.z - a.z) * fraction,
});

export const worldPointAt = (
  samples: readonly LapTelemetrySample[],
  pos: number,
): WorldPoint | null => {
  const lo = bracket(samples, pos);
  if (lo < 0) return null;
  const a = samples[lo];
  const b = samples[lo + 1];
  const span = b.pos - a.pos;
  return pointBetween(a, b, span <= 0 ? 0 : (pos - a.pos) / span);
};

// AC wraps the position a frame or two before it restarts the lap clock, so a lap's
// first samples can carry the previous lap's time.
const clockStartIndex = (samples: readonly PosTimed[]): number => {
  for (let i = 1; i < samples.length; i++) {
    if (samples[i].pos > COVERAGE_START) break;
    if (samples[i].timeMs < samples[i - 1].timeMs) return i;
  }
  return 0;
};

export const positionByTime = (
  samples: readonly LapTelemetrySample[],
): ((timeMs: number) => WorldPoint | null) => {
  const start = clockStartIndex(samples);
  const count = samples.length - start;
  return (timeMs) => {
    if (
      count < 2 ||
      timeMs < samples[start].timeMs ||
      timeMs > samples[samples.length - 1].timeMs
    )
      return null;
    const lo =
      start + lowerIndex(count, (i) => samples[start + i].timeMs, timeMs);
    const a = samples[lo];
    const b = samples[lo + 1];
    const span = b.timeMs - a.timeMs;
    return pointBetween(a, b, span <= 0 ? 0 : (timeMs - a.timeMs) / span);
  };
};

export const latestComplete = (
  recordings: readonly LapRecording[],
): LapRecording | null => {
  for (let i = recordings.length - 1; i >= 0; i--)
    if (recordings[i].complete) return recordings[i];
  return null;
};

const validLapSet = (laps: readonly LapRecord[]): Set<number> =>
  new Set(laps.filter((l) => l.status === "valid").map((l) => l.lap));

export const fasterLap = (
  current: LapRecording | null,
  challenger: LapRecording | null,
): LapRecording | null => {
  if (challenger === null || challenger.timeMs === null) return current;
  if (current === null || current.timeMs === null) return challenger;
  return challenger.timeMs < current.timeMs ? challenger : current;
};

export const sessionBestLap = (
  recordings: readonly LapRecording[],
  laps: readonly LapRecord[],
): LapRecording | null => {
  const valid = validLapSet(laps);
  let bestValid: LapRecording | null = null;
  for (const rec of recordings) {
    if (!rec.complete || !valid.has(rec.lap)) continue;
    bestValid = fasterLap(bestValid, rec);
  }
  return bestValid;
};

export const sectorTimes = (
  rec: LapRecording,
  bounds: readonly number[],
): (number | null)[] => {
  const samples = rec.samples;
  const count = bounds.length - 1;
  const startsAtLine = samples.length > 0 && samples[0].pos <= COVERAGE_START;
  const endsAtLine =
    samples.length > 0 && samples[samples.length - 1].pos >= COVERAGE_END;
  const times = bounds.map((bound, i) => {
    const t = interpolateTimeAt(samples, bound);
    if (t !== null) return t;
    if (i === 0 && startsAtLine) return 0;
    if (i === count && endsAtLine) return rec.timeMs;
    return null;
  });
  const slices: (number | null)[] = [];
  for (let i = 0; i < count; i++) {
    const a = times[i];
    const b = times[i + 1];
    slices.push(a !== null && b !== null && b > a ? b - a : null);
  }
  return slices;
};

export const bestSectors = (
  recordings: readonly LapRecording[],
  laps: readonly LapRecord[],
  bounds: readonly number[],
): (number | null)[] => {
  const valid = validLapSet(laps);
  const best: (number | null)[] = new Array<number | null>(
    bounds.length - 1,
  ).fill(null);
  for (const rec of recordings) {
    if (rec.timeMs === null || !valid.has(rec.lap)) continue;
    sectorTimes(rec, bounds).forEach((t, i) => {
      const b = best[i];
      if (t !== null && (b === null || t < b)) best[i] = t;
    });
  }
  return best;
};

export type SectorOwner = { lap: number; timeMs: number; invalid: boolean };

export const sectorOwners = (
  recordings: readonly LapRecording[],
  laps: readonly LapRecord[],
  bounds: readonly number[],
): (SectorOwner | null)[] => {
  const statusByLap = new Map(laps.map((l) => [l.lap, l.status]));
  const owners = new Array<SectorOwner | null>(bounds.length - 1).fill(null);
  for (const rec of recordings) {
    const status = statusByLap.get(rec.lap);
    if (rec.timeMs === null || status === undefined || isPitLap(status))
      continue;
    const invalid = status === "invalid";
    sectorTimes(rec, bounds).forEach((t, i) => {
      const owner = owners[i];
      if (t !== null && (owner === null || t < owner.timeMs))
        owners[i] = { lap: rec.lap, timeMs: t, invalid };
    });
  }
  return owners;
};

export const theoreticalBestMs = (
  best: readonly (number | null)[],
): number | null => {
  let sum = 0;
  for (const t of best) {
    if (t === null) return null;
    sum += t;
  }
  return sum;
};
