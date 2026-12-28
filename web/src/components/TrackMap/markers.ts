import type { TelemetryFrame } from "@rivazza/protocol";

import type { LapRecord } from "../../hooks/useLapHistory";
import type { LapRecording } from "../../hooks/useLapRecordings";
import {
  positionByTime,
  sectorOwners,
  type ScrubPoint,
  type SectorOwner,
} from "../../lib/lapAnalysis";
import { lapColor } from "../../lib/lapColors";
import type { LapNames } from "../../lib/lapNames";
import { sectorLabel, type SectorDivision } from "../../lib/sectorDivision";

import {
  ANCHOR_SNAP_M,
  CUT_ARM,
  CUT_HALO_WIDTH,
  CUT_WIDTH,
  DOT_RADIUS,
  GHOST_RADIUS,
  HEADING_BASELINE_M,
  HEADING_LOOKAHEAD_M,
  RING_RADIUS,
  STEER_FULL_DEG,
  STEER_TICK_LEN,
} from "./constants";
import type { CutMarker, StoredLap } from "./lineRecorder";
import type { Rect } from "./overviewInset";
import {
  CAR_MARKER,
  GHOST_MARKER,
  HOVERED_GREY_LAP,
  INVALID_TIME,
  SECTOR_EDGE_HOVER,
  SECTOR_LABEL_FONT,
  SECTOR_LABEL_FONT_ON,
  SECTOR_LABEL_HALO,
  SECTOR_LABEL_IDLE,
  SECTOR_LABEL_LINE_H,
  SECTOR_LABEL_OFFSET,
  SECTOR_TICK,
  SECTOR_TICK_LEN,
  SECTOR_TICK_WIDTH,
  STEER_TICK_COLOR,
  SURFACE,
  TRACK_EDGE_WIDTH,
} from "./palette";
import { strokeWorldPath, type Affine, type Project } from "./projection";
import type { Anchor } from "./trackGeometry";

// AC leaves its yaw convention undocumented; bridge/scripts/mock-ac.js writes
// this function's inverse.
const yawForward = (yaw: number): { dx: number; dz: number } => ({
  dx: -Math.sin(yaw),
  dz: Math.cos(yaw),
});

type MarkerDeps = {
  ctx: CanvasRenderingContext2D;
  division: SectorDivision;
  lapNames: LapNames;
  sectorEdges: { left: Path2D; right: Path2D }[];
  sectorLabels: (Anchor | null)[];
  sectorTicks: (Anchor | null)[][];
  previousLapsRef: React.RefObject<StoredLap[]>;
  currentCutRef: React.RefObject<CutMarker | null>;
  sectorOwnersRef: React.RefObject<(SectorOwner | null)[]>;
  recordingsRef: React.RefObject<LapRecording[]>;
  recordingsVersionRef: React.RefObject<number>;
  lapsRef: React.RefObject<LapRecord[]>;
  scrubRef: React.RefObject<ScrubPoint | null>;
  referenceRef: React.RefObject<LapRecording | null>;
  dotWorld: (frame: TelemetryFrame) => { x: number; z: number };
  dotLapTime: (frame: TelemetryFrame) => number | null;
};

export const createMarkers = ({
  ctx,
  division,
  lapNames,
  sectorEdges,
  sectorLabels,
  sectorTicks,
  previousLapsRef,
  currentCutRef,
  sectorOwnersRef,
  recordingsRef,
  recordingsVersionRef,
  lapsRef,
  scrubRef,
  referenceRef,
  dotWorld,
  dotLapTime,
}: MarkerDeps) => {
  const outwardScreen = (project: Project, anchor: Anchor) => {
    const a = project(anchor);
    const n = project({ x: anchor.x + anchor.dx, z: anchor.z + anchor.dz });
    const len = Math.hypot(n.px - a.px, n.py - a.py);
    if (len === 0) return null;
    return { ...a, ux: (n.px - a.px) / len, uy: (n.py - a.py) / len };
  };

  const drawSectorTick = (
    target: CanvasRenderingContext2D,
    project: Project,
    anchor: Anchor | null,
    emphasized: boolean,
  ) => {
    if (!anchor) return;
    const o = outwardScreen(project, anchor);
    if (!o) return;
    const len = emphasized ? SECTOR_TICK_LEN * 1.6 : SECTOR_TICK_LEN;
    target.strokeStyle = emphasized ? SECTOR_EDGE_HOVER : SECTOR_TICK;
    target.lineWidth = SECTOR_TICK_WIDTH;
    target.lineCap = "round";
    target.beginPath();
    target.moveTo(o.px, o.py);
    target.lineTo(o.px + o.ux * len, o.py + o.uy * len);
    target.stroke();
  };

  const placeSectorLabel = (
    project: Project,
    sector: number,
    owner: SectorOwner | null,
  ) => {
    const anchor = sectorLabels[sector];
    if (!anchor) return null;
    const o = outwardScreen(project, anchor);
    if (!o) return null;
    const name = sectorLabel(division, sector);
    return {
      px: o.px + o.ux * SECTOR_LABEL_OFFSET,
      py: o.py + o.uy * SECTOR_LABEL_OFFSET,
      text: owner
        ? `${name} · ${lapNames.short(owner.lap)}${owner.invalid ? " INV" : ""}`
        : name,
    };
  };

  const sectorLabelBox = (
    target: CanvasRenderingContext2D,
    project: Project,
    sector: number,
    owner: SectorOwner | null,
  ): Rect | null => {
    const label = placeSectorLabel(project, sector, owner);
    if (!label) return null;
    target.font = SECTOR_LABEL_FONT;
    const w = target.measureText(label.text).width + SECTOR_LABEL_HALO;
    const h = SECTOR_LABEL_LINE_H + SECTOR_LABEL_HALO;
    return { x: label.px - w / 2, y: label.py - h / 2, w, h };
  };

  const drawSectorLabel = (
    target: CanvasRenderingContext2D,
    project: Project,
    sector: number,
    owner: SectorOwner | null,
    emphasized: boolean,
  ) => {
    const label = placeSectorLabel(project, sector, owner);
    if (!label) return;
    const { px, py, text } = label;
    target.font = emphasized ? SECTOR_LABEL_FONT_ON : SECTOR_LABEL_FONT;
    target.textAlign = "center";
    target.textBaseline = "middle";
    target.lineJoin = "round";
    target.lineWidth = SECTOR_LABEL_HALO;
    target.strokeStyle = SURFACE;
    target.strokeText(text, px, py);
    target.fillStyle = owner?.invalid
      ? INVALID_TIME
      : emphasized
        ? HOVERED_GREY_LAP
        : owner
          ? lapColor(owner.lap)
          : SECTOR_LABEL_IDLE;
    target.fillText(text, px, py);
    target.textAlign = "left";
    target.textBaseline = "alphabetic";
  };

  let sectorKey = "";
  const syncSectorTables = () => {
    const recordings = recordingsRef.current;
    const laps = lapsRef.current;
    const key = `${recordingsVersionRef.current}|${laps.length}`;
    if (key === sectorKey) return;
    sectorKey = key;
    sectorOwnersRef.current = sectorOwners(recordings, laps, division.bounds);
  };

  const drawRing = (
    px: number,
    py: number,
    color: string,
    radius = RING_RADIUS,
  ) => {
    for (const [style, width] of [
      [SURFACE, 4.5],
      [color, 2.5],
    ] as const) {
      ctx.strokeStyle = style;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.arc(px, py, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
  };

  const drawScrubSector = (project: Project, aff: Affine, dpr: number) => {
    const scrub = scrubRef.current;
    const sector = scrub ? sectorEdges[scrub.slice] : undefined;
    if (!scrub || !sector) return;
    for (const path of [sector.left, sector.right])
      strokeWorldPath(ctx, path, aff, dpr, SECTOR_EDGE_HOVER, TRACK_EDGE_WIDTH);
    for (const anchor of sectorTicks[scrub.slice] ?? [])
      drawSectorTick(ctx, project, anchor, true);
    drawSectorLabel(
      ctx,
      project,
      scrub.slice,
      sectorOwnersRef.current[scrub.slice],
      true,
    );
  };

  const drawScrubMarker = (project: Project) => {
    const s = scrubRef.current;
    if (!s) return;
    const { px, py } = project(s);
    drawRing(px, py, s.color);
  };

  const strokeCross = (
    px: number,
    py: number,
    color: string,
    width: number,
  ) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(px - CUT_ARM, py - CUT_ARM);
    ctx.lineTo(px + CUT_ARM, py + CUT_ARM);
    ctx.moveTo(px - CUT_ARM, py + CUT_ARM);
    ctx.lineTo(px + CUT_ARM, py - CUT_ARM);
    ctx.stroke();
  };

  const drawCutMarker = (px: number, py: number) => {
    strokeCross(px, py, SURFACE, CUT_HALO_WIDTH);
    strokeCross(px, py, INVALID_TIME, CUT_WIDTH);
  };

  const drawCutMarkers = (project: Project, focusIndex: number) => {
    const focused = previousLapsRef.current[focusIndex]?.cut;
    for (const c of [focused, currentCutRef.current]) {
      if (!c) continue;
      const { px, py } = project(c);
      drawCutMarker(px, py);
    }
  };

  let headingFrom: { x: number; z: number } | null = null;
  let headingTo: { x: number; z: number } | null = null;

  const trackHeading = (pos: { x: number; z: number }) => {
    if (!headingTo) {
      headingTo = pos;
      return;
    }
    const moved = Math.hypot(pos.x - headingTo.x, pos.z - headingTo.z);
    if (moved > ANCHOR_SNAP_M) {
      headingFrom = null;
      headingTo = pos;
    } else if (moved >= HEADING_BASELINE_M) {
      headingFrom = headingTo;
      headingTo = pos;
    }
  };

  const screenAngle = (
    project: Project,
    from: { x: number; z: number },
    to: { x: number; z: number },
  ): number => {
    const a = project(from);
    const b = project(to);
    return Math.atan2(b.py - a.py, b.px - a.px);
  };

  const markerAngle = (
    project: Project,
    pos: { x: number; z: number },
    yaw: number | undefined,
  ): number | null => {
    if (yaw !== undefined) {
      const { dx, dz } = yawForward(yaw);
      return screenAngle(project, pos, {
        x: pos.x + dx * HEADING_LOOKAHEAD_M,
        z: pos.z + dz * HEADING_LOOKAHEAD_M,
      });
    }
    if (!headingFrom || !headingTo) return null;
    return screenAngle(project, headingFrom, headingTo);
  };

  let ghostLap: LapRecording | null = null;
  let ghostAt: ReturnType<typeof positionByTime> | null = null;

  const drawGhost = (project: Project, frame: TelemetryFrame) => {
    const reference = referenceRef.current;
    if (reference !== ghostLap) {
      ghostLap = reference;
      ghostAt = reference && positionByTime(reference.samples);
    }
    const lapTimeMs = dotLapTime(frame);
    if (!ghostAt || lapTimeMs === null) return;
    const pos = ghostAt(lapTimeMs);
    if (!pos) return;
    const { px, py } = project(pos);
    drawRing(px, py, GHOST_MARKER, GHOST_RADIUS);
  };

  const drawDot = (project: Project, frame: TelemetryFrame) => {
    const pos = dotWorld(frame);
    trackHeading(pos);
    const { px, py } = project(pos);
    const angle = markerAngle(project, pos, frame.heading);
    if (angle === null) {
      ctx.beginPath();
      ctx.arc(px, py, DOT_RADIUS, 0, Math.PI * 2);
      ctx.fillStyle = CAR_MARKER;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = SURFACE;
      ctx.stroke();
      return;
    }
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(angle);
    const nose = DOT_RADIUS + 2;
    ctx.beginPath();
    ctx.moveTo(nose, 0);
    ctx.lineTo(-DOT_RADIUS, DOT_RADIUS - 1);
    ctx.lineTo(-DOT_RADIUS * 0.45, 0);
    ctx.lineTo(-DOT_RADIUS, -(DOT_RADIUS - 1));
    ctx.closePath();
    ctx.fillStyle = CAR_MARKER;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.lineJoin = "round";
    ctx.strokeStyle = SURFACE;
    ctx.stroke();
    // AC's steerAngle is positive for right input; a mirrored projection
    // flips which screen side that is.
    const ux = project({ x: pos.x + 1, z: pos.z });
    const uz = project({ x: pos.x, z: pos.z + 1 });
    const handed =
      (ux.px - px) * (uz.py - py) - (ux.py - py) * (uz.px - px) < 0 ? -1 : 1;
    const frac = Math.max(-1, Math.min(1, frame.steerAngle / STEER_FULL_DEG));
    const tick = frac * (Math.PI / 2) * handed;
    ctx.beginPath();
    ctx.moveTo(nose, 0);
    ctx.lineTo(
      nose + Math.cos(tick) * STEER_TICK_LEN,
      Math.sin(tick) * STEER_TICK_LEN,
    );
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.strokeStyle = STEER_TICK_COLOR;
    ctx.stroke();
    ctx.restore();
  };

  return {
    drawSectorTick,
    sectorLabelBox,
    drawSectorLabel,
    sectorKey: () => sectorKey,
    syncSectorTables,
    drawRing,
    drawScrubSector,
    drawScrubMarker,
    drawCutMarkers,
    drawGhost,
    drawDot,
  };
};
export type Markers = ReturnType<typeof createMarkers>;
