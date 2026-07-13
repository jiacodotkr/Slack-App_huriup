const { getRandomMessage } = require('./messages');
const { loadJobs, saveJob, removeJob } = require('./store');

// 근무 시간: 09:00 ~ 18:00 KST (UTC+9)
const WORK_START = 9;
const WORK_END = 18;

function isWorkHours() {
  const now = new Date();
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  const day = kst.getUTCDay(); // 0=일, 6=토
  const hour = kst.getUTCHours();
  return day >= 1 && day <= 5 && hour >= WORK_START && hour < WORK_END;
}

// userId -> { timer, intervalMinutes, stopped }
const userJobs = new Map();

function startReminder(client, userId, intervalMinutes) {
  stopReminder(userId);

  const intervalMs = intervalMinutes * 60 * 1000;
  // 60의 약수 간격(5,10,15,30분 등)은 정각 기준(:00/:30 등)으로 정렬해 발송
  const aligned = 60 % intervalMinutes === 0;
  const job = { timer: null, intervalMinutes, stopped: false };

  const send = async () => {
    if (!isWorkHours()) return;
    try {
      const msg = getRandomMessage();
      await client.chat.postMessage({
        channel: userId,
        text: msg.text,
      });
    } catch (err) {
      console.error(`허리 알림 전송 실패 (${userId}):`, err.message);
    }
  };

  const nextDelay = () =>
    aligned ? intervalMs - (Date.now() % intervalMs) : intervalMs;

  const scheduleNext = () => {
    job.timer = setTimeout(async () => {
      await send();
      if (!job.stopped) scheduleNext();
    }, nextDelay());
  };
  scheduleNext();

  userJobs.set(userId, job);
  saveJob(userId, intervalMinutes);
}

function stopReminder(userId) {
  const existing = userJobs.get(userId);
  if (existing) {
    existing.stopped = true;
    clearTimeout(existing.timer);
    userJobs.delete(userId);
  }
  removeJob(userId);
}

function restoreReminders(client) {
  const jobs = loadJobs();
  for (const [userId, intervalMinutes] of Object.entries(jobs)) {
    startReminder(client, userId, intervalMinutes);
  }
  const count = Object.keys(jobs).length;
  if (count > 0) console.log(`🔄 알림 복구: ${count}명`);
}

function getStatus(userId) {
  return userJobs.get(userId) || null;
}

module.exports = { startReminder, stopReminder, getStatus, restoreReminders };
