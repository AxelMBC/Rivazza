# car-spec-resolution

## Purpose

Resolves per-car specification data (such as top speed) from the AC install's car
content so the dashboard can scale its displays to the current car.

## Requirements

### Requirement: Bridge resolves the current car's top speed
At session handshake the bridge SHALL attempt to resolve the current car's advertised top speed (in km/h) from `content/cars/<carName>/ui/ui_car.json` under the resolved AC install, where `<carName>` is the car identifier from the handshake. The resolved value SHALL be reported on the session message as `topSpeedKmh` (a positive integer number of km/h, or `null` when unavailable). Resolution SHALL run once per session and its result SHALL remain fixed for the life of that session.

#### Scenario: Car with a numeric top speed
- **WHEN** a session starts on a car whose `ui_car.json` has `specs.topspeed` of `"211km/h"`
- **THEN** the session message reports `topSpeedKmh: 211`

#### Scenario: Car whose folder or file is missing
- **WHEN** the car's `ui_car.json` does not exist under the resolved AC install
- **THEN** the session message reports `topSpeedKmh: null` and no error is thrown

### Requirement: Tolerant parsing of ui_car.json and the top speed value
The bridge SHALL extract the top speed without relying on a strict JSON parse, because `ui_car.json` files frequently contain raw control characters that break `JSON.parse`. The `topspeed` value is free text; the bridge SHALL extract the first numeric run as the top speed and SHALL treat placeholder or non-numeric values (e.g. `"--km/h"`, `"---"`, an empty string, or a missing key) as unavailable (`null`). Extraction SHALL tolerate surrounding text and a trailing `+` (e.g. `"322+km/h"` yields `322`).

#### Scenario: Placeholder top speed
- **WHEN** `specs.topspeed` is `"--km/h"`
- **THEN** the resolved top speed is `null`

#### Scenario: Top speed with a plus suffix
- **WHEN** `specs.topspeed` is `"322+km/h"`
- **THEN** the resolved top speed is `322`

#### Scenario: File contains control characters that break strict JSON parsing
- **WHEN** the `ui_car.json` contains raw control characters elsewhere in the document but a well-formed `specs.topspeed` of `"211km/h"`
- **THEN** the resolver still extracts `211` rather than failing on the malformed document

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

### Requirement: Bridge reports the current car's class and tags
At session handshake the bridge SHALL attempt to read the current car's `class` and `tags` from the same `content/cars/<carName>/ui/ui_car.json` it reads the top speed from, and SHALL report them on the session message as `carTraits`, an object with the class as a string (or `null` when it is missing or empty) and the tags as a list of strings (empty when there are none). Both SHALL be sent as the file writes them, without interpreting them: which category they mean is the reader's decision. `carTraits` SHALL be `null` when the file is missing or has neither a class nor any tag. Parsing SHALL be as tolerant as the top speed's: no strict JSON parse, since these files often contain raw control characters. Resolution SHALL run once per session. `carTraits` is an optional, additive field: a session from a bridge or recording that predates it carries no `carTraits`, which readers SHALL treat as `null`, and adding it needs no protocol version bump.

#### Scenario: Car with a class and tags
- **WHEN** a session starts on a car whose `ui_car.json` has `"class": "race"` and `"tags": ["#GTE-GT3", "rwd", "gt3"]`
- **THEN** the session message reports `carTraits` with the class `race` and those three tags, in that spelling

#### Scenario: Class without tags
- **WHEN** the car's `ui_car.json` has `"class": "street"` and no `tags`
- **THEN** the session message reports the class `street` and an empty list of tags

#### Scenario: File contains control characters
- **WHEN** the `ui_car.json` contains raw control characters in its description but a well-formed class and tags
- **THEN** both are still reported

#### Scenario: Missing file
- **WHEN** the car's `ui_car.json` does not exist under the resolved AC install
- **THEN** the session message reports `carTraits: null` and no error is thrown
