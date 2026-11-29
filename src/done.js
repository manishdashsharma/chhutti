import { createAvatar } from './onee/onee.js';
import { getState, formatDuration, formatClock } from './store.js';

createAvatar(document.getElementById('onee'), { animation: 'celebrate', autoplay: true, size: '100%' });

const { session } = await getState();
if (session) {
  document.getElementById('startAt').textContent = formatClock(session.startedAt);
  document.getElementById('worked').textContent = formatDuration(
    session.shiftMinutes + session.graceMinutes,
  );
}

document.getElementById('byeBtn').addEventListener('click', () => window.close());
