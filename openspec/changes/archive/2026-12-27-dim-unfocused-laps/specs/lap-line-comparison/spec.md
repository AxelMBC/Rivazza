## MODIFIED Requirements

### Requirement: Recent completed laps render in distinct stable colors
The track map SHALL render the most recent 5 completed laps each in a distinct color from a fixed palette, assigned by lap number (`lap % palette size`) so a lap's color never changes for the life of the session as further laps complete. Completed laps older than the colored set SHALL render in the existing faint grey. The palette SHALL avoid the green, red, and yellow hues reserved for the current lap's pedal gradient. The current (in-progress) lap SHALL keep its pedal-gradient coloring unchanged.

#### Scenario: Three-lap comparison session
- **WHEN** a driver completes three laps taking different lines through the corners
- **THEN** the map shows three lines in three distinct colors, visually separable at zoom

#### Scenario: Colors are stable as laps accumulate
- **WHEN** lap 7 completes while laps 2–6 are the colored set
- **THEN** laps 3–6 keep the exact colors they already had, lap 7 gains its own, and lap 2 falls back to grey

#### Scenario: Old laps fall back to grey
- **WHEN** more than 5 laps have completed
- **THEN** only the 5 most recent render in palette colors and all earlier laps render grey

### Requirement: Hover highlight keeps the lap's identity color
Hovering a stored lap line SHALL emphasize that lap by increasing its stroke width and opacity and separating it from the lines beneath with a thin dark outline, rather than re-coloring it, so a colored lap remains identifiable while highlighted. Grey laps SHALL brighten with the same emphasis treatment.

#### Scenario: Highlighting a colored lap
- **WHEN** the cursor hovers a palette-colored lap line
- **THEN** the line thickens and renders at full opacity in its own palette color, not a separate highlight color, inside a thin dark outline

### Requirement: Focused lap renders in front with its markers
Whatever surface focuses a lap — its line hovered on the map, its row hovered in the session-lap list, or the analysis panel's selection while that panel is open — the treatment SHALL be identical: the lap's line renders on top of all other lap lines with the emphasis stroke, its cut marker reveals, and every other stored lap line dims to a faint fraction of its normal opacity until no lap is focused. Dimmed laps SHALL stay visible and pickable, so the cursor can move from one lap to the next, and the current lap SHALL keep its full strength for comparison. A lap being inspected is never buried under later laps. While the follow camera is driving the view, the map-hover focus source SHALL be suspended; the session-lap-list and analysis-panel focus sources SHALL keep working unchanged.

#### Scenario: Session-list hover brings the line to the front
- **WHEN** Lap 1's row is hovered in the session-lap list while Lap 2's line overlaps Lap 1's on the map
- **THEN** Lap 1's line draws in front of Lap 2's, emphasized, with its cut marker visible

#### Scenario: Analysis selection brings the line to the front
- **WHEN** the analysis panel is open with a lap selected
- **THEN** that lap's line renders in front with the emphasis stroke

#### Scenario: Map hover is not a focus source while following
- **WHEN** the view is following the car and the cursor rests on a stored lap's line
- **THEN** no lap is focused by that hover, and no cut marker reveals from it, and no lap line dims

#### Scenario: Other laps dim while one is focused
- **WHEN** the cursor hovers one of several stored lap lines
- **THEN** the other stored laps dim but stay visible, the current lap keeps its full-strength pedal colors, and all laps return to normal when the pointer leaves

#### Scenario: Moving from one lap to a dimmed one
- **WHEN** the cursor moves from the focused lap's line onto a dimmed lap's line
- **THEN** the dimmed lap becomes the focused one at full strength and the previously focused lap dims
