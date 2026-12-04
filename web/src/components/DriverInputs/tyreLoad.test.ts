import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  LOAD_OPACITY_FLOOR,
  tyreLoadOpacity,
  tyreLoadShares,
} from "./tyreLoad";

describe("tyreLoadShares", () => {
  test("even load gives quarters", () => {
    assert.deepEqual(
      tyreLoadShares([2500, 2500, 2500, 2500]),
      [0.25, 0.25, 0.25, 0.25],
    );
  });

  test("a zero total gives quarters", () => {
    assert.deepEqual(tyreLoadShares([0, 0, 0, 0]), [0.25, 0.25, 0.25, 0.25]);
  });

  test("a negative total gives quarters", () => {
    assert.deepEqual(
      tyreLoadShares([-10, -10, 5, 5]),
      [0.25, 0.25, 0.25, 0.25],
    );
  });

  test("front-heavy load gives larger front shares", () => {
    const [fl, fr, rl, rr] = tyreLoadShares([3500, 3500, 1500, 1500]);
    assert.ok(fl > rl && fl > rr);
    assert.ok(fr > rl && fr > rr);
  });

  test("scaling every load by the same factor leaves the shares unchanged", () => {
    const load = [3100, 2900, 2200, 1800];
    const scaled = tyreLoadShares(load.map((l) => l * 1.8));
    tyreLoadShares(load).forEach((share, i) => {
      assert.ok(Math.abs(share - scaled[i]) < 1e-12);
    });
  });
});

describe("tyreLoadOpacity", () => {
  test("a quarter share is mid intensity", () => {
    assert.equal(tyreLoadOpacity(0.25), 0.5);
  });

  test("half the total or more is full intensity", () => {
    assert.equal(tyreLoadOpacity(0.5), 1);
    assert.equal(tyreLoadOpacity(0.8), 1);
  });

  test("a zero-load wheel maps to the floor", () => {
    const [lifted] = tyreLoadShares([0, 3000, 3000, 4000]);
    assert.equal(tyreLoadOpacity(lifted), LOAD_OPACITY_FLOOR);
  });
});
