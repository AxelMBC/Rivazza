# day-lap-history

## Purpose

Which finished laps the live build saves in the browser, how they are grouped into one card per day, driver, car, track and layout, which of them keep a full trace, and when a card is deleted. It covers the stored data only, and guarantees that saving it never affects the live dashboard; the screen that shows it is `saved-lap-review`.

## Requirements

### Requirement: Finished laps are saved into day cards
The live build SHALL save every lap that enters the session lap log with a time, as soon as both its status and its recording are settled, with its lap time, its status and the moment it finished. Laps SHALL be grouped into one card per local calendar day on which they finished, driver, car, track and layout, so restarts and separate sessions of the same combination on the same day add to the same card. A lap SHALL be saved while the session is still running, never deferred to its end, so a restart or a closed page loses at most the lap in progress or awaiting its verdict. A lap SHALL be saved once even when several tabs of the same browser record it.

#### Scenario: Two sessions of the same car and track
- **WHEN** the driver finishes 5 laps at Imola in one car, leaves, and later the same day finishes 5 more with the same car, track and layout
- **THEN** there is one card holding 10 laps

#### Scenario: Restart
- **WHEN** the session is restarted after three finished laps
- **THEN** the three laps stay in the card and later laps are added to it

#### Scenario: Another car on the same track
- **WHEN** the driver changes car and finishes a lap on the same track and layout
- **THEN** that lap goes into a card of its own

#### Scenario: Invalid and pit laps
- **WHEN** a lap finishes invalid, or as an out or in lap
- **THEN** its time is saved with that status

#### Scenario: Driving past midnight
- **WHEN** one lap finishes at 23:59 and the next at 00:01
- **THEN** they are in two cards, one for each day

#### Scenario: Two tabs open
- **WHEN** the dashboard is open in two tabs of the same browser while a lap finishes
- **THEN** the card gains one lap, not two

### Requirement: Only the three fastest valid laps keep their trace
Each card SHALL keep the full recorded trace of its three fastest valid laps whose recording covers the whole lap, and of no other lap. These are the card's ranked laps, P1 to P3; of two equal times the earlier lap SHALL rank first. When a faster lap enters the ranking, the lap that leaves it SHALL lose its trace and keep its time and status. A stored trace SHALL reproduce every recorded sample exactly, including its position, time, speed, pedals and gear.

#### Scenario: A faster lap replaces the third
- **WHEN** a card ranks 1:39.9, 1:40.2 and 1:40.6 and a valid complete 1:40.0 finishes
- **THEN** the ranking is 1:39.9, 1:40.0 and 1:40.2, and the 1:40.6 lap remains in the card's times without a trace

#### Scenario: Invalid lap is the fastest
- **WHEN** the fastest lap of a card is invalid
- **THEN** it is listed with its time and is not ranked

#### Scenario: Partly recorded lap
- **WHEN** the dashboard connects halfway through a lap that finishes valid
- **THEN** its time is saved and it is not ranked, because its trace does not cover the lap

#### Scenario: Many laps with one combination
- **WHEN** a card reaches 100 laps
- **THEN** it holds 100 times and three traces

### Requirement: The history never affects the live dashboard
Saved laps SHALL NOT be read by any live comparison or statistic: the live delta, the ghost, the sector strip, the last-corner card, the Best-lap tile, the lap list and the lap analysis describe the running session only. When browser storage is unavailable or fails, the dashboard SHALL keep working as if there were no history, and SHALL report the failure once in the console.

#### Scenario: A faster lap was saved earlier in the day
- **WHEN** a new session starts with a car and track whose card holds a faster lap than any in the session
- **THEN** the delta, the ghost and the Best-lap tile use the session's own laps only

#### Scenario: Storage is blocked
- **WHEN** the browser refuses access to its storage
- **THEN** the live dashboard and the waiting message work as usual, and the console shows one error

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
