## MODIFIED Requirements

### Requirement: Tap and click on the inset navigate immediately where allowed
On a fine-primary-pointer device with a touchscreen, a tap on the visible inset (a touch that ends within the tap slop) SHALL navigate the main view to the tapped point immediately, with the same glide and unchanged zoom. A touch gesture that starts on the inset SHALL NOT pan or pinch the main view. In a demo build, and on the map of a saved lap under review, a mouse click on the inset SHALL navigate immediately with no dwell; hover SHALL still show the ghost rectangle. On the live map of a live build, clicks on the inset SHALL have no effect.

#### Scenario: Tapping the inset
- **WHEN** a touchscreen-laptop user taps a point on the visible inset
- **THEN** the main view glides to centre that point at the unchanged zoom

#### Scenario: Clicking in a demo build
- **WHEN** a click-mode build's user clicks a point on the inset
- **THEN** the main view glides there at once, without waiting for a dwell

#### Scenario: Clicking while reviewing a saved lap
- **WHEN** no session is running, a saved lap is under review with the map zoomed, and the driver clicks a point on the inset
- **THEN** the main view glides there at once, and resting the cursor on the inset without clicking does not move it
