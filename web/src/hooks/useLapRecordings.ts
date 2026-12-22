import type { SessionInfo, TelemetryFrame } from "@rivazza/protocol";
import { useEffect, useRef, useState } from "react";

import { coversLap, resolveReference } from "../lib/lapAnalysis";
import {
  classifyLapTransition,
  hasPositionWrapped,
  isLastLapFresh,
} from "../lib/lapTransition";

import type { LapRecord } from "./useLapHistory";

export type LapTelemetrySample = {
  pos: number;
  timeMs: number;
  speedKmh: number;
  gas: number;
  brake: number;
  gear: number;
  steerAngle: number;
  lateralG: number;
  x: number;
  z: number;
};

export type LapRecording = {
  lap: number;
  timeMs: number | null;
  complete: boolean;
  samples: LapTelemetrySample[];
};

// 30 laps × 12k samples × ~10 numbers is ~20 MB worst case.
const MAX_RECORDED_LAPS = 30;
// Positions only rise within a lap, so this caps every trace at 12k samples on any track:
// ~1.7 m apart on the Nordschleife, under one 60 Hz frame of travel on a short circuit.
const MIN_POS_STEP = 1 / 12000;
// Counted in raw frames: this hook runs at the full stream rate, not the ~30 Hz state.
const PENDING_MAX_FRAMES = 6;

type PendingRecording = {
  rec: LapRecording;
  lastLapBefore: number;
  framesWaited: number;
};

export type LapRecordings = {
  recordingsRef: React.RefObject<LapRecording[]>;
  currentRef: React.RefObject<LapRecording>;
  version: number;
};

const freshLap = (lap: number): LapRecording => ({
  lap,
  timeMs: null,
  complete: false,
  samples: [],
});

export const toSample = (frame: TelemetryFrame): LapTelemetrySample => ({
  pos: frame.normalizedPos,
  timeMs: frame.lapTimeMs,
  speedKmh: frame.speedKmh,
  gas: frame.gas,
  brake: frame.brake,
  gear: frame.gear,
  steerAngle: frame.steerAngle,
  lateralG: frame.accGHorizontal,
  x: frame.x,
  z: frame.z,
});

export const useLapRecordings = (
  subscribeFrame: (cb: (frame: TelemetryFrame) => void) => () => void,
  session: SessionInfo | null,
  lapsRef: React.RefObject<LapRecord[]>,
): LapRecordings => {
  const recordingsRef = useRef<LapRecording[]>([]);
  const currentRef = useRef<LapRecording>(freshLap(1));
  const [version, setVersion] = useState(0);
  const lapCountRef = useRef<number | null>(null);
  const lapTimeRef = useRef(0);
  const prevLastRef = useRef(0);
  const pendingRef = useRef<PendingRecording | null>(null);
  const wrappedRef = useRef<LapRecording | null>(null);

  useEffect(() => {
    recordingsRef.current = [];
    currentRef.current = freshLap(1);
    lapCountRef.current = null;
    lapTimeRef.current = 0;
    prevLastRef.current = 0;
    pendingRef.current = null;
    wrappedRef.current = null;
    setVersion((n) => n + 1);
  }, [session]);

  useEffect(() => {
    const onFrame = (frame: TelemetryFrame) => {
      const transition = classifyLapTransition(
        lapCountRef.current,
        lapTimeRef.current,
        frame,
      );

      if (transition.kind === "restart") {
        recordingsRef.current = [];
        currentRef.current = freshLap(frame.lapCount + 1);
        pendingRef.current = null;
        wrappedRef.current = null;
        setVersion((n) => n + 1);
      } else if (transition.kind === "tick") {
        const wrapped = wrappedRef.current;
        wrappedRef.current = null;
        if (wrapped) {
          wrapped.lap = transition.completedLap;
          pendingRef.current = {
            rec: wrapped,
            lastLapBefore: prevLastRef.current,
            framesWaited: 0,
          };
          currentRef.current.lap = frame.lapCount + 1;
        } else {
          currentRef.current.lap = transition.completedLap;
          pendingRef.current = {
            rec: currentRef.current,
            lastLapBefore: prevLastRef.current,
            framesWaited: 0,
          };
          currentRef.current = freshLap(frame.lapCount + 1);
        }
      } else if (transition.kind === "first") {
        currentRef.current.lap = frame.lapCount + 1;
      }

      const pending = pendingRef.current;
      if (pending) {
        if (isLastLapFresh(frame, pending, PENDING_MAX_FRAMES)) {
          const rec = pending.rec;
          rec.timeMs = frame.lastLapMs;
          rec.complete = coversLap(rec.samples);
          const recordings = recordingsRef.current;
          recordings.push(rec);
          if (recordings.length > MAX_RECORDED_LAPS) {
            const best = resolveReference(recordings, lapsRef.current);
            const idx = recordings.findIndex((r) => r !== best);
            recordings.splice(Math.max(0, idx), 1);
          }
          pendingRef.current = null;
          setVersion((n) => n + 1);
        } else {
          pending.framesWaited += 1;
        }
      }

      const cur = currentRef.current;
      const lastSample = cur.samples[cur.samples.length - 1];
      const jumpedBackwardsWithoutTick =
        lastSample !== undefined &&
        hasPositionWrapped(lastSample.pos, frame.normalizedPos);
      if (jumpedBackwardsWithoutTick) {
        wrappedRef.current = coversLap(cur.samples) ? cur : null;
        currentRef.current = freshLap(frame.lapCount + 1);
      }

      const samples = currentRef.current.samples;
      const last = samples[samples.length - 1];
      if (!last || frame.normalizedPos >= last.pos + MIN_POS_STEP) {
        samples.push(toSample(frame));
      }

      lapCountRef.current = frame.lapCount;
      lapTimeRef.current = frame.lapTimeMs;
      prevLastRef.current = frame.lastLapMs;
    };

    return subscribeFrame(onFrame);
  }, [subscribeFrame, lapsRef]);

  return { recordingsRef, currentRef, version };
};
