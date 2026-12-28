import { useEffect, useRef } from "react";

import type { LapRecord } from "../../hooks/useLapHistory";
import type { LapRecording } from "../../hooks/useLapRecordings";
import { sizeToDevice } from "../../lib/canvas";
import { sectorOwners, type ScrubPoint } from "../../lib/lapAnalysis";
import { LIVE_LAP_NAMES, type LapNames } from "../../lib/lapNames";
import type { SectorDivision } from "../../lib/sectorDivision";

import { ownersKey } from "./constants";
import { attachScrub } from "./scrubInput";
import { drawScrubOverlay } from "./scrubOverlay";
import { createTraceLayer } from "./traceLayer";

type Props = {
  selected: LapRecording | null;
  reference: LapRecording | null;
  recordings: readonly LapRecording[];
  laps: readonly LapRecord[];
  division: SectorDivision;
  scrubRef: React.RefObject<ScrubPoint | null>;
  lapNames?: LapNames;
};

export const LapTraces = ({
  selected,
  reference,
  recordings,
  laps,
  division,
  scrubRef,
  lapNames = LIVE_LAP_NAMES,
}: Props) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const owners = sectorOwners(recordings, laps, division.bounds);

  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  const referenceRef = useRef(reference);
  referenceRef.current = reference;
  const ownersRef = useRef(owners);
  ownersRef.current = owners;
  const lapNamesRef = useRef(lapNames);
  lapNamesRef.current = lapNames;
  const scrubPosRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const traces = createTraceLayer(canvas, division.bounds);
    if (!traces) return;
    let rafId = 0;

    let lastSel: LapRecording | null = null;
    let lastRef: LapRecording | null = null;
    let lastOwners = "";
    let lastMouse: number | null = null;
    let lastW = 0;
    let lastH = 0;
    let lastDpr = 0;
    let firstDraw = true;
    let layerKey = "";
    let layerSelected: LapRecording | null = null;
    let layerReference: LapRecording | null = null;

    const draw = () => {
      rafId = requestAnimationFrame(draw);
      const dpr = window.devicePixelRatio || 1;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (width === 0 || height === 0) return;
      const sel = selectedRef.current;
      const ref = referenceRef.current;
      const ok = ownersKey(ownersRef.current);
      const dirty =
        firstDraw ||
        sel !== lastSel ||
        ref !== lastRef ||
        ok !== lastOwners ||
        scrubPosRef.current !== lastMouse ||
        width !== lastW ||
        height !== lastH ||
        dpr !== lastDpr;
      if (!dirty) return;
      firstDraw = false;
      lastSel = sel;
      lastRef = ref;
      lastOwners = ok;
      lastMouse = scrubPosRef.current;
      lastW = width;
      lastH = height;
      lastDpr = dpr;

      sizeToDevice(canvas, width, height, dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      if (!sel) {
        layerKey = "";
        return;
      }
      const key = `${ok}|${width}x${height}@${dpr}`;
      if (key !== layerKey || sel !== layerSelected || ref !== layerReference) {
        layerKey = key;
        layerSelected = sel;
        layerReference = ref;
        traces.render(sel, ref, ownersRef.current, width, height, dpr);
      }
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(traces.layer, 0, 0);
      ctx.restore();
      if (scrubPosRef.current !== null)
        drawScrubOverlay(
          ctx,
          scrubPosRef.current,
          sel,
          ref,
          division,
          ownersRef.current,
          lapNamesRef.current,
          width,
          height,
        );
    };

    const detachScrub = attachScrub(canvas, {
      division,
      scrubPosRef,
      selectedRef,
      scrubRef,
    });

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      detachScrub();
      scrubRef.current = null;
    };
  }, [scrubRef, division]);

  return <canvas ref={canvasRef} className="size-full touch-none" />;
};
