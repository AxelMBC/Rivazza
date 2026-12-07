import type { SessionInfo, TelemetryFrame } from "@rivazza/protocol";
import { useEffect, useState } from "react";

import {
  isForwardGear,
  learnShift,
  NOTHING_LEARNED,
  shiftPointOf,
} from "./shiftLights";

export const useShiftPoint = (
  subscribeFrame: (cb: (frame: TelemetryFrame) => void) => () => void,
  session: SessionInfo | null,
): number | null => {
  const [shiftRpm, setShiftRpm] = useState<number | null>(null);

  useEffect(() => {
    let learned = NOTHING_LEARNED;
    let lastForward: TelemetryFrame | null = null;
    setShiftRpm(null);
    return subscribeFrame((frame) => {
      const next = learnShift(learned, lastForward, frame);
      if (isForwardGear(frame.gear)) lastForward = frame;
      if (next === learned) return;
      learned = next;
      setShiftRpm(shiftPointOf(learned));
    });
  }, [subscribeFrame, session]);

  return shiftRpm;
};
