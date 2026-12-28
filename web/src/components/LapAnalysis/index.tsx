import { useEffect, useState } from "react";

import type { LapRecord } from "../../hooks/useLapHistory";
import type { LapRecording } from "../../hooks/useLapRecordings";
import { formatLapTime } from "../../lib/format";
import {
  CLICK_MODE,
  HOVER_GROUP_CLASS,
  isImmediateActivation,
} from "../../lib/interaction";
import {
  bestSectors,
  latestComplete,
  SECTOR_COUNT,
  theoreticalBestMs,
  type ScrubPoint,
} from "../../lib/lapAnalysis";
import { bestValidLapMs } from "../../lib/lapStatus";
import { equalDivision, type SectorDivision } from "../../lib/sectorDivision";
import { LapTraces } from "../LapTraces";
import { TraceHeading } from "../LapTraces/TraceHeading";
import { RevealPanel } from "../RevealPanel";

import { LapChips } from "./LapChips";

const THEORETICAL_BEST_BOUNDS = equalDivision(SECTOR_COUNT).bounds;

type Props = {
  recordingsRef: React.RefObject<LapRecording[]>;
  reference: LapRecording | null;
  lapsRef: React.RefObject<LapRecord[]>;
  division: SectorDivision;
  scrubRef: React.RefObject<ScrubPoint | null>;
  analysisLapRef: React.RefObject<number | null>;
  className?: string;
};

export const LapAnalysis = ({
  recordingsRef,
  reference,
  lapsRef,
  division,
  scrubRef,
  analysisLapRef,
  className = "",
}: Props) => {
  const [selectedLap, setSelectedLap] = useState<LapRecording | null>(null);
  const [open, setOpen] = useState(false);

  const recordings = recordingsRef.current;
  const laps = lapsRef.current;
  const reviewableLaps = recordings.filter((r) => r.complete);
  const latest = latestComplete(recordings);
  const selected =
    selectedLap && reviewableLaps.includes(selectedLap) ? selectedLap : latest;

  useEffect(() => {
    analysisLapRef.current = open && selected ? selected.lap : null;
    return () => {
      analysisLapRef.current = null;
    };
  }, [open, selected, analysisLapRef]);

  const theoreticalMs = theoreticalBestMs(
    bestSectors(recordings, laps, THEORETICAL_BEST_BOUNDS),
  );
  const sessionBestMs = bestValidLapMs(laps);

  return (
    <div
      className={`${HOVER_GROUP_CLASS} relative shrink-0 ${className}`}
      onPointerEnter={(e) => {
        if (!CLICK_MODE && e.pointerType === "mouse") setOpen(true);
      }}
      onPointerLeave={(e) => {
        if (!CLICK_MODE && e.pointerType === "mouse") setOpen(false);
      }}
    >
      <RevealPanel open={open}>
        <section className="flex max-h-[42vh] flex-col gap-2 overflow-y-auto rounded-lg border border-edge bg-page/40 p-3 shadow-xl backdrop-blur-sm">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <p className="text-xs tracking-wide text-ink-muted uppercase">
              {selected ? (
                <TraceHeading
                  selected={selected}
                  reference={reference}
                  laps={laps}
                />
              ) : (
                "Lap analysis"
              )}
            </p>
            <div className="flex flex-wrap items-baseline gap-4 text-xs text-ink-muted">
              {theoreticalMs !== null && (
                <span>
                  Theoretical{" "}
                  <span className="font-semibold tabular-nums text-best">
                    {formatLapTime(theoreticalMs)}
                  </span>
                </span>
              )}
              {sessionBestMs !== null && (
                <span>
                  Session best{" "}
                  <span className="font-semibold tabular-nums text-ink-secondary">
                    {formatLapTime(sessionBestMs)}
                  </span>
                </span>
              )}
            </div>
          </div>

          {reviewableLaps.length > 0 && (
            <LapChips
              reviewableLaps={reviewableLaps}
              laps={laps}
              selected={selected}
              sessionBest={reference}
              onSelect={setSelectedLap}
            />
          )}

          <div className="relative h-32 lg:h-36">
            <LapTraces
              selected={selected}
              reference={reference}
              recordings={recordings}
              laps={laps}
              division={division}
              scrubRef={scrubRef}
            />
            {!selected && (
              <p className="absolute inset-0 flex items-center justify-center px-4 text-center text-sm text-ink-muted">
                Complete a lap to unlock analysis — speed, pedal and delta
                traces appear here
              </p>
            )}
          </div>
        </section>
      </RevealPanel>

      <div
        className="flex items-center justify-between rounded-lg border border-edge bg-surface px-4 py-2 transition-colors hover:border-accent/60"
        onPointerUp={(e) => {
          if (isImmediateActivation(e)) setOpen((o) => !o);
        }}
      >
        <span className="text-xs tracking-wide text-ink-muted uppercase">
          Lap analysis
        </span>
        <span className="text-xs text-ink-muted tabular-nums">
          {reviewableLaps.length === 0
            ? "no laps recorded yet"
            : `${reviewableLaps.length} lap${reviewableLaps.length === 1 ? "" : "s"}${
                sessionBestMs !== null
                  ? ` · best ${formatLapTime(sessionBestMs)}`
                  : ""
              }`}
        </span>
      </div>
    </div>
  );
};
