# Review: show-input-and-assists

Snapshot: d240f6d4d723dd67a7d4e1d21627c890c951f71f

1. [minor] bridge/src/cfg/cfgFolder.ts:29 — `reg query` output is decoded as UTF-8, but reg.exe likely writes to a pipe in the console's OEM code page; a literal Documents path with a non-ASCII character (a OneDrive redirect under a user name like `José`) decodes to a broken, non-null path, so the `~/Documents` fallback never runs and `input`/`aids` are always `null`. `%USERPROFILE%\…` values are unaffected (the expansion comes from `process.env`). · open
   Fix: take the registry value only when `fs.existsSync(documents)`, otherwise fall back to `~/Documents`; or resolve the folder already decoded via `[Environment]::GetFolderPath('MyDocuments')` through PowerShell, which also drops `expandEnv`.
