# TS-004 · Ghost challenges

[Functional scope](../functional/04-challenges.md)

## Components and data flow

The browser stores a best replay per course version. A separate ghost simulation never changes the player state. The Go API accepts an alias and input masks, recomputes elapsed ticks, and keeps the fastest ten attempts. See the [HTTP contract](../../../api/openapi.yaml). No authentication in the demo. Aliases identify display names only.

## Verification cases

- **TC-004-1 → AC-004-1** Drive two laps, reload and compare final ticks with and without ghost playback.

- **TC-004-2 → AC-004-2** POST valid, truncated, padded and duplicate requests. Check IDs and standings.

- **TC-004-3 → AC-004-3** Submit eleven distinct attempts including a tie, fetch the top replay, request an unknown ID and disconnect.

[Shared failure modes and release gates](../cross-cutting.md)
