import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { dayLabel } from "./dayLabel";

describe("dayLabel", () => {
  const newYearsEve = new Date(2026, 11, 31, 10).getTime();
  const newYearsDay = new Date(2027, 0, 1, 10).getTime();

  test("today needs no label", () => {
    assert.equal(dayLabel("2026-12-31", newYearsEve), null);
  });

  test("the day before is named, also across a year", () => {
    assert.equal(dayLabel("2026-12-30", newYearsEve), "Yesterday");
    assert.equal(dayLabel("2026-12-31", newYearsDay), "Yesterday");
  });

  test("an older day shows its date, with the year once it has passed", () => {
    assert.equal(dayLabel("2026-12-28", newYearsEve), "28 Dec");
    assert.equal(dayLabel("2026-12-28", newYearsDay), "28 Dec 2026");
  });
});
