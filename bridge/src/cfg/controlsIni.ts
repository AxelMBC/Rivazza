import type { InputDevice } from "@rivazza/protocol";

import { readCfgFile } from "./cfgFolder.js";
import { parseIni } from "./ini.js";

export const parseControlsIni = (text: string): InputDevice | null => {
  const ini = parseIni(text);
  switch (ini.get("HEADER")?.get("INPUT_METHOD")) {
    case "WHEEL":
      return "wheel";
    case "X360":
      return "gamepad";
    case "KEYBOARD":
      return ini.get("KEYBOARD")?.get("MOUSE_STEER") === "1"
        ? "mouse"
        : "keyboard";
    default:
      return null;
  }
};

export const readInputDevice = (): InputDevice | null => {
  const text = readCfgFile("controls.ini");
  return text === null ? null : parseControlsIni(text);
};
