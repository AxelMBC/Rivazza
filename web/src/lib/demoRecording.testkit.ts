import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

import type { BridgeMessage } from "@rivazza/protocol";

type Recording = { t: number; msg: BridgeMessage }[];

const readBeside = (relativePath: string): Buffer =>
  readFileSync(new URL(relativePath, import.meta.url));

const parseRecording = (json: Buffer): Recording =>
  JSON.parse(json.toString("utf8")) as Recording;

export const loadDemoRecording = (): Recording =>
  parseRecording(readBeside("../../public/demo/imola.json"));

// Gzipped so Tailwind's scanner, which reads every .json under web/, skips it.
export const loadRecordedLaps = (): Recording =>
  parseRecording(gunzipSync(readBeside("./imolaLaps.fixture.json.gz")));
