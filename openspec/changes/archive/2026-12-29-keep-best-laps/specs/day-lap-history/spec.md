## REMOVED Requirements

### Requirement: Cards are deleted 24 hours after their last lap
**Reason**: the fastest laps of each combination now outlive the 24 hours.
**Migration**: replaced by "Laps expire after 24 hours unless they are among the three fastest". Laps already saved are kept or dropped by the new rule.

## ADDED Requirements

### Requirement: Laps expire after 24 hours unless they are among the three fastest
Once 24 hours have passed since a card's last saved lap, its laps SHALL be deleted with their traces, except those among the three fastest ranked laps of the same driver, car, track and layout over all days, which SHALL stay with their traces, in the card of the day they were driven, until three faster ones replace them. A card left with no laps SHALL be deleted. A card within its 24 hours SHALL keep every lap and its own ranking, whatever the older cards hold. The deletion SHALL run when the dashboard opens and whenever a lap is saved, and an expired lap SHALL never be shown even if it has not been deleted yet. The map data stored for a track SHALL be deleted when no remaining card uses it.

#### Scenario: Opening the dashboard the next evening
- **WHEN** the dashboard opens 25 hours after the last lap of the only card of a combination, which holds 6 laps, two of them ranked
- **THEN** the card shows the two ranked laps, and the other four are gone from browser storage

#### Scenario: Nothing worth keeping
- **WHEN** 24 hours pass since the last lap of a card with no ranked lap, or whose ranked laps are all slower than three on other days
- **THEN** the card is not shown and its laps and traces are gone from browser storage

#### Scenario: A kept lap is beaten
- **WHEN** three laps from past days are kept and a faster valid complete lap finishes today with the same combination
- **THEN** the slowest of the three is deleted with its trace, and its card too if it held no other lap

#### Scenario: A slow day
- **WHEN** every lap driven today is slower than the three kept from past days
- **THEN** today's card still ranks its own three fastest, with their traces, until its 24 hours pass

#### Scenario: Yesterday's late session
- **WHEN** the dashboard opens at 10:00 and a card's last lap finished at 22:00 the day before
- **THEN** the card is still there with all its laps

#### Scenario: Track shared by two cards
- **WHEN** one of two cards for the same track and layout is deleted
- **THEN** the other card still shows the track on its map
