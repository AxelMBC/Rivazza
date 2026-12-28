import type { LapRecord } from "../../hooks/useLapHistory";
import type { LapRecording } from "../../hooks/useLapRecordings";
import { LIVE_LAP_NAMES, type LapNames } from "../../lib/lapNames";
import { lapStatusTag } from "../../lib/lapStatus";

type Props = {
  selected: LapRecording;
  reference: LapRecording | null;
  laps: readonly LapRecord[];
  lapNames?: LapNames;
};

export const TraceHeading = ({
  selected,
  reference,
  laps,
  lapNames = LIVE_LAP_NAMES,
}: Props) => {
  const tag = lapStatusTag(laps.find((l) => l.lap === selected.lap)?.status);
  return (
    <>
      <span className={tag?.toneClass ?? ""}>
        {lapNames.full(selected.lap)}
        {tag && ` (${tag.text})`}
      </span>
      {reference && reference !== selected && (
        <> vs {lapNames.full(reference.lap)} (ref)</>
      )}
    </>
  );
};
