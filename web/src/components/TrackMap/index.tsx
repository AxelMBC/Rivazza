import type { CutEvent, SessionInfo, TelemetryFrame } from "@rivazza/protocol";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { LapRecord } from "../../hooks/useLapHistory";
import type { LapRecording } from "../../hooks/useLapRecordings";
import type { Telemetry } from "../../hooks/useTelemetry";
import { sizeToDevice } from "../../lib/canvas";
import { CLICK_MODE } from "../../lib/interaction";
import type { ScrubPoint, SectorOwner } from "../../lib/lapAnalysis";
import { LIVE_LAP_NAMES, type LapNames } from "../../lib/lapNames";
import type { SectorDivision } from "../../lib/sectorDivision";
import { hasCoarsePointer } from "../../lib/touch";

import { createCamera, easeView, fallbackTarget, maxZoomLevel } from "./camera";
import {
  FOCUSED_HALO_WIDTH,
  FOCUSED_LINE_WIDTH,
  INSET_MIN_LEVEL,
  UNFOCUSED_LAPS_ALPHA,
  ZOOM_MAX_FLOOR,
  ZOOM_RESET,
} from "./constants";
import { FollowButton } from "./FollowButton";
import { attachGestures } from "./gestures";
import { comparableLapTime } from "./ghost";
import { GhostKey } from "./GhostKey";
import { createHitTest } from "./hitTest";
import { LapLegend } from "./LapLegend";
import { createLayers } from "./layers";
import {
  legendEntries,
  legendKey,
  storedLapColor,
  type LegendEntry,
} from "./legend";
import { createLineRecorder } from "./lineRecorder";
import { createMarkers } from "./markers";
import { insetRect, type Inset, type Point, type Zoom } from "./overviewInset";
import { HOVERED_GREY_LAP, SURFACE } from "./palette";
import { PedalKey } from "./PedalKey";
import {
  affineOf,
  buildLapPath,
  metaProjection,
  strokeWorldPath,
  viewProjection,
  zoomed,
  type Project,
} from "./projection";
import { storedLapOf } from "./storedLap";
import { buildTrackGeometry, type View } from "./trackGeometry";
import { useFollowControl } from "./useFollowControl";
import { ZoomButtons } from "./ZoomButtons";
import { createZoomControl } from "./zoomControl";

type Props = {
  session: Pick<SessionInfo, "meta" | "edges" | "lanes">;
  division: SectorDivision;
  telemetryRef: React.RefObject<TelemetryFrame | null>;
  subscribeFrame: Telemetry["subscribeFrame"];
  lapsRef: React.RefObject<LapRecord[]>;
  cutsRef: React.RefObject<CutEvent[]>;
  hoveredLapRef: React.RefObject<number | null>;
  scrubRef: React.RefObject<ScrubPoint | null>;
  analysisLapRef: React.RefObject<number | null>;
  recordingsRef: React.RefObject<LapRecording[]>;
  recordingsVersion: number;
  reference: LapRecording | null;
  currentLapRef: React.RefObject<LapRecording>;
  currentLapPittedRef: React.RefObject<boolean>;
  review?: { laps: readonly LapRecording[]; selected: LapRecording | null };
  lapNames?: LapNames;
  className?: string;
};

export const TrackMap = ({
  session,
  division,
  telemetryRef,
  subscribeFrame,
  lapsRef,
  cutsRef,
  hoveredLapRef,
  scrubRef,
  analysisLapRef,
  recordingsRef,
  recordingsVersion,
  reference,
  currentLapRef,
  currentLapPittedRef,
  review,
  lapNames = LIVE_LAP_NAMES,
  className = "",
}: Props) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const recordingsVersionRef = useRef(recordingsVersion);
  recordingsVersionRef.current = recordingsVersion;
  const referenceRef = useRef(reference);
  referenceRef.current = reference;
  const sectorOwnersRef = useRef<(SectorOwner | null)[]>([]);
  const [lines] = useState(createLineRecorder);
  const mouseRef = useRef<{ x: number; y: number } | null>(null);
  const viewRef = useRef<View | null>(null);
  const zoomRef = useRef<Zoom>(ZOOM_RESET);
  const navRef = useRef<Point | null>(null);
  const { followUi, dwelling, follow } = useFollowControl(telemetryRef);
  const [zoomControl] = useState(createZoomControl);
  const { meta, edges } = session;
  const lanes = session.lanes ?? null;
  const hasFrameRef = useRef(false);
  const legendKeyRef = useRef("");

  const [hasFrame, setHasFrame] = useState(false);
  const [legend, setLegend] = useState<LegendEntry[]>([]);

  const resetLines = useCallback(() => {
    lines.reset();
    viewRef.current = null;
    zoomRef.current = ZOOM_RESET;
    navRef.current = null;
    follow.resetFollow();
    zoomControl.reset();
  }, [lines, follow, zoomControl]);

  useEffect(() => resetLines(), [session, resetLines]);

  useEffect(() => zoomControl.reset, [zoomControl]);

  const clickMode = CLICK_MODE || review !== undefined;
  const reviewedLaps = review?.laps;
  const reviewedLap = review?.selected?.lap ?? null;
  const storedReview = useMemo(
    () => reviewedLaps?.map(storedLapOf),
    [reviewedLaps],
  );
  // Must stay after the session reset, which would wipe what this loads.
  useEffect(() => {
    if (storedReview) lines.load(storedReview, reviewedLap);
  }, [session, storedReview, reviewedLap, lines]);

  useEffect(
    () =>
      subscribeFrame((frame) =>
        lines.ingest(frame, cutsRef.current, resetLines),
      ),
    [subscribeFrame, lines, cutsRef, resetLines],
  );

  useEffect(() => {
    const {
      followRef,
      setFollow,
      followWindowRef,
      followLimitsRef,
      cameraDrivesView,
      zoomFollow,
    } = follow;
    const { currentRef, previousLapsRef, currentCutRef, boundsRef, anchorRef } =
      lines;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let rafId = 0;

    const {
      edgeView,
      edgesFill,
      lanesPath,
      sectorEdges,
      sectorLabels,
      sectorTicks,
    } = buildTrackGeometry(meta, edges, lanes, division);

    const insetRef: React.RefObject<Inset | null> = { current: null };
    const draggingRef: React.RefObject<boolean> = { current: false };
    const zoomMaxRef: React.RefObject<number> = { current: ZOOM_MAX_FLOOR };
    const {
      stepZoomRun,
      followCamera,
      navCamera,
      dotWorld,
      dotLapTime,
      followAnimating,
      navAnimating,
    } = createCamera({
      telemetryRef,
      zoomRef,
      zoomMaxRef,
      navRef,
      followRef,
      setFollow,
      followWindowRef,
      followLimitsRef,
      cameraDrivesView,
      zoomFollow,
      zoomControl,
      lapTimeOf: (frame) =>
        comparableLapTime(
          frame,
          currentLapRef.current,
          currentLapPittedRef.current,
        ),
    });

    const {
      drawSectorTick,
      sectorLabelBox,
      drawSectorLabel,
      sectorKey,
      syncSectorTables,
      drawRing,
      drawScrubSector,
      drawScrubMarker,
      drawCutMarkers,
      drawGhost,
      drawDot,
    } = createMarkers({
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
    });
    const layers = createLayers({
      canvas,
      ctx,
      edgesFill,
      lanesPath,
      division,
      sectorEdges,
      sectorTicks,
      currentRef,
      previousLapsRef,
      lapsVersion: lines.lapsVersion,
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
    });
    if (!layers) return;
    const {
      lapsLayer,
      currentLayer,
      blitLayer,
      renderTrackLayer,
      renderLapsLayer,
      renderCurrentLayer,
      drawCurrentTail,
      drawInset,
    } = layers;
    const { hitTestLaps, drawHoverReadout, syncCursor } = createHitTest({
      canvas,
      ctx,
      clickMode,
      mouseRef,
      draggingRef,
      zoomRef,
      previousLapsRef,
      lapsRef,
      lapNames,
      insetRef,
      cameraDrivesView,
    });

    const drawLaps = (
      project: Project,
      projKey: string,
      width: number,
      height: number,
      dpr: number,
    ) => {
      const hit = hitTestLaps(project);
      syncCursor(hit);
      const laps = previousLapsRef.current;
      let focus = hit.nearest;
      if (focus < 0) {
        const externalLap = hoveredLapRef.current ?? analysisLapRef.current;
        if (externalLap !== null)
          focus = laps.findIndex((l) => l.lap === externalLap);
      }
      renderLapsLayer(project, projKey, focus, width, height, dpr);
      blitLayer(lapsLayer, focus >= 0 ? UNFOCUSED_LAPS_ALPHA : 1);
      renderCurrentLayer(project, projKey, width, height, dpr);
      blitLayer(currentLayer);
      drawCurrentTail(project);
      const entry = laps[focus];
      const keepsPedalColors = entry?.samples === currentRef.current;
      if (entry && !keepsPedalColors) {
        entry.path ??= buildLapPath(entry.samples);
        const aff = affineOf(project);
        const color = storedLapColor(laps, focus, HOVERED_GREY_LAP);
        strokeWorldPath(ctx, entry.path, aff, dpr, SURFACE, FOCUSED_HALO_WIDTH);
        strokeWorldPath(ctx, entry.path, aff, dpr, color, FOCUSED_LINE_WIDTH);
      }
      drawScrubSector(project, affineOf(project), dpr);
      drawCutMarkers(project, focus);
      drawScrubMarker(project);
      if (hit.marker) {
        const { px, py } = project(hit.marker);
        drawRing(px, py, hit.marker.color);
      }
      if (hit.nearest >= 0) drawHoverReadout(hit);
    };

    const syncLegend = () => {
      const entries = legendEntries(
        previousLapsRef.current,
        lapsRef.current,
        lapNames,
      );
      const key = legendKey(entries);
      if (key !== legendKeyRef.current) {
        legendKeyRef.current = key;
        setLegend(entries);
      }
    };

    const finePointer = !hasCoarsePointer();
    const showsInset = () =>
      finePointer &&
      zoomRef.current.level >= INSET_MIN_LEVEL &&
      !cameraDrivesView();

    let lastInputs: readonly unknown[] | null = null;
    let fallbackEasing = false;

    let lastTickAt = performance.now();
    const draw = () => {
      rafId = requestAnimationFrame(draw);
      // Capped: rAF pauses in a background tab, so the first step back
      // would otherwise be one giant leap.
      const tickAt = performance.now();
      const dt = Math.min(0.1, (tickAt - lastTickAt) / 1000);
      lastTickAt = tickAt;
      const dpr = window.devicePixelRatio || 1;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (width === 0 || height === 0) return;

      const frame = telemetryRef.current;
      if ((frame !== null) !== hasFrameRef.current) {
        hasFrameRef.current = frame !== null;
        setHasFrame(frame !== null);
      }
      stepZoomRun(width, height, dt);
      const mouse = mouseRef.current;
      const zoom = zoomRef.current;
      const cutList = cutsRef.current;
      const lapLog = lapsRef.current;
      const hoveredLap = hoveredLapRef.current;
      const scrub = scrubRef.current;
      const analysisLap = analysisLapRef.current;
      const recVersion = recordingsVersionRef.current;
      const followState = followRef.current;
      const followWindow = followWindowRef.current;
      const nav = navRef.current;
      const inputs = [
        nav,
        followState,
        followWindow,
        frame,
        mouse,
        draggingRef.current,
        zoom,
        cutList,
        cutList.length,
        lapLog,
        lapLog.length,
        hoveredLap,
        scrub,
        analysisLap,
        recVersion,
        lines.lapsVersion(),
        referenceRef.current,
        width,
        height,
        dpr,
      ];
      const previous = lastInputs;
      const dirty =
        previous === null ||
        fallbackEasing ||
        followAnimating() ||
        navAnimating() ||
        inputs.some((v, i) => v !== previous[i]);
      if (!dirty) return;
      lastInputs = inputs;
      syncSectorTables();
      insetRef.current = null;

      sizeToDevice(canvas, width, height, dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      syncLegend();

      const fixedFit = meta
        ? { mode: "m", base: metaProjection(meta, width, height) }
        : edgeView
          ? { mode: "e", base: viewProjection(edgeView, width, height) }
          : null;
      if (fixedFit) {
        fallbackEasing = false;
        const { base } = fixedFit;
        zoomMaxRef.current = maxZoomLevel(base, width, height);
        followCamera(base, width, height, dt);
        navCamera(width, height, dt);
        const project: Project = zoomed(base, zoomRef);
        const zm = zoomRef.current;
        insetRef.current = showsInset() ? insetRect(width, height) : null;

        const fitKey = `${fixedFit.mode}|${width}x${height}@${dpr}`;
        const projKey = `${fitKey}|${zm.level},${zm.ox},${zm.oy}`;
        renderTrackLayer(project, projKey, width, height, dpr);
        drawLaps(project, projKey, width, height, dpr);
        if (frame) {
          drawGhost(project, frame);
          drawDot(project, frame);
        }
        drawInset(base, fitKey, width, height, dpr, frame);
        return;
      }

      const nothingDrivenYet =
        currentRef.current.length < 2 && previousLapsRef.current.length === 0;
      if (nothingDrivenYet) {
        fallbackEasing = false;
        return;
      }
      const { view, easing: stillEasing } = easeView(
        viewRef,
        fallbackTarget(
          boundsRef.current,
          anchorRef.current,
          previousLapsRef.current.length === 0,
        ),
      );
      fallbackEasing = stillEasing;
      const base = viewProjection(view, width, height);
      zoomMaxRef.current = maxZoomLevel(base, width, height);
      followCamera(base, width, height, dt);
      const project: Project = zoomed(base, zoomRef);

      const zm = zoomRef.current;
      const projKey = `f|${width}x${height}@${dpr}|${zm.level},${zm.ox},${zm.oy}|${view.cx},${view.cz},${view.ex},${view.ez}`;
      drawLaps(project, projKey, width, height, dpr);
      if (!frame) return;
      drawGhost(project, frame);
      drawDot(project, frame);
    };

    const detachGestures = attachGestures(canvas, {
      clickMode,
      insetRef,
      mouseRef,
      draggingRef,
      zoomRef,
      zoomMaxRef,
      navRef,
      followRef,
      setFollow,
      zoomFollow,
      cameraDrivesView,
    });

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      detachGestures();
    };
  }, [
    meta,
    edges,
    lanes,
    division,
    telemetryRef,
    lapsRef,
    cutsRef,
    hoveredLapRef,
    scrubRef,
    analysisLapRef,
    recordingsRef,
    currentLapRef,
    currentLapPittedRef,
    lapNames,
    clickMode,
    follow,
    zoomControl,
    lines,
  ]);

  return (
    <section
      className={`relative flex min-h-0 flex-1 flex-col rounded-lg border border-edge bg-surface ${className}`}
    >
      <p className="absolute top-3 left-4 text-xs tracking-wide text-ink-muted uppercase">
        Track map
      </p>
      <div className="pointer-events-none absolute top-3 right-4 left-28 flex flex-wrap items-center justify-end gap-x-3 gap-y-1 text-xs text-ink-muted">
        {!meta && !edges && (
          <span>No map file — drawing your driving line</span>
        )}
        <PedalKey />
        {reference && <GhostKey timeMs={reference.timeMs} />}
      </div>
      <LapLegend entries={legend} />
      <div className="pointer-events-none absolute bottom-3 left-4 flex items-end gap-1.5">
        <ZoomButtons clickMode={clickMode} zoomControl={zoomControl} />
        <FollowButton
          followUi={followUi}
          dwelling={dwelling}
          hasFrame={hasFrame}
          follow={follow}
        />
      </div>
      <canvas ref={canvasRef} className="size-full touch-none" />
    </section>
  );
};
