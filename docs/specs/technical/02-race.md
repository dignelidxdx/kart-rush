# TS-002 · Timed lap

[Functional scope](../functional/02-race.md)

## Components and data flow

Go owns ready → countdown → running → finished or expired. Pause suspends stepping. Race time is the count of running ticks. Compare unwrapped angle against successive quarter turns, including the finish. Record one input mask per running tick. Reset all fields on retry.

## Verification cases

- **TC-002-1 → AC-002-1** Inspect ticks before and after countdown and after suspending the loop.

- **TC-002-2 → AC-002-2** Step from rest through each gate, then advance ten more ticks after finish.

- **TC-002-3 → AC-002-3** Advance 18,000 idle ticks, restart and compare with a new state.

[Shared failure modes and release gates](../cross-cutting.md)
