import {
  litSegments,
  segmentBand,
  SHIFT_SEGMENTS,
  type ShiftBand,
} from "./shiftLights";

const BAND_CLASS: Record<ShiftBand, string> = {
  good: "bg-good",
  warning: "bg-warning",
  critical: "bg-critical",
};

const SEGMENTS = Array.from({ length: SHIFT_SEGMENTS }, (_, i) => i + 1);

const shiftState = (onLimiter: boolean, shiftRpm: number | null): string =>
  onLimiter
    ? ", shift now"
    : shiftRpm === null
      ? ", shift point not learned"
      : "";

export const ShiftBar = ({
  rpm,
  shiftRpm,
  onLimiter,
}: {
  rpm: number | null;
  shiftRpm: number | null;
  onLimiter: boolean;
}) => {
  const lit = rpm === null ? 0 : litSegments(rpm, shiftRpm);
  return (
    <div className="flex items-center gap-2">
      <div
        role="img"
        aria-label={`Shift lights ${lit} of ${SHIFT_SEGMENTS}${shiftState(onLimiter, shiftRpm)}`}
        className="flex flex-1 gap-0.5"
      >
        {SEGMENTS.map((segment) => (
          <span
            key={segment}
            className={`h-2 flex-1 rounded-sm ${
              onLimiter
                ? "animate-shift-flash bg-redline motion-reduce:animate-none"
                : segment <= lit
                  ? BAND_CLASS[segmentBand(segment)]
                  : "bg-hairline"
            }`}
          />
        ))}
      </div>
      <p className="w-20 text-right text-sm font-semibold tabular-nums whitespace-nowrap">
        {rpm === null ? "–" : Math.round(rpm)}
        <span className="ml-1 text-xs font-normal text-ink-muted">rpm</span>
      </p>
    </div>
  );
};
