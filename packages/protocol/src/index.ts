// Bump when a change to `BridgeMessage` would be misread by a peer built before it: a removed, renamed or
// retyped field, or a new message variant. A purely additive optional field older peers can ignore needs no bump.
export const PROTOCOL_VERSION = 1;

export type SessionInfo = {
  track: string;
  trackConfig: string;
  car: string;
  driver: string;
  meta: MapMeta | null;
  edges: TrackEdges | null;
  topSpeedKmh: number | null;
  // Absent on a session from a bridge or recording that predates the field; read it as `null`.
  sections?: TrackSection[] | null;
  // Absent on a session from a bridge or recording that predates the field; read it as `null`.
  lanes?: TrafficLane[] | null;
  // The top rpm of the car's ui_car.json power curve. Absent on a session from a bridge or recording that predates
  // the field; read it as `null`.
  maxRpm?: number | null;
  // Absent on a session from a bridge or recording that predates the field; read it as `null`.
  carTraits?: CarTraits | null;
  // Absent on a session from a bridge or recording that predates the field; read it as `null`.
  input?: InputDevice | null;
  // Absent on a session from a bridge or recording that predates the field; read it as `null`.
  aids?: DrivingAids | null;
};

// The class and tags of the car's ui_car.json, as the file writes them.
export type CarTraits = { class: string | null; tags: string[] };

export type InputDevice = "wheel" | "gamepad" | "keyboard" | "mouse";

// AC's ABS and traction-control modes: `factory` is the car's own electronics, `on` forces them onto any car.
export type AidSetting = "off" | "factory" | "on";

export type DrivingAids = {
  idealLine: boolean;
  autoShifter: boolean;
  autoClutch: boolean;
  autoBlip: boolean;
  stabilityPct: number;
  abs: AidSetting;
  tc: AidSetting;
};

// One lane of CSP's traffic lane graph (`data/traffic.json`), as world [x, z] in metres.
export type TrafficLane = [number, number][];

// A named stretch of track from the track's own sections.ini; `in` and `out` are normalized track positions (0-1).
export type TrackSection = {
  name: string;
  in: number;
  out: number;
};

export type TelemetryFrame = {
  speedKmh: number;
  gear: number;
  rpm: number;
  lapTimeMs: number;
  lastLapMs: number;
  bestLapMs: number;
  lapCount: number;
  gas: number;
  brake: number;
  clutch: number;
  steerAngle: number;
  accGFrontal: number;
  accGHorizontal: number;
  accGVertical: number;
  absEnabled: boolean;
  absInAction: boolean;
  tcEnabled: boolean;
  tcInAction: boolean;
  inPit: boolean;
  engineLimiterOn: boolean;
  carSlope: number;
  // Wheel arrays are ordered FL, FR, RL, RR.
  tyreSlip: number[];
  wheelLoad: number[];
  normalizedPos: number;
  x: number;
  y: number;
  z: number;
  // The car's yaw in radians, from the physics shared-memory page; absent wherever that page can't be read.
  heading?: number;
};

// `lapCount` is AC's raw counter; the display convention is that lapCount N is "Lap N+1".
export type CutEvent = {
  lapCount: number;
  lapTimeMs: number;
  x: number;
  z: number;
  speedKmh: number;
  tyresOut: number;
};

export type GameState = "live" | "paused" | "replay";

export type BridgeMessage =
  | { type: "status"; state: "waiting"; protocol: number }
  | { type: "status"; state: "connected"; protocol: number; game?: GameState }
  | ({ type: "session" } & SessionInfo)
  | ({ type: "telemetry" } & TelemetryFrame)
  | ({ type: "cut" } & CutEvent);

export type MapMeta = {
  width: number;
  height: number;
  xOffset: number;
  zOffset: number;
  scaleFactor: number;
};

export type TrackEdges = {
  closed: boolean;
  left: [number, number][];
  right: [number, number][];
  // Normalized track position (0-1) of each vertex, index-aligned with `left` and `right`.
  pos: number[];
};
