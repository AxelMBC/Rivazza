import type { LapRecording } from "../../hooks/useLapRecordings";

import { TELEPORT_DIST } from "./constants";

export type Sample = {
  x: number;
  z: number;
  gas: number;
  brake: number;
  speedKmh: number;
  gear: number;
  jump: boolean;
};

export const isTeleport = (movedM: number): boolean => movedM > TELEPORT_DIST;

export const storedLapOf = ({
  lap,
  samples,
}: Pick<LapRecording, "lap" | "samples">) => ({
  lap,
  cut: null,
  samples: samples.map(({ x, z, gas, brake, speedKmh, gear }, i): Sample => {
    const last = samples[i - 1];
    return {
      x,
      z,
      gas,
      brake,
      speedKmh,
      gear,
      jump:
        last !== undefined && isTeleport(Math.hypot(x - last.x, z - last.z)),
    };
  }),
});
