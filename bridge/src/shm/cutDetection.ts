import type { CutEvent, TelemetryFrame } from "@rivazza/protocol";

import { SHM_STATE } from "./kernel32.js";
import type { LazyPage } from "./lazyPage.js";

// SPageFilePhysics is #pragma pack(4) and every member before these is a
// 4-byte scalar or float array, so the offsets are stable.
const OFF_PACKET_ID = 0; // frozen while paused, in menus, or closed
const OFF_SPEED_KMH = 28;
const OFF_TYRES_OUT = 244;
const READ_SIZE = 256;

// Windows ticks timers every ~15.6 ms: under one tick polls at ~64 Hz, while
// 16 ms rounds up to two ticks and polls at ~32 Hz.
const POLL_MS = 10;
// AC's own limit offline with penalties on, and its server default. The game
// ignores race.ini's ALLOWED_TYRES_OUT, and shared memory doesn't carry the limit.
const ALLOWED_TYRES_OUT = 2;
const MIN_SPEED_KMH = 10;

export type CutSample = {
  tyresOut: number;
  speedKmh: number;
  inPit: boolean;
};

export type CutStep = { inExcursion: boolean; cut: boolean };

// AC re-arms only once every wheel is back inside, not on dropping under the limit.
export const stepCut = (inExcursion: boolean, sample: CutSample): CutStep => {
  if (sample.tyresOut === 0) return { inExcursion: false, cut: false };
  if (inExcursion || sample.tyresOut <= ALLOWED_TYRES_OUT)
    return { inExcursion, cut: false };
  if (sample.speedKmh < MIN_SPEED_KMH)
    return { inExcursion: false, cut: false };
  return { inExcursion: true, cut: !sample.inPit };
};

type CutDetector = {
  physics: LazyPage;
  isHeld: () => boolean;
  getFrame: () => TelemetryFrame | null;
  isLive: () => boolean;
  onCut: (cut: CutEvent) => void;
};

export const startCutDetection = (detector: CutDetector): (() => void) => {
  if (SHM_STATE !== "enabled") return () => {};

  const page = Buffer.alloc(READ_SIZE);
  let lastPacketId: number | null = null;
  let inExcursion = false;

  const poll = (): void => {
    if (detector.isHeld() || !detector.physics.read(page)) return;
    const packetId = page.readInt32LE(OFF_PACKET_ID);
    if (packetId === lastPacketId) return;
    lastPacketId = packetId;

    const frame = detector.getFrame();
    if (!detector.isLive() || !frame) {
      inExcursion = false;
      return;
    }

    const tyresOut = page.readInt32LE(OFF_TYRES_OUT);
    const step = stepCut(inExcursion, {
      tyresOut,
      speedKmh: page.readFloatLE(OFF_SPEED_KMH),
      inPit: frame.inPit,
    });
    inExcursion = step.inExcursion;
    if (!step.cut) return;
    detector.onCut({
      lapCount: frame.lapCount,
      lapTimeMs: frame.lapTimeMs,
      x: frame.x,
      z: frame.z,
      speedKmh: frame.speedKmh,
      tyresOut,
    });
  };

  const pollTimer = setInterval(poll, POLL_MS);
  return () => clearInterval(pollTimer);
};
