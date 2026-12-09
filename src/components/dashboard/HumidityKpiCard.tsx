import React from 'react';
import { Droplets, CheckCircle2, AlertTriangle, Clock } from 'lucide-react';
import {
  evaluateHumidityStatus,
  LocationHumiditySnapshotDTO,
  ThermalStateRF08,
} from '../../services/sensorService';

interface HumidityKpiCardProps {
  snapshot: LocationHumiditySnapshotDTO | null;
  locationName: string;
  streamConnected: boolean;
  isStale: boolean;
}

export const HumidityKpiCard: React.FC<HumidityKpiCardProps> = React.memo(
  ({ snapshot, locationName, streamConnected, isStale }) => {
    const rawHum =
      snapshot && snapshot.datos_recientes && !isStale && snapshot.humedad_actual !== null
        ? snapshot.humedad_actual
        : null;

    const effectiveHum =
      rawHum !== null && Number.isFinite(rawHum) && rawHum >= 0 && rawHum <= 100 ? rawHum : null;

    const humMin = snapshot?.hum_min ?? null;
    const humMax = snapshot?.hum_max ?? null;

    const humState: ThermalStateRF08 =
      effectiveHum === null
        ? 'ESPERANDO_DATOS'
        : evaluateHumidityStatus(effectiveHum, humMin, humMax);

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

    const badge = badgeConfig[humState];
    const BadgeIcon = badge.Icon;

    const radius = 68;
    const arcLength = Math.PI * radius;
    const fillPct = effectiveHum !== null ? Math.min(100, Math.max(0, effectiveHum)) : 0;
    const strokeDashoffset = arcLength - (arcLength * fillPct) / 100;

    const arcColor =
      effectiveHum === null
        ? '#CBD5E1'
        : humState === 'FUERA DE RANGO'
        ? '#DC2626'
        : '#43869A';

    const topBarClass =
      humState === 'FUERA DE RANGO'
        ? 'bg-red-600 dark:bg-[#F87171]'
        : 'bg-[#43869A] dark:bg-[#60A5FA]';

    const valueColor =
      humState === 'FUERA DE RANGO'
        ? 'text-red-700 dark:text-[#F87171]'
        : effectiveHum !== null
        ? 'text-[#26332D] dark:text-[#F1F5EF]'
        : 'text-slate-400 dark:text-slate-500';

    const stabilityLabel =
      effectiveHum !== null && snapshot?.z_score_disponible && snapshot.z_score !== null
        ? Math.abs(snapshot.z_score) >= 2
          ? 'Cambio fuera de lo habitual'
          : 'Humedad estable'
        : 'Humedad del aire';

    return (
      <div
        className="h-full relative overflow-hidden bg-white dark:bg-[#1D2B23] rounded-2xl p-3 sm:p-5 border border-[#C8DDE3] dark:border-[#35525C] shadow-[0_1px_3px_rgba(22,71,52,0.04)] flex flex-col justify-between gap-3 font-sans transition-colors duration-200 hover:border-[#43869A]/70"
        aria-label={`Humedad relativa actual en ${locationName}`}
      >
        <div className={`absolute top-0 left-0 right-0 h-[3px] ${topBarClass}`} />

        {/* Header */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#EDF5F7] text-[#356D7E] border border-[#C8DDE3] dark:bg-[#60A5FA]/15 dark:text-[#60A5FA] dark:border-[#60A5FA]/30 flex items-center justify-center shrink-0">
              <Droplets className="w-4 h-4" />
            </div>
            <h3 className="font-display text-sm font-bold text-[#26332D] dark:text-[#F1F5EF]">
              Humedad del aire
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
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={effectiveHum !== null ? effectiveHum : undefined}
            aria-label="Indicador semicircular de humedad del aire"
          >
            <path
              d="M 17 82 A 68 68 0 0 1 153 82"
              fill="none"
              stroke="currentColor"
              className="text-[#EEF2EC] dark:text-[#283A30]"
              strokeWidth="12"
              strokeLinecap="round"
            />
            {effectiveHum !== null && (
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
              {effectiveHum !== null ? effectiveHum.toFixed(1) : '--'}
              <span className="text-[19px] font-semibold text-[#356D7E] dark:text-[#60A5FA] ml-1">%</span>
            </div>
            <p className="text-xs font-medium text-[#4F5D56] dark:text-[#B8C9BE] mt-1.5">
              {effectiveHum !== null ? stabilityLabel : 'Esperando lectura'}
            </p>
          </div>
        </div>

        {/* Pie discreto */}
        <div className="pt-3 border-t border-[#E6EBE1] dark:border-[#35483C] flex items-center justify-between gap-2 text-xs">
          <span className="text-[#4F5D56] dark:text-[#B8C9BE]">
            Rango ideal:{' '}
            <strong className="font-semibold text-[#26332D] dark:text-[#F1F5EF] tabular-nums">
              {humMin !== null && humMax !== null
                ? `${humMin.toFixed(0)}% – ${humMax.toFixed(0)}%`
                : 'Sin configurar'}
            </strong>
          </span>
          <span className="inline-flex items-center gap-1.5 text-[11px] text-[#4F5D56] dark:text-[#B8C9BE] tabular-nums">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                streamConnected && effectiveHum !== null ? 'bg-emerald-500' : 'bg-slate-400'
              }`}
            />
            {snapshot?.fecha_hora_utc && effectiveHum !== null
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
