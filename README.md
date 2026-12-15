# Weather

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
weather_api (Flask API, container port 5000; host port 5000 in this setup)
  ├── PostgreSQL
  ├── scheduler
  └── OpenWeatherMap
```

The frontend does not connect to PostgreSQL, store weather data, call OpenWeatherMap, or run a scheduler. It forwards browser API requests to the configured `API_BASE_URL`, keeping browser requests same-origin and avoiding a CORS requirement on the API.

## Run the API

Clone and configure [weather_api](https://github.com/jmcausey/weather_api) separately. Its installer can perform first-time setup:

```bash
git clone https://github.com/jmcausey/weather_api.git
cd weather_api
bash install.sh
```

The API must publish its container port to a host port reachable from the frontend container. In the current local setup, the API responds on `http://localhost:5000`; verify it with:

```bash
curl -i http://localhost:5000/api/v1/health
```

## Run the frontend

```bash
git clone https://github.com/jmcausey/weather.git
cd weather
cp .env.example .env
```

Set `API_BASE_URL` in `.env` to the reachable versioned API URL. For the API currently responding on host port 5000:

```dotenv
API_BASE_URL=http://host.docker.internal:5000/api/v1
DEFAULT_LOCATION=Athens, TX
APP_PORT=5003
```

Start the frontend:

```bash
docker compose up -d --build
```

Open `http://localhost:5003` (or the host port configured by `APP_PORT`).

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
| `API_BASE_URL` | `http://host.docker.internal:5000/api/v1` | Base URL of weather_api |
| `DEFAULT_LOCATION` | `Athens, TX` | Initial dashboard location |
| `APP_PORT` | `5003` | Host port for the frontend |
| `API_TIMEOUT` | `15` | Upstream request timeout in seconds |

## Development

```bash
python -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
API_BASE_URL=http://localhost:5000/api/v1 flask --app app run --port 5003
```

The API reference and backend deployment instructions are maintained in [weather_api](https://github.com/jmcausey/weather_api).
