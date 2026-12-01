import React, { useMemo, useState, useEffect } from 'react';
import { useSiteDataVersion } from '../../services/siteData';
import {
  BrainCircuit,
  AlertOctagon,
  CheckCircle2,
  AlertTriangle,
  Database,
  Sprout,
  Activity,
  Gauge,
} from 'lucide-react';
import { ModuleHeader, SectionCard, EmptyStateCard } from '../common/ConsolePrimitives';
import { Ubicacion, Alerta } from '../../types/iot';
import { DeviceConnectivity } from '../../services/deviceService';
import { DeviceConnectivityPanel } from '../devices/DeviceConnectivity';
import { TelemetryChart } from './TelemetryChart';
import { TemperatureKpiCard } from './TemperatureKpiCard';
import { HumidityKpiCard } from './HumidityKpiCard';
import { VirtualList } from '../common/VirtualList';
import {
  DashboardMedicionDTO,
  DashboardUbicacionResumenDTO,
  fetchDashboardMedicionesPorUbicacion,
} from '../../services/locationService';
import {
  DashboardTelemetryItemDTO,
  DashboardTelemetrySensorDTO,
  fetchDashboardTelemetry,
  fetchLocationHumidity,
  fetchLocationTemperature,
  LocationHumiditySnapshotDTO,
  LocationTemperatureSnapshotDTO,
} from '../../services/sensorService';

interface LiveTelemetryViewProps {
  locations: Ubicacion[];
  selectedLocationId: string;
  onSelectLocation: (id: string) => void;
  connectivity: DeviceConnectivity[] | null;
  activeAlerts: Alerta[];
  onOpenAlertModal: (alert: Alerta) => void;
}

export const LiveTelemetryView: React.FC<LiveTelemetryViewProps> = React.memo(({
  locations,
  selectedLocationId,
  onSelectLocation,
  connectivity,
  activeAlerts,
  onOpenAlertModal,
}) => {
  const currentLocation = locations.find((location) => location.id_ubicacion === selectedLocationId) || locations[0];
  const mysqlDevicesInLoc = connectivity?.filter((device) => device.ubicacion_id === currentLocation?.id_ubicacion);

  // Alerta pendiente sobre este espacio
  const locationAlert = useMemo(
    () =>
      activeAlerts.find(
        (a) => a.ubicacion_id === currentLocation?.id_ubicacion && a.estado !== 'RESUELTA'
      ),
    [activeAlerts, currentLocation]
  );

  const globalConnectivityStats = useMemo(() => {
    if (!connectivity) return null;
    let online = 0;
    let totalActivos = 0;
    for (const d of connectivity) {
      if (d.estado !== 'INACTIVO' && d.activo_administrativamente !== false) {
        totalActivos++;
        if (d.estado === 'ONLINE') online++;
      }
    }
    return { online, totalActivos };
  }, [connectivity]);

  const [selectedMysqlDeviceId, setSelectedMysqlDeviceId] = useState('ALL');
  const effectiveDeviceId = mysqlDevicesInLoc?.some((device) => device.id_dispositivo === selectedMysqlDeviceId)
    ? selectedMysqlDeviceId : 'ALL';
  const catalogRevision = useSiteDataVersion('ubicaciones', 'dispositivos', 'sensores', 'umbrales');
  const [mysqlMediciones, setMysqlMediciones] = useState<DashboardMedicionDTO[]>([]);
  const [mysqlResumen, setMysqlResumen] = useState<DashboardUbicacionResumenDTO[]>([]);
  const [mysqlSensorConfigs, setMysqlSensorConfigs] = useState<DashboardTelemetrySensorDTO[]>([]);
  const [mysqlTelemetry, setMysqlTelemetry] = useState<DashboardTelemetryItemDTO[]>([]);

  // RF-08 & RF-09: Estado en tiempo real de temperatura (°C) y humedad (%RH) vía SSE único post-COMMIT de RF-07
  const [rf08Snapshot, setRf08Snapshot] = useState<LocationTemperatureSnapshotDTO | null>(null);
  const [rf09Snapshot, setRf09Snapshot] = useState<LocationHumiditySnapshotDTO | null>(null);
  const [rf08StreamConnected, setRf08StreamConnected] = useState<boolean>(false);
  const [rf08Stale, setRf08Stale] = useState<boolean>(false);
  const [rf09Stale, setRf09Stale] = useState<boolean>(false);

  useEffect(() => {
    const locId = currentLocation?.id_ubicacion;
    // Limpiar inmediatamente lecturas de la ubicación anterior al cambiar de recinto
    setRf08Snapshot(null);
    setRf09Snapshot(null);
    setRf08StreamConnected(false);
    setRf08Stale(false);
    setRf09Stale(false);
    if (!locId) return;

    let active = true;
    const refreshSnapshots = async () => {
      const [temperature, humidity] = await Promise.all([
        fetchLocationTemperature(locId).catch(() => null),
        fetchLocationHumidity(locId).catch(() => null),
      ]);
      if (!active) return;
      setRf08Snapshot(temperature);
      setRf09Snapshot(humidity);
      setRf08Stale(!temperature?.datos_recientes);
      setRf09Stale(!humidity?.datos_recientes);
    };

    let es: EventSource | null = null;
    if (typeof EventSource !== 'undefined') {
      es = new EventSource(
        `/api/mediciones/stream/temperatura?ubicacion_id=${encodeURIComponent(locId)}`,
        { withCredentials: true }
      );
      const handleTempOrSnapshot = (ev: MessageEvent) => {
        if (!active) return;
        try {
          const data = JSON.parse(ev.data) as LocationTemperatureSnapshotDTO & {
            humedad_snapshot?: LocationHumiditySnapshotDTO | null;
          };
          if (data.ubicacion_id !== locId) return;
          setRf08Snapshot(data);
          setRf08StreamConnected(true);
          setRf08Stale(!data.datos_recientes);
          if (data.humedad_snapshot && data.humedad_snapshot.ubicacion_id === locId) {
            setRf09Snapshot(data.humedad_snapshot);
            setRf09Stale(!data.humedad_snapshot.datos_recientes);
          }
        } catch {
          // Ignorar payload corrupto sin romper UI
        }
      };
      const handleHumidity = (ev: MessageEvent) => {
        if (!active) return;
        try {
          const hData = JSON.parse(ev.data) as LocationHumiditySnapshotDTO;
          if (hData.ubicacion_id !== locId) return;
          setRf09Snapshot(hData);
          setRf08StreamConnected(true);
          setRf09Stale(!hData.datos_recientes);
        } catch {
          // Ignorar payload corrupto sin romper UI
        }
      };
      es.addEventListener('snapshot', handleTempOrSnapshot as EventListener);
      es.addEventListener('temperatura', handleTempOrSnapshot as EventListener);
      es.addEventListener('humedad', handleHumidity as EventListener);
      es.onopen = () => {
        if (active) setRf08StreamConnected(true);
      };
      es.onerror = () => {
        if (active) setRf08StreamConnected(false);
      };
    }

    void refreshSnapshots();
    const snapshotTimer = window.setInterval(refreshSnapshots, 5000);
    const freshnessTimer = window.setInterval(() => {
      setRf08Snapshot((prev) => {
        if (!prev || !prev.fecha_hora_utc) {
          setRf08Stale(true);
          return prev;
        }
        const ageMs = Date.now() - new Date(prev.fecha_hora_utc).getTime();
        const maxMs = (prev.antiguedad_max_segundos || 30) * 1000;
        setRf08Stale(ageMs > maxMs);
        return prev;
      });
      setRf09Snapshot((prev) => {
        if (!prev || !prev.fecha_hora_utc) {
          setRf09Stale(true);
          return prev;
        }
        const ageMs = Date.now() - new Date(prev.fecha_hora_utc).getTime();
        const maxMs = (prev.antiguedad_max_segundos || 30) * 1000;
        setRf09Stale(ageMs > maxMs);
        return prev;
      });
    }, 5000);

    return () => {
      active = false;
      window.clearInterval(freshnessTimer);
      window.clearInterval(snapshotTimer);
      if (es) es.close();
    };
  }, [currentLocation?.id_ubicacion, catalogRevision]);

  useEffect(() => {
    setSelectedMysqlDeviceId('ALL');
  }, [currentLocation?.id_ubicacion]);

  useEffect(() => {
    let active = true;
    const locId = currentLocation?.id_ubicacion;
    if (!locId) return;

    const refreshHistory = async () => {
      const [medRes, telRes] = await Promise.all([
        fetchDashboardMedicionesPorUbicacion(locId).catch(() => null),
        fetchDashboardTelemetry({
          ubicacion_id: locId,
          dispositivo_id: effectiveDeviceId !== 'ALL' ? effectiveDeviceId : undefined,
          limit: 60,
        }).catch(() => null),
      ]);
      if (!active) return;
      if (medRes) {
        setMysqlMediciones(medRes.mediciones);
        setMysqlResumen(medRes.resumen_por_ubicacion);
      }
      if (telRes) {
        setMysqlSensorConfigs(telRes.sensores);
        setMysqlTelemetry(telRes.mediciones);
      }
    };
    setMysqlMediciones([]);
    setMysqlResumen([]);
    setMysqlSensorConfigs([]);
    setMysqlTelemetry([]);
    void refreshHistory();
    const timer = window.setInterval(refreshHistory, 10_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [currentLocation?.id_ubicacion, effectiveDeviceId, catalogRevision]);

  const activeSensorConfig = useMemo(() => {
    if (mysqlSensorConfigs.length === 0) return null;
    return mysqlSensorConfigs.find((s) => s.estado === 'ACTIVO') || mysqlSensorConfigs[0];
  }, [mysqlSensorConfigs]);

  const tempEnabled = activeSensorConfig ? activeSensorConfig.temperatura_habilitada : true;
  const humEnabled = activeSensorConfig ? activeSensorConfig.humedad_habilitada : true;
  const presEnabled = activeSensorConfig ? activeSensorConfig.presion_habilitada : false;

  const chartReadings = useMemo(() => mysqlTelemetry.map((m) => {
    const timestamp = Date.parse(m.fecha_hora.endsWith('Z') || /[+-]\d{2}:\d{2}$/.test(m.fecha_hora)
      ? m.fecha_hora : m.fecha_hora + 'Z');
    return {
      id_medicion: String(m.id_medicion),
      sensor_id: m.sensor_id || '',
      dispositivo_id: m.dispositivo_id,
      ubicacion_id: m.ubicacion_id || '',
      temperatura: m.temperatura,
      humedad: m.humedad,
      score_anomalia_ia: m.score_anomalia_ia ?? null,
      valor_anomalo: (m.score_anomalia_ia ?? 0) >= 0.7,
      es_fuera_de_umbral: m.es_fuera_de_umbral ?? m.alerta_generada,
      timestamp,
    };
  }), [mysqlTelemetry]);
  const recentRows = useMemo(() => chartReadings.slice().reverse(), [chartReadings]);
  const isDeviceUnavailable = (deviceId?: string | null) => !connectivity || (
    !!deviceId && !connectivity.some((device) =>
      device.id_dispositivo === deviceId && ['ONLINE', 'ADVERTENCIA'].includes(device.estado)
    )
  );
  const latestMysqlReading = mysqlTelemetry.at(-1);
  const latestTimestamp = chartReadings.at(-1)?.timestamp;
  const pressureAge = latestTimestamp ? Date.now() - latestTimestamp : Infinity;
  const displayPres = latestMysqlReading && pressureAge >= 0 && pressureAge <= 30_000 &&
    !isDeviceUnavailable(latestMysqlReading.dispositivo_id) ? latestMysqlReading.presion : null;

  if (!currentLocation) {
    return (
      <EmptyStateCard
        icon={<Sprout className="w-6 h-6" />}
        title="No hay zonas activas para monitorear"
        description="Registra o activa una zona de invernadero para comenzar a visualizar las lecturas en vivo."
      />
    );
  }

  return (
    <div className="space-y-6">
      <ModuleHeader
        eyebrow={`Zona · ${currentLocation.codigo_area}`}
        title={currentLocation.nombre}
        description={
          currentLocation.descripcion ||
          'Monitoreo ambiental en tiempo real de temperatura, humedad y estado de equipos.'
        }
        icon={<Sprout className="w-5 h-5" />}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {globalConnectivityStats && (
              <span
                role="status"
                aria-label={`Red IoT: ${globalConnectivityStats.online} de ${globalConnectivityStats.totalActivos} dispositivos conectados`}
                title="Contador global de dispositivos conectados al sistema"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/90 border border-[#b3c9b8] text-xs font-medium text-[#123729] shadow-2xs"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
                <span className="font-bold text-[#194c34]">{globalConnectivityStats.online}</span>
                <span className="text-[#405b4b]">de</span>
                <span className="font-bold">{globalConnectivityStats.totalActivos}</span>
                <span className="text-[#405b4b]">conectados</span>
              </span>
            )}
            <span
              role="status"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/90 border border-[#b3c9b8] text-xs font-medium text-[#123729] shadow-2xs"
            >
              {rf08StreamConnected && !rf08Stale && recentRows.length > 0 && pressureAge <= 30_000 ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
                  <span className="text-[#194c34] font-semibold">Recibiendo lecturas</span>
                </>
              ) : rf08StreamConnected ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  <span className="text-[#634606] font-medium">Conexión activa · En espera</span>
                </>
              ) : (
                <>
                  <span className="w-2 h-2 rounded-full bg-slate-400" />
                  <span className="text-[#405b4b]">Sin conexión en vivo</span>
                </>
              )}
            </span>
          </div>
        }
        subTabs={
          locations.length <= 6
            ? locations.map((loc) => {
                const hasAlert = activeAlerts.some(
                  (a) => a.ubicacion_id === loc.id_ubicacion && a.estado !== 'RESUELTA'
                );
                return {
                  id: loc.id_ubicacion,
                  label: loc.nombre,
                  badge: hasAlert ? 'Alerta' : undefined,
                };
              })
            : undefined
        }
        activeSubTab={currentLocation.id_ubicacion}
        onSelectSubTab={onSelectLocation}
      />

      {locations.length > 6 && (
        <div className="bg-[#fafbf6] border border-[#b3c9b8]/80 rounded-[18px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
          <label htmlFor="live-zone-select" className="text-xs font-semibold text-[#123729]">
            Seleccionar zona de invernadero:
          </label>
          <select
            id="live-zone-select"
            value={currentLocation.id_ubicacion}
            onChange={(e) => onSelectLocation(e.target.value)}
            className="apple-pill-select sm:min-w-[280px] py-2 text-xs bg-white"
          >
            {locations.map((loc) => {
              const hasAlert = activeAlerts.some((a) => a.ubicacion_id === loc.id_ubicacion && a.estado !== 'RESUELTA');
              return (
                <option key={loc.id_ubicacion} value={loc.id_ubicacion}>
                  {loc.nombre} ({loc.codigo_area}){hasAlert ? ' · Alerta activa' : ''}
                </option>
              );
            })}
          </select>
        </div>
      )}

      {/* Banner de Alerta Crítica Activa si existe */}
      {locationAlert && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-[16px] border border-[#15803d]/50 bg-sheet-white text-bark animate-fadeIn">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-full bg-[#15803d] text-sheet-white flex items-center justify-center shrink-0">
              <AlertOctagon className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[12px] font-semibold uppercase tracking-wider text-[#15803d] font-mono">
                  ¡Alerta {locationAlert.nivel}!
                </span>
                <span className="text-xs text-slate">·</span>
                <span className="text-xs text-slate font-mono">
                  {new Date(locationAlert.fecha_hora).toLocaleTimeString()}
                </span>
              </div>
              <p className="text-[14px] font-semibold text-bark mt-0.5">{locationAlert.mensaje}</p>
            </div>
          </div>
          <button
            onClick={() => onOpenAlertModal(locationAlert)}
            className="apple-blue-pill px-5 py-2 text-[12px] font-semibold shrink-0"
          >
            Atender Alerta
          </button>
        </div>
      )}

      {/* Filtro por Dispositivo en ubicación actual */}
      {mysqlDevicesInLoc && mysqlDevicesInLoc.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-sheet-white px-5 py-3 rounded-[16px]">
          <div className="text-xs text-slate">
            <span className="font-semibold text-bark">Dispositivo activo:</span>{' '}
            {activeSensorConfig ? (
              <span className="inline-flex items-center gap-2">
                <span className="sensor-badge-purple">
                  Sensor {activeSensorConfig.identificador} ({activeSensorConfig.modelo})
                </span>
                <span className="font-mono text-canopy text-[11px]">
                  · Variables: {activeSensorConfig.variables_habilitadas.map((v) => `${v.variable} (${v.unidad})`).join(', ')}
                </span>
              </span>
            ) : (
              <span>Sin sensor vinculado</span>
            )}
          </div>
          <select
            value={effectiveDeviceId}
            onChange={(e) => setSelectedMysqlDeviceId(e.target.value)}
            aria-label="Filtrar por dispositivo"
            className="px-3 py-1.5 rounded-[8px] bg-cream-paper border border-sage-mist text-xs text-bark font-mono"
          >
            <option value="ALL">Todos los dispositivos ({mysqlDevicesInLoc.length})</option>
            {mysqlDevicesInLoc.map((d) => (
              <option key={d.id_dispositivo} value={d.id_dispositivo}>
                {d.nombre} ({d.codigo})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Grid de Métricas Principales en Tiempo Real — Feature Metric Tiles (28px radius, 16px padding, no shadow) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Tarjeta 1: Temperatura Actual °C (RF-08, solo si está habilitada en RF-05) */}
        {tempEnabled && (
          <TemperatureKpiCard
            snapshot={rf08Snapshot}
            locationName={currentLocation?.nombre || ''}
            streamConnected={rf08StreamConnected}
            isStale={rf08Stale || isDeviceUnavailable(rf08Snapshot?.dispositivo_id)}
          />
        )}

        {/* Tarjeta 2: Humedad Relativa %RH (RF-09, solo si está habilitada en RF-05) */}
        {humEnabled && (
          <HumidityKpiCard
            snapshot={rf09Snapshot}
            locationName={currentLocation?.nombre || ''}
            streamConnected={rf08StreamConnected}
            isStale={rf09Stale || isDeviceUnavailable(rf09Snapshot?.dispositivo_id)}
          />
        )}

        {/* Tarjeta Opcional BME280: Presión Atmosférica (solo si está habilitada en RF-05) */}
        {presEnabled && (
          <div className="relative overflow-hidden bg-gradient-to-br from-[#fafbf6] to-[#f1f7f1] border border-[#b3c9b8] rounded-[20px] p-5 shadow-[0_3px_14px_rgba(18,55,41,0.05)] flex flex-col justify-between space-y-3">
            <div className="absolute top-0 left-0 right-0 h-1 bg-[#246044]" />
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#405b4b]">
                Presión Atmosférica
              </span>
              <span className="w-8 h-8 rounded-xl bg-[#194c34] text-white flex items-center justify-center shrink-0">
                <Gauge className="w-4 h-4" />
              </span>
            </div>
            <div>
              <div className="text-3xl font-bold text-[#123729] tabular-nums">
                {displayPres !== null ? `${displayPres.toFixed(1)}` : '--'}
                <span className="text-sm font-semibold text-[#405b4b] ml-1.5">hPa</span>
              </div>
              <div className="text-[11px] text-[#405b4b] mt-2 font-mono">
                Rango esperado: {activeSensorConfig?.limites.presion_min ?? 980} – {activeSensorConfig?.limites.presion_max ?? 1030} hPa
              </div>
            </div>
          </div>
        )}

        <div className="relative overflow-hidden bg-gradient-to-br from-[#fafbf6] to-[#eaf4e7] border border-[#9ec2a7] rounded-[20px] p-5 shadow-[0_3px_14px_rgba(18,55,41,0.05)] flex flex-col justify-between space-y-3">
          <div className="absolute top-0 left-0 right-0 h-1 bg-[#326648]" />
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#194c34]">
              Diagnóstico inteligente
            </h3>
            <span className="w-8 h-8 rounded-xl bg-[#1b4836] text-[#bce6c8] flex items-center justify-center shrink-0">
              <BrainCircuit className="h-4 w-4" />
            </span>
          </div>
          <div className="space-y-1.5">
            <p className="text-sm font-semibold text-[#123729]">
              {rf08Snapshot?.z_score_disponible && rf08Snapshot.z_score !== null && !rf08Stale &&
                !isDeviceUnavailable(rf08Snapshot.dispositivo_id)
                ? `Variación térmica: ${rf08Snapshot.z_score.toFixed(2)}σ`
                : 'En espera de lectura actual'}
            </p>
            <p className="text-xs text-[#405b4b] leading-relaxed">
              {rf08Snapshot?.z_score_disponible && rf08Snapshot.z_score !== null && !rf08Stale &&
                !isDeviceUnavailable(rf08Snapshot.dispositivo_id)
                ? Math.abs(rf08Snapshot.z_score) >= 2
                  ? 'Se detecta una variación fuera de lo habitual respecto al comportamiento reciente.'
                  : 'Las condiciones térmicas se mantienen dentro del patrón esperado.'
                : 'Cuando lleguen mediciones recientes de esta zona, aquí verás su evaluación automática.'}
            </p>
          </div>
        </div>
      </div>

      {/* Gráfico de Telemetría Dinámico */}
      {activeSensorConfig && (
        <TelemetryChart
          readings={chartReadings}
          limites={{
            temp_min: activeSensorConfig?.limites.temp_min ?? 18,
            temp_max: activeSensorConfig?.limites.temp_max ?? 25,
            temp_critica_max: ((activeSensorConfig?.limites.temp_max ?? 25) + 5),
            hum_min: activeSensorConfig?.limites.hum_min ?? 40,
            hum_max: activeSensorConfig?.limites.hum_max ?? 70,
            hum_critica_max: ((activeSensorConfig?.limites.hum_max ?? 70) + 10),
          }}
          sensorType={activeSensorConfig?.modelo || 'DHT22'}
          locationName={currentLocation?.nombre || ''}
          maxGapSeconds={mysqlDevicesInLoc?.[0]?.tolerancia_maxima_segundos ?? 60}
          enabledVariables={{
            temperatura: tempEnabled,
            humedad: humEnabled,
            presion: presEnabled,
          }}
        />
      )}

      {/* Lista Virtualizada de Lecturas Recientes en Vivo */}
      <SectionCard
        title="Lecturas recientes"
        description="Últimos registros recibidos en la zona seleccionada."
        icon={<Activity className="w-4 h-4" />}
        headerActions={
          <span className="px-2.5 py-1 rounded-full bg-[#eaf4e7] border border-[#b3c9b8] text-[#194c34] text-[11px] font-semibold inline-flex items-center gap-1.5">
            <Database className="w-3 h-3" /> Historial en vivo
          </span>
        }
      >
        {recentRows.length === 0 ? (
          <EmptyStateCard
            icon={<Activity className="w-6 h-6" />}
            title="Aún no hay lecturas recientes para esta zona"
            description={
              mysqlDevicesInLoc && mysqlDevicesInLoc.length === 0
                ? 'No hay dispositivos vinculados a esta zona todavía. Registra un dispositivo para comenzar a recibir mediciones.'
                : 'La conexión está lista. Cuando los dispositivos envíen mediciones, aparecerán aquí automáticamente.'
            }
          />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-[#b3c9b8]/80 bg-white">
            <div className="min-w-[640px]">
              {/* Cabecera fija para la lista virtualizada */}
              <div className="grid grid-cols-6 bg-[#e4efe4] text-[#123729] font-semibold text-[11px] uppercase tracking-wider border-b border-[#b3c9b8] px-5 py-2.5">
                <div>Registro</div>
                <div>Hora de lectura</div>
                <div className="text-right">Temperatura</div>
                <div className="text-right">Humedad</div>
                <div className="text-right">Índice IA</div>
                <div className="text-center">Estado</div>
              </div>

              {/* VirtualList: solo renderiza las filas visibles en el viewport */}
              <VirtualList
                items={recentRows}
                rowHeight={42}
                viewportHeight={252}
                keyExtractor={(m) => m.id_medicion}
                renderItem={(m) => (
                  <div
                    className="grid grid-cols-6 items-center px-5 h-[42px] border-b border-[#eaf4e7] hover:bg-[#f3f9f2] transition-colors font-mono text-xs tabular-nums"
                  >
                    <div className="text-[#405b4b] truncate">{m.id_medicion.slice(-10)}</div>
                    <div className="text-[#123729]">
                      {new Date(m.timestamp).toLocaleTimeString()}
                    </div>
                    <div
                      className={`text-right font-semibold ${
                        m.temperatura !== null && m.temperatura > (activeSensorConfig?.limites.temp_max ?? 30)
                          ? 'text-[#a51e2c]'
                          : 'text-[#194c34]'
                      }`}
                    >
                      {m.temperatura === null ? '—' : m.temperatura.toFixed(2) + ' °C'}
                    </div>
                    <div className="text-right text-[#123729]">
                      {m.humedad === null ? '—' : m.humedad.toFixed(1) + ' %RH'}
                    </div>
                    <div className="text-right text-[#405b4b]">{m.score_anomalia_ia ?? '—'}</div>
                    <div className="text-center">
                      {m.es_fuera_de_umbral ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-sans text-[#9a5b04] font-semibold">
                          <AlertTriangle className="w-3 h-3" /> Alerta
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-sans text-[#194c34] font-medium">
                          <CheckCircle2 className="w-3 h-3" /> Normal
                        </span>
                      )}
                    </div>
                  </div>
                )}
              />
            </div>
          </div>
        )}
      </SectionCard>

      {/* Dispositivos y Mediciones Históricas por Ubicación */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <DeviceConnectivityPanel devices={mysqlDevicesInLoc ?? null} />

        <SectionCard
          title="Resumen de mediciones por zona"
          description="Consolidado de lecturas almacenadas en cada sector."
          headerActions={
            <span className="text-[11px] font-mono font-semibold text-[#194c34] bg-[#eaf4e7] px-2.5 py-1 rounded-full border border-[#b3c9b8]">
              {mysqlMediciones.length} en esta zona
            </span>
          }
        >
          {mysqlResumen.length === 0 ? (
            <EmptyStateCard
              icon={<Database className="w-5 h-5" />}
              title="Sin resumen disponible"
              description="Cuando existan mediciones registradas en las zonas del invernadero, verás aquí su promedio."
            />
          ) : (
            <div className="space-y-2.5 text-xs">
              {mysqlResumen.map((r) => (
                <div
                  key={r.ubicacion_id}
                  className="p-3 rounded-xl bg-white border border-[#b3c9b8]/80 flex items-center justify-between gap-2 shadow-2xs"
                >
                  <div className="min-w-0">
                    <span className="font-semibold text-[#123729]">{r.ubicacion_nombre}</span>{' '}
                    <span className="font-mono text-[#405b4b]">({r.codigo_area})</span>
                  </div>
                  <div className="font-mono font-semibold text-[#194c34] shrink-0">
                    {r.total_mediciones} lecturas
                    {r.promedio_temp !== null ? ` · ${r.promedio_temp}°C / ${r.promedio_hum}%` : ''}
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  );
});
