export type SectorSource = "current" | "previous";

export type SectorCell = { deltaMs: number; source: SectorSource };

export type SectorReadout = SectorCell & { index: number };

type SectorTimes = readonly (number | null)[];

const deltaOf = (
  times: SectorTimes | null,
  reference: SectorTimes,
  i: number,
): number | null => {
  const t = times?.[i] ?? null;
  const ref = reference[i];
  return t === null || ref === null ? null : t - ref;
};

const lastReadout = (
  cells: readonly (SectorCell | null)[],
  source: SectorSource,
): SectorReadout | null => {
  for (let i = cells.length - 1; i >= 0; i--) {
    const cell = cells[i];
    if (cell?.source === source) return { ...cell, index: i };
  }
  return null;
};

export const sectorDeltas = ({
  bounds,
  current,
  previous,
  reference,
  pos,
}: {
  bounds: readonly number[];
  current: SectorTimes;
  previous: SectorTimes | null;
  reference: SectorTimes | null;
  pos: number | null;
}): { cells: (SectorCell | null)[]; readout: SectorReadout | null } => {
  const count = bounds.length - 1;
  if (reference === null)
    return { cells: Array.from({ length: count }, () => null), readout: null };

  const previousCells = Array.from(
    { length: count },
    (_, i): SectorCell | null => {
      const deltaMs = deltaOf(previous, reference, i);
      return deltaMs === null ? null : { deltaMs, source: "previous" };
    },
  );
  const isBehindCar = (i: number) => pos !== null && bounds[i + 1] <= pos;
  const cells = previousCells.map((previousCell, i): SectorCell | null => {
    const deltaMs = isBehindCar(i) ? deltaOf(current, reference, i) : null;
    return deltaMs === null ? previousCell : { deltaMs, source: "current" };
  });

  return {
    cells,
    readout:
      lastReadout(cells, "current") ?? lastReadout(previousCells, "previous"),
  };
};
