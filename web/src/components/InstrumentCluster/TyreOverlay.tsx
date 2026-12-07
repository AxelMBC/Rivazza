import type { TelemetryFrame } from "@rivazza/protocol";

import { SLIP_CRITICAL, SLIP_ON, WHEEL_LABELS } from "../../lib/wheelSlip";

const slipClass = (slip: number): string => {
  if (slip >= SLIP_CRITICAL) return "text-critical";
  if (slip >= SLIP_ON) return "text-warning";
  return "text-ink";
};

export const TyreOverlay = ({
  telemetry,
  open,
}: {
  telemetry: TelemetryFrame | null;
  open: boolean;
}) => (
  <div
    className={`pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-lg bg-page/85 backdrop-blur-sm transition-opacity duration-150 group-hover:opacity-100 ${
      open ? "opacity-100" : "opacity-0"
    }`}
  >
    <div>
      <p className="mb-1 text-center text-xs tracking-wide text-ink-muted uppercase">
        Tyres · slip / load
      </p>
      <div className="grid grid-cols-2 gap-1">
        {WHEEL_LABELS.map((label, i) => (
          <div
            key={label}
            className="flex items-baseline gap-2 rounded-lg border border-edge bg-surface px-2 py-1"
          >
            <span className="text-xs tracking-wide text-ink-muted uppercase">
              {label}
            </span>
            <span
              className={`text-sm font-semibold tabular-nums ${slipClass(
                telemetry?.tyreSlip[i] ?? 0,
              )}`}
            >
              {(telemetry?.tyreSlip[i] ?? 0).toFixed(2)}
            </span>
            <span className="ml-auto text-xs tabular-nums text-ink-secondary">
              {((telemetry?.wheelLoad[i] ?? 0) / 1000).toFixed(1)} kN
            </span>
          </div>
        ))}
      </div>
    </div>
  </div>
);
