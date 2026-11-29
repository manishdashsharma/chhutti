import { createAvatar } from './onee/onee.js';
import {
  MINUTE,
  getState,
  saveSettings,
  startSession,
  stopSession,
  formatDuration,
  formatClock,
} from './store.js';

const $ = (id) => document.getElementById(id);
const panels = { setup: $('setup'), running: $('running'), done: $('done') };
const avatar = createAvatar($('onee'), { animation: 'idle', autoplay: true, size: '100%' });

const LIMITS = { shift: [60, 840], grace: [0, 60] };
let state = { settings: null, session: null };
let currentMood = 'idle';
let pokeTimer = null;

const setMood = (mood) => {
  if (mood === currentMood || pokeTimer) return;
  currentMood = mood;
  avatar.play(mood);
};

const say = (text) => {
  if ($('bubble').textContent !== text) $('bubble').textContent = text;
};

const showPanel = (name) => {
  Object.entries(panels).forEach(([key, el]) => {
    el.hidden = key !== name;
  });
  document.body.dataset.mode = name;
};

const pad = (n) => String(n).padStart(2, '0');

const formatCountdown = (ms) => {
  const total = Math.max(0, Math.floor(ms / 1000));
  return `${pad(Math.floor(total / 3600))}:${pad(Math.floor((total % 3600) / 60))}:${pad(total % 60)}`;
};

const runningLine = (leftMinutes, progress) => {
  if (leftMinutes <= 15) return 'Bag pack karna shuru karo 🎒';
  if (leftMinutes <= 60) return 'Bas thoda sa aur... 🏃';
  if (progress >= 0.5) return 'Aadha din done! Paani piyo 💧';
  if (progress >= 0.25) return 'Chai break banta hai ☕';
  return 'Focus mode on 💻 time ka tension Onee ka';
};

const renderSetup = () => {
  const { shiftMinutes, graceMinutes } = state.settings;
  $('shiftValue').textContent = formatDuration(shiftMinutes);
  $('graceValue').textContent = formatDuration(graceMinutes);
  document.querySelectorAll('.chip').forEach((chip) => {
    chip.classList.toggle('active', Number(chip.dataset.minutes) === shiftMinutes);
  });
  const notifyAt = Date.now() + (shiftMinutes + graceMinutes) * MINUTE;
  $('previewHint').textContent = `Abhi start kiya toh ${formatClock(notifyAt)} pe Onee bulayega`;
  say('Hiii! Office pahunch gaye? Start dabao ✨');
  setMood('idle');
};

const renderRunning = () => {
  const { startedAt, endsAt } = state.session;
  const now = Date.now();
  const progress = Math.min(1, (now - startedAt) / (endsAt - startedAt));
  const leftMinutes = Math.ceil((endsAt - now) / MINUTE);
  $('countdown').textContent = formatCountdown(endsAt - now);
  $('barFill').style.width = `${(progress * 100).toFixed(2)}%`;
  $('startAt').textContent = formatClock(startedAt);
  $('endAt').textContent = formatClock(endsAt);
  say(runningLine(leftMinutes, progress));
  setMood(leftMinutes <= 60 ? 'excited' : 'working');
};

const renderDone = () => {
  const { startedAt, endsAt } = state.session;
  const extra = Math.max(0, Math.floor((Date.now() - endsAt) / MINUTE));
  const extraText = extra ? ` · ${formatDuration(extra)} extra ho gaye 👀` : '';
  $('doneHint').textContent = `${formatClock(startedAt)} se kaam chal raha tha${extraText}`;
  say('Ghar chalo! Kal milte hain 🏠');
  setMood('celebrate');
};

const render = () => {
  const { session } = state;
  if (!session) {
    showPanel('setup');
    renderSetup();
    return;
  }
  const finished = session.status === 'done' || Date.now() >= session.endsAt;
  if (finished) {
    showPanel('done');
    renderDone();
    return;
  }
  showPanel('running');
  renderRunning();
};

const updateSettings = async (patch) => {
  state = { ...state, settings: { ...state.settings, ...patch } };
  render();
  await saveSettings(state.settings);
};

const clamp = (value, [min, max]) => Math.min(max, Math.max(min, value));

$('chips').addEventListener('click', (event) => {
  const chip = event.target.closest('.chip');
  if (chip) updateSettings({ shiftMinutes: Number(chip.dataset.minutes) });
});

document.querySelectorAll('.step').forEach((btn) => {
  btn.addEventListener('click', () => {
    const { field, delta } = btn.dataset;
    const key = field === 'shift' ? 'shiftMinutes' : 'graceMinutes';
    updateSettings({ [key]: clamp(state.settings[key] + Number(delta), LIMITS[field]) });
  });
});

$('startBtn').addEventListener('click', async () => {
  const session = await startSession(state.settings);
  state = { ...state, session };
  render();
});

const reset = async () => {
  await stopSession();
  state = { ...state, session: null };
  render();
};

$('stopBtn').addEventListener('click', () => {
  if ($('stopBtn').dataset.armed) {
    reset();
    return;
  }
  $('stopBtn').dataset.armed = '1';
  $('stopBtn').textContent = 'Pakka? Dubara dabao';
  setTimeout(() => {
    delete $('stopBtn').dataset.armed;
    $('stopBtn').textContent = 'Reset karo';
  }, 2500);
});

$('newDayBtn').addEventListener('click', reset);

$('onee').addEventListener('click', () => {
  clearTimeout(pokeTimer);
  pokeTimer = setTimeout(() => {
    pokeTimer = null;
    avatar.play(currentMood);
  }, 2600);
  avatar.play('laughing');
});

chrome.storage.onChanged.addListener(async () => {
  state = await getState();
  render();
});

state = await getState();
render();
setInterval(render, 1000);
