import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { TelemetryFrame } from "@rivazza/protocol";

import { loadDemoRecording } from "../../lib/demoRecording.testkit";

import {
  isForwardGear,
  learnShift,
  litSegments,
  NOTHING_LEARNED,
  segmentBand,
  SHIFT_SEGMENTS,
  shiftPointOf,
} from "./shiftLights";

const frame = (
  gear: number,
  rpm: number,
  gas = 1,
  engineLimiterOn = false,
) => ({ gear, rpm, gas, engineLimiterOn });

describe("litSegments", () => {
  test("lights nothing until a shift point is learned", () => {
    assert.equal(litSegments(12000, null), 0);
  });

  test("runs from zero rpm, so idle lights at most the first segment", () => {
    assert.equal(litSegments(0, 7000), 0);
    assert.equal(litSegments(850, 7000), 1);
  });

  test("lights every segment at or over the shift point", () => {
    assert.equal(litSegments(11200, 11200), SHIFT_SEGMENTS);
    assert.equal(litSegments(12600, 11200), SHIFT_SEGMENTS);
  });

  test("an economy shift at 2,500 of 7,000 rpm lights the positive band only", () => {
    const lit = litSegments(2500, 7000);
    assert.equal(lit, 5);
    for (let segment = 1; segment <= lit; segment++)
      assert.equal(segmentBand(segment), "good");
  });
});

describe("segmentBand", () => {
  test("splits the bar 7 good, 5 warning, 3 critical", () => {
    const bands = Array.from({ length: SHIFT_SEGMENTS }, (_, i) =>
      segmentBand(i + 1),
    );
    assert.equal(bands.filter((b) => b === "good").length, 7);
    assert.equal(bands.filter((b) => b === "warning").length, 5);
    assert.equal(bands.filter((b) => b === "critical").length, 3);
  });
});

describe("learnShift", () => {
  test("a full-throttle upshift sets the shift point to the rpm before it", () => {
    const learned = learnShift(NOTHING_LEARNED, frame(4, 7600), frame(5, 6400));
    assert.equal(shiftPointOf(learned), 7600);
  });

  test("an upshift through neutral learns the rpm in the gear it left", () => {
    let learned = NOTHING_LEARNED;
    let lastForward: ReturnType<typeof frame> | null = null;
    for (const f of [frame(4, 7100), frame(1, 7050, 0), frame(5, 6300, 0)]) {
      learned = learnShift(learned, lastForward, f);
      if (isForwardGear(f.gear)) lastForward = f;
    }
    assert.equal(shiftPointOf(learned), 7100);
  });

  test("a part-throttle upshift, a downshift or leaving neutral teaches nothing", () => {
    assert.equal(
      learnShift(NOTHING_LEARNED, frame(4, 5200, 0.4), frame(5, 4300)),
      NOTHING_LEARNED,
    );
    assert.equal(
      learnShift(NOTHING_LEARNED, frame(5, 7000), frame(4, 8200)),
      NOTHING_LEARNED,
    );
    assert.equal(
      learnShift(NOTHING_LEARNED, frame(1, 3000), frame(2, 3000)),
      NOTHING_LEARNED,
    );
  });

  test("the limiter stands in until the first full-throttle upshift", () => {
    const onLimiter = learnShift(
      NOTHING_LEARNED,
      frame(2, 8400),
      frame(2, 8500, 1, true),
    );
    assert.equal(shiftPointOf(onLimiter), 8500);
    const afterUpshift = learnShift(onLimiter, frame(3, 7700), frame(4, 6500));
    assert.equal(shiftPointOf(afterUpshift), 7700);
  });

  test("the shift point only rises", () => {
    const high = learnShift(NOTHING_LEARNED, frame(3, 7700), frame(4, 6500));
    assert.equal(learnShift(high, frame(4, 7200), frame(5, 6100)), high);
  });

  test("over the Imola recording every full-throttle upshift fills the bar", () => {
    const frames = loadDemoRecording().flatMap(({ msg }) =>
      msg.type === "telemetry" ? [msg] : [],
    );
    let learned = NOTHING_LEARNED;
    let lastForward: TelemetryFrame | null = null;
    for (const f of frames) {
      learned = learnShift(learned, lastForward, f);
      if (isForwardGear(f.gear)) lastForward = f;
    }
    const shiftRpm = shiftPointOf(learned);
    let upshifts = 0;
    for (let i = 1; i < frames.length; i++) {
      const [a, b] = [frames[i - 1], frames[i]];
      if (a.gear < 2 || b.gear !== a.gear + 1 || a.gas < 0.9) continue;
      upshifts += 1;
      assert.ok(litSegments(a.rpm, shiftRpm) >= SHIFT_SEGMENTS - 1);
    }
    assert.ok(upshifts > 0);
  });
});
