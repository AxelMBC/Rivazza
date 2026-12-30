import { cardId, lapsLatestFirst, type DayCard } from "../../lib/dayHistory";
import { formatLapTime, formatTimeOfDay, prettifyName } from "../../lib/format";
import { lapStatusTag } from "../../lib/lapStatus";
import { LapStatusChip } from "../LapStatusChip";

import { dayLabel } from "./dayLabel";

const drivenOn = ({ track, trackConfig }: DayCard): string => {
  const names = [track, trackConfig].filter(Boolean).map(prettifyName);
  return [...new Set(names)].join(" ");
};

type Props = { cards: readonly DayCard[]; now: number };

export const DayLapList = ({ cards, now }: Props) => {
  return (
    <ul className="space-y-2 rounded-lg border border-edge bg-surface px-4 py-3 text-sm tabular-nums lg:min-h-0 lg:overflow-y-auto">
      {lapsLatestFirst(cards).map(({ card, lap, rank }) => (
        <li key={`${cardId(card)}${lap.finishedAt}`}>
          <div className="flex items-center gap-3">
            <span className="text-ink-muted">
              {formatTimeOfDay(lap.finishedAt)}
            </span>
            <span
              className={`font-semibold ${
                lapStatusTag(lap.status)?.toneClass ??
                (rank === 1 ? "text-best" : "text-ink")
              }`}
            >
              {formatLapTime(lap.timeMs)}
            </span>
            <LapStatusChip status={lap.status} />
            {rank !== null && (
              <span className="ml-auto text-ink-muted">P{rank}</span>
            )}
          </div>
          <p className="text-xs text-ink-muted">
            {[dayLabel(card.day, now), drivenOn(card), prettifyName(card.car)]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </li>
      ))}
    </ul>
  );
};
