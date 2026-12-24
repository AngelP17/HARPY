# HARPY Monitor

A geospatial monitor that only shows real data, says where every point came from, and tells you plainly when a source is down.

![HARPY Monitor showing 214 real USGS earthquakes from the last 24 hours and 277 SGP4-propagated satellites](docs/images/overview.jpg)

- **Earthquakes** from the USGS real-time feeds, every magnitude, with revision history when USGS corrects an event.
- **Satellites** (ISS and other stations, bright satellites, GPS, weather) propagated in your browser with SGP4 from CelesTrak element sets, cross-checked against the Rust backend.
- **Replay** of everything HARPY recorded (30 days of events, 10 days of element sets), with day/night lighting at the replay time.
- **Provenance** on click: upstream ID, source-updated vs ingested time, revision, license, and a SHA-256 of the exact upstream record.
- **Honest failure:** outages show as `SOURCE_UNAVAILABLE` or `STALE`. There is no mock mode, no demo stream, and no fallback data anywhere in the shipped build.

## Status

| | |
|---|---|
| Live data pipeline | **Proven in production.** The first production run fetched 1,842 USGS events and 278 CelesTrak element sets, all HTTP 200, zero invalid records, and passed all 13 live acceptance checks. See [the evidence report](docs/evidence/2026-10-21-first-live-run.md). |
| CI | Rust fmt, clippy `-D warnings`, 25 tests; web typecheck, lint, 19 tests, production build, no-mock guard |
| Public site | Live at `https://angelp17.github.io/HARPY/`. Each monitor run publishes it, about 4 times a day in practice (see [How fresh the public site is](#how-fresh-the-public-site-is)). If GitHub Pages is turned off (Settings → Pages → Source: GitHub Actions), the run still ingests and saves the database and skips only the publish step. |
| Milestone B (GeoWraith) | Not started. Blocked on model assets and an accuracy gate ([ADR 0002](docs/decisions/0002-geowraith-accuracy-gate.md)). |

## How it works

```mermaid
flowchart LR
    USGS["USGS GeoJSON feeds"] --> CORE
    CT["CelesTrak GP elements"] --> CORE
    subgraph CORE["harpy-core (Rust)"]
        direction TB
        A["Fetch, retry, validate"] --> B[("SQLite WAL<br/>append-only revisions<br/>raw records by SHA-256")]
        B --> C["Provider health<br/>from fetch log"]
        B --> D["data/v1 documents"]
        C --> D
    end
    D -->|"a few times a day via GitHub Actions"| PAGES["GitHub Pages<br/>static archive"]
    D -->|"per request"| SERVE["harpy-core serve<br/>live server"]
    PAGES --> WEB["Next.js + Cesium<br/>satellite.js SGP4 in browser"]
    SERVE --> WEB
```

Full diagrams (ingest lifecycle, production pipeline, schema, revisions, health state machine, display states, SGP4, replay, frontend, deployments, test lanes, failure modes): **[docs/architecture.md](docs/architecture.md)**.

## How fresh the public site is

The workflow asks GitHub for a run every 15 minutes. GitHub starts far fewer. Across all 233 scheduled runs from 2026-10-21 to 2026-12-23, the median gap was 5.9 hours, the shortest 1.9 hours and the longest 25.4 hours. The site marks its records `STALE` once the archive is more than an hour old, so a visitor will usually see `STALE`. That label is correct: the data is real, and it is as old as the page says.

For live data, run `make serve`: it polls USGS every 60 seconds and each CelesTrak group every 2 hours. To check the gap yourself:

```bash
gh api --paginate "repos/AngelP17/HARPY/actions/workflows/monitor.yml/runs?event=schedule&per_page=100" --jq '.workflow_runs[].created_at'
```

## Screenshots

All from the first production database, rendered by the production build.

| Earthquake provenance | Satellite (SGP4) |
|---|---|
| ![Earthquake inspector](docs/images/earthquake-inspector.jpg) | ![Satellite inspector](docs/images/satellite-inspector.jpg) |
| **Replay of recorded history** | **Archive unavailable (no demo fallback)** |
| ![Replay](docs/images/replay.jpg) | ![Archive unavailable](docs/images/archive-unavailable.jpg) |

Deep links: `#eq=<USGS event id>` or `#sat=<NORAD id>`, e.g. `#sat=25544` for the ISS.

## Run it

```bash
npm ci
make test            # Rust + web tests against recorded real-source fixtures
make ingest          # pull real data into data/harpy.sqlite
make dev             # http://localhost:3000
# or
make serve           # harpy-core live server + web at http://127.0.0.1:8080
```

Requires Rust stable and Node 22. Configuration: [docs/operations/configuration.md](docs/operations/configuration.md).

## Verification

| Claim | Evidence |
|---|---|
| Real data, today | `monitor.yml` live acceptance on every run; [first-run evidence](docs/evidence/2026-10-21-first-live-run.md) with verifiable USGS links |
| SGP4 is correct | Vallado verification vectors match to < 1 cm (`orbit.rs`) |
| Browser and backend agree | Rust golden positions reproduced by satellite.js within ~5 m (`orbit.test.ts`) |
| Revisions preserve history | Integration test: USGS corrects a magnitude, revision 1 and its raw record survive |
| Outages are honest | Integration test: two failed fetches make the provider `UNAVAILABLE`; nothing is synthesized. Unit test: a provider nobody fetches any more is `UNAVAILABLE` too |
| HTTP 200 garbage is a failure | Integration test |
| Restart and backup are safe | Integration tests: reopen identical; `VACUUM INTO` backup passes integrity check |
| The mock streams of the old HARPY don't ship | `check-no-mocks.mjs` scans the production bundle in CI for six known names. It cannot recognise other made-up data. |

## Documentation

| Doc | What it covers |
|---|---|
| [architecture.md](docs/architecture.md) | Every moving part, with Mermaid diagrams |
| [contracts/observation.md](docs/contracts/observation.md) | The data contract and display-state rules |
| [evidence/2026-10-21-first-live-run.md](docs/evidence/2026-10-21-first-live-run.md) | What the first production run fetched, stored, and passed |
| [audit/2026-10-current-state.md](docs/audit/2026-10-current-state.md) | What the previous HARPY actually did (mostly mock data) |
| [decisions/](docs/decisions/) | ADR 0001 architecture, ADR 0002 GeoWraith accuracy gate |
| [providers.md](docs/providers.md) | Sources, licenses, and usage terms |
| [operations/runbook.md](docs/operations/runbook.md) | Setup, incidents, backup and restore drill |
| [HARPY_DIRECTIVE.md](docs/HARPY_DIRECTIVE.md) | The engineering directive this work follows |

## Roadmap

Milestone B (HARPY 1.0): GeoWraith visual geolocation as an `inferred` source, saved investigations, and reproducible reports. See the [Milestone B diagram](docs/architecture.md#15-roadmap-milestone-b-geowraith).

## Credits

Earthquake data: U.S. Geological Survey. Orbital elements: CelesTrak. Imagery: Natural Earth. Globe: CesiumJS. SGP4: `sgp4` crate, satellite.js.

## License

The code is [MIT licensed](LICENSE). The data is not covered by it: earthquake records, orbital elements and base imagery stay under their sources' own terms, listed in [docs/providers.md](docs/providers.md). That includes the recorded samples in `tests/fixtures/`.
