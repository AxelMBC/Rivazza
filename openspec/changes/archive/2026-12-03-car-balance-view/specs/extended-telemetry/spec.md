## ADDED Requirements

### Requirement: Mock produces wheel load
The mock AC script SHALL write per-wheel load at RTCarInfo offset 180 (newtons, ordered front-left, front-right, rear-left, rear-right): a static load on every wheel plus transfers driven by the mock's own signals, moving load to the front wheels while its brake signal is applied, to the rear wheels with its throttle signal, and to the wheels on the outside of its steering direction, while keeping the four-wheel total constant and every wheel's load non-negative. This lets the load path be checked end to end without the game.

#### Scenario: Mock braking shifts load forward
- **WHEN** the mock's brake signal is applied and its throttle is released
- **THEN** telemetry frames carry front `wheelLoad` values above the rear ones, and the four values sum to the same total as at rest

#### Scenario: Mock steering shifts load to the outside
- **WHEN** the mock steers right
- **THEN** telemetry frames carry left `wheelLoad` values above the right ones
