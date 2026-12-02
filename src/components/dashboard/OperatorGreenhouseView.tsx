import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertOctagon,
  ArrowUpRight,
  BrainCircuit,
  CheckCircle2,
  Leaf,
  LineChart,
  MapPin,
  Sprout,
  Sun,
} from 'lucide-react';
import { Alerta, Ubicacion } from '../../types/iot';
import { useSiteDataVersion } from '../../services/siteData';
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
import { TemperatureKpiCard } from './TemperatureKpiCard';
import { HumidityKpiCard } from './HumidityKpiCard';
import { TelemetryChart } from './TelemetryChart';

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
  const currentLocation = locations.find((l) => l.id_ubicacion === selectedLocationId) || locations[0];

  const [telemetrySensores, setTelemetrySensores] = useState<DashboardTelemetryItemDTO[]>([]);
  const [sensorConfigs, setSensorConfigs] = useState<DashboardTelemetrySensorDTO[]>([]);
  const [rf08Snapshot, setRf08Snapshot] = useState<LocationTemperatureSnapshotDTO | null>(null);
  const [rf09Snapshot, setRf09Snapshot] = useState<LocationHumiditySnapshotDTO | null>(null);
  const [streamConnected, setStreamConnected] = useState(false);
  const [recentReadings, setRecentReadings] = useState<DashboardMedicionDTO[]>([]);
  const [zoneSummary, setZoneSummary] = useState<DashboardUbicacionResumenDTO[]>([]);

  useEffect(() => {
    let active = true;
    const loadTelemetry = async () => {
      try {
        const res = await fetchDashboardTelemetry();
        if (active) {
          setTelemetrySensores(res.mediciones || []);
          setSensorConfigs(res.sensores || []);
        }
      } catch {
        // Silent background retry
      }
    };
    void loadTelemetry();
    const timer = window.setInterval(() => void loadTelemetry(), 15000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [siteDataVersion]);

  useEffect(() => {
    if (!currentLocation) return;
    let active = true;

    const loadSnapshots = async () => {
      try {
        const [tSnap, hSnap, dash] = await Promise.all([
          fetchLocationTemperature(currentLocation.id_ubicacion),
          fetchLocationHumidity(currentLocation.id_ubicacion),
          fetchDashboardMedicionesPorUbicacion(currentLocation.id_ubicacion),
        ]);
        if (!active) return;
        setRf08Snapshot(tSnap);
        setRf09Snapshot(hSnap);
        setRecentReadings(dash.mediciones || []);
        setZoneSummary(dash.resumen_por_ubicacion || []);
      } catch {
        // Silent retry
      }
    };

    void loadSnapshots();
    const timer = window.setInterval(() => void loadSnapshots(), 15000);

    const es = new EventSource(
      `/api/mediciones/stream/temperatura?ubicacion_id=${encodeURIComponent(currentLocation.id_ubicacion)}`
    );
    es.onopen = () => {
      if (active) setStreamConnected(true);
    };
    es.onmessage = () => {
      if (active) {
        setStreamConnected(true);
        void loadSnapshots();
      }
    };
    es.onerror = () => {
      if (active) setStreamConnected(false);
    };

    return () => {
      active = false;
      window.clearInterval(timer);
      es.close();
    };
  }, [currentLocation?.id_ubicacion, siteDataVersion]);

  const locationTelemetry = useMemo(
    () =>
      currentLocation
        ? telemetrySensores.filter((item) => item.ubicacion_id === currentLocation.id_ubicacion)
        : [],
    [telemetrySensores, currentLocation]
  );

  const primaryReading = locationTelemetry[0];
  const primaryLimits = useMemo(
    () =>
      currentLocation
        ? sensorConfigs.find((s) => s.ubicacion_id === currentLocation.id_ubicacion)?.limites
        : undefined,
    [sensorConfigs, currentLocation]
  );

  const hasSimulatedData = useMemo(
    () => Boolean(primaryReading || recentReadings.length > 0),
    [primaryReading, recentReadings.length]
  );

  const locationAlert = useMemo(
    () =>
      currentLocation
        ? activeAlerts.find(
            (a) => a.ubicacion_id === currentLocation.id_ubicacion && a.estado !== 'RESUELTA'
          )
        : undefined,
    [activeAlerts, currentLocation]
  );

  const isUnusualBehavior = useMemo(
    () =>
      Boolean(
        (primaryReading?.score_anomalia_ia !== null &&
          primaryReading?.score_anomalia_ia !== undefined &&
          primaryReading.score_anomalia_ia < 0) ||
          primaryReading?.es_fuera_de_umbral
      ),
    [primaryReading]
  );
  const hasAiDiagnosis = Boolean(primaryReading || rf08Snapshot?.datos_recientes);

  const recommendation = useMemo(() => {
    if (!hasAiDiagnosis) {
      return {
        badge: 'En espera',
        tone: 'neutral' as const,
        headline: 'Esperando lecturas recientes de esta zona',
        advice:
          'En cuanto lleguen nuevas mediciones del invernadero, aquí verás recomendaciones claras para cuidar tus cultivos.',
      };
    }
    if (locationAlert) {
      return {
        badge: locationAlert.nivel === 'CRITICA' ? 'Atención urgente' : 'Precaución',
        tone: 'warning' as const,
        headline: 'Condiciones fuera del rango recomendado',
        advice:
          'Se registró un cambio importante en el ambiente de esta zona. Revisa la ventilación, el sombreado o el riego y atiende la alerta.',
      };
    }
    if (isUnusualBehavior) {
      return {
        badge: 'Cambio inusual',
        tone: 'warning' as const,
        headline: 'Variación distinta al comportamiento habitual',
        advice:
          'El clima cambió más rápido de lo normal respecto a las horas anteriores. Conviene revisar corrientes de aire o apertura de cortinas.',
      };
    }
    return {
      badge: 'Estable',
      tone: 'ok' as const,
      headline: 'El clima de tu cultivo se mantiene estable',
      advice:
        'La temperatura y la humedad evolucionan dentro de parámetros saludables. No es necesario ajustar ventilación ni riego por ahora.',
    };
  }, [hasAiDiagnosis, locationAlert, isUnusualBehavior]);

  const chartReadings = useMemo(
    () =>
      recentReadings
        .slice()
        .reverse()
        .map((m) => ({
          id_medicion: String(m.id_medicion),
          dispositivo_id: m.dispositivo_id || '',
          sensor_id: '',
          ubicacion_id: m.ubicacion_id,
          temperatura: Number(m.temperatura ?? 0),
          humedad: Number(m.humedad ?? 0),
          timestamp: new Date(m.fecha_hora).getTime(),
          valor_anomalo: false,
          score_anomalia_ia: null,
          es_fuera_de_umbral: false,
        })),
    [recentReadings]
  );

  if (!currentLocation) {
    return (
      <div className="bg-white dark:bg-[#1D2B23] rounded-2xl border border-[#D5DDD0] dark:border-[#35483C] p-10 text-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-[#EBF2E4] dark:bg-[#283A30] text-[var(--text-link)] flex items-center justify-center mx-auto">
          <Sprout className="w-6 h-6" />
        </div>
        <h3 className="simoa-card-title">Aún no hay zonas configuradas</h3>
        <p className="simoa-body-secondary max-w-md mx-auto">
          Cuando el administrador registre las zonas del invernadero, podrás consultar aquí sus condiciones ambientales.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8 simoa-module-enter">
      {/* Encabezado agrícola limpio */}
      <section className="bg-white dark:bg-[#1D2B23] rounded-2xl border border-[#D5DDD0] dark:border-[#35483C] shadow-[0_1px_3px_rgba(22,71,52,0.04)] dark:shadow-none p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#164734] dark:bg-[#A8C58F] text-white dark:text-[#141D19] text-xs font-semibold">
                <Sprout className="w-3.5 h-3.5" />
                Mi invernadero
              </span>
              {hasSimulatedData && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 dark:bg-[#FCD34D]/15 border border-amber-200 dark:border-[#FCD34D]/35 text-[var(--text-warning)] text-xs font-semibold">
                  Datos simulados
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#EBF2E4] dark:bg-[#283A30] text-[var(--text-success)] text-xs font-semibold">
                <span
                  className={`w-2 h-2 rounded-full ${
                    streamConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
                  }`}
                />
                {streamConnected ? 'Actualización automática activa' : 'Sincronizando lecturas'}
              </span>
            </div>
            <h1 className="simoa-page-title">{currentLocation.nombre}</h1>
            {currentLocation.descripcion && (
              <p className="simoa-body-secondary max-w-2xl">{currentLocation.descripcion}</p>
            )}
          </div>

          {onNavigateTab && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onNavigateTab('alerts')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F7F8F3] dark:bg-[#283A30] border border-[#D5DDD0] dark:border-[#35483C] text-[var(--text-primary)] hover:border-[#164734] dark:hover:border-[#A8C58F] text-xs font-semibold transition-colors cursor-pointer"
              >
                <span>Mis alertas</span>
                {activeAlerts.length > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full text-[11px] font-bold bg-red-600 text-white">
                    {activeAlerts.length}
                  </span>
                )}
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('reports')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#164734] dark:bg-[#A8C58F] text-white dark:text-[#141D19] text-xs font-semibold transition-colors cursor-pointer"
              >
                <span>Generar reporte</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Selector de zona */}
        <div className="pt-4 border-t border-[#E6EBE1] dark:border-[#35483C] flex flex-wrap items-center gap-2">
          {locations.map((loc, idx) => {
            const isSelected = loc.id_ubicacion === currentLocation.id_ubicacion;
            const hasAlert = activeAlerts.some(
              (a) => a.ubicacion_id === loc.id_ubicacion && a.estado !== 'RESUELTA'
            );
            const ZoneIcon = ZONE_ICONS[idx % ZONE_ICONS.length];
            return (
              <button
                key={loc.id_ubicacion}
                type="button"
                onClick={() => onSelectLocation(loc.id_ubicacion)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[#164734] dark:bg-[#A8C58F] text-white dark:text-[#141D19]'
                    : 'bg-[#F7F8F3] dark:bg-[#283A30] text-[var(--text-secondary)] border border-[#D5DDD0] dark:border-[#35483C] hover:text-[var(--text-heading)]'
                }`}
              >
                <ZoneIcon className="w-3.5 h-3.5" />
                <span>{loc.nombre}</span>
                {hasAlert && <span className="w-2 h-2 rounded-full bg-red-500 shrink-0" />}
              </button>
            );
          })}
        </div>
      </section>

      {/* Banner de alerta activa si existe en esta zona */}
      {locationAlert && (
        <div
          role="alert"
          className={`rounded-2xl p-4 sm:p-5 border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
            locationAlert.nivel === 'CRITICA'
              ? 'bg-red-50 dark:bg-[#FCA5A5]/10 border-red-200 dark:border-[#FCA5A5]/35'
              : 'bg-amber-50 dark:bg-[#FCD34D]/10 border-amber-200 dark:border-[#FCD34D]/35'
          }`}
        >
          <div className="flex items-start gap-3">
            <AlertOctagon className="w-5 h-5 text-[var(--text-danger)] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-[var(--text-warning)]">
                Aviso {locationAlert.nivel === 'CRITICA' ? 'urgente' : 'preventivo'}
              </p>
              <p className="text-sm font-semibold text-[var(--text-heading)] mt-0.5">
                {locationAlert.mensaje}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenAlertModal(locationAlert)}
            className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold shrink-0 cursor-pointer"
          >
            Atender alerta
          </button>
        </div>
      )}

      {/* Fila 1: Temperatura, Humedad y Recomendación Inteligente en lenguaje natural */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-4">
          <TemperatureKpiCard
            snapshot={rf08Snapshot}
            locationName={currentLocation.nombre}
            streamConnected={streamConnected}
            isStale={false}
          />
        </div>
        <div className="xl:col-span-4">
          <HumidityKpiCard
            snapshot={rf09Snapshot}
            locationName={currentLocation.nombre}
            streamConnected={streamConnected}
            isStale={false}
          />
        </div>

        <div className="md:col-span-2 xl:col-span-4 rounded-2xl p-5 bg-white dark:bg-[#1D2B23] border border-[#D5DDD0] dark:border-[#35483C] flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  recommendation.tone === 'warning'
                    ? 'bg-amber-100 dark:bg-[#FCD34D]/15 text-[var(--text-warning)]'
                    : recommendation.tone === 'ok'
                    ? 'bg-emerald-100 dark:bg-[#86EFAC]/15 text-[var(--text-success)]'
                    : 'bg-slate-100 dark:bg-[#283A30] text-[var(--text-secondary)]'
                }`}
              >
                <BrainCircuit className="w-5 h-5" />
              </div>
              <div>
                <h3 className="simoa-card-title">Recomendación Inteligente</h3>
                <p className="simoa-caption">Interpretación automática del clima</p>
              </div>
            </div>
            <span
              className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
                recommendation.tone === 'warning'
                  ? 'bg-amber-100 dark:bg-[#FCD34D]/15 text-[var(--text-warning)]'
                  : recommendation.tone === 'ok'
                  ? 'bg-emerald-100 dark:bg-[#86EFAC]/15 text-[var(--text-success)]'
                  : 'bg-slate-100 dark:bg-[#283A30] text-[var(--text-secondary)]'
              }`}
            >
              {recommendation.badge}
            </span>
          </div>

          <div className="space-y-1.5">
            <p className="text-base font-semibold text-[var(--text-heading)]">
              {recommendation.headline}
            </p>
            <p className="simoa-body-secondary">{recommendation.advice}</p>
          </div>

          <div className="pt-3 border-t border-[#E6EBE1] dark:border-[#35483C] flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[var(--text-success)]" />
              Evaluación continua sobre lecturas reales
            </span>
            {onNavigateTab && (
              <button
                type="button"
                onClick={() => onNavigateTab('analytics')}
                className="font-semibold text-[var(--text-link)] hover:underline cursor-pointer"
              >
                Ver historial
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Fila 2: Tendencia reciente y Estado de mis zonas */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-8">
          {chartReadings.length > 0 ? (
            <TelemetryChart
              readings={chartReadings}
              limites={{
                temp_min: primaryLimits?.temp_min ?? 18,
                temp_max: primaryLimits?.temp_max ?? 26,
                temp_critica_max: (primaryLimits?.temp_max ?? 26) + 5,
                hum_min: primaryLimits?.hum_min ?? 45,
                hum_max: primaryLimits?.hum_max ?? 75,
                hum_critica_max: (primaryLimits?.hum_max ?? 75) + 10,
              }}
              sensorType="Monitoreo climático"
              locationName={currentLocation.nombre}
              maxGapSeconds={120}
              enabledVariables={{ temperatura: true, humedad: true, presion: false }}
            />
          ) : (
            <div className="h-full min-h-[260px] rounded-2xl bg-white dark:bg-[#1D2B23] border border-[#D5DDD0] dark:border-[#35483C] p-8 flex flex-col items-center justify-center text-center gap-2">
              <LineChart className="w-7 h-7 text-[var(--text-link)]" />
              <h3 className="simoa-card-title">Esperando lecturas para trazar la evolución</h3>
              <p className="simoa-body-secondary max-w-md">
                Cuando esta zona registre mediciones recientes, verás aquí la variación de temperatura y humedad.
              </p>
            </div>
          )}
        </div>

        <div className="xl:col-span-4 rounded-2xl bg-white dark:bg-[#1D2B23] border border-[#D5DDD0] dark:border-[#35483C] p-5 sm:p-6 space-y-4">
          <div>
            <h3 className="simoa-card-title">Estado de mis zonas</h3>
            <p className="simoa-caption">Promedios ambientales registrados</p>
          </div>

          {zoneSummary.length === 0 ? (
            <p className="simoa-body-secondary py-6 text-center">
              Aún no hay promedios históricos consolidados.
            </p>
          ) : (
            <div className="space-y-2.5">
              {zoneSummary.map((z) => {
                const hasZoneAlert = activeAlerts.some(
                  (a) => a.ubicacion_id === z.ubicacion_id && a.estado !== 'RESUELTA'
                );
                return (
                  <button
                    key={z.ubicacion_id}
                    type="button"
                    onClick={() => onSelectLocation(z.ubicacion_id)}
                    className="w-full text-left p-3.5 rounded-xl bg-[#F7F8F3] dark:bg-[#283A30] border border-[#D5DDD0] dark:border-[#35483C] hover:border-[#164734] dark:hover:border-[#A8C58F] flex items-center justify-between gap-3 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[var(--text-heading)] truncate">
                        {z.ubicacion_nombre}
                      </p>
                      <p className="simoa-caption">
                        {hasZoneAlert ? 'Requiere atención' : 'Condición estable'}
                      </p>
                    </div>
                    <div className="text-right tabular-nums text-xs font-semibold shrink-0">
                      <span className="block text-[#9F5328] dark:text-[#FDBA74]">
                        {z.promedio_temp !== null ? `${Number(z.promedio_temp).toFixed(1)} °C` : '-- °C'}
                      </span>
                      <span className="block text-[#2D6070] dark:text-[#93C5FD]">
                        {z.promedio_hum !== null ? `${Number(z.promedio_hum).toFixed(0)} %` : '-- %'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
