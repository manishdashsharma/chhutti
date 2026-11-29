const DEFAULT_SETTINGS = { shiftMinutes: 480, graceMinutes: 5 };
const ALARM_END = 'chhutti-end';
const ALARM_TICK = 'chhutti-tick';
const MINUTE = 60000;

const isSameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();

const getState = async () => {
  const { settings, session } = await chrome.storage.local.get(['settings', 'session']);
  const staleDone = session?.status === 'done' && !isSameDay(session.endsAt, Date.now());
  return {
    settings: { ...DEFAULT_SETTINGS, ...settings },
    session: staleDone ? null : session || null,
  };
};

const saveSettings = (settings) => chrome.storage.local.set({ settings });

const formatBadge = (session) => {
  if (!session) return '';
  if (session.status === 'done') return 'GO';
  const left = Math.max(0, Math.ceil((session.endsAt - Date.now()) / MINUTE));
  return left >= 60 ? `${Math.floor(left / 60)}h` : `${left}m`;
};

const refreshBadge = async () => {
  const { session } = await getState();
  const done = session?.status === 'done';
  await chrome.action.setBadgeBackgroundColor({ color: done ? '#7EE8C4' : '#FFD23F' });
  await chrome.action.setBadgeTextColor({ color: '#111111' });
  await chrome.action.setBadgeText({ text: formatBadge(session) });
};

const scheduleAlarms = async (session) => {
  await chrome.alarms.create(ALARM_END, { when: session.endsAt });
  await chrome.alarms.create(ALARM_TICK, { periodInMinutes: 1 });
};

const startSession = async (settings) => {
  const startedAt = Date.now();
  const session = {
    startedAt,
    endsAt: startedAt + (settings.shiftMinutes + settings.graceMinutes) * MINUTE,
    shiftMinutes: settings.shiftMinutes,
    graceMinutes: settings.graceMinutes,
    status: 'running',
  };
  await chrome.storage.local.set({ session, settings });
  await scheduleAlarms(session);
  await refreshBadge();
  return session;
};

const stopSession = async () => {
  await chrome.storage.local.remove('session');
  await chrome.alarms.clearAll();
  await refreshBadge();
};

const formatDuration = (minutes) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!h) return `${m}m`;
  return m ? `${h}h ${m}m` : `${h}h`;
};

const formatClock = (timestamp) =>
  new Date(timestamp).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

export {
  ALARM_END,
  ALARM_TICK,
  MINUTE,
  getState,
  saveSettings,
  startSession,
  stopSession,
  scheduleAlarms,
  refreshBadge,
  formatDuration,
  formatClock,
};
