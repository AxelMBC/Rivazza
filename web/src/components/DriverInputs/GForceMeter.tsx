import { useEffect, useRef } from "react";

import type { InputSample } from "../../hooks/useInputHistory";
import { sizeToDevice } from "../../lib/canvas";

const INITIAL_OUTER_RING_G = 2;
const MAX_OUTER_RING_G = 5;
const RING_HEADROOM_G = 0.5;
const RING_INSET_PX = 6;

export const GForceMeter = ({
  historyRef,
  children,
}: {
  historyRef: React.RefObject<InputSample[]>;
  children?: React.ReactNode;
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let rafId = 0;
    let lastLen = -1;
    let lastT = -1;
    let lastW = 0;
    let lastH = 0;
    let lastDpr = 0;
    let outerRing = INITIAL_OUTER_RING_G;

    const draw = () => {
      rafId = requestAnimationFrame(draw);
      const dpr = window.devicePixelRatio || 1;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (width === 0 || height === 0) return;

      const history = historyRef.current;
      const newest = history[history.length - 1];
      const dirty =
        width !== lastW ||
        height !== lastH ||
        dpr !== lastDpr ||
        history.length !== lastLen ||
        (newest?.t ?? -1) !== lastT;
      if (!dirty) return;
      lastW = width;
      lastH = height;
      lastDpr = dpr;
      lastLen = history.length;
      lastT = newest?.t ?? -1;

      const peak = Math.max(
        0,
        ...history.map((s) => Math.hypot(s.lateralG, s.longitudinalG)),
      );
      while (outerRing < MAX_OUTER_RING_G && peak > outerRing + RING_HEADROOM_G)
        outerRing++;
      const maxG = outerRing + RING_HEADROOM_G;
      const rings = Array.from({ length: outerRing }, (_, i) => i + 1);

      sizeToDevice(canvas, width, height, dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height / 2;
      const radius = Math.min(width, height) / 2 - RING_INSET_PX;

      ctx.strokeStyle = "rgba(255, 255, 255, 0.07)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - radius, cy);
      ctx.lineTo(cx + radius, cy);
      ctx.moveTo(cx, cy - radius);
      ctx.lineTo(cx, cy + radius);
      ctx.stroke();
      ctx.fillStyle = "rgba(137, 135, 129, 0.8)";
      ctx.font = "10px system-ui";
      for (const g of rings) {
        const r = (g / maxG) * radius;
        ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillText(`${g}G`, cx + r + 2, cy - 2);
      }

      if (history.length === 0) return;

      const project = (s: InputSample) => ({
        px: cx + (Math.max(-maxG, Math.min(maxG, s.lateralG)) / maxG) * radius,
        py:
          cy +
          (Math.max(-maxG, Math.min(maxG, s.longitudinalG)) / maxG) * radius,
      });

      ctx.strokeStyle = "rgba(57, 135, 229, 0.35)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      history.forEach((s, i) => {
        const { px, py } = project(s);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();

      const { px, py } = project(history[history.length - 1]);
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fillStyle = "#3987e5";
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "#ffffff";
      ctx.stroke();
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [historyRef]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <p className="text-xs tracking-wide text-ink-muted uppercase">G-force</p>
      <div className="relative mt-2 min-h-0 flex-1">
        <div className="absolute" style={{ inset: RING_INSET_PX }}>
          {children}
        </div>
        <canvas ref={canvasRef} className="absolute inset-0 size-full" />
      </div>
    </div>
  );
};
