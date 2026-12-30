import {
  cardId,
  lapRuns,
  type DayCard,
  type SavedLap,
} from "../../lib/dayHistory";
import { formatLapTime, formatTimeOfDay, prettifyName } from "../../lib/format";
import { lapStatusTag } from "../../lib/lapStatus";
import { LapStatusChip } from "../LapStatusChip";

import { dayLabel } from "./dayLabel";
import { drivenOn } from "./drivenOn";

type Props = {
  cards: readonly DayCard[];
  now: number;
  fastestLaps: ReadonlySet<SavedLap>;
};

export const DayLapList = ({ cards, now, fastestLaps }: Props) => {
  return (
    <ul className="space-y-3 rounded-lg border border-edge bg-surface px-4 py-3 text-sm tabular-nums lg:min-h-0 lg:overflow-y-auto">
      {lapRuns(cards).map(({ card, laps }) => (
        <li key={`${cardId(card)}${laps[0].lap.finishedAt}`}>
          <h3 className="mb-1 text-xs break-words text-ink-muted">
            {[dayLabel(card.day, now), drivenOn(card), prettifyName(card.car)]
              .filter(Boolean)
              .join(" · ")}
          </h3>
          <ul className="space-y-0.5">
            {laps.map(({ lap, rank }) => (
              <li key={lap.finishedAt} className="flex items-center gap-3">
                <span className="text-ink-muted">
                  {formatTimeOfDay(lap.finishedAt)}
                </span>
                <span
                  className={`font-semibold ${
                    lapStatusTag(lap.status)?.toneClass ??
                    (fastestLaps.has(lap) ? "text-best" : "text-ink")
                  }`}
                >
                  {formatLapTime(lap.timeMs)}
                </span>
                <LapStatusChip status={lap.status} />
                {rank !== null && (
                  <span className="ml-auto text-ink-muted">P{rank}</span>
                )}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
};
