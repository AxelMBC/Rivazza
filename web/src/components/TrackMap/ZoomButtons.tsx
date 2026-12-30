import { useRef } from "react";

import type { ZoomControl } from "./zoomControl";
import type { ZoomDirection } from "./zoomRun";

const BUTTONS: { direction: ZoomDirection; symbol: string }[] = [
  { direction: "in", symbol: "+" },
  { direction: "out", symbol: "−" },
];

type Props = { clickMode: boolean; zoomControl: ZoomControl };

export const ZoomButtons = ({ clickMode, zoomControl }: Props) => {
  const isTapRef = useRef(false);

  return BUTTONS.map(({ direction, symbol }) => (
    <button
      key={direction}
      type="button"
      aria-label={`Zoom ${direction}`}
      title={
        clickMode
          ? `Click to zoom ${direction}`
          : `Rest the cursor here to zoom ${direction} — no click needed`
      }
      onPointerEnter={(e) => {
        if (!clickMode && e.pointerType === "mouse")
          zoomControl.startDwell(direction);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") zoomControl.leaveDwell();
      }}
      onPointerDown={(e) => {
        isTapRef.current = e.pointerType !== "mouse";
      }}
      onClick={() => {
        if (clickMode || isTapRef.current) zoomControl.step(direction);
      }}
      className={`pointer-events-auto flex size-6.5 touch-manipulation items-center justify-center rounded border border-edge bg-surface text-sm leading-none text-ink-muted transition-colors select-none hover:text-ink-secondary active:text-ink ${
        clickMode ? "cursor-pointer" : ""
      }`}
    >
      {symbol}
    </button>
  ));
};
