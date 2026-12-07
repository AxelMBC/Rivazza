import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  aidLines,
  assistLevel,
  GAMER_AIDS,
  PRO_AIDS,
  RACER_AIDS,
} from "./assistLevel";

describe("assistLevel", () => {
  test("each AC preset's aids classify as that preset", () => {
    assert.equal(assistLevel(GAMER_AIDS), "Gamer");
    assert.equal(assistLevel(RACER_AIDS), "Racer");
    assert.equal(assistLevel(PRO_AIDS), "Pro");
  });

  test("Pro with auto blip on is Custom", () => {
    assert.equal(assistLevel({ ...PRO_AIDS, autoBlip: true }), "Custom");
  });

  test("Racer with stability at 70% is Custom", () => {
    assert.equal(assistLevel({ ...RACER_AIDS, stabilityPct: 70 }), "Custom");
  });

  test("Pro with forced ABS is Custom", () => {
    assert.equal(assistLevel({ ...PRO_AIDS, abs: "on" }), "Custom");
  });
});

describe("aidLines", () => {
  test("lists every aid's setting", () => {
    assert.deepEqual(aidLines({ ...PRO_AIDS, autoBlip: true }), [
      "Ideal line: off",
      "Auto shifter: off",
      "Auto clutch: off",
      "Auto blip: on",
      "Stability control: 0%",
      "ABS: factory",
      "Traction control: factory",
    ]);
  });
});
