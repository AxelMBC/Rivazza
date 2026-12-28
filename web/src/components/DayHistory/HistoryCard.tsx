import {
  lastLapAt,
  localDay,
  rankedLaps,
  type DayCard,
} from "../../lib/dayHistory";
import {
  formatGap,
  formatLapTime,
  formatTimeOfDay,
  prettifyName,
} from "../../lib/format";

type Props = {
  card: DayCard;
  now: number;
  selectedRank: number | null;
  onSelectCard: () => void;
  onSelectLap: (rank: number) => void;
};

const TARGET_CLASS =
  "w-full cursor-pointer px-4 -outline-offset-2 text-left transition-colors duration-75 hover:bg-page/60";

export const HistoryCard = ({
  card,
  now,
  selectedRank,
  onSelectCard,
  onSelectLap,
}: Props) => {
  const isSelected = selectedRank !== null;
  const ranked = rankedLaps(card.laps);
  const lastAt = lastLapAt(card);
  const isFromYesterday = card.day !== localDay(now);

  return (
    <li
      className={`relative overflow-hidden rounded-lg border bg-surface ${
        isSelected ? "border-accent/70" : "border-edge"
      }`}
    >
      {isSelected && (
        <span className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-accent" />
      )}
      <button
        type="button"
        aria-pressed={isSelected}
        onClick={onSelectCard}
        className={`block pt-3 pb-2 ${TARGET_CLASS}`}
      >
        <span className="flex items-baseline justify-between gap-3">
          <span className="min-w-0 truncate font-semibold">
            {prettifyName(card.track)}
            {card.trackConfig && (
              <span className="ml-2 text-sm font-normal text-ink-secondary">
                {prettifyName(card.trackConfig)}
              </span>
            )}
          </span>
          <span className="shrink-0 text-xs text-ink-muted tabular-nums">
            {isFromYesterday && "Yesterday "}
            {formatTimeOfDay(lastAt)}
          </span>
        </span>
        <span className="mt-0.5 flex items-baseline justify-between gap-3 text-xs text-ink-muted">
          <span className="min-w-0 truncate">
            {prettifyName(card.car)}
            {card.driver && <> · {card.driver}</>}
          </span>
          <span className="shrink-0 tabular-nums">
            {card.laps.length} lap{card.laps.length === 1 ? "" : "s"}
          </span>
        </span>
        {ranked.length === 0 && (
          <span className="mt-1 block text-sm text-ink-secondary">
            No valid complete lap to review
          </span>
        )}
      </button>

      {ranked.map((lap, i) => {
        const rank = i + 1;
        const isSelectedLap = rank === selectedRank;
        return (
          <button
            key={lap.finishedAt}
            type="button"
            aria-pressed={isSelectedLap}
            onClick={() => onSelectLap(rank)}
            className={`grid min-h-7 grid-cols-[0.75rem_1.5rem_1fr_auto] items-center gap-2 text-sm tabular-nums last:mb-1 ${TARGET_CLASS}`}
          >
            <span aria-hidden="true" className="text-accent">
              {isSelectedLap && "▸"}
            </span>
            <span className="text-ink-muted">P{rank}</span>
            <span
              className={`font-semibold ${rank === 1 ? "text-best" : "text-ink"}`}
            >
              {formatLapTime(lap.timeMs)}
            </span>
            <span className="text-ink-muted">
              {rank > 1 && formatGap(lap.timeMs - ranked[0].timeMs)}
            </span>
          </button>
        );
      })}
    </li>
  );
};
