import type { CarTraits, SessionInfo } from "@rivazza/protocol";

import type { LapStatus } from "../hooks/useLapHistory";
import type { LapTelemetrySample } from "../hooks/useLapRecordings";

import { carCategory, type CarCategory } from "./carCategory";

export const RANKED_LAPS = 3;
const CARD_LIFETIME_MS = 24 * 60 * 60 * 1000;
// Two tabs see the same lap finish at slightly different moments.
const SAME_LAP_WINDOW_MS = 5000;

export type Combination = Pick<
  SessionInfo,
  "driver" | "car" | "track" | "trackConfig"
>;

export type SavedLap = {
  finishedAt: number;
  timeMs: number;
  status: LapStatus;
  complete: boolean;
  hasTrace: boolean;
};

export type DayCard = Combination & {
  day: string;
  laps: SavedLap[];
  // Absent on a card saved before the field existed, or whose sessions never reported it.
  carTraits?: CarTraits;
};

export type FinishedLap = Omit<SavedLap, "hasTrace">;

type CardKey = [
  day: string,
  driver: string,
  car: string,
  track: string,
  trackConfig: string,
];
type TrackKey = [track: string, trackConfig: string];

export const localDay = (at: number): string => {
  const date = new Date(at);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
};

export const emptyCard = (
  { driver, car, track, trackConfig }: Combination,
  finishedAt: number,
): DayCard => ({
  day: localDay(finishedAt),
  driver,
  car,
  track,
  trackConfig,
  laps: [],
});

export const withCarTraits = (
  card: DayCard,
  carTraits: CarTraits | null,
): DayCard => (carTraits ? { ...card, carTraits } : card);

export const cardKey = (card: DayCard): CardKey => [
  card.day,
  card.driver,
  card.car,
  card.track,
  card.trackConfig,
];

export const trackKey = (
  card: Pick<DayCard, "track" | "trackConfig">,
): TrackKey => [card.track, card.trackConfig];

export const cardId = (card: DayCard): string => JSON.stringify(cardKey(card));

export const trackId = (card: DayCard): string =>
  JSON.stringify(trackKey(card));

const categoryOf = ({ car, carTraits }: DayCard): CarCategory =>
  carCategory(car, carTraits ?? null);

export const categoryId = (card: DayCard): string =>
  JSON.stringify([...trackKey(card), categoryOf(card)]);

const fastestFirst = (a: SavedLap, b: SavedLap): number =>
  a.timeMs - b.timeMs || a.finishedAt - b.finishedAt;

export const rankedLaps = (laps: readonly SavedLap[]): SavedLap[] =>
  laps.filter((lap) => lap.hasTrace).sort(fastestFirst);

export const lastLapAt = (card: DayCard): number =>
  Math.max(...card.laps.map((lap) => lap.finishedAt));

const byBestLap = (a: DayCard, b: DayCard): number => {
  const [bestA] = rankedLaps(a.laps);
  const [bestB] = rankedLaps(b.laps);
  if (bestA && bestB) return fastestFirst(bestA, bestB);
  if (!bestA && !bestB) return lastLapAt(b) - lastLapAt(a);
  return bestA ? -1 : 1;
};

const groupBy = <K>(
  cards: readonly DayCard[],
  keyOf: (card: DayCard) => K,
): Map<K, DayCard[]> => {
  const groups = new Map<K, DayCard[]>();
  for (const card of cards) {
    const key = keyOf(card);
    groups.set(key, [...(groups.get(key) ?? []), card]);
  }
  return groups;
};

export type CategoryGroup = { category: CarCategory; cards: DayCard[] };

// Sorting before the split also orders the categories: each one starts at its first card.
const splitByCategory = (trackCards: readonly DayCard[]): CategoryGroup[] =>
  [...groupBy([...trackCards].sort(byBestLap), categoryOf)].map(
    ([category, cards]) => ({ category, cards }),
  );

export const groupByTrack = (cards: readonly DayCard[]): CategoryGroup[][] => {
  const groupLastLapAt = (group: DayCard[]) =>
    Math.max(...group.map(lastLapAt));
  return [...groupBy(cards, trackId).values()]
    .sort((a, b) => groupLastLapAt(b) - groupLastLapAt(a))
    .map(splitByCategory);
};

export const visibleCards = (
  categoryCards: readonly DayCard[],
  isOpen: boolean,
  selectedId: string,
): DayCard[] =>
  categoryCards.filter(
    (card, i) => isOpen || i === 0 || cardId(card) === selectedId,
  );

export const fastestOfEachCategory = (
  tracks: readonly CategoryGroup[][],
): Set<SavedLap> =>
  new Set(
    tracks
      .flat()
      .flatMap(({ cards: [fastest] }) => rankedLaps(fastest.laps).slice(0, 1)),
  );

export type LapRun = {
  card: DayCard;
  laps: { lap: SavedLap; rank: number | null }[];
};

export const lapRuns = (cards: readonly DayCard[]): LapRun[] => {
  const latestFirst = cards
    .flatMap((card) => {
      const ranked = rankedLaps(card.laps);
      return card.laps.map((lap) => ({
        card,
        lap,
        rank: lap.hasTrace ? ranked.indexOf(lap) + 1 : null,
      }));
    })
    .sort((a, b) => b.lap.finishedAt - a.lap.finishedAt);

  const runs: LapRun[] = [];
  for (const { card, lap, rank } of latestFirst) {
    const run = runs.at(-1);
    if (run?.card === card) run.laps.push({ lap, rank });
    else runs.push({ card, laps: [{ lap, rank }] });
  }
  return runs;
};

export type CardUpdate = {
  card: DayCard;
  keepsTrace: boolean;
  droppedTraces: number[];
};

export const addLap = (card: DayCard, lap: FinishedLap): CardUpdate | null => {
  const savedCopy = card.laps.find(
    (saved) =>
      saved.timeMs === lap.timeMs &&
      Math.abs(saved.finishedAt - lap.finishedAt) <= SAME_LAP_WINDOW_MS,
  );
  // A tab opened mid-lap saves a partial copy, which a tab that saw the whole lap replaces.
  const replacesCopy = lap.complete && savedCopy?.complete === false;
  if (savedCopy && !replacesCopy) return null;

  const added: SavedLap = {
    finishedAt: lap.finishedAt,
    timeMs: lap.timeMs,
    status: lap.status,
    complete: lap.complete,
    hasTrace: lap.status === "valid" && lap.complete,
  };
  const laps = [...card.laps.filter((saved) => saved !== savedCopy), added];
  const unranked = new Set(rankedLaps(laps).slice(RANKED_LAPS));
  return {
    card: {
      ...card,
      laps: laps.map((saved) =>
        unranked.has(saved) ? { ...saved, hasTrace: false } : saved,
      ),
    },
    keepsTrace: added.hasTrace && !unranked.has(added),
    droppedTraces: [...unranked]
      .filter((saved) => saved !== added)
      .map((saved) => saved.finishedAt),
  };
};

const isExpired = (card: DayCard, now: number): boolean =>
  now - lastLapAt(card) >= CARD_LIFETIME_MS;

const combinationId = ({ driver, car, track, trackConfig }: Combination) =>
  JSON.stringify([driver, car, track, trackConfig]);

const fastestOfAllDays = (cards: readonly DayCard[]): Set<SavedLap> => {
  const lapsByCombination = new Map<string, SavedLap[]>();
  for (const card of cards) {
    const id = combinationId(card);
    lapsByCombination.set(id, [
      ...(lapsByCombination.get(id) ?? []),
      ...card.laps,
    ]);
  }
  return new Set(
    [...lapsByCombination.values()].flatMap((laps) =>
      rankedLaps(laps).slice(0, RANKED_LAPS),
    ),
  );
};

// A card that loses nothing is returned as the same object: the review reloads when its card changes.
export const withoutExpired = (
  cards: readonly DayCard[],
  now: number,
): DayCard[] => {
  const fastest = fastestOfAllDays(cards);
  return cards.flatMap((card) => {
    if (!isExpired(card, now)) return [card];
    const laps = card.laps.filter((lap) => fastest.has(lap));
    if (laps.length === card.laps.length) return [card];
    return laps.length > 0 ? [{ ...card, laps }] : [];
  });
};

export const unusedTracks = (
  stored: readonly TrackKey[],
  cards: readonly DayCard[],
): TrackKey[] =>
  stored.filter(
    ([track, trackConfig]) =>
      !cards.some(
        (card) => card.track === track && card.trackConfig === trackConfig,
      ),
  );

export type PackedTrace = Record<keyof LapTelemetrySample, Float32Array>;

export const packTrace = (
  samples: readonly LapTelemetrySample[],
): PackedTrace => {
  const column = (field: keyof LapTelemetrySample) =>
    Float32Array.from(samples, (sample) => sample[field]);
  return {
    pos: column("pos"),
    timeMs: column("timeMs"),
    speedKmh: column("speedKmh"),
    gas: column("gas"),
    brake: column("brake"),
    gear: column("gear"),
    steerAngle: column("steerAngle"),
    lateralG: column("lateralG"),
    x: column("x"),
    z: column("z"),
  };
};

export const unpackTrace = (trace: PackedTrace): LapTelemetrySample[] =>
  Array.from(trace.pos, (pos, i) => ({
    pos,
    timeMs: trace.timeMs[i],
    speedKmh: trace.speedKmh[i],
    gas: trace.gas[i],
    brake: trace.brake[i],
    gear: trace.gear[i],
    steerAngle: trace.steerAngle[i],
    lateralG: trace.lateralG[i],
    x: trace.x[i],
    z: trace.z[i],
  }));
