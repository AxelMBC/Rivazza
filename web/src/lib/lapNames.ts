export type LapNames = {
  full: (lap: number) => string;
  short: (lap: number) => string;
};

export const LIVE_LAP_NAMES: LapNames = {
  full: (lap) => `Lap ${lap}`,
  short: (lap) => `L${lap}`,
};
