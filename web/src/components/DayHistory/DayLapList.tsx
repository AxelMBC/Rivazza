import { rankedLaps, type SavedLap } from "../../lib/dayHistory";
import { formatLapTime, formatTimeOfDay } from "../../lib/format";
import { lapStatusTag } from "../../lib/lapStatus";
import { LapStatusChip } from "../LapStatusChip";

type Props = { laps: readonly SavedLap[] };

export const DayLapList = ({ laps }: Props) => {
  const ranked = rankedLaps(laps);
  const latestFirst = laps.toSorted((a, b) => b.finishedAt - a.finishedAt);

  return (
    <ul className="space-y-1 rounded-lg border border-edge bg-surface px-4 py-3 text-sm tabular-nums lg:min-h-0 lg:overflow-y-auto">
      {latestFirst.map((lap) => {
        const rank = ranked.indexOf(lap) + 1;
        return (
          <li key={lap.finishedAt} className="flex items-center gap-3">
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
            {rank > 0 && (
              <span className="ml-auto text-ink-muted">P{rank}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
};
