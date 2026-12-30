import { useRef, useState } from "react";

import { cardId, rankedLaps, type DayCard } from "../../lib/dayHistory";

import { DayLapList } from "./DayLapList";
import { HistoryCard } from "./HistoryCard";
import { LapReview } from "./LapReview";
import { useSavedCard } from "./useSavedCard";

const HEADING_CLASS = "text-xs tracking-wide text-ink-muted uppercase";

type Selection = { id: string; rank: number };

type Props = { cards: DayCard[]; now: number };

export const DayHistory = ({ cards, now }: Props) => {
  const [picked, setPicked] = useState<Selection | null>(null);
  const reviewRef = useRef<HTMLDivElement | null>(null);

  const pickedCard = cards.find((card) => cardId(card) === picked?.id);
  const card =
    pickedCard ??
    cards.find(({ laps }) => rankedLaps(laps).length > 0) ??
    cards[0];
  // The picked lap can expire while its card stays.
  const isPickedLapKept =
    picked !== null && picked.rank <= rankedLaps(card.laps).length;
  const rank = pickedCard && isPickedLapKept ? picked.rank : 1;

  const saved = useSavedCard(card);
  // While another card loads, the lap reviewed before it stays on screen.
  const reviewedRankRef = useRef(rank);
  if (saved.status === "ready" && saved.reviewed.card === card)
    reviewedRankRef.current = rank;

  const select = (selection: Selection) => {
    setPicked(selection);
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    reviewRef.current?.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  return (
    <div className="flex shrink-0 flex-col gap-3 lg:grid lg:min-h-0 lg:flex-1 lg:grid-cols-[24rem_minmax(0,1fr)] lg:grid-rows-[minmax(0,auto)_minmax(35%,1fr)] lg:gap-x-4">
      <section className="flex flex-col gap-2 lg:min-h-0">
        <h2 className={HEADING_CLASS}>Best laps</h2>
        <ul className="space-y-2 lg:min-h-0 lg:overflow-y-auto">
          {cards.map((entry) => {
            const id = cardId(entry);
            const isSelected = entry === card;
            return (
              <HistoryCard
                key={id}
                card={entry}
                now={now}
                selectedRank={isSelected ? rank : null}
                onSelectCard={() => select({ id, rank: isSelected ? rank : 1 })}
                onSelectLap={(lapRank) => select({ id, rank: lapRank })}
              />
            );
          })}
        </ul>
      </section>

      <div
        ref={reviewRef}
        className="flex flex-col gap-3 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:min-h-0"
      >
        {saved.status === "ready" && (
          <LapReview reviewed={saved.reviewed} rank={reviewedRankRef.current} />
        )}
        {saved.status === "failed" && (
          <p
            role="alert"
            className="flex h-72 items-center justify-center rounded-lg border border-edge bg-surface px-4 text-center text-sm text-ink-secondary lg:h-auto lg:flex-1"
          >
            This saved lap could not be read. The other cards can still be
            opened.
          </p>
        )}
      </div>

      <section className="flex flex-col gap-2 lg:col-start-1 lg:row-start-2 lg:min-h-0">
        <h2 className={HEADING_CLASS}>All laps</h2>
        <DayLapList cards={cards} now={now} />
      </section>
    </div>
  );
};
