import { SLIP_CRITICAL, WHEEL_LABELS } from "../../lib/wheelSlip";

import { tyreLoadOpacity, tyreLoadShares } from "./tyreLoad";

const TYRE_WIDTH = 10;
const TYRE_HEIGHT = 16;

const TYRE_POSITIONS = [
  { x: 1, y: 12 },
  { x: 37, y: 12 },
  { x: 1, y: 54 },
  { x: 37, y: 54 },
] as const;

const [FRONT_LEFT, FRONT_RIGHT, REAR_LEFT, REAR_RIGHT] = TYRE_POSITIONS;

const axle = (
  left: (typeof TYRE_POSITIONS)[number],
  right: (typeof TYRE_POSITIONS)[number],
): string => `M${left.x + TYRE_WIDTH} ${left.y + TYRE_HEIGHT / 2} H${right.x}`;

const AXLES_PATH = `${axle(FRONT_LEFT, FRONT_RIGHT)} ${axle(REAR_LEFT, REAR_RIGHT)}`;

// The car is 78 units long; a 144-unit square puts it at ~1.1 × the meter radius,
// the front axle at ~0.73G on the 2.5G edge and every tyre centre inside the 1G ring.
const FRAMING = {
  backdrop: { viewBox: "-48 -31 144 144", className: "size-full" },
  compact: { viewBox: "0 0 48 82", className: "h-full max-h-18 w-auto" },
} as const;

type TyreFill = { className: string; fillOpacity: number };

const tyreFill = (
  hasTelemetry: boolean,
  lit: boolean,
  slip: number,
  loadShare: number,
): TyreFill => {
  if (!hasTelemetry)
    return { className: "fill-hairline opacity-40", fillOpacity: 1 };
  if (lit)
    return {
      className: slip >= SLIP_CRITICAL ? "fill-critical" : "fill-warning",
      fillOpacity: 1,
    };
  return { className: "fill-ink", fillOpacity: tyreLoadOpacity(loadShare) };
};

export const CarBalanceGlyph = ({
  lamps,
  slip,
  wheelLoad,
  framing,
  className = "",
}: {
  lamps: readonly boolean[];
  slip: readonly number[] | undefined;
  wheelLoad: readonly number[] | undefined;
  framing: keyof typeof FRAMING;
  className?: string;
}) => {
  const shares = tyreLoadShares(wheelLoad ?? []);
  const { viewBox, className: sizeClass } = FRAMING[framing];

  return (
    <svg
      viewBox={viewBox}
      preserveAspectRatio="xMidYMid meet"
      className={`${sizeClass} ${className}`}
    >
      <g className="opacity-60">
        <path
          d="M19 2 H29 L35 16 V74 Q35 80 29 80 H19 Q13 80 13 74 V16 Z"
          fill="var(--color-page)"
          stroke="var(--color-edge)"
          strokeWidth={1.5}
        />
        <path d={AXLES_PATH} stroke="var(--color-edge)" strokeWidth={1.5} />
      </g>
      {TYRE_POSITIONS.map(({ x, y }, i) => {
        const fill = tyreFill(
          slip !== undefined,
          lamps[i],
          slip?.[i] ?? 0,
          shares[i] ?? 0,
        );
        return (
          <rect
            key={WHEEL_LABELS[i]}
            x={x}
            y={y}
            width={TYRE_WIDTH}
            height={TYRE_HEIGHT}
            rx={2}
            stroke="var(--color-edge)"
            strokeWidth={1}
            className={`transition-[fill,fill-opacity] duration-100 ${fill.className}`}
            style={{ fillOpacity: fill.fillOpacity }}
          >
            <title>{WHEEL_LABELS[i]}</title>
          </rect>
        );
      })}
    </svg>
  );
};
