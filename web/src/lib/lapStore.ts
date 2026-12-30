import type { CarTraits, SessionInfo } from "@rivazza/protocol";

import type { LapTelemetrySample } from "../hooks/useLapRecordings";

import {
  addLap,
  cardId,
  cardKey,
  emptyCard,
  lastLapAt,
  packTrace,
  rankedLaps,
  trackKey,
  unpackTrace,
  unusedTracks,
  withCarTraits,
  withoutExpired,
  type Combination,
  type DayCard,
  type FinishedLap,
  type PackedTrace,
} from "./dayHistory";

const DB_NAME = "rivazza";
// A bump deletes every saved lap, the kept best ones included: add an optional field instead, which needs none.
const DB_VERSION = 2;
const CARDS = "cards";
const TRACES = "traces";
const TRACKS = "tracks";
const STORES = [CARDS, TRACES, TRACKS] as const;

export type StoredTrack = Pick<
  SessionInfo,
  "meta" | "edges" | "sections" | "lanes"
>;

type Stores = Record<(typeof STORES)[number], IDBObjectStore>;

let connection: Promise<IDBDatabase> | null = null;

const openDatabase = (): Promise<IDBDatabase> =>
  new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      for (const name of Array.from(db.objectStoreNames))
        db.deleteObjectStore(name);
      for (const name of STORES) db.createObjectStore(name);
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onclose = () => {
        connection = null;
      };
      db.onversionchange = () => {
        connection = null;
        db.close();
      };
      resolve(db);
    };
    request.onblocked = () =>
      reject(new Error("another tab holds an older lap history open"));
    request.onerror = () => reject(request.error);
  });

const database = (): Promise<IDBDatabase> => {
  connection ??= openDatabase().catch((error: unknown) => {
    connection = null;
    throw error;
  });
  return connection;
};

const resultOf = <T>(request: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

const inTransaction = async <T>(
  mode: IDBTransactionMode,
  work: (stores: Stores) => Promise<T>,
): Promise<T> => {
  const db = await database();
  const transaction = db.transaction([...STORES], mode);
  const committed = new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error);
  });
  const worked = work({
    cards: transaction.objectStore(CARDS),
    traces: transaction.objectStore(TRACES),
    tracks: transaction.objectStore(TRACKS),
  }).catch((error: unknown) => {
    transaction.abort();
    throw error;
  });
  const [result] = await Promise.all([worked, committed]);
  return result;
};

const traceKey = (card: DayCard, finishedAt: number) => [
  ...cardKey(card),
  finishedAt,
];

const readCards = (stores: Stores): Promise<DayCard[]> => {
  const request: IDBRequest<DayCard[]> = stores.cards.getAll();
  return resultOf(request);
};

const deleteExpired = (
  stores: Stores,
  cards: readonly DayCard[],
  now: number,
): DayCard[] => {
  const kept = withoutExpired(cards, now);
  const keptById = new Map(kept.map((card) => [cardId(card), card]));
  for (const card of cards) {
    const keptCard = keptById.get(cardId(card));
    if (keptCard === card) continue;
    if (keptCard) stores.cards.put(keptCard, cardKey(card));
    else stores.cards.delete(cardKey(card));
    for (const lap of rankedLaps(card.laps))
      if (!keptCard?.laps.includes(lap))
        stores.traces.delete(traceKey(card, lap.finishedAt));
  }
  return kept;
};

const deleteUnusedTracks = async (
  stores: Stores,
  cards: readonly DayCard[],
): Promise<void> => {
  const stored = await resultOf(stores.tracks.getAllKeys());
  // Every key in this store was written by `trackKey`.
  for (const key of unusedTracks(
    stored as ReturnType<typeof trackKey>[],
    cards,
  ))
    stores.tracks.delete(key);
};

type LapToSave = {
  combination: Combination;
  carTraits: CarTraits | null;
  lap: FinishedLap;
  samples: readonly LapTelemetrySample[];
  track: StoredTrack | null;
};

export const saveLap = ({
  combination,
  carTraits,
  lap,
  samples,
  track,
}: LapToSave): Promise<void> =>
  inTransaction("readwrite", async (stores) => {
    const saved = await readCards(stores);
    const empty = emptyCard(combination, lap.finishedAt);
    const id = cardId(empty);
    const current = saved.find((card) => cardId(card) === id) ?? empty;
    if (track) stores.tracks.put(track, trackKey(empty));

    const update = addLap(withCarTraits(current, carTraits), lap);
    if (update) {
      stores.cards.put(update.card, cardKey(update.card));
      if (update.keepsTrace)
        stores.traces.put(
          packTrace(samples),
          traceKey(update.card, lap.finishedAt),
        );
      for (const finishedAt of update.droppedTraces)
        stores.traces.delete(traceKey(update.card, finishedAt));
    }
    const others = saved.filter((card) => card !== current);
    const cards = deleteExpired(
      stores,
      [...others, update?.card ?? current],
      lap.finishedAt,
    );
    await deleteUnusedTracks(stores, cards);
  });

export const listCards = (now: number): Promise<DayCard[]> =>
  inTransaction("readwrite", async (stores) => {
    const cards = deleteExpired(stores, await readCards(stores), now);
    await deleteUnusedTracks(stores, cards);
    return cards.sort((a, b) => lastLapAt(b) - lastLapAt(a));
  });

export type SavedReview = {
  track: StoredTrack;
  // One trace per ranked lap, in rank order.
  traces: LapTelemetrySample[][];
};

export const loadCard = (card: DayCard): Promise<SavedReview> =>
  inTransaction("readonly", async (stores) => {
    const trackRequest: IDBRequest<StoredTrack | undefined> = stores.tracks.get(
      trackKey(card),
    );
    const traceRequests = rankedLaps(card.laps).map(
      (lap): IDBRequest<PackedTrace | undefined> =>
        stores.traces.get(traceKey(card, lap.finishedAt)),
    );
    const [track, ...traces] = await Promise.all([
      resultOf(trackRequest),
      ...traceRequests.map(resultOf<PackedTrace | undefined>),
    ]);
    if (!track) throw new Error("the saved track is missing");
    return {
      track,
      traces: traces.map((trace) => {
        if (!trace) throw new Error("a saved trace is missing");
        return unpackTrace(trace);
      }),
    };
  });

let failureReported = false;

export const reportStorageFailure = (error: unknown) => {
  if (failureReported) return;
  failureReported = true;
  console.error("[lap history] browser storage failed", error);
};
