import type { DrivingAids } from "@rivazza/protocol";

type AssistLevel = "Gamer" | "Racer" | "Pro" | "Custom";

// The driving-aid values of AC's own presets, cfg/templates/{gamer,racer,pro}.ini in the game install.
export const GAMER_AIDS: DrivingAids = {
  idealLine: true,
  autoShifter: true,
  autoClutch: true,
  autoBlip: true,
  stabilityPct: 100,
  abs: "on",
  tc: "on",
};

export const RACER_AIDS: DrivingAids = {
  idealLine: false,
  autoShifter: false,
  autoClutch: true,
  autoBlip: true,
  stabilityPct: 50,
  abs: "on",
  tc: "factory",
};

export const PRO_AIDS: DrivingAids = {
  idealLine: false,
  autoShifter: false,
  autoClutch: false,
  autoBlip: false,
  stabilityPct: 0,
  abs: "factory",
  tc: "factory",
};

const PRESETS: readonly (readonly [AssistLevel, DrivingAids])[] = [
  ["Gamer", GAMER_AIDS],
  ["Racer", RACER_AIDS],
  ["Pro", PRO_AIDS],
];

const AID_KEYS = [
  "idealLine",
  "autoShifter",
  "autoClutch",
  "autoBlip",
  "stabilityPct",
  "abs",
  "tc",
] as const satisfies readonly (keyof DrivingAids)[];

const sameAids = (a: DrivingAids, b: DrivingAids): boolean =>
  AID_KEYS.every((key) => a[key] === b[key]);

export const assistLevel = (aids: DrivingAids): AssistLevel =>
  PRESETS.find(([, template]) => sameAids(aids, template))?.[0] ?? "Custom";

const onOff = (isOn: boolean): string => (isOn ? "on" : "off");

export const aidLines = (aids: DrivingAids): string[] => [
  `Ideal line: ${onOff(aids.idealLine)}`,
  `Auto shifter: ${onOff(aids.autoShifter)}`,
  `Auto clutch: ${onOff(aids.autoClutch)}`,
  `Auto blip: ${onOff(aids.autoBlip)}`,
  `Stability control: ${aids.stabilityPct}%`,
  `ABS: ${aids.abs}`,
  `Traction control: ${aids.tc}`,
];
