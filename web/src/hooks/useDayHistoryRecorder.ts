import type { SessionInfo, TelemetryFrame } from "@rivazza/protocol";
import { useEffect, useRef } from "react";

import { IS_DEMO } from "../lib/demo";
import { reportStorageFailure, saveLap } from "../lib/lapStore";

import type { LapRecord } from "./useLapHistory";
import type { LapRecordings } from "./useLapRecordings";

export const useDayHistoryRecorder = (
  session: SessionInfo | null,
  telemetry: TelemetryFrame | null,
  lapsRef: React.RefObject<LapRecord[]>,
  { recordingsRef, version }: LapRecordings,
) => {
  const savedRef = useRef(new WeakSet<LapRecord>());
  const trackSavedRef = useRef<SessionInfo | null>(null);

  useEffect(() => {
    if (IS_DEMO || !session) return;
    for (const record of lapsRef.current) {
      if (savedRef.current.has(record)) continue;
      const recording = recordingsRef.current.find((r) => r.lap === record.lap);
      if (!recording) continue;
      savedRef.current.add(record);

      const { meta, edges, sections, lanes } = session;
      saveLap({
        combination: session,
        carTraits: session.carTraits ?? null,
        lap: {
          finishedAt: Date.now(),
          timeMs: record.timeMs,
          status: record.status,
          complete: recording.complete,
        },
        samples: recording.samples,
        track:
          trackSavedRef.current === session
            ? null
            : { meta, edges, sections, lanes },
      }).then(() => {
        trackSavedRef.current = session;
      }, reportStorageFailure);
    }
  }, [session, telemetry, version, lapsRef, recordingsRef]);
};
