import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { toSample } from "../hooks/useLapRecordings";

import {
  addLap,
  emptyCard,
  isExpired,
  lapsLatestFirst,
  localDay,
  packTrace,
  rankedLaps,
  unpackTrace,
  unusedTracks,
  type DayCard,
  type FinishedLap,
} from "./dayHistory";
import { loadRecordedLaps } from "./demoRecording.testkit";

const HOUR_MS = 60 * 60 * 1000;
const NOON = new Date(2026, 11, 27, 12).getTime();
const IMOLA = {
  driver: "Axel",
  car: "ks_ferrari_sf25",
  track: "imola",
  trackConfig: "gp",
};

const lapAt = (
  minute: number,
  timeMs: number,
  overrides: Partial<FinishedLap> = {},
): FinishedLap => ({
  finishedAt: NOON + minute * 60_000,
  timeMs,
  status: "valid",
  complete: true,
  ...overrides,
});

const cardWith = (...laps: FinishedLap[]): DayCard =>
  laps.reduce(
    (card, lap) => addLap(card, lap)?.card ?? card,
    emptyCard(IMOLA, NOON),
  );

const rankedTimes = (card: DayCard) =>
  rankedLaps(card.laps).map((lap) => lap.timeMs);

describe("localDay", () => {
  test("a lap at 23:59 and the next at 00:01 fall on different days", () => {
    assert.equal(
      localDay(new Date(2026, 11, 31, 23, 59).getTime()),
      "2026-12-31",
    );
    assert.equal(localDay(new Date(2027, 0, 1, 0, 1).getTime()), "2027-01-01");
  });
});

describe("addLap", () => {
  test("a faster lap takes its place and the fourth loses only its trace", () => {
    const card = cardWith(
      lapAt(0, 99_900),
      lapAt(2, 100_200),
      lapAt(4, 100_600),
    );
    const update = addLap(card, lapAt(6, 100_000));
    assert.ok(update);
    assert.deepEqual(rankedTimes(update.card), [99_900, 100_000, 100_200]);
    assert.equal(update.keepsTrace, true);
    assert.deepEqual(update.droppedTraces, [NOON + 4 * 60_000]);
    assert.deepEqual(update.card.laps[2], {
      finishedAt: NOON + 4 * 60_000,
      timeMs: 100_600,
      status: "valid",
      complete: true,
      hasTrace: false,
    });
  });

  test("a lap slower than the ranked three is saved without a trace", () => {
    const card = cardWith(
      lapAt(0, 99_900),
      lapAt(2, 100_200),
      lapAt(4, 100_600),
    );
    const update = addLap(card, lapAt(6, 101_000));
    assert.ok(update);
    assert.equal(update.card.laps.length, 4);
    assert.equal(update.keepsTrace, false);
    assert.deepEqual(update.droppedTraces, []);
  });

  test("the fastest lap is not ranked when it is invalid", () => {
    const card = cardWith(
      lapAt(0, 99_900),
      lapAt(2, 95_000, { status: "invalid" }),
    );
    assert.deepEqual(rankedTimes(card), [99_900]);
    assert.equal(card.laps[1].status, "invalid");
  });

  test("out and in laps keep their status and are not ranked", () => {
    const card = cardWith(
      lapAt(0, 130_000, { status: "out" }),
      lapAt(3, 120_000, { status: "in" }),
    );
    assert.deepEqual(
      card.laps.map((lap) => lap.status),
      ["out", "in"],
    );
    assert.deepEqual(rankedTimes(card), []);
  });

  test("a valid lap recorded only in part is not ranked", () => {
    const update = addLap(
      emptyCard(IMOLA, NOON),
      lapAt(0, 99_900, { complete: false }),
    );
    assert.ok(update);
    assert.equal(update.keepsTrace, false);
    assert.equal(update.card.laps.length, 1);
    assert.deepEqual(rankedTimes(update.card), []);
  });

  test("of two equal times the earlier lap ranks first", () => {
    const card = cardWith(lapAt(4, 99_900), lapAt(2, 99_900));
    assert.deepEqual(
      rankedLaps(card.laps).map((lap) => lap.finishedAt),
      [NOON + 2 * 60_000, NOON + 4 * 60_000],
    );
  });

  test("the same lap saved by a second tab is ignored", () => {
    const card = cardWith(lapAt(0, 99_900));
    const seconds = (count: number) =>
      lapAt(0, 99_900, { finishedAt: NOON + count * 1000 });
    assert.equal(addLap(card, seconds(-1)), null);
    assert.equal(addLap(card, seconds(5)), null);
    assert.notEqual(addLap(card, seconds(6)), null);
  });

  test("a full recording replaces the partial copy a second tab saved first", () => {
    const partial = lapAt(0, 99_900, { complete: false });
    const full = lapAt(0, 99_900, {
      finishedAt: NOON + 40,
      status: "invalid",
    });
    const update = addLap(cardWith(partial), full);
    assert.ok(update);
    assert.deepEqual(update.card.laps, [{ ...full, hasTrace: false }]);

    const valid = addLap(cardWith(partial), { ...full, status: "valid" });
    assert.ok(valid);
    assert.equal(valid.keepsTrace, true);
    assert.deepEqual(rankedTimes(valid.card), [99_900]);
    assert.equal(addLap(valid.card, partial), null);
  });

  test("a hundred laps leave a hundred times and three traces", () => {
    const card = cardWith(
      ...Array.from({ length: 100 }, (_, i) => lapAt(i * 2, 100_000 - i)),
    );
    assert.equal(card.laps.length, 100);
    assert.deepEqual(rankedTimes(card), [99_901, 99_902, 99_903]);
  });
});

describe("lapsLatestFirst", () => {
  test("laps of every card interleave by time, each ranked within its card", () => {
    const imola = cardWith(lapAt(0, 100_200), lapAt(6, 99_900));
    const magione = {
      ...cardWith(lapAt(3, 80_000), lapAt(9, 79_000, { status: "invalid" })),
      track: "magione",
    };
    assert.deepEqual(
      lapsLatestFirst([imola, magione]).map(({ card, lap, rank }) => [
        card.track,
        lap.timeMs,
        rank,
      ]),
      [
        ["magione", 79_000, null],
        ["imola", 99_900, 1],
        ["magione", 80_000, 1],
        ["imola", 100_200, 2],
      ],
    );
  });
});

describe("isExpired", () => {
  const lastLapAtTen = cardWith(lapAt(0, 99_900), lapAt(600, 99_800));
  const tenPm = NOON + 10 * HOUR_MS;

  test("a card from 22:00 is still there at 10:00", () => {
    assert.equal(isExpired(lastLapAtTen, tenPm + 12 * HOUR_MS), false);
  });

  test("a card goes 24 hours after its last lap, not its first", () => {
    assert.equal(isExpired(lastLapAtTen, tenPm + 24 * HOUR_MS - 1), false);
    assert.equal(isExpired(lastLapAtTen, tenPm + 24 * HOUR_MS), true);
  });
});

describe("unusedTracks", () => {
  test("only a track and layout no remaining card uses is unused", () => {
    assert.deepEqual(
      unusedTracks(
        [
          ["imola", "gp"],
          ["imola", "short"],
          ["magione", ""],
        ],
        [cardWith(lapAt(0, 99_900))],
      ),
      [
        ["imola", "short"],
        ["magione", ""],
      ],
    );
  });
});

describe("packTrace", () => {
  test("a recorded Imola lap unpacks to exactly the samples it was packed from", () => {
    const samples = loadRecordedLaps().flatMap(({ msg }) =>
      msg.type === "telemetry" && msg.lapCount === 2 ? [toSample(msg)] : [],
    );
    assert.ok(samples.length > 1000);
    assert.deepEqual(unpackTrace(packTrace(samples)), samples);
  });
});
