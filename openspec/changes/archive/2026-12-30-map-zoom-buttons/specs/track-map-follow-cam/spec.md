## ADDED Requirements

### Requirement: Zoom buttons retarget the follow camera while tracking
While the follow camera is tracking, the map's zoom buttons (see `track-map-zoom`) SHALL change its framing around the car exactly as wheel input does: tracking continues, the car stays at the canvas center, and the same tight limit applies. Zooming out past the widest follow framing SHALL end follow mode with the same animated return to the fit view, and zooming in during that return SHALL resume tracking. Reaching the tight limit SHALL NOT end follow mode, and holding a button against it SHALL NOT accumulate nor keep an otherwise idle map repainting.

#### Scenario: Resting on zoom in while tracking
- **WHEN** the cursor rests on the zoom-in button of a live build while the view is tracking the car
- **THEN** the framing tightens smoothly around the car until the cursor leaves or the tight limit is reached, and tracking continues

#### Scenario: Zooming out of follow mode
- **WHEN** the zoom-out button is held past the widest follow framing
- **THEN** follow mode ends, the view animates to exactly the fit framing and stays there

#### Scenario: Held against the tight limit with the game paused
- **WHEN** no telemetry arrives and the cursor stays on the zoom-in button at the tightest framing
- **THEN** the map stops repainting, and using zoom out widens the framing at once

## MODIFIED Requirements

### Requirement: Exit button returns to the normal view with a zoom-out effect
While follow mode is active (tracking, or animating its exit), an exit button SHALL be shown in place of the follow button; a touch pan ends follow mode and dismisses it (see "Touch gestures detach tracking in place"). In a build that can drive a live session, resting the cursor on it for 1 continuous second — same dwell, progress indicator, and cancel-on-leave behavior as the follow button — SHALL trigger a smooth animated zoom-out that ends exactly at the default 1× fit framing, after which the exit button is dismissed and the follow button returns. In a click-mode build a single click on the exit button SHALL trigger the same animated exit, with no dwell. Follow mode SHALL add no control of its own besides the exit button: the map's zoom buttons, present in every state, stay in place beside it.

#### Scenario: Exiting follow mode
- **WHEN** the cursor rests on the exit button for 1 second during follow mode in a live build
- **THEN** the view animates out to exactly the fit view and the exit button disappears

#### Scenario: Exit button after a pan
- **WHEN** follow mode is tracking and the user pans the map with one finger
- **THEN** the exit button is replaced by the follow button immediately

#### Scenario: Exit dwell abandoned
- **WHEN** the cursor leaves the exit button before 1 second in a live build
- **THEN** the view keeps following the car uninterrupted

#### Scenario: Controls while tracking
- **WHEN** follow mode starts tracking the car
- **THEN** the exit button takes the follow button's place, and the zoom buttons do not move

#### Scenario: Exit by click
- **WHEN** a viewer clicks the exit button in a click-mode build
- **THEN** the same animated exit runs, ending exactly at the fit view, and the follow button returns
