import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  toSample,
  type LapTelemetrySample,
} from "../../hooks/useLapRecordings";
import { loadRecordedLaps } from "../../lib/demoRecording.testkit";
import { coversLap } from "../../lib/lapAnalysis";
import { hasPositionWrapped } from "../../lib/lapTransition";
import {
  sectorIndexAt,
  sectorLabel,
  sessionDivision,
} from "../../lib/sectorDivision";

import { cornersOf } from "./corner";

const STEP_MS = 10;

type Stretch = {
  ms: number;
  brake?: number;
  gas?: number;
  speed: readonly [from: number, to: number];
  lateralG?: number;
};

const drive = (stretches: readonly Stretch[]): LapTelemetrySample[] => {
  const samples: LapTelemetrySample[] = [];
  for (const { ms, brake = 0, gas = 0, speed, lateralG = 0 } of stretches)
    for (let t = 0; t < ms; t += STEP_MS)
      samples.push({
        pos: samples.length / 10000,
        timeMs: samples.length * STEP_MS,
        speedKmh: speed[0] + ((speed[1] - speed[0]) * t) / ms,
        gas,
        brake,
        gear: 4,
        steerAngle: 0,
        lateralG,
        x: 0,
        z: 0,
      });
  return samples;
};

const STRAIGHT: Stretch = { ms: 500, gas: 1, speed: [265, 270] };
const BRAKING: Stretch = { ms: 1000, brake: 1, speed: [270, 115] };
const COAST: Stretch = { ms: 230, speed: [115, 110] };
const EXIT: Stretch = { ms: 1000, gas: 0.8, speed: [110, 180] };

describe("corner detection", () => {
  test("braking, releasing and accelerating away is one corner", () => {
    const [corner, ...others] = cornersOf(
      drive([
        STRAIGHT,
        BRAKING,
        { ms: 50, brake: 0.5, speed: [115, 115], lateralG: -1.5 },
        COAST,
        EXIT,
      ]),
    );
    assert.equal(others.length, 0);
    assert.equal(corner.startMs, 500);
    assert.equal(corner.startPos, 0.005);
    assert.equal(corner.releaseMs, 60);
    assert.ok(corner.releaseLateralG > 1);
    assert.equal(corner.coastMs, 230);
    assert.equal(corner.minSpeedKmh, 110);
    assert.equal(corner.minSpeedPos, 0.0178);
    assert.equal(corner.endMs, 1880);
  });

  test("a 50 ms downshift blip after the release is not the throttle pick-up", () => {
    const [corner] = cornersOf(
      drive([
        STRAIGHT,
        BRAKING,
        { ms: 30, speed: [115, 114] },
        { ms: 50, gas: 0.6, speed: [114, 113] },
        { ms: 150, speed: [113, 110] },
        EXIT,
      ]),
    );
    assert.equal(corner.coastMs, 230);
  });

  test("a second dab before the throttle continues the corner, and its release is the one graded", () => {
    const corners = cornersOf(
      drive([
        STRAIGHT,
        BRAKING,
        { ms: 200, speed: [115, 112] },
        { ms: 100, brake: 0.5, speed: [112, 111] },
        { ms: 300, brake: 0.2, speed: [111, 110] },
        COAST,
        EXIT,
      ]),
    );
    assert.equal(corners.length, 1);
    assert.equal(corners[0].startMs, 500);
    assert.equal(corners[0].releaseMs, 310);
    assert.equal(corners[0].coastMs, 230);
  });

  test("throttle between two brakings makes two corners", () => {
    const corners = cornersOf(
      drive([
        STRAIGHT,
        BRAKING,
        COAST,
        { ms: 150, gas: 0.3, speed: [110, 110] },
        { ms: 400, brake: 0.8, speed: [110, 80] },
        { ms: 200, speed: [80, 78] },
        { ms: 1000, gas: 1, speed: [78, 150] },
      ]),
    );
    assert.deepEqual(
      corners.map((c) => c.startMs),
      [500, 1880],
    );
  });

  test("a 20% tap and a 100 ms tap are not corners", () => {
    const tap = (ms: number, brake: number) =>
      cornersOf(
        drive([STRAIGHT, { ms, brake, speed: [270, 250] }, COAST, EXIT]),
      );
    assert.deepEqual(tap(1000, 0.2), []);
    assert.deepEqual(tap(100, 1), []);
  });

  test("dropping below 15 km/h discards the corner", () => {
    assert.deepEqual(
      cornersOf(
        drive([
          STRAIGHT,
          { ms: 1000, brake: 1, speed: [270, 10] },
          { ms: 200, speed: [10, 10] },
          { ms: 1000, gas: 1, speed: [10, 100] },
        ]),
      ),
      [],
    );
  });

  test("a brake already held when detection starts begins no corner", () => {
    assert.deepEqual(cornersOf(drive([BRAKING, COAST, EXIT])), []);
  });
});

describe("corners of the recorded Imola laps", () => {
  const messages = loadRecordedLaps().map(({ msg }) => msg);
  const division = sessionDivision(
    messages.find((msg) => msg.type === "session")?.sections,
  );
  const laps: LapTelemetrySample[][] = [[]];
  for (const msg of messages) {
    if (msg.type !== "telemetry") continue;
    const sample = toSample(msg);
    const previous = laps[laps.length - 1].at(-1);
    if (previous && hasPositionWrapped(previous.pos, sample.pos)) laps.push([]);
    laps[laps.length - 1].push(sample);
  }
  const cornersByLap = laps.filter(coversLap).map(cornersOf);

  test("every full lap has a corner in Tosa and in Rivazza 1", () => {
    assert.ok(cornersByLap.length > 0);
    for (const corners of cornersByLap) {
      const names = corners.map((c) =>
        sectorLabel(division, sectorIndexAt(division, c.minSpeedPos)),
      );
      assert.ok(names.includes("Tosa"));
      assert.ok(names.includes("Rivazza 1"));
    }
  });

  test("most releases take under 150 ms", () => {
    const corners = cornersByLap.flat();
    const quick = corners.filter((c) => c.releaseMs < 150);
    assert.ok(quick.length > corners.length / 2);
  });
});
