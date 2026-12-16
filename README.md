# Weather
<img width="1152" height="864" alt="Gemini_Generated_Image_8f9500f82945462c" src="https://github.com/user-attachments/assets/fc117bac-96f7-4ac7-8601-6130f17e0ee8" />

A lightweight web frontend for [jmcausey/weather_api](https://github.com/jmcausey/weather_api).

This repository contains only the dashboard and a small same-origin HTTP proxy. **All weather functionality and data live in `weather_api`**: PostgreSQL, OpenWeatherMap access, current-weather collection, forecasts, history, scheduled jobs, and sensor ingestion.

## Architecture

```text
Browser
  │
  ▼
weather frontend (Flask + static HTML/CSS/JS)
  │  /api/v1/* proxy
  ▼
weather_api (Flask API, port 5000 in container)
  ├── PostgreSQL
  ├── scheduler
  └── OpenWeatherMap
```

The frontend does not connect to PostgreSQL, store weather data, call OpenWeatherMap, or run a scheduler. It forwards browser API requests to the configured `API_BASE_URL`, keeping browser requests same-origin and avoiding a CORS requirement on the API. Location search uses the canonical GeoNames-backed `/api/v1/locations` endpoint. On startup, the dashboard reads `/api/v1/config` and uses `weather_api`’s `CURRENT_LOCATION` unless `DEFAULT_LOCATION` is explicitly set for the frontend.

## Run the API

Clone and configure [weather_api](https://github.com/jmcausey/weather_api) separately. Its installer can perform first-time setup:

```bash
git clone https://github.com/jmcausey/weather_api.git
cd weather_api
bash install.sh
```

The API's Docker Compose deployment publishes port `APP_PORT` on the host (currently `5002` in its example configuration). Confirm that this is the port in use.

## Run the frontend

```bash
git clone https://github.com/jmcausey/weather.git
cd weather
cp .env.example .env
```

Set `API_BASE_URL` in `.env` to the reachable versioned API URL. With the default API Compose configuration:

```dotenv
API_BASE_URL=http://host.docker.internal:5002/api/v1
DEFAULT_LOCATION=
APP_PORT=5003
```

Start the frontend:

```bash
docker compose up -d --build
```

Open [http://localhost:5003](http://localhost:5003).

The frontend container uses `host.docker.internal` (mapped to the Docker host gateway on Linux) to reach the API's published host port. If the API is on another machine or hostname, set `API_BASE_URL` to that address instead.

## Features

- Current conditions and observation details
- Forecast periods
- Historical weather observations with location filtering
- Location search backed by the API location catalog
- Scheduled collection-job listing, creation, manual run, and deletion
- API connection status and refresh controls

## Configuration

| Variable | Default | Purpose |
|---|---|---|
| `API_BASE_URL` | `http://host.docker.internal:5002/api/v1` | Base URL of weather_api |
| `DEFAULT_LOCATION` | empty | Optional frontend override; otherwise uses weather_api `CURRENT_LOCATION` |
| `APP_PORT` | `5003` | Host port for the frontend |
| `API_TIMEOUT` | `15` | Upstream request timeout in seconds |

## Development

```bash
python -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
API_BASE_URL=http://localhost:5002/api/v1 flask --app app run --port 5003
```

The API reference and backend deployment instructions are maintained in [weather_api](https://github.com/jmcausey/weather_api).
