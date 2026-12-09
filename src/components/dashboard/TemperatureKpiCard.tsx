import React from 'react';
import { Thermometer, CheckCircle2, AlertTriangle, Clock } from 'lucide-react';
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
        className:
          'bg-[#EBF2E4] text-[#164734] border border-[#C7D9B7] dark:bg-[#283A30] dark:text-[#A8C58F] dark:border-[#35483C]',
        Icon: CheckCircle2,
      },
      'FUERA DE RANGO': {
        label: 'Fuera de rango',
        className:
          'bg-red-50 text-red-700 border border-red-200 dark:bg-[#F87171]/15 dark:text-[#F87171] dark:border-[#F87171]/30',
        Icon: AlertTriangle,
      },
      SIN_CONFIGURACION: {
        label: 'Sin rango',
        className:
          'bg-[#F7F8F3] text-[#4F5D56] border border-[#D5DDD0] dark:bg-[#283A30] dark:text-[#B8C9BE] dark:border-[#35483C]',
        Icon: Clock,
      },
      ESPERANDO_DATOS: {
        label: 'En espera',
        className:
          'bg-[#F7F8F3] text-[#4F5D56] border border-[#D5DDD0] dark:bg-[#283A30] dark:text-[#B8C9BE] dark:border-[#35483C]',
        Icon: Clock,
      },
    };

    const badge = badgeConfig[thermalState];
    const BadgeIcon = badge.Icon;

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
        : '#CB8054';

    const topBarClass =
      thermalState === 'FUERA DE RANGO'
        ? 'bg-red-600 dark:bg-[#F87171]'
        : 'bg-[#CB8054] dark:bg-[#FB923C]';

    const valueColor =
      thermalState === 'FUERA DE RANGO'
        ? 'text-red-700 dark:text-[#F87171]'
        : effectiveTemp !== null
        ? 'text-[#26332D] dark:text-[#F1F5EF]'
        : 'text-slate-400 dark:text-slate-500';

    const stabilityLabel =
      effectiveTemp !== null && snapshot?.z_score_disponible && snapshot.z_score !== null
        ? Math.abs(snapshot.z_score) >= 2
          ? 'Cambio fuera de lo habitual'
          : 'Temperatura estable'
        : 'Temperatura actual';

    return (
      <div
        className="h-full relative overflow-hidden bg-white dark:bg-[#1D2B23] rounded-2xl p-3 sm:p-5 border border-[#EBD5C5] dark:border-[#5C4435] shadow-[0_1px_3px_rgba(22,71,52,0.04)] flex flex-col justify-between gap-3 font-sans transition-colors duration-200 hover:border-[#CB8054]/70"
        aria-label={`Temperatura actual en ${locationName}`}
      >
        <div className={`absolute top-0 left-0 right-0 h-[3px] ${topBarClass}`} />

        {/* Header */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#FDF4ED] text-[#B56537] border border-[#EBD5C5] dark:bg-[#FB923C]/15 dark:text-[#FB923C] dark:border-[#FB923C]/30 flex items-center justify-center shrink-0">
              <Thermometer className="w-4 h-4" />
            </div>
            <h3 className="font-display text-sm font-bold text-[#26332D] dark:text-[#F1F5EF]">
              Temperatura
            </h3>
          </div>

          <span
            className={`text-[11px] px-2.5 py-0.5 rounded-md font-semibold inline-flex items-center gap-1 shrink-0 ${badge.className}`}
          >
            <BadgeIcon className="w-3 h-3" aria-hidden="true" />
            <span>{badge.label}</span>
          </span>
        </div>

        {/* Indicador semicircular */}
        <div className="relative flex flex-col items-center justify-center py-1">
          <svg
            viewBox="0 0 170 96"
            className="w-full max-w-[170px] sm:max-w-[214px] h-auto overflow-visible"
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
              className="text-[#EEF2EC] dark:text-[#283A30]"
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

          <div className="-mt-12 text-center">
            <div className={`font-display text-[32px] sm:text-[40px] font-bold tracking-tight tabular-nums leading-none ${valueColor}`}>
              {effectiveTemp !== null ? effectiveTemp.toFixed(1) : '--'}
              <span className="text-[19px] font-semibold text-[#B56537] dark:text-[#FB923C] ml-1">°C</span>
            </div>
            <p className="text-xs font-medium text-[#4F5D56] dark:text-[#B8C9BE] mt-1.5">
              {effectiveTemp !== null ? stabilityLabel : 'Esperando lectura'}
            </p>
          </div>
        </div>

        {/* Pie discreto */}
        <div className="pt-3 border-t border-[#E6EBE1] dark:border-[#35483C] flex items-center justify-between gap-2 text-xs">
          <span className="text-[#4F5D56] dark:text-[#B8C9BE]">
            Rango ideal:{' '}
            <strong className="font-semibold text-[#26332D] dark:text-[#F1F5EF] tabular-nums">
              {tempMin !== null && tempMax !== null
                ? `${tempMin.toFixed(0)}° – ${tempMax.toFixed(0)}°C`
                : 'Sin configurar'}
            </strong>
          </span>
          <span className="inline-flex items-center gap-1.5 text-[11px] text-[#4F5D56] dark:text-[#B8C9BE] tabular-nums">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                streamConnected && effectiveTemp !== null ? 'bg-emerald-500' : 'bg-slate-400'
              }`}
            />
            {snapshot?.fecha_hora_utc && effectiveTemp !== null
              ? `Última lectura: ${new Date(snapshot.fecha_hora_utc).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                })}`
              : 'Sin lecturas recientes'}
          </span>
        </div>
      </div>
    );
  }
);
