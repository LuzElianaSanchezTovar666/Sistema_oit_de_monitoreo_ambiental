import React from 'react';
import { Thermometer, CheckCircle2, AlertTriangle, Clock, Radio } from 'lucide-react';
import {
  computeThermalGaugeGeometry,
  evaluateThermalStatus,
  LocationTemperatureSnapshotDTO,
  ThermalStateRF08,
} from '../../services/sensorService';

interface TemperatureKpiCardProps {
  snapshot: LocationTemperatureSnapshotDTO | null;
  locationName: string;
  streamConnected: boolean;
  isStale: boolean;
}

export const TemperatureKpiCard: React.FC<TemperatureKpiCardProps> = React.memo(
  ({ snapshot, locationName, streamConnected, isStale }) => {
    const effectiveTemp =
      snapshot && snapshot.datos_recientes && !isStale && snapshot.temperatura_actual !== null
        ? snapshot.temperatura_actual
        : null;

    const tempMin = snapshot?.temp_min ?? null;
    const tempMax = snapshot?.temp_max ?? null;

    const thermalState: ThermalStateRF08 =
      effectiveTemp === null
        ? 'ESPERANDO_DATOS'
        : evaluateThermalStatus(effectiveTemp, tempMin, tempMax);

    const gauge = computeThermalGaugeGeometry(effectiveTemp, tempMin, tempMax);

    const badgeConfig: Record<
      ThermalStateRF08,
      { label: string; className: string; Icon: React.FC<{ className?: string }> }
    > = {
      NOMINAL: {
        label: 'Normal',
        className: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
        Icon: CheckCircle2,
      },
      'FUERA DE RANGO': {
        label: 'Fuera de rango',
        className: 'bg-red-50 text-red-700 border border-red-200',
        Icon: AlertTriangle,
      },
      SIN_CONFIGURACION: {
        label: 'Sin límites',
        className: 'bg-slate-100 text-slate-600 border border-slate-200',
        Icon: Clock,
      },
      ESPERANDO_DATOS: {
        label: 'En espera',
        className: 'bg-slate-100 text-slate-600 border border-slate-200',
        Icon: Clock,
      },
    };

    const badge = badgeConfig[thermalState];
    const BadgeIcon = badge.Icon;

    // Semicircular SVG arc geometry (radius = 68, center = 85,82)
    const radius = 68;
    const arcLength = Math.PI * radius;
    const fillPct =
      gauge.markerPct !== null
        ? Math.min(100, Math.max(0, gauge.markerPct))
        : effectiveTemp !== null
        ? Math.min(100, Math.max(0, ((effectiveTemp - 5) / 45) * 100))
        : 0;
    const strokeDashoffset = arcLength - (arcLength * fillPct) / 100;

    const arcColor =
      effectiveTemp === null
        ? '#CBD5E1'
        : thermalState === 'FUERA DE RANGO'
        ? '#DC2626'
        : '#EA580C';

    const valueColor =
      thermalState === 'FUERA DE RANGO'
        ? 'text-red-600'
        : effectiveTemp !== null
        ? 'text-slate-900'
        : 'text-slate-400';

    const stabilityLabel =
      effectiveTemp !== null && snapshot?.z_score_disponible && snapshot.z_score !== null
        ? Math.abs(snapshot.z_score) >= 2
          ? 'Variación inusual'
          : 'Comportamiento estable'
        : 'Sin análisis aún';

    return (
      <div
        className="h-full bg-white rounded-2xl p-5 border border-[#D5DDD0] shadow-[0_1px_3px_rgba(22,71,52,0.04)] flex flex-col justify-between gap-4 font-sans"
        aria-label={`Temperatura actual en ${locationName}`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#FDF4ED] border border-[#EBD5C5] text-[#CB8054] flex items-center justify-center shrink-0">
              <Thermometer className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-sm font-bold text-[#26332D] leading-tight">Temperatura</h3>
              <p className="text-xs text-[#4F5D56] truncate mt-0.5" title={locationName}>
                {snapshot?.ubicacion_nombre || locationName}
                {(snapshot?.sensor_nombre || snapshot?.sensor_identificador)
                  ? ` · ${snapshot.sensor_nombre || snapshot.sensor_identificador}`
                  : ''}
              </p>
            </div>
          </div>

          <span
            className={`text-[11px] px-2.5 py-1 rounded-full font-semibold inline-flex items-center gap-1 shrink-0 ${badge.className}`}
          >
            <BadgeIcon className="w-3 h-3" aria-hidden="true" />
            <span>{badge.label}</span>
          </span>
        </div>

        {/* Semicircular Gauge */}
        <div className="relative flex flex-col items-center justify-center pt-1">
          <svg
            viewBox="0 0 170 98"
            className="w-full max-w-[210px] h-auto overflow-visible"
            role="progressbar"
            aria-valuemin={gauge.hasScale ? gauge.scaleMin : undefined}
            aria-valuemax={gauge.hasScale ? gauge.scaleMax : undefined}
            aria-valuenow={effectiveTemp !== null ? effectiveTemp : undefined}
            aria-label="Indicador semicircular de temperatura"
          >
            <path
              d="M 17 82 A 68 68 0 0 1 153 82"
              fill="none"
              stroke="currentColor"
              className="text-[#F1F5F9] dark:text-[#283A30]"
              strokeWidth="12"
              strokeLinecap="round"
            />
            {effectiveTemp !== null && (
              <path
                d="M 17 82 A 68 68 0 0 1 153 82"
                fill="none"
                stroke={arcColor}
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={arcLength}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-500"
              />
            )}
          </svg>

          <div className="-mt-11 text-center">
            <div className={`font-display text-[36px] font-bold tracking-tight tabular-nums leading-none ${valueColor}`}>
              {effectiveTemp !== null ? effectiveTemp.toFixed(1) : '--'}
              <span className="text-[18px] font-semibold text-[#CB8054] ml-1">°C</span>
            </div>
            <p className="text-[11px] font-medium text-slate-500 mt-1">
              {effectiveTemp !== null ? stabilityLabel : 'Esperando lectura del sensor'}
            </p>
          </div>
        </div>

        {/* Footer details */}
        <div className="pt-3 border-t border-slate-100 space-y-2 text-xs">
          <div className="flex items-center justify-between text-slate-600">
            <span className="font-medium">Rango ideal</span>
            <span className="font-semibold text-slate-900 tabular-nums">
              {tempMin !== null && tempMax !== null
                ? `${tempMin.toFixed(1)}° – ${tempMax.toFixed(1)}°C`
                : 'Sin configurar'}
            </span>
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Radio
                className={`w-3 h-3 ${streamConnected ? 'text-emerald-600' : 'text-slate-400'}`}
                aria-hidden="true"
              />
              {streamConnected ? 'En vivo' : 'Reconectando'}
            </span>
            <span className="tabular-nums">
              {snapshot?.fecha_hora_utc && effectiveTemp !== null
                ? new Date(snapshot.fecha_hora_utc).toLocaleTimeString()
                : 'Sin lecturas recientes'}
            </span>
          </div>
        </div>
      </div>
    );
  }
);
