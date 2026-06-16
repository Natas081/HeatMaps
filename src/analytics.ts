export type AnalyticsEventType = 'page_view' | 'click' | 'search' | 'progress' | 'scroll_depth' | 'cursor_move';

export type AnalyticsEvent = {
  id: string;
  sessionId: string;
  type: AnalyticsEventType;
  pageId: string;
  targetId: string;
  targetLabel: string;
  createdAt: number;
  x: number;
  y: number;
  value?: string;
  step?: number;
};

export type AnalyticsDraft = Omit<AnalyticsEvent, 'id' | 'sessionId' | 'createdAt'>;

export type LiveAnalyticsSummary = {
  events: AnalyticsEvent[];
  actionEvents: AnalyticsEvent[];
  heatEvents: AnalyticsEvent[];
  cursorEvents: AnalyticsEvent[];
  recentEvents: AnalyticsEvent[];
  totalClicks: number;
  totalPageViews: number;
  totalHeatInteractions: number;
  activeSessions: number;
  engagementScore: number;
  completionRate: number;
  rejectionRate: number;
  averageProgress: number;
  pageActions: Record<string, number>;
  pageViews: Record<string, number>;
  targetCounts: Record<string, number>;
  latestProgressStep: number;
};

export const ANALYTICS_STORAGE_KEY = 'heat-analytics-events-v1';
const CHANNEL_NAME = 'heat-analytics-live';
const MAX_EVENTS = 650;
const ACTIVE_WINDOW_MS = 5 * 60 * 1000;

const safeWindow = () => (typeof window === 'undefined' ? undefined : window);

export function getSessionId() {
  const currentWindow = safeWindow();
  if (!currentWindow) return 'server-session';

  const key = 'heat-analytics-session-id';
  const existing = currentWindow.sessionStorage.getItem(key);
  if (existing) return existing;

  const created = `sess-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  currentWindow.sessionStorage.setItem(key, created);
  return created;
}

export function loadStoredEvents(): AnalyticsEvent[] {
  const currentWindow = safeWindow();
  if (!currentWindow) return [];

  try {
    const raw = currentWindow.localStorage.getItem(ANALYTICS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isAnalyticsEvent).slice(-MAX_EVENTS);
  } catch {
    return [];
  }
}

export function saveStoredEvents(events: AnalyticsEvent[]) {
  const currentWindow = safeWindow();
  if (!currentWindow) return;
  currentWindow.localStorage.setItem(ANALYTICS_STORAGE_KEY, JSON.stringify(events.slice(-MAX_EVENTS)));
}

export function resetStoredEvents() {
  const currentWindow = safeWindow();
  if (!currentWindow) return;
  currentWindow.localStorage.removeItem(ANALYTICS_STORAGE_KEY);
  postAnalyticsMessage({ type: 'reset' });
}

export function createAnalyticsEvent(draft: AnalyticsDraft, sessionId: string): AnalyticsEvent {
  return {
    ...draft,
    id: `evt-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    sessionId,
    createdAt: Date.now(),
  };
}

export function openAnalyticsChannel(onMessage: (message: AnalyticsChannelMessage) => void) {
  const currentWindow = safeWindow();
  if (!currentWindow || !('BroadcastChannel' in currentWindow)) return undefined;

  const channel = new BroadcastChannel(CHANNEL_NAME);
  channel.onmessage = (event) => {
    if (isAnalyticsChannelMessage(event.data)) onMessage(event.data);
  };
  return channel;
}

export function postAnalyticsMessage(message: AnalyticsChannelMessage) {
  const currentWindow = safeWindow();
  if (!currentWindow || !('BroadcastChannel' in currentWindow)) return;

  const channel = new BroadcastChannel(CHANNEL_NAME);
  channel.postMessage(message);
  channel.close();
}

export function summarizeAnalytics(events: AnalyticsEvent[]): LiveAnalyticsSummary {
  const now = Date.now();
  const recentEvents = events.filter((event) => now - event.createdAt <= ACTIVE_WINDOW_MS);
  const actionEvents = events.filter(
    (event) => event.type !== 'page_view' && event.type !== 'scroll_depth' && event.type !== 'cursor_move',
  );
  const cursorEvents = events.filter((event) => event.type === 'cursor_move');
  const heatEvents = events.filter((event) => event.type !== 'page_view');
  const progressEvents = events.filter((event) => event.type === 'progress' && typeof event.step === 'number');
  const pageViewEvents = events.filter((event) => event.type === 'page_view');
  const activeSessions = new Set(recentEvents.map((event) => event.sessionId)).size;
  const latestProgressStep = progressEvents[progressEvents.length - 1]?.step ?? 0;
  const averageProgress = progressEvents.length
    ? Math.round((progressEvents.reduce((sum, event) => sum + (event.step ?? 0), 0) / progressEvents.length / 4) * 100)
    : 0;

  const pageActions = countBy(heatEvents, 'pageId');
  const pageViews = countBy(pageViewEvents, 'pageId');
  const targetCounts = countBy(heatEvents, 'targetId');

  const engagementScore = Math.min(99, 87 + Math.floor(actionEvents.length / 3) + Math.floor(cursorEvents.length / 30));
  const completionRate = Math.min(98, 68 + Math.max(0, latestProgressStep - 2) * 7 + Math.floor(progressEvents.length / 4));
  const rejectionRate = Math.max(18, 42 - Math.floor(actionEvents.length / 4) - Math.max(0, latestProgressStep - 2) * 3);

  return {
    events,
    actionEvents,
    heatEvents,
    cursorEvents,
    recentEvents,
    totalClicks: actionEvents.length,
    totalPageViews: pageViewEvents.length,
    totalHeatInteractions: heatEvents.length,
    activeSessions,
    engagementScore,
    completionRate,
    rejectionRate,
    averageProgress,
    pageActions,
    pageViews,
    targetCounts,
    latestProgressStep,
  };
}

export function mergeEvents(current: AnalyticsEvent[], incoming: AnalyticsEvent | AnalyticsEvent[]) {
  const allIncoming = Array.isArray(incoming) ? incoming : [incoming];
  const knownIds = new Set(current.map((event) => event.id));
  const merged = [...current];

  allIncoming.forEach((event) => {
    if (!knownIds.has(event.id)) {
      knownIds.add(event.id);
      merged.push(event);
    }
  });

  return merged.sort((a, b) => a.createdAt - b.createdAt).slice(-MAX_EVENTS);
}

function countBy(events: AnalyticsEvent[], key: 'pageId' | 'targetId') {
  return events.reduce<Record<string, number>>((acc, event) => {
    acc[event[key]] = (acc[event[key]] ?? 0) + 1;
    return acc;
  }, {});
}

function isAnalyticsEvent(value: unknown): value is AnalyticsEvent {
  if (!value || typeof value !== 'object') return false;
  const event = value as Partial<AnalyticsEvent>;
  return (
    typeof event.id === 'string' &&
    typeof event.sessionId === 'string' &&
    typeof event.type === 'string' &&
    typeof event.pageId === 'string' &&
    typeof event.targetId === 'string' &&
    typeof event.targetLabel === 'string' &&
    typeof event.createdAt === 'number' &&
    typeof event.x === 'number' &&
    typeof event.y === 'number'
  );
}

export type AnalyticsChannelMessage =
  | {
      type: 'event';
      event: AnalyticsEvent;
    }
  | {
      type: 'reset';
    };

function isAnalyticsChannelMessage(value: unknown): value is AnalyticsChannelMessage {
  if (!value || typeof value !== 'object') return false;
  const message = value as Partial<AnalyticsChannelMessage>;
  if (message.type === 'reset') return true;
  return message.type === 'event' && isAnalyticsEvent(message.event);
}
