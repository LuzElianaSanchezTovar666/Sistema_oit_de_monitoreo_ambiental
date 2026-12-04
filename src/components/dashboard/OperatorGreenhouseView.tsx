import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Info,
  Leaf,
  MapPin,
  Sprout,
  Sun,
} from 'lucide-react';
import { Alerta, Ubicacion } from '../../types/iot';
import { useSiteDataVersion } from '../../services/siteData';
import { ModuleHeader, StatKpiCard, ToneVariant } from '../common/ConsolePrimitives';
import {
  fetchLocationHumidity,
  fetchLocationTemperature,
  LocationHumiditySnapshotDTO,
  LocationTemperatureSnapshotDTO,
} from '../../services/sensorService';
import { TemperatureKpiCard } from './TemperatureKpiCard';
import { HumidityKpiCard } from './HumidityKpiCard';

interface OperatorGreenhouseViewProps {
  locations: Ubicacion[];
  selectedLocationId: string;
  onSelectLocation: (id: string) => void;
  activeAlerts: Alerta[];
  onOpenAlertModal: (alert: Alerta) => void;
  onNavigateTab?: (tab: string) => void;
}

const ZONE_ICONS = [Sprout, Sun, Leaf, MapPin];

export const OperatorGreenhouseView: React.FC<OperatorGreenhouseViewProps> = ({
  locations,
  selectedLocationId,
  onSelectLocation,
  activeAlerts,
  onOpenAlertModal,
  onNavigateTab,
}) => {
  const siteDataVersion = useSiteDataVersion();
  const currentLocation =
    locations.find((l) => l.id_ubicacion === selectedLocationId) || locations[0];

  const [greenhouseName, setGreenhouseName] = useState<string>('Mi invernadero');
  const [rf08Snapshot, setRf08Snapshot] = useState<LocationTemperatureSnapshotDTO | null>(null);
  const [rf09Snapshot, setRf09Snapshot] = useState<LocationHumiditySnapshotDTO | null>(null);
  const [streamConnected, setStreamConnected] = useState(false);
  const [rf08Stale, setRf08Stale] = useState(false);
  const [rf09Stale, setRf09Stale] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/invernaderos', { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.items?.length) return;
        setGreenhouseName(data.items[0].nombre || 'Mi invernadero');
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [siteDataVersion]);

  useEffect(() => {
    const locId = currentLocation?.id_ubicacion;
    setRf08Snapshot(null);
    setRf09Snapshot(null);
    setStreamConnected(false);
    setRf08Stale(false);
    setRf09Stale(false);
    if (!locId) return;
    let active = true;

    const loadSnapshots = async () => {
      try {
        const [tSnap, hSnap] = await Promise.all([
          fetchLocationTemperature(locId),
          fetchLocationHumidity(locId),
        ]);
        if (!active) return;
        setRf08Snapshot(tSnap);
        setRf09Snapshot(hSnap);
        setRf08Stale(!tSnap?.datos_recientes);
        setRf09Stale(!hSnap?.datos_recientes);
      } catch {
        // Silent retry
      }
    };

    void loadSnapshots();
    const timer = window.setInterval(() => void loadSnapshots(), 5_000);

    let es: EventSource | null = null;
    if (typeof EventSource !== 'undefined') {
      es = new EventSource(
        `/api/mediciones/stream/temperatura?ubicacion_id=${encodeURIComponent(locId)}`,
        { withCredentials: true }
      );
      const handleEvent = (ev: MessageEvent) => {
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
          // Ignorar payload malformado
        }
      };
      es.onopen = () => {
        if (active) setStreamConnected(true);
      };
      es.addEventListener('snapshot', handleEvent);
      es.addEventListener('temperatura', handleEvent);
      es.onerror = () => {
        if (active) setStreamConnected(false);
      };
    }

    return () => {
      active = false;
      window.clearInterval(timer);
      if (es) es.close();
    };
  }, [currentLocation?.id_ubicacion, siteDataVersion]);

  useEffect(() => {
    const checkStaleness = () => {
      if (rf08Snapshot?.fecha_hora_utc && Date.now() - Date.parse(rf08Snapshot.fecha_hora_utc) > 30_000) {
        setRf08Stale(true);
      }
      if (rf09Snapshot?.fecha_hora_utc && Date.now() - Date.parse(rf09Snapshot.fecha_hora_utc) > 30_000) {
        setRf09Stale(true);
      }
    };
    const timer = window.setInterval(checkStaleness, 2_000);
    return () => window.clearInterval(timer);
  }, [rf08Snapshot?.fecha_hora_utc, rf09Snapshot?.fecha_hora_utc]);

  const openAlerts = useMemo(
    () => activeAlerts.filter((a) => a.estado !== 'RESUELTA'),
    [activeAlerts]
  );
  const criticalAlertsCount = useMemo(
    () => openAlerts.filter((a) => a.nivel === 'CRITICA').length,
    [openAlerts]
  );
  const locationAlert = useMemo(() => {
    const zoneOpen = openAlerts.filter((a) => a.ubicacion_id === currentLocation?.id_ubicacion);
    return zoneOpen.find((a) => a.nivel === 'CRITICA') || zoneOpen[0];
  }, [openAlerts, currentLocation]);

  const hasCurrentLiveReading = Boolean(
    (rf08Snapshot?.datos_recientes && rf08Snapshot.temperatura_actual !== null) ||
      (rf09Snapshot?.datos_recientes && rf09Snapshot.humedad_actual !== null)
  );
  const currentReadingOutOfRange = Boolean(
    rf08Snapshot?.estado_termico === 'FUERA DE RANGO' ||
      rf09Snapshot?.estado_humedad === 'FUERA DE RANGO'
  );
  const isHistoricalPendingAlert = Boolean(
    locationAlert && hasCurrentLiveReading && !currentReadingOutOfRange
  );

  const environmentalStatus = useMemo((): {
    label: string;
    detail: string;
    tone: ToneVariant;
  } => {
    if (locationAlert?.nivel === 'CRITICA') {
      return {
        label: 'Atención',
        detail: isHistoricalPendingAlert
          ? 'Clima actual normal · alerta pendiente'
          : 'Problema ambiental activo en esta zona',
        tone: 'danger',
      };
    }
    if (criticalAlertsCount > 0) {
      return {
        label: 'Atención',
        detail: `${criticalAlertsCount} alerta(s) crítica(s) en otra zona`,
        tone: 'danger',
      };
    }
    if (locationAlert || currentReadingOutOfRange) {
      return {
        label: 'Revisar',
        detail: isHistoricalPendingAlert
          ? 'Clima actual normal · aviso pendiente'
          : 'Condición fuera del rango ideal',
        tone: 'warning',
      };
    }
    if (openAlerts.length > 0) {
      return {
        label: 'Revisar',
        detail: `${openAlerts.length} aviso(s) en otras zonas`,
        tone: 'warning',
      };
    }
    if (hasCurrentLiveReading) {
      return {
        label: 'Óptimo',
        detail: 'Clima estable en rango ideal',
        tone: 'forest',
      };
    }
    return {
      label: 'En espera',
      detail: 'Esperando lecturas recientes',
      tone: 'neutral',
    };
  }, [
    locationAlert,
    isHistoricalPendingAlert,
    criticalAlertsCount,
    currentReadingOutOfRange,
    openAlerts.length,
    hasCurrentLiveReading,
  ]);

  const zoneSubTabs = useMemo(() => {
    if (locations.length > 6) return undefined;
    return locations.map((loc, idx) => {
      const zoneAlerts = openAlerts.filter((a) => a.ubicacion_id === loc.id_ubicacion).length;
      const ZoneIcon = ZONE_ICONS[idx % ZONE_ICONS.length];
      return {
        id: loc.id_ubicacion,
        label: loc.nombre,
        icon: <ZoneIcon className="w-3.5 h-3.5 shrink-0" />,
        badge: zoneAlerts > 0 ? zoneAlerts : null,
      };
    });
  }, [locations, openAlerts]);

  if (!currentLocation) {
    return (
      <div className="rounded-2xl bg-white dark:bg-[#1D2B23] border border-[#D5DDD0] dark:border-[#35483C] shadow-[0_1px_3px_rgba(22,71,52,0.04)] p-10 text-center space-y-2.5">
        <div className="w-11 h-11 rounded-xl bg-[#EBF2E4] dark:bg-[#283A30] text-[#164734] dark:text-[#A8C58F] flex items-center justify-center mx-auto">
          <Sprout className="w-5 h-5" />
        </div>
        <h3 className="font-display text-base font-bold text-[#26332D] dark:text-[#F1F5EF]">
          Aún no hay zonas configuradas
        </h3>
        <p className="text-sm text-[#4F5D56] dark:text-[#B8C9BE] max-w-md mx-auto">
          Cuando el administrador registre las zonas del invernadero, podrás consultar aquí sus condiciones actuales.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5 font-sans">
      <ModuleHeader
        eyebrow="Invernadero asignado"
        title={greenhouseName}
        description={`Zona seleccionada: ${currentLocation.nombre}`}
        icon={<Sprout className="w-5 h-5" />}
        subTabs={zoneSubTabs}
        activeSubTab={currentLocation.id_ubicacion}
        onSelectSubTab={onSelectLocation}
        actions={
          locations.length > 6 ? (
            <select
              value={currentLocation.id_ubicacion}
              onChange={(e) => onSelectLocation(e.target.value)}
              aria-label="Seleccionar zona"
              className="px-3.5 py-2 rounded-lg bg-[#F7F8F3] dark:bg-[#283A30] border border-[#D5DDD0] dark:border-[#35483C] text-xs font-semibold text-[#26332D] dark:text-[#F1F5EF]"
            >
              {locations.map((loc) => {
                const hasAlert = openAlerts.some((a) => a.ubicacion_id === loc.id_ubicacion);
                return (
                  <option key={loc.id_ubicacion} value={loc.id_ubicacion}>
                    {loc.nombre}{hasAlert ? ' · Con alerta' : ''}
                  </option>
                );
              })}
            </select>
          ) : undefined
        }
      />

      <section aria-label="Temperatura y humedad en tiempo real" className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <TemperatureKpiCard
          snapshot={rf08Snapshot}
          locationName={currentLocation.nombre}
          streamConnected={streamConnected}
          isStale={rf08Stale}
        />
        <HumidityKpiCard
          snapshot={rf09Snapshot}
          locationName={currentLocation.nombre}
          streamConnected={streamConnected}
          isStale={rf09Stale}
        />
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <StatKpiCard
          label="Estado ambiental"
          value={environmentalStatus.label}
          subtitle={environmentalStatus.detail}
          tone={environmentalStatus.tone}
          icon={
            environmentalStatus.tone === 'forest' ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : environmentalStatus.tone === 'danger' ? (
              <AlertOctagon className="w-4 h-4" />
            ) : (
              <Info className="w-4 h-4" />
            )
          }
        />

        <div
          role="button"
          tabIndex={0}
          onClick={() => onNavigateTab && onNavigateTab('alerts')}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && onNavigateTab) onNavigateTab('alerts');
          }}
          className="cursor-pointer focus:outline-none"
        >
          <StatKpiCard
            label="Alertas pendientes"
            value={openAlerts.length}
            subtitle={
              criticalAlertsCount > 0
                ? `${criticalAlertsCount} crítica(s) por atender`
                : openAlerts.length > 0
                  ? 'Clic para revisar avisos'
                  : 'Sin avisos pendientes'
            }
            badgeText={criticalAlertsCount > 0 ? 'Crítica' : openAlerts.length > 0 ? 'Pendiente' : 'Al día'}
            tone={criticalAlertsCount > 0 ? 'danger' : openAlerts.length > 0 ? 'warning' : 'forest'}
            icon={<AlertTriangle className="w-4 h-4" />}
          />
        </div>
      </section>

      {locationAlert ? (
        <div
          role="alert"
          className={`relative overflow-hidden rounded-2xl bg-white dark:bg-[#1D2B23] border shadow-[0_1px_3px_rgba(22,71,52,0.04)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
            locationAlert.nivel === 'CRITICA'
              ? 'border-red-200 dark:border-[#F87171]/35'
              : 'border-[#EBD5C5] dark:border-[#FBBF24]/35'
          }`}
        >
          <div
            className={`absolute top-0 left-0 right-0 h-[3px] ${
              locationAlert.nivel === 'CRITICA'
                ? 'bg-red-600 dark:bg-[#F87171]'
                : 'bg-[#CB8054] dark:bg-[#FBBF24]'
            }`}
          />
          <div className="flex items-start gap-3.5 min-w-0 pt-0.5">
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                locationAlert.nivel === 'CRITICA'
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
                      : locationAlert.nivel === 'CRITICA'
                        ? 'bg-red-50 text-red-700 border-red-200 dark:bg-[#F87171]/15 dark:text-[#F87171] dark:border-[#F87171]/30'
                        : 'bg-[#FDF4ED] text-[#9F5328] border-[#EBD5C5] dark:bg-[#FBBF24]/15 dark:text-[#FBBF24] dark:border-[#FBBF24]/30'
                  }`}
                >
                  {isHistoricalPendingAlert
                    ? 'Alerta anterior pendiente'
                    : locationAlert.nivel === 'CRITICA'
                      ? 'Problema ambiental activo'
                      : 'Aviso activo'}
                </span>
                <span className="text-xs text-[#4F5D56] dark:text-[#B8C9BE] tabular-nums">
                  {new Date(locationAlert.fecha_hora).toLocaleString('es-CO', {
                    dateStyle: 'short',
                    timeStyle: 'short',
                  })}
                </span>
              </div>
              <p className="text-sm font-bold text-[#26332D] dark:text-[#F1F5EF] leading-snug">
                {locationAlert.mensaje}
              </p>
              <p className="text-xs text-[#4F5D56] dark:text-[#B8C9BE]">
                {isHistoricalPendingAlert
                  ? 'Las lecturas actuales ya están dentro de lo normal. Confirma en campo y marca este aviso como atendido.'
                  : 'Revisa las condiciones de esta zona y atiende el aviso cuanto antes.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenAlertModal(locationAlert)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold text-white shrink-0 cursor-pointer transition-colors ${
              locationAlert.nivel === 'CRITICA'
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-[#B56537] hover:bg-[#9F5328]'
            }`}
          >
            Atender alerta
          </button>
        </div>
      ) : openAlerts.length > 0 && onNavigateTab ? (
        <div className="relative overflow-hidden rounded-2xl bg-white dark:bg-[#1D2B23] border border-[#EBD5C5] dark:border-[#FBBF24]/35 shadow-[0_1px_3px_rgba(22,71,52,0.04)] px-5 py-3.5 flex items-center justify-between gap-3">
          <div className="absolute top-0 left-0 right-0 h-[3px] bg-[#CB8054] dark:bg-[#FBBF24]" />
          <p className="text-xs font-medium text-[#26332D] dark:text-[#F1F5EF]">
            Esta zona no tiene avisos activos, pero hay <strong>{openAlerts.length}</strong> alerta(s) pendiente(s) en otras zonas.
          </p>
          <button
            type="button"
            onClick={() => onNavigateTab('alerts')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#164734] dark:text-[#A8C58F] hover:underline shrink-0 cursor-pointer"
          >
            Ver alertas <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : null}
    </div>
  );
};
