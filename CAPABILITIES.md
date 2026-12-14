# Kart Rush capability map

Approved module order · Desktop Chrome · Keyboard · Single-player time trial

The first playable goal is a complete lap on an original circuit. The second
attempt should let the driver see where they lost time against their own best
run. A shared challenge lets two people compete at different times.

| ID | Player outcome and owner | Depends on |
| --- | --- | --- |
| driving | Steer, brake, drift and release a boost on a bounded track. Go owns the vehicle state and track geometry. | — |
| race | Start, cross gates in order, finish and retry. Go owns the clock, rules and recorded inputs. | driving |
| web | Launch in Chrome, drive with a chase camera and read the race HUD. TypeScript owns input, sound and presentation. | race |
| challenges | Race a personal or shared ghost and compare times. The Go API verifies runs with the same simulation. | race, web for playback |

Build in table order. Keep the verifier independent of the browser. A ghost
reads recorded inputs and runs in a separate simulation without collisions.
The server receives a completed attempt, never a stream of steering messages.

## Review choices

- Use Go compiled to WebAssembly for local simulation and native Go for replay
  verification. Keep browser bindings outside the shared package.
- Use Vite, TypeScript and Three.js for a 3D canvas with HTML menus. Consider
  React if account and lobby screens become complex.
- Start with one kart, one circuit and one timed lap. Defer real-time rooms,
  split screen, AI opponents, item combat, a track editor and mobile controls.
- Separate the browser simulation contract from the HTTP contract. Only the
  latter belongs in OpenAPI and Swagger UI.

## Reference boundaries

Study the separation of input mapping, camera interpolation, lap display and
audio settings in classic arcade ports. Create original geometry, handling,
artwork, sound and branding. No ROM, native port or extracted data is needed.

## Documentation layout

Each feature has a stable numeric ID shared by its functional and technical
documents under `docs/specs/`. Keep user stories, use cases, rules and
acceptance criteria in `functional/`. Link technical decisions, data,
failure modes and verification cases in `technical/`. Track cross-cutting
risks separately from feature status. Keep deployment and system decisions
under `docs/architecture/` and the HTTP contract under `api/`.
