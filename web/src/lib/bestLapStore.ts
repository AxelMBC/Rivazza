import type { SessionInfo } from "@rivazza/protocol";

import type { LapRecording } from "../hooks/useLapRecordings";

import { fasterLap } from "./lapAnalysis";

type Combination = Pick<
  SessionInfo,
  "driver" | "car" | "track" | "trackConfig"
>;

type SavedLap = { savedAt: number; recording: LapRecording };

const DB_NAME = "rivazza";
const STORE = "best-laps";
// Bump whenever LapRecording or its samples change shape: the upgrade drops every
// saved lap, so an old shape is never read as the new one.
const DB_VERSION = 1;

const keyOf = ({ driver, car, track, trackConfig }: Combination) => [
  driver,
  car,
  track,
  trackConfig,
];

const openDb = (): Promise<IDBDatabase> =>
  new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (db.objectStoreNames.contains(STORE)) db.deleteObjectStore(STORE);
      db.createObjectStore(STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

const runTransaction = async (
  mode: IDBTransactionMode,
  work: (store: IDBObjectStore) => void,
): Promise<void> => {
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE, mode);
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error);
      work(transaction.objectStore(STORE));
    });
  } finally {
    db.close();
  }
};

export const loadBestLap = async (
  combination: Combination,
): Promise<LapRecording | null> => {
  let recording: LapRecording | null = null;
  await runTransaction("readonly", (store) => {
    const request: IDBRequest<SavedLap | undefined> = store.get(
      keyOf(combination),
    );
    request.onsuccess = () => {
      recording = request.result?.recording ?? null;
    };
  });
  return recording;
};

export const saveIfFaster = (
  combination: Combination,
  recording: LapRecording,
): Promise<void> =>
  runTransaction("readwrite", (store) => {
    const key = keyOf(combination);
    const request: IDBRequest<SavedLap | undefined> = store.get(key);
    request.onsuccess = () => {
      const saved = request.result?.recording ?? null;
      if (fasterLap(saved, recording) !== recording) return;
      const entry: SavedLap = { savedAt: Date.now(), recording };
      store.put(entry, key);
    };
  });
