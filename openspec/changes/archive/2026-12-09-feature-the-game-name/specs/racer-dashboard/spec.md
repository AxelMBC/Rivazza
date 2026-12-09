## MODIFIED Requirements

### Requirement: The header names the game

The session header SHALL carry, centred across its width and as its most prominent text, the line "Telemetry for Assetto Corsa": "Assetto Corsa" set larger and heavier than the track title and in the two tones of the game's own logo ("Assetto" in white, "Corsa" in the logo's red), with "Telemetry for" as a small line above it, so a visitor sees at a glance that the page is a telemetry tool made for that game. It SHALL appear in every state: before a session, during one, and in demo builds. The track title, with its layout config and the car · driver line, SHALL appear beside it only while a session is active; before a session the game line stands alone, with no placeholder title. The game SHALL be named in text only, with no logo or game artwork.

#### Scenario: Live session

- **WHEN** a session is active on Imola at 1920×1080
- **THEN** "Telemetry for Assetto Corsa" is centred in the header, larger than the "Imola" title on its left, with "Corsa" in red

#### Scenario: Before a session

- **WHEN** the dashboard is waiting for the game or the bridge
- **THEN** the header shows "Telemetry for Assetto Corsa" centred, and no track title
