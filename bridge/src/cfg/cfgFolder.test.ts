import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { documentsFromRegQuery } from "./cfgFolder.js";

const regOutput = (type: string, value: string): string =>
  [
    "",
    "HKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\User Shell Folders",
    `    Personal    ${type}    ${value}`,
    "",
    "",
  ].join("\r\n");

describe("documentsFromRegQuery", () => {
  test("a REG_EXPAND_SZ value is expanded against the environment", () => {
    assert.equal(
      documentsFromRegQuery(
        regOutput("REG_EXPAND_SZ", "%USERPROFILE%\\Documents"),
        { USERPROFILE: "C:\\Users\\me" },
      ),
      "C:\\Users\\me\\Documents",
    );
  });

  test("an already-expanded OneDrive path is read as written", () => {
    assert.equal(
      documentsFromRegQuery(
        regOutput("REG_SZ", "C:\\Users\\me\\OneDrive\\Documents"),
        {},
      ),
      "C:\\Users\\me\\OneDrive\\Documents",
    );
  });

  test("a variable the environment doesn't define is no folder", () => {
    assert.equal(
      documentsFromRegQuery(
        regOutput("REG_EXPAND_SZ", "%USERPROFILE%\\Documents"),
        {},
      ),
      null,
    );
  });

  test("output without a Personal line is no folder", () => {
    assert.equal(
      documentsFromRegQuery(
        "\r\nERROR: The system was unable to find the specified registry key or value.\r\n",
        { USERPROFILE: "C:\\Users\\me" },
      ),
      null,
    );
  });
});
