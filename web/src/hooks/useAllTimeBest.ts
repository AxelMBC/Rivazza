import type { SessionInfo } from "@rivazza/protocol";
import { useEffect, useState } from "react";

import { loadBestLap, saveIfFaster } from "../lib/bestLapStore";
import { IS_DEMO } from "../lib/demo";
import { fasterLap } from "../lib/lapAnalysis";

import type { LapRecording } from "./useLapRecordings";

type KnownBest = {
  session: SessionInfo | null;
  // The render that brings a new session still carries the previous one's best lap:
  // the lap refs are only cleared in the effects that follow it.
  leftover: LapRecording | null;
  best: LapRecording | null;
};

let storageFailureReported = false;

const reportStorageFailure = (error: unknown) => {
  if (storageFailureReported) return;
  storageFailureReported = true;
  console.error(
    "[best lap] browser storage failed; the best lap is kept in memory only",
    error,
  );
};

export const useAllTimeBest = (
  session: SessionInfo | null,
  sessionBest: LapRecording | null,
): LapRecording | null => {
  const [known, setKnown] = useState<KnownBest>({
    session,
    leftover: null,
    best: null,
  });

  const current: KnownBest =
    known.session === session
      ? known
      : { session, leftover: sessionBest, best: null };
  const ownBest = sessionBest === current.leftover ? null : sessionBest;
  const best = fasterLap(current.best, ownBest);
  if (current !== known || best !== current.best)
    setKnown({ ...current, best });

  useEffect(() => {
    if (IS_DEMO || !session) return;
    loadBestLap(session)
      .then((saved) =>
        setKnown((latest) =>
          latest.session === session
            ? { ...latest, best: fasterLap(latest.best, saved) }
            : latest,
        ),
      )
      .catch(reportStorageFailure);
  }, [session]);

  useEffect(() => {
    if (IS_DEMO || !session || !ownBest) return;
    saveIfFaster(session, ownBest).catch(reportStorageFailure);
  }, [session, ownBest]);

  return best;
};
