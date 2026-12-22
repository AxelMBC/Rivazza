import type { SessionInfo, TelemetryFrame } from "@rivazza/protocol";
import { useEffect, useRef, useState } from "react";

import { toSample, type LapRecording } from "../../hooks/useLapRecordings";
import {
  classifyLapTransition,
  hasPositionWrapped,
} from "../../lib/lapTransition";

import { cornersOf, DISCARDED, stepCorner, type OpenCorner } from "./corner";
import {
  gradeCorner,
  type GradedCorner,
  type ReferenceLap,
} from "./gradeCorner";

export const useLastCorner = (
  subscribeFrame: (cb: (frame: TelemetryFrame) => void) => () => void,
  session: SessionInfo | null,
  reference: LapRecording | null,
  currentRef: React.RefObject<LapRecording>,
): GradedCorner | null => {
  const [graded, setGraded] = useState<GradedCorner | null>(null);
  const referenceRef = useRef(reference);
  referenceRef.current = reference;

  useEffect(() => {
    let open: OpenCorner = DISCARDED;
    let previous: TelemetryFrame | null = null;
    let referenceLap: ReferenceLap | null = null;
    setGraded(null);

    const currentReference = (): ReferenceLap | null => {
      const samples = referenceRef.current?.samples;
      if (!samples) return null;
      if (referenceLap?.samples !== samples)
        referenceLap = { samples, corners: cornersOf(samples) };
      return referenceLap;
    };

    return subscribeFrame((frame) => {
      const transition = classifyLapTransition(
        previous?.lapCount ?? null,
        previous?.lapTimeMs ?? 0,
        frame,
      );
      const jumpedBackwards =
        previous !== null &&
        hasPositionWrapped(previous.normalizedPos, frame.normalizedPos);
      previous = frame;

      if (transition.kind === "restart") setGraded(null);
      if (frame.inPit || transition.kind !== "same" || jumpedBackwards)
        open = DISCARDED;
      if (frame.inPit) return;

      const step = stepCorner(open, toSample(frame));
      open = step.open;
      if (step.finished)
        setGraded(
          gradeCorner(
            step.finished,
            currentRef.current.samples,
            currentReference(),
          ),
        );
    });
  }, [subscribeFrame, session, currentRef]);

  return graded;
};
