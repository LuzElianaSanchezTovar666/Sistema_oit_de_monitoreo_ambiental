import React from 'react';

export type ToneVariant =
  | 'forest'
  | 'temperature'
  | 'humidity'
  | 'connectivity'
  | 'warning'
  | 'danger'
  | 'ai'
  | 'neutral';

export interface SubTabOption {
  id: string;
  label: string;
  badge?: string | number | null;
  icon?: React.ReactNode;
}

interface ModuleHeaderProps {
  eyebrow?: string;
  title: string;
  description: string;
  icon?: React.ReactNode;
  actions?: React.ReactNode;
  subTabs?: SubTabOption[];
  activeSubTab?: string;
  onSelectSubTab?: (id: string) => void;
}

export const ModuleHeader: React.FC<ModuleHeaderProps> = ({
  eyebrow,
  title,
  description,
  icon,
  actions,
  subTabs,
  activeSubTab,
  onSelectSubTab,
}) => {
  return (
    <section className="rounded-[24px] bg-white border border-slate-200/85 shadow-[0_8px_28px_rgba(15,23,42,0.05)] p-5 sm:p-6 space-y-4 font-sans">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          {icon && (
            <div className="w-11 h-11 rounded-2xl bg-[#194c34] text-white flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(25,76,52,0.22)]">
              {icon}
            </div>
          )}
          <div className="min-w-0 space-y-1">
            {eyebrow && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-slate-100 text-[#194c34] border border-slate-200">
                {eyebrow}
              </span>
            )}
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight leading-snug">
              {title}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 max-w-3xl leading-relaxed">
              {description}
            </p>
          </div>
        </div>

        {actions && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {actions}
          </div>
        )}
      </div>

      {subTabs && subTabs.length > 0 && onSelectSubTab && (
        <nav
          aria-label={`Opciones de ${title}`}
          className="pt-3.5 border-t border-slate-100 flex items-center gap-2 overflow-x-auto pb-0.5"
        >
          {subTabs.map((tab) => {
            const isActive = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectSubTab(tab.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#194c34] text-white shadow-[0_4px_12px_rgba(25,76,52,0.22)]'
                    : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {tab.badge !== undefined && tab.badge !== null && tab.badge !== '' && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                      isActive
                        ? 'bg-emerald-300/25 text-white'
                        : 'bg-white text-slate-700 border border-slate-200'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      )}
    </section>
  );
};

const TONE_MAP: Record<
  ToneVariant,
  { card: string; iconBg: string; value: string; accentBar: string; badge: string }
> = {
  forest: {
    card: 'bg-white border-slate-200/85',
    iconBg: 'bg-emerald-50 text-[#194c34] border border-emerald-200/80',
    value: 'text-slate-900',
    accentBar: 'bg-[#194c34]',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  temperature: {
    card: 'bg-white border-orange-200/80',
    iconBg: 'bg-orange-50 text-orange-600 border border-orange-200/80',
    value: 'text-orange-700',
    accentBar: 'bg-orange-500',
    badge: 'bg-orange-50 text-orange-700 border-orange-200',
  },
  humidity: {
    card: 'bg-white border-sky-200/80',
    iconBg: 'bg-sky-50 text-sky-600 border border-sky-200/80',
    value: 'text-sky-700',
    accentBar: 'bg-sky-500',
    badge: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  connectivity: {
    card: 'bg-white border-emerald-200/80',
    iconBg: 'bg-emerald-50 text-emerald-600 border border-emerald-200/80',
    value: 'text-emerald-700',
    accentBar: 'bg-emerald-600',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  warning: {
    card: 'bg-white border-amber-200/90',
    iconBg: 'bg-amber-50 text-amber-600 border border-amber-200/80',
    value: 'text-amber-700',
    accentBar: 'bg-amber-500',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  danger: {
    card: 'bg-white border-red-200/90',
    iconBg: 'bg-red-50 text-red-600 border border-red-200/80',
    value: 'text-red-700',
    accentBar: 'bg-red-600',
    badge: 'bg-red-50 text-red-700 border-red-200',
  },
  ai: {
    card: 'bg-white border-indigo-200/80',
    iconBg: 'bg-indigo-50 text-indigo-600 border border-indigo-200/80',
    value: 'text-indigo-700',
    accentBar: 'bg-indigo-600',
    badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  neutral: {
    card: 'bg-white border-slate-200/85',
    iconBg: 'bg-slate-100 text-slate-600 border border-slate-200',
    value: 'text-slate-900',
    accentBar: 'bg-slate-400',
    badge: 'bg-slate-100 text-slate-600 border-slate-200',
  },
};

interface StatKpiCardProps {
  label: string;
  value: string | number;
  unit?: string;
  subtitle?: string;
  badgeText?: string;
  icon: React.ReactNode;
  tone?: ToneVariant;
}

export const StatKpiCard: React.FC<StatKpiCardProps> = ({
  label,
  value,
  unit,
  subtitle,
  badgeText,
  icon,
  tone = 'forest',
}) => {
  const styles = TONE_MAP[tone];
  return (
    <div
      className={`h-full relative overflow-hidden rounded-[22px] border p-4 sm:p-5 shadow-[0_6px_22px_rgba(15,23,42,0.04)] transition-all duration-200 hover:shadow-[0_10px_28px_rgba(15,23,42,0.08)] flex flex-col justify-between font-sans ${styles.card}`}
    >
      <div className={`absolute top-0 left-0 right-0 h-1 ${styles.accentBar}`} />
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1.5 min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            {label}
          </p>
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <span className={`text-2xl sm:text-3xl font-bold tracking-tight tabular-nums ${styles.value}`}>
              {value}
            </span>
            {unit && (
              <span className="text-xs font-semibold text-slate-500">
                {unit}
              </span>
            )}
          </div>
        </div>
        <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${styles.iconBg}`}>
          {icon}
        </div>
      </div>

      {(subtitle || badgeText) && (
        <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 flex-wrap">
          {subtitle && (
            <span className="text-[11px] text-slate-500 leading-snug">
              {subtitle}
            </span>
          )}
          {badgeText && (
            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${styles.badge}`}>
              {badgeText}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

interface SectionCardProps {
  title?: string;
  description?: string;
  icon?: React.ReactNode;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  tone?: 'default' | 'tinted';
}

export const SectionCard: React.FC<SectionCardProps> = ({
  title,
  description,
  icon,
  headerActions,
  children,
  className = '',
  tone = 'default',
}) => {
  const bg = tone === 'tinted' ? 'bg-slate-50/80' : 'bg-white';

  return (
    <section
      className={`h-full rounded-[24px] ${bg} border border-slate-200/85 shadow-[0_8px_28px_rgba(15,23,42,0.05)] p-5 sm:p-6 font-sans ${className}`}
    >
      {(title || description || headerActions) && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 mb-4 border-b border-slate-100">
          <div className="flex items-start gap-3 min-w-0">
            {icon && (
              <div className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200 text-[#194c34] flex items-center justify-center shrink-0 mt-0.5">
                {icon}
              </div>
            )}
            <div className="min-w-0">
              {title && (
                <h3 className="text-base font-bold text-slate-900 leading-snug">
                  {title}
                </h3>
              )}
              {description && (
                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                  {description}
                </p>
              )}
            </div>
          </div>
          {headerActions && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {headerActions}
            </div>
          )}
        </div>
      )}
      {children}
    </section>
  );
};

interface EmptyStateCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyStateCard: React.FC<EmptyStateCardProps> = ({
  icon,
  title,
  description,
  action,
}) => {
  return (
    <div className="rounded-[22px] border border-dashed border-slate-300 bg-white/80 p-8 sm:p-10 text-center flex flex-col items-center justify-center gap-3 font-sans">
      <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 text-[#194c34] flex items-center justify-center">
        {icon}
      </div>
      <div className="space-y-1 max-w-md">
        <h4 className="text-sm sm:text-base font-bold text-slate-900">{title}</h4>
        <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">{description}</p>
      </div>
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
};
