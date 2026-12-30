## ADDED Requirements

### Requirement: Cards keep the car's class and tags
Each card SHALL keep the class and tags of its car as reported by the last session that saved a lap in it and had them, so that the history can tell categories apart without the bridge. A session that reports none SHALL NOT erase the ones a card already has. They SHALL NOT take part in deciding which card a lap belongs to. Cards saved before this data existed SHALL stay readable, with all their laps and traces.

#### Scenario: Reviewing without the bridge
- **WHEN** laps were saved with a Ferrari SF-25 and the history is opened later with the bridge stopped
- **THEN** the card still holds that car's class and tags

#### Scenario: Card started before the update
- **WHEN** a card was saved without class and tags and a lap with the same combination finishes later that day
- **THEN** the lap is added to the same card, which now holds the class and tags

#### Scenario: Class and tags not available
- **WHEN** a lap is added to a card that has class and tags during a session that reports none
- **THEN** the card keeps the ones it had

#### Scenario: Updating the dashboard
- **WHEN** the dashboard is updated to this version with laps already saved
- **THEN** every saved lap is still listed and every ranked one still opens on the map
