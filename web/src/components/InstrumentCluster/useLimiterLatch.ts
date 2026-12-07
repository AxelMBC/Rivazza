import type { TelemetryFrame } from "@rivazza/protocol";
import { useEffect, useState } from "react";

// One cycle of `--animate-shift-flash`, so a one-frame limiter hit still pulses once.
const LIMITER_HOLD_MS = 400;

export const useLimiterLatch = (
  subscribeFrame: (cb: (frame: TelemetryFrame) => void) => () => void,
): boolean => {
  const [onLimiter, setOnLimiter] = useState(false);

  useEffect(() => {
    let releaseTimer: number | undefined;
    const unsubscribe = subscribeFrame((frame) => {
      if (!frame.engineLimiterOn) return;
      setOnLimiter(true);
      window.clearTimeout(releaseTimer);
      releaseTimer = window.setTimeout(
        () => setOnLimiter(false),
        LIMITER_HOLD_MS,
      );
    });
    return () => {
      unsubscribe();
      window.clearTimeout(releaseTimer);
    };
  }, [subscribeFrame]);

  return onLimiter;
};
