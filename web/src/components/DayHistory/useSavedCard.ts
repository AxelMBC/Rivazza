import { useEffect, useState } from "react";

import type { LapRecord } from "../../hooks/useLapHistory";
import type { LapRecording } from "../../hooks/useLapRecordings";
import { rankedLaps, trackId, type DayCard } from "../../lib/dayHistory";
import { formatTimeOfDay } from "../../lib/format";
import type { LapNames } from "../../lib/lapNames";
import {
  loadCard,
  reportStorageFailure,
  type SavedReview,
  type StoredTrack,
} from "../../lib/lapStore";
import { sessionDivision, type SectorDivision } from "../../lib/sectorDivision";

// Lap numbers restart with every session, so here a lap's rank is its number.
export type ReviewedCard = {
  card: DayCard;
  track: StoredTrack;
  division: SectorDivision;
  recordings: LapRecording[];
  records: LapRecord[];
  lapNames: LapNames;
};

type SavedCard =
  | { status: "loading" }
  | { status: "ready"; reviewed: ReviewedCard }
  | { status: "failed" };

const reviewedCardOf = (
  card: DayCard,
  { track, traces }: SavedReview,
  previous: ReviewedCard | null,
): ReviewedCard => {
  // The map resets its view when these objects change, so cards of one track share them.
  const sameTrack =
    previous && trackId(previous.card) === trackId(card) ? previous : null;
  const ranked = rankedLaps(card.laps);
  const positionOf = (rank: number) => `P${rank}`;
  return {
    card,
    track: sameTrack?.track ?? track,
    division: sameTrack?.division ?? sessionDivision(track.sections),
    recordings: ranked.map(({ timeMs }, i) => ({
      lap: i + 1,
      timeMs,
      complete: true,
      samples: traces[i],
    })),
    records: ranked.map(({ timeMs, status }, i) => ({
      lap: i + 1,
      timeMs,
      status,
    })),
    lapNames: {
      full: (rank) =>
        `${positionOf(rank)} · ${formatTimeOfDay(ranked[rank - 1].finishedAt)}`,
      short: positionOf,
    },
  };
};

export const useSavedCard = (card: DayCard): SavedCard => {
  const [saved, setSaved] = useState<SavedCard>({ status: "loading" });

  useEffect(() => {
    let isStale = false;
    loadCard(card).then(
      (review) => {
        if (isStale) return;
        setSaved((previous) => ({
          status: "ready",
          reviewed: reviewedCardOf(
            card,
            review,
            previous.status === "ready" ? previous.reviewed : null,
          ),
        }));
      },
      (error: unknown) => {
        reportStorageFailure(error);
        if (!isStale) setSaved({ status: "failed" });
      },
    );
    return () => {
      isStale = true;
    };
  }, [card]);

  return saved;
};
