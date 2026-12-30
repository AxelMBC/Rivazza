import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { toSample } from "../hooks/useLapRecordings";

import {
  addLap,
  cardId,
  cardKey,
  categoryId,
  emptyCard,
  fastestOfEachCategory,
  groupByTrack,
  lapRuns,
  localDay,
  packTrace,
  rankedLaps,
  unpackTrace,
  unusedTracks,
  visibleCards,
  withCarTraits,
  withoutExpired,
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

describe("withCarTraits", () => {
  const formula = { class: "race", tags: ["Formula 1"] };

  test("a card started without class and tags takes the session's and stays the same card", () => {
    const card = cardWith(lapAt(0, 99_900));
    const updated = withCarTraits(card, formula);
    assert.deepEqual(updated, { ...card, carTraits: formula });
    assert.deepEqual(cardKey(updated), cardKey(card));
    assert.deepEqual(
      addLap(updated, lapAt(2, 100_200))?.card.carTraits,
      formula,
    );
  });

  test("a session that reports none leaves the ones the card had", () => {
    const card = withCarTraits(cardWith(lapAt(0, 99_900)), formula);
    assert.deepEqual(withCarTraits(card, null).carTraits, formula);
  });

  test("the last session's replace the ones the card had", () => {
    const card = withCarTraits(cardWith(lapAt(0, 99_900)), formula);
    const edited = { class: "race", tags: ["f1"] };
    assert.deepEqual(withCarTraits(card, edited).carTraits, edited);
  });
});

const GT3 = { class: "race", tags: ["gt3"] };
const STREET = { class: "street", tags: [] };

describe("groupByTrack", () => {
  const magione = { track: "magione", trackConfig: "" };
  const abarth = { car: "abarth500" };
  const cardsByTrack = (cards: DayCard[]) =>
    groupByTrack(cards).map((categories) =>
      categories.flatMap((group) => group.cards),
    );

  test("the track with the latest lap comes first, its cars fastest first", () => {
    const abarthAtImola = { ...cardWith(lapAt(3, 130_000)), ...abarth };
    const ferrariAtImola = cardWith(lapAt(0, 99_900));
    const ferrariAtMagione = { ...cardWith(lapAt(6, 80_000)), ...magione };
    assert.deepEqual(
      cardsByTrack([abarthAtImola, ferrariAtImola, ferrariAtMagione]),
      [[ferrariAtMagione], [ferrariAtImola, abarthAtImola]],
    );
  });

  test("two layouts of one track are two groups", () => {
    const gp = cardWith(lapAt(3, 99_900));
    const short = { ...cardWith(lapAt(0, 60_000)), trackConfig: "short" };
    assert.deepEqual(cardsByTrack([gp, short]), [[gp], [short]]);
  });

  test("the same car on two days keeps a card for each, the faster first", () => {
    const today = cardWith(lapAt(0, 100_200));
    const past = {
      ...cardWith(lapAt(-3 * 24 * 60, 99_900)),
      day: "2026-12-24",
    };
    assert.deepEqual(cardsByTrack([today, past]), [[past, today]]);
  });

  test("cards with no ranked lap come last, latest first", () => {
    const invalidAt = (minute: number) =>
      cardWith(lapAt(minute, 90_000, { status: "invalid" }));
    const older = { ...invalidAt(3), car: "older" };
    const latest = { ...invalidAt(6), car: "latest" };
    const timed = cardWith(lapAt(0, 99_900));
    assert.deepEqual(cardsByTrack([older, latest, timed]), [
      [timed, latest, older],
    ]);
  });

  test("a mixed track is split by category, the quickest category first", () => {
    const bmw = { ...cardWith(lapAt(6, 105_000)), car: "bmw_m4_gt3_acc" };
    const mercedes = {
      ...cardWith(lapAt(3, 104_000)),
      car: "mercedes_sls_gt3",
    };
    const formula = {
      ...cardWith(lapAt(0, 80_000)),
      carTraits: { class: "race", tags: ["Formula 1"] },
    };
    assert.deepEqual(groupByTrack([bmw, mercedes, formula]), [
      [
        { category: "Formula", cards: [formula] },
        { category: "GT3", cards: [mercedes, bmw] },
      ],
    ]);
  });

  test("cars of one category stay in one group", () => {
    const bmw = { ...cardWith(lapAt(0, 105_000)), car: "bmw_m4_gt3_acc" };
    const z06 = { ...cardWith(lapAt(3, 104_000)), car: "z06", carTraits: GT3 };
    assert.deepEqual(groupByTrack([bmw, z06]), [
      [{ category: "GT3", cards: [z06, bmw] }],
    ]);
  });

  test("categories with no ranked lap come last, the latest driven first", () => {
    const invalidAt = (minute: number) =>
      cardWith(lapAt(minute, 90_000, { status: "invalid" }));
    const other = invalidAt(3);
    const street = { ...invalidAt(6), carTraits: STREET };
    const gt3 = { ...cardWith(lapAt(0, 105_000)), carTraits: GT3 };
    assert.deepEqual(groupByTrack([other, street, gt3]), [
      [
        { category: "GT3", cards: [gt3] },
        { category: "Street", cards: [street] },
        { category: "Other", cards: [other] },
      ],
    ]);
  });
});

describe("categoryId", () => {
  const gt3 = { ...cardWith(lapAt(0, 104_000)), carTraits: GT3 };

  test("two cars of one category on one track share it", () => {
    const bmw = { ...cardWith(lapAt(3, 105_000)), car: "bmw_z4_gt3" };
    assert.equal(categoryId(bmw), categoryId(gt3));
  });

  test("another category, track or layout has its own", () => {
    const others = [
      { ...gt3, carTraits: STREET },
      { ...gt3, track: "magione" },
      { ...gt3, trackConfig: "short" },
    ];
    assert.equal(new Set([gt3, ...others].map(categoryId)).size, 4);
  });
});

describe("visibleCards", () => {
  const [first, second, third] = ["first", "second", "third"].map((car, i) => ({
    ...cardWith(lapAt(i, 100_000 + i)),
    car,
  }));
  const cards = [first, second, third];
  const elsewhere = { ...first, track: "magione" };

  test("an open category shows every card", () => {
    assert.deepEqual(visibleCards(cards, true, cardId(first)), cards);
  });

  test("a closed one shows only its first when that is the selected one", () => {
    assert.deepEqual(visibleCards(cards, false, cardId(first)), [first]);
  });

  test("a closed one keeps the selected card under its first", () => {
    assert.deepEqual(visibleCards(cards, false, cardId(third)), [first, third]);
  });

  test("a closed one shows only its first when the selection is elsewhere", () => {
    assert.deepEqual(visibleCards(cards, false, cardId(elsewhere)), [first]);
  });

  test("a single card is always shown", () => {
    assert.deepEqual(visibleCards([first], false, cardId(elsewhere)), [first]);
  });
});

describe("fastestOfEachCategory", () => {
  const fastestOf = (...cards: DayCard[]) => [
    ...fastestOfEachCategory(groupByTrack(cards)),
  ];

  test("two cars of one category give one lap, and each layout its own", () => {
    const ferrari = cardWith(lapAt(0, 99_900), lapAt(2, 100_200));
    const abarth = { ...cardWith(lapAt(6, 130_000)), car: "abarth500" };
    const short = { ...cardWith(lapAt(4, 60_000)), trackConfig: "short" };
    assert.deepEqual(fastestOf(abarth, short, ferrari), [
      ferrari.laps[0],
      short.laps[0],
    ]);
  });

  test("of two equal times the earlier lap wins", () => {
    const later = cardWith(lapAt(4, 99_900));
    const earlier = { ...cardWith(lapAt(2, 99_900)), car: "abarth500" };
    assert.deepEqual(fastestOf(later, earlier), [earlier.laps[0]]);
  });

  test("each category of a track gives its own lap, on each layout", () => {
    const gt3 = { ...cardWith(lapAt(0, 104_000)), carTraits: GT3 };
    const slowerGt3 = { ...cardWith(lapAt(1, 105_000)), car: "bmw_z4_gt3" };
    const street = { ...cardWith(lapAt(2, 130_000)), carTraits: STREET };
    const shortGt3 = {
      ...cardWith(lapAt(-3, 60_000)),
      trackConfig: "short",
      carTraits: GT3,
    };
    assert.deepEqual(fastestOf(slowerGt3, street, shortGt3, gt3), [
      gt3.laps[0],
      street.laps[0],
      shortGt3.laps[0],
    ]);
  });

  test("a category with no ranked lap gives none", () => {
    const card = cardWith(lapAt(0, 95_000, { status: "invalid" }));
    assert.deepEqual(fastestOf(card), []);
  });
});

describe("lapRuns", () => {
  const runsOf = (...cards: DayCard[]) =>
    lapRuns(cards).map(({ card, laps }) => [
      card.track,
      ...laps.map(({ lap, rank }) => [lap.timeMs, rank]),
    ]);

  test("alternating cars split into runs, each lap ranked within its card", () => {
    const imola = cardWith(lapAt(0, 100_200), lapAt(6, 99_900));
    const magione = {
      ...cardWith(
        lapAt(3, 80_000),
        lapAt(9, 79_000, { status: "invalid" }),
        lapAt(12, 81_000),
      ),
      track: "magione",
    };
    assert.deepEqual(runsOf(imola, magione), [
      ["magione", [81_000, 2], [79_000, null]],
      ["imola", [99_900, 1]],
      ["magione", [80_000, 1]],
      ["imola", [100_200, 2]],
    ]);
  });

  test("two sessions of one card with nothing between them stay one run", () => {
    const card = cardWith(lapAt(0, 100_200), lapAt(300, 99_900));
    assert.deepEqual(runsOf(card), [["imola", [99_900, 1], [100_200, 2]]]);
  });
});

describe("withoutExpired", () => {
  const DAY_MINUTES = 24 * 60;
  const dayCard = (day: number, ...times: number[]): DayCard => ({
    ...cardWith(...times.map((time, i) => lapAt(day * DAY_MINUTES + i, time))),
    day: localDay(NOON + day * 24 * HOUR_MS),
  });
  const noonOf = (day: number) => NOON + day * 24 * HOUR_MS;
  const timesOf = (cards: DayCard[]) =>
    cards.map((card) => card.laps.map((lap) => lap.timeMs));

  test("a card keeps every lap until 24 hours after its last one, not its first", () => {
    const card = cardWith(
      lapAt(0, 99_900),
      lapAt(600, 130_000, { status: "out" }),
    );
    const tenPm = NOON + 10 * HOUR_MS;
    const [kept] = withoutExpired([card], tenPm + 24 * HOUR_MS - 1);
    assert.equal(kept, card);
    assert.deepEqual(timesOf(withoutExpired([card], tenPm + 24 * HOUR_MS)), [
      [99_900],
    ]);
  });

  test("an expired card keeps only its ranked laps", () => {
    const card = cardWith(
      lapAt(0, 100_600),
      lapAt(2, 95_000, { status: "invalid" }),
      lapAt(4, 99_900),
      lapAt(6, 100_000),
      lapAt(8, 100_200),
    );
    assert.deepEqual(timesOf(withoutExpired([card], noonOf(3))), [
      [99_900, 100_000, 100_200],
    ]);
  });

  test("an expired card with no ranked lap goes", () => {
    const card = cardWith(lapAt(0, 95_000, { status: "invalid" }));
    assert.deepEqual(withoutExpired([card], noonOf(3)), []);
  });

  test("three laps are kept over all the past days, not three per day", () => {
    const cards = [
      dayCard(0, 99_000, 101_000),
      dayCard(1, 102_000, 103_000),
      dayCard(2, 98_000, 100_000),
    ];
    assert.deepEqual(timesOf(withoutExpired(cards, noonOf(9))), [
      [99_000],
      [98_000, 100_000],
    ]);
  });

  test("a faster lap today removes the slowest of the kept three", () => {
    const past = dayCard(0, 99_000, 100_000, 101_000);
    const today = dayCard(5, 98_000);
    assert.deepEqual(timesOf(withoutExpired([past, today], noonOf(5))), [
      [99_000, 100_000],
      [98_000],
    ]);
  });

  test("slower laps today stay beside the kept ones for their 24 hours", () => {
    const past = dayCard(0, 99_000, 100_000, 101_000);
    const today = dayCard(5, 104_000, 105_000);
    const kept = withoutExpired([past, today], noonOf(5));
    assert.equal(kept[0], past);
    assert.equal(kept[1], today);
    assert.deepEqual(withoutExpired(kept, noonOf(7)), [past]);
  });

  test("another car, driver or layout has its own three", () => {
    const imola = dayCard(0, 99_000, 99_100, 99_200);
    const others = [
      { ...dayCard(0, 110_000), car: "abarth500" },
      { ...dayCard(0, 111_000), driver: "Guest" },
      { ...dayCard(0, 112_000), trackConfig: "short" },
    ];
    assert.deepEqual(withoutExpired([imola, ...others], noonOf(3)), [
      imola,
      ...others,
    ]);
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
