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
import { ThemeToggle } from '../common/ThemeToggle';
import { SimoaLogo } from '../common/SimoaLogo';

const contactFieldClass =
  'w-full min-w-0 rounded-lg border border-[#D5DFD2] dark:border-[#35483C] bg-[#F7F8F3] dark:bg-[#141D19] px-3.5 py-2.5 text-sm font-normal text-[#26332D] dark:text-[#EDF2E9] placeholder:text-[#4F5D56] dark:placeholder:text-[#B4C5B9] transition-colors focus:bg-white dark:focus:bg-[#1D2B23] focus:border-[#164734] dark:focus:border-[#A8C58F] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#164734] dark:focus-visible:outline-[#A8C58F]';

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
    rangeHum: '70 – 85 %',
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
    rangeHum: '58 – 74 %',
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
    rangeHum: '55 – 75 %',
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
    rangeHum: '50 – 68 %',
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
    title: 'Lectura en el invernadero',
    short: 'Mide el ambiente de cada zona',
    detail:
      'Los equipos ubicados en cada área del invernadero miden de forma continua la temperatura y la humedad del aire alrededor de tus cultivos.',
    icon: Thermometer,
  },
  {
    step: '02',
    id: 'mqtt',
    title: 'Envío automático',
    short: 'Transmite los datos sin interrupciones',
    detail:
      'Cada lectura se envía automáticamente hacia la plataforma para que no tengas que revisar manualmente cada espacio.',
    icon: Radio,
  },
  {
    step: '03',
    id: 'procesamiento',
    title: 'Revisión y resguardo',
    short: 'Organiza el historial y detecta cambios',
    detail:
      'La plataforma verifica que la información sea correcta, la guarda en el historial e identifica variaciones fuera de lo normal.',
    icon: BrainCircuit,
  },
  {
    step: '04',
    id: 'monitoreo',
    title: 'Panel y avisos',
    short: 'Muestra el estado y genera alertas',
    detail:
      'Puedes consultar la temperatura y humedad en vivo desde cualquier pantalla y recibir un aviso cuando las condiciones cambien.',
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
    { id: 'tecnologias', label: 'Beneficios' },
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
      className="simoa-landing relative min-h-screen bg-[#F7F8F3] dark:bg-[#141D19] text-[#26332D] dark:text-[#EDF2E9] selection:bg-[#A8C58F] selection:text-[#164734] overflow-x-clip transition-colors duration-200"
    >
      {/* ENCABEZADO STICKY EDITORIAL */}
      <header className="sticky top-0 z-50 border-b border-[#D5DFD2] dark:border-[#35483C] bg-[#F7F8F3]/95 dark:bg-[#1D2B23]/95 backdrop-blur-md transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-3 sm:gap-6">
          <a
            href="#inicio"
            onClick={(e) => handleSectionNavigate(e, 'inicio', 'inicio')}
            className="flex items-center shrink-0 rounded-lg py-1 group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#164734] dark:focus-visible:outline-[#A8C58F]"
          >
            <SimoaLogo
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
                  className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#164734] dark:focus-visible:outline-[#A8C58F] ${
                    isActive
                      ? 'bg-[#EBF2E4] text-[#164734] border border-[#C7D9B7] dark:bg-[#24372C] dark:text-[#A8C58F] dark:border-[#4A6654]'
                      : 'border border-transparent text-[#26332D] hover:text-[#164734] hover:bg-[#EBF2E4]/70 dark:text-[#EDF2E9] dark:hover:text-[#A8C58F] dark:hover:bg-[#24372C]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <a
              href="#contacto"
              onClick={(e) => handleSectionNavigate(e, 'contacto')}
              className="hidden sm:inline-flex items-center justify-center rounded-lg border border-[#738B59] bg-[#A8C58F] px-4 py-2 text-sm font-bold text-[#164734] transition-colors duration-200 hover:bg-[#EBF2E4] dark:border-[#A8C58F] dark:bg-transparent dark:text-[#EDF2E9] dark:hover:bg-[#24372C] dark:hover:text-[#A8C58F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#164734] dark:focus-visible:outline-[#A8C58F] sm:px-5 sm:py-2.5"
            >
              Contacto
            </a>
            <ThemeToggle />
            <button
              type="button"
              onClick={() => onEnterSystem('dashboard')}
              className="flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border border-[#164734] dark:border-[#A8C58F] bg-[#164734] dark:bg-[#A8C58F] px-3 py-2 text-xs font-semibold text-white dark:text-[#141D19] transition-colors duration-200 hover:bg-[#1F5B44] dark:hover:bg-[#BDE0A4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#164734] dark:focus-visible:outline-[#A8C58F] sm:px-5 sm:py-2.5 sm:text-sm"
            >
              Ingresar al Sistema
              <ArrowRight className="hidden size-4 text-[#A8C58F] dark:text-[#141D19] sm:block" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="simoa-mobile-nav"
              aria-label={mobileMenuOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
              className="inline-flex lg:hidden items-center justify-center rounded-lg border border-[#D5DFD2] dark:border-[#35483C] bg-white dark:bg-[#24372C] p-2 text-[#26332D] dark:text-[#EDF2E9] transition-colors hover:bg-[#EBF2E4] dark:hover:bg-[#2E4538] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#164734] dark:focus-visible:outline-[#A8C58F]"
            >
              {mobileMenuOpen ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            id="simoa-mobile-nav"
            aria-label="Navegación móvil"
            className="lg:hidden border-t border-[#D5DFD2] dark:border-[#35483C] bg-[#F7F8F3] dark:bg-[#1D2B23] px-4 py-3 shadow-md"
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
                        ? 'border-[#C7D9B7] bg-[#EBF2E4] text-[#164734] dark:border-[#4A6654] dark:bg-[#24372C] dark:text-[#A8C58F]'
                        : 'border-transparent text-[#26332D] hover:bg-[#EBF2E4]/70 dark:text-[#EDF2E9] dark:hover:bg-[#24372C]'
                    }`}
                  >
                    {item.label}
                  </a>
                );
              })}
              <a
                href="#contacto"
                onClick={(e) => handleSectionNavigate(e, 'contacto')}
                className="sm:hidden mt-1 inline-flex items-center justify-center rounded-lg border border-[#738B59] bg-[#A8C58F] px-4 py-2.5 text-sm font-bold text-[#164734] dark:border-[#A8C58F] dark:bg-transparent dark:text-[#EDF2E9]"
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
          <div className="flex items-center justify-between p-4 bg-white border border-[#D5DDD0] dark:border-[#35483C] rounded-xl text-xs">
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
            <div className="relative min-h-[480px] sm:min-h-[540px] lg:min-h-[580px] flex flex-col justify-between">
              <img
                src="/assets/images/simoa-greenhouse.webp"
                alt="Sensor ambiental instalado entre cultivos dentro de un invernadero"
                width={1720}
                height={717}
                fetchPriority="high"
                className="simoa-garden-hero-image absolute inset-0 size-full object-cover"
              />
              <div className="simoa-garden-hero-shade absolute inset-0" aria-hidden="true" />

              <div className="relative max-w-7xl w-full mx-auto flex-1 flex flex-col justify-between gap-10 px-4 sm:px-6 lg:px-8 pt-14 sm:pt-20 pb-10 sm:pb-14">
                <div className="max-w-3xl space-y-5 my-auto">
                  <h1
                    id="simoa-hero-title"
                    className="font-display text-[clamp(2.5rem,5.4vw,4.5rem)] font-bold leading-[1.04] tracking-[-0.03em] text-white"
                  >
                    Conoce las condiciones de tus cultivos en tiempo real.
                  </h1>
                  <p className="max-w-xl text-base sm:text-lg leading-relaxed text-[#EBF2E4]/95">
                    Consulta la temperatura y humedad de cada zona del invernadero, recibe avisos cuando las condiciones cambien y toma decisiones con información actualizada.
                  </p>
                </div>

                <div className="pt-5 border-t border-white/25 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs sm:text-sm text-[var(--text-on-photo-muted)] font-medium">
                  <div className="flex items-center gap-2.5">
                    <Thermometer className="size-4 text-[#CB8054] shrink-0" aria-hidden="true" />
                    <span>Consulta la temperatura y humedad de cada zona</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <AlertTriangle className="size-4 text-[#A8C58F] shrink-0" aria-hidden="true" />
                    <span>Recibe avisos cuando las condiciones cambien</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <BrainCircuit className="size-4 text-[#43869A] shrink-0" aria-hidden="true" />
                    <span>Identifica cambios fuera de lo normal</span>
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
                <p className="text-xs text-[#4F5D56] dark:text-[#B4C5B9] border-b border-[#D5DDD0] dark:border-[#35483C] pb-3">
                  Espacios monitoreados: germinación y semilleros, cultivo hidropónico, ventilación y nebulización, y área de fertirriego.
                </p>
              </ScrollReveal>

              {/* Columna editorial con líneas divisorias (5 columnas, sin tarjetas ni etiquetas técnicas) */}
              <ScrollReveal animation="slide-up" delay={80} className="lg:col-span-5 space-y-6">
                <div className="space-y-3">
                  <h2
                    id="simoa-about-title"
                    className="font-display text-3xl sm:text-4xl font-bold leading-[1.12] tracking-tight text-[#26332D] dark:text-[#EDF2E9]"
                  >
                    Conoce las condiciones de cada espacio.
                  </h2>
                  <p className="text-base leading-relaxed text-[#4F5D56] dark:text-[#B4C5B9]">
                    Cada etapa del cultivo necesita condiciones propias. SIMOA reúne la información de tus invernaderos en un solo lugar para que puedas actuar a tiempo.
                  </p>
                </div>

                <dl className="divide-y divide-[#D5DDD0] dark:divide-[#35483C] border-y border-[#D5DDD0] dark:border-[#35483C]">
                  <div className="py-4">
                    <dt className="font-display text-sm font-bold text-[#26332D] dark:text-[#EDF2E9]">Temperatura y humedad por zona</dt>
                    <dd className="text-xs sm:text-sm text-[#4F5D56] dark:text-[#B4C5B9] mt-1">
                      Consulta el estado actual de cada sector del invernadero desde cualquier pantalla.
                    </dd>
                  </div>

                  <div className="py-4">
                    <dt className="font-display text-sm font-bold text-[#26332D] dark:text-[#EDF2E9]">Avisos cuando las condiciones cambien</dt>
                    <dd className="text-xs sm:text-sm text-[#4F5D56] dark:text-[#B4C5B9] mt-1">
                      Recibe alertas claras cuando una lectura salga del rango recomendado para tus plantas.
                    </dd>
                  </div>

                  <div className="py-4">
                    <dt className="font-display text-sm font-bold text-[#26332D] dark:text-[#EDF2E9]">Cambios fuera de lo normal</dt>
                    <dd className="text-xs sm:text-sm text-[#4F5D56] dark:text-[#B4C5B9] mt-1">
                      Identifica comportamientos inusuales antes de que afecten el desarrollo del cultivo.
                    </dd>
                  </div>

                  <div className="py-4">
                    <dt className="font-display text-sm font-bold text-[#26332D] dark:text-[#EDF2E9]">Historial ambiental y reportes</dt>
                    <dd className="text-xs sm:text-sm text-[#4F5D56] dark:text-[#B4C5B9] mt-1">
                      Revisa cómo han variado las condiciones a lo largo del tiempo y descarga reportes para compartir.
                    </dd>
                  </div>
                </dl>
              </ScrollReveal>
            </div>
          </section>

          {/* 3. PRESENTACIÓN DE FUNCIONALIDADES (COMPOSICIONES VARIADAS EN LENGUAJE CLARO) */}
          <section id="funcionalidades" className="scroll-mt-24 border-y border-[#D5DDD0] dark:border-[#35483C] dark:border-[#35483C] bg-white dark:bg-[#1D2B23] py-16 sm:py-24 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto space-y-16 sm:space-y-20">
              <ScrollReveal animation="slide-up" className="max-w-2xl space-y-3">
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#26332D] dark:text-[#EDF2E9] tracking-tight leading-tight">
                  Todo lo que necesitas para cuidar tus cultivos.
                </h2>
                <p className="text-base text-[#4F5D56] dark:text-[#B4C5B9] leading-relaxed">
                  Observa en vivo el estado de cada zona, atiende avisos a tiempo, revisa cambios fuera de lo normal y consulta el historial ambiental de tus invernaderos.
                </p>
              </ScrollReveal>

              {/* Banda A: Monitoreo y control de temperatura y humedad */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
                <ScrollReveal animation="slide-up" className="lg:col-span-6 space-y-6">
                  <div className="space-y-2">
                    <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#26332D] dark:text-[#EDF2E9]">
                      Consulta la temperatura y humedad de cada zona
                    </h3>
                    <p className="text-sm sm:text-base text-[#4F5D56] dark:text-[#B4C5B9] leading-relaxed">
                      Mira cómo cambian las condiciones durante el día sin necesidad de recargar la página y compara cada lectura con los rangos recomendados para tus plantas.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-[#D5DDD0] dark:border-[#35483C]">
                    <div>
                      <div className="flex items-center gap-2 text-sm font-bold text-[#26332D] dark:text-[#EDF2E9]">
                        <Thermometer className="size-4 text-[#CB8054]" aria-hidden="true" />
                        <span>Temperatura</span>
                      </div>
                      <p className="mt-1.5 text-xs sm:text-sm text-[#4F5D56] dark:text-[#B4C5B9] leading-relaxed">
                        Define límites mínimos y máximos según la etapa de crecimiento de cada cultivo.
                      </p>
                    </div>
                    <div>
                      <div className="flex items-center gap-2 text-sm font-bold text-[#26332D] dark:text-[#EDF2E9]">
                        <Droplets className="size-4 text-[#43869A]" aria-hidden="true" />
                        <span>Humedad del aire</span>
                      </div>
                      <p className="mt-1.5 text-xs sm:text-sm text-[#4F5D56] dark:text-[#B4C5B9] leading-relaxed">
                        Controla la humedad relativa para evitar exceso de condensación o ambiente demasiado seco.
                      </p>
                    </div>
                  </div>
                </ScrollReveal>

                <ScrollReveal animation="slide-up" delay={80} className="lg:col-span-6 grid grid-cols-2 gap-4">
                  <div className="overflow-hidden rounded-xl bg-[#F7F8F3] dark:bg-[#141D19]">
                    <OptimizedImage
                      baseName="module-greenhouse-climate"
                      alt="Control de clima y nebulización dentro del invernadero"
                      className="w-full h-56 sm:h-72 object-cover transition-transform duration-500 hover:scale-[1.03]"
                    />
                  </div>
                  <div className="overflow-hidden rounded-xl bg-[#F7F8F3] dark:bg-[#141D19] sm:mt-6">
                    <OptimizedImage
                      baseName="module-sensors-dht22"
                      alt="Medición de temperatura y humedad relativa en invernadero"
                      className="w-full h-56 sm:h-72 object-cover transition-transform duration-500 hover:scale-[1.03]"
                    />
                  </div>
                </ScrollReveal>
              </div>

              {/* Banda B: Avisos y cambios fuera de lo normal */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center pt-10 border-t border-[#E6EBE1] dark:border-[#35483C]">
                <ScrollReveal animation="slide-up" className="lg:col-span-5 order-2 lg:order-1">
                  <div className="overflow-hidden rounded-xl bg-[#164734]">
                    <OptimizedImage
                      baseName="module-ai-anomaly"
                      alt="Revisión de cambios fuera de lo normal en el ambiente del invernadero"
                      className="w-full h-64 sm:h-80 object-cover transition-transform duration-500 hover:scale-[1.02]"
                    />
                  </div>
                </ScrollReveal>

                <ScrollReveal animation="slide-up" delay={80} className="lg:col-span-7 order-1 lg:order-2 space-y-6">
                  <div className="space-y-2">
                    <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#26332D] dark:text-[#EDF2E9]">
                      Recibe avisos e identifica cambios fuera de lo normal
                    </h3>
                    <p className="text-sm sm:text-base text-[#4F5D56] dark:text-[#B4C5B9] leading-relaxed">
                      Cuando una zona supera los límites definidos o presenta una variación poco habitual, SIMOA te avisa de inmediato y guarda el registro de quién atendió la novedad.
                    </p>
                  </div>

                  <div className="divide-y divide-[#D5DDD0] dark:divide-[#35483C] border-t border-[#D5DDD0] dark:border-[#35483C]">
                    <div className="py-4 flex items-start gap-4">
                      <AlertTriangle className="size-5 text-[#CB8054] shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <h4 className="font-display text-sm font-bold text-[#26332D] dark:text-[#EDF2E9]">Alertas claras y ordenadas</h4>
                        <p className="text-xs sm:text-sm text-[#4F5D56] dark:text-[#B4C5B9] mt-1 leading-relaxed">
                          Registra qué ocurrió, qué acción se tomó y cuándo quedó resuelta cada incidencia en el invernadero.
                        </p>
                      </div>
                    </div>
                    <div className="py-4 flex items-start gap-4">
                      <BrainCircuit className="size-5 text-[#43869A] shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <h4 className="font-display text-sm font-bold text-[#26332D] dark:text-[#EDF2E9]">Explicación sencilla de variaciones</h4>
                        <p className="text-xs sm:text-sm text-[#4F5D56] dark:text-[#B4C5B9] mt-1 leading-relaxed">
                          El sistema resume en palabras claras por qué una lectura se salió de lo habitual y qué revisar primero.
                        </p>
                      </div>
                    </div>
                  </div>
                </ScrollReveal>
              </div>

              {/* Banda C: Estado de equipos + Historial y reportes */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center pt-10 border-t border-[#E6EBE1] dark:border-[#35483C]">
                <ScrollReveal animation="slide-up" className="lg:col-span-6 space-y-6">
                  <div className="space-y-2">
                    <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#26332D] dark:text-[#EDF2E9]">
                      Conoce el estado de tus equipos y su historial
                    </h3>
                    <p className="text-sm sm:text-base text-[#4F5D56] dark:text-[#B4C5B9] leading-relaxed">
                      Verifica qué dispositivos están conectados en cada zona, anota revisiones de mantenimiento y descarga reportes para compartir con tu equipo.
                    </p>
                  </div>

                  <ul className="space-y-3 text-sm text-[#26332D] dark:text-[#EDF2E9]">
                    <li className="flex items-start gap-2.5">
                      <Cpu className="size-4 text-[#164734] shrink-0 mt-1" aria-hidden="true" />
                      <span>
                        <strong>Equipos siempre supervisados:</strong> identifica al instante si algún equipo perdió conexión o necesita revisión.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <FileSpreadsheet className="size-4 text-[#738B59] dark:text-[#A8C58F] shrink-0 mt-1" aria-hidden="true" />
                      <span>
                        <strong>Historial ambiental de tus invernaderos:</strong> filtra por fechas, compara días y exporta reportes en PDF, Excel o CSV.
                      </span>
                    </li>
                  </ul>
                </ScrollReveal>

                <ScrollReveal animation="slide-up" delay={80} className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="overflow-hidden rounded-xl bg-[#F7F8F3] dark:bg-[#141D19]">
                    <OptimizedImage
                      baseName="module-esp32-node"
                      alt="Equipo de medición ambiental para invernaderos"
                      className="w-full h-52 sm:h-60 object-cover transition-transform duration-500 hover:scale-[1.03]"
                    />
                  </div>
                  <div className="overflow-hidden rounded-xl bg-[#F7F8F3] dark:bg-[#141D19]">
                    <OptimizedImage
                      baseName="module-mqtt-broker"
                      alt="Envío continuo de lecturas ambientales en la plataforma"
                      className="w-full h-52 sm:h-60 object-cover transition-transform duration-500 hover:scale-[1.03]"
                    />
                  </div>
                </ScrollReveal>
              </div>
            </div>
          </section>

          {/* 4. SECCIÓN «CÓMO FUNCIONA SIMOA» */}
          <section id="funcionamiento" className="scroll-mt-24 py-16 sm:py-24 px-4 sm:px-6 lg:px-8 bg-[#F7F8F3] dark:bg-[#141D19]">
            <div className="max-w-7xl mx-auto space-y-12">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                <div className="max-w-2xl space-y-3">
                  <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#26332D] dark:text-[#EDF2E9] tracking-tight">
                    Cómo funciona SIMOA paso a paso
                  </h2>
                  <p className="text-base text-[#4F5D56] dark:text-[#B4C5B9] leading-relaxed">
                    Selecciona cada paso para conocer qué ocurre desde que se toma una lectura en el invernadero hasta que aparece en tu pantalla.
                  </p>
                </div>
                <span className="text-xs font-medium text-[#4F5D56] dark:text-[#B4C5B9]">
                  Haz clic en cualquier paso para ver el detalle
                </span>
              </div>

              {/* Recorrido interactivo conectado estructuralmente sin superposiciones */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-4">
                {PIPELINE_STAGES.map((stage, idx) => {
                  const Icon = stage.icon;
                  const isSelected = idx === activeFlowIndex;
                  const isPassed = idx <= activeFlowIndex;
                  const isConnectorFilled = idx < activeFlowIndex;
                  return (
                    <button
                      key={stage.id}
                      type="button"
                      onClick={() => setActiveFlowIndex(idx)}
                      className="text-left group cursor-pointer rounded-xl p-2 -m-2 transition-colors hover:bg-white/60 dark:hover:bg-[#1D2B23] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#164734]"
                    >
                      <div className="flex items-center gap-3 mb-3.5">
                        <span
                          className={`w-12 h-12 rounded-full shrink-0 flex items-center justify-center border-2 transition-colors duration-200 ${
                            isSelected
                              ? 'bg-[#164734] dark:bg-[#A8C58F] border-[#164734] dark:border-[#A8C58F] text-white dark:text-[#141D19]'
                              : isPassed
                              ? 'bg-[#EBF2E4] dark:bg-[#24372C] border-[#164734] dark:border-[#A8C58F] text-[#164734] dark:text-[#A8C58F]'
                              : 'bg-white dark:bg-[#1D2B23] border-[#D5DDD0] dark:border-[#35483C] dark:border-[#35483C] text-[#4F5D56] dark:text-[#B4C5B9] group-hover:border-[#738B59]'
                          }`}
                        >
                          <Icon className="size-5" aria-hidden="true" />
                        </span>
                        {idx < PIPELINE_STAGES.length - 1 && (
                          <span
                            aria-hidden="true"
                            className={`hidden lg:block flex-1 h-[2px] rounded-full transition-colors duration-300 ${
                              isConnectorFilled ? 'bg-[#164734]' : 'bg-[#D5DDD0]'
                            }`}
                          />
                        )}
                      </div>
                      <h3
                        className={`font-display text-base font-bold transition-colors ${
                          isSelected ? 'text-[#164734]' : 'text-[#26332D] dark:text-[#EDF2E9]'
                        }`}
                      >
                        {stage.title}
                      </h3>
                      <p className="text-xs text-[#4F5D56] dark:text-[#B4C5B9] mt-1 leading-relaxed">{stage.short}</p>
                    </button>
                  );
                })}
              </div>

              {/* Panel explicativo de la etapa seleccionada + distinción virtual vs físico */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-6 border-t border-[#D5DDD0] dark:border-[#35483C]">
                <div className="lg:col-span-7 space-y-2">
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-[#26332D] dark:text-[#EDF2E9]">
                    {activeStage.title}
                  </h3>
                  <p className="text-sm sm:text-base text-[#4F5D56] dark:text-[#B4C5B9] leading-relaxed">
                    {activeStage.detail}
                  </p>
                </div>

                <div className="lg:col-span-5 border-l-2 border-[#738B59] pl-5 space-y-2">
                  <p className="font-display text-sm font-bold text-[#164734]">
                    Equipos virtuales hoy · Equipos físicos mañana
                  </p>
                  <p className="text-xs sm:text-sm text-[#4F5D56] dark:text-[#B4C5B9] leading-relaxed">
                    Actualmente SIMOA funciona con equipos simulados que reproducen el comportamiento de un invernadero real para pruebas y demostraciones. Cuando se instalen equipos físicos en campo, se conectarán de la misma manera sin modificar el sistema.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* 5. DEMOSTRACIÓN INTERACTIVA SIN INICIAR SESIÓN */}
          <section id="demostracion" aria-labelledby="simoa-demo-title" className="scroll-mt-24 py-16 sm:py-24 px-4 sm:px-6 lg:px-8 bg-white dark:bg-[#1D2B23] border-y border-[#D5DDD0] dark:border-[#35483C] dark:border-[#35483C]">
            <div className="max-w-7xl mx-auto space-y-8">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                <div className="space-y-2 max-w-2xl">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#9F5328] dark:text-[#F0B896] bg-[#FDF4ED] dark:bg-[#2D221C] border border-[#EBD5C5] dark:border-[#5C4435] px-2.5 py-1 rounded-md">
                    Demostración simulada ilustrativa · Sin datos privados
                  </span>
                  <h2 id="simoa-demo-title" className="font-display text-3xl sm:text-4xl font-bold text-[#26332D] dark:text-[#EDF2E9] tracking-tight">
                    Explora cómo responde el monitoreo
                  </h2>
                  <p className="text-sm sm:text-base text-[#4F5D56] dark:text-[#B4C5B9]">
                    Selecciona una zona del invernadero y alterna entre operación estable y un ejemplo de aviso por temperatura elevada.
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setDemoAlertMode(false)}
                    className={`cursor-pointer rounded-lg px-3.5 py-2 text-xs font-semibold border transition-colors ${
                      !demoAlertMode
                        ? 'bg-[#164734] dark:bg-[#A8C58F] text-white dark:text-[#141D19] border-[#164734] dark:border-[#A8C58F]'
                        : 'bg-[#F7F8F3] dark:bg-[#141D19] text-[#26332D] dark:text-[#EDF2E9] border-[#D5DDD0] dark:border-[#35483C] hover:bg-[#EBF2E4]'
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
                        : 'bg-[#F7F8F3] dark:bg-[#141D19] text-[#26332D] dark:text-[#EDF2E9] border-[#D5DDD0] dark:border-[#35483C] hover:bg-[#FDF4ED] dark:bg-[#2D221C]'
                    }`}
                  >
                    Simular alerta térmica
                  </button>
                </div>
              </div>

              {/* Selector de las 4 zonas del invernadero */}
              <div className="flex flex-wrap gap-2 border-b border-[#E6EBE1] dark:border-[#35483C] pb-4" role="tablist" aria-label="Zonas de demostración">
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
                          ? 'bg-[#EBF2E4] dark:bg-[#24372C] text-[#164734] dark:text-[#A8C58F] border border-[#738B59] dark:border-[#A8C58F]'
                          : 'bg-[#F7F8F3] dark:bg-[#141D19] text-[#4F5D56] dark:text-[#B4C5B9] border border-transparent hover:text-[#26332D] dark:text-[#EDF2E9]'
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
                    <div className="rounded-xl border border-[#EBD5C5] dark:border-[#5C4435] bg-[#FDF4ED] dark:bg-[#2D221C]/50 dark:bg-[#24372C] p-4">
                      <div className="flex items-center justify-between text-xs font-semibold text-[#9F5328] dark:text-[#F0B896]">
                        <span>Temperatura</span>
                        <Thermometer className="size-4 text-[#CB8054]" aria-hidden="true" />
                      </div>
                      <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[var(--text-heading)]">
                        {currentTemp.toFixed(1)} <span className="text-base font-semibold text-[#9F5328] dark:text-[#FDBA74]">°C</span>
                      </p>
                      <p className="mt-1 text-[11px] text-[#4F5D56] dark:text-[#B4C5B9]">Ideal: {activeDemoZone.rangeTemp}</p>
                    </div>

                    <div className="rounded-xl border border-[#C8DDE3] dark:border-[#35525C] bg-[#EDF5F7]/60 dark:bg-[#24372C] p-4">
                      <div className="flex items-center justify-between text-xs font-semibold text-[#2D6070] dark:text-[#7CC4D9]">
                        <span>Humedad</span>
                        <Droplets className="size-4 text-[#43869A]" aria-hidden="true" />
                      </div>
                      <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#26332D] dark:text-[#EDF2E9]">
                        {currentHum.toFixed(1)} <span className="text-base font-semibold text-[#43869A]">%</span>
                      </p>
                      <p className="mt-1 text-[11px] text-[#4F5D56] dark:text-[#B4C5B9]">Ideal: {activeDemoZone.rangeHum}</p>
                    </div>
                  </div>

                  {demoAlertMode ? (
                    <div role="status" className="rounded-xl border border-[#EBD5C5] dark:border-[#5C4435] bg-[#FDF4ED] dark:bg-[#2D221C] p-4 space-y-1.5">
                      <div className="flex items-center gap-2 text-xs font-bold text-[#9F5328] dark:text-[#F0B896]">
                        <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
                        <span>Ejemplo de alerta ambiental · {activeDemoZone.name}</span>
                      </div>
                      <p className="text-xs text-[#26332D] dark:text-[#EDF2E9] leading-relaxed">
                        Temperatura de <strong>{currentTemp.toFixed(1)} °C</strong> supera el rango esperado ({activeDemoZone.rangeTemp}). Se recomienda verificar ventilación o sombreado.
                      </p>
                    </div>
                  ) : (
                    <div role="status" className="rounded-xl border border-[#C7D9B7] dark:border-[#35483C] bg-[#EBF2E4]/70 dark:bg-[#24372C] p-4 space-y-1.5">
                      <div className="flex items-center gap-2 text-xs font-bold text-[#164734]">
                        <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
                        <span>Condición estable · {activeDemoZone.stage}</span>
                      </div>
                      <p className="text-xs text-[#4F5D56] dark:text-[#B4C5B9] leading-relaxed">
                        Las variables simuladas permanecen dentro del rango definido para {activeDemoZone.name}.
                      </p>
                    </div>
                  )}
                </div>

                {/* Gráfica interactiva SVG */}
                <div className="lg:col-span-8 rounded-xl border border-[#D5DDD0] dark:border-[#35483C] bg-[#F7F8F3] dark:bg-[#141D19] p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-display font-bold text-[#26332D] dark:text-[#EDF2E9]">
                      Tendencia ilustrativa · {activeDemoZone.name}
                    </span>
                    <div className="flex items-center gap-4 text-[11px] font-semibold">
                      <span className="inline-flex items-center gap-1.5 text-[#9F5328] dark:text-[#F0B896]">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#CB8054]" /> Temperatura (°C)
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-[#2D6070] dark:text-[#7CC4D9]">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#43869A]" /> Humedad (%)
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

                    <div className="mt-2 min-h-[24px] flex items-center justify-between text-xs text-[#4F5D56] dark:text-[#B4C5B9] border-t border-[#E6EBE1] dark:border-[#35483C] pt-2">
                      {hoveredPointIdx !== null ? (
                        <span className="font-medium text-[#26332D] dark:text-[#EDF2E9]">
                          Hora {activeSeries[hoveredPointIdx].time} ·{' '}
                          <strong className="text-[#9F5328] dark:text-[#F0B896]">{activeSeries[hoveredPointIdx].temp.toFixed(1)} °C</strong> ·{' '}
                          <strong className="text-[#2D6070] dark:text-[#7CC4D9]">{activeSeries[hoveredPointIdx].hum.toFixed(1)} %</strong>
                        </span>
                      ) : (
                        <span>Pasa el cursor sobre los puntos de la gráfica para consultar cada lectura simulada.</span>
                      )}
                      <span className="text-[11px] text-[var(--text-muted)]">Simulación ilustrativa</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 6. BENEFICIOS CLAVE (DISEÑO EDITORIAL ABIERTO EN LENGUAJE SENCILLO) */}
          <section id="tecnologias" className="scroll-mt-24 py-16 sm:py-20 px-4 sm:px-6 lg:px-8 bg-[#F7F8F3] dark:bg-[#141D19]">
            <div className="max-w-7xl mx-auto space-y-10">
              <div className="max-w-2xl space-y-2">
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#26332D] dark:text-[#EDF2E9] tracking-tight">
                  Pensado para el trabajo diario en invernaderos
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 border-t border-[#D5DDD0] dark:border-[#35483C] pt-8">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-[#164734] font-display font-bold text-base">
                    <Radio className="size-4 text-[#738B59] dark:text-[#A8C58F]" aria-hidden="true" />
                    <span>Información actualizada</span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#4F5D56] dark:text-[#B4C5B9] leading-relaxed">
                    Consulta los cambios de temperatura y humedad al instante sin recargar la pantalla.
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-[#164734] font-display font-bold text-base">
                    <Database className="size-4 text-[#43869A]" aria-hidden="true" />
                    <span>Historial resguardado</span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#4F5D56] dark:text-[#B4C5B9] leading-relaxed">
                    Cada lectura queda guardada para comparar temporadas y generar reportes cuando los necesites.
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-[#164734] font-display font-bold text-base">
                    <BrainCircuit className="size-4 text-[#CB8054]" aria-hidden="true" />
                    <span>Detección temprana</span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#4F5D56] dark:text-[#B4C5B9] leading-relaxed">
                    Identifica variaciones fuera de lo normal con explicaciones claras para actuar a tiempo.
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-[#164734] font-display font-bold text-base">
                    <Activity className="size-4 text-[#164734]" aria-hidden="true" />
                    <span>Acceso por perfil</span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#4F5D56] dark:text-[#B4C5B9] leading-relaxed">
                    Cada integrante del equipo accede de forma segura a las herramientas que corresponden a su labor.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* 7. CONTACTO */}
          <section id="contacto" aria-labelledby="simoa-contact-title" className="scroll-mt-24 px-4 pb-16 sm:px-6 lg:px-8">
            <div className="mx-auto grid max-w-7xl overflow-hidden rounded-2xl border border-[#D5DDD0] dark:border-[#35483C] dark:border-[#35483C] bg-white dark:bg-[#1D2B23] md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
              <div className="bg-[#164734] dark:bg-[#24372C] px-6 py-8 text-[#F7F8F3] sm:px-10 sm:py-10">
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
                <h3 id="simoa-contact-form-title" className="font-display text-2xl font-bold tracking-tight text-[#26332D] dark:text-[#EDF2E9]">
                  Asesoría o información del proyecto
                </h3>
                <p id="simoa-contact-preview" className="mt-2 text-sm leading-relaxed text-[#4F5D56] dark:text-[#B4C5B9]">
                  Formulario de demostración local. Los datos ingresados permanecen en esta página.
                </p>

                <form
                  aria-labelledby="simoa-contact-form-title"
                  aria-describedby="simoa-contact-preview"
                  onSubmit={handleContactSubmit}
                  onChange={() => setContactSubmitted(false)}
                  className="mt-6 grid gap-4 text-sm"
                >
                  <label className="grid gap-1.5 font-semibold text-[#26332D] dark:text-[#EDF2E9]">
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
                    <label className="grid min-w-0 gap-1.5 font-semibold text-[#26332D] dark:text-[#EDF2E9]">
                      Nombre o institución
                      <input name="name" type="text" autoComplete="section-contact name" required className={contactFieldClass} />
                    </label>
                    <label className="grid min-w-0 gap-1.5 font-semibold text-[#26332D] dark:text-[#EDF2E9]">
                      Correo electrónico
                      <input name="email" type="email" autoComplete="section-contact email" required className={contactFieldClass} />
                    </label>
                  </div>

                  <label className="grid gap-1.5 font-semibold text-[#26332D] dark:text-[#EDF2E9]">
                    Detalles del espacio
                    <textarea
                      name="details"
                      rows={4}
                      required
                      aria-describedby="simoa-contact-details-hint"
                      className={contactFieldClass + ' resize-y'}
                    />
                    <span id="simoa-contact-details-hint" className="font-normal text-[#4F5D56] dark:text-[#B4C5B9]">
                      Describe el espacio de cultivo y las variables que necesitas supervisar.
                    </span>
                  </label>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="submit"
                      className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#164734] dark:bg-[#A8C58F] px-5 py-3 font-bold text-white dark:text-[#141D19] transition-colors hover:bg-[#1F5B44] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#164734]"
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
          className="fixed right-4 bottom-4 z-50 grid size-11 place-items-center rounded-full border border-[#164734] bg-[#A8C58F] text-[#164734] shadow-md transition-colors hover:bg-[#F7F8F3] dark:bg-[#141D19] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#164734] sm:right-6 sm:bottom-6"
        >
          <ArrowUp className="size-5" aria-hidden="true" />
        </a>
      )}

      {/* FOOTER PROFESIONAL */}
      <footer className="relative z-10 py-12 bg-[#164734] dark:bg-[#0F1713] border-t border-[#738B59]/40 dark:border-[#35483C] text-[13px] text-[#EBF2E4]">
        <div className="max-w-7xl mx-auto px-6 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="space-y-3">
              <div className="inline-block py-1">
                <SimoaLogo
                  forceDarkBackground
                  className="w-[160px] h-auto object-contain"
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
                Qué ofrece SIMOA
              </span>
              <ul className="space-y-1.5 text-[#EBF2E4]/90 font-medium">
                <li>Monitoreo continuo por zona</li>
                <li>Avisos ante cambios fuera de rango</li>
                <li>Historial y reportes ambientales</li>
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

          <div className="pt-6 border-t border-white/20 flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] text-[var(--text-on-photo-muted)] font-medium">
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
