import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { parseAssistsIni } from "./assistsIni.js";

const lines = (...rows: string[]): string => rows.join("\r\n");

const GAMER_INI = lines(
  "[ASSISTS]",
  "IDEAL_LINE=1",
  "AUTO_BLIP=1",
  "STABILITY_CONTROL=100\t\t\t; 0-100 % of stability control",
  "AUTO_BRAKE=0",
  "AUTO_SHIFTER=1",
  "ABS=2",
  "TRACTION_CONTROL=2",
  "AUTO_CLUTCH=1",
  "VISUALDAMAGE=0",
  "DAMAGE=0",
  "FUEL_RATE=0",
  "TYRE_WEAR=1",
  "TYRE_BLANKETS=1",
  "SLIPSTREAM=1",
);

const RACER_INI = lines(
  "[ASSISTS]",
  "IDEAL_LINE=0",
  "AUTO_BLIP=1",
  "STABILITY_CONTROL=50\t\t\t; 0-100 % of stability control",
  "AUTO_BRAKE=0",
  "AUTO_SHIFTER=0",
  "ABS=2",
  "TRACTION_CONTROL=1",
  "AUTO_CLUTCH=1",
  "VISUALDAMAGE=20",
  "DAMAGE=20",
  "FUEL_RATE=0",
  "TYRE_WEAR=1",
  "TYRE_BLANKETS=1",
  "SLIPSTREAM=1",
);

const PRO_INI = lines(
  "[ASSISTS]",
  "IDEAL_LINE=0",
  "AUTO_BLIP=0",
  "STABILITY_CONTROL=0\t\t\t; 0-100 % of stability control",
  "AUTO_BRAKE=0",
  "AUTO_SHIFTER=0",
  "ABS=1",
  "TRACTION_CONTROL=1",
  "AUTO_CLUTCH=0",
  "VISUALDAMAGE=100",
  "DAMAGE=100",
  "FUEL_RATE=1",
  "TYRE_WEAR=1",
  "TYRE_BLANKETS=0",
  "SLIPSTREAM=1",
);

describe("parseAssistsIni", () => {
  test("AC's gamer.ini is every aid on, stability 100, ABS and TC forced on", () => {
    assert.deepEqual(parseAssistsIni(GAMER_INI), {
      idealLine: true,
      autoShifter: true,
      autoClutch: true,
      autoBlip: true,
      stabilityPct: 100,
      abs: "on",
      tc: "on",
    });
  });

  test("AC's racer.ini keeps the clutch and blip, forces ABS, leaves TC to the car", () => {
    assert.deepEqual(parseAssistsIni(RACER_INI), {
      idealLine: false,
      autoShifter: false,
      autoClutch: true,
      autoBlip: true,
      stabilityPct: 50,
      abs: "on",
      tc: "factory",
    });
  });

  test("AC's pro.ini is every aid off with the car's own ABS and TC", () => {
    assert.deepEqual(parseAssistsIni(PRO_INI), {
      idealLine: false,
      autoShifter: false,
      autoClutch: false,
      autoBlip: false,
      stabilityPct: 0,
      abs: "factory",
      tc: "factory",
    });
  });

  test("a file missing AUTO_CLUTCH is no aids", () => {
    assert.equal(
      parseAssistsIni(PRO_INI.replace("AUTO_CLUTCH=0\r\n", "")),
      null,
    );
  });

  test("an ABS mode AC doesn't define is no aids", () => {
    assert.equal(parseAssistsIni(PRO_INI.replace("ABS=1", "ABS=3")), null);
  });

  test("a stability above 100% is no aids", () => {
    assert.equal(
      parseAssistsIni(
        PRO_INI.replace("STABILITY_CONTROL=0", "STABILITY_CONTROL=150"),
      ),
      null,
    );
  });
});
