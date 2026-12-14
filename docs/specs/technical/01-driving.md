# TS-001 · Arcade driving

[Functional scope](../functional/01-driving.md)

## Components and data flow

Go owns a circular practice course of radius 40 m and half width 6 m. Use a 60 Hz fixed step. Advance angle by tangential speed divided by radius. Steering adjusts the lateral component. Keep state in memory. The prototype uses assisted cornering. Free steering is a later tuning decision.

## Verification cases

- **TC-001-1 → AC-001-1** Advance 240 throttle ticks and 120 combined pedal ticks. Inspect both speeds.

- **TC-001-2 → AC-001-2** Run both boundaries from the same speed and compare boost counters after release.

- **TC-001-3 → AC-001-3** Hold outward input until contact, then turn inward and inspect recovery.

[Shared failure modes and release gates](../cross-cutting.md)
