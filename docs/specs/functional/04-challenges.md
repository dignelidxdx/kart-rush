# FEAT-004 · Ghost challenges

## Driver story

US-004 · As a driver, I want to compare my line against a faster driver without scheduling a live session.

## UC-004 · Main flow

Save a personal best, select a compatible rival, replay its inputs alongside a new attempt and optionally submit the result under an alias.

### Alternative paths

If storage is blocked, keep the session in memory. If the API is unavailable, retain the local run and let the driver retry. Skip incompatible replay versions.

## Business rules and acceptance

- **BR-004-1** Use the fastest compatible personal run.
  **AC-004-1** A slower lap cannot overwrite the personal best. The ghost starts at the same tick and can overlap the kart without collision.

- **BR-004-2** Accept only complete verifiable runs.
  **AC-004-2** Unknown fields, illegal masks, empty input and a finish before the final input are rejected. Resending the same valid payload produces one entry.

- **BR-004-3** Return at most ten ranked runs.
  **AC-004-3** Sort by elapsed ticks then stable ID. A missing replay returns 404. Losing connectivity does not block another race.

[Technical design and verification](../technical/04-challenges.md)
