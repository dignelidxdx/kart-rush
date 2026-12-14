# FEAT-001 · Arcade driving

## Driver story

US-001 · As a driver, I want to take a tight line and trade the risk of a drift for exit speed.

## UC-001 · Main flow

The kart starts stationary on the centerline. Hold throttle, steer through the bend, sustain drift and release. Brake before the outside edge.

### Alternative paths

If steering keys conflict, steer straight. Leaving the road cancels the charge and slows the kart.

## Business rules and acceptance

- **BR-001-1** Acceleration is capped at 24 m/s in normal driving. Brake takes precedence.
  **AC-001-1** From rest, holding throttle for four seconds reaches 24 m/s. Holding both pedals then brings speed to zero without reversing.

- **BR-001-2** A drift requires steering and at least 10 m/s.
  **AC-001-2** Releasing a qualifying 30-tick drift grants up to 36 m/s for 45 ticks. A 29-tick drift grants nothing.

- **BR-001-3** Keep the kart within the course boundaries.
  **AC-001-3** A wall hit reduces speed, clears boost and charge and leaves steering responsive.

[Technical design and verification](../technical/01-driving.md)
