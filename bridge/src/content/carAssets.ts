import fs from "node:fs";
import path from "node:path";

import { AC_PATH } from "./acPath.js";

// Below this the curve is a placeholder (mods ship `[[0, 0]]`), not an engine's rev range.
const MIN_CURVE_RPM = 1000;

const readUiCar = (carName: string): string | null => {
  try {
    return fs.readFileSync(
      path.join(AC_PATH, "content", "cars", carName, "ui", "ui_car.json"),
      "utf8",
    );
  } catch {
    return null;
  }
};

export const topSpeedFromUiCar = (text: string): number | null => {
  const field = text.match(/"topspeed"\s*:\s*"([^"]*)"/i);
  if (!field) return null;
  const digits = field[1].match(/\d+/);
  if (!digits) return null;
  const kmh = Number(digits[0]);
  return kmh > 0 ? kmh : null;
};

export const maxRpmFromUiCar = (text: string): number | null => {
  const start = text.search(/"powerCurve"\s*:\s*\[/i);
  if (start < 0) return null;
  const curve = text.slice(start);
  const end = curve.search(/\]\s*\]/);
  if (end < 0) return null;
  const points = curve
    .slice(0, end + 1)
    .matchAll(/\[\s*"?(\d+(?:\.\d+)?)"?\s*,\s*"?-?\d+(?:\.\d+)?"?\s*\]/g);
  let maxRpm = 0;
  for (const [, rpm] of points) maxRpm = Math.max(maxRpm, Number(rpm));
  return maxRpm >= MIN_CURVE_RPM ? maxRpm : null;
};

export const resolveCarTopSpeed = (carName: string): number | null => {
  const text = readUiCar(carName);
  return text === null ? null : topSpeedFromUiCar(text);
};

export const resolveCarMaxRpm = (carName: string): number | null => {
  const text = readUiCar(carName);
  return text === null ? null : maxRpmFromUiCar(text);
};
