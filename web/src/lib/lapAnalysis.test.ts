import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { LapRecord } from "../hooks/useLapHistory";
import {
  toSample,
  type LapRecording,
  type LapTelemetrySample,
} from "../hooks/useLapRecordings";

import { loadDemoRecording } from "./demoRecording.testkit";
import {
  bestSectors,
  coversLap,
  fasterLap,
  interpolateTimeAt,
  positionByTime,
  sectorOwners,
  sectorTimes,
  sessionBestLap,
  theoreticalBestMs,
} from "./lapAnalysis";
import { hasPositionWrapped } from "./lapTransition";

const HALVES = [0, 0.5, 1];
const QUARTERS = [0, 0.25, 0.5, 0.75, 1];

const sample = (pos: number, timeMs: number): LapTelemetrySample => ({
  pos,
  timeMs,
  speedKmh: 0,
  gas: 0,
  brake: 0,
  gear: 0,
  steerAngle: 0,
  lateralG: 0,
  x: 0,
  z: 0,
});

const recordingOf = (
  lap: number,
  sectorMs: readonly number[],
): LapRecording => {
  const samples = [sample(0, 0)];
  let timeMs = 0;
  sectorMs.forEach((ms, i) => {
    timeMs += ms;
    samples.push(sample((i + 1) / sectorMs.length, timeMs));
  });
  return { lap, timeMs, complete: true, samples };
};

describe("coversLap", () => {
  test("a lap sampled from near the line to near the line is covered", () => {
    assert.equal(coversLap([{ pos: 0.03 }, { pos: 0.5 }, { pos: 0.97 }]), true);
  });

  test("a lap whose samples start after 5% is not covered", () => {
    assert.equal(coversLap([{ pos: 0.1 }, { pos: 0.97 }]), false);
  });

  test("a lap whose samples end before 95% is not covered", () => {
    assert.equal(coversLap([{ pos: 0.03 }, { pos: 0.9 }]), false);
  });

  test("a single sample covers nothing", () => {
    assert.equal(coversLap([{ pos: 0 }]), false);
  });
});

describe("interpolateTimeAt", () => {
  const samples = [
    { pos: 0.2, timeMs: 10000 },
    { pos: 0.4, timeMs: 30000 },
  ];

  test("a position between two samples is timed linearly", () => {
    assert.equal(interpolateTimeAt(samples, 0.3), 20000);
  });

  test("a position on a sample takes its time", () => {
    assert.equal(interpolateTimeAt(samples, 0.4), 30000);
  });

  test("a position outside the samples has no time", () => {
    assert.equal(interpolateTimeAt(samples, 0.1), null);
    assert.equal(interpolateTimeAt(samples, 0.5), null);
  });
});

describe("fasterLap", () => {
  const slow = recordingOf(1, [41000, 40000]);
  const fast = recordingOf(2, [40000, 40000]);

  test("the lower lap time wins, whichever side it is on", () => {
    assert.equal(fasterLap(slow, fast), fast);
    assert.equal(fasterLap(fast, slow), fast);
  });

  test("an equal time keeps the current lap", () => {
    assert.equal(fasterLap(fast, recordingOf(3, [40000, 40000])), fast);
  });

  test("a missing or untimed lap never wins", () => {
    assert.equal(fasterLap(null, null), null);
    assert.equal(fasterLap(fast, null), fast);
    assert.equal(fasterLap(null, fast), fast);
    assert.equal(fasterLap(fast, { ...slow, timeMs: null }), fast);
  });
});

describe("sessionBestLap", () => {
  test("only valid, complete laps qualify", () => {
    const valid = recordingOf(1, [41000, 40000]);
    const invalid = recordingOf(2, [30000, 30000]);
    const pit = recordingOf(3, [20000, 20000]);
    const incomplete = { ...recordingOf(4, [10000]), complete: false };
    const laps: LapRecord[] = [
      { lap: 1, timeMs: 81000, status: "valid" },
      { lap: 2, timeMs: 60000, status: "invalid" },
      { lap: 3, timeMs: 40000, status: "out" },
      { lap: 4, timeMs: 10000, status: "valid" },
    ];
    assert.equal(
      sessionBestLap([valid, invalid, pit, incomplete], laps),
      valid,
    );
  });
});

describe("positionByTime", () => {
  const at = (
    pos: number,
    timeMs: number,
    x: number,
    z: number,
  ): LapTelemetrySample => ({ ...sample(pos, timeMs), x, z });

  test("a time between two samples is placed linearly", () => {
    const positionAt = positionByTime([at(0, 0, 0, 0), at(1, 1000, 100, 40)]);
    assert.deepEqual(positionAt(250), { x: 25, z: 10 });
  });

  test("both ends belong to the trace and nothing beyond them does", () => {
    const positionAt = positionByTime([at(0, 20, 1, 2), at(1, 1000, 3, 4)]);
    assert.deepEqual(positionAt(20), { x: 1, z: 2 });
    assert.deepEqual(positionAt(1000), { x: 3, z: 4 });
    assert.equal(positionAt(19), null);
    assert.equal(positionAt(1001), null);
  });

  test("samples still carrying the previous lap's clock are skipped", () => {
    const positionAt = positionByTime([
      at(0.0001, 99921, -20, 0),
      at(0.0003, 99933, -10, 0),
      at(0.0006, 18, 0, 0),
      at(0.5, 50018, 100, 0),
      at(1, 100018, 200, 0),
    ]);
    assert.deepEqual(positionAt(18), { x: 0, z: 0 });
    assert.deepEqual(positionAt(25018), { x: 50, z: 0 });
    assert.deepEqual(positionAt(99918), { x: 199.8, z: 0 });
    assert.equal(positionAt(10), null);
  });

  test("too few samples place nothing", () => {
    assert.equal(positionByTime([])(0), null);
    assert.equal(positionByTime([at(0, 0, 0, 0)])(0), null);
  });

  test("a recorded Imola lap is found where the car was at each time", () => {
    const frames = loadDemoRecording().flatMap(({ msg }) =>
      msg.type === "telemetry" ? [msg] : [],
    );
    const wraps = frames.flatMap((frame, i) =>
      i > 0 &&
      hasPositionWrapped(frames[i - 1].normalizedPos, frame.normalizedPos)
        ? [i]
        : [],
    );
    const lap = frames.slice(wraps[1], wraps[2]).map(toSample);
    const clockStart = lap.findIndex(
      (s, i) => i > 0 && s.timeMs < lap[i - 1].timeMs,
    );
    assert.equal(clockStart, 2);

    const positionAt = positionByTime(lap);
    for (const s of lap.slice(clockStart)) {
      const pos = positionAt(s.timeMs);
      assert.ok(pos);
      assert.ok(Math.hypot(pos.x - s.x, pos.z - s.z) < 2);
    }
    assert.equal(positionAt(lap[0].timeMs), null);
  });
});

describe("sectorTimes", () => {
  test("a fully sampled lap splits into its equal-length slices", () => {
    assert.deepEqual(
      sectorTimes(recordingOf(1, [20000, 22000, 18000, 21000]), QUARTERS),
      [20000, 22000, 18000, 21000],
    );
  });

  test("a lap sampled from just after the line to just before it is closed by 0 and the lap time", () => {
    const rec: LapRecording = {
      lap: 1,
      timeMs: 80500,
      complete: true,
      samples: [sample(0.02, 1000), sample(0.5, 40000), sample(0.98, 79000)],
    };
    assert.deepEqual(sectorTimes(rec, HALVES), [40000, 40500]);
  });

  test("unequal bounds time each sector between its own boundaries", () => {
    const rec: LapRecording = {
      lap: 1,
      timeMs: 100000,
      complete: true,
      samples: [sample(0, 0), sample(1, 100000)],
    };
    assert.deepEqual(
      sectorTimes(rec, [0, 0.1, 0.85, 1]),
      [10000, 75000, 15000],
    );
  });

  test("slices before a partial lap's first sample have no time", () => {
    const rec: LapRecording = {
      lap: 1,
      timeMs: null,
      complete: false,
      samples: [
        sample(0.3, 0),
        sample(0.5, 20000),
        sample(0.75, 45000),
        sample(1, 70000),
      ],
    };
    assert.deepEqual(sectorTimes(rec, QUARTERS), [null, null, 25000, 25000]);
  });
});

describe("best sectors", () => {
  const recordings = [
    recordingOf(1, [20000, 22000, 18000, 21000]),
    recordingOf(2, [15000, 25000, 25000, 25000]),
    recordingOf(3, [19000, 23000, 18500, 20000]),
    recordingOf(4, [10000, 10000, 10000, 10000]),
  ];
  const laps: LapRecord[] = [
    { lap: 1, timeMs: 81000, status: "valid" },
    { lap: 2, timeMs: 90000, status: "invalid" },
    { lap: 3, timeMs: 80500, status: "valid" },
    { lap: 4, timeMs: 40000, status: "in" },
  ];

  test("the best of each sector is taken from valid laps only", () => {
    assert.deepEqual(
      bestSectors(recordings, laps, QUARTERS),
      [19000, 22000, 18000, 20000],
    );
  });

  test("a sector's owner can be an invalid lap, flagged as such, but never a pit lap", () => {
    assert.deepEqual(sectorOwners(recordings, laps, QUARTERS), [
      { lap: 2, timeMs: 15000, invalid: true },
      { lap: 1, timeMs: 22000, invalid: false },
      { lap: 1, timeMs: 18000, invalid: false },
      { lap: 3, timeMs: 20000, invalid: false },
    ]);
  });

  test("a recording with no lap in the log owns no sector", () => {
    assert.deepEqual(
      sectorOwners([recordingOf(9, [1000, 1000])], laps, HALVES),
      [null, null],
    );
  });

  test("the theoretical best is the sum of the best sectors", () => {
    assert.equal(theoreticalBestMs([19000, 22000, 18000, 20000]), 79000);
  });

  test("a sector with no best leaves no theoretical best", () => {
    assert.equal(theoreticalBestMs([19000, null, 18000, 20000]), null);
  });
});
