import {
  lastLapAt,
  rankedLaps,
  type DayCard,
  type SavedLap,
} from "../../lib/dayHistory";
import {
  formatGap,
  formatLapTime,
  formatTimeOfDay,
  prettifyName,
} from "../../lib/format";

import { dayLabel } from "./dayLabel";

type Props = {
  card: DayCard;
  now: number;
  fastestLaps: ReadonlySet<SavedLap>;
  showsDriver: boolean;
  selectedRank: number | null;
  rowRef: React.Ref<HTMLLIElement> | undefined;
  onSelectLap: (rank: number) => void;
};

const TARGET_CLASS =
  "grid min-h-7 w-full cursor-pointer grid-cols-[0.75rem_minmax(0,1fr)_auto_auto] items-baseline gap-x-2 px-4 py-1 -outline-offset-2 text-left text-sm tabular-nums transition-colors duration-75 hover:bg-page/60";

export const CarRow = ({
  card,
  now,
  fastestLaps,
  showsDriver,
  selectedRank,
  rowRef,
  onSelectLap,
}: Props) => {
  const isSelected = selectedRank !== null;
  const [best, ...others] = rankedLaps(card.laps);
  const drivenAt = best?.finishedAt ?? lastLapAt(card);

  return (
    <li ref={rowRef} className="relative">
      {isSelected && (
        <span className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-accent" />
      )}
      <button
        type="button"
        aria-pressed={selectedRank === 1}
        onClick={() => onSelectLap(1)}
        className={TARGET_CLASS}
      >
        <SelectedMark isShown={selectedRank === 1} />
        <span className="break-words">
          {prettifyName(card.car)}
          {showsDriver && card.driver && (
            <span className="text-ink-muted"> · {card.driver}</span>
          )}
        </span>
        <span className="text-xs text-ink-muted">
          {dayLabel(card.day, now) ?? formatTimeOfDay(drivenAt)}
        </span>
        {best ? (
          <span
            className={`font-semibold ${fastestLaps.has(best) ? "text-best" : "text-ink"}`}
          >
            {formatLapTime(best.timeMs)}
          </span>
        ) : (
          <span className="text-ink-secondary">No valid lap</span>
        )}
      </button>

      {isSelected &&
        others.map((lap, i) => {
          const rank = i + 2;
          return (
            <button
              key={lap.finishedAt}
              type="button"
              aria-pressed={rank === selectedRank}
              onClick={() => onSelectLap(rank)}
              className={TARGET_CLASS}
            >
              <SelectedMark isShown={rank === selectedRank} />
              <span className="text-ink-muted">
                P{rank} {formatGap(lap.timeMs - best.timeMs)}
              </span>
              <span className="text-xs text-ink-muted">
                {formatTimeOfDay(lap.finishedAt)}
              </span>
              <span className="font-semibold text-ink">
                {formatLapTime(lap.timeMs)}
              </span>
            </button>
          );
        })}
    </li>
  );
};

const SelectedMark = ({ isShown }: { isShown: boolean }) => {
  return (
    <span aria-hidden="true" className="text-accent">
      {isShown && "▸"}
    </span>
  );
};
