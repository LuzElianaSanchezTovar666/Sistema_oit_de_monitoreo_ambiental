import React, { useState, useEffect } from 'react';
import {
  Activity,
  Cpu,
  Thermometer,
  AlertTriangle,
  BrainCircuit,
  FileSpreadsheet,
  Server,
  Layers,
  ArrowRight,
  Send,
  LineChart,
  ArrowUp,
  ShieldCheck,
  MapPin,
  Clock,
  Menu,
  X,
} from 'lucide-react';
import { ScrollReveal } from '../../hooks/useScrollAnimation';
import { HeroSkeleton, CardGridSkeleton, FlowSequenceSkeleton, SkeletonBox } from '../common/SkeletonLoader';
import { OptimizedImage } from '../common/OptimizedImage';

const contactFieldClass = 'w-full min-w-0 rounded-xl border border-garden-edge bg-garden-paper px-3 py-2.5 text-sm font-normal text-garden-deep focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-forest';

interface EnvironmentalLandingPageProps {
  onEnterSystem: (initialTab?: string) => void;
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
  skeletonMode?: boolean;
  onToggleSkeletonMode?: () => void;
  onOpenPerformanceMonitor?: () => void;
}

export const EnvironmentalLandingPage: React.FC<EnvironmentalLandingPageProps> = ({
  onEnterSystem,
  skeletonMode = false,
  onToggleSkeletonMode = () => {},
}) => {
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [activeSection, setActiveSection] = useState<'inicio' | 'acerca' | 'funcionalidades' | 'tecnologias'>('inicio');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks: ReadonlyArray<{ id: 'inicio' | 'acerca' | 'funcionalidades' | 'tecnologias'; label: string }> = [
    { id: 'inicio', label: 'Inicio' },
    { id: 'acerca', label: 'Nosotros' },
    { id: 'funcionalidades', label: 'Funcionalidades' },
    { id: 'tecnologias', label: 'Tecnología' },
  ];

  const handleSectionNavigate = (
    event: React.MouseEvent<HTMLAnchorElement>,
    sectionId: string,
    navId?: 'inicio' | 'acerca' | 'funcionalidades' | 'tecnologias',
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
    const sectionOrder: Array<'inicio' | 'acerca' | 'funcionalidades' | 'tecnologias'> = [
      'inicio',
      'acerca',
      'funcionalidades',
      'tecnologias',
    ];
    const handleScroll = () => {
      setShowBackToTop(window.scrollY >= 320);
      if (window.scrollY < 140) {
        setActiveSection('inicio');
        return;
      }
      let current: 'inicio' | 'acerca' | 'funcionalidades' | 'tecnologias' = 'inicio';
      for (const id of sectionOrder) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= 140) {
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

  // Tarjetas de telemetría de la sección Acerca del Sistema
  const aboutCapabilities = [
    {
      icon: <Thermometer className="w-5 h-5" />,
      metric: '±0.2 °C',
      title: 'Temperatura y humedad',
      desc: 'Lecturas continuas con sensores calibrados.',
    },
    {
      icon: <Cpu className="w-5 h-5" />,
      metric: 'ESP32',
      title: 'Dispositivos IoT',
      desc: 'Consulta si tus dispositivos están conectados.',
    },
    {
      icon: <LineChart className="w-5 h-5" />,
      metric: '100%',
      title: 'Historial de lecturas',
      desc: 'Consulta los registros guardados.',
    },
    {
      icon: <Activity className="w-5 h-5" />,
      metric: '1 Hz',
      title: 'Gráficas en vivo',
      desc: 'Sigue los cambios de temperatura y humedad.',
    },
    {
      icon: <AlertTriangle className="w-5 h-5" />,
      metric: '5 min',
      title: 'Alertas sin duplicados',
      desc: 'Recibe un aviso si una lectura sale del rango.',
    },
    {
      icon: <BrainCircuit className="w-5 h-5" />,
      metric: '<200 ms',
      title: 'Detección con IA',
      desc: 'Identifica lecturas fuera de lo habitual.',
    },
  ];

  // 6 Main Modules with Next-Gen AVIF/WebP Imagery & Lazy Loading
  const functionalModules: Array<{
    tag: string;
    icon: React.ReactNode;
    title: string;
    desc: string;
    highlight: string;
    metricValue: string;
    metricTone: string;
    imageBase: 'module-esp32-node' | 'module-sensors-dht22' | 'module-mqtt-broker' | 'module-ai-anomaly' | 'module-greenhouse-zones' | 'module-greenhouse-climate';
    imageAlt: string;
  }> = [
    {
      tag: 'Equipos',
      icon: <Cpu className="w-5 h-5 text-[#0D3B1E]" />,
      title: 'Dispositivos de Monitoreo',
      desc: 'Registra y supervisa los dispositivos instalados en cada zona del invernadero para saber en todo momento cuáles están conectados o desconectados.',
      highlight: 'Control de conexión en vivo',
      metricValue: 'Activo',
      metricTone: 'text-[#15803D]',
      imageBase: 'module-esp32-node',
      imageAlt: 'Dispositivo electrónico de monitoreo ambiental para invernadero',
    },
    {
      tag: 'Medición',
      icon: <Thermometer className="w-5 h-5 text-[#15803D]" />,
      title: 'Sensores Ambientales',
      desc: 'Configura los sensores de temperatura y humedad de tus cultivos y define los límites permitidos para mantener un ambiente estable.',
      highlight: 'Temperatura y Humedad',
      metricValue: '23.8°',
      metricTone: 'text-[#15803D]',
      imageBase: 'module-sensors-dht22',
      imageAlt: 'Indicador visual de temperatura y humedad relativa para invernaderos',
    },
    {
      tag: 'Lecturas en Vivo',
      icon: <Activity className="w-5 h-5 text-[#0D3B1E]" />,
      title: 'Monitoreo e Historial',
      desc: 'Consulta las lecturas de los sensores en tiempo real y revisa cómo han variado la temperatura y humedad a lo largo del día.',
      highlight: 'Actualización automática',
      metricValue: '68%RH',
      metricTone: 'text-[#0D3B1E]',
      imageBase: 'module-mqtt-broker',
      imageAlt: 'Representación visual del envío continuo de lecturas ambientales',
    },
    {
      tag: 'Prevención',
      icon: <AlertTriangle className="w-5 h-5 text-[#DC2626]" />,
      title: 'Alertas y Avisos',
      desc: 'Recibe alertas inmediatas cuando la temperatura o humedad salga de los límites permitidos y registra quién atendió cada novedad.',
      highlight: 'Aviso claro sin repeticiones',
      metricValue: 'Alerta',
      metricTone: 'text-[#DC2626]',
      imageBase: 'module-greenhouse-climate',
      imageAlt: 'Sensor ambiental instalado en un invernadero con control de ventilación y humedad',
    },
    {
      tag: 'Apoyo Inteligente',
      icon: <BrainCircuit className="w-5 h-5 text-[#15803D]" />,
      title: 'Análisis Inteligente',
      desc: 'Analiza automáticamente el comportamiento del invernadero para detectar cambios fuera de lo normal antes de que afecten tus cultivos.',
      highlight: 'Detección temprana',
      metricValue: 'IA',
      metricTone: 'text-[#15803D]',
      imageBase: 'module-ai-anomaly',
      imageAlt: 'Panel de análisis inteligente para identificar cambios fuera de lo normal',
    },
    {
      tag: 'Seguimiento',
      icon: <FileSpreadsheet className="w-5 h-5 text-[#0D3B1E]" />,
      title: 'Historial y Reportes',
      desc: 'Revisa promedios, valores mínimos y máximos de cada zona de cultivo y descarga reportes listos para compartir en PDF, Excel o CSV.',
      highlight: 'Descarga PDF, Excel y CSV',
      metricValue: '100%',
      metricTone: 'text-[#0D3B1E]',
      imageBase: 'module-greenhouse-zones',
      imageAlt: 'Interior de un invernadero moderno con cultivos hidropónicos y bandejas de semilleros',
    },
  ];

  // 4 Core Technologies
  const techStack = [
    {
      name: 'Inteligencia artificial',
      category: 'Análisis inteligente',
      desc: 'Analiza las mediciones e identifica cambios poco habituales en el ambiente.',
      badge: 'Detección temprana',
    },
    {
      name: 'Comunicación en tiempo real',
      category: 'Conexión continua',
      desc: 'Permite recibir la información de los sensores automáticamente.',
      badge: 'Actualización en vivo',
    },
    {
      name: 'Procesamiento automático',
      category: 'Organización de datos',
      desc: 'Organiza y prepara la información para que puedas consultarla fácilmente.',
      badge: 'Historial y reportes',
    },
    {
      name: 'Sensores ambientales',
      category: 'Medición en cultivo',
      desc: 'Registran la temperatura y humedad de las zonas de cultivo.',
      badge: 'Temperatura y humedad',
    },
  ];

  // 6 Pipeline Steps (Funcionamiento)
  const pipelineSteps = [
    {
      step: '01',
      title: 'Sensores ambientales',
      desc: 'Registran la temperatura y humedad en cada zona del invernadero.',
      icon: <Thermometer className="w-4 h-4" />,
    },
    {
      step: '02',
      title: 'Dispositivo de envío',
      desc: 'Prepara las lecturas del sensor para enviarlas a la plataforma.',
      icon: <Cpu className="w-4 h-4" />,
    },
    {
      step: '03',
      title: 'Servicio de comunicación',
      desc: 'Transporta cada lectura de forma ordenada y segura.',
      icon: <Server className="w-4 h-4" />,
    },
    {
      step: '04',
      title: 'Revisión de datos',
      desc: 'Verifica que la lectura sea válida y separa los registros rechazados.',
      icon: <Layers className="w-4 h-4" />,
    },
    {
      step: '05',
      title: 'Análisis inteligente',
      desc: 'Guarda el historial y detecta cambios fuera de lo normal.',
      icon: <BrainCircuit className="w-4 h-4" />,
    },
    {
      step: '06',
      title: 'Panel en vivo',
      desc: 'Muestra los indicadores, gráficos y alertas al instante.',
      icon: <Activity className="w-4 h-4" />,
    },
  ];

  return (
    <div id="inicio" tabIndex={-1} className="relative min-h-screen bg-garden-paper text-garden-deep selection:bg-garden-leaf selection:text-garden-deep overflow-x-clip">
      {/* BARRA DE NAVEGACIÓN PRINCIPAL UNIFICADA Y PROFESIONAL */}
      <header className="sticky top-0 z-50 border-b border-garden-border bg-garden-paper/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-3 sm:gap-6">
          {/* Logo Oficial SIMOA (extremo izquierdo) */}
          <a
            href="#inicio"
            onClick={(e) => handleSectionNavigate(e, 'inicio', 'inicio')}
            className="flex items-center shrink-0 rounded-lg py-1 group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-forest"
          >
            <img
              src="/assets/images/simoa-logo.webp"
              alt="SIMOA - Sistema Inteligente de Monitoreo Ambiental"
              className="w-[155px] sm:w-[180px] lg:w-[204px] h-auto object-contain transition-transform duration-200 group-hover:scale-[1.02]"
            />
          </a>

          {/* Menú horizontal central (escritorio) */}
          <nav aria-label="Navegación de secciones" className="hidden lg:flex flex-1 items-center justify-center gap-1.5 xl:gap-2">
            {navLinks.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => handleSectionNavigate(e, item.id, item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`whitespace-nowrap rounded-xl border px-3.5 py-2 text-sm font-semibold transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-forest ${
                    isActive
                      ? 'border-garden-border bg-garden-mint text-brand-forest shadow-xs'
                      : 'border-transparent text-garden-deep/80 hover:border-garden-border/60 hover:bg-garden-mint/60 hover:text-brand-forest'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Acciones principales (extremo derecho) + Menú móvil */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <a
              href="#contacto"
              onClick={(e) => handleSectionNavigate(e, 'contacto')}
              className="hidden sm:inline-flex items-center justify-center rounded-xl border border-garden-edge bg-garden-leaf px-4 py-2 text-sm font-bold text-garden-deep transition-colors duration-200 hover:bg-garden-mint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-forest sm:px-5 sm:py-2.5"
            >
              Contacto
            </a>
            <button
              type="button"
              onClick={() => onEnterSystem('dashboard')}
              className="flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl border border-brand-forest bg-brand-forest px-3 py-2 text-xs font-semibold text-white transition-colors duration-200 hover:bg-canopy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-forest sm:px-5 sm:py-2.5 sm:text-sm"
            >
              Ingresar al Sistema
              <ArrowRight className="hidden size-4 text-garden-leaf sm:block" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="simoa-mobile-nav"
              aria-label={mobileMenuOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
              className="inline-flex lg:hidden items-center justify-center rounded-xl border border-garden-border bg-garden-paper p-2 text-garden-deep transition-colors hover:bg-garden-mint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-forest"
            >
              {mobileMenuOpen ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {/* Menú desplegable móvil */}
        {mobileMenuOpen && (
          <nav
            id="simoa-mobile-nav"
            aria-label="Navegación móvil"
            className="lg:hidden border-t border-garden-border bg-garden-paper/98 px-4 py-3 shadow-md"
          >
            <div className="flex flex-col gap-1.5">
              {navLinks.map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    onClick={(e) => handleSectionNavigate(e, item.id, item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                      isActive
                        ? 'border-garden-border bg-garden-mint text-brand-forest'
                        : 'border-transparent text-garden-deep/85 hover:bg-garden-mint/60 hover:text-brand-forest'
                    }`}
                  >
                    {item.label}
                  </a>
                );
              })}
              <a
                href="#contacto"
                onClick={(e) => handleSectionNavigate(e, 'contacto')}
                className="sm:hidden mt-1 inline-flex items-center justify-center rounded-xl border border-garden-edge bg-garden-leaf px-4 py-2.5 text-sm font-bold text-garden-deep transition-colors hover:bg-garden-mint"
              >
                Contacto
              </a>
            </div>
          </nav>
        )}
      </header>

      {/* SKELETON MODE PREVIEW */}
      {skeletonMode ? (
        <div className="max-w-7xl mx-auto px-6 py-12 space-y-16">
          <div className="flex items-center justify-between p-4 bg-[#FFFFFF] rounded-[28px] text-xs">
            <span className="font-semibold text-[#15803D] font-mono">
              [Modo Skeleton Loading Activo en Toda la Web]
            </span>
            <button
              onClick={onToggleSkeletonMode}
              className="apple-blue-pill px-4 py-1.5 font-semibold text-xs"
            >
              Ver Contenido Real
            </button>
          </div>
          <HeroSkeleton />
          <div className="space-y-4">
            <SkeletonBox className="h-6 w-52" />
            <SkeletonBox className="h-4 w-96" />
            <CardGridSkeleton count={6} />
          </div>
          <div className="space-y-4">
            <SkeletonBox className="h-6 w-60" />
            <FlowSequenceSkeleton />
          </div>
        </div>
      ) : (
        <main className="relative z-10 space-y-8 sm:space-y-14">
          <section aria-labelledby="simoa-hero-title">
            <div className="relative flex min-h-[560px] flex-col overflow-hidden bg-garden-deep text-white sm:min-h-[630px] lg:min-h-[650px]">
              <img
                src="/assets/images/simoa-greenhouse.webp"
                alt="Sensor ambiental entre las plantas de un invernadero"
                width={1720}
                height={717}
                fetchPriority="high"
                className="simoa-garden-hero-image absolute inset-0 size-full object-cover"
              />
              <div className="simoa-garden-hero-shade absolute inset-0" aria-hidden="true" />

              <div className="relative flex w-full flex-1 flex-col justify-between gap-10 px-5 pt-10 sm:px-10 sm:pt-14 lg:px-[6vw] lg:pt-16">
                <div className="max-w-[54rem]">
                  <span className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#A8C58F] backdrop-blur-xs">
                    Plataforma AgroTech IoT · Invernaderos
                  </span>
                  <h1 id="simoa-hero-title" className="mt-4 font-display text-[clamp(2.75rem,6.5vw,5.25rem)] font-bold leading-[1.02] tracking-[-0.03em] text-white">
                    Monitoreo ambiental inteligente.
                  </h1>
                  <p className="mt-5 max-w-xl text-base leading-relaxed text-[#EBF2E4] sm:text-lg">
                    Supervisa temperatura, humedad y anomalías microclimáticas en cada zona de cultivo desde una sola consola en tiempo real.
                  </p>
                  <div className="mt-7 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onEnterSystem('dashboard')}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#A8C58F] px-5 py-3 text-sm font-bold text-[#164734] transition-colors duration-200 hover:bg-[#F7F8F3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    >
                      Ingresar a la Consola
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </button>
                    <a
                      href="#funcionalidades"
                      onClick={(e) => handleSectionNavigate(e, 'funcionalidades', 'funcionalidades')}
                      className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur-xs transition-colors duration-200 hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    >
                      Explorar Funcionalidades
                    </a>
                  </div>
                </div>

                <ul className="grid gap-4 border-t border-white/25 py-6 text-sm font-semibold text-[#EBF2E4] sm:grid-cols-3 sm:gap-6 sm:py-7">
                  <li className="flex items-center gap-2.5"><Thermometer className="size-5 text-[#CB8054]" aria-hidden="true" /> Temperatura y humedad en vivo</li>
                  <li className="flex items-center gap-2.5"><LineChart className="size-5 text-[#43869A]" aria-hidden="true" /> Historial de lecturas</li>
                  <li className="flex items-center gap-2.5"><AlertTriangle className="size-5 text-[#A8C58F]" aria-hidden="true" /> Alertas fuera de rango</li>
                </ul>
              </div>
            </div>
          </section>

          <section id="acerca" aria-labelledby="simoa-about-title" className="scroll-mt-24 px-4 sm:px-6">
            <div className="mx-auto grid max-w-7xl gap-8 py-10 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-12 lg:px-6 lg:py-14">
              <ScrollReveal animation="slide-up" className="space-y-6">
                <div className="space-y-3">
                  <span className="inline-block rounded-full border border-garden-border bg-garden-mint px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-brand-forest">
                    Dónde se usa SIMOA
                  </span>
                  <h2 id="simoa-about-title" className="max-w-[22ch] text-[clamp(1.8rem,4.2vw,3.35rem)] font-bold leading-[1.08] tracking-tight text-garden-deep">
                    Conoce las condiciones de cada espacio.
                  </h2>
                  <p className="max-w-prose text-base leading-relaxed text-slate">
                    SIMOA reúne en un solo lugar las lecturas de tus invernaderos y sus zonas internas de cultivo. Así puedes consultar el historial y atender a tiempo los cambios de temperatura y humedad.
                  </p>
                </div>

                <ul className="landing-card-grid grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:gap-4">
                  {aboutCapabilities.map((item) => (
                    <li key={item.title}>
                      <div className="landing-card flex h-full flex-col gap-2 rounded-2xl border px-4 py-3.5 shadow-sm lg:px-5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="landing-card-accent font-display text-2xl font-bold tabular-nums">{item.metric}</span>
                          <span className="landing-card-chip grid size-8 shrink-0 place-items-center rounded-lg border" aria-hidden="true">
                            {item.icon}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold leading-snug sm:text-base">{item.title}</h3>
                        <p className="landing-card-description text-sm leading-snug">{item.desc}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </ScrollReveal>

              <div className="grid gap-4 md:auto-rows-fr">
                <figure className="flex flex-col overflow-hidden rounded-2xl border border-garden-border bg-garden-mint shadow-sm">
                  <div className="relative min-h-44 flex-1 sm:min-h-52">
                    <OptimizedImage
                      baseName="module-greenhouse-zones"
                      alt="Interior de un invernadero agrícola con cultivos hidropónicos y semilleros"
                      className="absolute inset-0 size-full object-cover"
                    />
                    <span className="absolute left-3 top-3 rounded-full bg-garden-mint px-3 py-1 text-xs font-bold text-garden-deep">
                      Monitoreo continuo 24/7
                    </span>
                  </div>
                  <figcaption className="space-y-1 px-5 py-4">
                    <h3 className="text-base font-bold leading-snug text-garden-deep">Invernaderos y zonas de cultivo</h3>
                    <p className="text-sm leading-relaxed text-slate">Consulta las lecturas y su historial para cuidar cada etapa y variedad de cultivo.</p>
                  </figcaption>
                </figure>

                <figure className="flex flex-col overflow-hidden rounded-2xl border border-garden-border bg-garden-mint shadow-sm">
                  <div className="relative min-h-44 flex-1 sm:min-h-52">
                    <OptimizedImage
                      baseName="module-greenhouse-climate"
                      alt="Sensor ambiental instalado en un invernadero con control de ventilación y humedad"
                      className="absolute inset-0 size-full object-cover"
                    />
                    <span className="absolute left-3 top-3 rounded-full bg-brand-forest px-3 py-1 text-xs font-bold text-white">
                      Alertas automáticas
                    </span>
                  </div>
                  <figcaption className="space-y-1 px-5 py-4">
                    <h3 className="text-base font-bold leading-snug text-garden-deep">Detección de cambios fuera de rango</h3>
                    <p className="text-sm leading-relaxed text-slate">Recibe un aviso y consulta el diagnóstico de IA para entender qué pasó.</p>
                  </figcaption>
                </figure>
              </div>
            </div>
          </section>

          {/* 5. FEATURE MEDIA CARDS */}
          <section id="funcionalidades" className="scroll-mt-24 bg-garden-deep px-4 py-16 sm:px-6 sm:py-24">
            <div className="max-w-7xl mx-auto space-y-10">
              <ScrollReveal animation="slide-up" className="max-w-3xl space-y-3">
                <span className="text-[13px] font-bold uppercase tracking-wider text-[#15803D] bg-[#e8f5e9] border border-[#86efac] px-3.5 py-1 rounded-full inline-block">
                  Soluciones de Monitoreo Integral
                </span>
                <h2 className="text-[28px] sm:text-[40px] font-bold text-white tracking-tight leading-tight">
                  Seis módulos. Un ecosistema continuo.
                </h2>
                <p className="text-[16px] text-garden-mint leading-relaxed">
                  Arquitectura completa para supervisar cada punto de tu operación ambiental desde la captura en campo hasta el análisis predictivo.
                </p>
              </ScrollReveal>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-[24px]">
                {functionalModules.map((mod, idx) => (
                  <ScrollReveal
                    key={idx}
                    animation="slide-up"
                    delay={idx * 70}
                    lazy
                    skeleton={<SkeletonBox className="h-80" rounded="rounded-[28px]" />}
                  >
                    <div className="bg-[#FFFFFF] border border-[#0d1310]/15 shadow-[0_8px_30px_rgba(13,19,16,0.06)] hover:shadow-[0_16px_40px_rgba(13,19,16,0.12)] hover:border-[#15803D]/50 rounded-[28px] overflow-hidden flex flex-col justify-between h-full transition-all">
                      {/* Media Header */}
                      <div className="relative h-44 w-full bg-garden-deep overflow-hidden">
                        <OptimizedImage
                          baseName={mod.imageBase}
                          alt={mod.imageAlt}
                          priority={false}
                          className="w-full h-full object-cover opacity-90"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-garden-deep/70 via-transparent to-transparent" />
                        <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
                          <span className="text-[12px] font-bold px-3 py-1 rounded-full bg-garden-deep text-[#86efac] border border-[#166534] shadow-xs">
                            {mod.tag}
                          </span>
                          <span className="text-[12px] font-bold px-3 py-1 rounded-full bg-[#15803D] text-white shadow-xs">
                            {mod.highlight}
                          </span>
                        </div>
                      </div>

                      <div className="p-6 space-y-4 flex-1 flex flex-col justify-between bg-[#FFFFFF]">
                        <div className="space-y-3">
                          {/* Cápsula de Indicador de Alto Contraste Negro */}
                          <div className="bg-garden-deep text-white rounded-[22px] p-4 border border-[#1f2922] shadow-sm flex items-center justify-between">
                            <div className="space-y-0.5">
                              <span className="text-[11px] font-bold text-[#86efac] block uppercase tracking-wider">
                                Indicador Operativo
                              </span>
                              <span
                                className={`text-[28px] font-bold ${
                                  mod.metricTone === 'text-[#DC2626]' ? 'text-[#f87171]' : 'text-[#4ade80]'
                                } tabular-nums font-display`}
                              >
                                {mod.metricValue}
                              </span>
                            </div>
                            <div className="w-11 h-11 rounded-full bg-brand-forest border border-garden-leaf/30 flex items-center justify-center text-[#4ade80] shadow-xs">
                              {mod.icon}
                            </div>
                          </div>

                          <h3 className="text-[20px] font-bold text-[#0d1310] pt-1">
                            {mod.title}
                          </h3>

                          <p className="text-[14px] leading-relaxed text-[#1e293b]">
                            {mod.desc}
                          </p>
                        </div>

                        <div className="pt-3 border-t border-[#0d1310]/12 flex items-center justify-between">
                          <span className="text-[12px] font-bold text-[#15803D] bg-[#e8f5e9] border border-[#86efac]/70 px-2.5 py-0.5 rounded-full">
                            ● En tiempo real
                          </span>
                        </div>
                      </div>
                    </div>
                  </ScrollReveal>
                ))}
              </div>
            </div>
          </section>

          {/* 6. SECCIÓN DE TECNOLOGÍAS */}
          <section id="tecnologias" className="scroll-mt-24 px-4 sm:px-6">
            <div className="max-w-7xl mx-auto bg-[#FFFFFF] border border-[#0d1310]/15 shadow-sm rounded-[28px] p-6 sm:p-12 lg:p-16 space-y-10">
              <ScrollReveal animation="slide-up" className="max-w-3xl space-y-4">
                <span className="text-[13px] font-bold uppercase tracking-wider text-brand-forest bg-cream-paper border border-sage-mist/45 px-3.5 py-1 rounded-full inline-block">
                  Tecnologías y comunicación
                </span>
                <h2 className="text-[28px] sm:text-[36px] font-bold text-[#0d1310] tracking-tight leading-tight">
                  Tecnología al servicio de tus cultivos.
                </h2>
                <p className="text-[16px] text-[#1e293b] leading-relaxed max-w-3xl">
                  Estas tecnologías permiten recibir, procesar y guardar las lecturas de los sensores antes de mostrarlas en el panel.
                </p>
              </ScrollReveal>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-[20px] landing-card-grid">
                {techStack.map((tech, idx) => (
                  <ScrollReveal
                    key={idx}
                    animation="slide-up"
                    delay={idx * 80}
                    lazy
                    skeleton={<SkeletonBox className="h-56" rounded="rounded-[28px]" />}
                  >
                    <div className="landing-card border shadow-sm rounded-[24px] p-6 flex flex-col justify-between h-full space-y-4 transition-all">
                      <div className="space-y-2">
                        <span className="landing-card-accent text-[12px] font-bold uppercase tracking-wider">
                          {tech.category}
                        </span>
                        <h3 className="text-[20px] font-bold">
                          {tech.name}
                        </h3>
                        <p className="text-[14px] leading-relaxed landing-card-description">
                          {tech.desc}
                        </p>
                      </div>
                      <div className="landing-card-divider pt-3 border-t">
                        <span className="landing-card-chip text-[12px] font-mono font-semibold border px-3 py-1 rounded-full inline-block">
                          {tech.badge}
                        </span>
                      </div>
                    </div>
                  </ScrollReveal>
                ))}
              </div>
            </div>
          </section>

          {/* 7. SECCIÓN DE FUNCIONAMIENTO */}
          <section id="funcionamiento" className="scroll-mt-24 px-4 sm:px-6">
            <div className="max-w-7xl mx-auto bg-[#FFFFFF] border border-[#0d1310]/15 shadow-sm rounded-[28px] p-6 sm:p-12 lg:p-16 space-y-10">
              <ScrollReveal animation="slide-up" className="max-w-3xl space-y-3">
                <span className="text-[13px] font-bold uppercase tracking-wider text-brand-forest bg-garden-mint border border-garden-border px-3.5 py-1 rounded-full inline-block">
                  Cómo viajan los datos
                </span>
                <h2 className="text-[28px] sm:text-[36px] font-bold text-[#0d1310] tracking-tight leading-tight">
                  Del sensor al panel de monitoreo.
                </h2>
                <p className="text-[16px] text-[#1e293b] leading-relaxed">
                  Sigue el recorrido de una lectura desde el sensor hasta el panel y mira en qué momento se genera una alerta.
                </p>
              </ScrollReveal>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 min-[1200px]:grid-cols-6 gap-[16px] landing-card-grid">
                {pipelineSteps.map((step, idx) => (
                  <ScrollReveal
                    key={idx}
                    animation="scale-in"
                    delay={idx * 70}
                    lazy
                    skeleton={<SkeletonBox className="h-44" rounded="rounded-[28px]" />}
                  >
                    <div className="landing-card border shadow-sm rounded-[24px] p-5 space-y-3 h-full flex flex-col justify-between transition-all">
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="landing-card-chip text-[11px] font-mono font-bold border px-2.5 py-0.5 rounded-full">
                            PASO {step.step}
                          </span>
                          <div className="landing-card-chip w-8 h-8 rounded-xl border flex items-center justify-center shrink-0">
                            {step.icon}
                          </div>
                        </div>
                        <h4 className="text-[16px] font-bold">
                          {step.title}
                        </h4>
                        <p className="text-[13px] leading-relaxed landing-card-description">
                          {step.desc}
                        </p>
                      </div>
                      <div className="landing-card-accent text-[12px] font-bold pt-1 flex items-center gap-1">
                        <span>Etapa verificada</span>
                        <span>→</span>
                      </div>
                    </div>
                  </ScrollReveal>
                ))}
              </div>
            </div>
          </section>

          <section id="contacto" aria-labelledby="simoa-contact-title" className="scroll-mt-24 px-4 pb-12 sm:px-6 sm:pb-16">
            <div className="mx-auto grid max-w-7xl overflow-hidden rounded-2xl border border-[#D5DDD0] bg-white shadow-[0_1px_4px_rgba(22,71,52,0.06)] md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
              <div className="bg-brand-forest px-6 py-8 text-garden-paper sm:px-10 sm:py-10">
                <h2 id="simoa-contact-title" className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">Contacto</h2>
                <p className="mt-3 max-w-sm text-base leading-relaxed text-garden-mint">
                  Cuéntanos qué espacio quieres monitorear y qué necesitas medir.
                </p>

                <dl className="mt-7 divide-y divide-garden-leaf/25 border-y border-garden-leaf/25">
                  <div className="flex items-start gap-3 py-4">
                    <ShieldCheck className="mt-0.5 size-5 shrink-0 text-garden-leaf" aria-hidden="true" />
                    <div>
                      <dt className="font-semibold">Qué puedes medir</dt>
                      <dd className="mt-1 text-sm text-garden-mint">Temperatura, humedad y punto de rocío.</dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 py-4">
                    <MapPin className="mt-0.5 size-5 shrink-0 text-garden-leaf" aria-hidden="true" />
                    <div>
                      <dt className="font-semibold">Dónde se puede usar</dt>
                      <dd className="mt-1 text-sm text-garden-mint">Invernaderos, zonas de germinación, naves de cultivo y áreas de fertirriego.</dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 py-4">
                    <Clock className="mt-0.5 size-5 shrink-0 text-garden-leaf" aria-hidden="true" />
                    <div>
                      <dt className="font-semibold">Monitoreo continuo</dt>
                      <dd className="mt-1 text-sm text-garden-mint">Lecturas 24/7 y alertas cuando cambian las condiciones.</dd>
                    </div>
                  </div>
                </dl>
              </div>

              <div className="min-w-0 px-6 py-8 sm:px-10 sm:py-10">
                <h3 id="simoa-contact-form-title" className="text-2xl font-bold tracking-tight text-garden-deep">Asesoría o cotización</h3>
                <p id="simoa-contact-preview" className="mt-2 text-sm leading-relaxed text-slate">
                  Este formulario es de demostración. Los datos se quedan en esta página.
                </p>

                <form
                  aria-labelledby="simoa-contact-form-title"
                  aria-describedby="simoa-contact-preview"
                  onSubmit={handleContactSubmit}
                  onChange={() => setContactSubmitted(false)}
                  className="mt-6 grid gap-4 text-sm"
                >
                  <label className="grid gap-1.5 font-semibold">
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
                    <label className="grid min-w-0 gap-1.5 font-semibold">
                      Nombre o empresa
                      <input name="name" type="text" autoComplete="section-contact name" required className={contactFieldClass} />
                    </label>
                    <label className="grid min-w-0 gap-1.5 font-semibold">
                      Correo electrónico
                      <input name="email" type="email" autoComplete="section-contact email" required className={contactFieldClass} />
                    </label>
                  </div>

                  <label className="grid gap-1.5 font-semibold">
                    Detalles del proyecto
                    <textarea
                      name="details"
                      rows={4}
                      required
                      aria-describedby="simoa-contact-details-hint"
                      className={contactFieldClass + ' resize-y'}
                    />
                    <span id="simoa-contact-details-hint" className="font-normal text-slate">
                      Describe el espacio y qué quieres medir.
                    </span>
                  </label>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="submit"
                      className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-brand-forest px-5 py-3 font-bold text-white transition-colors hover:bg-canopy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-forest"
                    >
                      Probar envío
                      <Send className="size-4 text-garden-leaf" aria-hidden="true" />
                    </button>
                    <div role="status" className="text-sm font-semibold text-brand-forest">
                      {contactSubmitted && 'Prueba completada. No se enviaron datos.'}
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
          aria-label="Volver arriba"
          title="Volver arriba"
          className="fixed right-4 bottom-4 z-50 grid size-12 place-items-center rounded-full border border-brand-forest bg-garden-leaf text-garden-deep shadow-lg transition-colors hover:bg-garden-mint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-forest sm:right-6 sm:bottom-6"
        >
          <ArrowUp className="size-5" aria-hidden="true" />
        </a>
      )}

      {/* FOOTER EDITORIAL AGROTECH */}
      <footer className="relative z-10 py-12 bg-[#164734] border-t border-[#738B59]/40 text-[13px] text-[#EBF2E4]">
        <div className="max-w-7xl mx-auto px-6 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="space-y-3">
              <div className="inline-block px-3.5 py-2 rounded-xl bg-[#F7F8F3] border border-[#D5DDD0]">
                <img
                  src="/assets/images/simoa-logo.webp"
                  alt="SIMOA - Sistema Inteligente de Monitoreo Ambiental"
                  className="w-[150px] h-auto object-contain"
                />
              </div>
              <p className="text-[12px] text-garden-mint leading-relaxed">
                SIMOA muestra las lecturas de tus sensores, guarda su historial y te avisa cuando detecta cambios fuera de lo esperado.
              </p>
            </div>

            <div className="space-y-2">
              <span className="font-bold text-white text-[13px] block uppercase tracking-wider">
                Navegación
              </span>
              <ul className="space-y-1.5 font-medium text-garden-mint">
                <li><a href="#inicio" className="hover:text-garden-leaf transition-colors">Inicio</a></li>
                <li><a href="#acerca" className="hover:text-garden-leaf transition-colors">Nosotros</a></li>
                <li><a href="#funcionalidades" className="hover:text-garden-leaf transition-colors">Soluciones</a></li>
                <li><a href="#tecnologias" className="hover:text-garden-leaf transition-colors">Tecnología</a></li>
                <li><a href="#funcionamiento" className="hover:text-garden-leaf transition-colors">Cómo Funciona</a></li>
              </ul>
            </div>

            <div className="space-y-2">
              <span className="font-bold text-white text-[13px] block uppercase tracking-wider">
                Soluciones Ambientales
              </span>
              <ul className="space-y-1.5 text-garden-mint font-medium">
                <li>Monitoreo de Invernaderos</li>
                <li>Control Microclimático de Cultivos</li>
                <li>Supervisión de Zonas de Germinación</li>
                <li>Alertas Preventivas 24/7</li>
                <li>Diagnóstico con Inteligencia Artificial</li>
              </ul>
            </div>

          </div>

          <div className="pt-6 border-t border-white/25 flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] text-garden-mint font-medium">
            <div>
              © 2026 SIMOA · Sistema Inteligente de Monitoreo Ambiental. Todos los derechos reservados.
            </div>
            <div className="flex items-center gap-4">
              <a href="#contacto" className="hover:text-garden-leaf transition-colors">Soporte Técnico</a>
              <span>·</span>
              <a href="#inicio" className="hover:text-garden-leaf transition-colors">Privacidad y Seguridad</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default EnvironmentalLandingPage;
