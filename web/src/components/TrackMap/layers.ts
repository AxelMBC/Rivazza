import type { TelemetryFrame } from "@rivazza/protocol";

import { sizeCanvas } from "../../lib/canvas";
import type { SectorOwner } from "../../lib/lapAnalysis";
import { sectorCount, type SectorDivision } from "../../lib/sectorDivision";

import {
  INSET_CAR_RADIUS,
  LANE_WIDTH_M,
  LINE_WIDTH,
  TIP_HOLDBACK,
} from "./constants";
import { storedLapColor } from "./legend";
import type { StoredLap } from "./lineRecorder";
import type { Markers } from "./markers";
import {
  baseToInset,
  insideRect,
  viewportInInset,
  type Inset,
  type Point,
  type Rect,
  type Zoom,
} from "./overviewInset";
import {
  bucketColor,
  bucketKey,
  CAR_MARKER,
  INSET_BORDER,
  INSET_GHOST,
  INSET_GHOST_FILL,
  INSET_VIEWPORT,
  PREVIOUS_LAP,
  SURFACE,
  TRACK_EDGE,
  TRACK_EDGE_WIDTH,
  TRACK_FILL,
} from "./palette";
import {
  affineOf,
  buildLapPath,
  scaleAffine,
  setWorldTransform,
  strokeWorldPath,
  type Project,
} from "./projection";
import type { Sample } from "./storedLap";
import type { Anchor } from "./trackGeometry";

type LayerDeps = {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  edgesFill: Path2D | null;
  lanesPath: Path2D | null;
  division: SectorDivision;
  sectorEdges: { left: Path2D; right: Path2D }[];
  sectorTicks: (Anchor | null)[][];
  currentRef: React.RefObject<Sample[]>;
  previousLapsRef: React.RefObject<StoredLap[]>;
  lapsVersion: () => number;
  sectorOwnersRef: React.RefObject<(SectorOwner | null)[]>;
  sectorKey: () => string;
  drawSectorTick: Markers["drawSectorTick"];
  sectorLabelBox: Markers["sectorLabelBox"];
  drawSectorLabel: Markers["drawSectorLabel"];
  telemetryRef: React.RefObject<TelemetryFrame | null>;
  zoomRef: React.RefObject<Zoom>;
  mouseRef: React.RefObject<Point | null>;
  insetRef: React.RefObject<Inset | null>;
  dotWorld: (frame: TelemetryFrame) => { x: number; z: number };
};

export const createLayers = ({
  canvas,
  ctx,
  edgesFill,
  lanesPath,
  division,
  sectorEdges,
  sectorTicks,
  currentRef,
  previousLapsRef,
  lapsVersion,
  sectorOwnersRef,
  sectorKey,
  drawSectorTick,
  sectorLabelBox,
  drawSectorLabel,
  telemetryRef,
  zoomRef,
  mouseRef,
  insetRef,
  dotWorld,
}: LayerDeps) => {
  const sectorsLongestFirst = Array.from(
    { length: sectorCount(division) },
    (_, s) => s,
  ).sort(
    (a, b) =>
      division.bounds[b + 1] -
      division.bounds[b] -
      (division.bounds[a + 1] - division.bounds[a]),
  );

  const overlaps = (a: Rect, b: Rect) =>
    a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  const lapsLayer = document.createElement("canvas");
  const lapsLayerCtx = lapsLayer.getContext("2d");
  const currentLayer = document.createElement("canvas");
  const currentLayerCtx = currentLayer.getContext("2d");
  const trackLayer = document.createElement("canvas");
  const trackLayerCtx = trackLayer.getContext("2d");
  const insetLayer = document.createElement("canvas");
  const insetLayerCtx = insetLayer.getContext("2d");
  if (!lapsLayerCtx || !currentLayerCtx || !trackLayerCtx || !insetLayerCtx)
    return null;

  const blitLayer = (layer: HTMLCanvasElement, alpha = 1) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(layer, 0, 0);
    ctx.restore();
  };

  let lapsLayerKey = "";
  let currentLayerKey = "";
  let appendedCount = 0;
  let trackLayerKey = "";
  let insetLayerKey = "";

  const renderTrackLayer = (
    project: Project,
    projKey: string,
    width: number,
    height: number,
    dpr: number,
  ) => {
    if (!edgesFill && !lanesPath) return;
    const key = edgesFill ? `${projKey}|${sectorKey()}` : projKey;
    if (key !== trackLayerKey) {
      trackLayerKey = key;
      sizeCanvas(trackLayer, canvas.width, canvas.height);
      trackLayerCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      trackLayerCtx.clearRect(0, 0, width, height);

      const aff = affineOf(project);
      if (lanesPath) {
        const bandPx = LANE_WIDTH_M * Math.abs(aff.kx);
        strokeWorldPath(
          trackLayerCtx,
          lanesPath,
          aff,
          dpr,
          TRACK_EDGE,
          bandPx + 2 * TRACK_EDGE_WIDTH,
        );
        strokeWorldPath(trackLayerCtx, lanesPath, aff, dpr, TRACK_FILL, bandPx);
      }

      if (edgesFill) {
        trackLayerCtx.save();
        setWorldTransform(trackLayerCtx, aff, dpr);
        trackLayerCtx.fillStyle = TRACK_FILL;
        trackLayerCtx.fill(edgesFill);
        trackLayerCtx.restore();

        sectorEdges.forEach((sector, s) => {
          for (const path of [sector.left, sector.right])
            strokeWorldPath(
              trackLayerCtx,
              path,
              aff,
              dpr,
              TRACK_EDGE,
              TRACK_EDGE_WIDTH,
            );
          for (const anchor of sectorTicks[s] ?? [])
            drawSectorTick(trackLayerCtx, project, anchor, false);
        });

        const placed: Rect[] = [];
        for (const s of sectorsLongestFirst) {
          const owner = sectorOwnersRef.current[s] ?? null;
          const box = sectorLabelBox(trackLayerCtx, project, s, owner);
          if (!box || placed.some((other) => overlaps(box, other))) continue;
          placed.push(box);
          drawSectorLabel(trackLayerCtx, project, s, owner, false);
        }
      }
    }
    blitLayer(trackLayer);
  };

  const renderLapsLayer = (
    project: Project,
    projKey: string,
    hoveredIndex: number,
    width: number,
    height: number,
    dpr: number,
  ) => {
    const laps = previousLapsRef.current;
    const key = `${projKey}|${lapsVersion()}|${hoveredIndex}`;
    if (key === lapsLayerKey) return;
    lapsLayerKey = key;
    sizeCanvas(lapsLayer, canvas.width, canvas.height);
    lapsLayerCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    lapsLayerCtx.clearRect(0, 0, width, height);
    const aff = affineOf(project);
    laps.forEach((entry, index) => {
      if (index === hoveredIndex) return;
      entry.path ??= buildLapPath(entry.samples);
      strokeWorldPath(
        lapsLayerCtx,
        entry.path,
        aff,
        dpr,
        storedLapColor(laps, index, PREVIOUS_LAP),
        LINE_WIDTH - 0.5,
      );
    });
  };

  const currentPaths = new Map<number, Path2D>();
  let currentPathCount = 0;
  let cachedSamples: Sample[] | null = null;

  const renderCurrentLayer = (
    project: Project,
    projKey: string,
    width: number,
    height: number,
    dpr: number,
  ) => {
    const samples = currentRef.current;
    const holdback = telemetryRef.current ? TIP_HOLDBACK : 0;
    const layerLen = Math.max(0, samples.length - holdback);
    const newLap = samples !== cachedSamples;
    if (newLap) {
      cachedSamples = samples;
      currentPaths.clear();
      currentPathCount = 0;
    }
    for (let i = Math.max(1, currentPathCount); i < layerLen; i++) {
      const s = samples[i];
      if (s.jump) continue;
      const key = bucketKey(s.gas, s.brake);
      let path = currentPaths.get(key);
      if (!path) {
        path = new Path2D();
        currentPaths.set(key, path);
      }
      path.moveTo(samples[i - 1].x, samples[i - 1].z);
      path.lineTo(s.x, s.z);
    }
    currentPathCount = Math.max(currentPathCount, layerLen);

    if (projKey !== currentLayerKey || newLap) {
      currentLayerKey = projKey;
      sizeCanvas(currentLayer, canvas.width, canvas.height);
      currentLayerCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      currentLayerCtx.clearRect(0, 0, width, height);
      appendedCount = 0;
    }
    if (layerLen < 2 || layerLen === appendedCount) return;
    if (appendedCount === 0) {
      const aff = affineOf(project);
      for (const [key, path] of currentPaths)
        strokeWorldPath(
          currentLayerCtx,
          path,
          aff,
          dpr,
          bucketColor(key),
          LINE_WIDTH,
        );
    } else {
      currentLayerCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      currentLayerCtx.lineWidth = LINE_WIDTH;
      currentLayerCtx.lineCap = "round";
      for (let i = appendedCount; i < layerLen; i++) {
        if (samples[i].jump) continue;
        const a = project(samples[i - 1]);
        const b = project(samples[i]);
        currentLayerCtx.strokeStyle = bucketColor(
          bucketKey(samples[i].gas, samples[i].brake),
        );
        currentLayerCtx.beginPath();
        currentLayerCtx.moveTo(a.px, a.py);
        currentLayerCtx.lineTo(b.px, b.py);
        currentLayerCtx.stroke();
      }
    }
    appendedCount = layerLen;
  };

  const drawCurrentTail = (project: Project) => {
    const samples = currentRef.current;
    const frame = telemetryRef.current;
    if (!frame || samples.length === 0) return;
    const tip = dotWorld(frame);
    const from = Math.max(1, samples.length - TIP_HOLDBACK);
    let end = samples.length - 1;
    let bestD = Infinity;
    for (let i = from - 1; i < samples.length; i++) {
      const d = (samples[i].x - tip.x) ** 2 + (samples[i].z - tip.z) ** 2;
      if (d < bestD) {
        bestD = d;
        end = i;
      }
    }
    ctx.lineWidth = LINE_WIDTH;
    ctx.lineCap = "round";
    for (let i = from; i <= end; i++) {
      if (samples[i].jump) continue;
      const a = project(samples[i - 1]);
      const b = project(samples[i]);
      ctx.strokeStyle = bucketColor(
        bucketKey(samples[i].gas, samples[i].brake),
      );
      ctx.beginPath();
      ctx.moveTo(a.px, a.py);
      ctx.lineTo(b.px, b.py);
      ctx.stroke();
    }
    const a = project(samples[end]);
    const b = project(tip);
    ctx.strokeStyle = bucketColor(bucketKey(frame.gas, frame.brake));
    ctx.beginPath();
    ctx.moveTo(a.px, a.py);
    ctx.lineTo(b.px, b.py);
    ctx.stroke();
  };

  const renderInsetLayer = (
    base: Project,
    fitKey: string,
    at: Inset,
    dpr: number,
  ) => {
    const depictsTrack = edgesFill !== null || lanesPath !== null;
    const key = `${fitKey}|${depictsTrack ? "" : lapsVersion()}`;
    if (key === insetLayerKey) return;
    insetLayerKey = key;
    sizeCanvas(insetLayer, Math.round(at.w * dpr), Math.round(at.h * dpr));
    insetLayerCtx.setTransform(1, 0, 0, 1, 0, 0);
    insetLayerCtx.clearRect(0, 0, insetLayer.width, insetLayer.height);
    const aff = scaleAffine(affineOf(base), at.scale);
    if (lanesPath)
      strokeWorldPath(insetLayerCtx, lanesPath, aff, dpr, TRACK_EDGE, 1);
    if (edgesFill) {
      insetLayerCtx.save();
      setWorldTransform(insetLayerCtx, aff, dpr);
      insetLayerCtx.fillStyle = TRACK_FILL;
      insetLayerCtx.fill(edgesFill);
      insetLayerCtx.restore();
      for (const sector of sectorEdges)
        for (const path of [sector.left, sector.right])
          strokeWorldPath(insetLayerCtx, path, aff, dpr, TRACK_EDGE, 1);
    }
    if (depictsTrack) return;
    for (const entry of previousLapsRef.current) {
      entry.path ??= buildLapPath(entry.samples);
      strokeWorldPath(insetLayerCtx, entry.path, aff, dpr, PREVIOUS_LAP, 1);
    }
  };

  const strokeRect = (r: Rect) => {
    ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
  };

  const drawInset = (
    base: Project,
    fitKey: string,
    width: number,
    height: number,
    dpr: number,
    frame: TelemetryFrame | null,
  ) => {
    const at = insetRef.current;
    if (!at) return;
    renderInsetLayer(base, fitKey, at, dpr);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(at.x, at.y, at.w, at.h, 4);
    ctx.fillStyle = SURFACE;
    ctx.fill();
    ctx.clip();
    ctx.drawImage(insetLayer, at.x, at.y, at.w, at.h);
    const zm = zoomRef.current;
    const view = viewportInInset(at, zm, width, height);
    ctx.lineWidth = 1;
    ctx.strokeStyle = INSET_VIEWPORT;
    strokeRect(view);
    const m = mouseRef.current;
    if (m && insideRect(at, m)) {
      const ghost = {
        x: m.x - view.w / 2,
        y: m.y - view.h / 2,
        w: view.w,
        h: view.h,
      };
      ctx.fillStyle = INSET_GHOST_FILL;
      ctx.fillRect(ghost.x, ghost.y, ghost.w, ghost.h);
      ctx.strokeStyle = INSET_GHOST;
      strokeRect(ghost);
    }
    if (frame) {
      const { px, py } = base(dotWorld(frame));
      const car = baseToInset(at, { x: px, y: py });
      ctx.beginPath();
      ctx.arc(car.x, car.y, INSET_CAR_RADIUS, 0, Math.PI * 2);
      ctx.fillStyle = CAR_MARKER;
      ctx.fill();
    }
    ctx.restore();
    ctx.beginPath();
    ctx.roundRect(at.x + 0.5, at.y + 0.5, at.w - 1, at.h - 1, 4);
    ctx.lineWidth = 1;
    ctx.strokeStyle = INSET_BORDER;
    ctx.stroke();
  };

  return {
    lapsLayer,
    currentLayer,
    blitLayer,
    renderTrackLayer,
    renderLapsLayer,
    renderCurrentLayer,
    drawCurrentTail,
    drawInset,
  };
};
