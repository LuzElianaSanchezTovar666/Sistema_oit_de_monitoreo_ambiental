from typing import Any, Dict, Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel, Field

from ..dependencies import require_roles
from ..services.virtual_simulator import virtual_simulator_service

router = APIRouter(prefix="/api/simulador", tags=["Simulador IoT y Metadatos"])


class SimulatorControlRequest(BaseModel):
    action: Literal["start", "pause", "stop", "reset", "configure"]
    ubicacion_id: Optional[str] = None
    dispositivo_id: Optional[str] = None
    sensor_id: Optional[str] = None
    intervalo_segundos: Optional[int] = Field(default=None, ge=2, le=300)
    escenario: Optional[str] = None
    semilla: Optional[int] = None


@router.get(
    "/metadatos",
    summary="Catálogo oficial de metadatos técnicos de sensores y ESP32",
)
def get_hardware_metadata(
    _current_user: Dict[str, Any] = Depends(
        require_roles("Administrador", "Operador", "Técnico", "Supervisor")
    ),
):
    return {"items": virtual_simulator_service.get_hardware_metadata()}


@router.get(
    "/estado",
    summary="Estado del simulador de sensores virtuales y escenarios disponibles",
)
def get_simulator_status(
    _current_user: Dict[str, Any] = Depends(
        require_roles("Administrador", "Operador", "Técnico", "Supervisor")
    ),
):
    return virtual_simulator_service.get_status()


@router.post(
    "/control",
    summary="Iniciar, pausar, detener o configurar los simuladores virtuales (Administrador y Técnico)",
)
def control_simulator(
    payload: SimulatorControlRequest,
    _current_user: Dict[str, Any] = Depends(require_roles("Administrador", "Técnico")),
):
    return virtual_simulator_service.control(
        action=payload.action,
        ubicacion_id=payload.ubicacion_id,
        dispositivo_id=payload.dispositivo_id,
        sensor_id=payload.sensor_id,
        intervalo_segundos=payload.intervalo_segundos,
        escenario=payload.escenario,
        semilla=payload.semilla,
    )


@router.get(
    "/tick-payload",
    summary="Endpoint local restringido a loopback para que Node-RED obtenga la siguiente lectura virtual",
)
def get_nodered_tick_payload(request: Request):
    client_host = request.client.host if request.client else ""
    if client_host not in ("127.0.0.1", "::1", "::ffff:127.0.0.1", "localhost", "testclient"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Acceso restringido exclusivamente al entorno local ({client_host}).",
        )
    return virtual_simulator_service.generate_reading()
