import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { parseControlsIni } from "./controlsIni.js";

const controls = (method: string, mouseSteer = "0"): string =>
  [
    "[HEADER]",
    `INPUT_METHOD=${method}`,
    "",
    "[ADVANCED]",
    "COMBINE_WITH_KEYBOARD_CONTROL=0",
    "",
    "[KEYBOARD]",
    "GAS=0x20 ; Space",
    `MOUSE_STEER=${mouseSteer}`,
    "",
  ].join("\r\n");

describe("parseControlsIni", () => {
  test("WHEEL is a wheel", () => {
    assert.equal(parseControlsIni(controls("WHEEL")), "wheel");
  });

  test("X360 is a gamepad", () => {
    assert.equal(parseControlsIni(controls("X360")), "gamepad");
  });

  test("KEYBOARD is a keyboard", () => {
    assert.equal(parseControlsIni(controls("KEYBOARD")), "keyboard");
  });

  test("KEYBOARD with mouse steering is a mouse", () => {
    assert.equal(parseControlsIni(controls("KEYBOARD", "1")), "mouse");
  });

  test("mouse steering under another input method doesn't change it", () => {
    assert.equal(parseControlsIni(controls("WHEEL", "1")), "wheel");
  });

  test("an unknown input method is no device", () => {
    assert.equal(parseControlsIni(controls("JOYSTICK")), null);
  });

  test("a file without a [HEADER] section is no device", () => {
    assert.equal(
      parseControlsIni("[KEYBOARD]\r\nINPUT_METHOD=WHEEL\r\nMOUSE_STEER=0\r\n"),
      null,
    );
  });
});
