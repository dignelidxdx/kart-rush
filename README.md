# Kart Rush

> **A project developed for the Código Facilito Hackathon 2026, powered by AWS.**

Kart Rush is a browser-based kart racing game inspired by classic arcade
racing. It features an original 3D practice circuit, drifting, boosts, a
personal best ghost and a verified time-trial API.

![Kart Rush gameplay screenshot](docs/assets/kart-rush-gameplay.png)

## Project links

- [Project brief and documentation on GitHub Pages](https://dignelidxdx.github.io/kart-rush/)
- [Play the live demo on AWS Amplify](https://main.d10bfnkw5jooi8.amplifyapp.com/)

The Amplify demo environment was created on December 14, 2026, and is planned
to be shut down after three days to avoid ongoing AWS resource usage. The live
demo may become unavailable after that shutdown.

## Publish the project brief on GitHub Pages

The [one-page brief](brief/index.html) has a print layout. The game runs
separately on Amplify. To publish only the brief, select **Settings → Pages
→ Build and deployment → Source → GitHub Actions**. In **Settings → Secrets
and variables → Actions → Variables**, set `AMPLIFY_URL` to the public
HTTPS origin of the game. The play button stays hidden until it is set.

Run **Actions → Publish Kart Rush brief → Run workflow** on `main`.
Repeat after changing the variable. Pushes to `main` that change the brief or
its workflow also trigger deployment. The workflow uploads only the brief
HTML, stylesheet and circuit illustration.

## Technologies

- **Go** implements the race simulation and HTTP API.
- **WebAssembly** runs the shared Go simulation in the browser.
- **TypeScript, Vite and Three.js** power the web interface and 3D graphics.
- **Docker Compose** runs the web server and API locally.
- **OpenAPI and Swagger UI** describe and explore the HTTP API.
- **AWS deployment target:** Amplify Hosting, API Gateway, Lambda and DynamoDB.

The AWS infrastructure and deployment instructions are in the repository.
The game can be run locally with Docker Compose or tried in the temporary
public Amplify demo linked above.

Orbit is the first practice circuit. Hold throttle to follow the bend, steer
toward the inside and release a charged drift to beat your personal ghost.
The prototype uses assisted steering on a circle. A full lap verifies the
browser-to-server replay path. All geometry is procedural.

## Run with Docker Compose

Start Docker Desktop in Linux container mode. From the repository root run

```sh
docker compose up --build -d --wait
docker compose ps
```

Open [the game](http://localhost:8088/), [Swagger UI](http://localhost:8088/docs/)
or the [standings](http://localhost:8088/api/v1/orbit-v1/runs). Only Nginx
is exposed on loopback. It serves the static build and forwards /api/ to Go.
The first build downloads images and npm dependencies. No cloud account is needed.
For a port conflict set `$env:KART_PORT='8090'` in PowerShell before starting.

### View and use Swagger UI

With Compose running, open [http://localhost:8088/docs/](http://localhost:8088/docs/)
in Chrome. Expand an endpoint and select **Try it out**, then **Execute**.
The browser sends the request to the local API through Nginx.

Available operations:

- `GET /api/v1/orbit-v1/runs` lists the fastest retained runs.
- `POST /api/v1/orbit-v1/runs` submits an alias and a full lap recording for verification.
- `GET /api/v1/orbit-v1/runs/{id}` returns a retained recording for ghost playback.

The POST body needs an alias containing 1–16 letters, numbers or underscores,
and an `inputs` array of per-tick control masks. Complete a lap in the game
and submit a driver alias to see a valid example in the browser network panel.
An empty request body or incomplete lap will be rejected. GET standings works
immediately and returns an empty list until a lap is submitted.

Swagger UI is served with the app, so it does not require internet access.
If the documentation page does not load, check container health with
`docker compose ps` and inspect recent output with `docker compose logs --tail 50`.

Use `docker compose logs --tail 50` for diagnosis and `docker compose down`
to stop and remove the local containers. Server standings reset on restart.
Browser records belong to the exact origin, including the port.

[Package and deploy to AWS](docs/architecture/aws-deployment.md)

## Run locally without Docker

Use Go 1.26 or newer, Node.js 22.18+ and npm. Open two terminals at the
repository root. Start the optional in-memory leaderboard in the first.

```sh
go run ./cmd/api
```

Start the browser client in the second.

```sh
npm --prefix web ci
npm --prefix web run dev
```

Open [Kart Rush](http://localhost:5173) and [Swagger UI](http://localhost:5173/docs/)
in desktop Chrome with WebGL 2 enabled. Use the port printed by Vite if it
differs. Restart Vite after changing Go code or the OpenAPI contract. The
prepare script builds Wasm and copies the matching Go runtime and API docs.

| Input | Action |
| --- | --- |
| Enter / Start race | Begin the three-second countdown |
| W / ↑ and S / ↓ | Accelerate and brake |
| A / ← and D / → | Move toward the inner and outer edges |
| Space + steer | Drift above 10 m/s for half a second, then release Space |
| P / R | Pause or resume / restart |

Personal best inputs stay in this browser. Submitting a run under an alias
is optional. The native API replays each attempt at 60 Hz and returns its
verified time. View standings and replay data through Swagger UI. Only the
fastest ten runs survive until the API process exits.

## Checks

```sh
go vet ./...
npm --prefix web run lint:api
npm --prefix web run build
npm --prefix web run smoke
```

The smoke check builds the web client, starts isolated local services on
ports 4173 and 8080 and drives installed Chrome headlessly. Stop any local
API using port 8080 first. The static build is in `web/dist/`.

## Design and scope

- [Capabilities](CAPABILITIES.md) and [functional and technical specifications](docs/specs/README.md)
- [Architecture, replay format and AWS target](docs/architecture/README.md)
- [OpenAPI contract](api/openapi.yaml) and [release risks](docs/specs/cross-cutting.md)

Go simulation lives in `internal/race`, the browser bridge in `cmd/wasm`
and the local service in `cmd/api`. Keep simulation changes independent of
rendering. Format Go with gofmt and TypeScript with Prettier.

Pending work includes additional tracks, sound, rival selection, performance
measurements, cloud integration checks and public deployment.
