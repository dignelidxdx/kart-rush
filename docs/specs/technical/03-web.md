# TS-003 · Browser experience

[Functional scope](../functional/03-web.md)

## Components and data flow

Vite serves TypeScript. Use one Three.js renderer, a perspective camera and HTML controls. Keyboard and pointer events share the held-control set sampled per fixed step; touch buttons use pointer capture and release on pointer-up, cancellation, or focus loss. Go exposes reset and step(mask) returning snapshots. Keep previous and current transforms for future interpolation. No network in the render loop.

## Verification cases

- **TC-003-1 → AC-003-1** Play using keyboard only and repeat with the start button. Blur with throttle held and resume.

- **TC-003-2 → AC-003-2** On a touch device, steer and accelerate together, hold Drift while steering, release Drift for turbo, and cancel a pointer while a control is held. Repeat in portrait and landscape.

- **TC-003-3 → AC-003-3** Resize during a corner at desktop and phone viewports. Check framing, touch target visibility, and text contrast.

- **TC-003-4 → AC-003-4** Mute before starting, trigger boost and confirm visual cues. Reload to check preference retention.

[Shared failure modes and release gates](../cross-cutting.md)
