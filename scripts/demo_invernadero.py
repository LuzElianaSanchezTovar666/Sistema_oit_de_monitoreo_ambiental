"""Script de demostración controlada para SIMOA (Invernaderos).

Prepara una base aislada (`simoa_demo`) con las 4 zonas del invernadero, dispositivos,
sensores, 60 lecturas nominales (para habilitar IA Isolation Forest), alerta fuera de
umbral y estado de conectividad, sin modificar jamás la base principal `simoa`.

Uso:
  backend\.venv\Scripts\python.exe scripts\demo_invernadero.py seed
  backend\.venv\Scripts\python.exe scripts\demo_invernadero.py start-nodered
  backend\.venv\Scripts\python.exe scripts\demo_invernadero.py stop-nodered
  backend\.venv\Scripts\python.exe scripts\demo_invernadero.py cleanup
"""

import argparse
from datetime import datetime, timedelta, timezone
import json
import os
import sys
import urllib.request

from dotenv import load_dotenv

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "backend"))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)


def _configure_demo_db() -> None:
    load_dotenv(".env")
    os.environ["DB_NAME"] = "simoa_demo"
    from app.config import get_settings

    get_settings.cache_clear()
    if get_settings().db_name.strip().lower() == "simoa":
        raise RuntimeError("BLOQUEO: El script de demostración no puede ejecutarse sobre la base principal 'simoa'.")


def cmd_seed() -> None:
    _configure_demo_db()
    from app.database import db_cursor, run_migrations
    from app.security import hash_password

    run_migrations()
    now_utc = datetime.now(timezone.utc).replace(tzinfo=None)

    with db_cursor() as cursor:
        # Cuentas demo equivalentes a los 4 perfiles
        demo_users = [
            ("Demo Administrador", "admin.demo@simoa-demo.local", "AdminDemo123!", "Administrador"),
            ("Demo Operador", "operador.demo@simoa-demo.local", "OperadorDemo123!", "Operador"),
            ("Demo Técnico", "tecnico.demo@simoa-demo.local", "TecnicoDemo123!", "Técnico"),
            ("Demo Supervisor", "supervisor.demo@simoa-demo.local", "SupervisorDemo123!", "Supervisor"),
        ]
        for nombre, correo, pwd, rol in demo_users:
            cursor.execute(
                """
                INSERT INTO usuarios (nombre, correo, password_hash, rol, estado)
                VALUES (%s, %s, %s, %s, 'activo')
                ON DUPLICATE KEY UPDATE estado = 'activo'
                """,
                (nombre, correo, hash_password(pwd), rol),
            )

        devices = [
            ("demo-dev-01", "ESP32-INV-01", "Nodo Germinación 01", "AA:BB:CC:10:01:01", "ubi-germ-01", "ONLINE", -62, 0),
            ("demo-dev-02", "ESP32-INV-02", "Nodo Cultivo 02", "AA:BB:CC:10:02:02", "ubi-cult-02", "ONLINE", -68, 0),
            ("demo-dev-03", "ESP32-INV-03", "Nodo Climatización 03", "AA:BB:CC:10:03:03", "ubi-clim-03", "ADVERTENCIA", -84, 35),
            ("demo-dev-04", "ESP32-INV-04", "Nodo Fertirriego 04", "AA:BB:CC:10:04:04", "ubi-fert-04", "OFFLINE", -91, 300),
        ]
        for dev_id, codigo, nombre, mac, ubi_id, conn_state, rssi, silence_sec in devices:
            ping = now_utc - timedelta(seconds=silence_sec)
            cursor.execute(
                """
                INSERT INTO dispositivos (
                    id_dispositivo, codigo, nombre, mac_address, tipo, ubicacion_id,
                    estado, estado_conectividad, ultimo_ping, rssi_dbm,
                    mqtt_client_id, mqtt_topic, activo_administrativamente
                ) VALUES (%s, %s, %s, %s, 'ESP32', %s, %s, %s, %s, %s, %s, %s, 1)
                ON DUPLICATE KEY UPDATE
                    estado = VALUES(estado),
                    estado_conectividad = VALUES(estado_conectividad),
                    ultimo_ping = VALUES(ultimo_ping),
                    rssi_dbm = VALUES(rssi_dbm)
                """,
                (
                    dev_id, codigo, nombre, mac, ubi_id, conn_state, conn_state, ping, rssi,
                    f"simoa-{codigo}", f"simoa/dispositivos/{codigo}/telemetria",
                ),
            )

            sen_id = f"demo-sen-{dev_id[-2:]}"
            cursor.execute(
                """
                INSERT INTO sensores (
                    id_sensor, dispositivo_id, identificador, modelo, variables_medidas,
                    fecha_instalacion, ultima_calibracion, estado
                ) VALUES (%s, %s, %s, 'DHT22', %s, '2026-11-01', '2026-11-15', 'ACTIVO')
                ON DUPLICATE KEY UPDATE estado = 'ACTIVO'
                """,
                (
                    sen_id,
                    dev_id,
                    f"DHT22-{codigo}",
                    json.dumps([{"variable": "temperatura", "unidad": "°C"}, {"variable": "humedad", "unidad": "%RH"}]),
                ),
            )

            cursor.execute(
                """
                INSERT INTO umbrales_alerta (
                    sensor_id, temp_min, temp_max, hum_min, hum_max, actualizado_por
                ) VALUES (%s, 18.0, 30.0, 45.0, 80.0, 'admin.demo@simoa-demo.local')
                ON DUPLICATE KEY UPDATE temp_min = 18.0, temp_max = 30.0, hum_min = 45.0, hum_max = 80.0
                """,
                (sen_id,),
            )

        # 60 mediciones nominales para ESP32-INV-01 (habilita Isolation Forest)
        cursor.execute("SELECT COUNT(*) AS cnt FROM mediciones WHERE dispositivo_id = 'demo-dev-01'")
        if cursor.fetchone()["cnt"] < 60:
            for i in range(60):
                ts = now_utc - timedelta(minutes=60 - i)
                temp = round(23.5 + (i % 5) * 0.4, 2)
                hum = round(64.0 + (i % 6) * 0.7, 2)
                cursor.execute(
                    """
                    INSERT IGNORE INTO mediciones (
                        dispositivo_id, sensor_id, ubicacion_id, temperatura, humedad,
                        es_fuera_de_umbral, alerta_generada, clave_idempotencia, fecha_hora
                    ) VALUES ('demo-dev-01', 'demo-sen-01', 'ubi-germ-01', %s, %s, 0, 0, %s, %s)
                    """,
                    (temp, hum, f"demo-med-{i:03d}", ts),
                )

    print("Demostración sembrada en 'simoa_demo' (4 zonas, 4 dispositivos, 4 sensores, 60 mediciones).")


def cmd_nodered(start: bool, codigo: str) -> None:
    action = "iniciar" if start else "detener"
    req = urllib.request.Request(
        f"http://127.0.0.1:1880/simoa/simulacion/{action}",
        data=json.dumps({"codigo": codigo}).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=5) as res:
        print(res.read().decode("utf-8"))


def cmd_cleanup() -> None:
    _configure_demo_db()
    import pymysql

    conn = pymysql.connect(
        host=os.getenv("DB_HOST", "127.0.0.1"),
        port=int(os.getenv("DB_PORT", 3306)),
        user=os.getenv("DB_USER", "root"),
        password=os.getenv("DB_PASSWORD", ""),
    )
    with conn.cursor() as cur:
        cur.execute("DROP DATABASE IF EXISTS simoa_demo")
    conn.commit()
    conn.close()
    print("Base de demostración 'simoa_demo' eliminada. Base principal 'simoa' intacta.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Gestor de demostración aislada SIMOA")
    parser.add_argument("action", choices=["seed", "start-nodered", "stop-nodered", "cleanup"])
    parser.add_argument("--codigo", default="ESP32-INV-01")
    args = parser.parse_args()

    if args.action == "seed":
        cmd_seed()
    elif args.action == "start-nodered":
        cmd_nodered(True, args.codigo)
    elif args.action == "stop-nodered":
        cmd_nodered(False, args.codigo)
    elif args.action == "cleanup":
        cmd_cleanup()
