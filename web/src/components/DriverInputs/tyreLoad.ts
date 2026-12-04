const EVEN_SHARES: readonly number[] = [0.25, 0.25, 0.25, 0.25];
const OPACITY_PER_SHARE = 2;
export const LOAD_OPACITY_FLOOR = 0.12;

export const tyreLoadShares = (wheelLoad: readonly number[]): number[] => {
  const total = wheelLoad.reduce((sum, load) => sum + load, 0);
  if (!(total > 0)) return [...EVEN_SHARES];
  return wheelLoad.map((load) => load / total);
};

export const tyreLoadOpacity = (share: number): number =>
  Math.min(1, Math.max(LOAD_OPACITY_FLOOR, share * OPACITY_PER_SHARE));
