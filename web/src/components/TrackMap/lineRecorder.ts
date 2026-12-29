import type { CutEvent, TelemetryFrame } from "@rivazza/protocol";

import { classifyLapTransition } from "../../lib/lapTransition";

import { MAX_LAPS, MAX_SAMPLES, SAMPLE_SPACING } from "./constants";
import { isTeleport, type Sample } from "./storedLap";

export type CutMarker = { x: number; z: number };
export type StoredLap = {
  lap: number;
  samples: Sample[];
  cut: CutMarker | null;
  path?: Path2D;
};

const freshBounds = () => ({
  minX: Infinity,
  maxX: -Infinity,
  minZ: Infinity,
  maxZ: -Infinity,
});

export const createLineRecorder = () => {
  const currentRef = { current: [] as Sample[] };
  const previousLapsRef = { current: [] as StoredLap[] };
  const currentCutRef: { current: CutMarker | null } = { current: null };
  const boundsRef = { current: freshBounds() };
  const anchorRef: { current: { x: number; z: number } | null } = {
    current: null,
  };
  let lap: number | null = null;
  let lapTime = 0;
  let consumedCuts = 0;
  let seenCuts: CutEvent[] | null = null;
  let lapsVersion = 0;

  const reset = () => {
    currentRef.current = [];
    previousLapsRef.current = [];
    currentCutRef.current = null;
    lap = null;
    lapTime = 0;
    boundsRef.current = freshBounds();
    anchorRef.current = null;
    lapsVersion++;
  };

  const growBounds = ({ x, z }: { x: number; z: number }) => {
    const b = boundsRef.current;
    b.minX = Math.min(b.minX, x);
    b.maxX = Math.max(b.maxX, x);
    b.minZ = Math.min(b.minZ, z);
    b.maxZ = Math.max(b.maxZ, z);
  };

  const load = (laps: StoredLap[], selectedLap: number | null) => {
    const selected = laps.find((stored) => stored.lap === selectedLap);
    previousLapsRef.current = selected ? [selected] : [];
    currentRef.current = selected?.samples ?? [];
    boundsRef.current = freshBounds();
    for (const { samples } of laps) samples.forEach(growBounds);
    lapsVersion++;
  };

  const attachNewCuts = (cutList: CutEvent[], lapCount: number) => {
    if (cutList !== seenCuts) {
      seenCuts = cutList;
      consumedCuts = 0;
    }
    for (; consumedCuts < cutList.length; consumedCuts++) {
      const cut = cutList[consumedCuts];
      if (cut.lapCount === lapCount) {
        currentCutRef.current ??= { x: cut.x, z: cut.z };
      } else {
        const stored = previousLapsRef.current.find(
          (l) => l.lap === cut.lapCount + 1,
        );
        if (stored) stored.cut ??= { x: cut.x, z: cut.z };
      }
    }
  };

  const ingest = (
    frame: TelemetryFrame,
    cutList: CutEvent[],
    onRestart: () => void,
  ) => {
    const transition = classifyLapTransition(lap, lapTime, frame);
    if (transition.kind === "restart") {
      onRestart();
      consumedCuts = cutList.length;
    } else if (transition.kind === "tick") {
      previousLapsRef.current.push({
        lap: transition.completedLap,
        samples: currentRef.current,
        cut: currentCutRef.current,
      });
      if (previousLapsRef.current.length > MAX_LAPS)
        previousLapsRef.current.shift();
      currentRef.current = [];
      currentCutRef.current = null;
      lapsVersion++;
    }
    lap = frame.lapCount;
    lapTime = frame.lapTimeMs;

    attachNewCuts(cutList, frame.lapCount);

    const samples = currentRef.current;
    const last = samples[samples.length - 1];
    const moved = last
      ? Math.hypot(frame.x - last.x, frame.z - last.z)
      : Infinity;
    if (samples.length < MAX_SAMPLES && moved > SAMPLE_SPACING) {
      if (!anchorRef.current) anchorRef.current = { x: frame.x, z: frame.z };
      samples.push({
        x: frame.x,
        z: frame.z,
        gas: frame.gas,
        brake: frame.brake,
        speedKmh: frame.speedKmh,
        gear: frame.gear,
        jump: !!last && isTeleport(moved),
      });
      growBounds(frame);
    }
  };

  return {
    currentRef,
    previousLapsRef,
    currentCutRef,
    boundsRef,
    anchorRef,
    lapsVersion: () => lapsVersion,
    reset,
    load,
    ingest,
  };
};
