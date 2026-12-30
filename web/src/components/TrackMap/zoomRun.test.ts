import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { ZOOM_RESET } from "./constants";
import { centreZoomOn, viewCentre, type Zoom } from "./overviewInset";
import {
  consumeRun,
  continuousRun,
  withStep,
  zoomAroundCentre,
  type ZoomRun,
} from "./zoomRun";

const WIDTH = 1000;
const HEIGHT = 600;
const MAX_LEVEL = 40;
const FRAME_S = 1 / 60;

const zoomBy = (zoom: Zoom, factor: number) =>
  zoomAroundCentre(zoom, factor, MAX_LEVEL, WIDTH, HEIGHT);

const framesOf = (start: Zoom, firstRun: ZoomRun, seconds = Infinity) => {
  const frames = [start];
  let run: ZoomRun | null = firstRun;
  for (let t = 0; run && t < seconds; t += FRAME_S) {
    const { factor, rest }: ReturnType<typeof consumeRun> = consumeRun(
      run,
      FRAME_S,
    );
    frames.push(zoomBy(frames[frames.length - 1], factor));
    run = rest;
  }
  return frames;
};

const stepsOf = (direction: ZoomRun["direction"], count: number): ZoomRun => {
  let run = withStep(null, direction);
  for (let i = 1; i < count; i++) run = withStep(run, direction);
  return run;
};

const isClose = (actual: number, expected: number) =>
  assert.ok(
    Math.abs(actual - expected) < 1e-6,
    `${actual} should be ${expected}`,
  );

describe("zoom run", () => {
  test("resting doubles the zoom every second and never ends by itself", () => {
    const { factor, rest } = consumeRun(continuousRun("in"), 0.5);
    isClose(factor, Math.SQRT2);
    assert.deepEqual(rest, continuousRun("in"));
  });

  test("a step glides to exactly one doubling in a quarter of a second", () => {
    const halfway = consumeRun(withStep(null, "out"), 0.125);
    isClose(halfway.factor, Math.SQRT1_2);
    assert.ok(halfway.rest);
    const end = consumeRun(halfway.rest, 1);
    isClose(halfway.factor * end.factor, 0.5);
    assert.equal(end.rest, null);
  });

  test("steps in the same direction add up", () => {
    const frames = framesOf(ZOOM_RESET, stepsOf("in", 3));
    isClose(frames[frames.length - 1].level, 8);
  });

  test("a step the other way replaces what was left", () => {
    assert.deepEqual(withStep(stepsOf("in", 3), "out"), {
      direction: "out",
      doublingsLeft: 1,
    });
    assert.deepEqual(withStep(continuousRun("in"), "out"), {
      direction: "out",
      doublingsLeft: 1,
    });
  });
});

describe("zoomAroundCentre", () => {
  test("zooming in keeps what is at the centre", () => {
    const zoom = centreZoomOn({ x: 990, y: 20 }, 4, WIDTH, HEIGHT);
    const centre = viewCentre(zoomBy(zoom, 2), WIDTH, HEIGHT);
    isClose(centre.x, 990);
    isClose(centre.y, 20);
  });

  test("zooming out keeps the centre while the view fits inside the map", () => {
    const zoom = centreZoomOn({ x: 520, y: 310 }, 8, WIDTH, HEIGHT);
    const centre = viewCentre(zoomBy(zoom, 0.5), WIDTH, HEIGHT);
    isClose(centre.x, 520);
    isClose(centre.y, 310);
  });

  test("at a limit the zoom is returned untouched", () => {
    const atMax = centreZoomOn({ x: 1, y: 1 }, MAX_LEVEL, WIDTH, HEIGHT);
    assert.equal(zoomBy(atMax, 1.1), atMax);
    assert.equal(zoomBy(ZOOM_RESET, 0.9), ZOOM_RESET);
  });

  test("the last step in lands on the maximum", () => {
    const zoom = centreZoomOn({ x: 500, y: 300 }, 30, WIDTH, HEIGHT);
    assert.equal(zoomBy(zoom, 2).level, MAX_LEVEL);
  });

  const views: [string, Zoom][] = [
    [
      "the middle of the map",
      centreZoomOn({ x: 500, y: 300 }, 8, WIDTH, HEIGHT),
    ],
    ["the map's edge", centreZoomOn({ x: 1000, y: 0 }, 8, WIDTH, HEIGHT)],
    [
      "a view dragged off the map",
      centreZoomOn({ x: -200, y: 900 }, 8, WIDTH, HEIGHT),
    ],
  ];
  for (const [name, start] of views)
    test(`zooming out from ${name} reaches the fit view without a jump`, () => {
      const frames = framesOf(start, stepsOf("out", 3));
      assert.equal(frames[frames.length - 1], ZOOM_RESET);
      // The offset closes at least as fast as the level, so none is left for the last frame.
      for (const { level, ox, oy } of frames) {
        const share = (level - 1) / (start.level - 1);
        assert.ok(Math.abs(ox) <= Math.abs(start.ox) * share + 1e-6);
        assert.ok(Math.abs(oy) <= Math.abs(start.oy) * share + 1e-6);
      }
    });

  test("a view already outside the map is not corrected in one frame", () => {
    const start = centreZoomOn({ x: -200, y: 900 }, 8, WIDTH, HEIGHT);
    const next = zoomBy(start, 0.999);
    assert.ok(Math.hypot(next.ox - start.ox, next.oy - start.oy) < 20);
  });
});
