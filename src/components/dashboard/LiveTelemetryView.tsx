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
  Sun,
  Leaf,
  MapPin,
  Cpu,
  LineChart,
  Sparkles,
  ArrowUpRight,
  Clock,
} from 'lucide-react';
import { Ubicacion, Alerta, UserRole } from '../../types/iot';
import { DeviceConnectivity } from '../../services/deviceService';
import { DeviceConnectivityPanel } from '../devices/DeviceConnectivity';
import { TelemetryChart } from './TelemetryChart';
import { TemperatureKpiCard } from './TemperatureKpiCard';
import { HumidityKpiCard } from './HumidityKpiCard';
import { VirtualList } from '../common/VirtualList';
import { canAccessTab } from '../../services/authService';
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
  userRole?: UserRole;
  onNavigateTab?: (tab: string) => void;
}

const ZONE_ICONS = [Sprout, Sun, Leaf, MapPin];

export const LiveTelemetryView: React.FC<LiveTelemetryViewProps> = React.memo(({
  locations,
  selectedLocationId,
  onSelectLocation,
  connectivity,
  activeAlerts,
  onOpenAlertModal,
  userRole = 'cliente',
  onNavigateTab,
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

  const openAlertsCount = useMemo(
    () => activeAlerts.filter((a) => a.estado !== 'RESUELTA').length,
    [activeAlerts]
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
          const parsed = JSON.parse(ev.data);
          const nextTemp: LocationTemperatureSnapshotDTO | null = parsed?.temperatura ?? parsed ?? null;
          const nextHum: LocationHumiditySnapshotDTO | null = parsed?.humedad ?? null;
          if (nextTemp && nextTemp.ubicacion_id === locId) {
            setRf08Snapshot(nextTemp);
            setRf08Stale(!nextTemp.datos_recientes);
          }
          if (nextHum && nextHum.ubicacion_id === locId) {
            setRf09Snapshot(nextHum);
            setRf09Stale(!nextHum.datos_recientes);
          }
        } catch {
          // Ignorar eventos malformados
        }
      };
      es.onopen = () => {
        if (active) setRf08StreamConnected(true);
      };
      es.addEventListener('snapshot', handleTempOrSnapshot);
      es.addEventListener('temperatura', handleTempOrSnapshot);
      es.onerror = () => {
        if (active) setRf08StreamConnected(false);
      };
    }

    void refreshSnapshots();
    const timer = window.setInterval(refreshSnapshots, 5_000);
    return () => {
      active = false;
      window.clearInterval(timer);
      if (es) es.close();
    };
  }, [currentLocation?.id_ubicacion, catalogRevision]);

  useEffect(() => {
    const checkStaleness = () => {
      if (rf08Snapshot?.fecha_hora_utc) {
        const ageMs = Date.now() - Date.parse(rf08Snapshot.fecha_hora_utc);
        if (ageMs > 30_000) setRf08Stale(true);
      }
      if (rf09Snapshot?.fecha_hora_utc) {
        const ageMs = Date.now() - Date.parse(rf09Snapshot.fecha_hora_utc);
        if (ageMs > 30_000) setRf09Stale(true);
      }
    };
    const timer = window.setInterval(checkStaleness, 2_000);
    return () => window.clearInterval(timer);
  }, [rf08Snapshot?.fecha_hora_utc, rf09Snapshot?.fecha_hora_utc]);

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

  const [showDetailedTables, setShowDetailedTables] = useState(false);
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

  const hasAiDiagnosis = Boolean(
    rf08Snapshot?.z_score_disponible &&
    rf08Snapshot.z_score !== null &&
    !rf08Stale &&
    !isDeviceUnavailable(rf08Snapshot.dispositivo_id)
  );
  const isUnusualBehavior = hasAiDiagnosis && Math.abs(rf08Snapshot!.z_score!) >= 2;

  const quickLinks = [
    { id: 'alerts', label: 'Alertas', icon: AlertTriangle, badge: openAlertsCount > 0 ? openAlertsCount : null },
    { id: 'devices', label: 'Dispositivos', icon: Cpu, badge: null },
    { id: 'analytics', label: 'Historial', icon: LineChart, badge: null },
    { id: 'ai', label: 'Análisis IA', icon: Sparkles, badge: null },
  ].filter((link) => canAccessTab(userRole, link.id));

  if (!currentLocation) {
    return (
      <div className="bg-white rounded-2xl border border-[#D5DDD0] shadow-[0_1px_3px_rgba(22,71,52,0.04)] p-10 text-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-[#164734] flex items-center justify-center mx-auto">
          <Sprout className="w-6 h-6" />
        </div>
        <h3 className="text-base font-bold text-[#26332D]">No hay zonas activas para monitorear</h3>
        <p className="text-sm text-slate-500 max-w-md mx-auto">
          Registra o activa una zona de invernadero para comenzar a visualizar las lecturas en vivo.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5 font-sans">
      {/* Top Hero & Zone Selector Card */}
      <section className="bg-white rounded-2xl border border-[#D5DDD0] shadow-[0_1px_3px_rgba(22,71,52,0.04)] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#26332D] text-white text-[11px] font-bold tracking-wide">
                <Sprout className="w-3.5 h-3.5 text-emerald-300" />
                {currentLocation.codigo_area}
              </span>

              <span
                role="status"
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
                  rf08StreamConnected && !rf08Stale && recentRows.length > 0 && pressureAge <= 30_000
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : rf08StreamConnected
                    ? 'bg-amber-50 border-amber-200 text-amber-700'
                    : 'bg-slate-100 border-slate-200 text-slate-600'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    rf08StreamConnected && !rf08Stale && recentRows.length > 0 && pressureAge <= 30_000
                      ? 'bg-emerald-500 animate-pulse'
                      : rf08StreamConnected
                      ? 'bg-amber-500'
                      : 'bg-slate-400'
                  }`}
                />
                {rf08StreamConnected && !rf08Stale && recentRows.length > 0 && pressureAge <= 30_000
                  ? 'Datos al día'
                  : rf08StreamConnected
                  ? 'Actualizando clima'
                  : 'Sin conexión en vivo'}
              </span>

              {globalConnectivityStats && (
                <span
                  role="status"
                  aria-label={`Red IoT: ${globalConnectivityStats.online} de ${globalConnectivityStats.totalActivos} dispositivos conectados`}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700"
                >
                  <Cpu className="w-3.5 h-3.5 text-[#164734]" />
                  <strong className="text-[#26332D]">{globalConnectivityStats.online}</strong>
                  <span>de {globalConnectivityStats.totalActivos} equipos en línea</span>
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-[28px] font-bold text-[#26332D] tracking-tight leading-tight">
              {currentLocation.nombre}
            </h1>
            {currentLocation.descripcion && (
              <p className="text-sm text-slate-500 max-w-3xl">
                {currentLocation.descripcion}
              </p>
            )}
          </div>

          {/* Quick Actions (RBAC-filtered) */}
          {onNavigateTab && quickLinks.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {quickLinks.map((link) => {
                const Icon = link.icon;
                return (
                  <button
                    key={link.id}
                    type="button"
                    onClick={() => onNavigateTab(link.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-[#164734] text-slate-700 hover:text-white border border-slate-200 hover:border-[#164734] text-xs font-semibold transition-all cursor-pointer group"
                  >
                    <Icon className="w-3.5 h-3.5 text-[#164734] group-hover:text-emerald-200" />
                    <span>{link.label}</span>
                    {link.badge !== null && (
                      <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-red-600 text-white">
                        {link.badge}
                      </span>
                    )}
                    <ArrowUpRight className="w-3 h-3 opacity-60 group-hover:opacity-100" />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Zone Selector Bar with representative icons */}
        <div className="pt-4 border-t border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {locations.length > 6 ? (
            <div className="flex items-center gap-3 w-full lg:w-auto">
              <label htmlFor="live-zone-select" className="text-xs font-semibold text-slate-600 shrink-0">
                Zona del invernadero:
              </label>
              <select
                id="live-zone-select"
                value={currentLocation.id_ubicacion}
                onChange={(e) => onSelectLocation(e.target.value)}
                className="w-full sm:min-w-[280px] px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800"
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
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              {locations.map((loc, idx) => {
                const isSelected = loc.id_ubicacion === currentLocation.id_ubicacion;
                const hasAlert = activeAlerts.some((a) => a.ubicacion_id === loc.id_ubicacion && a.estado !== 'RESUELTA');
                const ZoneIcon = ZONE_ICONS[idx % ZONE_ICONS.length];
                return (
                  <button
                    key={loc.id_ubicacion}
                    type="button"
                    onClick={() => onSelectLocation(loc.id_ubicacion)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#164734] dark:bg-[#A8C58F] text-white dark:text-[#141D19] shadow-[0_4px_14px_rgba(25,76,52,0.22)] dark:shadow-none'
                        : 'bg-slate-50 dark:bg-[#283A30] text-slate-600 dark:text-[#B8C9BE] border border-slate-200 dark:border-[#35483C] hover:bg-slate-100 dark:hover:bg-[#31473B] hover:text-[#26332D] dark:hover:text-[#F1F5EF]'
                    }`}
                  >
                    <ZoneIcon className={`w-3.5 h-3.5 ${isSelected ? 'text-emerald-300 dark:text-[#141D19]' : 'text-[#164734] dark:text-[#A8C58F]'}`} />
                    <span>{loc.nombre}</span>
                    {hasAlert && (
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          isSelected ? 'bg-red-400 animate-ping' : 'bg-red-500'
                        }`}
                        title="Alerta activa en esta zona"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {mysqlDevicesInLoc && mysqlDevicesInLoc.length > 0 && (
            <div className="flex items-center gap-2 shrink-0">
              <label htmlFor="live-device-filter" className="text-xs font-medium text-slate-500 dark:text-[#B8C9BE]">
                Equipo:
              </label>
              <select
                id="live-device-filter"
                value={effectiveDeviceId}
                onChange={(e) => setSelectedMysqlDeviceId(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#141D19] border border-slate-200 dark:border-[#35483C] text-xs font-semibold text-slate-800 dark:text-[#F1F5EF]"
              >
                <option value="ALL">Todos ({mysqlDevicesInLoc.length})</option>
                {mysqlDevicesInLoc.map((d) => (
                  <option key={d.id_dispositivo} value={d.id_dispositivo}>
                    {d.nombre} ({d.codigo})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </section>

      {/* Banner de Alerta Activa */}
      {locationAlert && (
        <div
          role="alert"
          className={`rounded-xl p-4 sm:p-5 border flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm ${
            locationAlert.nivel === 'CRITICA'
              ? 'bg-red-50 border-red-200 text-red-950'
              : 'bg-amber-50 border-amber-200 text-amber-950'
          }`}
        >
          <div className="flex items-center gap-3.5">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                locationAlert.nivel === 'CRITICA' ? 'bg-red-600 text-white' : 'bg-amber-500 text-white'
              }`}
            >
              <AlertOctagon className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span
                  className={`text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                    locationAlert.nivel === 'CRITICA' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  Alerta {locationAlert.nivel === 'CRITICA' ? 'crítica' : 'preventiva'}
                </span>
                <span className="text-xs text-slate-500 tabular-nums">
                  {new Date(locationAlert.fecha_hora).toLocaleTimeString()}
                </span>
              </div>
              <p className="text-sm font-bold mt-1">{locationAlert.mensaje}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenAlertModal(locationAlert)}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold text-white shrink-0 cursor-pointer transition-colors ${
              locationAlert.nivel === 'CRITICA'
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-amber-600 hover:bg-amber-700'
            }`}
          >
            Atender alerta
          </button>
        </div>
      )}

      {/* BENTO GRID ROW 1: Gauges + Estado Ambiental & Diagnóstico */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-5">
        {tempEnabled && (
          <div className="xl:col-span-4">
            <TemperatureKpiCard
              snapshot={rf08Snapshot}
              locationName={currentLocation.nombre}
              streamConnected={rf08StreamConnected}
              isStale={rf08Stale || isDeviceUnavailable(rf08Snapshot?.dispositivo_id)}
            />
          </div>
        )}

        {humEnabled && (
          <div className="xl:col-span-4">
            <HumidityKpiCard
              snapshot={rf09Snapshot}
              locationName={currentLocation.nombre}
              streamConnected={rf08StreamConnected}
              isStale={rf09Stale || isDeviceUnavailable(rf09Snapshot?.dispositivo_id)}
            />
          </div>
        )}

        {/* Columna derecha Bento: Estado Ambiental + Diagnóstico IA + Presión (si aplica) */}
        <div
          className={`${
            tempEnabled && humEnabled
              ? 'md:col-span-2 xl:col-span-4'
              : tempEnabled || humEnabled
              ? 'xl:col-span-8'
              : 'xl:col-span-12'
          } flex flex-col gap-4`}
        >
          {/* Tarjeta de Diagnóstico Inteligente */}
          <div
            className={`flex-1 rounded-2xl p-5 border shadow-[0_1px_3px_rgba(22,71,52,0.04)] dark:shadow-none flex flex-col justify-between gap-4 ${
              isUnusualBehavior
                ? 'bg-gradient-to-br from-amber-50 to-white dark:bg-none dark:bg-[#1D2B23] border-amber-200 dark:border-[#FBBF24]/35'
                : hasAiDiagnosis
                ? 'bg-gradient-to-br from-emerald-50/70 to-white dark:bg-none dark:bg-[#1D2B23] border-emerald-200/80 dark:border-[#4ADE80]/35'
                : 'bg-white dark:bg-[#1D2B23] border-[#D5DDD0] dark:border-[#35483C]'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                    isUnusualBehavior
                      ? 'bg-amber-100 text-amber-700 dark:bg-[#FBBF24]/15 dark:text-[#FBBF24]'
                      : hasAiDiagnosis
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-[#4ADE80]/15 dark:text-[#4ADE80]'
                      : 'bg-slate-100 text-slate-600 dark:bg-[#283A30] dark:text-[#B8C9BE]'
                  }`}
                >
                  <BrainCircuit className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#26332D] dark:text-[#F1F5EF]">Estado General del Clima</h3>
                  <p className="text-xs text-slate-500 dark:text-[#B8C9BE]">Revisión automática de lecturas</p>
                </div>
              </div>

              <span
                className={`text-[11px] px-2.5 py-1 rounded-full font-semibold ${
                  isUnusualBehavior
                    ? 'bg-amber-100 text-amber-800 dark:bg-[#FBBF24]/15 dark:text-[#FBBF24]'
                    : hasAiDiagnosis
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-[#4ADE80]/15 dark:text-[#4ADE80]'
                    : 'bg-slate-100 text-slate-600 dark:bg-[#283A30] dark:text-[#B8C9BE]'
                }`}
              >
                {isUnusualBehavior ? 'Cambio inusual' : hasAiDiagnosis ? 'Estable' : 'En espera'}
              </span>
            </div>

            <div className="space-y-1.5">
              <p className="text-base font-bold text-[#26332D] dark:text-[#F1F5EF]">
                {hasAiDiagnosis
                  ? isUnusualBehavior
                    ? 'Se detectó una variación fuera de lo habitual'
                    : 'El ambiente del invernadero se mantiene estable'
                  : 'Esperando mediciones para analizar'}
              </p>
              <p className="text-xs text-slate-600 dark:text-[#B8C9BE] leading-relaxed">
                {hasAiDiagnosis
                  ? isUnusualBehavior
                    ? 'La lectura actual se aleja del comportamiento reciente de esta zona. Revisa la ventilación o el riego.'
                    : 'No se observan cambios bruscos ni comportamientos anormales en las lecturas recientes.'
                  : 'Cuando los sensores envíen lecturas activas, el sistema evaluará automáticamente si hay cambios inesperados.'}
              </p>
            </div>

            <div className="pt-3 border-t border-slate-200/70 dark:border-[#35483C] flex items-center justify-between text-xs text-slate-500 dark:text-[#B8C9BE]">
              <span>
                {activeSensorConfig
                  ? `Sensor activo: ${activeSensorConfig.nombre || activeSensorConfig.identificador}`
                  : 'Sin sensor asignado en esta zona'}
              </span>
              {onNavigateTab && canAccessTab(userRole, 'ai') && (
                <button
                  type="button"
                  onClick={() => onNavigateTab('ai')}
                  className="text-[#164734] dark:text-[#A8C58F] font-semibold hover:underline cursor-pointer"
                >
                  Ver detalle
                </button>
              )}
            </div>
          </div>

          {/* Tarjeta Opcional Presión Atmosférica */}
          {presEnabled && (
            <div className="bg-white rounded-xl p-4 border border-[#D5DDD0] shadow-[0_1px_3px_rgba(22,71,52,0.04)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-50 border border-indigo-200/80 text-indigo-600 flex items-center justify-center shrink-0">
                  <Gauge className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs font-bold text-[#26332D] block">Presión Atmosférica</span>
                  <span className="text-[11px] text-slate-500">
                    Rango: {activeSensorConfig?.limites.presion_min ?? 980} – {activeSensorConfig?.limites.presion_max ?? 1030} hPa
                  </span>
                </div>
              </div>
              <div className="text-right">
                <span className="text-2xl font-bold text-[#26332D] tabular-nums">
                  {displayPres !== null ? displayPres.toFixed(1) : '--'}
                </span>
                <span className="text-xs font-semibold text-slate-500 ml-1">hPa</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* BENTO GRID ROW 2: Gráfica de Tendencias + Conectividad de Equipos */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-8">
          {activeSensorConfig && chartReadings.length > 0 ? (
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
              locationName={currentLocation.nombre}
              maxGapSeconds={mysqlDevicesInLoc?.[0]?.tolerancia_maxima_segundos ?? 60}
              enabledVariables={{
                temperatura: tempEnabled,
                humedad: humEnabled,
                presion: presEnabled,
              }}
            />
          ) : (
            <div className="h-full bg-white rounded-2xl border border-[#D5DDD0] shadow-[0_1px_3px_rgba(22,71,52,0.04)] p-8 flex flex-col items-center justify-center text-center gap-3 min-h-[280px]">
              <div className="w-14 h-14 rounded-2xl bg-slate-50 border border-slate-200 text-[#164734] flex items-center justify-center">
                <LineChart className="w-7 h-7" />
              </div>
              <div className="space-y-1 max-w-md">
                <h3 className="text-base font-bold text-[#26332D]">
                  Gráfica en espera de mediciones reales
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                  {mysqlDevicesInLoc && mysqlDevicesInLoc.length === 0
                    ? 'Aún no hay dispositivos instalados en esta zona. Cuando registres un equipo y envíe datos, la tendencia aparecerá aquí automáticamente.'
                    : 'Todavía no hay lecturas recientes registradas para trazar la tendencia de temperatura y humedad.'}
                </p>
              </div>
              {onNavigateTab && canAccessTab(userRole, 'devices') && mysqlDevicesInLoc?.length === 0 && (
                <button
                  type="button"
                  onClick={() => onNavigateTab('devices')}
                  className="mt-1 px-4 py-2 rounded-xl bg-[#164734] hover:bg-[#26332D] text-white text-xs font-semibold cursor-pointer transition-colors"
                >
                  Ir a Dispositivos
                </button>
              )}
            </div>
          )}
        </div>

        <div className="xl:col-span-4">
          <DeviceConnectivityPanel devices={mysqlDevicesInLoc ?? null} />
        </div>
      </div>

      {/* BENTO GRID ROW 3: Detalles opcionales (Lecturas Recientes + Resumen por Zonas) */}
      <div className="flex justify-center">
        <button
          type="button"
          onClick={() => setShowDetailedTables((prev) => !prev)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-[#1D2B23] border border-[#D5DDD0] dark:border-[#35483C] text-xs font-semibold text-[#164734] dark:text-[#A8C58F] hover:bg-[#F2F8F4] dark:hover:bg-[#24372C] transition-colors cursor-pointer shadow-xs"
        >
          <Activity className="w-3.5 h-3.5" />
          <span>{showDetailedTables ? 'Ocultar lecturas recientes y resumen por zonas' : 'Ver lecturas recientes y resumen por zonas'}</span>
        </button>
      </div>

      {showDetailedTables && (
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Lecturas Recientes */}
        <div className="xl:col-span-7 h-full bg-white rounded-2xl border border-[#D5DDD0] shadow-[0_1px_3px_rgba(22,71,52,0.04)] p-5 sm:p-6 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 text-[#164734] flex items-center justify-center">
                <Activity className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#26332D]">Lecturas recientes</h3>
                <p className="text-xs text-slate-500">Últimos registros recibidos en {currentLocation.nombre}</p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-[11px] font-semibold inline-flex items-center gap-1.5">
              <Clock className="w-3 h-3" /> En tiempo real
            </span>
          </div>

          {recentRows.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center space-y-2">
              <p className="text-sm font-bold text-slate-800">
                Aún no hay lecturas recientes para esta zona
              </p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                {mysqlDevicesInLoc && mysqlDevicesInLoc.length === 0
                  ? 'No hay dispositivos vinculados a esta zona todavía. Registra un equipo para comenzar a recibir datos.'
                  : 'La conexión está lista. Cuando los sensores envíen mediciones, aparecerán aquí al instante.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
              <div className="min-w-[560px]">
                <div className="grid grid-cols-5 bg-slate-50 text-slate-600 font-bold text-[11px] uppercase tracking-wider border-b border-slate-200 px-4 py-2.5">
                  <div>Hora</div>
                  <div className="text-right text-[#9F5328]">Temperatura</div>
                  <div className="text-right text-[#2D6070]">Humedad</div>
                  <div className="text-right">Variación</div>
                  <div className="text-center">Estado</div>
                </div>

                <VirtualList
                  items={recentRows}
                  rowHeight={42}
                  viewportHeight={252}
                  keyExtractor={(m) => m.id_medicion}
                  renderItem={(m) => (
                    <div className="grid grid-cols-5 items-center px-4 h-[42px] border-b border-slate-100 hover:bg-slate-50/80 transition-colors text-xs tabular-nums">
                      <div className="text-slate-700 font-medium">
                        {new Date(m.timestamp).toLocaleTimeString()}
                      </div>
                      <div
                        className={`text-right font-bold ${
                          m.temperatura !== null && m.temperatura > (activeSensorConfig?.limites.temp_max ?? 30)
                            ? 'text-red-600'
                            : 'text-[#CB8054]'
                        }`}
                      >
                        {m.temperatura === null ? '—' : m.temperatura.toFixed(1) + ' °C'}
                      </div>
                      <div className="text-right font-bold text-[#43869A]">
                        {m.humedad === null ? '—' : m.humedad.toFixed(1) + ' %'}
                      </div>
                      <div className="text-right text-slate-500">
                        {m.score_anomalia_ia === null
                          ? '—'
                          : m.score_anomalia_ia >= 0.7
                          ? 'Inusual'
                          : 'Normal'}
                      </div>
                      <div className="text-center">
                        {m.es_fuera_de_umbral ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-50 text-red-700 text-[11px] font-semibold">
                            <AlertTriangle className="w-3 h-3" /> Alerta
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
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
        </div>

        {/* Resumen por Zonas */}
        <div className="xl:col-span-5 h-full bg-white rounded-2xl border border-[#D5DDD0] shadow-[0_1px_3px_rgba(22,71,52,0.04)] p-5 sm:p-6 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-slate-100 text-[#164734] flex items-center justify-center">
                <Database className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#26332D]">Resumen por zonas</h3>
                <p className="text-xs text-slate-500">Promedios reales almacenados</p>
              </div>
            </div>
            <span className="text-xs font-semibold text-[#164734] bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full tabular-nums">
              {mysqlMediciones.length} lecturas
            </span>
          </div>

          {mysqlResumen.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center space-y-1.5">
              <p className="text-sm font-bold text-slate-800">Sin datos históricos en las zonas</p>
              <p className="text-xs text-slate-500">
                Cuando existan mediciones guardadas, verás aquí el promedio de temperatura y humedad de cada sector.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {mysqlResumen.map((r) => (
                <div
                  key={r.ubicacion_id}
                  className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-200/80 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#26332D] truncate">{r.ubicacion_nombre}</p>
                    <p className="text-[11px] text-slate-500">{r.codigo_area} · {r.total_mediciones} lecturas</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 text-xs font-bold tabular-nums">
                    {r.promedio_temp !== null ? (
                      <>
                        <span className="px-2 py-1 rounded-lg bg-orange-50 text-[#9F5328] border border-orange-200/70">
                          {r.promedio_temp}°C
                        </span>
                        <span className="px-2 py-1 rounded-lg bg-sky-50 text-[#2D6070] border border-sky-200/70">
                          {r.promedio_hum}%
                        </span>
                      </>
                    ) : (
                      <span className="text-slate-400 font-medium">Sin promedio</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      )}
    </div>
  );
});
