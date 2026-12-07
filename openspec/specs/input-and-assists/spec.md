# input-and-assists

## Purpose

Say how the laps were driven. At each session start the bridge reads the player's input method and driving aids from AC's own config folder on the same PC and carries them, as raw settings, on the session message; the session header names the device and the assist level (AC's Gamer, Racer or Pro preset, else Custom), with every aid's setting on hover. The fields describe the settings the session launched with, not aids changed mid-session or enforced by a server.

## Requirements

### Requirement: Bridge locates the player's AC config folder
The bridge SHALL read the player's AC configuration from the `Assetto Corsa\cfg` folder inside the Windows user's Documents known folder, as the registry's `User Shell Folders` value `Personal` names it (environment variables in the value expanded), falling back to `Documents` under the user's home folder when that value can't be read. The folder SHALL be read only when the game runs on the bridge's own PC (`AC_HOST` is a loopback address); for any other host the config describes a different machine, and both session fields SHALL be `null`.

#### Scenario: Documents redirected to OneDrive
- **WHEN** the registry names `C:\Users\me\OneDrive\Documents` as the Documents folder
- **THEN** the bridge reads `C:\Users\me\OneDrive\Documents\Assetto Corsa\cfg\controls.ini` and `assists.ini`

#### Scenario: Value written with an environment variable
- **WHEN** the registry value is `%USERPROFILE%\Documents`
- **THEN** the bridge expands it against its environment before reading

#### Scenario: Game on another PC
- **WHEN** `AC_HOST` names another machine
- **THEN** the session message reports `input: null` and `aids: null` and no config file is read

### Requirement: Bridge resolves the player's input method
At each session start the bridge SHALL resolve the input method from `controls.ini`'s `[HEADER]` `INPUT_METHOD`: `WHEEL` is `wheel`, `X360` is `gamepad`, and `KEYBOARD` is `keyboard`, or `mouse` when that file's `[KEYBOARD]` section sets `MOUSE_STEER=1`. The result SHALL be reported on the session message as `input`, or `null` when the file is missing or the value is absent or unrecognised. `input` is optional and additive: a session from a bridge or recording that predates it carries no `input`, which readers SHALL treat as `null`, and it needs no protocol version bump.

#### Scenario: Wheel
- **WHEN** a session starts and `controls.ini` has `INPUT_METHOD=WHEEL`
- **THEN** the session message reports `input: "wheel"`

#### Scenario: Gamepad
- **WHEN** `INPUT_METHOD=X360`
- **THEN** the session message reports `input: "gamepad"`

#### Scenario: Mouse steering
- **WHEN** `INPUT_METHOD=KEYBOARD` and `[KEYBOARD]` has `MOUSE_STEER=1`
- **THEN** the session message reports `input: "mouse"`

#### Scenario: No controls file
- **WHEN** `controls.ini` does not exist
- **THEN** the session message reports `input: null` and no error is thrown

### Requirement: Bridge resolves the driving aids
At each session start the bridge SHALL resolve the driving aids from `assists.ini`'s `[ASSISTS]` section: `IDEAL_LINE`, `AUTO_SHIFTER`, `AUTO_CLUTCH` and `AUTO_BLIP` as on/off, `STABILITY_CONTROL` as a 0–100 percentage, and `ABS` and `TRACTION_CONTROL` as `off` (0), `factory` (1, the car's own electronics) or `on` (2). Text after a `;` on a line SHALL be ignored. The result SHALL be reported on the session message as `aids`, or `null` when the file is missing or any of the seven keys is absent or out of range. The file's other keys (damage, fuel rate, tyre wear, tyre blankets, slipstream) SHALL NOT be sent. `aids` is optional and additive: a session from a bridge or recording that predates it carries no `aids`, which readers SHALL treat as `null`, and it needs no protocol version bump.

#### Scenario: Gamer preset
- **WHEN** a session starts with AC's `gamer.ini` values in `assists.ini`, including `STABILITY_CONTROL=100 ; 0-100 % of stability control`
- **THEN** `aids` reports ideal line, auto shifter, auto clutch and auto blip on, stability 100, ABS `on` and TC `on`

#### Scenario: Factory electronics
- **WHEN** `assists.ini` has `ABS=1` and `TRACTION_CONTROL=1`
- **THEN** `aids` reports ABS `factory` and TC `factory`

#### Scenario: Incomplete file
- **WHEN** `assists.ini` lacks `AUTO_CLUTCH`
- **THEN** the session message reports `aids: null`

### Requirement: The session header names the input device and assist level
When the session carries `input`, the session header SHALL show it as a tag after the car · driver text, labelled Wheel, Gamepad, Keyboard or Mouse. When the session carries `aids`, the header SHALL show the assist level as a second tag: Gamer, Racer or Pro when all seven driving aids equal that AC preset's template (`cfg/templates/gamer.ini`, `racer.ini`, `pro.ini` in the AC install), otherwise Custom. Hovering the level tag SHALL reveal every aid's setting, with no click needed. A field that is `null` or absent SHALL render no tag, leaving the car · driver text as it was. The tags SHALL never truncate: a long car or driver name truncates first.

#### Scenario: Demo replay
- **WHEN** the demo recording replays a session with `input: "wheel"` and the Gamer preset's aids
- **THEN** the header shows `Wheel` and `Gamer` after car · driver

#### Scenario: Pro keeps factory electronics
- **WHEN** a session's ideal line, auto shifter, auto clutch and auto blip are off, stability is 0, and ABS and TC are `factory`
- **THEN** the level tag reads `Pro`

#### Scenario: One aid off the template
- **WHEN** a session's aids match the Pro template except auto blip on
- **THEN** the level tag reads `Custom`, and hovering it lists auto blip as on

#### Scenario: Older bridge or recording
- **WHEN** the session message carries neither `input` nor `aids`
- **THEN** no tag renders and the car · driver line reads as before
