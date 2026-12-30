import { ZOOM_BUTTON_DWELL_MS } from "./constants";
import {
  consumeRun,
  continuousRun,
  isContinuous,
  withStep,
  type ZoomDirection,
  type ZoomRun,
} from "./zoomRun";

export const createZoomControl = () => {
  let run: ZoomRun | null = null;
  let dwellTimer: number | null = null;

  const cancelDwell = () => {
    if (dwellTimer !== null) clearTimeout(dwellTimer);
    dwellTimer = null;
  };

  const startDwell = (direction: ZoomDirection) => {
    cancelDwell();
    dwellTimer = window.setTimeout(() => {
      dwellTimer = null;
      run = continuousRun(direction);
    }, ZOOM_BUTTON_DWELL_MS);
  };

  const leaveDwell = () => {
    cancelDwell();
    if (run && isContinuous(run)) run = null;
  };

  const step = (direction: ZoomDirection) => {
    run = withStep(run, direction);
  };

  // A resting cursor keeps its run: the limit can move away again while it stays.
  const dropSteps = () => {
    if (run && !isContinuous(run)) run = null;
  };

  const consume = (dt: number): number => {
    if (!run) return 1;
    const { factor, rest } = consumeRun(run, dt);
    run = rest;
    return factor;
  };

  const reset = () => {
    cancelDwell();
    run = null;
  };

  return { startDwell, leaveDwell, step, dropSteps, consume, reset };
};

export type ZoomControl = ReturnType<typeof createZoomControl>;
