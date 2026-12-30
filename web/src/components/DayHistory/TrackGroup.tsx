import { Fragment } from "react";

import {
  cardId,
  type CategoryGroup,
  type SavedLap,
} from "../../lib/dayHistory";

import { CarRow } from "./CarRow";
import { drivenOn } from "./drivenOn";

export type Selection = { id: string; rank: number };

type Props = {
  categories: readonly CategoryGroup[];
  now: number;
  fastestLaps: ReadonlySet<SavedLap>;
  showsDriver: boolean;
  selection: Selection;
  selectedRowRef: React.Ref<HTMLLIElement>;
  onSelect: (selection: Selection) => void;
};

export const TrackGroup = ({
  categories,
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
        {drivenOn(categories[0].cards[0])}
      </h3>
      {categories.map(({ category, cards }) => (
        <Fragment key={category}>
          {categories.length > 1 && (
            <h4 className="pt-1 pr-4 pl-9 text-xs text-ink-muted">
              {category}
            </h4>
          )}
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
        </Fragment>
      ))}
    </section>
  );
};
