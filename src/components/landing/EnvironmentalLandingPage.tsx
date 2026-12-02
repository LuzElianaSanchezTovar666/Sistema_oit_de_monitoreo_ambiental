import React, { useState, useEffect } from 'react';
import {
  Activity,
  Cpu,
  Thermometer,
  Droplets,
  AlertTriangle,
  BrainCircuit,
  FileSpreadsheet,
  ArrowRight,
  Send,
  ArrowUp,
  ShieldCheck,
  MapPin,
  Clock,
  Menu,
  X,
  Radio,
  Database,
  CheckCircle2,
} from 'lucide-react';
import { ScrollReveal } from '../../hooks/useScrollAnimation';
import { HeroSkeleton, CardGridSkeleton, FlowSequenceSkeleton, SkeletonBox } from '../common/SkeletonLoader';
import { OptimizedImage } from '../common/OptimizedImage';

const contactFieldClass =
  'w-full min-w-0 rounded-lg border border-[#D5DDD0] bg-[#F7F8F3] px-3.5 py-2.5 text-sm font-normal text-[#26332D] transition-colors focus:bg-white focus:border-[#164734] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#164734]';

interface EnvironmentalLandingPageProps {
  onEnterSystem: (initialTab?: string) => void;
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
  skeletonMode?: boolean;
  onToggleSkeletonMode?: () => void;
  onOpenPerformanceMonitor?: () => void;
}

type NavSectionId = 'inicio' | 'acerca' | 'funcionalidades' | 'funcionamiento' | 'tecnologias';

interface DemoZoneSample {
  id: string;
  name: string;
  stage: string;
  tempNormal: number;
  humNormal: number;
  tempAlert: number;
  humAlert: number;
  rangeTemp: string;
  rangeHum: string;
  seriesNormal: Array<{ time: string; temp: number; hum: number }>;
  seriesAlert: Array<{ time: string; temp: number; hum: number }>;
}

const DEMO_ZONES: DemoZoneSample[] = [
  {
    id: 'ubi-germ-01',
    name: 'Germinación y Semilleros',
    stage: 'Bandejas iniciales',
    tempNormal: 24.2,
    humNormal: 76.4,
    tempAlert: 31.8,
    humAlert: 58.2,
    rangeTemp: '20 – 26 °C',
    rangeHum: '70 – 85 %RH',
    seriesNormal: [
      { time: '08:00', temp: 22.8, hum: 79.1 },
      { time: '10:00', temp: 23.6, hum: 77.8 },
      { time: '12:00', temp: 24.9, hum: 75.2 },
      { time: '14:00', temp: 25.1, hum: 74.6 },
      { time: '16:00', temp: 24.4, hum: 76.0 },
      { time: '18:00', temp: 24.2, hum: 76.4 },
    ],
    seriesAlert: [
      { time: '08:00', temp: 23.4, hum: 76.5 },
      { time: '10:00', temp: 25.9, hum: 71.0 },
      { time: '12:00', temp: 28.7, hum: 64.5 },
      { time: '14:00', temp: 31.8, hum: 58.2 },
      { time: '16:00', temp: 30.9, hum: 59.8 },
      { time: '18:00', temp: 29.5, hum: 61.4 },
    ],
  },
  {
    id: 'ubi-cult-02',
    name: 'Cultivo Hidropónico',
    stage: 'Producción foliar',
    tempNormal: 22.4,
    humNormal: 66.8,
    tempAlert: 29.4,
    humAlert: 49.5,
    rangeTemp: '18 – 25 °C',
    rangeHum: '58 – 74 %RH',
    seriesNormal: [
      { time: '08:00', temp: 20.9, hum: 69.2 },
      { time: '10:00', temp: 21.8, hum: 68.0 },
      { time: '12:00', temp: 23.1, hum: 65.5 },
      { time: '14:00', temp: 23.5, hum: 64.9 },
      { time: '16:00', temp: 22.8, hum: 66.1 },
      { time: '18:00', temp: 22.4, hum: 66.8 },
    ],
    seriesAlert: [
      { time: '08:00', temp: 21.6, hum: 66.0 },
      { time: '10:00', temp: 24.8, hum: 60.2 },
      { time: '12:00', temp: 27.6, hum: 53.8 },
      { time: '14:00', temp: 29.4, hum: 49.5 },
      { time: '16:00', temp: 28.7, hum: 51.0 },
      { time: '18:00', temp: 27.9, hum: 52.4 },
    ],
  },
  {
    id: 'ubi-clim-03',
    name: 'Ventilación y Nebulización',
    stage: 'Control climático',
    tempNormal: 23.6,
    humNormal: 64.5,
    tempAlert: 30.5,
    humAlert: 86.2,
    rangeTemp: '19 – 27 °C',
    rangeHum: '55 – 75 %RH',
    seriesNormal: [
      { time: '08:00', temp: 21.4, hum: 68.0 },
      { time: '10:00', temp: 22.7, hum: 66.2 },
      { time: '12:00', temp: 24.6, hum: 63.0 },
      { time: '14:00', temp: 25.0, hum: 62.4 },
      { time: '16:00', temp: 24.1, hum: 63.8 },
      { time: '18:00', temp: 23.6, hum: 64.5 },
    ],
    seriesAlert: [
      { time: '08:00', temp: 22.5, hum: 70.1 },
      { time: '10:00', temp: 25.4, hum: 76.4 },
      { time: '12:00', temp: 28.9, hum: 82.5 },
      { time: '14:00', temp: 30.5, hum: 86.2 },
      { time: '16:00', temp: 29.8, hum: 84.9 },
      { time: '18:00', temp: 28.7, hum: 83.1 },
    ],
  },
  {
    id: 'ubi-fert-04',
    name: 'Fertirriego y Nutrientes',
    stage: 'Sustratos y riego',
    tempNormal: 21.2,
    humNormal: 59.4,
    tempAlert: 28.1,
    humAlert: 41.8,
    rangeTemp: '17 – 24 °C',
    rangeHum: '50 – 68 %RH',
    seriesNormal: [
      { time: '08:00', temp: 19.8, hum: 62.1 },
      { time: '10:00', temp: 20.6, hum: 60.8 },
      { time: '12:00', temp: 21.9, hum: 58.7 },
      { time: '14:00', temp: 22.2, hum: 58.2 },
      { time: '16:00', temp: 21.6, hum: 59.0 },
      { time: '18:00', temp: 21.2, hum: 59.4 },
    ],
    seriesAlert: [
      { time: '08:00', temp: 20.5, hum: 58.9 },
      { time: '10:00', temp: 23.1, hum: 53.0 },
      { time: '12:00', temp: 26.2, hum: 46.5 },
      { time: '14:00', temp: 28.1, hum: 41.8 },
      { time: '16:00', temp: 27.4, hum: 43.2 },
      { time: '18:00', temp: 26.6, hum: 44.7 },
    ],
  },
];

const PIPELINE_STAGES = [
  {
    step: '01',
    id: 'sensores',
    title: 'Sensores ambientales',
    short: 'Capturan el clima del cultivo',
    detail:
      'Los sensores DHT22, BME280 y SHT31 miden temperatura y humedad relativa dentro de cada zona del invernadero en intervalos regulares.',
    icon: Thermometer,
  },
  {
    step: '02',
    id: 'mqtt',
    title: 'Comunicación MQTT',
    short: 'Envían lecturas sin congestión',
    detail:
      'Cada lectura viaja por el protocolo ligero Mosquitto MQTT hacia el servidor central, manteniendo la entrega ordenada incluso con múltiples zonas activas.',
    icon: Radio,
  },
  {
    step: '03',
    id: 'procesamiento',
    title: 'Procesamiento e IA',
    short: 'Validan, guardan y analizan',
    detail:
      'FastAPI verifica que cada dato sea físicamente válido, lo almacena en MariaDB y evalúa patrones inusuales con Isolation Forest y Z-Score.',
    icon: BrainCircuit,
  },
  {
    step: '04',
    id: 'monitoreo',
    title: 'Monitoreo y alertas',
    short: 'Visualización y avisos al instante',
    detail:
      'La consola muestra gráficas en tiempo real y genera alertas claras sin duplicados (ventana de 5 minutos) cuando se supera un umbral configurado.',
    icon: AlertTriangle,
  },
] as const;

export const EnvironmentalLandingPage: React.FC<EnvironmentalLandingPageProps> = ({
  onEnterSystem,
  skeletonMode = false,
  onToggleSkeletonMode = () => {},
}) => {
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [activeSection, setActiveSection] = useState<NavSectionId>('inicio');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Estado para el recorrido interactivo "Cómo funciona SIMOA"
  const [activeFlowIndex, setActiveFlowIndex] = useState(0);

  // Estado para la demostración interactiva pública (ilustrativa)
  const [demoZoneId, setDemoZoneId] = useState<string>(DEMO_ZONES[0].id);
  const [demoAlertMode, setDemoAlertMode] = useState(false);
  const [hoveredPointIdx, setHoveredPointIdx] = useState<number | null>(null);

  const navLinks: ReadonlyArray<{ id: NavSectionId; label: string }> = [
    { id: 'inicio', label: 'Inicio' },
    { id: 'acerca', label: 'Nosotros' },
    { id: 'funcionalidades', label: 'Funcionalidades' },
    { id: 'funcionamiento', label: 'Cómo funciona' },
    { id: 'tecnologias', label: 'Tecnología' },
  ];

  const handleSectionNavigate = (
    event: React.MouseEvent<HTMLAnchorElement>,
    sectionId: string,
    navId?: NavSectionId,
  ) => {
    event.preventDefault();
    if (navId) {
      setActiveSection(navId);
    }
    setMobileMenuOpen(false);
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      window.history.replaceState(null, '', `#${sectionId}`);
    }
  };

  useEffect(() => {
    const sectionOrder: NavSectionId[] = [
      'inicio',
      'acerca',
      'funcionalidades',
      'funcionamiento',
      'tecnologias',
    ];
    const handleScroll = () => {
      setShowBackToTop(window.scrollY >= 320);
      if (window.scrollY < 140) {
        setActiveSection('inicio');
        return;
      }
      let current: NavSectionId = 'inicio';
      for (const id of sectionOrder) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= 145) {
          current = id;
        }
      }
      setActiveSection(current);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const [contactSubmitted, setContactSubmitted] = useState(false);
  const handleContactSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setContactSubmitted(true);
  };

  const activeDemoZone = DEMO_ZONES.find((z) => z.id === demoZoneId) ?? DEMO_ZONES[0];
  const activeSeries = demoAlertMode ? activeDemoZone.seriesAlert : activeDemoZone.seriesNormal;
  const currentTemp = demoAlertMode ? activeDemoZone.tempAlert : activeDemoZone.tempNormal;
  const currentHum = demoAlertMode ? activeDemoZone.humAlert : activeDemoZone.humNormal;
  const activeStage = PIPELINE_STAGES[activeFlowIndex];

  // Coordenadas limpias para la gráfica SVG interactiva de la demostración
  const chartW = 540;
  const chartH = 170;
  const padX = 28;
  const padY = 20;
  const plotW = chartW - padX * 2;
  const plotH = chartH - padY * 2;

  const getPointX = (idx: number) =>
    padX + (idx / Math.max(1, activeSeries.length - 1)) * plotW;
  const getTempY = (t: number) => {
    const minT = 15;
    const maxT = 35;
    const norm = Math.max(0, Math.min(1, (t - minT) / (maxT - minT)));
    return padY + (1 - norm) * plotH;
  };
  const getHumY = (h: number) => {
    const minH = 35;
    const maxH = 95;
    const norm = Math.max(0, Math.min(1, (h - minH) / (maxH - minH)));
    return padY + (1 - norm) * plotH;
  };

  const tempPolyline = activeSeries.map((pt, i) => `${getPointX(i)},${getTempY(pt.temp)}`).join(' ');
  const humPolyline = activeSeries.map((pt, i) => `${getPointX(i)},${getHumY(pt.hum)}`).join(' ');

  return (
    <div
      id="inicio"
      tabIndex={-1}
      className="relative min-h-screen bg-[#F7F8F3] text-[#26332D] selection:bg-[#A8C58F] selection:text-[#164734] overflow-x-clip"
    >
      {/* ENCABEZADO STICKY EDITORIAL */}
      <header className="sticky top-0 z-50 border-b border-[#D5DDD0] bg-[#F7F8F3]/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-3 sm:gap-6">
          <a
            href="#inicio"
            onClick={(e) => handleSectionNavigate(e, 'inicio', 'inicio')}
            className="flex items-center shrink-0 rounded-lg py-1 group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#164734]"
          >
            <img
              src="/assets/images/simoa-logo.webp"
              alt="SIMOA - Sistema Inteligente de Monitoreo Ambiental"
              className="w-[155px] sm:w-[180px] lg:w-[204px] h-auto object-contain transition-transform duration-200 group-hover:scale-[1.02]"
            />
          </a>

          <nav aria-label="Navegación de secciones" className="hidden lg:flex flex-1 items-center justify-center gap-1 xl:gap-2">
            {navLinks.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => handleSectionNavigate(e, item.id, item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#164734] ${
                    isActive
                      ? 'bg-[#EBF2E4] text-[#164734] border border-[#C7D9B7]'
                      : 'border border-transparent text-[#26332D]/80 hover:text-[#164734] hover:bg-[#EBF2E4]/60'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <a
              href="#contacto"
              onClick={(e) => handleSectionNavigate(e, 'contacto')}
              className="hidden sm:inline-flex items-center justify-center rounded-lg border border-[#738B59] bg-[#A8C58F] px-4 py-2 text-sm font-bold text-[#164734] transition-colors duration-200 hover:bg-[#EBF2E4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#164734] sm:px-5 sm:py-2.5"
            >
              Contacto
            </a>
            <button
              type="button"
              onClick={() => onEnterSystem('dashboard')}
              className="flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border border-[#164734] bg-[#164734] px-3 py-2 text-xs font-semibold text-white transition-colors duration-200 hover:bg-[#1F5B44] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#164734] sm:px-5 sm:py-2.5 sm:text-sm"
            >
              Ingresar al Sistema
              <ArrowRight className="hidden size-4 text-[#A8C58F] sm:block" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="simoa-mobile-nav"
              aria-label={mobileMenuOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
              className="inline-flex lg:hidden items-center justify-center rounded-lg border border-[#D5DDD0] bg-white p-2 text-[#26332D] transition-colors hover:bg-[#EBF2E4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#164734]"
            >
              {mobileMenuOpen ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            id="simoa-mobile-nav"
            aria-label="Navegación móvil"
            className="lg:hidden border-t border-[#D5DDD0] bg-[#F7F8F3] px-4 py-3 shadow-md"
          >
            <div className="flex flex-col gap-1">
              {navLinks.map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    onClick={(e) => handleSectionNavigate(e, item.id, item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`rounded-lg border px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                      isActive
                        ? 'border-[#C7D9B7] bg-[#EBF2E4] text-[#164734]'
                        : 'border-transparent text-[#26332D] hover:bg-[#EBF2E4]/60'
                    }`}
                  >
                    {item.label}
                  </a>
                );
              })}
              <a
                href="#contacto"
                onClick={(e) => handleSectionNavigate(e, 'contacto')}
                className="sm:hidden mt-1 inline-flex items-center justify-center rounded-lg border border-[#738B59] bg-[#A8C58F] px-4 py-2.5 text-sm font-bold text-[#164734]"
              >
                Contacto
              </a>
            </div>
          </nav>
        )}
      </header>

      {/* MODO SKELETON PREVIEW */}
      {skeletonMode ? (
        <div className="max-w-7xl mx-auto px-6 py-12 space-y-16">
          <div className="flex items-center justify-between p-4 bg-white border border-[#D5DDD0] rounded-xl text-xs">
            <span className="font-semibold text-[#164734] font-mono">
              [Modo Skeleton Loading Activo en Toda la Web]
            </span>
            <button
              onClick={onToggleSkeletonMode}
              className="rounded-lg bg-[#164734] text-white px-4 py-1.5 font-semibold text-xs cursor-pointer"
            >
              Ver Contenido Real
            </button>
          </div>
          <HeroSkeleton />
          <div className="space-y-4">
            <SkeletonBox className="h-6 w-52" />
            <SkeletonBox className="h-4 w-96" />
            <CardGridSkeleton count={4} />
          </div>
          <div className="space-y-4">
            <SkeletonBox className="h-6 w-60" />
            <FlowSequenceSkeleton />
          </div>
        </div>
      ) : (
        <main className="relative z-10">
          {/* 1. HERO EDITORIAL DE ALTO IMPACTO */}
          <section aria-labelledby="simoa-hero-title" className="relative bg-[#164734] text-white overflow-hidden">
            <div className="relative min-h-[540px] sm:min-h-[610px] lg:min-h-[640px] flex flex-col justify-between">
              <img
                src="/assets/images/simoa-greenhouse.webp"
                alt="Sensor ambiental instalado entre cultivos dentro de un invernadero"
                width={1720}
                height={717}
                fetchPriority="high"
                className="simoa-garden-hero-image absolute inset-0 size-full object-cover"
              />
              <div className="simoa-garden-hero-shade absolute inset-0" aria-hidden="true" />

              <div className="relative max-w-7xl w-full mx-auto flex-1 flex flex-col justify-end px-4 sm:px-6 lg:px-8 pt-16 pb-12 sm:pb-16">
                <div className="max-w-2xl space-y-6">
                  <h1
                    id="simoa-hero-title"
                    className="font-display text-[clamp(2.5rem,5.5vw,4.6rem)] font-bold leading-[1.04] tracking-[-0.03em] text-white"
                  >
                    Control ambiental preciso para cada zona de tu invernadero.
                  </h1>
                  <p className="max-w-xl text-base sm:text-lg leading-relaxed text-[#EBF2E4]/95">
                    SIMOA reúne en tiempo real las lecturas de temperatura y humedad, detecta variaciones fuera de rango y conserva el historial completo de tus cultivos.
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => onEnterSystem('dashboard')}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#A8C58F] px-6 py-3 text-sm font-bold text-[#164734] transition-colors duration-200 hover:bg-[#F7F8F3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    >
                      Ingresar al Sistema
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </button>
                    <a
                      href="#funcionamiento"
                      onClick={(e) => handleSectionNavigate(e, 'funcionamiento', 'funcionamiento')}
                      className="inline-flex items-center gap-2 rounded-lg border border-white/40 bg-[#164734]/55 px-5 py-3 text-sm font-semibold text-white backdrop-blur-xs transition-colors duration-200 hover:bg-[#164734]/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    >
                      Conocer cómo funciona
                    </a>
                  </div>
                </div>

                <div className="mt-10 pt-5 border-t border-white/25 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs sm:text-sm text-[#EBF2E4]/90 font-medium">
                  <div className="flex items-center gap-2.5">
                    <Thermometer className="size-4 text-[#CB8054] shrink-0" aria-hidden="true" />
                    <span>Supervisión continua de temperatura y humedad</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <AlertTriangle className="size-4 text-[#A8C58F] shrink-0" aria-hidden="true" />
                    <span>Alertas automáticas ante excursiones climáticas</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <BrainCircuit className="size-4 text-[#43869A] shrink-0" aria-hidden="true" />
                    <span>Diagnóstico inteligente y reportes exportables</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 2. SECCIÓN EDITORIAL ASIMÉTRICA: CONOCE LAS CONDICIONES DE CADA ESPACIO */}
          <section id="acerca" aria-labelledby="simoa-about-title" className="scroll-mt-24 py-16 sm:py-24 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
              {/* Fotografía amplia protagonista (7 columnas) */}
              <ScrollReveal animation="slide-up" className="lg:col-span-7 space-y-3">
                <div className="overflow-hidden rounded-xl bg-[#EBF2E4]">
                  <OptimizedImage
                    baseName="module-greenhouse-zones"
                    alt="Interior de un invernadero agrícola con cultivos hidropónicos y bandejas de germinación"
                    className="w-full h-[320px] sm:h-[430px] object-cover transition-transform duration-500 hover:scale-[1.02]"
                  />
                </div>
                <p className="text-xs text-[#4F5D56] flex items-center justify-between gap-4 border-b border-[#D5DDD0] pb-3">
                  <span>Zonas activas: Germinación y Semilleros, Cultivo Hidropónico, Ventilación y Nebulización, Fertirriego.</span>
                  <span className="font-mono text-[#164734] font-semibold shrink-0">4 ZONAS</span>
                </p>
              </ScrollReveal>

              {/* Columna editorial con líneas divisorias (5 columnas, sin tarjetas) */}
              <ScrollReveal animation="slide-up" delay={80} className="lg:col-span-5 space-y-6">
                <div className="space-y-3">
                  <p className="text-xs font-bold uppercase tracking-[0.1em] text-[#738B59]">
                    Alcance exclusivo en invernaderos
                  </p>
                  <h2
                    id="simoa-about-title"
                    className="font-display text-3xl sm:text-4xl font-bold leading-[1.12] tracking-tight text-[#26332D]"
                  >
                    Conoce las condiciones de cada espacio.
                  </h2>
                  <p className="text-base leading-relaxed text-[#4F5D56]">
                    Cada etapa del cultivo exige rangos térmicos e higrométricos propios. SIMOA centraliza los datos de cada zona para que el equipo técnico tome decisiones a tiempo.
                  </p>
                </div>

                <dl className="divide-y divide-[#D5DDD0] border-y border-[#D5DDD0]">
                  <div className="py-4 flex items-baseline justify-between gap-4">
                    <div>
                      <dt className="font-display text-sm font-bold text-[#26332D]">Sensores ambientales compatibles</dt>
                      <dd className="text-xs text-[#4F5D56] mt-0.5">
                        Lecturas calibradas de temperatura y humedad relativa (0–100 %RH).
                      </dd>
                    </div>
                    <span className="font-mono text-xs font-semibold text-[#164734] shrink-0">
                      DHT22 · BME280 · SHT31
                    </span>
                  </div>

                  <div className="py-4 flex items-baseline justify-between gap-4">
                    <div>
                      <dt className="font-display text-sm font-bold text-[#26332D]">Ciclo continuo de telemetría</dt>
                      <dd className="text-xs text-[#4F5D56] mt-0.5">
                        Transmisión periódica configurable vía MQTT; ciclo activo base cada 15 segundos.
                      </dd>
                    </div>
                    <span className="font-mono text-xs font-semibold text-[#43869A] shrink-0">
                      Cada 15 s
                    </span>
                  </div>

                  <div className="py-4 flex items-baseline justify-between gap-4">
                    <div>
                      <dt className="font-display text-sm font-bold text-[#26332D]">Control de alertas sin ruido</dt>
                      <dd className="text-xs text-[#4F5D56] mt-0.5">
                        Ventana de agrupación (debouncing) para evitar avisos repetidos ante una misma incidencia.
                      </dd>
                    </div>
                    <span className="font-mono text-xs font-semibold text-[#CB8054] shrink-0">
                      Ventana 5 min
                    </span>
                  </div>

                  <div className="py-4 flex items-baseline justify-between gap-4">
                    <div>
                      <dt className="font-display text-sm font-bold text-[#26332D]">Detección estadística e IA</dt>
                      <dd className="text-xs text-[#4F5D56] mt-0.5">
                        Evaluación multivariada de anomalías mediante Isolation Forest y Z-Score 3σ.
                      </dd>
                    </div>
                    <span className="font-mono text-xs font-semibold text-[#164734] shrink-0">
                      IF + Z-Score
                    </span>
                  </div>
                </dl>
              </ScrollReveal>
            </div>
          </section>

          {/* 3. PRESENTACIÓN DE FUNCIONALIDADES (COMPOSICIONES VARIADAS, SIN 6 TARJETAS IGUALES) */}
          <section id="funcionalidades" className="scroll-mt-24 border-y border-[#D5DDD0] bg-white py-16 sm:py-24 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto space-y-16 sm:space-y-20">
              <ScrollReveal animation="slide-up" className="max-w-2xl space-y-3">
                <p className="text-xs font-bold uppercase tracking-[0.1em] text-[#738B59]">
                  Capacidades de la plataforma
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#26332D] tracking-tight leading-tight">
                  Del campo al análisis, en un flujo continuo.
                </h2>
                <p className="text-base text-[#4F5D56] leading-relaxed">
                  Cada módulo responde a una tarea real dentro del invernadero: observar en vivo, prevenir pérdidas, diagnosticar anomalías y documentar resultados.
                </p>
              </ScrollReveal>

              {/* Banda A: Monitoreo en tiempo real + Control de temperatura y humedad */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
                <ScrollReveal animation="slide-up" className="lg:col-span-6 space-y-6">
                  <div className="space-y-2">
                    <span className="font-mono text-xs font-semibold text-[#43869A]">01 · MONITOREO Y CONTROL CLIMÁTICO</span>
                    <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#26332D]">
                      Monitoreo en tiempo real de temperatura y humedad
                    </h3>
                    <p className="text-sm sm:text-base text-[#4F5D56] leading-relaxed">
                      Visualiza al instante las lecturas entrantes mediante Server-Sent Events (SSE) sin recargar la página y compara cada zona frente a sus límites óptimos y críticos.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-[#D5DDD0]">
                    <div>
                      <div className="flex items-center gap-2 text-sm font-bold text-[#26332D]">
                        <Thermometer className="size-4 text-[#CB8054]" aria-hidden="true" />
                        <span>Control térmico</span>
                      </div>
                      <p className="mt-1.5 text-xs sm:text-sm text-[#4F5D56] leading-relaxed">
                        Umbrales mínimos, óptimos y críticos ajustables por sensor y tipo de cultivo.
                      </p>
                    </div>
                    <div>
                      <div className="flex items-center gap-2 text-sm font-bold text-[#26332D]">
                        <Droplets className="size-4 text-[#43869A]" aria-hidden="true" />
                        <span>Humedad relativa</span>
                      </div>
                      <p className="mt-1.5 text-xs sm:text-sm text-[#4F5D56] leading-relaxed">
                        Validación física estricta de 0 a 100 %RH para prevenir condensación o estrés hídrico.
                      </p>
                    </div>
                  </div>
                </ScrollReveal>

                <ScrollReveal animation="slide-up" delay={80} className="lg:col-span-6 grid grid-cols-2 gap-4">
                  <div className="overflow-hidden rounded-xl bg-[#F7F8F3]">
                    <OptimizedImage
                      baseName="module-greenhouse-climate"
                      alt="Control de clima y nebulización dentro del invernadero"
                      className="w-full h-56 sm:h-72 object-cover transition-transform duration-500 hover:scale-[1.03]"
                    />
                  </div>
                  <div className="overflow-hidden rounded-xl bg-[#F7F8F3] mt-6">
                    <OptimizedImage
                      baseName="module-sensors-dht22"
                      alt="Sensores ambientales de temperatura y humedad relativa"
                      className="w-full h-56 sm:h-72 object-cover transition-transform duration-500 hover:scale-[1.03]"
                    />
                  </div>
                </ScrollReveal>
              </div>

              {/* Banda B: Alertas automáticas + Análisis inteligente */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center pt-10 border-t border-[#E6EBE1]">
                <ScrollReveal animation="slide-up" className="lg:col-span-5 order-2 lg:order-1">
                  <div className="overflow-hidden rounded-xl bg-[#164734]">
                    <OptimizedImage
                      baseName="module-ai-anomaly"
                      alt="Detección de anomalías ambientales con inteligencia artificial"
                      className="w-full h-64 sm:h-80 object-cover transition-transform duration-500 hover:scale-[1.02]"
                    />
                  </div>
                </ScrollReveal>

                <ScrollReveal animation="slide-up" delay={80} className="lg:col-span-7 order-1 lg:order-2 space-y-6">
                  <div className="space-y-2">
                    <span className="font-mono text-xs font-semibold text-[#CB8054]">02 · PREVENCIÓN E INTELIGENCIA ARTIFICIAL</span>
                    <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#26332D]">
                      Alertas automáticas y diagnóstico temprano
                    </h3>
                    <p className="text-sm sm:text-base text-[#4F5D56] leading-relaxed">
                      Cuando una variable supera los límites configurados o muestra un comportamiento atípico, SIMOA registra el evento, evita duplicados y guía al equipo en su atención.
                    </p>
                  </div>

                  <div className="divide-y divide-[#D5DDD0] border-t border-[#D5DDD0]">
                    <div className="py-4 flex items-start gap-4">
                      <AlertTriangle className="size-5 text-[#CB8054] shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <h4 className="font-display text-sm font-bold text-[#26332D]">Alertas con trazabilidad completa</h4>
                        <p className="text-xs sm:text-sm text-[#4F5D56] mt-1 leading-relaxed">
                          Estados Pendiente, Atendida y Resuelta con registro inmutable de acciones correctivas y responsable.
                        </p>
                      </div>
                    </div>
                    <div className="py-4 flex items-start gap-4">
                      <BrainCircuit className="size-5 text-[#43869A] shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <h4 className="font-display text-sm font-bold text-[#26332D]">Análisis inteligente (Isolation Forest + Z-Score)</h4>
                        <p className="text-xs sm:text-sm text-[#4F5D56] mt-1 leading-relaxed">
                          Explica por qué una lectura es atípica, enumera posibles causas y sugiere acciones preventivas comprensibles.
                        </p>
                      </div>
                    </div>
                  </div>
                </ScrollReveal>
              </div>

              {/* Banda C: Gestión de dispositivos y sensores + Historial y reportes */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center pt-10 border-t border-[#E6EBE1]">
                <ScrollReveal animation="slide-up" className="lg:col-span-6 space-y-6">
                  <div className="space-y-2">
                    <span className="font-mono text-xs font-semibold text-[#164734]">03 · INVENTARIO, HISTORIAL Y REPORTES</span>
                    <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#26332D]">
                      Equipos organizados y reportes listos para auditoría
                    </h3>
                    <p className="text-sm sm:text-base text-[#4F5D56] leading-relaxed">
                      Administra nodos ESP32, fichas técnicas, intensidad de señal WiFi (RSSI) y mantenimientos técnicos junto con el historial completo por zona.
                    </p>
                  </div>

                  <ul className="space-y-3 text-sm text-[#26332D]">
                    <li className="flex items-start gap-2.5">
                      <Cpu className="size-4 text-[#164734] shrink-0 mt-1" aria-hidden="true" />
                      <span>
                        <strong>Dispositivos y sensores:</strong> distinción clara entre nodos físicos y sensores virtuales de simulación, con estado en línea y advertencia por señal débil (&lt; -80 dBm).
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <FileSpreadsheet className="size-4 text-[#738B59] shrink-0 mt-1" aria-hidden="true" />
                      <span>
                        <strong>Historial y reportes:</strong> filtros por rango de fechas, gráficas comparativas y exportación directa a PDF, Excel y CSV.
                      </span>
                    </li>
                  </ul>
                </ScrollReveal>

                <ScrollReveal animation="slide-up" delay={80} className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="overflow-hidden rounded-xl bg-[#F7F8F3]">
                    <OptimizedImage
                      baseName="module-esp32-node"
                      alt="Nodo microcontrolador ESP32 para monitoreo de invernadero"
                      className="w-full h-52 sm:h-60 object-cover transition-transform duration-500 hover:scale-[1.03]"
                    />
                  </div>
                  <div className="overflow-hidden rounded-xl bg-[#F7F8F3]">
                    <OptimizedImage
                      baseName="module-mqtt-broker"
                      alt="Flujo de mensajería MQTT y telemetría ambiental"
                      className="w-full h-52 sm:h-60 object-cover transition-transform duration-500 hover:scale-[1.03]"
                    />
                  </div>
                </ScrollReveal>
              </div>
            </div>
          </section>

          {/* 4. SECCIÓN «CÓMO FUNCIONA SIMOA» (RECORRIDO VISUAL CONECTADO + VIRTUAL VS FÍSICO) */}
          <section id="funcionamiento" className="scroll-mt-24 py-16 sm:py-24 px-4 sm:px-6 lg:px-8 bg-[#F7F8F3]">
            <div className="max-w-7xl mx-auto space-y-12">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                <div className="max-w-2xl space-y-3">
                  <p className="text-xs font-bold uppercase tracking-[0.1em] text-[#738B59]">
                    Arquitectura comprensible
                  </p>
                  <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#26332D] tracking-tight">
                    Cómo viaja cada medición en SIMOA
                  </h2>
                  <p className="text-base text-[#4F5D56] leading-relaxed">
                    Selecciona cada etapa del recorrido para entender qué ocurre desde que se toma una lectura en el invernadero hasta que aparece en pantalla.
                  </p>
                </div>
                <span className="font-mono text-xs text-[#4F5D56]">
                  Haz clic en cualquier etapa para explorar
                </span>
              </div>

              {/* Línea conectora interactiva (4 etapas) */}
              <div className="relative">
                {/* Línea horizontal animada en escritorio */}
                <div className="hidden lg:block absolute top-7 left-10 right-10 h-[2px] bg-[#D5DDD0]" aria-hidden="true">
                  <div
                    className="h-full bg-[#164734] transition-all duration-300"
                    style={{ width: `${(activeFlowIndex / (PIPELINE_STAGES.length - 1)) * 100}%` }}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 relative">
                  {PIPELINE_STAGES.map((stage, idx) => {
                    const Icon = stage.icon;
                    const isSelected = idx === activeFlowIndex;
                    const isPassed = idx <= activeFlowIndex;
                    return (
                      <button
                        key={stage.id}
                        type="button"
                        onClick={() => setActiveFlowIndex(idx)}
                        className="text-left group cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#164734]"
                      >
                        <div className="flex items-center gap-3 mb-3">
                          <span
                            className={`relative z-10 w-14 h-14 rounded-full flex items-center justify-center border-2 transition-all duration-200 ${
                              isSelected
                                ? 'bg-[#164734] border-[#164734] text-white scale-105'
                                : isPassed
                                ? 'bg-[#EBF2E4] border-[#164734] text-[#164734]'
                                : 'bg-white border-[#D5DDD0] text-[#4F5D56] group-hover:border-[#738B59]'
                            }`}
                          >
                            <Icon className="size-5" aria-hidden="true" />
                          </span>
                          <span className="font-mono text-xs font-bold text-[#738B59]">
                            ETAPA {stage.step}
                          </span>
                        </div>
                        <h3
                          className={`font-display text-base font-bold transition-colors ${
                            isSelected ? 'text-[#164734]' : 'text-[#26332D]'
                          }`}
                        >
                          {stage.title}
                        </h3>
                        <p className="text-xs text-[#4F5D56] mt-1">{stage.short}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Panel explicativo de la etapa seleccionada + distinción virtual vs físico */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-6 border-t border-[#D5DDD0]">
                <div className="lg:col-span-7 space-y-2">
                  <span className="font-mono text-xs font-bold text-[#164734]">
                    DETALLE · ETAPA {activeStage.step}
                  </span>
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-[#26332D]">
                    {activeStage.title}
                  </h3>
                  <p className="text-sm sm:text-base text-[#4F5D56] leading-relaxed">
                    {activeStage.detail}
                  </p>
                </div>

                <div className="lg:col-span-5 border-l-2 border-[#738B59] pl-5 space-y-2">
                  <p className="font-display text-sm font-bold text-[#164734]">
                    Sensores virtuales hoy · Hardware ESP32 mañana
                  </p>
                  <p className="text-xs sm:text-sm text-[#4F5D56] leading-relaxed">
                    Actualmente SIMOA opera con <strong>16 sensores virtuales</strong> distribuidos en 8 nodos simulados mediante Node-RED y Mosquitto MQTT. Toda lectura simulada se etiqueta de forma explícita, y la misma arquitectura admite conectar nodos ESP32 físicos sin cambiar el sistema.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* 5. DEMOSTRACIÓN INTERACTIVA SIN INICIAR SESIÓN */}
          <section id="demostracion" aria-labelledby="simoa-demo-title" className="scroll-mt-24 py-16 sm:py-24 px-4 sm:px-6 lg:px-8 bg-white border-y border-[#D5DDD0]">
            <div className="max-w-7xl mx-auto space-y-8">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                <div className="space-y-2 max-w-2xl">
                  <span className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#9F5328] bg-[#FDF4ED] border border-[#EBD5C5] px-2.5 py-1 rounded-md">
                    Demostración simulada ilustrativa · Sin datos privados
                  </span>
                  <h2 id="simoa-demo-title" className="font-display text-3xl sm:text-4xl font-bold text-[#26332D] tracking-tight">
                    Explora cómo responde el monitoreo
                  </h2>
                  <p className="text-sm sm:text-base text-[#4F5D56]">
                    Selecciona una zona del invernadero y alterna entre operación estable y una alerta térmica simulada para observar el comportamiento de los indicadores.
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setDemoAlertMode(false)}
                    className={`cursor-pointer rounded-lg px-3.5 py-2 text-xs font-semibold border transition-colors ${
                      !demoAlertMode
                        ? 'bg-[#164734] text-white border-[#164734]'
                        : 'bg-[#F7F8F3] text-[#26332D] border-[#D5DDD0] hover:bg-[#EBF2E4]'
                    }`}
                  >
                    Condición normal
                  </button>
                  <button
                    type="button"
                    onClick={() => setDemoAlertMode(true)}
                    className={`cursor-pointer rounded-lg px-3.5 py-2 text-xs font-semibold border transition-colors ${
                      demoAlertMode
                        ? 'bg-[#9F5328] text-white border-[#9F5328]'
                        : 'bg-[#F7F8F3] text-[#26332D] border-[#D5DDD0] hover:bg-[#FDF4ED]'
                    }`}
                  >
                    Simular alerta térmica
                  </button>
                </div>
              </div>

              {/* Selector de las 4 zonas del invernadero */}
              <div className="flex flex-wrap gap-2 border-b border-[#E6EBE1] pb-4" role="tablist" aria-label="Zonas de demostración">
                {DEMO_ZONES.map((zone) => {
                  const selected = zone.id === activeDemoZone.id;
                  return (
                    <button
                      key={zone.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => {
                        setDemoZoneId(zone.id);
                        setHoveredPointIdx(null);
                      }}
                      className={`cursor-pointer rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors ${
                        selected
                          ? 'bg-[#EBF2E4] text-[#164734] border border-[#738B59]'
                          : 'bg-[#F7F8F3] text-[#4F5D56] border border-transparent hover:text-[#26332D]'
                      }`}
                    >
                      {zone.name}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Indicadores + alerta de ejemplo */}
                <div className="lg:col-span-4 space-y-5">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="rounded-xl border border-[#EBD5C5] bg-[#FDF4ED]/50 p-4">
                      <div className="flex items-center justify-between text-xs font-semibold text-[#9F5328]">
                        <span>Temperatura</span>
                        <Thermometer className="size-4 text-[#CB8054]" aria-hidden="true" />
                      </div>
                      <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#26332D]">
                        {currentTemp.toFixed(1)} <span className="text-base font-semibold text-[#CB8054]">°C</span>
                      </p>
                      <p className="mt-1 text-[11px] text-[#4F5D56]">Ideal: {activeDemoZone.rangeTemp}</p>
                    </div>

                    <div className="rounded-xl border border-[#C8DDE3] bg-[#EDF5F7]/60 p-4">
                      <div className="flex items-center justify-between text-xs font-semibold text-[#2D6070]">
                        <span>Humedad</span>
                        <Droplets className="size-4 text-[#43869A]" aria-hidden="true" />
                      </div>
                      <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#26332D]">
                        {currentHum.toFixed(1)} <span className="text-base font-semibold text-[#43869A]">%</span>
                      </p>
                      <p className="mt-1 text-[11px] text-[#4F5D56]">Ideal: {activeDemoZone.rangeHum}</p>
                    </div>
                  </div>

                  {demoAlertMode ? (
                    <div role="status" className="rounded-xl border border-[#EBD5C5] bg-[#FDF4ED] p-4 space-y-1.5">
                      <div className="flex items-center gap-2 text-xs font-bold text-[#9F5328]">
                        <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
                        <span>Ejemplo de alerta ambiental · {activeDemoZone.name}</span>
                      </div>
                      <p className="text-xs text-[#26332D] leading-relaxed">
                        Temperatura de <strong>{currentTemp.toFixed(1)} °C</strong> supera el rango esperado ({activeDemoZone.rangeTemp}). Se recomienda verificar ventilación o sombreado.
                      </p>
                    </div>
                  ) : (
                    <div role="status" className="rounded-xl border border-[#C7D9B7] bg-[#EBF2E4]/70 p-4 space-y-1.5">
                      <div className="flex items-center gap-2 text-xs font-bold text-[#164734]">
                        <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
                        <span>Condición estable · {activeDemoZone.stage}</span>
                      </div>
                      <p className="text-xs text-[#4F5D56] leading-relaxed">
                        Las variables simuladas permanecen dentro del rango definido para {activeDemoZone.name}.
                      </p>
                    </div>
                  )}
                </div>

                {/* Gráfica interactiva SVG */}
                <div className="lg:col-span-8 rounded-xl border border-[#D5DDD0] bg-[#F7F8F3] p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-display font-bold text-[#26332D]">
                      Tendencia ilustrativa · {activeDemoZone.name}
                    </span>
                    <div className="flex items-center gap-4 text-[11px] font-semibold">
                      <span className="inline-flex items-center gap-1.5 text-[#9F5328]">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#CB8054]" /> Temperatura (°C)
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-[#2D6070]">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#43869A]" /> Humedad (%RH)
                      </span>
                    </div>
                  </div>

                  <div className="relative">
                    <svg
                      viewBox={`0 0 ${chartW} ${chartH}`}
                      className="w-full h-auto overflow-visible"
                      role="img"
                      aria-label={`Gráfica ambiental simulada para ${activeDemoZone.name}`}
                    >
                      {[0.25, 0.5, 0.75].map((ratio) => {
                        const y = padY + ratio * plotH;
                        return (
                          <line
                            key={ratio}
                            x1={padX}
                            y1={y}
                            x2={chartW - padX}
                            y2={y}
                            stroke="#D5DDD0"
                            strokeDasharray="3 4"
                            strokeWidth="1"
                          />
                        );
                      })}

                      <polyline
                        fill="none"
                        stroke="#43869A"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={humPolyline}
                      />
                      <polyline
                        fill="none"
                        stroke="#CB8054"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={tempPolyline}
                      />

                      {activeSeries.map((pt, idx) => {
                        const cx = getPointX(idx);
                        const cyT = getTempY(pt.temp);
                        const cyH = getHumY(pt.hum);
                        const active = hoveredPointIdx === idx;
                        return (
                          <g
                            key={pt.time}
                            onMouseEnter={() => setHoveredPointIdx(idx)}
                            onMouseLeave={() => setHoveredPointIdx(null)}
                            className="cursor-pointer"
                          >
                            <rect
                              x={cx - 28}
                              y={0}
                              width={56}
                              height={chartH}
                              fill="transparent"
                            />
                            <circle
                              cx={cx}
                              cy={cyH}
                              r={active ? 5 : 3.5}
                              fill="#43869A"
                              stroke="#FFFFFF"
                              strokeWidth="1.5"
                            />
                            <circle
                              cx={cx}
                              cy={cyT}
                              r={active ? 5 : 3.5}
                              fill="#CB8054"
                              stroke="#FFFFFF"
                              strokeWidth="1.5"
                            />
                            <text
                              x={cx}
                              y={chartH - 2}
                              textAnchor="middle"
                              className="fill-[#4F5D56] text-[10px] font-mono"
                            >
                              {pt.time}
                            </text>
                          </g>
                        );
                      })}
                    </svg>

                    <div className="mt-2 min-h-[24px] flex items-center justify-between text-xs text-[#4F5D56] border-t border-[#E6EBE1] pt-2">
                      {hoveredPointIdx !== null ? (
                        <span className="font-mono text-[#26332D]">
                          Hora {activeSeries[hoveredPointIdx].time} ·{' '}
                          <strong className="text-[#9F5328]">{activeSeries[hoveredPointIdx].temp.toFixed(1)} °C</strong> ·{' '}
                          <strong className="text-[#2D6070]">{activeSeries[hoveredPointIdx].hum.toFixed(1)} %RH</strong>
                        </span>
                      ) : (
                        <span>Pasa el cursor sobre los puntos de la gráfica para consultar cada lectura simulada.</span>
                      )}
                      <span className="font-mono text-[11px] text-[#738B59]">Simulación ilustrativa</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 6. TECNOLOGÍAS UTILIZADAS (DISEÑO EDITORIAL ABIERTO SIN TARJETAS REPETITIVAS) */}
          <section id="tecnologias" className="scroll-mt-24 py-16 sm:py-20 px-4 sm:px-6 lg:px-8 bg-[#F7F8F3]">
            <div className="max-w-7xl mx-auto space-y-10">
              <div className="max-w-2xl space-y-2">
                <p className="text-xs font-bold uppercase tracking-[0.1em] text-[#738B59]">
                  Base tecnológica
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#26332D] tracking-tight">
                  Arquitectura abierta y confiable
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 border-t border-[#D5DDD0] pt-8">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-[#164734] font-display font-bold text-base">
                    <Radio className="size-4 text-[#738B59]" aria-hidden="true" />
                    <span>Mosquitto MQTT & Node-RED</span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#4F5D56] leading-relaxed">
                    Ingesta continua con autenticación y control de acceso por dispositivo para los flujos virtuales y físicos.
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-[#164734] font-display font-bold text-base">
                    <Database className="size-4 text-[#43869A]" aria-hidden="true" />
                    <span>FastAPI & MariaDB</span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#4F5D56] leading-relaxed">
                    API REST con autenticación JWT, control por roles (RBAC), persistencia relacional e historial trazable.
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-[#164734] font-display font-bold text-base">
                    <BrainCircuit className="size-4 text-[#CB8054]" aria-hidden="true" />
                    <span>Isolation Forest & Z-Score</span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#4F5D56] leading-relaxed">
                    Detección automática de anomalías climáticas con explicaciones claras para el equipo del invernadero.
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-[#164734] font-display font-bold text-base">
                    <Activity className="size-4 text-[#164734]" aria-hidden="true" />
                    <span>React, SSE & Docker</span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#4F5D56] leading-relaxed">
                    Interfaz responsiva con actualización en vivo y despliegue reproducible mediante contenedores Docker Compose.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* 7. CONTACTO */}
          <section id="contacto" aria-labelledby="simoa-contact-title" className="scroll-mt-24 px-4 pb-16 sm:px-6 lg:px-8">
            <div className="mx-auto grid max-w-7xl overflow-hidden rounded-2xl border border-[#D5DDD0] bg-white md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
              <div className="bg-[#164734] px-6 py-8 text-[#F7F8F3] sm:px-10 sm:py-10">
                <h2 id="simoa-contact-title" className="font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
                  Contacto
                </h2>
                <p className="mt-3 max-w-sm text-base leading-relaxed text-[#EBF2E4]">
                  Cuéntanos qué espacio quieres monitorear y qué necesitas medir en tu invernadero.
                </p>

                <dl className="mt-7 divide-y divide-[#A8C58F]/25 border-y border-[#A8C58F]/25">
                  <div className="flex items-start gap-3 py-4">
                    <ShieldCheck className="mt-0.5 size-5 shrink-0 text-[#A8C58F]" aria-hidden="true" />
                    <div>
                      <dt className="font-semibold">Qué puedes medir</dt>
                      <dd className="mt-1 text-sm text-[#EBF2E4]">Temperatura, humedad y punto de rocío.</dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 py-4">
                    <MapPin className="mt-0.5 size-5 shrink-0 text-[#A8C58F]" aria-hidden="true" />
                    <div>
                      <dt className="font-semibold">Dónde se puede usar</dt>
                      <dd className="mt-1 text-sm text-[#EBF2E4]">Invernaderos, zonas de germinación, naves de cultivo y áreas de fertirriego.</dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 py-4">
                    <Clock className="mt-0.5 size-5 shrink-0 text-[#A8C58F]" aria-hidden="true" />
                    <div>
                      <dt className="font-semibold">Monitoreo continuo</dt>
                      <dd className="mt-1 text-sm text-[#EBF2E4]">Lecturas 24/7 y alertas cuando cambian las condiciones.</dd>
                    </div>
                  </div>
                </dl>
              </div>

              <div className="min-w-0 px-6 py-8 sm:px-10 sm:py-10">
                <h3 id="simoa-contact-form-title" className="font-display text-2xl font-bold tracking-tight text-[#26332D]">
                  Asesoría o información del proyecto
                </h3>
                <p id="simoa-contact-preview" className="mt-2 text-sm leading-relaxed text-[#4F5D56]">
                  Formulario de demostración local. Los datos ingresados permanecen en esta página.
                </p>

                <form
                  aria-labelledby="simoa-contact-form-title"
                  aria-describedby="simoa-contact-preview"
                  onSubmit={handleContactSubmit}
                  onChange={() => setContactSubmitted(false)}
                  className="mt-6 grid gap-4 text-sm"
                >
                  <label className="grid gap-1.5 font-semibold text-[#26332D]">
                    Tipo de zona o invernadero
                    <select name="space" defaultValue="" required className={contactFieldClass}>
                      <option value="" disabled>Selecciona una opción</option>
                      <option value="greenhouse">Invernadero de cultivo protegido</option>
                      <option value="germination">Zona de germinación y semilleros</option>
                      <option value="climate">Nave de climatización y nebulización</option>
                      <option value="fertigation">Área de fertirriego y sustratos</option>
                    </select>
                  </label>

                  <div className="grid gap-4 lg:grid-cols-2">
                    <label className="grid min-w-0 gap-1.5 font-semibold text-[#26332D]">
                      Nombre o institución
                      <input name="name" type="text" autoComplete="section-contact name" required className={contactFieldClass} />
                    </label>
                    <label className="grid min-w-0 gap-1.5 font-semibold text-[#26332D]">
                      Correo electrónico
                      <input name="email" type="email" autoComplete="section-contact email" required className={contactFieldClass} />
                    </label>
                  </div>

                  <label className="grid gap-1.5 font-semibold text-[#26332D]">
                    Detalles del espacio
                    <textarea
                      name="details"
                      rows={4}
                      required
                      aria-describedby="simoa-contact-details-hint"
                      className={contactFieldClass + ' resize-y'}
                    />
                    <span id="simoa-contact-details-hint" className="font-normal text-[#4F5D56]">
                      Describe el espacio de cultivo y las variables que necesitas supervisar.
                    </span>
                  </label>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="submit"
                      className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#164734] px-5 py-3 font-bold text-white transition-colors hover:bg-[#1F5B44] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#164734]"
                    >
                      Probar envío
                      <Send className="size-4 text-[#A8C58F]" aria-hidden="true" />
                    </button>
                    <div role="status" className="text-sm font-semibold text-[#164734]">
                      {contactSubmitted && 'Prueba completada. No se enviaron datos externos.'}
                    </div>
                  </div>
                </form>
              </div>
            </div>
          </section>
        </main>
      )}

      {showBackToTop && (
        <a
          href="#inicio"
          onClick={(e) => handleSectionNavigate(e, 'inicio', 'inicio')}
          aria-label="Volver arriba"
          title="Volver arriba"
          className="fixed right-4 bottom-4 z-50 grid size-11 place-items-center rounded-full border border-[#164734] bg-[#A8C58F] text-[#164734] shadow-md transition-colors hover:bg-[#F7F8F3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#164734] sm:right-6 sm:bottom-6"
        >
          <ArrowUp className="size-5" aria-hidden="true" />
        </a>
      )}

      {/* FOOTER PROFESIONAL */}
      <footer className="relative z-10 py-12 bg-[#164734] border-t border-[#738B59]/40 text-[13px] text-[#EBF2E4]">
        <div className="max-w-7xl mx-auto px-6 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="space-y-3">
              <div className="inline-block px-3.5 py-2 rounded-lg bg-[#F7F8F3] border border-[#D5DDD0]">
                <img
                  src="/assets/images/simoa-logo.webp"
                  alt="SIMOA - Sistema Inteligente de Monitoreo Ambiental"
                  className="w-[150px] h-auto object-contain"
                />
              </div>
              <p className="text-[12px] text-[#EBF2E4]/90 leading-relaxed max-w-xs">
                Sistema Inteligente de Monitoreo Ambiental especializado en el control térmico, higrométrico y análisis de anomalías para invernaderos.
              </p>
            </div>

            <div className="space-y-2.5">
              <span className="font-display font-bold text-white text-xs block uppercase tracking-wider">
                Navegación
              </span>
              <ul className="space-y-1.5 font-medium text-[#EBF2E4]/90">
                {navLinks.map((item) => (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      onClick={(e) => handleSectionNavigate(e, item.id, item.id)}
                      className="hover:text-[#A8C58F] transition-colors"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
                <li>
                  <a
                    href="#demostracion"
                    onClick={(e) => handleSectionNavigate(e, 'demostracion')}
                    className="hover:text-[#A8C58F] transition-colors"
                  >
                    Demostración interactiva
                  </a>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <span className="font-display font-bold text-white text-xs block uppercase tracking-wider">
                Tecnologías y contacto
              </span>
              <ul className="space-y-1.5 text-[#EBF2E4]/90 font-medium">
                <li>React · FastAPI · MariaDB</li>
                <li>Mosquitto MQTT · Node-RED</li>
                <li>Isolation Forest · Z-Score 3σ</li>
                <li className="pt-1">
                  <a
                    href="#contacto"
                    onClick={(e) => handleSectionNavigate(e, 'contacto')}
                    className="text-[#A8C58F] hover:underline font-semibold"
                  >
                    Ir al formulario de contacto →
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 border-t border-white/20 flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] text-[#EBF2E4]/85 font-medium">
            <div>
              © 2026 SIMOA · Sistema Inteligente de Monitoreo Ambiental.
            </div>
            <div className="flex items-center gap-4">
              <a
                href="#contacto"
                onClick={(e) => handleSectionNavigate(e, 'contacto')}
                className="hover:text-[#A8C58F] transition-colors"
              >
                Soporte Técnico
              </a>
              <span>·</span>
              <a
                href="#inicio"
                onClick={(e) => handleSectionNavigate(e, 'inicio', 'inicio')}
                className="hover:text-[#A8C58F] transition-colors"
              >
                Inicio
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default EnvironmentalLandingPage;
