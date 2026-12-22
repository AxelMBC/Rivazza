import { formatLapTime } from "../../lib/format";

type Props = { timeMs: number | null };

export const GhostKey = ({ timeMs }: Props) => (
  <span className="flex items-center gap-1">
    <span className="inline-block size-2 rounded-full border-2 border-best" />
    Ghost
    <span className="text-ink-secondary tabular-nums">
      {formatLapTime(timeMs)}
    </span>
  </span>
);
