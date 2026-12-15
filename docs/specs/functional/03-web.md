# FEAT-003 · Browser experience

## Driver story

US-003 · As a driver, I want to open the game in a desktop or mobile browser and control the kart without installation.

## UC-003 · Main flow

Load the course, read controls, start, drive with the chase camera and review the final time. On touch devices, use the on-screen directional pad and Drift button.

### Alternative paths

Show a readable error if WebGL or Wasm fails. Focus loss clears held inputs. A failed score request must leave retry available.

## Business rules and acceptance

- **BR-003-1** Offer keyboard and visible start controls.
  **AC-003-1** Enter starts, arrows or WASD drive, Space drifts, P pauses, R retries. Browser scrolling is suppressed during driving.

- **BR-003-2** Support touch input and small viewports.
  **AC-003-2** On touch devices, directional buttons accelerate, brake, and steer; holding Drift while steering enables drifting, and releasing it can trigger turbo. Controls remain usable in portrait and landscape layouts.

- **BR-003-3** Keep the chase view and HUD legible.
  **AC-003-3** At desktop and phone viewport sizes the kart, timer, gate count, speed, and touch controls remain visible after resize.

- **BR-003-4** Audio and motion feedback are optional for players.
  **AC-003-4** A mute toggle silences engine and countdown cues. Boost and countdown remain apparent without sound.

[Technical design and verification](../technical/03-web.md)
