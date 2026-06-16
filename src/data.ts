import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Clock3,
  Flame,
  MousePointerClick,
  Sparkles,
  TrendingDown,
  TrendingUp,
  UsersRound,
} from 'lucide-react';

export type HeatLevel = 'critical' | 'active' | 'moderate' | 'minimum';

export type HeatPage = {
  id: string;
  label: string;
  focus: string;
  description: string;
  totalClicks: string;
  engagement: number;
  sections: Array<{
    title: string;
    body: string;
    level: HeatLevel;
    width?: 'small' | 'medium' | 'large';
  }>;
  hotspots: Array<{
    label: string;
    level: HeatLevel;
    x: number;
    y: number;
    size: number;
  }>;
};

export const metrics = [
  {
    label: 'Total de Visitantes',
    value: '24.531',
    change: '+12,5%',
    tone: 'green',
    icon: UsersRound,
  },
  {
    label: 'Usuarios Ativos',
    value: '8.432',
    change: '+8,2%',
    tone: 'yellow',
    icon: Activity,
  },
  {
    label: 'Duração Média da Sessão',
    value: '4min 32s',
    change: '+5,3%',
    tone: 'orange',
    icon: Clock3,
  },
  {
    label: 'Taxa de Conclusão de Tarefas',
    value: '68%',
    change: '+7,1%',
    tone: 'green',
    icon: CheckCircle2,
  },
  {
    label: 'Taxa de Rejeição',
    value: '42%',
    change: '-3,8%',
    tone: 'red',
    icon: TrendingDown,
  },
];

export const heatPages: HeatPage[] = [
  {
    id: 'home',
    label: 'Página Inicial',
    focus: 'Mais Buscados: Soluções diretas para o seu negócio',
    description:
      'Exibição dos tópicos e serviços com maior volume de cliques e retenção de usuários nas últimas semanas. As áreas com maior intensidade indicam pontos críticos de interesse e busca ativa dos empreendedores.',
    totalClicks: '8.432',
    engagement: 87,
    sections: [
      {
        title: 'Como abrir um MEI?',
        body: 'Conteúdo introdutório com alta leitura e cliques em cadastro. O termo aparece como principal entrada orgânica da semana.',
        level: 'critical',
        width: 'medium',
      },
      {
        title: 'Construa o futuro do seu negócio',
        body: 'Banner institucional com bom alcance e clique moderado para orientação empresarial.',
        level: 'active',
        width: 'medium',
      },
      {
        title: 'Top 10 cursos mais acessados',
        body: 'Cards de cursos retêm usuários em exploração, com destaque para gestão financeira.',
        level: 'moderate',
        width: 'medium',
      },
      {
        title: 'Dicas de marketing digital',
        body: 'Busca recorrente em recursos e artigos; maior abandono ocorre após filtros avançados.',
        level: 'critical',
        width: 'large',
      },
      {
        title: 'Fornecedores e editais',
        body: 'Fluxo de pesquisa com menos cliques, mas alta intenção de contato.',
        level: 'minimum',
        width: 'large',
      },
    ],
    hotspots: [
      { label: 'CTA MEI', level: 'critical', x: 23, y: 32, size: 250 },
      { label: 'Banner', level: 'active', x: 48, y: 34, size: 210 },
      { label: 'Cursos', level: 'moderate', x: 72, y: 37, size: 170 },
      { label: 'Busca', level: 'critical', x: 28, y: 75, size: 280 },
      { label: 'Filtro', level: 'minimum', x: 69, y: 79, size: 160 },
    ],
  },
  {
    id: 'services',
    label: 'Página de Serviços',
    focus: 'Serviços de formalização, crédito e consultoria',
    description:
      'Usuários acessam serviços com intenção clara, mas parte abandona ao encontrar formulários longos ou documentos exigidos sem orientação visual.',
    totalClicks: '6.215',
    engagement: 74,
    sections: [
      {
        title: 'Abrir empresa',
        body: 'Rota de cadastro recebe tráfego forte e concentra dúvidas sobre documentos.',
        level: 'critical',
        width: 'medium',
      },
      {
        title: 'Consultar crédito',
        body: 'Área com muitos retornos e navegação lateral entre simulações.',
        level: 'active',
        width: 'medium',
      },
      {
        title: 'Agendar atendimento',
        body: 'Alto clique no botão, com queda na escolha de unidade.',
        level: 'moderate',
        width: 'medium',
      },
      {
        title: 'Certificados e declarações',
        body: 'Baixo tráfego, mas boa conclusão para usuários logados.',
        level: 'minimum',
        width: 'large',
      },
      {
        title: 'Upload de documentos',
        body: 'Ponto de atrito mais relevante no fluxo de serviço.',
        level: 'critical',
        width: 'large',
      },
    ],
    hotspots: [
      { label: 'Serviço abrir empresa', level: 'critical', x: 20, y: 31, size: 255 },
      { label: 'Crédito', level: 'active', x: 49, y: 33, size: 210 },
      { label: 'Agendamento', level: 'moderate', x: 77, y: 36, size: 145 },
      { label: 'Documentos', level: 'critical', x: 63, y: 76, size: 260 },
    ],
  },
  {
    id: 'solutions',
    label: 'Soluções para Empreendedores',
    focus: 'Conteúdos de gestão, vendas e marketing',
    description:
      'A página concentra navegação exploratória. Conteúdos práticos geram maior profundidade, enquanto blocos institucionais recebem pouca atenção.',
    totalClicks: '4.987',
    engagement: 69,
    sections: [
      {
        title: 'Gestão financeira',
        body: 'Tema com maior retenção e leitura recorrente.',
        level: 'critical',
        width: 'medium',
      },
      {
        title: 'Marketing digital',
        body: 'Busca alta e cliques concentrados em guias rápidos.',
        level: 'active',
        width: 'medium',
      },
      {
        title: 'Vendas online',
        body: 'Interação moderada, principalmente em cards comparativos.',
        level: 'moderate',
        width: 'medium',
      },
      {
        title: 'Planejamento',
        body: 'Baixo uso nas chamadas inferiores da página.',
        level: 'minimum',
        width: 'large',
      },
      {
        title: 'Baixar guia prático',
        body: 'CTA com boa taxa de clique, mas formulário ainda reduz conversão.',
        level: 'critical',
        width: 'large',
      },
    ],
    hotspots: [
      { label: 'Gestão', level: 'critical', x: 25, y: 31, size: 240 },
      { label: 'Marketing', level: 'active', x: 50, y: 35, size: 205 },
      { label: 'Vendas', level: 'moderate', x: 75, y: 36, size: 155 },
      { label: 'Download', level: 'critical', x: 57, y: 80, size: 260 },
    ],
  },
  {
    id: 'articles',
    label: 'Recursos & Artigos',
    focus: 'Pesquisa por artigos, editais e materiais gratuitos',
    description:
      'A área de recursos tem menor volume absoluto, mas usuários que usam busca e filtros demonstram intenção forte e retornam mais vezes.',
    totalClicks: '3.124',
    engagement: 62,
    sections: [
      {
        title: 'Busca por tema',
        body: 'Campo de busca gera a maior parte das sessões úteis.',
        level: 'active',
        width: 'medium',
      },
      {
        title: 'Filtros de formato',
        body: 'Filtros pouco usados quando aparecem abaixo da primeira dobra.',
        level: 'minimum',
        width: 'medium',
      },
      {
        title: 'Artigos recentes',
        body: 'Cliques moderados, com boa leitura em mobile.',
        level: 'moderate',
        width: 'medium',
      },
      {
        title: 'E-books gratuitos',
        body: 'Baixo volume, porém boa taxa de conversão.',
        level: 'active',
        width: 'large',
      },
      {
        title: 'Editais e fornecedores',
        body: 'Sessões longas e usuários com intenção específica.',
        level: 'critical',
        width: 'large',
      },
    ],
    hotspots: [
      { label: 'Busca', level: 'active', x: 30, y: 30, size: 210 },
      { label: 'Filtros', level: 'minimum', x: 48, y: 49, size: 130 },
      { label: 'Artigos', level: 'moderate', x: 67, y: 35, size: 160 },
      { label: 'Editais', level: 'critical', x: 72, y: 78, size: 225 },
    ],
  },
  {
    id: 'registration',
    label: 'Formulário de Cadastro',
    focus: 'Cadastro de Empresa: documentos, validação e conclusão',
    description:
      'Tela crítica para conclusão de tarefas. O mapa destaca onde o usuário pausa, move o cursor e abandona etapas do cadastro.',
    totalClicks: '2.992',
    engagement: 58,
    sections: [
      {
        title: 'Dados básicos',
        body: 'Primeira etapa do cadastro, com campos de identificação e contato.',
        level: 'moderate',
        width: 'medium',
      },
      {
        title: 'Upload de documentos',
        body: 'Maior concentração de dúvidas e movimentos repetidos do cursor.',
        level: 'critical',
        width: 'medium',
      },
      {
        title: 'Validação',
        body: 'Usuários verificam status antes de avançar para envio final.',
        level: 'active',
        width: 'medium',
      },
      {
        title: 'Indicador de progresso',
        body: 'Ajuda o usuário a entender quanto falta para finalizar o processo.',
        level: 'active',
        width: 'large',
      },
      {
        title: 'Concluir cadastro',
        body: 'Última ação do fluxo, com alta intenção e necessidade de feedback claro.',
        level: 'critical',
        width: 'large',
      },
    ],
    hotspots: [
      { label: 'Dados básicos', level: 'moderate', x: 22, y: 34, size: 160 },
      { label: 'Documentos', level: 'critical', x: 49, y: 37, size: 260 },
      { label: 'Validação', level: 'active', x: 74, y: 36, size: 200 },
      { label: 'Indicador de progresso', level: 'active', x: 42, y: 70, size: 210 },
      { label: 'Concluir cadastro', level: 'critical', x: 70, y: 78, size: 245 },
    ],
  },
];

export const accessedAreas = [
  {
    label: 'Página Inicial',
    visits: '8.432',
    change: '+12%',
    trend: 'up',
    percent: 34,
    tone: 'red',
  },
  {
    label: 'Página de Serviços',
    visits: '6.215',
    change: '+8%',
    trend: 'up',
    percent: 25,
    tone: 'orange',
  },
  {
    label: 'Soluções para Empreendedores',
    visits: '4.987',
    change: '-3%',
    trend: 'down',
    percent: 20,
    tone: 'yellow',
  },
  {
    label: 'Recursos & Artigos',
    visits: '3.124',
    change: '0%',
    trend: 'flat',
    percent: 13,
    tone: 'green',
  },
  {
    label: 'Contato & Suporte',
    visits: '1.973',
    change: '+5%',
    trend: 'up',
    percent: 8,
    tone: 'green',
  },
];

export const progressFlows = [
  {
    title: 'Cadastro de Empresa',
    current: 'Upload de Documentos',
    steps: '3/5 etapas',
    next: 'Concluir verificação de identidade',
    percent: 75,
    tone: 'yellow',
  },
  {
    title: 'Inscrição em Curso',
    current: 'Revisão & Confirmação',
    steps: '3/5 etapas',
    next: 'Enviar formulário de inscrição',
    percent: 60,
    tone: 'orange',
  },
  {
    title: 'Envio de Plano de Negócios',
    current: 'Revisão Final',
    steps: '4/5 etapas',
    next: 'Enviar para aprovação',
    percent: 90,
    tone: 'green',
  },
];

export const journeySteps = [
  {
    label: 'Página Inicial',
    visitors: '8.432',
    abandonment: '-26%',
    tone: 'green',
    icon: Flame,
  },
  {
    label: 'Serviços',
    visitors: '6.215',
    abandonment: '-20%',
    tone: 'yellow',
    icon: MousePointerClick,
  },
  {
    label: 'Soluções para Empreendedores',
    visitors: '4.987',
    abandonment: '-40%',
    tone: 'orange',
    icon: AlertCircle,
  },
  {
    label: 'Formulário de Cadastro',
    visitors: '2.992',
    abandonment: '',
    tone: 'green',
    icon: CheckCircle2,
  },
];

export const insights = [
  {
    title: 'Alto Tráfego, Baixa Conversão',
    body: 'A página de serviços recebe muito tráfego, mas tem uma taxa de saída de 45% sem engajamento.',
    action: 'Revisar conteúdo e CTAs',
    tone: 'orange',
    icon: AlertCircle,
  },
  {
    title: 'Área Mais Clicada da Semana',
    body: 'O CTA de cadastro recebeu mais de 2.400 cliques, o maior engajamento entre todos os elementos da página.',
    action: 'Otimizar funil de conversão',
    tone: 'red',
    icon: Sparkles,
  },
  {
    title: 'Ponto Crítico de Abandono Identificado',
    body: 'O formulário de cadastro apresenta 40% de abandono na etapa de upload de documentos. Usuários gastam em média 3min antes de sair.',
    action: 'Simplificar processo de upload',
    tone: 'red',
    icon: AlertCircle,
  },
  {
    title: 'Melhoria de UX Sugerida',
    body: 'Adicionar indicadores de progresso ao fluxo de cadastro. Sites similares viram redução de 22% no abandono.',
    action: 'Implementar rastreador de progresso',
    tone: 'green',
    icon: TrendingUp,
  },
];

export const normalSiteCards = [
  {
    title: 'Abrir MEI',
    text: 'Passo a passo para formalizar seu negócio e começar a vender com segurança.',
    tag: 'Mais acessado',
  },
  {
    title: 'Cursos gratuitos',
    text: 'Conteúdos rápidos sobre gestão, finanças, marketing e vendas para pequenos negócios.',
    tag: 'Em alta',
  },
  {
    title: 'Consultoria Sebrae',
    text: 'Encontre orientação especializada para tirar dúvidas e planejar próximos passos.',
    tag: 'Atendimento',
  },
];
