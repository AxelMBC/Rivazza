import type { TelemetryFrame } from "@rivazza/protocol";

import type { LapRecording } from "../../hooks/useLapRecordings";
import { COVERAGE_START } from "../../lib/lapAnalysis";

// AC restarts the lap clock up to two frames after it wraps the position (committed Imola
// recording), so a new lap's first samples can't be timed; one more for margin.
const UNTIMED_SAMPLES = 3;

export const comparableLapTime = (
  frame: Pick<TelemetryFrame, "lapTimeMs" | "inPit">,
  { samples }: Pick<LapRecording, "samples">,
  lapTouchedPit: boolean,
): number | null => {
  const startedAtLine =
    samples.length > UNTIMED_SAMPLES && samples[0].pos <= COVERAGE_START;
  return startedAtLine && !lapTouchedPit && !frame.inPit
    ? frame.lapTimeMs
    : null;
};

export const lapTimeBetween = (
  older: number | null,
  newer: number | null,
  fraction: number,
): number | null =>
  older === null || newer === null || newer < older
    ? newer
    : older + (newer - older) * fraction;
