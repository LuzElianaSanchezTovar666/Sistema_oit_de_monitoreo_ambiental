# SIMOA · Sistema Inteligente de Monitoreo Ambiental (IoT)

Plataforma web de monitoreo ambiental exclusiva para invernaderos y sus zonas internas de cultivo que integra telemetría de nodos **ESP32** y sensores **DHT22 / BME280 / SHT31**, control estadístico de anomalías (**Z-Score 3σ** e **Isolation Forest**), gestión de alertas con *debouncing* de 5 minutos, diagnóstico asistido por IA y **autenticación real RF-01 con FastAPI, MySQL, bcrypt, JWT HS256 y RBAC**.

---

## Requisitos previos

- **Docker Desktop / Docker Engine** con **Docker Compose v2** (entorno oficial con **MySQL 8.4** en el proyecto `sistema_oit_de_monitoreo_ambiental`, puerto externo `3307` e interno `db:3306`).
- Opcional para desarrollo o pruebas locales fuera de contenedores: **Node.js** 20+, **npm** 10+, **Python** 3.11+ y **MySQL 8.4**.

## Perfiles de acceso

- **Superadministrador**. Gestiona organizaciones y licencias desde la consola de plataforma. El acceso a los datos de una organización requiere una autorización temporal de soporte.
- **Administrador**. Gestiona los usuarios, el inventario, el mantenimiento, los simuladores y los umbrales de su organización.
- **Operador**. Accede a *Mi invernadero*, *Mis alertas*, *Historial ambiental* y *Reportes* según los permisos asignados en cada invernadero.

---

## Configuración de Base de Datos y Entorno

1. Copia `.env.example` a `.env` en la raíz del proyecto y define tus valores reales (sin subir `.env` al repositorio):
   - `DB_NAME=simoa`, `DB_USER=root` y `DB_PASSWORD` con un valor no vacío. Para el volumen existente, conserva la contraseña de `root` que ya usa MySQL. En una instalación nueva, define una contraseña propia antes del primer arranque.
   - `JWT_SECRET_KEY` (clave aleatoria secreta de al menos 32 caracteres)
   - `MQTT_USERNAME`, `MQTT_PASSWORD` (credenciales internas de ingestión del backend)
   - `NODERED_MQTT_USER`, `NODERED_MQTT_PASS` (credenciales del simulador Node-RED con ACL de publicación)
   - `SIMOA_SIMULATOR_TOKEN` (token interno entre FastAPI y Node-RED)
   - `ADMIN_INIT_NAME`, `ADMIN_INIT_EMAIL`, `ADMIN_INIT_PASSWORD` (mínimo 8 caracteres)
2. Todos los servicios internos (`db`, `mosquitto`, `backend`, `node-red`, `frontend`) se comunican mediante la red privada `simoa-net` usando DNS interno de Docker (`db:3306`, `mosquitto:1883`, `backend:8000`, `node-red:1880`), sin exponer MySQL 8.4 ni Mosquitto al exterior.

---

## Instalación y ejecución

### Arranque oficial con Docker Compose (5 servicios)

Desde la raíz del proyecto:

```bash
docker compose -p sistema_oit_de_monitoreo_ambiental up -d --build
```

Comandos operativos frecuentes:

```bash
# Ver estado y healthchecks de los 5 servicios
docker compose ps

# Consultar los registros en tiempo real
docker compose logs -f
docker compose logs -f backend node-red mosquitto

# Detener servicios conservando los volúmenes persistentes (omite -v)
docker compose stop
docker compose down
```

Abre la interfaz en [http://localhost:3000](http://localhost:3000) y la documentación de FastAPI en [http://localhost:8000/docs](http://localhost:8000/docs). El frontend usa el proxy HTTP/SSE de Vite hacia `http://backend:8000`. FastAPI ejecuta las migraciones al arrancar y activa automáticamente la simulación continua de sensores virtuales cada 15 segundos mediante Node-RED y Mosquitto.

MySQL conserva sus datos en el volumen externo `sistema_oit_de_monitoreo_ambiental_mysql-data`. Los demás volúmenes persistentes son `mosquitto-data`, `nodered-data` y `backend-data`. Cambiar `DB_PASSWORD` en `.env` no cambia la contraseña de una base ya inicializada. Si una instalación existente usa una contraseña vacía, conserva los servicios en ejecución y coordina el cambio de credencial antes de aplicar la nueva configuración.

La primera vez, si aún no existe el Administrador configurado en `.env`, créalo con `docker compose exec backend python -m app.seed_admin`. Usa `SIMOA_WEB_PORT` o `SIMOA_API_PORT` si los puertos `3000` u `8000` están ocupados en el equipo anfitrión.

Los cambios guardados en ubicaciones, dispositivos, sensores, umbrales, mantenimientos y alertas se reflejan en las pantallas que consumen esos datos. La interfaz consulta `GET /api/cambios` cada 3,5 segundos mientras la pestaña está visible. MySQL publica los cambios de los catálogos al confirmar cada transacción, incluso si la modificación se hizo por SQL. El historial sigue los registros nuevos de MySQL con **Actualizar historial automáticamente**.

En desarrollo, Vite recarga los cambios de React y Uvicorn recarga los cambios de Python y de las migraciones. Si cambias las dependencias de Python o JavaScript, vuelve a ejecutar el arranque con `--build`. Para servir una compilación en el mismo origen que la API, ejecuta `npm run build` antes de iniciar FastAPI.

### 1. Base de Datos y Broker MQTT (CMD)

```cmd
start "" /B C:\xampp\mysql\bin\mysqld.exe --defaults-file=C:\xampp\mysql\bin\my.ini --standalone
C:\Users\Aprendiz\mosquitto\mosquitto.exe -c mosquitto\config\mosquitto.conf
```

### 2. Backend (FastAPI + MariaDB/MySQL)

Desde la raíz del proyecto, ejecuta en CMD:

```cmd
cd backend
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
.venv\Scripts\python.exe -m app.seed_admin
.venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```

### 3. Frontend (React + Vite)

```cmd
npm ci
npm run dev
```

### 4. Node-RED (Simulación Controlada de Invernaderos)

```cmd
npx node-red -s node-red\settings.cjs -u node-red\.data node-red\flows_simoa_invernaderos.json
```

Acceso en red local (LAN):
- Equipo anfitrión: `http://localhost:3000`
- Celulares, tabletas u otros equipos en la misma red Wi-Fi: `http://<IP_LOCAL_ANFITRION>:3000`

Demostración aislada (`simoa_demo`):
- Sembrar escenario: `backend\.venv\Scripts\python.exe scripts\demo_invernadero.py seed`
- Iniciar/detener Node-RED: `backend\.venv\Scripts\python.exe scripts\demo_invernadero.py start-nodered` / `stop-nodered`
- Limpiar base demo: `backend\.venv\Scripts\python.exe scripts\demo_invernadero.py cleanup`

El proxy de Vite (`vite.config.ts`) redirige automáticamente `/api/*` hacia `http://localhost:8000`.

---

## API REST

Con FastAPI iniciado en el puerto 8000, abre [Swagger UI](http://127.0.0.1:8000/docs) para consultar los parámetros, cuerpos de solicitud y esquemas de respuesta. La especificación está en [OpenAPI JSON](http://127.0.0.1:8000/openapi.json).

### Autenticación y permisos

En Swagger, ejecuta `POST /api/auth/login` con tu correo y contraseña. Copia el campo `access_token`, pulsa **Authorize** y pega el token. Las peticiones por consola llevan el encabezado `Authorization: Bearer <access_token>`. Para sesiones web por cookie, las solicitudes que modifican datos deben enviar `X-CSRF-Token` con el valor de la cookie `simoa_csrf`.

| Método | Ruta | Rol o acceso | Acción |
| --- | --- | --- | --- |
| GET | `/api/health` | Público | Comprueba que la API responde. |
| GET | `/api/cambios` | Autenticado | Consulta las versiones de los datos visibles para el rol de la sesión. |
| POST | `/api/auth/login` | Público | Valida correo y contraseña, emite un JWT e inicia la sesión. |
| GET | `/api/auth/me` | Autenticado | Consulta el perfil de la sesión. |
| POST | `/api/auth/logout` | Autenticado | Revoca el JWT y cierra la sesión. |
| GET, POST | `/api/auth/users` | Administrador | Lista y crea usuarios. |

`401` indica una sesión ausente o inválida, `403` permisos insuficientes o una validación de sesión rechazada, `404` un recurso inexistente, `409` un conflicto con registros existentes y `422` datos que no cumplen el esquema.

### CRUD del inventario

| Recurso | Crear | Consultar | Actualizar | Dar de baja |
| --- | --- | --- | --- | --- |
| Ubicaciones | `POST /api/ubicaciones` | `GET /api/ubicaciones`, `GET /api/ubicaciones/{ubicacion_id}` | `PUT /api/ubicaciones/{ubicacion_id}` | `PATCH /api/ubicaciones/{ubicacion_id}/estado` con estado `INACTIVA` |
| Dispositivos | `POST /api/dispositivos` | `GET /api/dispositivos`, `GET /api/dispositivos/{id_dispositivo}` | `PUT /api/dispositivos/{id_dispositivo}` | `PATCH /api/dispositivos/{id_dispositivo}/desactivar`. `DELETE /api/dispositivos/{id_dispositivo}` aplica la regla RN-03. |
| Sensores | `POST /api/sensores` | `GET /api/sensores`, `GET /api/sensores/{id_sensor}` | `PUT /api/sensores/{id_sensor}` | `PATCH /api/sensores/{id_sensor}/estado` con estado `INACTIVO` |

El **Administrador** gestiona el inventario de su organización. El **Operador** puede consultar y gestionar recursos de los invernaderos asignados según sus permisos. El **Superadministrador** accede al inventario dentro del alcance de una sesión de soporte autorizada. `PATCH /api/dispositivos/{id_dispositivo}` requiere ser Administrador o tener una sesión de soporte completo. La baja cambia el estado y conserva el historial. `DELETE /api/dispositivos/{id_dispositivo}` aplica una baja lógica si el dispositivo carece de mediciones asociadas y devuelve `409` cuando hay historial de mediciones. Registra los recursos en el orden ubicación, dispositivo y sensor.

### Telemetría, alertas y reportes

| Método | Ruta | Acción |
| --- | --- | --- |
| GET | `/api/dispositivos/{id_dispositivo}/sensores` | Lista los sensores de un dispositivo. |
| GET | `/api/dispositivos/resumen-conectividad` | Resume el estado de conexión de los dispositivos. |
| GET | `/api/dispositivos/{id_dispositivo}/ficha-tecnica` | Consulta los datos técnicos y operativos del nodo. |
| PUT | `/api/dispositivos/{id_dispositivo}/ubicacion` | Reasigna el dispositivo a una ubicación. |
| GET | `/api/sensores/{id_sensor}/variables` | Consulta las variables habilitadas. |
| PUT | `/api/sensores/{id_sensor}/variables` | Cambia las variables habilitadas de un sensor. |
| GET, PUT | `/api/configuraciones/{sensor_id}` | Consulta o configura los umbrales. |
| GET | `/api/mediciones`, `/api/mediciones/{id_medicion}` | Consulta mediciones almacenadas en UTC. |
| GET | `/api/mediciones/historico`, `/api/mediciones/tendencias` | Consulta históricos filtrados y series temporales. |
| GET, POST | `/api/mediciones/exportar/csv` | Exporta las mediciones históricas en formato CSV. |
| GET | `/api/mediciones/stream/temperatura?conectividad=true` | Recibe eventos SSE de conectividad. |
| GET | `/api/ia/diagnostico`, `/api/ia/metricas` | Consulta diagnósticos de anomalías y métricas del modelo. |
| GET | `/api/alertas`, `/api/alertas/{alerta_id}/historial` | Consulta las alertas ambientales y su bitácora. |
| PATCH | `/api/alertas/{alerta_id}/estado` | Actualiza la atención de una alerta según las reglas del módulo. |
| GET, POST | `/api/reportes/ambientales` | Descarga reportes PDF o Excel con el permiso correspondiente. |
| GET, POST | `/api/mantenimientos` | Consulta y registro de intervenciones de mantenimiento según el alcance y los permisos de la sesión. |

---

## Pruebas automatizadas

El [informe del Sprint 4](docs/INFORME_SPRINT_04.md) reúne los resultados de validación, las evidencias del MVP y el guion de sustentación.

- **Backend (`pytest` sobre `simoa_test`):** las pruebas están protegidas por `backend/tests/conftest.py`, que fuerza el uso de `DB_NAME=simoa_test` y bloquea cualquier ejecución destructiva sobre la base principal `simoa`. Siembra y limpia sus propios registros de prueba.
  ```bash
  .\backend\.venv\Scripts\python.exe -m pytest backend/tests/test_auth.py backend/tests/test_dispositivos_rf02.py backend/tests/test_ubicaciones_rf03.py backend/tests/test_sensores_rf04.py -q
  ```
  Cubre autenticación, revocación de JWT, control por rol y CRUD de dispositivos, ubicaciones y sensores.

- **Frontend (`npm test`, `npm run lint`, `npm run build`):**
  ```bash
  npm test
  npm run lint
  npm run build
  ```
  Cubre mapeo de roles y redirección de RF-01 junto con el motor de telemetría/anomalías.

---

## Flujo oficial de ramas Git

El repositorio utiliza **exclusivamente tres ramas en minúsculas**:

- `dev`: desarrollo continuo (Antigravity).
- `qa`: pruebas y validaciones (Jules).
- `main`: versión estable y aprobada.

Flujo obligatorio: `dev` → `qa` → `main` → actualizar repositorio local → regresar a `dev`. No se deben crear ramas `DEV` o `QA` en mayúsculas ni fusionar hacia `main` sin validación y aprobación previa.
