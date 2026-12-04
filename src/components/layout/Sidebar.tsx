import React from 'react';
import {
  LayoutDashboard,
  Cpu,
  MapPin,
  Thermometer,
  AlertTriangle,
  LineChart,
  Sparkles,
  Wrench,
  Users,
  Radio,
  Activity,
  Sprout,
  FileText,
  ChevronLeft,
  ChevronRight,
  X,
  Shield,
} from 'lucide-react';
import { UserRole } from '../../types/iot';
import { canAccessTab } from '../../services/authService';

interface SidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  userRole: UserRole;
  alertCount: number;
  devicesCount: number;
  onlineCount?: number | null;
  isStreaming?: boolean;
  simulatorEnabled: boolean;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

interface NavItemConfig {
  id: string;
  label: string;
  icon: React.ReactNode;
  badge: string | null;
  badgeStyle?: string;
}

interface NavGroupConfig {
  id: string;
  title: string;
  items: NavItemConfig[];
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onTabChange,
  userRole,
  alertCount,
  devicesCount,
  onlineCount = null,
  isStreaming = true,
  simulatorEnabled,
  collapsed = false,
  onToggleCollapse,
  mobileOpen = false,
  onCloseMobile,
}) => {
  const operatorGroups: NavGroupConfig[] = [
    {
      id: 'operator-main',
      title: 'Mi operación agrícola',
      items: [
        {
          id: 'dashboard',
          label: 'Mi invernadero',
          icon: <Sprout className="w-[18px] h-[18px]" />,
          badge: null,
        },
        {
          id: 'alerts',
          label: 'Mis alertas',
          icon: <AlertTriangle className="w-[18px] h-[18px]" />,
          badge: alertCount > 0 ? alertCount.toString() : null,
          badgeStyle: 'bg-red-500/20 text-red-200 border border-red-400/30 rounded-full',
        },
        {
          id: 'analytics',
          label: 'Historial ambiental',
          icon: <LineChart className="w-[18px] h-[18px]" />,
          badge: null,
        },
        {
          id: 'reports',
          label: 'Reportes',
          icon: <FileText className="w-[18px] h-[18px]" />,
          badge: null,
        },
      ],
    },
  ];

  const superadminGroups: NavGroupConfig[] = [
    {
      id: 'platform-main',
      title: 'Proveedora SIMOA',
      items: [
        {
          id: 'platform',
          label: 'Plataforma y Clientes',
          icon: <Shield className="w-[18px] h-[18px]" />,
          badge: null,
        },
      ],
    },
  ];

  const navGroups: NavGroupConfig[] =
    userRole === 'superadmin' ? superadminGroups : userRole === 'cliente' ? operatorGroups : [
    {
      id: 'live',
      title: 'Operación en vivo',
      items: [
        {
          id: 'dashboard',
          label: 'Monitoreo en Vivo',
          icon: <LayoutDashboard className="w-[18px] h-[18px]" />,
          badge: null,
        },
        {
          id: 'alerts',
          label: 'Alertas e Incidencias',
          icon: <AlertTriangle className="w-[18px] h-[18px]" />,
          badge: alertCount > 0 ? alertCount.toString() : null,
          badgeStyle: 'bg-red-500/20 text-red-200 border border-red-400/30 rounded-full',
        },
        {
          id: 'ai',
          label: 'Análisis Inteligente',
          icon: <Sparkles className="w-[18px] h-[18px]" />,
          badge: 'IA',
          badgeStyle: 'bg-emerald-400/20 text-emerald-200 border border-emerald-400/30 rounded-full',
        },
      ],
    },
    {
      id: 'greenhouse',
      title: 'Invernadero y equipos',
      items: [
        {
          id: 'locations',
          label: 'Zonas e Invernaderos',
          icon: <MapPin className="w-[18px] h-[18px]" />,
          badge: null,
        },
        {
          id: 'devices',
          label: 'Dispositivos',
          icon: <Cpu className="w-[18px] h-[18px]" />,
          badge: devicesCount > 0 ? devicesCount.toString() : null,
          badgeStyle: 'bg-white/15 text-white rounded-full',
        },
        {
          id: 'sensors',
          label: 'Sensores',
          icon: <Thermometer className="w-[18px] h-[18px]" />,
          badge: null,
        },
        {
          id: 'maintenance',
          label: 'Mantenimiento Técnico',
          icon: <Wrench className="w-[18px] h-[18px]" />,
          badge: null,
        },
      ],
    },
    {
      id: 'admin',
      title: 'Reportes y control',
      items: [
        {
          id: 'analytics',
          label: 'Historial y Análisis',
          icon: <LineChart className="w-[18px] h-[18px]" />,
          badge: null,
        },
        {
          id: 'users',
          label: 'Usuarios',
          icon: <Users className="w-[18px] h-[18px]" />,
          badge: null,
        },
        {
          id: 'simulator',
          label: 'Pruebas de Sensores',
          icon: <Radio className="w-[18px] h-[18px]" />,
          badge: null,
        },
      ],
    },
  ];

  const visibleGroups = navGroups
    .map((group) => ({
      ...group,
      items: group.items.filter(
        (item) => canAccessTab(userRole, item.id) && (item.id !== 'simulator' || simulatorEnabled)
      ),
    }))
    .filter((group) => group.items.length > 0);

  const handleSelect = (id: string) => {
    onTabChange(id);
    onCloseMobile?.();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-[2px] md:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`${
          mobileOpen ? 'fixed inset-y-0 left-0 z-50 flex' : 'hidden md:flex'
        } ${
          collapsed ? 'md:w-[78px] px-2.5' : 'w-[268px] px-4'
        } shrink-0 bg-[#164734] text-[#EBF2E4] border-r border-[#738B59]/30 flex-col justify-between py-5 font-sans transition-all duration-200`}
      >
        <div className="space-y-5 overflow-y-auto overflow-x-visible pr-0.5">
          {/* Header & Collapse Toggle */}
          <div className={`flex items-center ${collapsed ? 'justify-center' : 'justify-between px-1.5'}`}>
            {!collapsed && (
              <div className="flex items-center gap-2">
                <Sprout className="w-4 h-4 text-[#A8C58F] shrink-0" aria-hidden="true" />
                <span className="font-display text-[11px] font-bold uppercase tracking-[0.12em] text-[#A8C58F]">
                  {userRole === 'superadmin' ? 'Plataforma SIMOA' : 'Consola Agrícola'}
                </span>
              </div>
            )}
            {onToggleCollapse && (
              <button
                type="button"
                onClick={onToggleCollapse}
                title={collapsed ? 'Expandir menú lateral' : 'Contraer menú lateral'}
                aria-label={collapsed ? 'Expandir menú lateral' : 'Contraer menú lateral'}
                className="hidden md:inline-flex p-1.5 rounded-lg bg-white/10 border border-white/15 text-[#EBF2E4] hover:bg-white/20 hover:text-white transition-colors duration-150 cursor-pointer"
              >
                {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
              </button>
            )}
            {mobileOpen && onCloseMobile && (
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Cerrar menú lateral"
                className="md:hidden p-1.5 rounded-lg bg-white/10 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Grouped Navigation */}
          <nav className="space-y-5" aria-label="Navegación de módulos SIMOA">
            {visibleGroups.map((group, groupIndex) => (
              <div key={group.id} className="space-y-1.5">
                {!collapsed ? (
                  <p className="px-3 text-[11px] font-bold uppercase tracking-[0.12em] text-[#D7E4CE]">
                    {group.title}
                  </p>
                ) : (
                  groupIndex > 0 && <div className="mx-3 border-t border-white/10 my-2" />
                )}

                <div className="space-y-1">
                  {group.items.map((item) => {
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelect(item.id)}
                        title={collapsed ? item.label : undefined}
                        aria-label={item.label}
                        aria-current={isActive ? 'page' : undefined}
                        className={`group relative w-full flex items-center ${
                          collapsed ? 'justify-center px-2' : 'justify-between px-3.5'
                        } py-2.5 rounded-xl text-[13.5px] transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A8C58F] ${
                          isActive
                            ? 'bg-[#F7F8F3] text-[#164734] font-bold'
                            : 'text-[#EBF2E4] font-medium hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        {isActive && !collapsed && (
                          <span className="absolute left-1 top-2 bottom-2 w-1 rounded-full bg-[#738B59]" />
                        )}
                        <div className={`flex items-center gap-3 min-w-0 ${isActive && !collapsed ? 'pl-1.5' : ''}`}>
                          <span className={`shrink-0 ${isActive ? 'text-[#164734]' : 'text-[#A8C58F]'}`}>
                            {item.icon}
                          </span>
                          {!collapsed && <span className="truncate">{item.label}</span>}
                        </div>
                        {collapsed && (
                          <span
                            role="tooltip"
                            className="pointer-events-none fixed left-[84px] z-50 hidden md:group-hover:inline-flex md:group-focus-visible:inline-flex items-center rounded-lg bg-[#26332D] px-2.5 py-1.5 text-xs font-semibold text-[#F7F8F3] shadow-md whitespace-nowrap border border-[#738B59]/40"
                          >
                            {item.label}
                          </span>
                        )}
                        {!collapsed && item.badge && (
                          <span
                            className={`px-2 py-0.5 text-[11px] font-semibold tabular-nums shrink-0 ${
                              isActive
                                ? 'bg-[#EBF2E4] text-[#164734] rounded-md'
                                : item.badgeStyle || 'bg-white/15 text-white rounded-md'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </div>

        {/* Bottom System Status Card */}
        {userRole !== 'superadmin' && (
        <div className="space-y-3 pt-4 border-t border-white/10">
          {!collapsed && (
            <div className="p-4 rounded-2xl bg-gradient-to-br from-white/10 to-white/[0.04] border border-white/15 text-xs space-y-3 backdrop-blur-sm">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-bold text-white tracking-tight">Estado del Sistema</span>
                <span
                  className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                    isStreaming
                      ? 'bg-emerald-400/20 text-emerald-200 border border-emerald-400/30'
                      : 'bg-white/10 text-slate-300'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isStreaming ? 'bg-emerald-400 animate-pulse' : 'bg-slate-400'
                    }`}
                  />
                  {isStreaming ? 'En línea' : 'Pausado'}
                </span>
              </div>

              <div className="space-y-2 text-[12px] text-emerald-100">
                {userRole !== 'cliente' && (
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Cpu className="w-3.5 h-3.5 text-emerald-300" /> Equipos activos
                    </span>
                    <span className="text-white font-semibold tabular-nums">
                      {onlineCount === null ? `— / ${devicesCount}` : `${onlineCount} / ${devicesCount}`}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <AlertTriangle className={`w-3.5 h-3.5 ${alertCount > 0 ? 'text-amber-300' : 'text-emerald-300'}`} /> Alertas abiertas
                  </span>
                  <span className={`font-semibold tabular-nums ${alertCount > 0 ? 'text-amber-300' : 'text-white'}`}>
                    {alertCount}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-emerald-300" /> {userRole === 'cliente' ? 'Monitoreo' : 'Lecturas'}
                  </span>
                  <span className="text-emerald-200 font-medium">
                    {!isStreaming
                      ? 'En pausa'
                      : userRole === 'cliente'
                        ? 'Actualización automática'
                        : devicesCount === 0
                          ? 'Sin equipos'
                          : onlineCount !== null && onlineCount > 0
                            ? 'Recibiendo datos'
                            : 'En espera'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Footer Info */}
          <div className="text-[11px] text-emerald-200/75 px-1.5">
            {collapsed ? (
              <div className="flex justify-center" title="SIMOA Invernaderos IoT">
                <Sprout className="w-4 h-4 text-emerald-300" />
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <span className="font-medium">SIMOA Invernaderos</span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  Conectado
                </span>
              </div>
            )}
          </div>
        </div>
        )}
      </aside>
    </>
  );
};
