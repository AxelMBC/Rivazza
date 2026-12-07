import type { SessionInfo, TelemetryFrame } from "@rivazza/protocol";
import { useState } from "react";

import type { LapRecording } from "../../hooks/useLapRecordings";
import { formatGear } from "../../lib/format";
import {
  HOVER_GROUP_CLASS,
  isImmediateActivation,
} from "../../lib/interaction";
import { sampleNear } from "../../lib/lapAnalysis";

import { PedalLamp } from "./PedalLamp";
import { ShiftBar } from "./ShiftBar";
import { TyreOverlay } from "./TyreOverlay";
import { useFitScale } from "./useFitScale";
import { useLimiterLatch } from "./useLimiterLatch";
import { useShiftPoint } from "./useShiftPoint";

const StatusLight = ({
  label,
  enabled,
  active,
  activeClass,
}: {
  label: string;
  enabled: boolean;
  active: boolean;
  activeClass: string;
}) => (
  <span
    className={`rounded px-1.5 py-0.5 text-center text-xs font-semibold tracking-wider transition-colors ${
      active
        ? `${activeClass} text-page`
        : enabled
          ? "text-ink-secondary"
          : "text-ink-muted opacity-40"
    }`}
  >
    {label}
  </span>
);

const speedDeltaKmh = (
  telemetry: TelemetryFrame | null,
  reference: LapRecording | null,
): number | null => {
  if (!telemetry || !reference) return null;
  const refSample = sampleNear(reference.samples, telemetry.normalizedPos);
  return refSample === null
    ? null
    : Math.round(telemetry.speedKmh - refSample.speedKmh);
};

const formatSpeedDelta = (deltaKmh: number | null): string =>
  deltaKmh === null ? "–" : `${deltaKmh < 0 ? "−" : "+"}${Math.abs(deltaKmh)}`;

export const InstrumentCluster = ({
  telemetry,
  session,
  subscribeFrame,
  reference,
  className = "",
}: {
  telemetry: TelemetryFrame | null;
  session: SessionInfo;
  subscribeFrame: (cb: (frame: TelemetryFrame) => void) => () => void;
  reference: LapRecording | null;
  className?: string;
}) => {
  const shiftRpm =
    useShiftPoint(subscribeFrame, session) ?? session.maxRpm ?? null;
  const onLimiter = useLimiterLatch(subscribeFrame);
  const deltaKmh = speedDeltaKmh(telemetry, reference);

  const [tyresOpen, setTyresOpen] = useState(false);
  const { boxRef, contentRef, scale } = useFitScale();

  return (
    <section
      className={`${HOVER_GROUP_CLASS} relative flex flex-col rounded-lg border border-edge bg-surface p-3 lg:p-4 ${className}`}
      onPointerUp={(e) => {
        if (isImmediateActivation(e)) setTyresOpen((o) => !o);
      }}
    >
      <TyreOverlay telemetry={telemetry} open={tyresOpen} />

      <div
        ref={boxRef}
        className="flex min-h-0 flex-1 items-center justify-center overflow-hidden lg:flex-none"
      >
        <div
          ref={contentRef}
          className="flex w-full max-w-md shrink-0 flex-col gap-3"
          style={{ scale }}
        >
          <ShiftBar
            rpm={telemetry?.rpm ?? null}
            shiftRpm={shiftRpm}
            onLimiter={onLimiter}
          />

          <div className="flex items-center gap-3">
            <p className="text-5xl leading-none font-bold tabular-nums">
              {telemetry ? formatGear(telemetry.gear) : "–"}
            </p>

            <div className="flex flex-col gap-1">
              <p className="text-2xl font-semibold tabular-nums whitespace-nowrap">
                {telemetry ? Math.round(telemetry.speedKmh) : "–"}
                <span className="ml-1 text-xs font-normal text-ink-muted">
                  km/h
                </span>
              </p>
              <p className="text-xs whitespace-nowrap">
                <span
                  className={`tabular-nums ${deltaKmh === null ? "text-ink-muted" : "text-ink-secondary"}`}
                >
                  {formatSpeedDelta(deltaKmh)}
                </span>
                <span className="ml-1 text-ink-muted">vs best</span>
              </p>
            </div>

            <div className="ml-auto flex items-center gap-3">
              <div className="flex gap-1">
                <StatusLight
                  label="ABS"
                  enabled={telemetry?.absEnabled ?? false}
                  active={telemetry?.absInAction ?? false}
                  activeClass="bg-warning"
                />
                <StatusLight
                  label="TC"
                  enabled={telemetry?.tcEnabled ?? false}
                  active={telemetry?.tcInAction ?? false}
                  activeClass="bg-warning"
                />
                <StatusLight
                  label="PIT"
                  enabled={true}
                  active={telemetry?.inPit ?? false}
                  activeClass="bg-accent"
                />
              </div>

              <div className="flex items-start gap-3">
                <PedalLamp
                  label="THR"
                  input={telemetry?.gas ?? 0}
                  fillClass="bg-good"
                />
                <PedalLamp
                  label="BRK"
                  input={telemetry?.brake ?? 0}
                  fillClass="bg-critical"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
