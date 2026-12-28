# Dim the other stored laps and outline the focused one on the track map

## 1. Track map

- [x] 1.1 Blit the stored-laps layer at reduced opacity while a lap is focused
- [x] 1.2 Stroke a dark outline under the focused lap's line

## 2. Verification

- [x] 2.1 Run `/axl:verify`
- [x] 2.2 With several laps stored, hover a lap line on the map: the others dim but stay visible, the hovered one stands out over the current lap, moving to a dimmed line switches focus, and leaving restores all of them
- [x] 2.3 Hover a lap-list row and open the analysis panel: the map dims the other laps the same way
