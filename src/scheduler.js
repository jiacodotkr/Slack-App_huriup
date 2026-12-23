const { getRandomMessage } = require('./messages');
const store = require('./store');
const { isHoliday, todayKST } = require('./holidays');

// 근무 시간: 09:00 ~ 18:00 KST (UTC+9), 공휴일 제외 (점심시간에도 보냄)
const WORK_START = 9;
const WORK_END = 18;

function isWorkHours() {
  const now = new Date();
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  const day = kst.getUTCDay(); // 0=일, 6=토
  const hour = kst.getUTCHours();
  if (day < 1 || day > 5) return false;
  if (hour < WORK_START || hour >= WORK_END) return false;
  return !isHoliday(todayKST(now));
}

// userId -> { timer, intervalMinutes, stopped }
const userJobs = new Map();

// 저장용: userId -> intervalMinutes
function persist() {
  const data = {};
  for (const [userId, job] of userJobs) data[userId] = job.intervalMinutes;
  store.save('jobs', data);
}

function startReminder(client, userId, intervalMinutes, { save = true } = {}) {
  clearJob(userId);

  const intervalMs = intervalMinutes * 60 * 1000;
  // 60의 약수 간격(5,10,15,30분 등)은 정각 기준(:00/:30 등)으로 정렬해 발송
  const aligned = 60 % intervalMinutes === 0;
  const job = { timer: null, intervalMinutes, stopped: false };

  const send = async () => {
    if (!isWorkHours()) return;
    try {
      const msg = getRandomMessage(intervalMinutes);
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
  if (save) persist();
}

function clearJob(userId) {
  const existing = userJobs.get(userId);
  if (existing) {
    existing.stopped = true;
    clearTimeout(existing.timer);
    userJobs.delete(userId);
  }
}

function stopReminder(userId) {
  clearJob(userId);
  persist();
}

async function restoreReminders(client) {
  const jobs = await store.load('jobs');
  for (const [userId, intervalMinutes] of Object.entries(jobs)) {
    startReminder(client, userId, intervalMinutes, { save: false });
  }
  const count = Object.keys(jobs).length;
  if (count > 0) console.log(`🔄 알림 복구: ${count}명`);
}

function getStatus(userId) {
  return userJobs.get(userId) || null;
}

module.exports = { startReminder, stopReminder, getStatus, restoreReminders, isWorkHours };
