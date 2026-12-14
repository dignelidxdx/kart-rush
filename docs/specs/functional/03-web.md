# FEAT-003 · Browser experience

## Driver story

US-003 · As a driver, I want to open the game in Chrome and control the kart without installation.

## UC-003 · Main flow

Load the course, read controls, start, drive with the chase camera and review the final time.

### Alternative paths

Show a readable error if WebGL or Wasm fails. Focus loss clears held inputs. A failed score request must leave retry available.

## Business rules and acceptance

- **BR-003-1** Offer keyboard and visible start controls.
  **AC-003-1** Enter starts, arrows or WASD drive, Space drifts, P pauses, R retries. Browser scrolling is suppressed during driving.

- **BR-003-2** Keep the chase view and HUD legible.
  **AC-003-2** At 1280×720 and 1920×1080 the kart, timer, gate count and speed remain visible after resize.

- **BR-003-3** Audio and motion feedback are optional for players.
  **AC-003-3** A mute toggle silences engine and countdown cues. Boost and countdown remain apparent without sound.

[Technical design and verification](../technical/03-web.md)
