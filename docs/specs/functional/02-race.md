# FEAT-002 · Timed lap

## Driver story

US-002 · As a driver, I want to know exactly when my time starts and finish a valid lap.

## UC-002 · Main flow

Select start, wait through a three-second countdown, clear three checkpoints and cross the stripe. Results offer immediate retry.

### Alternative paths

Restart discards an unfinished run. Losing focus pauses play. A timed-out attempt can only restart.

## Business rules and acceptance

- **BR-002-1** Only running ticks count.
  **AC-002-1** The first 180 countdown ticks produce zero elapsed time and zero movement. Pausing for five seconds adds zero ticks.

- **BR-002-2** A finish needs all three gates in order.
  **AC-002-2** The spawn line never awards a lap. The first full revolution freezes the result and later input cannot change it.

- **BR-002-3** Attempts are limited to 18,000 running ticks.
  **AC-002-3** A stationary attempt expires at five minutes. Restart resets gates, clock and vehicle.

[Technical design and verification](../technical/02-race.md)
