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
    <section className="rounded-[24px] bg-gradient-to-br from-[#fafbf6] via-[#f3f9f2] to-[#e6f2e5] border border-[#b3c9b8]/85 shadow-[0_6px_24px_rgba(18,55,41,0.06)] p-5 sm:p-6 space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          {icon && (
            <div className="w-11 h-11 rounded-2xl bg-[#194c34] text-white flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(25,76,52,0.22)]">
              {icon}
            </div>
          )}
          <div className="min-w-0 space-y-1">
            {eyebrow && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-[#d7e7d8] text-[#123729] border border-[#b3c9b8]">
                {eyebrow}
              </span>
            )}
            <h2 className="text-xl sm:text-2xl font-bold text-[#123729] tracking-tight leading-snug">
              {title}
            </h2>
            <p className="text-xs sm:text-sm text-[#405b4b] max-w-3xl leading-relaxed">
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
          className="pt-3 border-t border-[#b3c9b8]/60 flex items-center gap-2 overflow-x-auto pb-0.5"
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
                    ? 'bg-[#194c34] text-white shadow-[0_3px_10px_rgba(25,76,52,0.22)]'
                    : 'bg-white/80 text-[#265336] border border-[#b3c9b8]/80 hover:bg-[#eaf4e7] hover:border-[#78987e]'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {tab.badge !== undefined && tab.badge !== null && tab.badge !== '' && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                      isActive
                        ? 'bg-[#a8d183] text-[#123729]'
                        : 'bg-[#eaf4e7] text-[#194c34] border border-[#b3c9b8]/60'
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
    card: 'bg-gradient-to-br from-[#fafbf6] to-[#f1f7f1] border-[#b3c9b8]',
    iconBg: 'bg-[#194c34] text-white',
    value: 'text-[#123729]',
    accentBar: 'bg-[#194c34]',
    badge: 'bg-[#eaf4e7] text-[#194c34] border-[#b3c9b8]',
  },
  temperature: {
    card: 'bg-gradient-to-br from-[#fafbf6] to-[#f4f8ee] border-[#b7cfb0]',
    iconBg: 'bg-[#447233] text-white',
    value: 'text-[#284b1c]',
    accentBar: 'bg-[#447233]',
    badge: 'bg-[#eef6e6] text-[#284b1c] border-[#b7cfb0]',
  },
  humidity: {
    card: 'bg-gradient-to-br from-[#fafbf6] to-[#edf6f4] border-[#a8cbc2]',
    iconBg: 'bg-[#245b4a] text-white',
    value: 'text-[#164235]',
    accentBar: 'bg-[#245b4a]',
    badge: 'bg-[#e6f3ef] text-[#164235] border-[#a8cbc2]',
  },
  connectivity: {
    card: 'bg-gradient-to-br from-[#fafbf6] to-[#edf7f0] border-[#a3cbb1]',
    iconBg: 'bg-[#246044] text-white',
    value: 'text-[#123729]',
    accentBar: 'bg-[#246044]',
    badge: 'bg-[#e5f5eb] text-[#194c34] border-[#a3cbb1]',
  },
  warning: {
    card: 'bg-gradient-to-br from-[#fffdf7] to-[#fff6df] border-[#d3b76b]',
    iconBg: 'bg-[#9a5b04] text-white',
    value: 'text-[#634606]',
    accentBar: 'bg-[#b46906]',
    badge: 'bg-[#fff3c9] text-[#634606] border-[#d3b76b]',
  },
  danger: {
    card: 'bg-gradient-to-br from-[#fffafa] to-[#fdecec] border-[#e2a6ac]',
    iconBg: 'bg-[#a51e2c] text-white',
    value: 'text-[#7f1621]',
    accentBar: 'bg-[#a51e2c]',
    badge: 'bg-[#fde4e7] text-[#7f1621] border-[#e2a6ac]',
  },
  ai: {
    card: 'bg-gradient-to-br from-[#fafbf6] to-[#eef5ee] border-[#9ec2a7]',
    iconBg: 'bg-[#1b4836] text-[#bce6c8]',
    value: 'text-[#123729]',
    accentBar: 'bg-[#326648]',
    badge: 'bg-[#e2f2e6] text-[#123729] border-[#9ec2a7]',
  },
  neutral: {
    card: 'bg-[#fafbf6] border-[#c4d4c7]',
    iconBg: 'bg-[#405b4b] text-white',
    value: 'text-[#172c21]',
    accentBar: 'bg-[#738779]',
    badge: 'bg-[#eef4f0] text-[#405b4b] border-[#c4d4c7]',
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
      className={`relative overflow-hidden rounded-[20px] border p-4 sm:p-5 shadow-[0_3px_14px_rgba(18,55,41,0.05)] transition-all duration-200 hover:shadow-[0_6px_20px_rgba(18,55,41,0.09)] ${styles.card}`}
    >
      <div className={`absolute top-0 left-0 right-0 h-1 ${styles.accentBar}`} />
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1.5 min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#405b4b]">
            {label}
          </p>
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <span className={`text-2xl sm:text-3xl font-bold tracking-tight tabular-nums ${styles.value}`}>
              {value}
            </span>
            {unit && (
              <span className="text-xs font-semibold text-[#405b4b]">
                {unit}
              </span>
            )}
          </div>
        </div>
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${styles.iconBg}`}>
          {icon}
        </div>
      </div>

      {(subtitle || badgeText) && (
        <div className="mt-3 pt-2.5 border-t border-[#b3c9b8]/45 flex items-center justify-between gap-2 flex-wrap">
          {subtitle && (
            <span className="text-[11px] text-[#405b4b] leading-snug">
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
  const bg =
    tone === 'tinted'
      ? 'bg-gradient-to-br from-[#f6faf5] to-[#eaf4e7]'
      : 'bg-[#fafbf6]';

  return (
    <section
      className={`rounded-[22px] ${bg} border border-[#b3c9b8]/80 shadow-[0_3px_16px_rgba(18,55,41,0.05)] p-5 sm:p-6 ${className}`}
    >
      {(title || description || headerActions) && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 mb-4 border-b border-[#b3c9b8]/55">
          <div className="flex items-start gap-2.5 min-w-0">
            {icon && (
              <div className="w-8 h-8 rounded-xl bg-[#eaf4e7] border border-[#b3c9b8] text-[#194c34] flex items-center justify-center shrink-0 mt-0.5">
                {icon}
              </div>
            )}
            <div className="min-w-0">
              {title && (
                <h3 className="text-base font-bold text-[#123729] leading-snug">
                  {title}
                </h3>
              )}
              {description && (
                <p className="text-xs text-[#405b4b] mt-0.5 leading-relaxed">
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
    <div className="rounded-[20px] border border-dashed border-[#9bb7a1] bg-gradient-to-b from-[#fafbf6] to-[#f1f8f0] p-8 sm:p-10 text-center flex flex-col items-center justify-center gap-3">
      <div className="w-12 h-12 rounded-2xl bg-[#eaf4e7] border border-[#b3c9b8] text-[#194c34] flex items-center justify-center shadow-sm">
        {icon}
      </div>
      <div className="space-y-1 max-w-md">
        <h4 className="text-sm sm:text-base font-bold text-[#123729]">{title}</h4>
        <p className="text-xs sm:text-sm text-[#405b4b] leading-relaxed">{description}</p>
      </div>
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
};
