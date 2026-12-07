import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { maxRpmFromUiCar, topSpeedFromUiCar } from "./carAssets.js";

describe("maxRpmFromUiCar", () => {
  test("takes the highest rpm of the power curve", () => {
    const text = `{ "name": "Mazda MX-5 ND", "powerCurve": [
      ["500", "6"], ["3000", "70"], ["6000", "160"], ["7000", "134"]
    ], "torqueCurve": [["500", "120"], ["9000", "1"]] }`;
    assert.equal(maxRpmFromUiCar(text), 7000);
  });

  test("reads bare numbers and tolerates raw control characters", () => {
    const text = `{ "description": "line\u0001break", "powerCurve": [[0, 0], [7250, 192]] }`;
    assert.equal(maxRpmFromUiCar(text), 7250);
  });

  test("a placeholder or missing curve gives null", () => {
    assert.equal(maxRpmFromUiCar(`{ "powerCurve": [[0, 0]] }`), null);
    assert.equal(maxRpmFromUiCar(`{ "powerCurve": [] }`), null);
    assert.equal(maxRpmFromUiCar(`{ "name": "x" }`), null);
  });
});

describe("topSpeedFromUiCar", () => {
  test("reads the advertised top speed", () => {
    assert.equal(
      topSpeedFromUiCar(`{ "specs": { "topspeed": "211km/h" } }`),
      211,
    );
  });
});
