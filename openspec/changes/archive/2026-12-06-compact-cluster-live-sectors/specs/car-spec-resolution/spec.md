## ADDED Requirements

### Requirement: Bridge resolves the current car's rev range
At session handshake the bridge SHALL attempt to resolve the top of the current car's rev range from the `powerCurve` of the same `content/cars/<carName>/ui/ui_car.json` it reads the top speed from: the highest rpm among the curve's points, whether those are written as numbers or as strings. The value SHALL be reported on the session message as `maxRpm`, or `null` when the file, the curve or a usable value is missing. A curve whose highest rpm is below 1,000 is a placeholder (some mod cars ship `[[0, 0]]`) and SHALL be reported as `null`. Parsing SHALL be as tolerant as the top speed's: no strict JSON parse, since these files often contain raw control characters. Resolution SHALL run once per session. `maxRpm` is an optional, additive field: a session from a bridge or recording that predates it carries no `maxRpm`, which readers SHALL treat as `null`, and adding it needs no protocol version bump.

#### Scenario: Stock street car
- **WHEN** a session starts on a car whose `ui_car.json` power curve runs from `["500", "6"]` to `["7000", "134"]`
- **THEN** the session message reports `maxRpm: 7000`

#### Scenario: Mod car with a placeholder curve
- **WHEN** the car's `ui_car.json` has `"powerCurve": [[0, 0]]`
- **THEN** the session message reports `maxRpm: null` and no error is thrown

#### Scenario: Missing file
- **WHEN** the car's `ui_car.json` does not exist under the resolved AC install
- **THEN** the session message reports `maxRpm: null` and no error is thrown
