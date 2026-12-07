import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { AC_HOST, isLoopback } from "../acHost.js";

// "User Shell Folders" holds the live known-folder paths; "Shell Folders" is a legacy copy Microsoft says not to read.
const SHELL_FOLDERS_KEY =
  "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\User Shell Folders";

type Env = Readonly<Record<string, string | undefined>>;

const expandEnv = (value: string, env: Env): string =>
  value.replace(/%([^%]+)%/g, (token, name: string) => env[name] ?? token);

export const documentsFromRegQuery = (
  output: string,
  env: Env,
): string | null => {
  const line = output.match(/^\s*Personal\s+REG_(?:EXPAND_)?SZ\s+(.+?)\s*$/m);
  if (!line) return null;
  const expanded = expandEnv(line[1], env);
  return /%[^%]+%/.test(expanded) ? null : expanded;
};

const readDocumentsFromRegistry = (): string | null => {
  try {
    const output = execFileSync(
      "reg",
      ["query", SHELL_FOLDERS_KEY, "/v", "Personal"],
      {
        encoding: "utf8",
        windowsHide: true,
        stdio: ["ignore", "pipe", "ignore"],
      },
    );
    return documentsFromRegQuery(output, process.env);
  } catch {
    return null;
  }
};

const resolveCfgFolder = (): string | null => {
  if (!isLoopback(AC_HOST)) return null;
  const documents =
    readDocumentsFromRegistry() ?? path.join(os.homedir(), "Documents");
  return path.join(documents, "Assetto Corsa", "cfg");
};

const CFG_FOLDER = resolveCfgFolder();
if (CFG_FOLDER === null) {
  console.log("[cfg] player config off: AC_HOST is another PC");
} else {
  console.log(`[cfg] reading player config from ${CFG_FOLDER}`);
}

export const readCfgFile = (name: string): string | null => {
  if (CFG_FOLDER === null) return null;
  try {
    return fs.readFileSync(path.join(CFG_FOLDER, name), "utf8");
  } catch {
    return null;
  }
};
