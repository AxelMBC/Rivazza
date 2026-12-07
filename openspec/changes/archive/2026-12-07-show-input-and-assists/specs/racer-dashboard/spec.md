## ADDED Requirements

### Requirement: The header names the game
The session header SHALL name Assetto Corsa, in plain text, on a small line above the track title, in every state: before a session, during one, and in demo builds. While no session is active the title beneath it SHALL read "Telemetry", so the game's name is not repeated. The game SHALL be named in text only, with no logo or game artwork.

#### Scenario: Live session
- **WHEN** a session is active on Imola
- **THEN** "Assetto Corsa" appears on the line above the "Imola" title

#### Scenario: Before a session
- **WHEN** the dashboard is waiting for the game or the bridge
- **THEN** the header reads "Assetto Corsa" above "Telemetry"
