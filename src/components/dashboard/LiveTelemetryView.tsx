import React, { useMemo, useState, useEffect } from 'react';
import { useSiteDataVersion } from '../../services/siteData';
import {
  AlertOctagon,
  AlertTriangle,
  Sprout,
  Sun,
  Leaf,
  MapPin,
  Cpu,
  Activity,
  Wrench,
  ArrowRight,
} from 'lucide-react';
import { Ubicacion, Alerta, UserRole } from '../../types/iot';
import {
  DeviceConnectivity,
  fetchAllMaintenances,
  MantenimientoDTO,
} from '../../services/deviceService';
import { ModuleHeader, StatKpiCard } from '../common/ConsolePrimitives';
import { TemperatureKpiCard } from './TemperatureKpiCard';
import { HumidityKpiCard } from './HumidityKpiCard';
import { canAccessTab } from '../../services/authService';
import {
  fetchLocationHumidity,
  fetchLocationTemperature,
  fetchSensores,
  LocationHumiditySnapshotDTO,
  LocationTemperatureSnapshotDTO,
  SensorDTO,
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

interface GreenhouseSummaryDTO {
  invernadero_id: string;
  nombre: string;
  estado?: string;
}

const ZONE_ICONS = [Sprout, Sun, Leaf, MapPin];

function getPlainAlertGuidance(alert: Alerta): string {
  const variable = (alert.variable_alterada || '').toUpperCase();
  const msg = (alert.mensaje || '').toLowerCase();
  if (variable.includes('TEMP') || msg.includes('temperatura')) {
    return 'Revisa la ventilación, mallas de sombra o extractores de esta zona.';
  }
  if (variable.includes('HUM') || msg.includes('humedad')) {
    return 'Revisa el riego, la nebulización o la circulación de aire en esta zona.';
  }
  return 'Verifica las condiciones de esta zona y el estado del sensor.';
}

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
  const catalogRevision = useSiteDataVersion(
    'ubicaciones',
    'dispositivos',
    'sensores',
    'umbrales',
    'mantenimientos'
  );

  const [greenhouses, setGreenhouses] = useState<GreenhouseSummaryDTO[]>([]);
  const [selectedGreenhouseId, setSelectedGreenhouseId] = useState<string>('ALL');
  const [sensorsList, setSensorsList] = useState<SensorDTO[] | null>(null);
  const [maintenancesList, setMaintenancesList] = useState<MantenimientoDTO[] | null>(null);

  // Cargar datos reales de invernaderos, sensores y mantenimientos desde la API
  useEffect(() => {
    let active = true;
    const loadOverview = async () => {
      const [invRes, senRes, mntRes] = await Promise.all([
        fetch('/api/invernaderos', { credentials: 'include' })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
        canAccessTab(userRole, 'sensors')
          ? fetchSensores().catch(() => null)
          : Promise.resolve(null),
        canAccessTab(userRole, 'maintenance')
          ? fetchAllMaintenances().catch(() => null)
          : Promise.resolve(null),
      ]);
      if (!active) return;
      if (invRes && Array.isArray(invRes.items)) {
        setGreenhouses(invRes.items);
        setSelectedGreenhouseId((prev) => {
          if (prev !== 'ALL' && invRes.items.some((g: GreenhouseSummaryDTO) => g.invernadero_id === prev)) {
            return prev;
          }
          return invRes.items.length === 1 ? invRes.items[0].invernadero_id : 'ALL';
        });
      }
      if (senRes && Array.isArray(senRes.items)) setSensorsList(senRes.items);
      if (mntRes && Array.isArray(mntRes.items)) setMaintenancesList(mntRes.items);
    };
    void loadOverview();
    return () => {
      active = false;
    };
  }, [catalogRevision, userRole]);

  // Filtrar zonas por invernadero seleccionado
  const filteredLocations = useMemo(() => {
    if (selectedGreenhouseId === 'ALL') return locations;
    const matching = locations.filter((l) => l.invernadero_id === selectedGreenhouseId);
    return matching.length > 0 ? matching : locations;
  }, [locations, selectedGreenhouseId]);

  const currentLocation =
    filteredLocations.find((l) => l.id_ubicacion === selectedLocationId) || filteredLocations[0];

  const handleGreenhouseChange = (invId: string) => {
    setSelectedGreenhouseId(invId);
    const nextZones =
      invId === 'ALL'
        ? locations
        : locations.filter((l) => l.invernadero_id === invId);
    if (nextZones.length > 0 && !nextZones.some((z) => z.id_ubicacion === selectedLocationId)) {
      onSelectLocation(nextZones[0].id_ubicacion);
    }
  };

  // Tiempo real (SSE + fallback REST 5s + control de antigüedad de 30s)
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
        if (Date.now() - Date.parse(rf08Snapshot.fecha_hora_utc) > 30_000) setRf08Stale(true);
      }
      if (rf09Snapshot?.fecha_hora_utc) {
        if (Date.now() - Date.parse(rf09Snapshot.fecha_hora_utc) > 30_000) setRf09Stale(true);
      }
    };
    const timer = window.setInterval(checkStaleness, 2_000);
    return () => window.clearInterval(timer);
  }, [rf08Snapshot?.fecha_hora_utc, rf09Snapshot?.fecha_hora_utc]);

  // Conteos reales para las 4 tarjetas de resumen
  const openAlerts = useMemo(
    () => activeAlerts.filter((a) => a.estado !== 'RESUELTA'),
    [activeAlerts]
  );
  const criticalAlerts = useMemo(
    () => openAlerts.filter((a) => a.nivel === 'CRITICA'),
    [openAlerts]
  );
  const preventiveAlertsCount = openAlerts.length - criticalAlerts.length;

  // Única alerta de mayor prioridad
  const topPriorityAlert = useMemo(() => {
    if (openAlerts.length === 0) return null;
    const locId = currentLocation?.id_ubicacion;
    return (
      openAlerts.find((a) => a.ubicacion_id === locId && a.nivel === 'CRITICA') ||
      criticalAlerts[0] ||
      openAlerts.find((a) => a.ubicacion_id === locId) ||
      openAlerts[0]
    );
  }, [openAlerts, criticalAlerts, currentLocation?.id_ubicacion]);

  const connectivityStats = useMemo(() => {
    if (!connectivity) return null;
    let online = 0;
    let offline = 0;
    for (const d of connectivity) {
      if (d.estado !== 'INACTIVO' && d.activo_administrativamente !== false) {
        if (d.estado === 'ONLINE') online++;
        else offline++;
      }
    }
    return { online, offline, total: online + offline };
  }, [connectivity]);

  const sensorStats = useMemo(() => {
    if (!sensorsList) return null;
    let activos = 0;
    let otros = 0;
    for (const s of sensorsList) {
      if (s.estado === 'ACTIVO') activos++;
      else otros++;
    }
    return { total: sensorsList.length, activos, otros };
  }, [sensorsList]);

  const maintenanceStats = useMemo(() => {
    if (!maintenancesList) return null;
    const pendientes = maintenancesList.filter(
      (m) => (m.estado || '').toUpperCase() !== 'COMPLETADO'
    ).length;
    return { pendientes, total: maintenancesList.length };
  }, [maintenancesList]);

  const isDeviceUnavailable = (deviceId?: string | null) =>
    !connectivity ||
    (!!deviceId &&
      !connectivity.some(
        (device) =>
          device.id_dispositivo === deviceId && ['ONLINE', 'ADVERTENCIA'].includes(device.estado)
      ));

  const hasLiveTemp = Boolean(
    rf08Snapshot &&
      rf08Snapshot.temperatura_actual !== null &&
      !rf08Stale &&
      !isDeviceUnavailable(rf08Snapshot.dispositivo_id)
  );
  const hasLiveHum = Boolean(
    rf09Snapshot &&
      rf09Snapshot.humedad_actual !== null &&
      !rf09Stale &&
      !isDeviceUnavailable(rf09Snapshot.dispositivo_id)
  );
  const currentReadingOutOfRange = Boolean(
    (hasLiveTemp && rf08Snapshot?.estado_termico === 'FUERA DE RANGO') ||
      (hasLiveHum && rf09Snapshot?.estado_humedad === 'FUERA DE RANGO')
  );

  const isAlertInCurrentZone = Boolean(
    topPriorityAlert && topPriorityAlert.ubicacion_id === currentLocation?.id_ubicacion
  );
  const isHistoricalPendingAlert = Boolean(
    topPriorityAlert &&
      isAlertInCurrentZone &&
      (hasLiveTemp || hasLiveHum) &&
      !currentReadingOutOfRange
  );

  const navigateIfAllowed = (tab: string) => {
    if (onNavigateTab && canAccessTab(userRole, tab)) {
      onNavigateTab(tab);
    }
  };

  const selectedGreenhouseName = useMemo(() => {
    if (selectedGreenhouseId !== 'ALL') {
      return greenhouses.find((g) => g.invernadero_id === selectedGreenhouseId)?.nombre || 'Mi invernadero';
    }
    if (greenhouses.length === 1) return greenhouses[0].nombre;
    return 'Mis invernaderos';
  }, [greenhouses, selectedGreenhouseId]);

  const headerSummaryText = useMemo(() => {
    const invCount = greenhouses.length || 1;
    const invTxt = `${invCount} ${invCount === 1 ? 'invernadero' : 'invernaderos'}`;
    const zonTxt = `${locations.length} ${locations.length === 1 ? 'zona activa' : 'zonas activas'}`;
    return `${invTxt} · ${zonTxt}`;
  }, [greenhouses.length, locations.length]);

  const zoneSubTabs = useMemo(() => {
    if (filteredLocations.length > 6) return undefined;
    return filteredLocations.map((loc, idx) => {
      const zoneAlerts = openAlerts.filter((a) => a.ubicacion_id === loc.id_ubicacion).length;
      const ZoneIcon = ZONE_ICONS[idx % ZONE_ICONS.length];
      return {
        id: loc.id_ubicacion,
        label: loc.nombre,
        icon: <ZoneIcon className="w-3.5 h-3.5 shrink-0" />,
        badge: zoneAlerts > 0 ? zoneAlerts : null,
      };
    });
  }, [filteredLocations, openAlerts]);

  if (!currentLocation) {
    return (
      <div className="rounded-2xl bg-white dark:bg-[#1D2B23] border border-[#D5DDD0] dark:border-[#35483C] shadow-[0_1px_3px_rgba(22,71,52,0.04)] p-10 text-center space-y-2.5">
        <div className="w-11 h-11 rounded-xl bg-[#EBF2E4] dark:bg-[#283A30] text-[#164734] dark:text-[#A8C58F] flex items-center justify-center mx-auto">
          <Sprout className="w-5 h-5" />
        </div>
        <h3 className="font-display text-base font-bold text-[#26332D] dark:text-[#F1F5EF]">
          Aún no tienes zonas activas
        </h3>
        <p className="text-sm text-[#4F5D56] dark:text-[#B8C9BE] max-w-md mx-auto">
          Registra una zona en Mis invernaderos para visualizar aquí las lecturas en tiempo real.
        </p>
      </div>
    );
  }

  const topAlertZoneName = topPriorityAlert
    ? locations.find((l) => l.id_ubicacion === topPriorityAlert.ubicacion_id)?.nombre ||
      topPriorityAlert.ubicacion_id
    : '';

  return (
    <div className="space-y-4 font-sans">
      {/* 1. Encabezado con conteo de invernaderos/zonas y selector integrado */}
      <ModuleHeader
        eyebrow="Inicio"
        title={selectedGreenhouseName}
        description={headerSummaryText}
        icon={<Sprout className="w-5 h-5" />}
        subTabs={zoneSubTabs}
        activeSubTab={currentLocation.id_ubicacion}
        onSelectSubTab={onSelectLocation}
        actions={
          greenhouses.length > 1 || filteredLocations.length > 6 ? (
            <div className="flex flex-wrap items-center gap-2">
              {greenhouses.length > 1 && (
                <select
                  aria-label="Seleccionar invernadero"
                  value={selectedGreenhouseId}
                  onChange={(e) => handleGreenhouseChange(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-[#F7F8F3] dark:bg-[#283A30] border border-[#D5DDD0] dark:border-[#35483C] text-xs font-semibold text-[#26332D] dark:text-[#F1F5EF]"
                >
                  <option value="ALL">Todos los invernaderos ({greenhouses.length})</option>
                  {greenhouses.map((g) => (
                    <option key={g.invernadero_id} value={g.invernadero_id}>
                      {g.nombre}
                    </option>
                  ))}
                </select>
              )}
              {filteredLocations.length > 6 && (
                <select
                  aria-label="Seleccionar zona"
                  value={currentLocation.id_ubicacion}
                  onChange={(e) => onSelectLocation(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-[#F7F8F3] dark:bg-[#283A30] border border-[#D5DDD0] dark:border-[#35483C] text-xs font-semibold text-[#26332D] dark:text-[#F1F5EF]"
                >
                  {filteredLocations.map((loc) => {
                    const hasAlert = openAlerts.some((a) => a.ubicacion_id === loc.id_ubicacion);
                    return (
                      <option key={loc.id_ubicacion} value={loc.id_ubicacion}>
                        {loc.nombre}{hasAlert ? ' · Con alerta' : ''}
                      </option>
                    );
                  })}
                </select>
              )}
            </div>
          ) : undefined
        }
      />

      {/* 2. Cuatro tarjetas compactas: Equipos, Sensores, Alertas, Mantenimientos */}
      <section aria-label="Resumen operativo" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <div
          role="button"
          tabIndex={0}
          onClick={() => navigateIfAllowed('devices')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') navigateIfAllowed('devices');
          }}
          className={canAccessTab(userRole, 'devices') ? 'cursor-pointer focus:outline-none' : undefined}
        >
          <StatKpiCard
            label="Equipos"
            value={connectivityStats ? `${connectivityStats.online}/${connectivityStats.total}` : '—'}
            subtitle={
              connectivityStats
                ? `${connectivityStats.offline} desconectado(s)`
                : 'Consultando...'
            }
            tone={connectivityStats && connectivityStats.offline > 0 ? 'warning' : 'connectivity'}
            icon={<Cpu className="w-4 h-4" />}
          />
        </div>

        <div
          role="button"
          tabIndex={0}
          onClick={() => navigateIfAllowed('sensors')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') navigateIfAllowed('sensors');
          }}
          className={canAccessTab(userRole, 'sensors') ? 'cursor-pointer focus:outline-none' : undefined}
        >
          <StatKpiCard
            label="Sensores"
            value={sensorStats ? sensorStats.total : '—'}
            subtitle={
              sensorStats
                ? sensorStats.otros > 0
                  ? `${sensorStats.activos} activos · ${sensorStats.otros} en revisión`
                  : `${sensorStats.activos} activos`
                : 'Consultando...'
            }
            tone={sensorStats && sensorStats.otros > 0 ? 'warning' : 'humidity'}
            icon={<Activity className="w-4 h-4" />}
          />
        </div>

        <div
          role="button"
          tabIndex={0}
          onClick={() => navigateIfAllowed('alerts')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') navigateIfAllowed('alerts');
          }}
          className="cursor-pointer focus:outline-none"
        >
          <StatKpiCard
            label="Alertas"
            value={openAlerts.length}
            subtitle={
              criticalAlerts.length > 0
                ? `${criticalAlerts.length} crítica(s) · ${preventiveAlertsCount} preventiva(s)`
                : openAlerts.length > 0
                  ? `${openAlerts.length} preventiva(s)`
                  : 'Sin alertas activas'
            }
            tone={criticalAlerts.length > 0 ? 'danger' : openAlerts.length > 0 ? 'warning' : 'forest'}
            icon={<AlertTriangle className="w-4 h-4" />}
          />
        </div>

        <div
          role="button"
          tabIndex={0}
          onClick={() => navigateIfAllowed('maintenance')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') navigateIfAllowed('maintenance');
          }}
          className={canAccessTab(userRole, 'maintenance') ? 'cursor-pointer focus:outline-none' : undefined}
        >
          <StatKpiCard
            label="Mantenimientos"
            value={maintenanceStats ? maintenanceStats.pendientes : '—'}
            subtitle={
              maintenanceStats
                ? maintenanceStats.pendientes > 0
                  ? `pendientes · ${maintenanceStats.total} en historial`
                  : `Sin pendientes · ${maintenanceStats.total} realizados`
                : 'Consultando...'
            }
            tone={maintenanceStats && maintenanceStats.pendientes > 0 ? 'warning' : 'neutral'}
            icon={<Wrench className="w-4 h-4" />}
          />
        </div>
      </section>

      {/* 3. Protagonistas: Indicadores semicirculares de Temperatura y Humedad en tiempo real */}
      <section aria-label="Temperatura y humedad en tiempo real" className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <TemperatureKpiCard
          snapshot={rf08Snapshot}
          locationName={currentLocation.nombre}
          streamConnected={rf08StreamConnected}
          isStale={rf08Stale || isDeviceUnavailable(rf08Snapshot?.dispositivo_id)}
        />
        <HumidityKpiCard
          snapshot={rf09Snapshot}
          locationName={currentLocation.nombre}
          streamConnected={rf08StreamConnected}
          isStale={rf09Stale || isDeviceUnavailable(rf09Snapshot?.dispositivo_id)}
        />
      </section>

      {/* 4. Única alerta de mayor prioridad (solo cuando existen alertas abiertas) */}
      {topPriorityAlert && (
        <div
          role="alert"
          className={`relative overflow-hidden rounded-2xl bg-white dark:bg-[#1D2B23] border shadow-[0_1px_3px_rgba(22,71,52,0.04)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
            topPriorityAlert.nivel === 'CRITICA'
              ? 'border-red-200 dark:border-[#F87171]/35'
              : 'border-[#EBD5C5] dark:border-[#FBBF24]/35'
          }`}
        >
          <div
            className={`absolute top-0 left-0 right-0 h-[3px] ${
              topPriorityAlert.nivel === 'CRITICA'
                ? 'bg-red-600 dark:bg-[#F87171]'
                : 'bg-[#CB8054] dark:bg-[#FBBF24]'
            }`}
          />

          <div className="flex items-start gap-3.5 min-w-0 pt-0.5">
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                topPriorityAlert.nivel === 'CRITICA'
                  ? 'bg-red-50 text-red-700 border border-red-200 dark:bg-[#F87171]/15 dark:text-[#F87171] dark:border-[#F87171]/30'
                  : 'bg-[#FDF4ED] text-[#B56537] border border-[#EBD5C5] dark:bg-[#FBBF24]/15 dark:text-[#FBBF24] dark:border-[#FBBF24]/30'
              }`}
            >
              <AlertOctagon className="w-4 h-4" />
            </div>

            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${
                    isHistoricalPendingAlert
                      ? 'bg-[#F7F8F3] text-[#4F5D56] border-[#D5DDD0] dark:bg-[#283A30] dark:text-[#B8C9BE] dark:border-[#35483C]'
                      : topPriorityAlert.nivel === 'CRITICA'
                        ? 'bg-red-50 text-red-700 border-red-200 dark:bg-[#F87171]/15 dark:text-[#F87171] dark:border-[#F87171]/30'
                        : 'bg-[#FDF4ED] text-[#9F5328] border-[#EBD5C5] dark:bg-[#FBBF24]/15 dark:text-[#FBBF24] dark:border-[#FBBF24]/30'
                  }`}
                >
                  {isHistoricalPendingAlert
                    ? 'Evento anterior pendiente'
                    : topPriorityAlert.nivel === 'CRITICA'
                      ? 'Alerta prioritaria'
                      : 'Aviso pendiente'}
                </span>
                <span className="text-xs font-medium text-[#26332D] dark:text-[#F1F5EF]">
                  {topAlertZoneName}
                </span>
                <span className="text-xs text-[#4F5D56] dark:text-[#B8C9BE] tabular-nums">
                  ·{' '}
                  {new Date(topPriorityAlert.fecha_hora).toLocaleString('es-CO', {
                    dateStyle: 'short',
                    timeStyle: 'short',
                  })}
                </span>
              </div>
              <p className="text-sm font-bold text-[#26332D] dark:text-[#F1F5EF] leading-snug">
                {topPriorityAlert.mensaje}
              </p>
              <p className="text-xs text-[#4F5D56] dark:text-[#B8C9BE]">
                {isHistoricalPendingAlert
                  ? 'Las lecturas actuales de esta zona ya son normales. Confirma en campo y cierra el aviso.'
                  : getPlainAlertGuidance(topPriorityAlert)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0 self-start sm:self-center">
            {openAlerts.length > 1 && (
              <button
                type="button"
                onClick={() => navigateIfAllowed('alerts')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#164734] dark:text-[#A8C58F] hover:underline cursor-pointer"
              >
                Ver todas ({openAlerts.length}) <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenAlertModal(topPriorityAlert)}
              className={`px-4 py-2 rounded-lg text-xs font-semibold text-white cursor-pointer transition-colors ${
                topPriorityAlert.nivel === 'CRITICA'
                  ? 'bg-red-600 hover:bg-red-700'
                  : 'bg-[#B56537] hover:bg-[#9F5328]'
              }`}
            >
              Atender alerta
            </button>
          </div>
        </div>
      )}
    </div>
  );
});
