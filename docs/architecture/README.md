# Browser and service architecture

## Decision

Use [Go WebAssembly](https://go.dev/wiki/WebAssembly) for local simulation
and [Three.js](https://threejs.org/manual/en/creating-a-scene.html) for a
procedural 3D track. This keeps controls local and makes replay verification
possible with one Go ruleset. The tradeoff is a Wasm download and an explicit
JavaScript boundary. Measure load time and per-frame allocations before adding art.

[Unity Web](https://docs.unity3d.com/6000.0/Documentation/Manual/webgl-technical-overview.html)
is viable when a visual scene editor and C# gameplay are priorities. Sharing a
Go verifier would then require an additional integration or duplicate rules.
The current single circuit needs only a scene, a camera and a small DOM overlay.

~~~mermaid
flowchart LR
    Keys --> Browser[TypeScript]
    Browser -->|input mask| Wasm[Go Wasm]
    Wasm -->|snapshot| Browser
    Browser --> View[Three.js and HUD]
    Browser -->|finished runs only| HTTP[Go API]
    HTTP --> Verify[Native Go replay]
    HTTP --> Store[(Top ten)]
~~~

## Simulation boundary

Version `orbit-v1` pins track, tick rate and handling. One mask per 1/60 s
tick uses throttle 1, brake 2, left 4, right 8 and drift 16. Zero coasts.
The browser owns countdown, pause and frame scheduling. Only running ticks
enter the recording. Snapshots contain angle in radians, radius in meters,
speed in m/s, charge, boost ticks, elapsed ticks, gates and status.
Use integer ticks for sorting and display seconds only at the UI boundary.
Changing the simulation requires a new version and isolated standings.

## Backend boundaries

The Go backend keeps the simulation in `internal/race` so the WASM bridge and
server verification use the same deterministic rules. Leaderboard behavior is
organized under `internal/leaderboard`:

- `domain` owns verified results, recordings and bounded standings.
- `application` implements submit, list and replay use cases.
- `ports` defines the repository contract and storage conflict signal.
- `adapters/httpapi` translates HTTP requests and responses.
- `adapters/memory` supports the local API process.
- `adapters/dynamodb` loads and conditionally saves the cloud standings.
- `cmd/api` wires the repository, use cases and HTTP adapter for each runtime.

The current service is synchronous and needs no event queue. If verified-run
processing later gains asynchronous work, publish a domain/application event
after verification and persistence through a narrow publisher port, then add
an SQS or EventBridge adapter. Keep queue delivery and AWS SDK types out of the
race domain.

## AWS deployment

Amplify Hosting serves the Vite build over HTTPS with the application/wasm
MIME type. API Gateway HTTP API invokes a Go Lambda adapter. DynamoDB holds
one bounded top-ten snapshot per course version. A strongly consistent read
and conditional revision check prevent lost updates. Competing submissions
can receive HTTP 409 and retry. This favors low-volume demo traffic. Split
records by run if the hot key or full snapshot reads become expensive. The
table is accessible only through the Lambda execution role.

[Deployment and rollback](aws-deployment.md)

Before enabling writes, set request throttling, a Lambda concurrency limit,
least-privilege table access and billing alerts. Monitor latency, rejected runs,
5xx responses and throttles. On failure disable remote submissions and retain
local play. Roll back static files and API together to a compatible version.
The current process stores only the ten best runs in RAM. Restart clears them.
