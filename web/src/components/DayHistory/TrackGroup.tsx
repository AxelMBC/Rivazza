import { cardId, type DayCard, type SavedLap } from "../../lib/dayHistory";

import { CarRow } from "./CarRow";
import { drivenOn } from "./drivenOn";

export type Selection = { id: string; rank: number };

type Props = {
  cards: readonly DayCard[];
  now: number;
  fastestLaps: ReadonlySet<SavedLap>;
  showsDriver: boolean;
  selection: Selection;
  selectedRowRef: React.Ref<HTMLLIElement>;
  onSelect: (selection: Selection) => void;
};

export const TrackGroup = ({
  cards,
  now,
  fastestLaps,
  showsDriver,
  selection,
  selectedRowRef,
  onSelect,
}: Props) => {
  return (
    <section>
      <h3 className="px-4 pb-1 text-sm font-semibold break-words">
        {drivenOn(cards[0])}
      </h3>
      <ul>
        {cards.map((card) => {
          const id = cardId(card);
          const isSelected = id === selection.id;
          return (
            <CarRow
              key={id}
              card={card}
              now={now}
              fastestLaps={fastestLaps}
              showsDriver={showsDriver}
              selectedRank={isSelected ? selection.rank : null}
              rowRef={isSelected ? selectedRowRef : undefined}
              onSelectLap={(rank) => onSelect({ id, rank })}
            />
          );
        })}
      </ul>
    </section>
  );
};
