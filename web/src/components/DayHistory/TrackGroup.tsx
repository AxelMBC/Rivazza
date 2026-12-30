import { Fragment } from "react";

import {
  cardId,
  categoryId,
  visibleCards,
  type CategoryGroup,
  type SavedLap,
} from "../../lib/dayHistory";

import { CarRow } from "./CarRow";
import { CategoryHeading } from "./CategoryHeading";
import { drivenOn } from "./drivenOn";

export type Selection = { id: string; rank: number };

type Props = {
  categories: readonly CategoryGroup[];
  now: number;
  fastestLaps: ReadonlySet<SavedLap>;
  showsDriver: boolean;
  selection: Selection;
  openCategories: ReadonlySet<string>;
  selectedRowRef: React.Ref<HTMLLIElement>;
  onSelect: (selection: Selection) => void;
  onToggleCategory: (id: string) => void;
};

export const TrackGroup = ({
  categories,
  now,
  fastestLaps,
  showsDriver,
  selection,
  openCategories,
  selectedRowRef,
  onSelect,
  onToggleCategory,
}: Props) => {
  return (
    <section className="py-3">
      <h3 className="px-4 pb-1 text-base font-semibold break-words">
        {drivenOn(categories[0].cards[0])}
      </h3>
      {categories.map(({ category, cards }) => {
        const openId = categoryId(cards[0]);
        const isOpen = openCategories.has(openId);
        const shown = visibleCards(cards, isOpen, selection.id);
        const canToggle = cards.length > 1;
        return (
          <Fragment key={category}>
            {(categories.length > 1 || canToggle) && (
              <CategoryHeading
                category={category}
                canToggle={canToggle}
                isOpen={isOpen}
                hiddenCount={cards.length - shown.length}
                onToggle={() => onToggleCategory(openId)}
              />
            )}
            <ul>
              {shown.map((card) => {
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
        );
      })}
    </section>
  );
};
