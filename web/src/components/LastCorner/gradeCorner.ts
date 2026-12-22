import type { LapTelemetrySample } from "../../hooks/useLapRecordings";
import { interpolateTimeAt, worldPointAt } from "../../lib/lapAnalysis";

import type { Corner } from "./corner";

const TURNING_G = 0.4;
const ABRUPT_BELOW_MS = 150;
export const TRAILED_FROM_MS = 400;
const MATCH_RADIUS_M = 100;

export type ReleaseVerdict = "before-turn-in" | "abrupt" | "short" | "trailed";

export type ReferenceLap = {
  samples: readonly LapTelemetrySample[];
  corners: readonly Corner[];
};

export type GradedCorner = Corner & {
  brakePointM: number | null;
  minSpeedDeltaKmh: number | null;
  timeDeltaMs: number | null;
};

export const releaseVerdict = ({
  releaseMs,
  releaseLateralG,
}: Pick<Corner, "releaseMs" | "releaseLateralG">): ReleaseVerdict => {
  if (releaseLateralG < TURNING_G) return "before-turn-in";
  if (releaseMs < ABRUPT_BELOW_MS) return "abrupt";
  return releaseMs < TRAILED_FROM_MS ? "short" : "trailed";
};

const signedDistanceM = (
  samples: readonly LapTelemetrySample[],
  fromPos: number,
  toPos: number,
): number | null => {
  const lowPos = Math.min(fromPos, toPos);
  const highPos = Math.max(fromPos, toPos);
  const low = worldPointAt(samples, lowPos);
  const high = worldPointAt(samples, highPos);
  if (!low || !high) return null;

  const between = samples.filter((s) => s.pos > lowPos && s.pos < highPos);
  let metres = 0;
  let previous = low;
  for (const point of [...between, high]) {
    metres += Math.hypot(point.x - previous.x, point.z - previous.z);
    previous = point;
  }
  return toPos >= fromPos ? metres : -metres;
};

const nearestCorner = (
  corners: readonly Corner[],
  startPos: number,
): Corner | null => {
  let nearest: Corner | null = null;
  for (const corner of corners)
    if (
      nearest === null ||
      Math.abs(corner.startPos - startPos) <
        Math.abs(nearest.startPos - startPos)
    )
      nearest = corner;
  return nearest;
};

const cornerTimeDeltaMs = (
  corner: Corner,
  currentSamples: readonly LapTelemetrySample[],
  referenceSamples: readonly LapTelemetrySample[],
  referenceStartPos: number,
): number | null => {
  const fromPos = Math.min(corner.startPos, referenceStartPos);
  const startMs =
    fromPos === corner.startPos
      ? corner.startMs
      : interpolateTimeAt(currentSamples, fromPos);
  const referenceStartMs = interpolateTimeAt(referenceSamples, fromPos);
  const referenceEndMs = interpolateTimeAt(referenceSamples, corner.endPos);
  if (startMs === null || referenceStartMs === null || referenceEndMs === null)
    return null;
  return corner.endMs - startMs - (referenceEndMs - referenceStartMs);
};

export const gradeCorner = (
  corner: Corner,
  currentSamples: readonly LapTelemetrySample[],
  reference: ReferenceLap | null,
): GradedCorner => {
  const uncompared: GradedCorner = {
    ...corner,
    brakePointM: null,
    minSpeedDeltaKmh: null,
    timeDeltaMs: null,
  };
  const match = reference && nearestCorner(reference.corners, corner.startPos);
  if (!match) return uncompared;

  const brakePointM = signedDistanceM(
    reference.samples,
    match.startPos,
    corner.startPos,
  );
  if (brakePointM === null || Math.abs(brakePointM) > MATCH_RADIUS_M)
    return uncompared;

  return {
    ...corner,
    brakePointM,
    minSpeedDeltaKmh: corner.minSpeedKmh - match.minSpeedKmh,
    timeDeltaMs: cornerTimeDeltaMs(
      corner,
      currentSamples,
      reference.samples,
      match.startPos,
    ),
  };
};
