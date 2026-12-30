import type { CarCategory } from "../../lib/carCategory";

type Props = {
  category: CarCategory;
  canToggle: boolean;
  isOpen: boolean;
  hiddenCount: number;
  onToggle: () => void;
};

const LABEL_CLASS =
  "flex min-h-6 items-center px-4 text-xs tracking-wide text-ink-muted uppercase";

export const CategoryHeading = ({
  category,
  canToggle,
  isOpen,
  hiddenCount,
  onToggle,
}: Props) => {
  return (
    <h4 className="pt-2">
      {canToggle ? (
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={onToggle}
          className={`${LABEL_CLASS} w-full cursor-pointer justify-between gap-x-2 -outline-offset-2 transition-colors duration-75 hover:bg-page/60`}
        >
          <span>{category}</span>
          <span className="flex items-center gap-1.5 normal-case">
            {hiddenCount > 0 && <span>{hiddenCount} more</span>}
            <OpenMark isOpen={isOpen} />
          </span>
        </button>
      ) : (
        <span className={LABEL_CLASS}>{category}</span>
      )}
    </h4>
  );
};

const OpenMark = ({ isOpen }: { isOpen: boolean }) => {
  return (
    <svg
      viewBox="0 0 12 12"
      aria-hidden="true"
      className={`size-3 fill-none stroke-current stroke-[1.5] ${isOpen ? "rotate-180" : ""}`}
    >
      <path d="M2.5 4.5 6 8l3.5-3.5" />
    </svg>
  );
};
