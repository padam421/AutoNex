<div align="center">

# 🚆 AutoNex — Project KAVACH

### AI-powered railway delay management, live simulation & ESP32 hardware telemetry

A Smart India Hackathon (SIH) project for the Indian railway network: a real-time control
dashboard with cascade-delay prediction, conflict detection and rescheduling, a 3D corridor
simulator, Python ML/streaming services, and a working model-train hardware rig
(ESP32 / ESP32-C3 / ESP32-CAM) that streams live sensor telemetry into the dashboard.

[![Source](https://img.shields.io/badge/Source-AutoNex-181717?style=for-the-badge&logo=github)](https://github.com/padam421/AutoNex)
[![CI](https://github.com/padam421/AutoNex/actions/workflows/ci.yml/badge.svg)](https://github.com/padam421/AutoNex/actions/workflows/ci.yml)

![JavaScript](https://img.shields.io/badge/JavaScript-ES6%2B-F7DF1E?logo=javascript&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express)
![Python](https://img.shields.io/badge/Python-3.11-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-Services-009688?logo=fastapi&logoColor=white)
![scikit-learn](https://img.shields.io/badge/scikit--learn-ML_Models-F7931E?logo=scikitlearn&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white)
![ESP32](https://img.shields.io/badge/ESP32-Hardware-000000?logo=espressif&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)

</div>

> ⚠️ **Scope note:** AutoNex is a hackathon / educational prototype. It is **not** an official
> Indian Railways or KAVACH (TCAS) system, is not safety-certified, and must not be used for
> real train operations. Station names/distances in the corridor demo beyond Balotra are
> illustrative, and the dashboard login is a demo screen (see [Known limitations](#known-limitations)).

## Table of contents

- [About](#about) · [Screenshots](#screenshots) · [Features](#features) · [Architecture](#architecture)
- [Tech stack](#tech-stack) · [Run locally](#run-locally) · [Environment variables](#environment-variables)
- [API overview](#api-overview) · [Hardware](#hardware) · [Repository structure](#repository-structure)
- [Testing](#testing) · [Known limitations](#known-limitations) · [Roadmap](#roadmap)
- [Contributing](#contributing) · [License](#license) · [Author](#author)

## About

**AutoNex** (internally *Project KAVACH*) explores how an AI layer could help railway
controllers anticipate and recover from delays. An Express gateway serves a multi-page
operations dashboard (live map, cascade-delay analysis, conflict alerts, analytics, weather,
fuel saving, track sensors) over processed Indian-railway datasets (stations, tracks,
schedules, crossings, signals). JavaScript AI services model cascade delays, conflicts,
rescheduling and fuel optimisation; Python services add ETA prediction (scikit-learn models
in [`models/`](models/)), a FastAPI ingestion/telemetry engine, a Kafka → Cassandra stream
processor, and a RAG-style incident-resolution service with optional Gemini reasoning.

The same repo carries the physical side of the demo: ESP32-family firmware for a model train
(speed encoder, MPU6050 vibration, MLX90614 temperature, acoustic/piezo, IR and front-range
sensors, camera), a live-hardware recorder, and portable 3D simulator pages that run offline.

## Screenshots

| 3D corridor dispatch | Railway simulator | Live hardware |
|---|---|---|
| ![Corridor dispatch preview](outputs/KAVACH-3D/Corridor%20dispatch%20preview.jpg) | ![Railway simulator preview](outputs/KAVACH-3D/Railway%20simulator%20preview.jpg) | ![Live hardware preview](outputs/KAVACH-3D/Live%20hardware%20preview.jpg) |

![Final KAVACH hardware demo](photos/10_final_working_kavach_hardware_demo.jpg)

More build photos and wiring guides live in [`photos/`](photos/) and [`outputs/`](outputs/).

## Features

| Area | What's implemented |
|---|---|
| 🖥️ Operations dashboard | Multi-page portal in [`frontend/src/pages/`](frontend/src/pages/): dashboard, live map (Leaflet), cascade delay, conflict alerts, analytics, weather, fuel saving, track sensor, train list/details, notifications, login |
| 🤖 Delay intelligence | Cascade-delay predictor, conflict detection, rescheduling engine and fuel optimizer in [`backend/src/services/ai/`](backend/src/services/ai/); ETA / cascade / simulate-event / fuel APIs on the Express gateway |
| 📈 ML models | Gradient-boosting ETA predictor training script ([`train_eta_predictor.py`](train_eta_predictor.py)) plus trained `model_eta_predictor`, `model_dispatch` and `model_defect` joblib models with scalers in [`models/`](models/); Colab step scripts for cleaning → scaling → training → live inference |
| 🐍 Python services | FastAPI ingestion engine ([`ingestion/`](ingestion/): telemetry, weather, GIS, IoT sensors), RAG/incident service ([`rag_engine/`](rag_engine/), optional Gemini), Kafka → Cassandra stream processor ([`processor/`](processor/)) |
| 🎮 3D simulators | Offline corridor-dispatch and tabletop railway simulators in [`outputs/KAVACH-3D/`](outputs/KAVACH-3D/) (42 km, three-train demo; loop-entry and overtake watching, delay-plan comparison), plus in-dashboard rail simulator/corridor pages |
| 🔌 Hardware rig | 16 ESP32 / ESP32-C3 / ESP32-CAM sketches in [`hardware/`](hardware/) — all-sensors MAIN board with packet replay, C3 live telemetry, wagon button, camera, and per-sensor test sketches with Hinglish guides |
| 📡 Live telemetry | Windows live-hardware gateway + Python recorder (`scripts/hardware_recorder.py`) storing sensor packets, connection events, camera health and JPEG frames in SQLite, viewable in the dashboard |
| 🗂️ Data & docs | Processed railway datasets in [`data/processed/`](data/processed/), SIH presentation decks, AI/ML guides (PDF), implementation plan and code inventory in [`docs/`](docs/) |

## Architecture

```mermaid
flowchart LR
    subgraph Client
        Dash["Dashboard pages<br/>HTML · Tailwind · Leaflet · Chart.js"]
        Sim["3D corridor / tabletop<br/>simulator (offline HTML)"]
    end
    subgraph Gateway
        API["Express gateway<br/>backend/src/app.js · :5000"]
        AI["JS AI services<br/>cascade · conflict · reschedule · fuel"]
    end
    subgraph Python
        RAG["rag_engine FastAPI · :8000<br/>incident resolution"]
        ING["ingestion FastAPI<br/>telemetry · weather · GIS"]
        PROC["processor<br/>Kafka → Cassandra"]
    end
    HW["ESP32 model train<br/>sensors + camera"] --> REC["Live-hardware recorder<br/>SQLite history"]
    REC --> Dash
    Dash --> API
    Sim --> Dash
    API --> AI
    API -->|"PYTHON_INGESTION_URL"| ING
    API --> RAG
    ING --> PROC
    DATA[("data/processed<br/>stations · tracks · schedules")] --> API
    ML[("models/*.joblib<br/>ETA · dispatch · defect")] --> ING
```

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | HTML, vanilla JavaScript, Tailwind CSS 3, Leaflet, Chart.js, Font Awesome |
| API gateway | Node.js 18+, Express 4, CORS, Helmet, express-rate-limit, JWT/bcryptjs (declared), ws |
| Python services | Python 3.11, FastAPI, Uvicorn, Pydantic, APScheduler, httpx |
| ML | scikit-learn (Gradient Boosting, Random Forest), pandas, NumPy, joblib |
| Streaming / data | Apache Kafka, Cassandra, Spark, Flink, Grafana (Docker Compose profile) |
| Hardware | ESP32, ESP32-C3, ESP32-CAM (Arduino sketches), MPU6050, MLX90614, HC-SR04 / VL53L0X, IR, piezo/acoustic sensors |
| Tooling | npm workspaces, Docker / Docker Compose, GitHub Actions, Jest + Node test runner |

## Run locally

**Prerequisites:** Node.js 18+ and npm. Python 3.10+ only for the Python services / hardware recorder.

```bash
git clone https://github.com/padam421/AutoNex.git
cd AutoNex
npm install

# Express gateway + dashboard (http://localhost:5000/pages/dashboard.html)
node backend/src/app.js
```

On Windows, [`run_kavach.bat`](run_kavach.bat) starts the Python service, the Express gateway
and opens the dashboard in one go.

Optional Python incident/RAG service (port 8000):

```bash
pip install -r rag_engine/requirements.txt
python -m uvicorn rag_engine.app:app --host 0.0.0.0 --port 8000
```

Optional full streaming profile (Kafka, Cassandra, Spark, Flink, Grafana, ingestion, processor):

```bash
docker compose up --build
```

The 3D simulators need no server: open
[`outputs/KAVACH-3D/Kavach Railway Simulator.html`](outputs/KAVACH-3D/Kavach%20Railway%20Simulator.html)
or the [corridor dispatch demo](outputs/KAVACH-3D/Kavach%20Corridor%20Dispatch.html) directly
in Chrome/Edge. Rebuild the stand-alone simulator after edits with
`node scripts/package-rail-simulator.cjs`.

> Note: the root `npm run dev` script runs the backend under nodemon plus a Tailwind watch;
> it does not serve the frontend by itself — the Express gateway above is the supported entry point.

## Environment variables

Copy [`.env.example`](.env.example) to `.env` and fill in your own values. Never commit `.env`.

| Variable | Used by | Purpose |
|---|---|---|
| `PORT` | Express gateway | Gateway port (default `5000`) |
| `PYTHON_INGESTION_URL` | Express gateway | Base URL of the Python ingestion/RAG service (default `http://localhost:8000`) |
| `GEMINI_API_KEY` | `rag_engine` | Optional — enables Gemini reasoning in incident resolution |
| `DATA_DIR` | Python services | Data directory for ingestion/processor |
| `KAFKA_BOOTSTRAP_SERVERS` | ingestion / processor | Kafka broker address |
| `CASSANDRA_HOST` | ingestion / processor | Cassandra host |
| `MAPPLS_API_KEY`, `MAPBOX_ACCESS_TOKEN`, `OPENWEATHERMAP_API_KEY`, `RAILWAY_API_KEY` | Optional integrations | Map / weather / railway API keys |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | Backend (declared) | Auth configuration for a future real auth implementation |
| `KAVACH_WIFI_PASSWORD` | Hardware sketches | Set in a local, git-ignored `kavach_wifi_local.h` copied from [`hardware/kavach_wifi_local.example.h`](hardware/kavach_wifi_local.example.h) — never commit the real password |

## API overview

Express gateway (`backend/src/app.js`, default `:5000`):

| Endpoint | Description |
|---|---|
| `GET /health` | Gateway health |
| `GET /api/v1/stations`, `GET /api/v1/trains/search`, `GET /api/v1/trains/:number` | Station / train lookup over processed data |
| `GET /api/v1/gis/tracks` · `/crossings` · `/signals` · `/earthquakes` | GIS layers for the live map |
| `GET /api/v1/delays/model`, `GET /api/v1/maintenance/telemetry` | Delay model & maintenance telemetry |
| `GET /api/v1/eta/predict/:number`, `GET /api/v1/eta/station/:code`, `GET /api/v1/eta/resource-planning/:code` | ETA prediction & resource planning |
| `POST /api/v1/ai/predict`, `GET /api/v1/ai/scenarios/live` | AI prediction / live scenarios (proxied to Python service) |
| `POST /api/v1/eta/cascade/evaluate`, `POST /api/v1/eta/simulate-event` | Cascade-delay evaluation & event simulation |
| `GET /api/v1/fuel/optimize/:number` | Fuel optimisation |

Python RAG service (`rag_engine/app.py`, default `:8000`): `GET /api/v1/health`,
`POST /api/v1/correct-delay`, `POST /api/v1/ingest-telemetry`, `POST /api/v1/analyze-incident`,
`POST /api/v1/resolve-incident`, `POST /api/v1/resolve-loop`, `GET /api/v1/network/status`.

## Hardware

Firmware lives in [`hardware/`](hardware/) — start with
[`hardware/kavach_all_sensors_usb/`](hardware/kavach_all_sensors_usb/) (MAIN board, Hinglish
guide included), `kavach_c3_live`, `kavach_c3_wagon_button` and `kavach_camera_test`.
Before compiling a train Wi-Fi sketch from a fresh checkout, copy
[`hardware/kavach_wifi_local.example.h`](hardware/kavach_wifi_local.example.h) into the sketch
folder as `kavach_wifi_local.h` and set your own hotspot password (same on each board);
Git ignores these local files. Live-hardware recording and replay behaviour are described in
the simulator pages and `scripts/hardware_recorder.py`.

## Repository structure

```text
AutoNex/
├── frontend/          # Dashboard pages, JS, Tailwind config, simulator tests
├── backend/           # Express gateway (src/app.js) + JS AI services
├── rag_engine/        # FastAPI incident-resolution / RAG service
├── ingestion/         # FastAPI telemetry, weather, GIS ingestion engine
├── processor/         # Kafka → Cassandra stream processor
├── hardware/          # ESP32 / ESP32-C3 / ESP32-CAM firmware sketches
├── models/            # Trained scikit-learn models (joblib) + scalers
├── data/              # Processed railway datasets & API registry
├── outputs/           # Portable 3D simulators, previews, pitch deck
├── photos/            # Hardware build photos & illustrated guides
├── presentation/      # SIH decks and presentation site
├── docs/              # Code inventory & project review
├── scripts/           # Recorder, packaging, data & guide generators
├── docker-compose.yml # Kafka/Cassandra/Spark/Flink/Grafana profile
└── run_kavach.bat     # Windows one-click launcher
```

## Testing

```bash
# Deterministic simulator motion / sensor / dispatch checks
node --test frontend/tests/rail-simulator.test.cjs frontend/tests/rail-corridor.test.cjs
```

Backend Jest test files exist under `backend/tests/` but are currently empty placeholders —
see [Known limitations](#known-limitations).

## Known limitations

- **Demo authentication:** the login page accepts any ID/password for demonstration; the
  backend auth routes/controllers are empty placeholders. Do not deploy as-is.
- **Prototype data & claims:** datasets are processed/snapshot data, some corridor names and
  distances are illustrative, and ML/AI outputs are experimental — not operational advice.
- **No hosted live demo** is currently linked; run locally or open the offline simulators.
- Some declared dependencies/config (e.g. MongoDB, JWT) are not yet wired into the gateway,
  and the Docker Compose profile is a heavyweight local experiment, not a production stack.

## Roadmap

- [ ] Real authentication (wire JWT/bcrypt, protect dashboard routes)
- [ ] Fill in backend unit/integration tests and make CI cover gateway + Python syntax
- [ ] Host a public demo (static simulators + gateway) and link it here
- [ ] Trim repository size (dedupe datasets/decks, move scratch/outputs to releases)
- [ ] Document each hardware sketch with wiring + flashing steps
- [ ] Publish model cards: training data, features and measured metrics for `models/`

## Contributing

Contributions are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md). Please open an issue
before large changes, and never commit `.env` files, Wi-Fi passwords or API keys.
Security reports: see [SECURITY.md](SECURITY.md).

## License

Released under the [MIT License](LICENSE).

## Author

**Padam Kishore** — B.Tech CSE (AI & ML), Sir Padampat Singhania University, Udaipur.

[![GitHub](https://img.shields.io/badge/GitHub-padam421-181717?logo=github)](https://github.com/padam421)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Padam_Kishore-0A66C2?logo=linkedin&logoColor=white)](https://www.linkedin.com/in/padam-kishore-031b8b377/)
