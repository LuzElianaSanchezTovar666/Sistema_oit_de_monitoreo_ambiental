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
  ChevronLeft,
  ChevronRight,
  X,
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
  const navItems = [
    {
      id: 'dashboard',
      label: 'Monitoreo en Vivo',
      icon: <LayoutDashboard className="w-4 h-4" />,
      badge: null,
    },
    {
      id: 'devices',
      label: 'Dispositivos',
      icon: <Cpu className="w-4 h-4" />,
      badge: devicesCount.toString(),
      badgeStyle: 'bg-garden-mint text-garden-deep rounded-full',
    },
    {
      id: 'locations',
      label: 'Zonas e Invernaderos',
      icon: <MapPin className="w-4 h-4" />,
      badge: null,
    },
    {
      id: 'sensors',
      label: 'Sensores',
      icon: <Thermometer className="w-4 h-4" />,
      badge: 'IoT',
      badgeStyle: 'bg-garden-leaf text-garden-deep rounded-full',
    },
    {
      id: 'alerts',
      label: 'Alertas e Incidencias',
      icon: <AlertTriangle className="w-4 h-4" />,
      badge: alertCount > 0 ? alertCount.toString() : null,
      badgeStyle: 'bg-brand-yellow text-brand-gold rounded-full',
    },
    {
      id: 'analytics',
      label: 'Historial y Análisis',
      icon: <LineChart className="w-4 h-4" />,
      badge: null,
    },
    {
      id: 'ai',
      label: 'Análisis Inteligente',
      icon: <Sparkles className="w-4 h-4" />,
      badge: 'IA',
      badgeStyle: 'bg-garden-mint text-garden-deep rounded-full',
    },
    {
      id: 'maintenance',
      label: 'Mantenimiento Técnico',
      icon: <Wrench className="w-4 h-4" />,
      badge: null,
    },
    {
      id: 'users',
      label: 'Usuarios',
      icon: <Users className="w-4 h-4" />,
      badge: null,
    },
    {
      id: 'simulator',
      label: 'Pruebas de Sensores',
      icon: <Radio className="w-4 h-4" />,
      badge: null,
    },
  ];

  const visibleItems = navItems.filter((item) =>
    canAccessTab(userRole, item.id) && (item.id !== 'simulator' || simulatorEnabled)
  );

  const handleSelect = (id: string) => {
    onTabChange(id);
    onCloseMobile?.();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/45 backdrop-blur-[1px] md:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`${
          mobileOpen ? 'fixed inset-y-0 left-0 z-50 flex' : 'hidden md:flex'
        } ${
          collapsed ? 'md:w-[78px] px-3' : 'w-64 px-4 sm:px-5'
        } shrink-0 bg-console-sidebar text-console-sidebar-muted border-r border-console-sidebar-border flex-col justify-between py-5 font-sans transition-all duration-200`}
      >
        <div className="space-y-5 overflow-y-auto">
          {/* Header & Collapse Toggle */}
          <div className={`flex items-center ${collapsed ? 'justify-center' : 'justify-between px-1'}`}>
            {!collapsed && (
              <span className="garden-badge uppercase tracking-[0.08em] px-2.5 text-[11px] font-semibold">
                Menú Principal
              </span>
            )}
            {onToggleCollapse && (
              <button
                type="button"
                onClick={onToggleCollapse}
                title={collapsed ? 'Expandir menú lateral' : 'Contraer menú lateral'}
                aria-label={collapsed ? 'Expandir menú lateral' : 'Contraer menú lateral'}
                className="hidden md:inline-flex p-1.5 rounded-full bg-console-sidebar-panel border border-console-sidebar-border text-white hover:border-garden-leaf transition-colors cursor-pointer"
              >
                {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
              </button>
            )}
            {mobileOpen && onCloseMobile && (
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Cerrar menú lateral"
                className="md:hidden p-1.5 rounded-full bg-console-sidebar-panel text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Primary Navigation */}
          <nav className="space-y-1.5" aria-label="Navegación de módulos SIMOA">
            {visibleItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleSelect(item.id)}
                  title={collapsed ? item.label : undefined}
                  aria-label={item.label}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full flex items-center ${
                    collapsed ? 'justify-center px-2' : 'justify-between px-3.5'
                  } py-2.5 rounded-2xl text-[13px] transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-garden-leaf ${
                    isActive
                      ? 'bg-gradient-to-r from-[#326648] to-[#245339] text-white font-semibold shadow-[0_4px_12px_rgba(0,0,0,0.22)] ring-1 ring-[#a8d183]/40'
                      : 'text-console-sidebar-muted font-medium hover:bg-console-sidebar-panel/90 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="shrink-0">{item.icon}</span>
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </div>
                  {!collapsed && item.badge && (
                    <span
                      className={`px-2 py-0.5 text-[11px] font-mono tabular-nums font-semibold shrink-0 ${
                        isActive
                          ? 'bg-white text-console-sidebar rounded-full'
                          : item.badgeStyle || 'bg-[#E8F5E9] text-[#1B5E20] rounded-full'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Resumen Real del Estado del Sistema */}
          {!collapsed && (
            <div className="p-4 rounded-[20px] bg-console-sidebar-panel border border-console-sidebar-border text-xs space-y-3">
              <div className="flex items-center justify-between text-[13px] font-semibold text-white">
                <span>Estado del Sistema</span>
                <span className="inline-flex items-center gap-1.5 text-console-sidebar-status text-[11px] font-semibold">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isStreaming ? 'bg-console-sidebar-status animate-pulse' : 'bg-slate-400'
                    }`}
                  />
                  {isStreaming ? 'Activo' : 'Pausado'}
                </span>
              </div>
              <div className="space-y-2 text-[12px] text-console-sidebar-muted">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Cpu className="w-3.5 h-3.5 text-console-sidebar-status" /> Dispositivos conectados
                  </span>
                  <span className="text-white font-mono font-medium tabular-nums">
                    {onlineCount === null ? `— / ${devicesCount}` : `${onlineCount} / ${devicesCount}`}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-console-sidebar-status" /> Alertas activas
                  </span>
                  <span className="text-white font-mono font-medium tabular-nums">{alertCount}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-console-sidebar-status" /> Lecturas
                  </span>
                  <span className="text-console-sidebar-status font-medium">
                    {!isStreaming
                      ? 'En pausa'
                      : devicesCount === 0
                        ? 'Sin dispositivos'
                        : onlineCount !== null && onlineCount > 0
                          ? 'Recibiendo datos'
                          : 'En espera de datos'}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Info */}
        <div className="pt-4 border-t border-console-sidebar-border text-[12px] text-console-sidebar-muted px-1">
          {collapsed ? (
            <div className="flex justify-center" title="SIMOA Invernaderos IoT">
              <Sprout className="w-4 h-4 text-console-sidebar-status" />
            </div>
          ) : (
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span>Entorno</span>
                <span className="font-semibold text-white">Invernaderos IoT</span>
              </div>
              <div className="flex items-center justify-between">
                <span>API SIMOA</span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-console-sidebar-status">
                  <span className="w-2 h-2 rounded-full bg-console-sidebar-status" />
                  Conectada
                </span>
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
