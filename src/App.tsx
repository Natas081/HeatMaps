import {
  ArrowRight,
  Bell,
  BookOpen,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Download,
  Eye,
  ExternalLink,
  Filter,
  Home,
  Radio,
  RotateCcw,
  Search,
  ThermometerSun,
  UserRound,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  ANALYTICS_STORAGE_KEY,
  createAnalyticsEvent,
  getSessionId,
  loadStoredEvents,
  mergeEvents,
  openAnalyticsChannel,
  postAnalyticsMessage,
  resetStoredEvents,
  saveStoredEvents,
  summarizeAnalytics,
  type AnalyticsDraft,
  type AnalyticsEvent,
  type LiveAnalyticsSummary,
} from './analytics';
import {
  accessedAreas,
  heatPages,
  journeySteps,
  metrics,
  normalSiteCards,
  progressFlows,
  type HeatLevel,
} from './data';

type ViewMode = 'dashboard' | 'site';
type InsightTone = 'orange' | 'red' | 'green';
type HeatCluster = {
  id: string;
  label: string;
  pageLabel?: string;
  x: number;
  y: number;
  intensity: number;
  count: number;
  latest: number;
  level: HeatLevel;
};

type DynamicInsight = {
  title: string;
  body: string;
  action: string;
  tone: InsightTone;
  icon: LucideIcon;
};

const levelLabels: Record<HeatLevel, string> = {
  critical: 'Crítico (Alto)',
  active: 'Ativo (Médio)',
  moderate: 'Moderado (Baixo)',
  minimum: 'Mínimo',
};

const areaPageIds = ['home', 'services', 'solutions', 'articles', 'support'];
const journeyPageIds = ['home', 'services', 'solutions', 'registration'];
const progressStepLabels = ['Dados básicos', 'Documentos', 'Validação', 'Concluir'];
const registrationActions = [
  {
    step: 1,
    title: 'Preencher dados básicos',
    description: 'Informe nome, CNPJ/CPF, telefone e cidade de atuação.',
    targetId: 'Dados básicos',
    x: 22,
    y: 34,
  },
  {
    step: 2,
    title: 'Enviar documentos',
    description: 'Anexe identidade, comprovante e documentos da empresa.',
    targetId: 'Documentos',
    x: 49,
    y: 37,
  },
  {
    step: 3,
    title: 'Validar informações',
    description: 'Revise pendências e confirme os dados antes do envio.',
    targetId: 'Validação',
    x: 74,
    y: 36,
  },
  {
    step: 4,
    title: 'Finalizar cadastro',
    description: 'Envie o cadastro para análise e acompanhe o protocolo.',
    targetId: 'Concluir cadastro',
    x: 70,
    y: 78,
  },
];
const resourceCards = [
  {
    title: 'Dicas de marketing digital',
    description: 'Leia um guia rápido para atrair clientes com canais digitais.',
    targetId: 'Busca por tema',
    x: 30,
    y: 30,
  },
  {
    title: 'Baixar e-book gratuito',
    description: 'Material prático para organizar finanças e vendas.',
    targetId: 'E-books gratuitos',
    x: 58,
    y: 70,
  },
  {
    title: 'Ver editais e fornecedores',
    description: 'Acesse oportunidades para vender ou contratar melhor.',
    targetId: 'Editais',
    x: 72,
    y: 78,
  },
];
const heatPageLabels: Record<string, string> = {
  home: 'Página Inicial',
  services: 'Serviços',
  solutions: 'Soluções',
  articles: 'Recursos',
  registration: 'Cadastro',
};

function getInitialViewMode(): ViewMode {
  if (typeof window === 'undefined') return 'dashboard';
  return new URLSearchParams(window.location.search).get('view') === 'site' ? 'site' : 'dashboard';
}

function formatNumber(value: number) {
  return new Intl.NumberFormat('pt-BR').format(value);
}

function parseMetricNumber(value: string) {
  return Number(value.replace(/\./g, '').replace(',', '.').replace(/[^\d.]/g, '')) || 0;
}

function eventTime(event: AnalyticsEvent) {
  return new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(event.createdAt);
}

function getDashboardMetrics(summary: LiveAnalyticsSummary) {
  return metrics.map((metric, index) => {
    if (index === 0) {
      return {
        ...metric,
        value: formatNumber(parseMetricNumber(metric.value) + summary.totalPageViews),
        change: summary.totalPageViews ? `+${summary.totalPageViews} ao vivo` : metric.change,
      };
    }

    if (index === 1) {
      return {
        ...metric,
        value: formatNumber(parseMetricNumber(metric.value) + summary.activeSessions),
        change: summary.activeSessions ? `${summary.activeSessions} online` : metric.change,
      };
    }

    if (index === 2) {
      const extraSeconds = Math.min(22, Math.floor(summary.actionEvents.length / 2));
      return {
        ...metric,
        value: `4min ${formatNumber(32 + extraSeconds)}s`,
        change: summary.actionEvents.length ? `+${extraSeconds}s` : metric.change,
      };
    }

    if (index === 3) {
      return {
        ...metric,
        value: `${summary.completionRate}%`,
        change: summary.latestProgressStep > 2 ? `Etapa ${summary.latestProgressStep}/4` : metric.change,
      };
    }

    return {
      ...metric,
      value: `${summary.rejectionRate}%`,
      change: summary.totalClicks ? `-${Math.min(24, Math.floor(summary.totalClicks / 4))}% ao vivo` : metric.change,
    };
  });
}

function openModeInNewTab(mode: ViewMode) {
  const url = new URL(window.location.href);
  url.searchParams.set('view', mode);
  window.open(url.toString(), '_blank', 'noopener,noreferrer');
}

function clampPercent(value: number) {
  return Math.max(0, Math.min(100, value));
}

function eventWeight(event: AnalyticsEvent) {
  if (event.type === 'click' || event.type === 'search' || event.type === 'progress') return 5;
  if (event.type === 'scroll_depth') return 2;
  return 1;
}

function heatLevelFromIntensity(intensity: number): HeatLevel {
  if (intensity >= 24) return 'critical';
  if (intensity >= 13) return 'active';
  if (intensity >= 6) return 'moderate';
  return 'minimum';
}

function getHeatClusters(events: AnalyticsEvent[], pageId: string) {
  const clusters = new Map<string, HeatCluster>();

  events
    .filter((event) => event.pageId === pageId)
    .forEach((event) => {
      const bucketX = Math.round(event.x / 6) * 6;
      const bucketY = Math.round(event.y / 6) * 6;
      const id = `${bucketX}-${bucketY}`;
      const weight = eventWeight(event);
      const current = clusters.get(id);

      if (current) {
        const nextIntensity = current.intensity + weight;
        current.x = (current.x * current.count + event.x) / (current.count + 1);
        current.y = (current.y * current.count + event.y) / (current.count + 1);
        current.count += 1;
        current.intensity = nextIntensity;
        current.latest = Math.max(current.latest, event.createdAt);
        current.level = heatLevelFromIntensity(nextIntensity);
        if (weight >= 5) current.label = event.targetLabel;
      } else {
        clusters.set(id, {
          id,
          label: event.targetLabel,
          x: event.x,
          y: event.y,
          intensity: weight,
          count: 1,
          latest: event.createdAt,
          level: heatLevelFromIntensity(weight),
        });
      }
    });

  return [...clusters.values()].sort((a, b) => b.intensity - a.intensity).slice(0, 28);
}

function getDynamicInsights(
  summary: LiveAnalyticsSummary,
  selectedPageLabel: string,
  heatClusters: HeatCluster[],
  cycle: number,
): DynamicInsight[] {
  const hottest = heatClusters[0];
  const hottestContext = hottest?.pageLabel ?? selectedPageLabel;
  const searches = summary.events.filter((event) => event.type === 'search');
  const cursorMoves = summary.cursorEvents.length;
  const latestSearch = searches[searches.length - 1]?.value || 'termos de maior intenção';
  const progressStep = summary.latestProgressStep;

  const variants: DynamicInsight[][] = [
    [
      {
        title: hottest ? `Ponto quente em ${hottestContext}` : 'Mapa aguardando calor real',
        body: hottest
          ? `${hottest.label} concentrou ${hottest.count} interações e intensidade ${hottest.intensity}. Essa área deve receber prioridade na revisão de conteúdo e CTA.`
          : 'Abra o site rastreado e mova o cursor sobre as áreas principais para o mapa começar a revelar padrões reais.',
        action: hottest ? 'Analisar área crítica' : 'Gerar interações no site',
        tone: hottest?.level === 'critical' ? 'red' : 'orange',
        icon: ThermometerSun,
      },
      {
        title: 'Busca como sinal de intenção',
        body: searches.length
          ? `A busca mais recente foi "${latestSearch}". Use esse termo para destacar conteúdos e atalhos na página inicial.`
          : 'Nenhuma busca foi registrada ainda. Quando o usuário pesquisar, este insight muda automaticamente.',
        action: 'Ajustar destaque de busca',
        tone: searches.length ? 'green' : 'orange',
        icon: Search,
      },
      {
        title: 'Cadastro em progresso',
        body: progressStep
          ? `O usuário chegou à etapa ${progressStep}/4. Compare essa evolução com os pontos de calor do formulário para achar dúvidas antes do abandono.`
          : 'O fluxo de cadastro ainda não foi iniciado nesta sessão. O progresso aparecerá quando o usuário clicar nas ações do cadastro.',
        action: 'Monitorar funil',
        tone: progressStep >= 4 ? 'green' : 'orange',
        icon: CheckCircle2,
      },
      {
        title: 'Movimento de cursor capturado',
        body: `${cursorMoves} amostras de cursor já alimentam o mapa. Quanto mais o usuário navega, mais vermelho ficam os pontos de maior atenção.`,
        action: 'Comparar intensidade',
        tone: cursorMoves > 30 ? 'red' : 'green',
        icon: Radio,
      },
    ],
    [
      {
        title: 'Prioridade de UX sugerida',
        body: hottest
          ? `A região "${hottest.label}" está atraindo atenção repetida. Isso pode indicar interesse alto ou dúvida operacional.`
          : 'Ainda não há concentração suficiente para indicar prioridade. Faça alguns movimentos e cliques no site rastreado.',
        action: 'Revisar microcopy',
        tone: hottest && hottest.intensity > 18 ? 'red' : 'orange',
        icon: Eye,
      },
      {
        title: 'Engajamento ao vivo',
        body: `${summary.totalHeatInteractions} interações totais foram recebidas nesta sessão, incluindo cliques, scroll, progresso e cursor.`,
        action: 'Atualizar relatório',
        tone: summary.totalHeatInteractions > 20 ? 'green' : 'orange',
        icon: Radio,
      },
      {
        title: 'Oportunidade de conversão',
        body:
          progressStep >= 4
            ? 'O cadastro foi concluído. Use essa jornada como referência para reduzir etapas que geraram calor excessivo.'
            : 'Ainda existe espaço para empurrar o usuário até a conclusão com feedback visual e próximos passos mais claros.',
        action: progressStep >= 4 ? 'Registrar padrão vencedor' : 'Melhorar chamada de próxima etapa',
        tone: progressStep >= 4 ? 'green' : 'red',
        icon: ArrowRight,
      },
      {
        title: 'Conteúdo orientado por dados',
        body: searches.length
          ? `As buscas registradas ajudam a priorizar termos como "${latestSearch}" nos cards e no hero.`
          : 'Quando houver buscas, o painel irá sugerir quais termos devem subir de prioridade no conteúdo.',
        action: 'Reordenar conteúdos',
        tone: 'green',
        icon: Search,
      },
    ],
  ];

  return variants[cycle % variants.length];
}

function App() {
  const [selectedPageId, setSelectedPageId] = useState(heatPages[0].id);
  const [viewMode, setViewMode] = useState<ViewMode>(() => getInitialViewMode());
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [exported, setExported] = useState(false);
  const [events, setEvents] = useState<AnalyticsEvent[]>(() => loadStoredEvents());
  const [insightCycle, setInsightCycle] = useState(0);

  const sessionId = useMemo(() => getSessionId(), []);
  const liveSummary = useMemo(() => summarizeAnalytics(events), [events]);
  const dashboardMetrics = useMemo(() => getDashboardMetrics(liveSummary), [liveSummary]);

  const selectedPage = useMemo(
    () => heatPages.find((page) => page.id === selectedPageId) ?? heatPages[0],
    [selectedPageId],
  );
  const selectedPageLiveActions = liveSummary.pageActions[selectedPage.id] ?? 0;
  const selectedPageClicks = parseMetricNumber(selectedPage.totalClicks) + selectedPageLiveActions;
  const selectedPageEngagement = Math.min(99, selectedPage.engagement + Math.floor(selectedPageLiveActions / 2));
  const heatClusters = useMemo(() => getHeatClusters(liveSummary.heatEvents, selectedPage.id), [liveSummary.heatEvents, selectedPage.id]);
  const globalHeatClusters = useMemo(
    () =>
      heatPages
        .flatMap((page) => getHeatClusters(liveSummary.heatEvents, page.id).map((cluster) => ({ ...cluster, pageLabel: page.label })))
        .sort((a, b) => b.intensity - a.intensity)
        .slice(0, 28),
    [liveSummary.heatEvents],
  );
  const hottestCluster = heatClusters[0];
  const dynamicInsights = useMemo(
    () => getDynamicInsights(liveSummary, selectedPage.label, globalHeatClusters, insightCycle),
    [globalHeatClusters, insightCycle, liveSummary, selectedPage.label],
  );
  const selectedHotspots = useMemo(
    () =>
      selectedPage.hotspots.map((hotspot) => {
        const liveCount = liveSummary.targetCounts[hotspot.label] ?? 0;
        return {
          ...hotspot,
          liveCount,
          size: hotspot.size + liveCount * 20,
          level: liveCount > 5 ? 'critical' : liveCount > 2 ? 'active' : hotspot.level,
        };
      }),
    [liveSummary.targetCounts, selectedPage],
  );
  const liveMarkers = liveSummary.actionEvents.filter((event) => event.pageId === selectedPage.id).slice(-16);
  const dynamicAccessedAreas = accessedAreas.map((area, index) => {
    const pageId = areaPageIds[index];
    const liveCount = liveSummary.pageActions[pageId] ?? 0;
    return {
      ...area,
      visits: formatNumber(parseMetricNumber(area.visits) + liveCount),
      change: liveCount ? `+${liveCount} agora` : area.change,
      trend: liveCount ? 'up' : area.trend,
      percent: Math.min(100, area.percent + liveCount * 2),
    };
  });
  const dynamicProgressFlows = progressFlows.map((flow, index) => {
    if (index !== 0) return flow;
    const step = liveSummary.latestProgressStep;
    const percent = step > 0 ? step * 25 : flow.percent;
    return {
      ...flow,
      current: step > 0 ? progressStepLabels[step - 1] ?? flow.current : flow.current,
      steps: step > 0 ? `${step}/4 etapas` : flow.steps,
      next: step > 0 ? (progressStepLabels[step] ? `Avançar para ${progressStepLabels[step]}` : 'Cadastro concluído') : flow.next,
      percent,
      tone: percent >= 90 ? 'green' : percent >= 60 ? 'yellow' : 'orange',
    };
  });
  const dynamicJourneySteps = journeySteps.map((step, index) => {
    const pageId = journeyPageIds[index];
    const liveVisitors = liveSummary.pageViews[pageId] ?? liveSummary.pageActions[pageId] ?? 0;
    return {
      ...step,
      visitors: formatNumber(parseMetricNumber(step.visitors) + liveVisitors),
    };
  });

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [viewMode]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setInsightCycle((cycle) => cycle + 1);
    }, 12000);

    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    const channel = openAnalyticsChannel((message) => {
      if (message.type === 'reset') {
        setEvents([]);
        return;
      }

      setEvents((current) => {
        const next = mergeEvents(current, message.event);
        saveStoredEvents(next);
        return next;
      });
    });

    const onStorage = (event: StorageEvent) => {
      if (event.key === ANALYTICS_STORAGE_KEY) {
        setEvents(loadStoredEvents());
      }
    };

    window.addEventListener('storage', onStorage);

    return () => {
      channel?.close();
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  useEffect(() => {
    const onPopState = () => setViewMode(getInitialViewMode());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const changeViewMode = useCallback((nextMode: ViewMode) => {
    const url = new URL(window.location.href);
    url.searchParams.set('view', nextMode);
    window.history.pushState({}, '', url);
    setViewMode(nextMode);
  }, []);

  const trackEvent = useCallback(
    (draft: AnalyticsDraft) => {
      const event = createAnalyticsEvent(draft, sessionId);
      setEvents((current) => {
        const next = mergeEvents(current, event);
        saveStoredEvents(next);
        return next;
      });
      postAnalyticsMessage({ type: 'event', event });
    },
    [sessionId],
  );

  const handleResetAnalytics = useCallback(() => {
    setEvents([]);
    resetStoredEvents();
  }, []);

  const handleExport = () => {
    const report = {
      periodo: 'Últimos 30 dias',
      pagina: selectedPage.label,
      totalCliques: formatNumber(selectedPageClicks),
      engajamento: `${selectedPageEngagement}%`,
      eventosAoVivo: liveSummary.events,
      areasMaisAcessadas: dynamicAccessedAreas,
      fluxos: dynamicProgressFlows,
      insights: dynamicInsights.map(({ title, body, action, tone }) => ({ title, body, action, tone })),
    };

    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `relatorio-heat-${selectedPage.id}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    setExported(true);
    window.setTimeout(() => setExported(false), 2200);
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="brand-button" type="button" onClick={() => changeViewMode('dashboard')}>
          <span className="brand-mark">
            <FlameLogo />
          </span>
          <span>
            <span className="brand-title">
              HEAT <strong>Analytics</strong>
            </span>
            <span className="brand-subtitle">Plataforma de Inteligência de Comportamento do Usuário</span>
          </span>
        </button>

        <div className="topbar-actions">
          <nav className="mode-switch" aria-label="Alternar visualização">
            <button
              className={viewMode === 'dashboard' ? 'active' : ''}
              type="button"
              onClick={() => changeViewMode('dashboard')}
            >
              Dashboard
            </button>
            <button
              className={viewMode === 'site' ? 'active' : ''}
              type="button"
              onClick={() => changeViewMode('site')}
            >
              Site Sebrae
            </button>
          </nav>
          <button className="date-button" type="button">
            <CalendarDays size={20} />
            Últimos 30 dias
          </button>
          <button className="icon-button notification" type="button" aria-label="Notificações">
            <Bell size={22} />
            <span />
          </button>
          <button className="profile-button" type="button" aria-label="Perfil do usuário">
            <UserRound size={24} />
          </button>
        </div>
      </header>

      {viewMode === 'dashboard' ? (
        <main className="dashboard">
          <section className="page-heading">
            <div>
              <h1>Visão Geral do Dashboard</h1>
              <p>Análises em tempo real e insights de comportamento do usuário</p>
            </div>
            <div className="heading-actions">
              <button className="secondary-button" type="button" onClick={() => setFiltersOpen((open) => !open)}>
                <Filter size={20} />
                Filtros
              </button>
              <button className="primary-button" type="button" onClick={handleExport}>
                <Download size={20} />
                {exported ? 'Relatório exportado' : 'Exportar Relatório'}
              </button>
            </div>
          </section>

          {filtersOpen && (
            <section className="filters-panel" aria-label="Filtros do relatório">
              <div>
                <span>Segmento</span>
                <strong>Pequenos negócios</strong>
              </div>
              <div>
                <span>Canal</span>
                <strong>Desktop + Mobile</strong>
              </div>
              <div>
                <span>Eventos</span>
                <strong>Cliques, scroll e abandono</strong>
              </div>
              <button type="button" onClick={() => setFiltersOpen(false)} aria-label="Fechar filtros">
                <X size={18} />
              </button>
            </section>
          )}

          <LiveActivityPanel
            events={liveSummary.events}
            summary={liveSummary}
            onOpenSite={() => openModeInNewTab('site')}
            onReset={handleResetAnalytics}
          />

          <section className="metrics-grid" aria-label="Métricas principais">
            {dashboardMetrics.map((metric) => (
              <MetricCard key={metric.label} metric={metric} />
            ))}
          </section>

          <section className="panel heatmap-panel">
            <div className="section-heading">
              <div>
                <h2>Análise Interativa de Mapa de Calor</h2>
                <p>Movimento do cursor, cliques e jornada atualizam a intensidade do mapa em tempo real</p>
              </div>
              <label className="select-control">
                <select value={selectedPageId} onChange={(event) => setSelectedPageId(event.target.value)}>
                  {heatPages.map((page) => (
                    <option key={page.id} value={page.id}>
                      {page.label}
                    </option>
                  ))}
                </select>
                <ChevronDown size={18} />
              </label>
            </div>

            <div className="heatmap-tabs" aria-label="Telas analisadas">
              {heatPages.map((page) => {
                const count = liveSummary.pageActions[page.id] ?? 0;
                return (
                  <button
                    className={page.id === selectedPageId ? 'active' : ''}
                    key={page.id}
                    type="button"
                    onClick={() => setSelectedPageId(page.id)}
                  >
                    <span>{page.label}</span>
                    <strong>{count}</strong>
                  </button>
                );
              })}
            </div>

            <div className="heatmap-content">
              <div className="site-frame">
                <div className="interaction-strip">
                  <span>{heatPageLabels[selectedPage.id] ?? selectedPage.label}</span>
                  <strong>{formatNumber(heatClusters.reduce((sum, cluster) => sum + cluster.intensity, 0))} pontos de calor</strong>
                </div>
                <div className="site-canvas" aria-label={`Mapa de calor da ${selectedPage.label}`}>
                  {selectedHotspots.map((hotspot) => (
                    <span
                      key={hotspot.label}
                      className={`heat-spot ${hotspot.level}`}
                      style={{
                        left: `${hotspot.x}%`,
                        top: `${hotspot.y}%`,
                        width: `${hotspot.size}px`,
                        height: `${hotspot.size * 0.62}px`,
                      }}
                      title={hotspot.liveCount ? `${hotspot.label}: +${hotspot.liveCount} interações ao vivo` : hotspot.label}
                    />
                  ))}
                  {heatClusters.map((cluster) => {
                    const size = Math.min(330, 74 + cluster.intensity * 9);
                    const opacity = Math.min(0.88, 0.22 + cluster.intensity / 35);
                    return (
                      <span
                        className={`heat-cluster ${cluster.level}`}
                        key={cluster.id}
                        style={{
                          left: `${clampPercent(cluster.x)}%`,
                          top: `${clampPercent(cluster.y)}%`,
                          width: `${size}px`,
                          height: `${size * 0.72}px`,
                          opacity,
                        }}
                        title={`${cluster.label}: ${cluster.count} movimentos/eventos`}
                      />
                    );
                  })}
                  {liveMarkers.map((event) => (
                    <span
                      className="live-marker"
                      key={event.id}
                      style={{ left: `${event.x}%`, top: `${event.y}%` }}
                      title={`${event.targetLabel} às ${eventTime(event)}`}
                    />
                  ))}
                  <div className="preview-grid top">
                    {selectedPage.sections.slice(0, 3).map((section) => (
                      <PreviewBlock key={section.title} section={section} />
                    ))}
                  </div>
                  <div className="focus-callout">{selectedPage.focus}</div>
                  <p className="site-note">{selectedPage.description}</p>
                  <div className="mini-copy">Análise baseada nos pontos críticos de maior interesse e busca ativa dos empreendedores.</div>
                  <div className="preview-grid bottom">
                    {selectedPage.sections.slice(3).map((section) => (
                      <PreviewBlock key={section.title} section={section} />
                    ))}
                  </div>
                </div>
                <div className="visual-label">
                  <Eye size={19} />
                  Visualização da Página do Site
                </div>
              </div>

              <aside className="heatmap-sidebar">
                <h3>Legenda de Intensidade</h3>
                {Object.entries(levelLabels).map(([level, label]) => (
                  <div className="legend-row" key={level}>
                    <span className={`legend-swatch ${level}`} />
                    <span>{label}</span>
                  </div>
                ))}
                <div className="sidebar-divider" />
                <div className="sidebar-stat">
                  <span>
                    <MousePointerIcon />
                    Interações na Tela
                  </span>
                  <strong>{formatNumber(selectedPageClicks)}</strong>
                </div>
                <div className="sidebar-stat">
                  <span>Score de Engajamento</span>
                  <strong className="green-text">{selectedPageEngagement}%</strong>
                </div>
                <div className="sidebar-stat">
                  <span>
                    <ThermometerSun size={18} />
                    Ponto Mais Quente
                  </span>
                  <strong className="red-text">{hottestCluster ? hottestCluster.label : 'Sem dados'}</strong>
                </div>
                <div className="live-feed">
                  <h3>Eventos recentes</h3>
                  {liveSummary.events.length === 0 ? (
                    <p>Nenhuma interação registrada ainda.</p>
                  ) : (
                    liveSummary.events
                      .slice(-5)
                      .reverse()
                      .map((event) => (
                        <div className="live-feed-row" key={event.id}>
                          <span>{eventTime(event)}</span>
                          <strong>{event.targetLabel}</strong>
                        </div>
                      ))
                  )}
                </div>
              </aside>
            </div>
          </section>

          <div className="split-grid">
            <section className="panel">
              <div className="section-heading compact">
                <div>
                  <h2>Áreas Mais Acessadas</h2>
                  <p>Ranking de conteúdo e comparação de engajamento</p>
                </div>
              </div>
              <div className="rank-list">
                {dynamicAccessedAreas.map((area, index) => (
                  <div className="rank-item" key={area.label}>
                    <span className={`rank-number ${area.tone}`}>{index + 1}</span>
                    <div className="rank-main">
                      <div className="rank-topline">
                        <strong>{area.label}</strong>
                        <span>{area.visits} visitas</span>
                        <em className={area.trend}>{area.trend === 'down' ? '↘' : area.trend === 'up' ? '↗' : '—'} {area.change}</em>
                      </div>
                      <div className="progress-line">
                        <span className={area.tone} style={{ width: `${area.percent}%` }} />
                      </div>
                    </div>
                    <strong className="rank-percent">{area.percent}%</strong>
                  </div>
                ))}
              </div>
            </section>

            <section className="panel">
              <div className="section-heading compact">
                <div>
                  <h2>Acompanhamento de Progresso</h2>
                  <p>Monitore a conclusão de tarefas e reduza o abandono</p>
                </div>
              </div>
              <div className="flow-list">
                {dynamicProgressFlows.map((flow) => (
                  <article className="flow-card" key={flow.title}>
                    <div>
                      <h3>{flow.title}</h3>
                      <p>
                        Atual: <strong>{flow.current}</strong> ({flow.steps})
                      </p>
                    </div>
                    <strong className={`flow-percent ${flow.tone}`}>{flow.percent}%</strong>
                    <div className="flow-progress">
                      <span className={flow.tone} style={{ width: `${flow.percent}%` }} />
                    </div>
                    <footer>
                      <span>
                        Próximo: <strong>{flow.next}</strong>
                      </span>
                      <button type="button">Continuar →</button>
                    </footer>
                  </article>
                ))}
              </div>
            </section>
          </div>

          <section className="panel journey-panel">
            <div className="section-heading compact">
              <div>
                <h2>Mapeamento da Jornada do Usuário</h2>
                <p>Acompanhe o fluxo de navegação e identifique pontos de abandono</p>
              </div>
            </div>
            <div className="journey-track">
              {dynamicJourneySteps.map((step, index) => {
                const Icon = step.icon;
                return (
                  <div className="journey-node-wrap" key={step.label}>
                    <article className={`journey-node ${step.tone}`}>
                      <span className="journey-icon">
                        <Icon size={36} />
                      </span>
                      {step.abandonment && <strong className="abandonment">{step.abandonment} abandono</strong>}
                    </article>
                    <h3>{step.label}</h3>
                    <p>{step.visitors} visitantes</p>
                    {index < journeySteps.length - 1 && <ArrowRight className={`journey-arrow arrow-${step.tone}`} size={42} />}
                  </div>
                );
              })}
            </div>
            <div className="journey-summary">
              <div>
                <span>Taxa de Conclusão Geral</span>
                <strong className="green-text">35,5%</strong>
              </div>
              <div>
                <span>Tempo Médio da Jornada</span>
                <strong className="orange-text">8min 24s</strong>
              </div>
              <div>
                <span>Ponto Crítico de Abandono</span>
                <strong className="red-text">Formulário de Cadastro</strong>
              </div>
            </div>
          </section>

          <section className="panel insights-panel">
            <div className="section-heading compact">
              <div>
                <h2>Insights e Recomendações com IA</h2>
                <p>Sugestões rotativas baseadas no comportamento capturado em tempo real</p>
              </div>
              <button className="insight-refresh" type="button" onClick={() => setInsightCycle((cycle) => cycle + 1)}>
                <RotateCcw size={18} />
                Atualizar insights
              </button>
            </div>
            <div className="insights-grid">
              {dynamicInsights.map((insight) => {
                const Icon = insight.icon;
                return (
                  <article className={`insight-card ${insight.tone}`} key={insight.title}>
                    <span>
                      <Icon size={25} />
                    </span>
                    <div>
                      <h3>{insight.title}</h3>
                      <p>{insight.body}</p>
                      <button type="button">{insight.action} →</button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </main>
      ) : (
        <PublicSite onBack={() => changeViewMode('dashboard')} trackEvent={trackEvent} />
      )}
    </div>
  );
}

function MetricCard({ metric }: { metric: (typeof metrics)[number] }) {
  const Icon = metric.icon;
  return (
    <article className="metric-card">
      <div className="metric-top">
        <span className={`metric-icon ${metric.tone}`}>
          <Icon size={30} />
        </span>
        <strong>{metric.change}</strong>
      </div>
      <h2>{metric.value}</h2>
      <p>{metric.label}</p>
    </article>
  );
}

function LiveActivityPanel({
  events,
  summary,
  onOpenSite,
  onReset,
}: {
  events: AnalyticsEvent[];
  summary: LiveAnalyticsSummary;
  onOpenSite: () => void;
  onReset: () => void;
}) {
  const latestEvent = events[events.length - 1];

  return (
    <section className="live-panel" aria-label="Atividade em tempo real">
      <div className="live-status">
        <span className="pulse-dot" />
        <div>
          <h2>Rastreamento em Tempo Real</h2>
          <p>Sincronizando interações do site rastreado</p>
        </div>
      </div>

      <div className="live-counters">
        <div>
          <span>Eventos</span>
          <strong>{formatNumber(events.length)}</strong>
        </div>
        <div>
          <span>Cliques</span>
          <strong>{formatNumber(summary.totalClicks)}</strong>
        </div>
        <div>
          <span>Amostras de calor</span>
          <strong>{formatNumber(summary.cursorEvents.length)}</strong>
        </div>
        <div>
          <span>Usuários ativos</span>
          <strong>{formatNumber(summary.activeSessions)}</strong>
        </div>
      </div>

      <div className="live-last-event">
        <Radio size={20} />
        <div>
          <span>Último evento</span>
          <strong>{latestEvent ? `${latestEvent.targetLabel} às ${eventTime(latestEvent)}` : 'Aguardando interação'}</strong>
        </div>
      </div>

      <div className="live-panel-actions">
        <button type="button" onClick={onOpenSite}>
          <ExternalLink size={18} />
          Abrir Site Rastreado
        </button>
        <button className="ghost-danger" type="button" onClick={onReset}>
          <RotateCcw size={18} />
          Resetar Dados
        </button>
      </div>
    </section>
  );
}

function PreviewBlock({ section }: { section: { title: string; body: string; level: HeatLevel; width?: string } }) {
  return (
    <article className={`preview-block ${section.width ?? ''}`}>
      <div className={`preview-image ${section.level}`}>
        <span />
        <span />
        <span />
      </div>
      <div>
        <h3>{section.title}</h3>
        <p>{section.body}</p>
      </div>
    </article>
  );
}

function PublicSite({ onBack, trackEvent }: { onBack: () => void; trackEvent: (draft: AnalyticsDraft) => void }) {
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [query, setQuery] = useState('');
  const sentPageView = useRef(false);
  const trackedScrollDepth = useRef(0);
  const lastCursorSample = useRef(0);
  const completedCount = completedSteps.length;
  const activeStep = Math.min(4, completedCount + 1);
  const progressPercent = completedCount * 25;
  const nextAction = registrationActions.find((action) => !completedSteps.includes(action.step));

  useEffect(() => {
    if (!sentPageView.current) {
      sentPageView.current = true;
      trackEvent({
        type: 'page_view',
        pageId: 'home',
        targetId: 'Página Inicial',
        targetLabel: 'Página Inicial aberta',
        x: 16,
        y: 12,
      });
    }

    const resolvePointerArea = (target: EventTarget | null, clientX: number, clientY: number) => {
      const element = target instanceof Element ? target : document.elementFromPoint(clientX, clientY);
      const zone = element?.closest<HTMLElement>('[data-heat-page]');
      const pageId = zone?.dataset.heatPage ?? 'home';
      const targetId = zone?.dataset.heatTarget ?? heatPageLabels[pageId] ?? 'Área do site';
      const targetLabel = zone?.dataset.heatLabel ?? targetId;
      const rect = zone?.getBoundingClientRect();
      const x = rect ? ((clientX - rect.left) / rect.width) * 100 : (clientX / window.innerWidth) * 100;
      const y = rect ? ((clientY - rect.top) / rect.height) * 100 : (clientY / window.innerHeight) * 100;

      return {
        pageId,
        targetId,
        targetLabel,
        x: clampPercent(x),
        y: clampPercent(y),
      };
    };

    const onPointerMove = (event: PointerEvent) => {
      const now = Date.now();
      if (now - lastCursorSample.current < 180) return;
      lastCursorSample.current = now;

      const area = resolvePointerArea(event.target, event.clientX, event.clientY);
      trackEvent({
        type: 'cursor_move',
        pageId: area.pageId,
        targetId: area.targetId,
        targetLabel: `Cursor: ${area.targetLabel}`,
        x: area.x,
        y: area.y,
      });
    };

    const onScroll = () => {
      const pageHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (pageHeight <= 0) return;

      const depth = Math.round((window.scrollY / pageHeight) * 100);
      const threshold = depth >= 75 ? 75 : depth >= 50 ? 50 : depth >= 25 ? 25 : 0;

      if (threshold > trackedScrollDepth.current) {
        trackedScrollDepth.current = threshold;
        trackEvent({
          type: 'scroll_depth',
          pageId: threshold >= 50 ? 'solutions' : 'home',
          targetId: `Scroll ${threshold}%`,
          targetLabel: `Rolagem ${threshold}%`,
          x: 86,
          y: Math.min(88, 22 + threshold),
          value: `${threshold}%`,
        });
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', onScroll);
    };
  }, [trackEvent]);

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    trackEvent({
      type: 'search',
      pageId: 'home',
      targetId: 'Busca',
      targetLabel: query.trim() ? `Busca: ${query.trim()}` : 'Busca sem termo',
      x: 28,
      y: 75,
      value: query.trim(),
    });
  };

  const handleNavClick = (label: string, pageId: string, x: number, y: number) => {
    trackEvent({
      type: 'click',
      pageId,
      targetId: label,
      targetLabel: `Menu ${label}`,
      x,
      y,
    });
  };

  const completeRegistrationStep = (step: number) => {
    setCompletedSteps((current) => {
      const next = new Set(current);
      for (let currentStep = 1; currentStep <= step; currentStep += 1) {
        next.add(currentStep);
      }
      return [...next].sort((a, b) => a - b);
    });

    const action = registrationActions.find((item) => item.step === step);
    trackEvent({
      type: 'progress',
      pageId: 'registration',
      targetId: action?.targetId ?? `Etapa ${step}`,
      targetLabel: action ? `Cadastro: ${action.title}` : `Cadastro: etapa ${step}`,
      x: action?.x ?? 63,
      y: action?.y ?? 76,
      step,
      value: `${step}/4`,
    });
  };

  const handleResourceClick = (card: (typeof resourceCards)[number]) => {
    trackEvent({
      type: 'click',
      pageId: 'articles',
      targetId: card.targetId,
      targetLabel: card.title,
      x: card.x,
      y: card.y,
    });
  };

  const handleCardAccess = (title: string) => {
    const targets: Record<string, AnalyticsDraft> = {
      'Abrir MEI': {
        type: 'click',
        pageId: 'home',
        targetId: 'CTA MEI',
        targetLabel: 'CTA Abrir MEI',
        x: 23,
        y: 32,
      },
      'Cursos gratuitos': {
        type: 'click',
        pageId: 'home',
        targetId: 'Cursos',
        targetLabel: 'Card Cursos gratuitos',
        x: 72,
        y: 37,
      },
      'Consultoria Sebrae': {
        type: 'click',
        pageId: 'services',
        targetId: 'Agendamento',
        targetLabel: 'Card Consultoria Sebrae',
        x: 77,
        y: 36,
      },
    };

    trackEvent(
      targets[title] ?? {
        type: 'click',
        pageId: 'home',
        targetId: title,
        targetLabel: title,
        x: 50,
        y: 50,
      },
    );
  };

  return (
    <main className="public-site">
      <div className="tracking-badge">
        <span className="pulse-dot" />
        Heat tracking ativo
      </div>
      <header className="public-nav">
        <div className="public-brand">
          <span>sebrae</span>
          <strong>Para seu negócio avançar</strong>
        </div>
        <nav>
          <a href="#solucoes" onClick={() => handleNavClick('Soluções', 'solutions', 46, 18)}>
            Soluções
          </a>
          <a href="#cursos" onClick={() => handleNavClick('Cursos', 'home', 72, 37)}>
            Cursos
          </a>
          <a href="#atendimento" onClick={() => handleNavClick('Atendimento', 'services', 77, 36)}>
            Atendimento
          </a>
        </nav>
        <button type="button" onClick={onBack}>
          Ver Analytics
        </button>
      </header>

      <section className="public-hero" data-heat-page="home" data-heat-target="Banner" data-heat-label="Hero principal">
        <div>
          <span className="hero-kicker">Orientação para empreendedores</span>
          <h1>Abra, organize e desenvolva seu negócio com apoio do Sebrae.</h1>
          <p>
            Encontre conteúdos rápidos, cursos e serviços para formalizar sua empresa e acompanhar cada etapa do seu crescimento.
          </p>
          <form className="search-box" onSubmit={handleSearchSubmit} data-heat-page="home" data-heat-target="Busca" data-heat-label="Campo de busca">
            <Search size={20} />
            <input
              aria-label="Buscar soluções"
              placeholder="Busque por MEI, cursos, crédito ou marketing"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <button type="submit">Buscar</button>
          </form>
        </div>
      </section>

      <section
        className="public-progress"
        aria-label="Progresso do cadastro"
        data-heat-page="registration"
        data-heat-target="Indicador de progresso"
        data-heat-label="Cadastro de Empresa"
      >
        <div>
          <h2>Cadastro de Empresa</h2>
          <p>
            {completedCount === 4 ? (
              <>
                Fluxo concluído: <strong>cadastro enviado</strong>
              </>
            ) : (
              <>
                Próxima ação: <strong>{nextAction?.title ?? 'Concluir'}</strong>
              </>
            )}
          </p>
        </div>
        <strong>{progressPercent}%</strong>
        <div className="public-progress-line">
          <span style={{ width: `${progressPercent}%` }} />
        </div>
        <div className="step-controls">
          {registrationActions.map((action) => (
            <button
              className={completedSteps.includes(action.step) ? 'done' : action.step === activeStep ? 'active-step' : ''}
              key={action.step}
              type="button"
              onClick={() => completeRegistrationStep(action.step)}
              aria-label={`Concluir etapa ${action.step}`}
            >
              {completedSteps.includes(action.step) ? <CheckCircle2 size={18} /> : action.step}
            </button>
          ))}
        </div>
        <div className="registration-actions">
          {registrationActions.map((action) => {
            const done = completedSteps.includes(action.step);
            const available = action.step <= activeStep;
            return (
              <article
                className={done ? 'done' : available ? 'available' : ''}
                key={action.step}
                data-heat-page="registration"
                data-heat-target={action.targetId}
                data-heat-label={action.title}
              >
                <span>{action.step}</span>
                <div>
                  <h3>{action.title}</h3>
                  <p>{action.description}</p>
                </div>
                <button type="button" disabled={!available || done} onClick={() => completeRegistrationStep(action.step)}>
                  {done ? 'Concluído' : available ? 'Executar' : 'Bloqueado'}
                </button>
              </article>
            );
          })}
        </div>
      </section>

      <section className="public-cards" id="solucoes" data-heat-page="solutions" data-heat-target="Gestão" data-heat-label="Cards de soluções">
        {normalSiteCards.map((card, index) => (
          <article
            key={card.title}
            data-heat-page={card.title === 'Consultoria Sebrae' ? 'services' : card.title === 'Cursos gratuitos' ? 'home' : 'solutions'}
            data-heat-target={card.title === 'Abrir MEI' ? 'CTA MEI' : card.title === 'Cursos gratuitos' ? 'Cursos' : 'Agendamento'}
            data-heat-label={card.title}
          >
            <span className="card-visual">
              {index === 0 ? <BriefcaseBusiness size={34} /> : index === 1 ? <BookOpen size={34} /> : <Home size={34} />}
            </span>
            <small>{card.tag}</small>
            <h2>{card.title}</h2>
            <p>{card.text}</p>
            <button type="button" aria-label={`Acessar ${card.title}`} onClick={() => handleCardAccess(card.title)}>
              Acessar
            </button>
          </article>
        ))}
      </section>

      <section className="public-resources" id="cursos" data-heat-page="articles" data-heat-target="Artigos recentes" data-heat-label="Recursos e artigos">
        <div>
          <span>Recursos rápidos</span>
          <h2>Conteúdos que ajudam o empreendedor a decidir o próximo passo.</h2>
        </div>
        <div className="resource-grid">
          {resourceCards.map((card) => (
            <article data-heat-page="articles" data-heat-target={card.targetId} data-heat-label={card.title} key={card.title}>
              <h3>{card.title}</h3>
              <p>{card.description}</p>
              <button type="button" onClick={() => handleResourceClick(card)}>
                Acessar recurso
              </button>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}

function FlameLogo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12.4 21c-4.2 0-7.3-2.8-7.3-6.8 0-2.5 1.4-4.5 3.1-6.1.8-.8 1.5-1.7 1.3-3.1 0-.4.4-.7.8-.5 2.9 1.5 5.8 4.3 5.3 8.4 1.1-.7 1.8-1.8 2.1-3.2.1-.5.8-.7 1.1-.2.8 1.2 1.2 2.6 1.2 4 0 4.5-3.2 7.5-7.6 7.5Zm.2-3.1c1.6 0 2.8-1.1 2.8-2.7 0-1.2-.7-2.4-1.8-3.2-.3 1.3-1 2.2-2.1 3-.7.5-1.1 1.1-1.1 1.8 0 .7.7 1.1 2.2 1.1Z"
        fill="currentColor"
      />
    </svg>
  );
}

function MousePointerIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="m5 3 14 8-6.7 1.3L9.2 19 5 3Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

export default App;
