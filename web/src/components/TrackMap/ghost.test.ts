import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { LapTelemetrySample } from "../../hooks/useLapRecordings";

import { comparableLapTime, lapTimeBetween } from "./ghost";

const traceFrom = (startPos: number, count: number): LapTelemetrySample[] =>
  Array.from({ length: count }, (_, i) => ({
    pos: startPos + i * 0.001,
    timeMs: i * 16,
    speedKmh: 0,
    gas: 0,
    brake: 0,
    gear: 0,
    steerAngle: 0,
    lateralG: 0,
    x: 0,
    z: 0,
  }));

const onTrack = { lapTimeMs: 12000, inPit: false };

describe("comparableLapTime", () => {
  test("a lap traced from the line is timed by its clock", () => {
    assert.equal(
      comparableLapTime(onTrack, { samples: traceFrom(0, 50) }, false),
      12000,
    );
  });

  test("a lap joined partway round has no comparable time", () => {
    assert.equal(
      comparableLapTime(onTrack, { samples: traceFrom(0.3, 50) }, false),
      null,
    );
  });

  test("a car in the pit lane has no comparable time", () => {
    assert.equal(
      comparableLapTime(
        { ...onTrack, inPit: true },
        { samples: traceFrom(0, 50) },
        false,
      ),
      null,
    );
  });

  test("a lap that crossed the line in the pit lane has no comparable time after leaving it", () => {
    assert.equal(
      comparableLapTime(onTrack, { samples: traceFrom(0, 50) }, true),
      null,
    );
  });

  test("the frames before AC restarts the clock have no comparable time", () => {
    for (const count of [0, 1, 2])
      assert.equal(
        comparableLapTime(onTrack, { samples: traceFrom(0, count) }, false),
        null,
      );
  });
});

describe("lapTimeBetween", () => {
  test("a rising clock is interpolated", () => {
    assert.equal(lapTimeBetween(1000, 1016, 0.5), 1008);
  });

  test("a clock that restarted between the points takes the newer time", () => {
    assert.equal(lapTimeBetween(99933, 18, 0.5), 18);
  });

  test("a point without a comparable time leaves the newer one as it is", () => {
    assert.equal(lapTimeBetween(null, 18, 0.5), 18);
    assert.equal(lapTimeBetween(99933, null, 0.5), null);
  });
});
