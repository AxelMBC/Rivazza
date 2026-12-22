## MODIFIED Requirements

### Requirement: Live sector-delta strip for the lap in progress
The dashboard SHALL show, as the first, full-width element of the lap-timing block, a strip with one cell per sector of the session's sector division, in lap order, taken from the one shared division derivation (the same sectors, boundaries and names as the analysis panel and the track map). The cells SHALL have equal widths regardless of how long each sector is, so a cell's number stays legible on short sectors.

For each sector the current lap has driven completely, its cell SHALL show the **sector delta**: the current lap's time for that sector minus the reference lap's time for it, each computed the way mini-sector times are (the interpolated elapsed time at the sector's end boundary minus at its start boundary). The reference lap SHALL be exactly the live delta's reference: the all-time best lap. A sector the current lap has not fully covered (the car joined the session mid-sector, or has not reached the sector's end yet) SHALL yield no current-lap value rather than a fabricated one.

A sector delta below zero (time gained) SHALL fill its cell in the positive color, above zero (time lost) in the warning color, and a delta that rounds to 0.00 s in a neutral tone. The cell SHALL carry the delta as signed seconds with two decimals in the same format as the live delta ("−0.12", "+0.03"), so color is never the only signal, with text meeting 4.5:1 contrast against its fill. Where a cell is too narrow to fit its number legibly, the number SHALL be omitted from that cell and its color, the readout and the cell's accessible name SHALL carry the value instead.

The strip SHALL keep working on a lap that has been invalidated or is a pit lap, since the gain or loss in a sector is coaching information whatever the lap's status.

#### Scenario: Gaining time in a sector
- **WHEN** the current lap completes Tosa in 6.21 s and the reference lap took 6.33 s there
- **THEN** the Tosa cell fills in the positive color and reads "−0.12"

#### Scenario: Losing time in a sector
- **WHEN** the current lap completes a sector 0.03 s slower than the reference did
- **THEN** that cell fills in the warning color and reads "+0.03"

#### Scenario: Matching the reference
- **WHEN** a sector delta is −0.004 s
- **THEN** the cell renders in the neutral tone and reads "−0.00"

#### Scenario: Unequal sectors, equal cells
- **WHEN** the division follows the track's named sections and one section is three times longer than another
- **THEN** both cells render at the same width

#### Scenario: Many sectors on a narrow strip
- **WHEN** the division has more sectors than the strip can fit numbers for
- **THEN** cells too narrow for their number show its color alone, and each cell's value is still available as its accessible name

#### Scenario: Joining mid-lap
- **WHEN** the dashboard starts receiving telemetry halfway through a sector
- **THEN** that sector's cell shows no current-lap value for this lap

#### Scenario: Invalid lap
- **WHEN** the current lap has been invalidated by a cut
- **THEN** its completed sectors keep showing their deltas against the reference

### Requirement: No reference lap, no sector deltas
While no reference lap exists (no lap is saved for this combination and no valid complete lap has been recorded), every cell SHALL render in the inert tone with no number, the current-sector marker SHALL still show, and the readout SHALL state that there is no reference lap yet, matching the live delta's neutral placeholder.

#### Scenario: First lap on a new combination
- **WHEN** no lap is saved for this combination and no complete valid lap has been recorded
- **THEN** all cells are inert, the car's current sector is marked, and the readout says there is no reference lap

#### Scenario: Session restart
- **WHEN** the session restarts with an all-time best in place
- **THEN** the cells return to the inert state with no carried-over lap, and each fills against the all-time best as its sector is completed
