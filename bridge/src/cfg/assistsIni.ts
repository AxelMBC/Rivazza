import type { AidSetting, DrivingAids } from "@rivazza/protocol";

import { readCfgFile } from "./cfgFolder.js";
import { parseIni } from "./ini.js";

const readSwitch = (value: string | undefined): boolean | null =>
  value === "1" ? true : value === "0" ? false : null;

const readPercent = (value: string | undefined): number | null => {
  if (value === undefined || !/^\d+(?:\.\d+)?$/.test(value)) return null;
  const pct = Number(value);
  return pct <= 100 ? pct : null;
};

const readAidSetting = (value: string | undefined): AidSetting | null => {
  switch (value) {
    case "0":
      return "off";
    case "1":
      return "factory";
    case "2":
      return "on";
    default:
      return null;
  }
};

export const parseAssistsIni = (text: string): DrivingAids | null => {
  const assists = parseIni(text).get("ASSISTS");
  if (!assists) return null;
  const idealLine = readSwitch(assists.get("IDEAL_LINE"));
  const autoShifter = readSwitch(assists.get("AUTO_SHIFTER"));
  const autoClutch = readSwitch(assists.get("AUTO_CLUTCH"));
  const autoBlip = readSwitch(assists.get("AUTO_BLIP"));
  const stabilityPct = readPercent(assists.get("STABILITY_CONTROL"));
  const abs = readAidSetting(assists.get("ABS"));
  const tc = readAidSetting(assists.get("TRACTION_CONTROL"));
  if (
    idealLine === null ||
    autoShifter === null ||
    autoClutch === null ||
    autoBlip === null ||
    stabilityPct === null ||
    abs === null ||
    tc === null
  ) {
    return null;
  }
  return {
    idealLine,
    autoShifter,
    autoClutch,
    autoBlip,
    stabilityPct,
    abs,
    tc,
  };
};

export const readDrivingAids = (): DrivingAids | null => {
  const text = readCfgFile("assists.ini");
  return text === null ? null : parseAssistsIni(text);
};
