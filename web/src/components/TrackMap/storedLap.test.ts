import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { LapTelemetrySample } from "../../hooks/useLapRecordings";

import { storedLapOf } from "./storedLap";

const sampleAt = (x: number, z: number): LapTelemetrySample => ({
  pos: 0.5,
  timeMs: 40_000,
  speedKmh: 187.5,
  gas: 0.25,
  brake: 0.75,
  gear: 4,
  steerAngle: 12,
  lateralG: 1.5,
  x,
  z,
});

describe("storedLapOf", () => {
  test("a recorded sample keeps its position, pedals, speed and gear", () => {
    assert.deepEqual(storedLapOf({ lap: 2, samples: [sampleAt(10, -20)] }), {
      lap: 2,
      cut: null,
      samples: [
        {
          x: 10,
          z: -20,
          gas: 0.25,
          brake: 0.75,
          speedKmh: 187.5,
          gear: 4,
          jump: false,
        },
      ],
    });
  });

  test("only a sample more than 100 m from the one before it is a jump", () => {
    const { samples } = storedLapOf({
      lap: 1,
      samples: [sampleAt(500, 500), sampleAt(600, 500), sampleAt(600, 601)],
    });
    assert.deepEqual(
      samples.map((s) => s.jump),
      [false, false, true],
    );
  });
});
