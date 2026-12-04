"""Restrict the public Railway origin to the Netlify proxy and simulator."""
from os import environ
from secrets import compare_digest

from starlette.responses import JSONResponse

from app.main import app as simoa_app


def read_secret(name: str) -> bytes:
    value = environ.get(name, "").strip()
    if len(value) < 32:
        raise RuntimeError(f"{name} debe contener al menos 32 caracteres.")
    return value.encode()


proxy_key = read_secret("SIMOA_PROXY_KEY")
simulator_key = read_secret("SIMOA_SIMULATOR_TOKEN")


async def app(scope, receive, send):
    if scope["type"] != "http":
        await simoa_app(scope, receive, send)
        return

    headers = dict(scope["headers"])
    is_healthcheck = scope["method"] == "GET" and scope["path"] == "/api/health"
    is_simulator = (
        scope["method"] == "GET"
        and scope["path"] in ("/api/simulador/tick-batch", "/api/simulador/tick-payload")
        and compare_digest(headers.get(b"x-simulator-token", b""), simulator_key)
    )
    if is_healthcheck or is_simulator or compare_digest(headers.get(b"x-simoa-proxy-key", b""), proxy_key):
        await simoa_app(scope, receive, send)
        return

    response = JSONResponse({"detail": "Acceso a la demostración por Netlify"}, status_code=403)
    await response(scope, receive, send)
