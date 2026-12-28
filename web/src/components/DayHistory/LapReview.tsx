import type { CutEvent, TelemetryFrame } from "@rivazza/protocol";
import { useRef, useState } from "react";

import type { LapRecording } from "../../hooks/useLapRecordings";
import type { ScrubPoint } from "../../lib/lapAnalysis";
import { LapTraces } from "../LapTraces";
import { TraceHeading } from "../LapTraces/TraceHeading";
import { TrackMap } from "../TrackMap";

import type { ReviewedCard } from "./useSavedCard";

const NO_FRAME: React.RefObject<TelemetryFrame | null> = { current: null };
const NO_CUTS: React.RefObject<CutEvent[]> = { current: [] };
const NO_FOCUSED_LAP: React.RefObject<number | null> = { current: null };
const NO_CURRENT_LAP: React.RefObject<LapRecording> = {
  current: { lap: 0, timeMs: null, complete: false, samples: [] },
};
const NOT_PITTED: React.RefObject<boolean> = { current: false };
const subscribeToNoFrames = () => () => {};

type Props = { reviewed: ReviewedCard; rank: number };

export const LapReview = ({ reviewed, rank }: Props) => {
  const { track, division, recordings, records, lapNames } = reviewed;
  const scrubRef = useRef<ScrubPoint | null>(null);
  const recordingsRef = useRef(recordings);
  recordingsRef.current = recordings;
  const recordsRef = useRef(records);
  recordsRef.current = records;
  const [hasScrubbed, setHasScrubbed] = useState(false);

  const selected = recordings[rank - 1] ?? null;
  const fastest = recordings[0] ?? null;
  const handleScrub = () => {
    if (selected) setHasScrubbed(true);
  };

  return (
    <>
      <div className="flex h-72 shrink-0 flex-col lg:h-auto lg:min-h-0 lg:flex-1">
        <TrackMap
          session={track}
          division={division}
          telemetryRef={NO_FRAME}
          subscribeFrame={subscribeToNoFrames}
          lapsRef={recordsRef}
          cutsRef={NO_CUTS}
          hoveredLapRef={NO_FOCUSED_LAP}
          scrubRef={scrubRef}
          analysisLapRef={NO_FOCUSED_LAP}
          recordingsRef={recordingsRef}
          recordingsVersion={0}
          reference={null}
          currentLapRef={NO_CURRENT_LAP}
          currentLapPittedRef={NOT_PITTED}
          review={{ laps: recordings, selected }}
          lapNames={lapNames}
        />
      </div>

      <section className="flex shrink-0 flex-col gap-2 rounded-lg border border-edge bg-surface p-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-xs text-ink-muted">
          <p className="tracking-wide uppercase">
            {selected ? (
              <TraceHeading
                selected={selected}
                reference={fastest}
                laps={records}
                lapNames={lapNames}
              />
            ) : (
              "Lap traces"
            )}
          </p>
          {selected && (
            <p className={hasScrubbed ? "invisible" : ""}>
              Move along the traces to find each point on the map
            </p>
          )}
        </div>
        <div
          className="relative h-32 lg:h-36"
          onPointerMove={handleScrub}
          onPointerDown={handleScrub}
        >
          <LapTraces
            selected={selected}
            reference={fastest}
            recordings={recordings}
            laps={records}
            division={division}
            scrubRef={scrubRef}
            lapNames={lapNames}
          />
          {!selected && (
            <p className="absolute inset-0 flex items-center justify-center px-4 text-center text-sm text-ink-muted">
              No valid complete lap to draw — only the track is shown
            </p>
          )}
        </div>
      </section>
    </>
  );
};
