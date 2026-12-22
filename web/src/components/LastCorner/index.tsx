import type { SessionInfo, TelemetryFrame } from "@rivazza/protocol";

import type { LapRecording } from "../../hooks/useLapRecordings";
import { deltaTextClass, formatDelta, formatSignedInt } from "../../lib/format";
import {
  sectorIndexAt,
  sectorLabel,
  type SectorDivision,
} from "../../lib/sectorDivision";

import {
  releaseVerdict,
  TRAILED_FROM_MS,
  type ReleaseVerdict,
} from "./gradeCorner";
import { useLastCorner } from "./useLastCorner";

const LONG_COAST_MS = 300;

const VERDICT: Record<
  ReleaseVerdict,
  { label: string; textClass: string; barClass: string }
> = {
  "before-turn-in": {
    label: "Before turn-in",
    textClass: "text-ink-secondary",
    barClass: "bg-ink-muted",
  },
  abrupt: {
    label: "Abrupt",
    textClass: "text-warning",
    barClass: "bg-warning",
  },
  short: {
    label: "Short",
    textClass: "text-ink-secondary",
    barClass: "bg-ink-muted",
  },
  trailed: { label: "Trailed", textClass: "text-good", barClass: "bg-good" },
};

const formatSeconds = (ms: number): string => `${(ms / 1000).toFixed(2)} s`;

const Stat = ({
  label,
  value,
  detail = "",
  valueClass = "",
}: {
  label: string;
  value: string;
  detail?: string;
  valueClass?: string;
}) => (
  <p className="text-sm/4 whitespace-nowrap">
    <span className="mr-1 text-xs text-ink-muted">{label}</span>
    <span
      className={`font-semibold tabular-nums ${valueClass || "text-ink-secondary"}`}
    >
      {value}
      {detail && <span className="ml-1 text-xs font-normal">{detail}</span>}
    </span>
  </p>
);

export const LastCorner = ({
  subscribeFrame,
  session,
  reference,
  currentRef,
  division,
  className = "",
}: {
  subscribeFrame: (cb: (frame: TelemetryFrame) => void) => () => void;
  session: SessionInfo | null;
  reference: LapRecording | null;
  currentRef: React.RefObject<LapRecording>;
  division: SectorDivision;
  className?: string;
}) => {
  const corner = useLastCorner(subscribeFrame, session, reference, currentRef);
  const verdict = corner && VERDICT[releaseVerdict(corner)];
  const timeDeltaMs = corner?.timeDeltaMs ?? null;
  const brakePointM = corner?.brakePointM ?? null;
  const minSpeedDeltaKmh = corner?.minSpeedDeltaKmh ?? null;
  const isLongCoast = corner !== null && corner.coastMs >= LONG_COAST_MS;
  const releaseShare = Math.min(1, (corner?.releaseMs ?? 0) / TRAILED_FROM_MS);

  return (
    <section
      className={`rounded-lg border border-edge bg-surface px-4 py-2 ${className}`}
    >
      <div className="flex items-baseline gap-2 text-sm">
        <h2 className="shrink-0 text-xs tracking-wide text-ink-muted uppercase">
          Last corner
        </h2>
        <p
          className={`min-w-0 flex-1 truncate ${corner ? "font-semibold" : "text-ink-muted"}`}
        >
          {corner
            ? sectorLabel(division, sectorIndexAt(division, corner.minSpeedPos))
            : "None graded yet"}
        </p>
        <p
          className={`font-semibold tabular-nums ${deltaTextClass(timeDeltaMs)}`}
        >
          {timeDeltaMs === null ? "--.--" : formatDelta(timeDeltaMs)}
        </p>
      </div>

      <div className="mt-1 flex items-center gap-2 text-sm/4">
        <p className="text-xs text-ink-muted">Release</p>
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-hairline">
          <div
            className={`h-full ${verdict?.barClass ?? ""}`}
            style={{ width: `${releaseShare * 100}%` }}
          />
        </div>
        <p
          className={`w-40 text-right font-semibold whitespace-nowrap tabular-nums ${verdict?.textClass ?? "text-ink-muted"}`}
        >
          {corner && verdict
            ? `${verdict.label} ${formatSeconds(corner.releaseMs)}`
            : "–"}
        </p>
      </div>

      <div className="mt-1 flex justify-between gap-2">
        <Stat
          label="Brake"
          value={
            brakePointM === null
              ? corner
                ? "no ref"
                : "–"
              : `${formatSignedInt(brakePointM)} m`
          }
          valueClass={brakePointM === null ? "text-ink-muted" : ""}
        />
        <Stat
          label="Min"
          value={corner ? String(Math.round(corner.minSpeedKmh)) : "–"}
          detail={
            corner
              ? `${minSpeedDeltaKmh === null ? "–" : formatSignedInt(minSpeedDeltaKmh)} km/h`
              : ""
          }
        />
        <Stat
          label="Coast"
          value={corner ? formatSeconds(corner.coastMs) : "–"}
          detail={isLongCoast ? "long" : ""}
          valueClass={isLongCoast ? "text-warning" : ""}
        />
      </div>
    </section>
  );
};
