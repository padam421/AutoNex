# PROJECT-KAVACH / AutoNex: architecture and code review

Reviewed: 21 October 2026. Scope: the current local working tree, including existing uncommitted changes.

The project implements a railway operations demonstration platform: a browser dashboard with maps, timetable search, department consoles, simulated train telemetry, delay analysis, maintenance views, and decision-support APIs. It combines real reference datasets and external weather requests with generated operational data, rule-based calculations, and saved machine-learning artifacts.

The implemented system is a prototype with substantial UI functionality. The repository does not establish the production readiness or safety certification asserted by some comments, health responses, and UI labels. Actions described as braking, dispatching, changing interlocking, rotating radio keys, or certifying track clearance generally change application state or text; I did not find hardware control integration implementing those claims.

## 1. Review coverage and limits

- Inventoried 154 authored source files: 81 JavaScript, 31 Python, 20 HTML, 20 CSS, one PowerShell script, and one batch launcher. These contained 38,075 physical lines at review time; 71 files were empty or whitespace-only. See [CODE_INVENTORY.md](CODE_INVENTORY.md).
- Syntax-checked all 81 JavaScript files, parsed all 31 Python files, and syntax-checked 13 nonempty inline HTML scripts. No syntax errors were found. Python emitted an invalid-escape warning in a scenario-engine docstring.
- Manually traced the executable entry points, frontend navigation and data loading, core simulation engines, department state patterns, Express routes, ingestion and storage flows, scenario rules, model preparation/training/inference, and container/CI configuration.
- Inspected supporting data conversion, maintenance, presentation, and document-generation scripts for their role and structure. Generated PDFs, PowerPoint files, images, and binary model weights were not treated as executable source or independent evidence of model accuracy.
- Ran focused local checks of the Express gateway, platform conflict detection, zone analytics, scenario authorization, telemetry preprocessing, and RAG sensor evaluation.
- Ran the existing Jest suites and the root build command. Both fail for concrete reasons described below.
- Did not start the ingestion background jobs, connect to Cassandra/Kafka, call external railway/weather services, retrain models, or execute cleanup scripts. The available bundled Python environment lacks the service dependencies, including FastAPI, scikit-learn, joblib, httpx, APScheduler, Cassandra, and Kafka clients. Full Python service and model execution therefore remains unverified.
- No application source was changed. Only review documentation was added. Existing user changes were preserved.

## 2. Repository map

| Location | Actual role |
| --- | --- |
| `frontend/src/pages/dashboard.html` | Main dashboard shell, CDN libraries, and script loading order. |
| `frontend/src/js/pages/dashboard.js` | Main application controller, view rendering, map animation, search, data adapters, charts, and local actions. More than 13,000 physical lines. |
| `frontend/src/js/core/liveTrainEngine.js` | Browser timetable simulation and deterministic delay generation. |
| `frontend/src/js/core/reschedulingEngine.js` | Rule-based recommendations, local applied-solution state, and illustrative cascade charts. |
| `frontend/src/js/core/analyticsEngine.js` | Aggregated simulation metrics mixed with fixed example statistics. |
| `frontend/src/js/core/weatherEngine.js` | Direct Open-Meteo requests, station coordinate lookup, five-minute cache, and weather UI. |
| `frontend/src/js/pages/departments/` | Four department consoles using browser-local state and generated/demo records. |
| `backend/server.js` | Requires the Express application. |
| `backend/src/app.js` | Actual Node backend: static assets, processed JSON APIs, Python proxies, cascade and energy calculations. |
| `backend/src/services/ai/` | Four small rule/formula services; these JavaScript services do not load the Python model artifacts. |
| `ingestion/main.py` | FastAPI ingestion entry point and recurring/background job setup. |
| `ingestion/api_routes.py` | API registry, polling, Cassandra response vault, AI/ETA routes, and embedded admin dashboards. |
| `ingestion/*_service.py` | Weather requests and defect/dispatch/ETA inference helpers. |
| `ingestion/telemetry_engine.py` | Generated train running state and station boards for fixed corridors. |
| `ingestion/railway_iot_sensors.py` | Randomized readings for six sensor families across five predefined corridors. |
| `processor/main.py` | Python Kafka consumer, proximity checks, and Cassandra writes. |
| `rag_engine/app.py` | Separate FastAPI incident/advisory service with keyword rule retrieval, formulas, optional Gemini, and in-memory incident/savings state. |
| `data_manager.py`, `colab_step*.py` | Synthetic classifier training data, preprocessing, scaling, training, and standalone inference. |
| `train_eta_predictor.py` | Synthetic ETA dataset generator and Gradient Boosting training. |
| `scenario_engine.py` | Three operating scenarios and baseline-versus-live track drift rules. |
| `models/` | Defect/dispatch classifiers, ETA regressor, scalers, and ETA feature order. |
| `scripts/ingest_real_datasets.js` | Converts raw files into dashboard indices and copies them to two directories. |
| `scripts/` | Dataset download, DB inspection/wipe, snapshot cleanup, scaffolding, and PDF-generation utilities. |
| `presentation/` | Presentation webpage, deck-generation source, images, and generated decks. |

Many files under backend controllers, middleware, models, routes, config, and tests are empty. Likewise, several frontend component/core/page files are placeholders. Folder names suggest a layered architecture that the running implementation has not yet adopted.

## 3. How the implemented pieces connect

```mermaid
flowchart TD
  Raw[Raw railway JSON and CSV files] --> Convert[Dataset conversion script]
  Convert --> Processed[data/processed JSON]
  Convert --> Static[frontend/src/data JSON copies]
  Processed --> Express[Express gateway :5000 default]
  Express --> Browser[Browser dashboard]
  Static --> Browser
  Browser --> Simulation[Browser train / delay / rescheduling engines]
  Browser --> Weather[Open-Meteo and geocoding services]
  Express --> Ingestion[Python ingestion :8000 option]
  Ingestion --> Models[Defect / dispatch / ETA model helpers]
  Sources[External API polling and generated sensors] --> Ingestion
  Ingestion --> Vault[Cassandra response vault]
  Ingestion --> Kafka[Kafka weather / GIS / master topics]
  Kafka --> Processor[Python stream processor]
  Processor --> Tables[Cassandra telemetry / weather / alerts]
  RAG[Separate RAG service :8000 option] --> Rules[Keyword rules and formulas]
  RAG --> Gemini[Optional Gemini API]
  RAG --> Memory[In-memory incidents and savings]
```

The two Python services are alternatives in the current launch configuration: both default to port 8000, and they expose different route sets. The batch launcher starts RAG; Docker starts ingestion. There is no unified Python application combining them, and Express does not proxy the RAG incident/correction routes.

The principal dashboard flow is largely browser-driven. It fetches datasets through Express or static JSON paths, initializes browser engines, and computes train status and recommendations locally. No calls to the RAG incident endpoints were found in the main dashboard or department modules.

## 4. Frontend behavior

### Entry and navigation

`frontend/src/index.html` redirects to login. Login accepts arbitrary credentials, creates `kavach_user_session` in localStorage, and redirects to the dashboard. Department switches prompt for passwords stored in dashboard JavaScript. These implement demonstration access flows, not server-enforced authentication.

The dashboard uses a hash-change listener and `switchNavView()` to render sections into `activeSubTabContainer`. Several older standalone pages immediately redirect to dashboard hash routes. Their page-specific JavaScript is therefore not the code driving the corresponding main-dashboard view.

The router maps `overview` to `live_map` before its later `overview` branch, making the normal overview renderer unreachable through that switch path.

### Live map and train search

The map uses Leaflet, static/manual corridor data, loaded GIS datasets, SVG train markers, route interpolation, camera following, tile-layer switching, geography labels, and route scrubbers. Train kinematics are simulated in the browser.

Search uses station aliases and ordered timetable stops to identify station pairs. The dataset conversion step derives some operational fields: platforms are assigned by train-number arithmetic, distance between stops is apportioned across total route distance, running days use naming/parity defaults, and Kavach status is assigned by type. Those fields should not be presented as externally observed operational facts.

### Simulation and analytics

`LiveTrainEngine` uses the timetable, current IST, train category, seeded pseudo-random values, and selected junction penalties to generate repeatable delays and status. It handles timetable day offsets and supplies running/halted/scheduled/completed states, position/progress, speed curves, and delay analytics.

`ReschedulingEngine` generates percentage-based delay savings for overtaking, speed elevation, and platform changes. `applySolution()` records a browser-memory object. It does not issue a backend command or alter the authoritative train state in `LiveTrainEngine`; refreshing the page also loses this record.

`AnalyticsEngine` combines computed values with fixed coverage, compliance, zone, train-type, and hourly figures. The zone list contains 16 entries despite comments describing 18 zones.

### Department consoles

| Console | Implemented UI |
| --- | --- |
| Station Master | Sixteen demonstration platforms, signal/route-lock toggles, E-TRB entries, caution orders, announcements, line-clear and emergency block actions. |
| Maintenance Engineer | Fleet and coach health, synthesized sensor details, inspections, track sections, work orders, and USFD visualizations. |
| Control Room | Animated string graph, TSR/PSR bulletin, priority/precedence examples, freight rakes, and disaster response actions. |
| Admin Superintendent | Safety/event recorder visualization, crew fitness examples, key-version labels, tower examples, and personnel/crew roster. |

These modules use local arrays and UI updates; no network calls were found in their source. For example, key rotation changes a generated key-version label rather than performing cryptographic key management.

## 5. Backend and data services

### Express

The gateway defaults to port 5000 and serves frontend files plus the entire `data` directory. It provides station lookup, train search/details, GIS files, maintenance samples, delay statistics, AI proxy routes, ETA proxy routes, a local cascade evaluator, and an energy estimate.

The backend imports four JavaScript AI services. Cascade and fuel are used by routes; conflict detection and rescheduling are imported but not invoked by the routes in this file. Fuel requests use the same hardcoded speed, weight, distance, and delay regardless of train number.

The wildcard route sends HTML for unknown GET paths, including unknown API paths. Health reports that Express is running; it does not verify Python, Kafka, Cassandra, or model availability.

### Ingestion and persistence

On startup, ingestion loads the registry, schedules API fetches, attempts a bulk dataset import, starts weather and train/sensor loops, and schedules infrastructure/master refreshes. Registry intervals can change weather/train loop timing.

The universal registry accepts arbitrary HTTP endpoints and an API key. It fetches responses and writes a normalized JSON payload to Cassandra. Despite `target_db` metadata, this path writes to `kavach.api_responses_vault`, not a dynamically selected typed table.

The vault writer deletes the existing partition for an API before inserting the new response. It behaves as a latest snapshot, not an append-only history. The universal fetcher calls this writer twice: once through the misleadingly named local-file function, then directly. Log messages can claim a local save and success even when Cassandra is unavailable.

Some error paths substitute the local railway-signals dataset for an unrelated failed API fetch. Response status remains `SUCCESS`, which hides provenance and upstream failure.

The separate master loader expects `india_railway_stations_master.json` and `india_railway_trains_master.json`; those filenames were absent from the reviewed `data/raw` folder, which contains `stations.json`, `trains.json`, and `schedules.json`. It publishes only the first 1,000 station features and 500 train features when its expected files exist.

### Kafka processor

The processor subscribes to `train-telemetry`, `railway-weather`, `railway-stations`, and `railway-tracks`. It handles weather and train telemetry; station and track messages have no corresponding processing branch. The master loader publishes `train-schedules`, which is not subscribed.

The current train telemetry loop builds a producer reference but does not publish its generated train packet to `train-telemetry`. Instead it writes through the generic Cassandra vault. Thus the main producer-to-consumer train stream is incomplete in the reviewed code.

The processor expects flat latitude/longitude/speed fields, while the generated train packet uses nested `coordinates` and `speed_kmh`. A shared contract is needed before connecting those paths. Proximity checks also compare against positions that never expire and do not account for track identity/direction. The alleged auto-brake action is a log/database value.

Parquet writing is explicitly disabled. If Cassandra is unavailable, there is no working local persistence fallback in that path despite the log message claiming one.

## 6. Dataset contents verified locally

| Processed dataset | Verified entries |
| --- | ---: |
| Stations | 8,990 |
| Train metadata | 5,208 |
| Train timetable index | 5,208 train keys |
| Track GeoJSON | 3,474 features |
| Level crossings | 3,308 features |
| Signal GeoJSON | 11 features |
| Earthquake GeoJSON | 287 features |
| Dashboard maintenance telemetry | 300 records |

The maintenance exporter deliberately takes 300 sample rows from a larger raw CSV. `delay_model.json` contains samples and grouped delay averages; it is a statistics document, not a serialized trained model. Raw source provenance, freshness, and real-world completeness were not independently verified.

The conversion script copies data into both `data/processed` and `frontend/src/data`. Large train/timetable files are therefore duplicated and require synchronized updates.

## 7. Machine learning and scenario logic

### Defect and dispatch classifiers

The training sequence is:

1. `data_manager.py`: makes several external summary requests, then synthesizes 50,000 sensor/operational rows using NumPy.
2. `colab_step2_data_cleaning.py`: aliases columns, imputes null values, clips ranges, and derives braking, headway, health, speed, and leapfrog features.
3. `colab_step3_split_and_scaling.py`: 80/20 split and `StandardScaler`, fitted on the training partition.
4. `colab_step4_model_training.py`: trains two `RandomForestClassifier` models, evaluates them, and saves joblib artifacts. Its description mentions XGBoost, but the implementation uses Random Forest for both tasks.
5. `colab_step5_live_inference.py`: loads artifacts, preprocesses a packet, predicts classes, and separately evaluates scenario/drift rules.
6. `ingestion/ai_service.py`: exposes a similar inference flow for FastAPI, with heuristic fallbacks.

The 16 inference features include weather temperature, vibration, kurtosis, rail temperature, axle load, flaw depth, spacing, speeds, section distance, braking distance, headway, health index, speed ratios/difference, and leapfrog margin.

Targets are generated by rules rather than independently observed incidents. Gauge width and DAS intrusion affect generated defect labels but are excluded from the 16 model features. This creates labels that cannot always be inferred from the provided inputs. High held-out scores on this synthetic distribution would not by themselves demonstrate real operational performance.

The classifier predicts only Safety Hold, Speed Up, and Leapfrog. Scenario 3 exists as a separate rule function; it is not a fourth dispatch-model class.

### ETA model

`train_eta_predictor.py` generates 60,000 synthetic sectional journeys. A `GradientBoostingRegressor` predicts sectional delay using 14 features covering distance, timetable duration, current delay, priority, speed, signals, TSR, visibility/rain, congestion, preceding delay, hour/day, and junction status. It saves a model, scaler, and feature-name JSON.

`ingestion/eta_service.py` propagates predicted sectional delay over upcoming stops and adds it to timetable times. The ETA API supplies fixed/example current delay, weather, TSR, and congestion values rather than reading the generated live train state. The service ignores timetable day offsets when parsing times, uses host-local naive datetimes, and appends `Z` to some host-local timestamps. Overnight/multiday routes and deployment timezone changes need correction.

Confidence is returned as 96.5% and a ±1.9-minute margin regardless of model load state or input. The model-name string also includes a fixed R² claim. These values are not calculated prediction intervals.

### Scenario rules

- Scenario 1: permits speed elevation when track-health, temperature, flaw, and speed conditions pass; estimates time saved from a velocity change.
- Scenario 2: compares a local train's next-station traversal against a following train's arrival and a five-minute buffer.
- Scenario 3: relaxes an example restriction when visibility and selected track measures pass fixed thresholds.
- Drift inspection compares live values to hardcoded healthy baseline constants. It does not load an actual multiyear track history.

## 8. RAG service behavior

The active retrieval implementation scans keywords against five rules embedded in Python and returns up to two strings. Although a vector database directory exists in raw data, `rag_engine/app.py` does not open ChromaDB, build embeddings, or query that directory.

The service computes braking/headway and resistance estimates, evaluates sensor thresholds, creates illustrative economic comparisons, and optionally requests Gemini when `GEMINI_API_KEY` exists. Otherwise it produces fixed-template directives. The optional Gemini package is not declared in its requirements file.

Incidents and cumulative savings live in process memory, with nonzero demonstration totals seeded on startup. Resolution removes an incident and increments totals. Resolving a nonexistent incident still adds 18 minutes and INR 24,000, so retries or arbitrary train numbers can inflate the ledger. There is no durable audit trail, idempotency, authenticated clearance, or physical repair verification in that operation.

The rule text and references are hardcoded assertions. This review did not validate those rules against official current documents or establish any SIL/RDSO certification. The API's certification strings should be treated as unsupported application labels.

## 9. Findings, ordered by impact

| Priority | Finding and evidence | Required correction |
| --- | --- | --- |
| High | **AI failure becomes an all-clear response.** `backend/src/app.js:45` imports undeclared and locally absent `node-fetch`; its catch at line 54 returns `SUCCESS`, model-loaded true, 100% track health, and speed elevation. A local request containing 40 mm flaw depth and 85°C rail temperature returned that response. | Use declared/native HTTP support, timeouts and upstream status handling; explicitly return unavailable/degraded state. Never invent a safe prediction on failure. |
| High | **No server authentication or authorization.** Login accepts arbitrary credentials; department passwords are public browser code. Registry management, DB sync/inspection, and incident mutation routes lack authorization checks. | Implement server identity and role checks, then enforce them on all protected routes. |
| High | **Scenario 1 does not enforce its own computed headway.** A 0.1 km gap was authorized although the function computed 0.98 km safe headway. A stopped train can also trigger division by zero in its time-saving formula. | Validate positive speeds and enforce spacing, permitted speed, and other required constraints before authorizing. |
| High | **RAG correction/directives bypass important input constraints.** `max_permissible_speed_kmh` is not used by generated delay-recovery directives, which can recommend a fixed 130 km/h. Low visibility records a caution while leaving the track-safe flag true. `/correct-delay` has no track/headway check. | Separate structural health from movement authorization, consume all restrictions, and return bounded advisory results. |
| High | **API polling allows server-side requests to arbitrary HTTP targets.** The registry has no access control or destination validation. Keys are returned by registry APIs, and Express exposes the entire data folder containing the registry. | Protect registry operations, restrict request targets/redirects, redact credentials, and expose only intended public datasets. |
| Medium | **Launcher and gateway disagree on the Python service.** Batch launches RAG at 8000; gateway requests ingestion AI/ETA routes. RAG correction/incident routes have no Express proxy. | Choose and document one service layout, or assign separate ports and explicit routes to both. |
| Medium | **Build and tests fail.** Root `build` invokes a missing frontend `build` script. Both Jest files contain zero tests. | Define a real build and add behavior tests for the public contracts and critical rules. |
| Medium | **Declared Python/container setup cannot reproduce model serving.** Root/ingestion requirements omit joblib, numpy, pandas and scikit-learn; ingestion's container context does not include root model artifacts. | Provide complete pinned service dependencies and explicit model packaging/mounts. |
| Medium | **Station data is truncated in gateway mode.** `/api/v1/stations` returns 100 rows without a query; dashboard accepts that response as its full station catalog. Local response confirmed total 8,990 / returned 100. | Add explicit catalog/pagination APIs or fetch the full station index for initialization. |
| Medium | **Partial AI packets crash preprocessing.** The rescheduling-page packet supplies four operational fields, but preprocessing indexes absent `weather_temp_c` before `fillna`. Isolated execution reproduced `KeyError`. Numeric strings from `.toFixed()` in the track-sensor page also need conversion before arithmetic. | Validate/coerce a typed packet and create defaults for absent columns before engineering. |
| Medium | **Platform collision checks are inconsistent and incorrect.** Node checks exact ETA string equality instead of its stated 15-minute window; 10:00 and 10:05 on the same platform produced no conflict. Python resource planning treats any repeated platform as a conflict without an occupancy interval. | Share a timestamp/occupancy model and test overlap with clearance buffers and date rollover. |
| Medium | **Zone filtering is always true.** `analyticsEngine.js:175` contains `... || true`. A WR fixture appeared in NR results. Grid records also omit zone, so removing the condition alone is insufficient. | Preserve zone in status/grid objects and filter by the selected zone. |
| Medium | **Train streaming integration is incomplete.** Current telemetry does not publish to the consumed train topic; packet fields differ from consumer expectations. Some subscribed topics are ignored. | Establish one event schema, wire the producer, and implement/retire topic handlers deliberately. |
| Medium | **Storage acknowledges misleading success and overwrites history.** Vault deletes before insertion, writes twice per fetch, and failed sources can be replaced with unrelated signal data. | Define snapshot/history semantics; propagate write/fetch failures and preserve source identity. |
| Medium | **Savings and dispatch outcomes are demonstration assumptions.** Repeated unknown-incident resolution adds money; optimized delays and several benefits are fixed. Browser apply changes only memory. | Use durable action records, idempotency, observed outcomes, and explicit estimated/simulated labels. |
| Medium | **User input is inserted into HTML templates.** Work-order fields enter `innerHTML` and some inline handler strings without escaping. | Render untrusted values as text, use DOM event listeners, and validate any stored values. |
| Lower | **Unknown APIs return HTML with HTTP 200.** Confirmed against `/api/v1/does-not-exist`. | Place a JSON API 404 handler before page fallback. |
| Lower | **Environment configuration is disconnected.** `.env.example` describes port 3000/Mongo/JWT settings, but app.js defaults to 5000 and does not load dotenv. Grafana also publishes port 3000. | Align the environment template, runtime configuration, and launch instructions. |
| Lower | **Periodic coroutine scheduling needs correction.** APScheduler jobs are synchronous lambdas calling `asyncio.create_task`; default executor execution can lack a running event loop. This was found by source inspection, not runtime reproduction. | Schedule coroutine functions directly and implement clean shutdown. |
| Lower | **Container stack includes unused infrastructure.** Compose starts Spark, Flink and Grafana, but no submitted Spark/Flink jobs or Grafana provisioning were found; Express/RAG are absent from Compose. Backend image also lacks the root frontend/data paths it serves. | Make the deployment match the implemented architecture and add readiness checks. |

## 10. Verification results

| Check | Result |
| --- | --- |
| JavaScript syntax | 81 files passed `node --check`. |
| Python syntax | 31 files parsed with `ast.parse`; one docstring escape warning. |
| Inline JavaScript syntax | 13 scripts passed compilation. |
| Existing Jest suites | Failed: two suites, zero tests; each reports that a suite must contain at least one test. |
| Root build | Failed: frontend workspace is missing script `build`. |
| Express `/health` | HTTP 200; does not verify dependencies. |
| Express stations catalog | HTTP 200; only 100 of 8,990 stations returned without query. |
| Express unknown API | HTTP 200 with HTML. |
| Express AI with hazardous input and missing HTTP dependency | HTTP 200, `Safe`, 100% health, speed-elevation directive. |
| Platform overlap fixture | Same platform, five minutes apart: no conflict returned. |
| Zone fixture | Wrong-zone train included. |
| Scenario 1 fixture | Authorized 0.1 km gap despite computed 0.98 km headway. |
| Partial inference packet | `KeyError: weather_temp_c`. |
| RAG low-visibility fixture | Caution alarm with track-safe flag still true. |
| Full Python / Docker / database / external integration | Not run; not certified by this review. |

The gateway smoke check used an ephemeral loopback listener and shut it down afterward. Focused Python checks extracted individual functions/classes to avoid model loading, external services, or startup side effects. These checks confirm specific behavior; they are not an end-to-end validation of the railway system.

## 11. Recommended implementation sequence

1. Make the runtime reproducible: select ports/services, repair the build, declare dependencies, package models, and replace fake-success proxy responses.
2. Introduce a shared data contract for source, simulation status, timestamps, station/train IDs, telemetry, ETA, restrictions, and action results.
3. Add server authentication/authorization, protect registry/DB operations, and remove client-side credentials and HTML injection paths.
4. Correct and test the demonstrated headway, missing-input, station catalog, platform occupancy, zone, and overnight ETA defects.
5. Wire telemetry through the chosen Kafka/storage path; distinguish latest snapshots from event history and persist incidents/actions idempotently.
6. Connect dashboard actions to verified backend workflows with observable outcomes; label estimated savings and simulated state clearly.
7. Validate models on independent measured data, include all target-driving inputs, and publish saved evaluation reports rather than fixed confidence strings.
8. Split dashboard.js by feature and centralize configuration/API/error handling. Replace empty scaffolding with implemented modules or remove it when safe.

The strongest implemented foundation is the dashboard, dataset conversion/indexing, timetable simulation, and breadth of demonstrated railway workflows. The largest gap is consistent, verifiable integration between that UI, the two Python service paths, model serving, persistence, and operational authorization.
