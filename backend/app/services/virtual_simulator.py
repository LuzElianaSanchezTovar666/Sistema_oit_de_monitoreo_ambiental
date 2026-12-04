from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
import json
import logging
import math
import os
import random
import threading
import urllib.request
from typing import Any, Dict, List, Optional

from ..database import db_cursor

logger = logging.getLogger("simoa.virtual_simulator")

NODERED_BASE_URL = os.getenv("SIMOA_NODERED_URL", "http://127.0.0.1:1880").rstrip("/")
SIMULATOR_SHARED_TOKEN = os.getenv("SIMOA_SIMULATOR_TOKEN", "").strip()

SCENARIOS_CATALOG: List[Dict[str, str]] = [
    {"id": "NORMAL", "label": "Condiciones normales", "description": "Ciclo día/noche estable dentro del rango ideal de la zona."},
    {"id": "TEMP_ALTA", "label": "Temperatura superior al umbral", "description": "Aumento térmico gradual por encima del límite máximo."},
    {"id": "TEMP_BAJA", "label": "Temperatura inferior al umbral", "description": "Descenso térmico nocturno por debajo del límite mínimo."},
    {"id": "HUM_ALTA", "label": "Humedad elevada", "description": "Exceso de humedad por nebulización prolongada."},
    {"id": "HUM_BAJA", "label": "Humedad insuficiente", "description": "Descenso progresivo de humedad por ventilación seca."},
    {"id": "DESCONEXION", "label": "Desconexión de dispositivo", "description": "Interrumpe transmisiones del nodo para activar detección de desconexión."},
    {"id": "PERDIDA_SENAL", "label": "Pérdida de señal WiFi", "description": "Simula señal débil (< -80 dBm) para advertencia preventiva."},
    {"id": "FALLO_SENSOR", "label": "Fallo de sensor", "description": "Envía lectura físicamente inválida para validar rechazo en cola DLQ."},
    {"id": "RECUPERACION", "label": "Recuperación de conexión", "description": "Restablece señal estable (-62 dBm) y lecturas normales."},
    {"id": "ANOMALIA_IA", "label": "Comportamiento ambiental anómalo", "description": "Cambio brusco multivariado para activar Isolation Forest / Z-Score."},
]

ZONE_CLIMATE_BASELINES: Dict[str, Dict[str, float]] = {
    "ubi-germ-01": {"temp_base": 24.0, "temp_amp": 2.4, "hum_base": 75.0, "hum_amp": 5.5},
    "ubi-cult-02": {"temp_base": 22.0, "temp_amp": 2.8, "hum_base": 65.0, "hum_amp": 6.0},
    "ubi-clim-03": {"temp_base": 23.5, "temp_amp": 3.4, "hum_base": 64.0, "hum_amp": 7.5},
    "ubi-fert-04": {"temp_base": 21.0, "temp_amp": 2.2, "hum_base": 58.0, "hum_amp": 5.0},
}

MODEL_PHYSICS: Dict[str, Dict[str, Any]] = {
    "DHT22": {"temp_min": -40.0, "temp_max": 80.0, "hum_min": 0.0, "hum_max": 100.0, "temp_dec": 1, "hum_dec": 1, "noise_t": 0.25, "noise_h": 0.6, "has_pres": False},
    "BME280": {"temp_min": -40.0, "temp_max": 85.0, "hum_min": 0.0, "hum_max": 100.0, "temp_dec": 2, "hum_dec": 2, "noise_t": 0.12, "noise_h": 0.4, "has_pres": True},
    "SHT31": {"temp_min": -40.0, "temp_max": 125.0, "hum_min": 0.0, "hum_max": 100.0, "temp_dec": 2, "hum_dec": 2, "noise_t": 0.08, "noise_h": 0.3, "has_pres": False},
}


@dataclass
class SimulatorState:
    status: str = "STOPPED"  # RUNNING | PAUSED | STOPPED
    scope: str = "ALL"  # ALL | ZONE | DEVICE | SENSOR
    ubicacion_id: str = "ubi-germ-01"
    dispositivo_id: str = ""
    dispositivo_codigo: str = "ESP32-INV-01"
    sensor_id: str = ""
    sensor_modelo: str = "SHT31"
    intervalo_segundos: int = 5
    escenario: str = "NORMAL"
    semilla: int = 2026
    step_counter: int = 0
    last_transmitted: Optional[Dict[str, Any]] = None
    last_transmission_utc: Optional[str] = None
    transmitting_sensor_ids: List[str] = field(default_factory=list)
    nodered_synced: bool = False
    nodered_error: Optional[str] = None
    _rng: random.Random = field(default_factory=lambda: random.Random(2026))


class VirtualSimulatorService:
    """Motor de simulación ambiental y control de sensores virtuales en Node-RED + Mosquitto."""

    def __init__(self) -> None:
        self._lock = threading.RLock()
        self._state = SimulatorState()

    def get_hardware_metadata(self) -> List[Dict[str, Any]]:
        with db_cursor() as cursor:
            cursor.execute(
                """
                SELECT modelo, categoria, fabricante, descripcion_tecnica,
                       magnitudes_json, unidades_json, rango_min_json, rango_max_json,
                       precision_detalle, resolucion_detalle, frecuencia_muestreo,
                       protocolo_comunicacion, interfaz_conexion, voltaje_operacion,
                       tiempo_respuesta, info_calibracion, ficha_tecnica_url
                FROM catalogo_hardware_metadatos
                ORDER BY FIELD(categoria, 'SENSOR', 'DISPOSITIVO'), modelo ASC
                """
            )
            rows = list(cursor.fetchall())
        result: List[Dict[str, Any]] = []
        for row in rows:
            result.append({
                "modelo": row["modelo"],
                "categoria": row["categoria"],
                "fabricante": row["fabricante"],
                "descripcion_tecnica": row["descripcion_tecnica"],
                "magnitudes": json.loads(row["magnitudes_json"]),
                "unidades": json.loads(row["unidades_json"]),
                "rango_min": json.loads(row["rango_min_json"]),
                "rango_max": json.loads(row["rango_max_json"]),
                "precision_detalle": row["precision_detalle"],
                "resolucion_detalle": row["resolucion_detalle"],
                "frecuencia_muestreo": row["frecuencia_muestreo"],
                "protocolo_comunicacion": row["protocolo_comunicacion"],
                "interfaz_conexion": row["interfaz_conexion"],
                "voltaje_operacion": row["voltaje_operacion"],
                "tiempo_respuesta": row["tiempo_respuesta"],
                "info_calibracion": row["info_calibracion"],
                "ficha_tecnica_url": row["ficha_tecnica_url"],
            })
        return result

    def _resolve_target(
        self,
        ubicacion_id: Optional[str] = None,
        dispositivo_id: Optional[str] = None,
        sensor_id: Optional[str] = None,
    ) -> Dict[str, Any]:
        with db_cursor() as cursor:
            if sensor_id:
                cursor.execute(
                    """
                    SELECT s.id_sensor, s.identificador, s.modelo, s.estado AS sensor_estado,
                           s.es_virtual AS sensor_virtual,
                           d.id_dispositivo, d.codigo, d.nombre AS dispositivo_nombre,
                           d.ubicacion_id, d.es_virtual AS dispositivo_virtual,
                           u.temp_min, u.temp_max, u.hum_min, u.hum_max
                    FROM sensores s
                    INNER JOIN dispositivos d ON d.id_dispositivo = s.dispositivo_id
                    LEFT JOIN umbrales_alerta u ON u.sensor_id = s.id_sensor
                    WHERE s.id_sensor = %s
                    LIMIT 1
                    """,
                    (sensor_id,),
                )
                row = cursor.fetchone()
                if row:
                    return dict(row)

            if dispositivo_id:
                cursor.execute(
                    """
                    SELECT s.id_sensor, s.identificador, s.modelo, s.estado AS sensor_estado,
                           s.es_virtual AS sensor_virtual,
                           d.id_dispositivo, d.codigo, d.nombre AS dispositivo_nombre,
                           d.ubicacion_id, d.es_virtual AS dispositivo_virtual,
                           u.temp_min, u.temp_max, u.hum_min, u.hum_max
                    FROM dispositivos d
                    LEFT JOIN sensores s ON s.dispositivo_id = d.id_dispositivo AND s.estado = 'ACTIVO'
                    LEFT JOIN umbrales_alerta u ON u.sensor_id = s.id_sensor
                    WHERE d.id_dispositivo = %s
                    ORDER BY s.id_sensor ASC
                    LIMIT 1
                    """,
                    (dispositivo_id,),
                )
                row = cursor.fetchone()
                if row:
                    return dict(row)

            target_ubi = ubicacion_id or self._state.ubicacion_id
            cursor.execute(
                """
                SELECT s.id_sensor, s.identificador, s.modelo, s.estado AS sensor_estado,
                       s.es_virtual AS sensor_virtual,
                       d.id_dispositivo, d.codigo, d.nombre AS dispositivo_nombre,
                       d.ubicacion_id, d.es_virtual AS dispositivo_virtual,
                       u.temp_min, u.temp_max, u.hum_min, u.hum_max
                FROM dispositivos d
                LEFT JOIN sensores s ON s.dispositivo_id = d.id_dispositivo AND s.estado = 'ACTIVO'
                LEFT JOIN umbrales_alerta u ON u.sensor_id = s.id_sensor
                WHERE d.activo_administrativamente = 1
                  AND d.organizacion_id = 'org-simoa-demo'
                  AND (%s = '' OR d.ubicacion_id = %s)
                ORDER BY d.es_virtual DESC, d.codigo ASC, s.id_sensor ASC
                LIMIT 1
                """,
                (target_ubi, target_ubi),
            )
            row = cursor.fetchone()
            return dict(row) if row else {}

    def generate_reading(self, target: Optional[Dict[str, Any]] = None, at_utc: Optional[datetime] = None) -> Dict[str, Any]:
        """Genera una lectura física y ambientalmente coherente respetando el modelo de sensor."""
        with self._lock:
            resolved = target or self._resolve_target(
                ubicacion_id=self._state.ubicacion_id,
                dispositivo_id=self._state.dispositivo_id or None,
                sensor_id=self._state.sensor_id or None,
            )
            if not resolved or not resolved.get("codigo"):
                return {"skip": True, "reason": "No hay dispositivo disponible para simular."}

            scenario = self._state.escenario
            if scenario == "DESCONEXION":
                return {
                    "skip": True,
                    "codigo": resolved["codigo"],
                    "escenario": scenario,
                    "reason": "Escenario DESCONEXION activo: transmisiones suspendidas intencionalmente.",
                }

            now_utc = at_utc or datetime.now(timezone.utc)
            ubi_id = resolved.get("ubicacion_id") or self._state.ubicacion_id
            baseline = ZONE_CLIMATE_BASELINES.get(ubi_id, {"temp_base": 22.5, "temp_amp": 2.5, "hum_base": 65.0, "hum_amp": 6.0})
            modelo = resolved.get("modelo") or "DHT22"
            phys = MODEL_PHYSICS.get(modelo, MODEL_PHYSICS["DHT22"])

            self._state.step_counter += 1
            step = self._state.step_counter

            hour_dec = now_utc.hour + now_utc.minute / 60.0 + now_utc.second / 3600.0
            diurnal = math.sin((hour_dec - 8.5) * math.pi / 12.0)

            # Influencias suaves de ventilación, nebulización y riego
            ventilation_effect = -0.35 * max(0.0, diurnal)
            misting_effect = 1.4 if math.sin(step * 0.25) > 0.4 else -0.3
            irrigation_effect = 0.8 if (step % 12) in (2, 3, 4) else 0.0

            noise_t = self._state._rng.uniform(-phys["noise_t"], phys["noise_t"])
            noise_h = self._state._rng.uniform(-phys["noise_h"], phys["noise_h"])

            temp = baseline["temp_base"] + baseline["temp_amp"] * diurnal + ventilation_effect + noise_t
            hum = baseline["hum_base"] - baseline["hum_amp"] * diurnal + misting_effect + irrigation_effect + noise_h
            rssi = -64

            t_min = float(resolved["temp_min"]) if resolved.get("temp_min") is not None else 18.0
            t_max = float(resolved["temp_max"]) if resolved.get("temp_max") is not None else 28.0
            h_min = float(resolved["hum_min"]) if resolved.get("hum_min") is not None else 50.0
            h_max = float(resolved["hum_max"]) if resolved.get("hum_max") is not None else 80.0

            if scenario == "TEMP_ALTA":
                temp = t_max + 3.8 + abs(noise_t)
            elif scenario == "TEMP_BAJA":
                temp = t_min - 3.4 - abs(noise_t)
            elif scenario == "HUM_ALTA":
                hum = min(98.5, h_max + 9.2 + abs(noise_h))
            elif scenario == "HUM_BAJA":
                hum = max(18.0, h_min - 10.5 - abs(noise_h))
            elif scenario == "PERDIDA_SENAL":
                rssi = -88
            elif scenario == "RECUPERACION":
                rssi = -61
            elif scenario == "ANOMALIA_IA":
                temp = t_max + 6.5
                hum = max(15.0, h_min - 16.0)
            elif scenario == "FALLO_SENSOR":
                payload = {
                    "codigo": resolved["codigo"],
                    "sensor_id": resolved.get("id_sensor"),
                    "temperatura": round(temp, phys["temp_dec"]),
                    "humedad": 118.5,  # Fuera de rango físico [0, 100] -> cola DLQ
                    "rssi": rssi,
                    "timestamp": now_utc.isoformat(),
                    "simulado": True,
                    "origen": "sensor_virtual_nodered",
                }
                self._state.last_transmitted = payload
                self._state.last_transmission_utc = now_utc.isoformat()
                return payload

            temp = round(max(phys["temp_min"], min(phys["temp_max"], temp)), phys["temp_dec"])
            hum = round(max(phys["hum_min"], min(phys["hum_max"], hum)), phys["hum_dec"])

            payload: Dict[str, Any] = {
                "codigo": resolved["codigo"],
                "sensor_id": resolved.get("id_sensor"),
                "modelo": modelo,
                "temperatura": temp,
                "humedad": hum,
                "rssi": rssi,
                "timestamp": now_utc.isoformat(),
                "simulado": True,
                "origen": "sensor_virtual_nodered",
                "escenario": scenario,
            }
            if phys["has_pres"]:
                payload["presion"] = round(1012.4 + math.sin(step * 0.15) * 2.5, 2)

            self._state.last_transmitted = payload
            self._state.last_transmission_utc = now_utc.isoformat()
            return payload

    def _resolve_targets_for_scope(self) -> List[Dict[str, Any]]:
        """Resuelve todos los sensores activos dentro del alcance seleccionado (ALL, ZONE, DEVICE, SENSOR)."""
        with db_cursor() as cursor:
            base_sql = """
                SELECT s.id_sensor, s.identificador, s.modelo, s.estado AS sensor_estado,
                       s.es_virtual AS sensor_virtual,
                       d.id_dispositivo, d.codigo, d.nombre AS dispositivo_nombre,
                       d.ubicacion_id, d.es_virtual AS dispositivo_virtual,
                       u.temp_min, u.temp_max, u.hum_min, u.hum_max
                FROM sensores s
                INNER JOIN dispositivos d ON d.id_dispositivo = s.dispositivo_id
                LEFT JOIN umbrales_alerta u ON u.sensor_id = s.id_sensor
                WHERE d.activo_administrativamente = 1
                  AND d.organizacion_id = 'org-simoa-demo'
                  AND s.estado = 'ACTIVO'
            """
            params: List[Any] = []
            if self._state.scope == "SENSOR" and self._state.sensor_id:
                base_sql += " AND s.id_sensor = %s"
                params.append(self._state.sensor_id)
            elif self._state.scope == "DEVICE" and self._state.dispositivo_id:
                base_sql += " AND d.id_dispositivo = %s"
                params.append(self._state.dispositivo_id)
            elif self._state.scope == "ZONE" and self._state.ubicacion_id:
                base_sql += " AND d.ubicacion_id = %s"
                params.append(self._state.ubicacion_id)

            base_sql += " ORDER BY d.es_virtual DESC, d.codigo ASC, s.id_sensor ASC"
            cursor.execute(base_sql, tuple(params))
            return [dict(r) for r in cursor.fetchall()]

    def generate_batch_readings(self, at_utc: Optional[datetime] = None) -> Dict[str, Any]:
        """Genera un lote de lecturas simultáneas para todos los sensores activos dentro del alcance."""
        with self._lock:
            targets = self._resolve_targets_for_scope()
            if not targets:
                self._state.transmitting_sensor_ids = []
                return {"skip": True, "readings": [], "reason": "No hay sensores activos en el alcance seleccionado."}

            readings: List[Dict[str, Any]] = []
            active_ids: List[str] = []
            for idx, tgt in enumerate(targets):
                # En alcance múltiple, solo el primer nodo aplica el escenario de fallo/desconexión si así se desea,
                # o todos si se selecciona un dispositivo/sensor puntual.
                payload = self.generate_reading(target=tgt, at_utc=at_utc)
                if not payload.get("skip"):
                    readings.append(payload)
                    if tgt.get("id_sensor"):
                        active_ids.append(str(tgt["id_sensor"]))

            self._state.transmitting_sensor_ids = active_ids
            if not readings:
                return {"skip": True, "readings": [], "escenario": self._state.escenario}
            return {"skip": False, "readings": readings, "count": len(readings)}

    def _sync_nodered(self) -> None:
        """Sincroniza el estado del simulador con Node-RED (local o Railway vía SIMOA_NODERED_URL)."""
        with self._lock:
            activo = self._state.status == "RUNNING"
            body = json.dumps({
                "activo": activo,
                "scope": self._state.scope,
                "codigo": self._state.dispositivo_codigo,
                "intervalo_segundos": self._state.intervalo_segundos,
                "escenario": self._state.escenario,
            }).encode("utf-8")
            action = "iniciar" if activo else "detener"
            headers = {"Content-Type": "application/json"}
            if SIMULATOR_SHARED_TOKEN:
                headers["X-Simulator-Token"] = SIMULATOR_SHARED_TOKEN
            try:
                req = urllib.request.Request(
                    f"{NODERED_BASE_URL}/simoa/simulacion/{action}",
                    data=body,
                    headers=headers,
                    method="POST",
                )
                with urllib.request.urlopen(req, timeout=2.5) as _res:
                    self._state.nodered_synced = True
                    self._state.nodered_error = None
            except Exception as exc:
                self._state.nodered_synced = False
                self._state.nodered_error = str(exc)

    def control(
        self,
        action: str,
        scope: Optional[str] = None,
        ubicacion_id: Optional[str] = None,
        dispositivo_id: Optional[str] = None,
        sensor_id: Optional[str] = None,
        intervalo_segundos: Optional[int] = None,
        escenario: Optional[str] = None,
        semilla: Optional[int] = None,
    ) -> Dict[str, Any]:
        with self._lock:
            if semilla is not None and semilla != self._state.semilla:
                self._state.semilla = int(semilla)
                self._state._rng = random.Random(self._state.semilla)

            if scope in ("ALL", "ZONE", "DEVICE", "SENSOR"):
                self._state.scope = scope
            if ubicacion_id is not None:
                self._state.ubicacion_id = ubicacion_id
            if dispositivo_id is not None:
                self._state.dispositivo_id = dispositivo_id
            if sensor_id is not None:
                self._state.sensor_id = sensor_id
            if intervalo_segundos is not None:
                self._state.intervalo_segundos = max(2, min(300, int(intervalo_segundos)))
            if escenario is not None:
                valid_ids = {s["id"] for s in SCENARIOS_CATALOG}
                if escenario in valid_ids:
                    self._state.escenario = escenario

            target = self._resolve_target(
                ubicacion_id=self._state.ubicacion_id,
                dispositivo_id=self._state.dispositivo_id or None,
                sensor_id=self._state.sensor_id or None,
            )
            if target:
                self._state.ubicacion_id = target.get("ubicacion_id") or self._state.ubicacion_id
                self._state.dispositivo_id = target.get("id_dispositivo") or self._state.dispositivo_id
                self._state.dispositivo_codigo = target.get("codigo") or self._state.dispositivo_codigo
                self._state.sensor_id = target.get("id_sensor") or self._state.sensor_id
                self._state.sensor_modelo = target.get("modelo") or self._state.sensor_modelo

            if action == "start":
                self._state.status = "RUNNING"
                self._state.transmitting_sensor_ids = [
                    str(t["id_sensor"]) for t in self._resolve_targets_for_scope() if t.get("id_sensor")
                ]
            elif action == "pause":
                self._state.status = "PAUSED"
                self._state.transmitting_sensor_ids = []
            elif action == "stop":
                self._state.status = "STOPPED"
                self._state.transmitting_sensor_ids = []
            elif action == "reset":
                self._state.escenario = "NORMAL"
                self._state.step_counter = 0
                self._state._rng = random.Random(self._state.semilla)
                if self._state.status == "PAUSED":
                    self._state.status = "RUNNING"
                if self._state.status == "RUNNING":
                    self._state.transmitting_sensor_ids = [
                        str(t["id_sensor"]) for t in self._resolve_targets_for_scope() if t.get("id_sensor")
                    ]

            self._sync_nodered()
            return self.get_status()

    def get_status(self) -> Dict[str, Any]:
        with self._lock:
            with db_cursor() as cursor:
                cursor.execute(
                    """
                    SELECT d.id_dispositivo, d.codigo, d.nombre, d.ubicacion_id, d.ubicacion,
                           d.estado, d.rssi_dbm, d.ultimo_ping, d.es_virtual
                    FROM dispositivos d
                    WHERE d.activo_administrativamente = 1
                    ORDER BY d.es_virtual DESC, d.codigo ASC
                    """
                )
                devices = [dict(r) for r in cursor.fetchall()]

                cursor.execute(
                    """
                    SELECT s.id_sensor, s.dispositivo_id, s.identificador, s.nombre, s.modelo,
                           s.estado, s.es_virtual
                    FROM sensores s
                    ORDER BY s.es_virtual DESC, s.identificador ASC
                    """
                )
                sensors = [dict(r) for r in cursor.fetchall()]

            for d in devices:
                if d.get("ultimo_ping") is not None:
                    d["ultimo_ping"] = d["ultimo_ping"].isoformat()

            return {
                "status": self._state.status,
                "scope": self._state.scope,
                "ubicacion_id": self._state.ubicacion_id,
                "dispositivo_id": self._state.dispositivo_id,
                "dispositivo_codigo": self._state.dispositivo_codigo,
                "sensor_id": self._state.sensor_id,
                "sensor_modelo": self._state.sensor_modelo,
                "intervalo_segundos": self._state.intervalo_segundos,
                "escenario": self._state.escenario,
                "semilla": self._state.semilla,
                "step_counter": self._state.step_counter,
                "last_transmitted": self._state.last_transmitted,
                "last_transmission_utc": self._state.last_transmission_utc,
                "transmitting_sensor_ids": self._state.transmitting_sensor_ids,
                "nodered_synced": self._state.nodered_synced,
                "nodered_error": self._state.nodered_error,
                "scenarios": SCENARIOS_CATALOG,
                "devices": devices,
                "sensors": sensors,
            }


virtual_simulator_service = VirtualSimulatorService()
