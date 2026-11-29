import {
  ALARM_END,
  ALARM_TICK,
  getState,
  scheduleAlarms,
  refreshBadge,
  formatDuration,
} from './store.js';

const DONE_URL = chrome.runtime.getURL('done.html');

const playChime = async () => {
  if (await chrome.offscreen.hasDocument()) await chrome.offscreen.closeDocument();
  await chrome.offscreen.createDocument({
    url: 'offscreen.html',
    reasons: ['AUDIO_PLAYBACK'],
    justification: 'Play the chhutti chime when the shift ends',
  });
};

const openDoneWindow = async () => {
  const [existing] = await chrome.runtime.getContexts({
    contextTypes: ['TAB'],
    documentUrls: [DONE_URL],
  });
  if (existing) {
    await chrome.windows.update(existing.windowId, { focused: true });
    return;
  }
  await chrome.windows.create({ url: DONE_URL, type: 'popup', width: 400, height: 560, focused: true });
};

const finishSession = async () => {
  const { session } = await getState();
  if (!session || session.status !== 'running') return;
  await chrome.storage.local.set({ session: { ...session, status: 'done' } });
  await chrome.alarms.clear(ALARM_TICK);
  await refreshBadge();
  const worked = formatDuration(session.shiftMinutes + session.graceMinutes);
  chrome.notifications.create('chhutti-done', {
    type: 'basic',
    iconUrl: 'icons/icon-128.png',
    title: 'Chhutti ho gayi! 🎉',
    message: `${worked} ho gaye. Laptop band karo, ghar chalo 🏠`,
    priority: 2,
    requireInteraction: true,
    silent: true,
  });
  await Promise.all([playChime(), openDoneWindow()]);
};

const syncSession = async () => {
  const { session } = await getState();
  if (session?.status === 'running') {
    if (Date.now() >= session.endsAt) {
      await finishSession();
      return;
    }
    await scheduleAlarms(session);
  }
  await refreshBadge();
};

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === ALARM_END) {
    await finishSession();
    return;
  }
  if (alarm.name === ALARM_TICK) {
    const { session } = await getState();
    if (session?.status === 'running' && Date.now() >= session.endsAt) {
      await finishSession();
      return;
    }
    await refreshBadge();
  }
});

chrome.notifications.onClicked.addListener(async (id) => {
  if (id !== 'chhutti-done') return;
  chrome.notifications.clear(id);
  await openDoneWindow();
});

chrome.runtime.onStartup.addListener(syncSession);
chrome.runtime.onInstalled.addListener(syncSession);
