# TS-003 · Browser experience

[Functional scope](../functional/03-web.md)

## Components and data flow

Vite serves TypeScript. Use one Three.js renderer, a perspective camera and HTML controls. Sample held keys per fixed step, draw once per animation frame. Go exposes reset and step(mask) returning snapshots. Keep previous and current transforms for future interpolation. No network in the render loop.

## Verification cases

- **TC-003-1 → AC-003-1** Play using keyboard only and repeat with the start button. Blur with throttle held and resume.

- **TC-003-2 → AC-003-2** Resize during a corner and capture each viewport. Check framing and text contrast.

- **TC-003-3 → AC-003-3** Mute before starting, trigger boost and confirm visual cues. Reload to check preference retention.

[Shared failure modes and release gates](../cross-cutting.md)
