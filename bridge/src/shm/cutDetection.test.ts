import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { stepCut, type CutSample } from "./cutDetection";

const cutsOver = (samples: Partial<CutSample>[]): boolean[] => {
  let inExcursion = false;
  return samples.map((sample) => {
    const step = stepCut(inExcursion, {
      tyresOut: 0,
      speedKmh: 120,
      inPit: false,
      ...sample,
    });
    inExcursion = step.inExcursion;
    return step.cut;
  });
};

const cutsForTyres = (...counts: number[]): boolean[] =>
  cutsOver(counts.map((tyresOut) => ({ tyresOut })));

describe("stepCut", () => {
  test("two wheels out is within the game's limit", () => {
    assert.deepEqual(cutsForTyres(0, 1, 2, 2, 0), Array(5).fill(false));
  });

  test("the third wheel out is a cut", () => {
    assert.deepEqual(cutsForTyres(2, 3), [false, true]);
  });

  test("an excursion cuts once until every wheel is back", () => {
    assert.deepEqual(cutsForTyres(3, 4, 2, 3, 0, 3), [
      true,
      false,
      false,
      false,
      false,
      true,
    ]);
  });

  test("a slow excursion cuts once it picks up speed", () => {
    assert.deepEqual(
      cutsOver([
        { tyresOut: 3, speedKmh: 5 },
        { tyresOut: 3, speedKmh: 12 },
        { tyresOut: 3, speedKmh: 40 },
      ]),
      [false, true, false],
    );
  });

  test("an excursion that began in the pit lane never cuts", () => {
    assert.deepEqual(
      cutsOver([{ tyresOut: 4, inPit: true }, { tyresOut: 4 }]),
      [false, false],
    );
  });
});
