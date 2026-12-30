## ADDED Requirements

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
