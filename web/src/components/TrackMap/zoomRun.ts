import { ZOOM_RESET } from "./constants";
import { centreZoomOn, viewCentre, type Zoom } from "./overviewInset";

// A run counts doublings, not levels, so it feels equally fast at 2× and at 30×.
const RESTING_DOUBLINGS_PER_S = 1;
const STEP_DOUBLINGS_PER_S = 4;
// Float drift over a run's frames would otherwise leave the fit view a hair above 1×.
const FIT_LEVEL_EPSILON = 1e-6;

export type ZoomDirection = "in" | "out";
export type ZoomRun = { direction: ZoomDirection; doublingsLeft: number };

export const continuousRun = (direction: ZoomDirection): ZoomRun => ({
  direction,
  doublingsLeft: Infinity,
});

export const isContinuous = (run: ZoomRun): boolean =>
  run.doublingsLeft === Infinity;

export const withStep = (
  run: ZoomRun | null,
  direction: ZoomDirection,
): ZoomRun => ({
  direction,
  doublingsLeft: (run?.direction === direction ? run.doublingsLeft : 0) + 1,
});

export const consumeRun = (
  run: ZoomRun,
  dt: number,
): { factor: number; rest: ZoomRun | null } => {
  const rate = isContinuous(run)
    ? RESTING_DOUBLINGS_PER_S
    : STEP_DOUBLINGS_PER_S;
  const doublings = Math.min(run.doublingsLeft, rate * dt);
  const doublingsLeft = run.doublingsLeft - doublings;
  return {
    factor: 2 ** (run.direction === "in" ? doublings : -doublings),
    rest: doublingsLeft > 0 ? { ...run, doublingsLeft } : null,
  };
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

// Keeps the view inside the fit framing's canvas, a range that closes on the fit view as the level
// nears 1×. An offset that was already outside it comes back in proportion, not in one frame.
const offsetWhileZoomingOut = (
  wanted: number,
  previous: number,
  previousLevel: number,
  level: number,
  size: number,
) => {
  const excess = previous - clamp(previous, size - size * previousLevel, 0);
  const allowed = (excess * (level - 1)) / (previousLevel - 1);
  return clamp(
    wanted,
    size - size * level + Math.min(0, allowed),
    Math.max(0, allowed),
  );
};

// Returns the same object when the zoom is already at its limit, so callers can tell.
export const zoomAroundCentre = (
  zoom: Zoom,
  factor: number,
  maxLevel: number,
  width: number,
  height: number,
): Zoom => {
  const isAtLimit = factor > 1 ? zoom.level >= maxLevel : zoom.level <= 1;
  if (isAtLimit) return zoom;
  const level = Math.min(maxLevel, zoom.level * factor);
  if (level <= 1 + FIT_LEVEL_EPSILON) return ZOOM_RESET;
  const centred = centreZoomOn(
    viewCentre(zoom, width, height),
    level,
    width,
    height,
  );
  if (factor > 1) return centred;
  return {
    level,
    ox: offsetWhileZoomingOut(centred.ox, zoom.ox, zoom.level, level, width),
    oy: offsetWhileZoomingOut(centred.oy, zoom.oy, zoom.level, level, height),
  };
};
