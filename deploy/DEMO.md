# Despliegue de demostración de SIMOA

Repositorio [Sistema_oit_de_monitoreo_ambiental](https://github.com/LuzElianaSanchezTovar666/Sistema_oit_de_monitoreo_ambiental), rama `dev`. El trabajo de Antigravity debe quedar guardado en esa rama antes del despliegue. Revisa `git status --short --branch` y `git log -5 --oneline` desde el repositorio. Conserva los cambios locales que Antigravity todavía esté preparando.

## 1. Netlify

1. Abre [Netlify](https://app.netlify.com/) y reutiliza el proyecto de SIMOA si existe. Para crearlo, elige **Add new project → Import an existing project → GitHub**. Autoriza únicamente el repositorio de SIMOA.
2. En **Branch to deploy**, elige `dev`. Deja vacío **Base directory**. Usa `npm run build` y `dist`. El archivo `netlify.toml` fija Node.js 22 y configura la ruta de la SPA. [Importar un proyecto](https://docs.netlify.com/manage/projects/add-new-project/)
3. En **Project configuration → General → Visitor access → Project visibility**, elige **Private** tanto para producción como para vistas previas. En un equipo Free, el propietario puede abrirlo en otro dispositivo iniciando sesión en Netlify. [Visibilidad de proyectos](https://docs.netlify.com/manage/security/secure-access-to-sites/project-visibility/)
4. Copia el origen HTTPS principal del proyecto (sin barra final). En **Project configuration → Environment variables → Add a variable**, añade estas variables al entorno de producción. Si tu plan muestra ámbitos, incluye **Functions**.
   - `SIMOA_API_ORIGIN=https://grand-wisdom-production-5c335ee8.up.railway.app`
   - `SIMOA_PROXY_KEY` con el mismo valor generado en Railway para `grand-wisdom`. Cópialo directamente entre paneles y márcalo como secreto. Usa el nombre tal como aparece aquí.
5. En Railway, confirma que `grand-wisdom` tenga `FRONTEND_ORIGIN` igual al origen de Netlify. El proxy mantiene `/api` en el origen de la interfaz, conserva las cookies JWT y CSRF y transmite SSE sin esperar a que termine el flujo. Después de aplicar Railway, en Netlify abre **Deploys → Trigger deploy** si el repositorio ya estaba publicado.

## 2. Railway

Abre el [proyecto existente brilliant-magic](https://railway.com/project/1bb0f059-e707-4ef4-b250-d9cbfaf3850b) y selecciona `production`. Revisa **Details** en la barra de cambios pendientes. Enlaza los tres servicios de código al mismo repositorio y a la rama `dev`. Deja el directorio raíz en la raíz del repositorio. Los servicios y variables de esta tabla se han preparado como cambios pendientes.

| Servicio | Fuente o Dockerfile | Red y volumen |
| --- | --- | --- |
| `grand-wisdom` existente | `deploy/railway/api.Dockerfile` | Dominio HTTPS existente, destino 8000, health check `/api/health` |
| `MySQL` existente | Instancia observada en MySQL 8.4.13 | Solo privado 3306 y volumen existente en `/var/lib/mysql` |
| `mosquitto` | `deploy/railway/mosquitto.Dockerfile` | Solo privado 1883 y volumen de 100 MB en `/mosquitto/data` |
| `node-red` | `docker/nodered.Dockerfile` | Solo privado 1880 y volumen de 100 MB en `/data` |

En **Settings → Networking**, solo `grand-wisdom` debe tener acceso público. Mantén MySQL, Node-RED y Mosquitto en la red privada. En especial, deja sin dominio público ni proxy TCP a esos tres servicios. [Red privada de Railway](https://docs.railway.com/networking/private-networking/how-it-works)

En **Variables**, los Dockerfiles se seleccionan con `RAILWAY_DOCKERFILE_PATH`. La API usa `PORT=8000`, `DB_HOST` con el DNS privado de MySQL, `DB_PORT=3306`, `DB_NAME=simoa_demo_railway`, `DB_USER=simoa_demo_app` y una `DB_PASSWORD` nueva. También usa `JWT_SECRET_KEY` nueva, `JWT_ALGORITHM=HS256`, `JWT_EXPIRE_HOURS=4`, `COOKIE_SECURE=true`, `COOKIE_SAMESITE=lax`, `FRONTEND_ORIGIN` y `SIMOA_PROXY_KEY`. Las variables `SIMOA_NODERED_URL`, `SIMOA_BACKEND_URL`, `MQTT_BROKER_HOST` y `MQTT_BROKER_PORT` conectan por la red privada. Las credenciales de los usuarios MQTT `backend-ingest` y `nodered-sim` se referencian desde Mosquitto. El `SIMOA_SIMULATOR_TOKEN` de la API se referencia como `SIMOA_SIM_TOKEN` en Node-RED. Conserva estos valores en Railway, excepto la clave del proxy que también necesita Netlify. El motor de anomalías de FastAPI funciona con sus dependencias incluidas. Deja sin configurar `VITE_GEMINI_API_KEY`: las variables `VITE_*` se pueden leer en el navegador.
[Referencias de variables de Railway](https://docs.railway.com/variables/reference)

## 3. Preparar un esquema limpio dentro de MySQL

Desde PowerShell, con tu sesión de Railway y una clave SSH:

```powershell
npx --yes @railway/cli login
npx --yes @railway/cli ssh -p 1bb0f059-e707-4ef4-b250-d9cbfaf3850b -e production -s MySQL
```

Dentro del contenedor, ejecuta lo siguiente. Cuando pida la contraseña, pega la variable pendiente `DB_PASSWORD` de `grand-wisdom`; la entrada no se muestra. Si el usuario o esquema ya existen, revisa primero de dónde vienen. El usuario de la aplicación solo recibe permisos sobre el esquema nuevo.

```sh
printf 'DB_PASSWORD de grand-wisdom: '
stty -echo
IFS= read -r demo_db_password
stty echo
printf '\n'
case "$demo_db_password" in
  ''|*[!0-9a-f]*) printf 'Se esperaba la clave hexadecimal generada en Railway.\n' ;;
  *) MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql -u root <<SQL
CREATE DATABASE IF NOT EXISTS simoa_demo_railway CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'simoa_demo_app'@'%' IDENTIFIED BY '$demo_db_password';
GRANT ALL PRIVILEGES ON simoa_demo_railway.* TO 'simoa_demo_app'@'%';
SQL
  ;;
esac
unset demo_db_password
exit
```

Tras comprobar que `dev` contiene la configuración validada y que Netlify tiene su dominio y sus dos variables, haz clic en **Deploy** en la barra de cambios pendientes de Railway. Espera que los tres servicios estén listos y que `/api/health` devuelva 200. Luego ejecuta:

```powershell
npx --yes @railway/cli ssh -p 1bb0f059-e707-4ef4-b250-d9cbfaf3850b -e production -s grand-wisdom -- python bootstrap_demo.py
```

El comando pide tres contraseñas nuevas, distintas, de al menos 16 caracteres. Crea `demo-superadmin@example.org`, `demo-admin@example.org` y `demo-operador@example.org`, así como el catálogo sintético de equipos. Guarda las claves de manera privada. Las migraciones crean la organización de demostración y las zonas. La telemetría se genera con el simulador autenticado y llega por MQTT. No hace falta exportar las tablas locales, los historiales privados, los usuarios ni los tokens. [Railway SSH](https://docs.railway.com/cli/ssh)

## 4. Comprobar desde otro dispositivo

1. Desde un celular con datos móviles, abre la URL HTTPS de Netlify. En una sesión sin autenticar el acceso debe quedar bloqueado. Inicia sesión como propietario en Netlify y prueba la portada, sus imágenes, sus enlaces y los dos temas.
2. En SIMOA, prueba los tres perfiles con las credenciales nuevas. Comprueba que un Operador no puede abrir las funciones de Superadministrador ni consultar datos de otra organización. Para la prueba cruzada, crea una segunda organización de prueba desde el perfil de Superadministrador.
3. Como Administrador de la demo, inicia el simulador. Comprueba que lleguen lecturas nuevas, que una conexión a `/api/mediciones/stream/temperatura?conectividad=true` reciba eventos más de 30 segundos y que las lecturas sigan en el historial tras reiniciar la API. Comprueba la salida de anomalías con datos suficientes y un escenario de prueba. Pausa el simulador al terminar para controlar consumo y crecimiento de la base.
4. Comprueba que la API de Railway rechace conexiones directas a rutas protegidas sin el proxy, que Netlify pueda autenticar y que los tres servicios privados sigan sin acceso público.

## 5. Límites

- **Netlify Free** tiene 300 créditos mensuales y límite rígido. Cada publicación a producción usa 15 créditos. El propietario puede probar un proyecto privado en otro dispositivo. [Precios de Netlify](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/credit-based-pricing-plans/)
- **Railway Trial** tiene 27 días y USD 4,44 de crédito según el saldo confirmado. Permite hasta cinco servicios en el proyecto. La demo requiere cuatro. El saldo puede agotarse antes de los 27 días, especialmente con MySQL, simulación continua y el motor de IA. El plan Free posterior permite tres servicios y un volumen, así que la demo completa no cabe allí. Railway puede retirar los volúmenes del Trial 30 días después de expirar el crédito. Guarda una copia de los datos sintéticos si los necesitas después. [Railway Free y Trial](https://docs.railway.com/pricing/free-plan)
