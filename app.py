"""Thin web frontend for the standalone weather_api service."""
import os
from urllib.parse import urlencode

import requests
from flask import Flask, Response, jsonify, render_template, request

app = Flask(__name__)
API_BASE_URL = os.getenv("API_BASE_URL", "http://host.docker.internal:5002/api/v1").rstrip("/")
DEFAULT_LOCATION = os.getenv("DEFAULT_LOCATION", "Athens, TX")
TIMEOUT = float(os.getenv("API_TIMEOUT", "15"))


@app.get("/")
def index():
    return render_template("index.html", default_location=DEFAULT_LOCATION)


@app.route("/api/v1/", defaults={"path": ""}, methods=["GET", "POST", "DELETE"])
@app.route("/api/v1/<path:path>", methods=["GET", "POST", "DELETE"])
def api_proxy(path):
    """Forward browser requests to weather_api; keep API CORS and secrets server-side."""
    target = f"{API_BASE_URL}/{path}"
    if request.query_string:
        target = f"{target}?{request.query_string.decode('utf-8')}"
    try:
        upstream = requests.request(
            request.method,
            target,
            json=request.get_json(silent=True) if request.method in {"POST", "PUT", "PATCH"} else None,
            headers={"Accept": "application/json"},
            timeout=TIMEOUT,
        )
    except requests.RequestException as exc:
        return jsonify({"error": "Weather API is unavailable", "detail": str(exc)}), 502
    excluded = {"content-encoding", "content-length", "transfer-encoding", "connection"}
    headers = [(key, value) for key, value in upstream.headers.items() if key.lower() not in excluded]
    headers.append(("Cache-Control", "no-store"))
    return Response(upstream.content, status=upstream.status_code, headers=headers)


@app.get("/health")
def health():
    try:
        response = requests.get(f"{API_BASE_URL}/health", timeout=TIMEOUT)
        return (jsonify({"frontend": "ok", "api": response.json()}), response.status_code)
    except (requests.RequestException, ValueError) as exc:
        return jsonify({"frontend": "ok", "api": "unavailable", "detail": str(exc)}), 502


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.getenv("PORT", "5000")))
