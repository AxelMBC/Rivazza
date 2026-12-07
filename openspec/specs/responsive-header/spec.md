# responsive-header

## Purpose
Keep the session header readable at every viewport width. Below the small breakpoint the header reflows into a stacked arrangement — track title, car · driver line, and badge pills wrap with reduced spacing and long names truncate — instead of crushing onto a single row; at and above the breakpoint the desktop single-row layout is untouched.

## Requirements

### Requirement: Session header adapts to narrow viewports
On viewports narrower than the small breakpoint, the session header SHALL reflow instead of compressing on a single row: the title block (game name, track title with layout config, and the car · driver line with its session tags) and the badge pills SHALL wrap into a stacked arrangement with reduced spacing, and long track/car names SHALL truncate rather than overflow or crush the pills or the session tags. On viewports at or above the small breakpoint the header SHALL keep a single row: the title block left, the badge pills right, vertically centred against each other.

#### Scenario: Header on a phone
- **WHEN** the dashboard renders at a phone-width viewport with a session active
- **THEN** the game name, track title, car · driver line with its tags, and pills are each fully readable — nothing overlaps, overflows the viewport, or shrinks to an unreadable squeeze

#### Scenario: Long names on a phone
- **WHEN** the track or car name is longer than the viewport width allows
- **THEN** the name truncates with an ellipsis instead of pushing the pills or the session tags off-screen

#### Scenario: Desktop single row
- **WHEN** the dashboard renders at a desktop-width viewport
- **THEN** the title block sits on the left and the badge pills on the right of one row
