# Release gates and risk register

All gates are pending until measured. Record device, Chrome version and commit.
Use Go table tests next to the package for state transitions and HTTP handlers,
then exercise a real browser with the production bundle.

| Risk | Likelihood / impact | Mitigation and release evidence |
| --- | --- | --- |
| Frame rate changes times | Medium / high | Replay identical masks at 30, 60 and 120 fps. Require equal finish ticks in native and Wasm builds. Compare gate order too. |
| Slow or unsupported GPU | Medium / high | Cap pixel ratio, reuse meshes and provide an error state. Target 95% of frames within 33 ms over a 60 s Chrome session at 1280×720. |
| Tab throttling | High / medium | Auto-pause on blur, clear keys and drop stalled frame debt. Check a five-second tab switch. |
| Forged runs and overload | High / high | Bound body size and replay work, recompute ticks and apply API throttles before public use. Bots can still submit synthetic valid runs. |
| Data loss or offline API | Medium / high | Retain personal replay locally. Simulate a disconnected API, storage denial and a server restart. Verify a retry is safe. |
| Public aliases | Medium / medium | Allow 1–16 ASCII letters, digits or underscores. Use text nodes, request no contact data and avoid payload logging. |
| Asset provenance | Medium / high | Record authorship and licenses before adding third-party assets. Keep the practice circuit procedural. |
| Missing cloud evidence | High / high | Open the public demo in a clean profile, publish a run, reload on a second device and capture the AWS request and persisted result. |
| Scope and deadline | High / high | Prioritize the complete timed lap and a visible replay. Freeze the submitted revision and record the public links before submission. |

## Submission checklist

Confirm public repository access, English setup instructions, working web link,
a functional demo video of at most five minutes and a clear explanation of actual
AWS usage. Record outstanding limitations. Never mark a proposed service as live.
