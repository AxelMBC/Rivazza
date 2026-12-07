import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { sectorDeltas } from "./sectorDeltas";

const QUARTERS = [0, 0.25, 0.5, 0.75, 1];
const REFERENCE = [6330, 7000, 8000, 9000];

describe("sectorDeltas", () => {
  test("signs gains negative and losses positive", () => {
    const { cells } = sectorDeltas({
      bounds: QUARTERS,
      current: [6210, 7030, null, null],
      previous: null,
      reference: REFERENCE,
      pos: 0.6,
    });
    assert.deepEqual(cells.slice(0, 2), [
      { deltaMs: -120, source: "current" },
      { deltaMs: 30, source: "current" },
    ]);
  });

  test("a sector the current lap doesn't cover carries the previous lap over", () => {
    const { cells } = sectorDeltas({
      bounds: QUARTERS,
      current: [null, 7030, null, null],
      previous: [6400, 7100, 7900, 9100],
      reference: REFERENCE,
      pos: 0.6,
    });
    assert.deepEqual(cells, [
      { deltaMs: 70, source: "previous" },
      { deltaMs: 30, source: "current" },
      { deltaMs: -100, source: "previous" },
      { deltaMs: 100, source: "previous" },
    ]);
  });

  test("a sector with no previous value is inert", () => {
    const { cells } = sectorDeltas({
      bounds: QUARTERS,
      current: [6210, null, null, null],
      previous: null,
      reference: REFERENCE,
      pos: 0.3,
    });
    assert.deepEqual(cells, [
      { deltaMs: -120, source: "current" },
      null,
      null,
      null,
    ]);
  });

  test("without a reference every cell is inert and there is no readout", () => {
    const { cells, readout } = sectorDeltas({
      bounds: QUARTERS,
      current: [6210, 7030, null, null],
      previous: [6400, 7100, 7900, 9100],
      reference: null,
      pos: 0.6,
    });
    assert.deepEqual(cells, [null, null, null, null]);
    assert.equal(readout, null);
  });

  test("the readout names the previous lap's last sector until one is completed", () => {
    const previous = [6400, 7100, 7900, 9100];
    const before = sectorDeltas({
      bounds: QUARTERS,
      current: [null, null, null, null],
      previous,
      reference: REFERENCE,
      pos: 0.1,
    });
    assert.deepEqual(before.readout, {
      deltaMs: 100,
      source: "previous",
      index: 3,
    });

    const after = sectorDeltas({
      bounds: QUARTERS,
      current: [6210, 6790, null, null],
      previous,
      reference: REFERENCE,
      pos: 0.55,
    });
    assert.deepEqual(after.readout, {
      deltaMs: -210,
      source: "current",
      index: 1,
    });
  });

  test("a current-lap time ahead of the reported position isn't shown yet", () => {
    const { cells, readout } = sectorDeltas({
      bounds: QUARTERS,
      current: [6210, null, null, null],
      previous: null,
      reference: REFERENCE,
      pos: 0.249,
    });
    assert.equal(cells[0], null);
    assert.equal(readout, null);
  });

  test("the previous lap being the reference reads zero everywhere", () => {
    const { cells } = sectorDeltas({
      bounds: QUARTERS,
      current: [null, null, null, null],
      previous: REFERENCE,
      reference: REFERENCE,
      pos: 0.1,
    });
    assert.deepEqual(
      cells.map((c) => c?.deltaMs),
      [0, 0, 0, 0],
    );
  });
});
