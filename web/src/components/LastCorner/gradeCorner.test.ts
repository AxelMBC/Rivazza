import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { LapTelemetrySample } from "../../hooks/useLapRecordings";

import type { Corner } from "./corner";
import { gradeCorner, releaseVerdict, type ReferenceLap } from "./gradeCorner";

const LAP_M = 5000;

const lapAt = (msPerMetre: number): LapTelemetrySample[] =>
  Array.from({ length: LAP_M / 10 + 1 }, (_, i) => ({
    pos: (i * 10) / LAP_M,
    timeMs: i * 10 * msPerMetre,
    speedKmh: 0,
    gas: 0,
    brake: 0,
    gear: 4,
    steerAngle: 0,
    lateralG: 0,
    x: i * 10,
    z: 0,
  }));

const corner = (fields: Partial<Corner> = {}): Corner => ({
  startPos: 1000 / LAP_M,
  startMs: 20000,
  endPos: 1200 / LAP_M,
  endMs: 24000,
  minSpeedKmh: 110,
  minSpeedPos: 1150 / LAP_M,
  releaseMs: 54,
  releaseLateralG: 1.5,
  coastMs: 230,
  ...fields,
});

const referenceWith = (...corners: Corner[]): ReferenceLap => ({
  samples: lapAt(18),
  corners,
});

const near = (actual: number | null, expected: number) => {
  assert.ok(actual !== null);
  assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} ≉ ${expected}`);
};

describe("release verdict", () => {
  const verdictOf = (releaseMs: number, releaseLateralG = 1.5) =>
    releaseVerdict({ releaseMs, releaseLateralG });

  test("a release while turning is abrupt, short or trailed by its length", () => {
    assert.equal(verdictOf(54), "abrupt");
    assert.equal(verdictOf(149), "abrupt");
    assert.equal(verdictOf(150), "short");
    assert.equal(verdictOf(399), "short");
    assert.equal(verdictOf(400), "trailed");
  });

  test("a straight-line release is before turn-in whatever its length", () => {
    assert.equal(verdictOf(54, 0.1), "before-turn-in");
    assert.equal(verdictOf(700, 0.1), "before-turn-in");
    assert.equal(verdictOf(700, 0.4), "trailed");
  });
});

describe("comparison with the reference lap", () => {
  test("braking later reads as positive metres and counts time from the reference's brake point", () => {
    const graded = gradeCorner(
      corner({ startPos: 1011 / LAP_M, startMs: 20220 }),
      lapAt(20),
      referenceWith(corner({ minSpeedKmh: 144 })),
    );
    near(graded.brakePointM, 11);
    near(graded.minSpeedDeltaKmh, -34);
    near(graded.timeDeltaMs, 4000 - 200 * 18);
  });

  test("braking earlier reads as negative metres and counts time from the driver's own brake point", () => {
    const graded = gradeCorner(
      corner(),
      lapAt(20),
      referenceWith(corner({ startPos: 1025 / LAP_M })),
    );
    near(graded.brakePointM, -25);
    near(graded.timeDeltaMs, 4000 - 200 * 18);
  });

  test("the nearest of several reference corners is the one compared", () => {
    const graded = gradeCorner(
      corner(),
      lapAt(20),
      referenceWith(
        corner({ startPos: 920 / LAP_M, minSpeedKmh: 200 }),
        corner({ startPos: 1010 / LAP_M, minSpeedKmh: 105 }),
      ),
    );
    near(graded.minSpeedDeltaKmh, 5);
  });

  const assertNotCompared = (reference: ReferenceLap | null) => {
    const { brakePointM, minSpeedDeltaKmh, timeDeltaMs } = gradeCorner(
      corner(),
      lapAt(20),
      reference,
    );
    assert.deepEqual(
      [brakePointM, minSpeedDeltaKmh, timeDeltaMs],
      [null, null, null],
    );
  };

  test("without a reference lap nothing is compared", () => {
    assertNotCompared(null);
  });

  test("a reference corner over 100 m away is not compared", () => {
    assertNotCompared(referenceWith(corner({ startPos: 1120 / LAP_M })));
  });
});
