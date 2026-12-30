import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  carTraitsFromUiCar,
  maxRpmFromUiCar,
  topSpeedFromUiCar,
} from "./carAssets.js";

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

describe("carTraitsFromUiCar", () => {
  test("reports the class and tags as the file writes them", () => {
    assert.deepEqual(
      carTraitsFromUiCar(
        `{ "class": "race", "tags": ["#GTE-GT3", "rwd", "Deploy,Senna"] }`,
      ),
      { class: "race", tags: ["#GTE-GT3", "rwd", "Deploy,Senna"] },
    );
  });

  test("a car without tags has an empty list", () => {
    const street = { class: "street", tags: [] };
    assert.deepEqual(carTraitsFromUiCar(`{ "class": "street" }`), street);
    assert.deepEqual(
      carTraitsFromUiCar(`{ "class": "street", "tags": [] }`),
      street,
    );
  });

  test("a missing or empty class is null beside the tags", () => {
    const tagged = { class: null, tags: ["gt3"] };
    assert.deepEqual(carTraitsFromUiCar(`{ "tags": ["gt3"] }`), tagged);
    assert.deepEqual(
      carTraitsFromUiCar(`{ "class": "", "tags": ["gt3"] }`),
      tagged,
    );
  });

  test("tolerates raw control characters", () => {
    const text = `{ "description": "line\u0001\nbreak", "tags": [\n\t"rwd",\n\t"gt3"\n], "class": "race" }`;
    assert.deepEqual(carTraitsFromUiCar(text), {
      class: "race",
      tags: ["rwd", "gt3"],
    });
  });

  test("neither a class nor a tag gives null", () => {
    assert.equal(carTraitsFromUiCar(`{ "name": "x" }`), null);
    assert.equal(carTraitsFromUiCar(`{ "class": "", "tags": [""] }`), null);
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
