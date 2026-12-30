import { useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

import {
  cardId,
  categoryId,
  fastestOfEachCategory,
  groupByTrack,
  rankedLaps,
  trackId,
  type DayCard,
} from "../../lib/dayHistory";

import { DayLapList } from "./DayLapList";
import { LapReview } from "./LapReview";
import { TrackGroup, type Selection } from "./TrackGroup";
import { useSavedCard } from "./useSavedCard";

const HEADING_CLASS = "text-xs tracking-wide text-ink-muted uppercase";

const revealInList = (list: HTMLElement, row: HTMLElement) => {
  const listBox = list.getBoundingClientRect();
  const rowBox = row.getBoundingClientRect();
  const above = rowBox.top - listBox.top;
  const below = rowBox.bottom - listBox.bottom;
  if (above < 0) list.scrollTop += above;
  else if (below > 0) list.scrollTop += Math.min(above, below);
};

type Props = { cards: DayCard[]; now: number };

export const DayHistory = ({ cards, now }: Props) => {
  const [picked, setPicked] = useState<Selection | null>(null);
  const reviewRef = useRef<HTMLDivElement | null>(null);
  const bestLapsRef = useRef<HTMLDivElement | null>(null);
  const selectedRowRef = useRef<HTMLLIElement | null>(null);

  const pickedCard = cards.find((card) => cardId(card) === picked?.id);
  const card =
    pickedCard ??
    cards.find(({ laps }) => rankedLaps(laps).length > 0) ??
    cards[0];
  // The picked lap can expire while its card stays.
  const isPickedLapKept =
    picked !== null && picked.rank <= rankedLaps(card.laps).length;
  const rank = pickedCard && isPickedLapKept ? picked.rank : 1;

  const selectedId = cardId(card);

  const [openCategories, setOpenCategories] = useState<ReadonlySet<string>>(
    () => new Set([categoryId(card)]),
  );
  const toggleCategory = (id: string) => {
    setOpenCategories((open) => {
      const toggled = new Set(open);
      if (!toggled.delete(id)) toggled.add(id);
      return toggled;
    });
  };

  const tracks = groupByTrack(cards);
  const fastestLaps = fastestOfEachCategory(tracks);
  const showsDriver = new Set(cards.map(({ driver }) => driver)).size > 1;

  // `picked` is new on every click, so a selected row that was scrolled half away comes back too.
  useLayoutEffect(() => {
    if (bestLapsRef.current && selectedRowRef.current)
      revealInList(bestLapsRef.current, selectedRowRef.current);
  }, [selectedId, picked]);

  const saved = useSavedCard(card);
  // While another card loads, the lap reviewed before it stays on screen.
  const reviewedRankRef = useRef(rank);
  if (saved.status === "ready" && saved.reviewed.card === card)
    reviewedRankRef.current = rank;

  const select = (selection: Selection) => {
    // On one column, the laps that open and close above the review move it: scroll to where it ends up.
    flushSync(() => setPicked(selection));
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
        <div
          ref={bestLapsRef}
          className="divide-y divide-hairline rounded-lg border border-edge bg-surface lg:min-h-0 lg:overflow-y-auto"
        >
          {tracks.map((categories) => (
            <TrackGroup
              key={trackId(categories[0].cards[0])}
              categories={categories}
              now={now}
              fastestLaps={fastestLaps}
              showsDriver={showsDriver}
              selection={{ id: selectedId, rank }}
              openCategories={openCategories}
              selectedRowRef={selectedRowRef}
              onSelect={select}
              onToggleCategory={toggleCategory}
            />
          ))}
        </div>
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
            This saved lap could not be read. The other cars can still be
            opened.
          </p>
        )}
      </div>

      <section className="flex flex-col gap-2 lg:col-start-1 lg:row-start-2 lg:min-h-0">
        <h2 className={HEADING_CLASS}>All laps</h2>
        <DayLapList cards={cards} now={now} fastestLaps={fastestLaps} />
      </section>
    </div>
  );
};
