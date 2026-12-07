import { useMemo } from "react";

import type { LapRecording } from "../../hooks/useLapRecordings";
import { formatDelta } from "../../lib/format";
import { latestComplete, sectorTimes } from "../../lib/lapAnalysis";
import {
  sectorIndexAt,
  sectorLabel,
  type SectorDivision,
} from "../../lib/sectorDivision";

import { sectorDeltas, type SectorCell } from "./sectorDeltas";

const ROUNDS_TO_ZERO_MS = 5;

const INERT_CLASS = "bg-hairline";

const cellClass = ({ deltaMs, source }: SectorCell): string => {
  const isCurrent = source === "current";
  if (Math.abs(deltaMs) < ROUNDS_TO_ZERO_MS)
    return isCurrent
      ? "bg-hairline text-ink-secondary"
      : "bg-hairline/50 text-ink-secondary";
  if (deltaMs < 0)
    return isCurrent ? "bg-good text-page" : "bg-good/20 text-ink-secondary";
  return isCurrent
    ? "bg-warning text-page"
    : "bg-warning/20 text-ink-secondary";
};

const cellName = (label: string, cell: SectorCell | null): string =>
  cell === null
    ? `${label}, no delta`
    : `${label} ${formatDelta(cell.deltaMs)}${cell.source === "previous" ? ", last lap" : ""}`;

export const SectorStrip = ({
  division,
  reference,
  currentRef,
  recordingsRef,
  pos,
  className = "",
}: {
  division: SectorDivision;
  reference: LapRecording | null;
  currentRef: React.RefObject<LapRecording>;
  recordingsRef: React.RefObject<LapRecording[]>;
  pos: number | null;
  className?: string;
}) => {
  const referenceTimes = useMemo(
    () => (reference ? sectorTimes(reference, division.bounds) : null),
    [reference, division],
  );
  const previous = latestComplete(recordingsRef.current);
  const previousTimes = useMemo(
    () => (previous ? sectorTimes(previous, division.bounds) : null),
    [previous, division],
  );

  const { cells, readout } = sectorDeltas({
    bounds: division.bounds,
    current: sectorTimes(currentRef.current, division.bounds),
    previous: previousTimes,
    reference: referenceTimes,
    pos,
  });
  const currentIndex = pos === null ? -1 : sectorIndexAt(division, pos);

  return (
    <div
      className={`rounded-lg border border-edge bg-surface px-4 py-2 ${className}`}
    >
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <p className="tracking-wide text-ink-muted uppercase">Sectors</p>
        {reference === null ? (
          <p className="text-ink-muted">No reference lap</p>
        ) : (
          readout && (
            <p className="flex items-baseline gap-1 truncate text-ink-secondary">
              <span className="truncate">
                {sectorLabel(division, readout.index)}
              </span>
              <span
                className={`rounded-sm px-1 font-semibold tabular-nums ${cellClass(readout)}`}
              >
                {formatDelta(readout.deltaMs)}
              </span>
            </p>
          )
        )}
      </div>

      <div
        className="mt-1 grid gap-0.5"
        style={{
          gridTemplateColumns: `repeat(${cells.length}, minmax(0, 1fr))`,
        }}
      >
        {cells.map((cell, i) => (
          <div
            key={i}
            role="img"
            aria-label={cellName(sectorLabel(division, i), cell)}
            className={`@container flex h-7 items-center justify-center rounded-sm text-xs font-semibold tabular-nums ${
              cell === null ? INERT_CLASS : cellClass(cell)
            } ${i === currentIndex ? "ring-1 ring-ink" : ""}`}
          >
            {cell && (
              <span className="@max-[2.75rem]:hidden">
                {formatDelta(cell.deltaMs)}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
