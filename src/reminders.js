const cron = require('node-cron');
const fs = require('fs');
const path = require('path');
const { getRandomReminderMessage } = require('./messages');

const DATA_PATH = path.join(__dirname, '../data/reminders.json');
const MAX_PER_USER = 10;

// 요일: cron 기준 숫자 (0=일 ~ 6=토), 기본값은 평일
const WEEKDAYS = [1, 2, 3, 4, 5];

// userId -> [{ time, label, days, task }]
const userReminders = new Map();

function loadAll() {
  try {
    return JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
  } catch {
    return {};
  }
}

function persist() {
  const data = {};
  for (const [userId, list] of userReminders) {
    if (list.length > 0) {
      data[userId] = list.map(({ time, label, days }) => ({ time, label, days }));
    }
  }
  fs.mkdirSync(path.dirname(DATA_PATH), { recursive: true });
  fs.writeFileSync(DATA_PATH, JSON.stringify(data));
}

function scheduleTask(client, userId, time, label, days) {
  const [hour, minute] = time.split(':').map(Number);
  return cron.schedule(`${minute} ${hour} * * ${days.join(',')}`, async () => {
    try {
      await client.chat.postMessage({
        channel: userId,
        text: getRandomReminderMessage(label),
      });
    } catch (err) {
      console.error(`개인 알림 전송 실패 (${userId}):`, err.message);
    }
  }, { timezone: 'Asia/Seoul' });
}

function addReminder(client, userId, time, label, days = WEEKDAYS) {
  if (!/^([01]\d|2[0-3]):([0-5]\d)$/.test(time)) {
    return { ok: false, reason: '시간은 HH:MM 형식(00:00~23:59)으로 입력해주세요.' };
  }
  if (!Array.isArray(days) || days.length === 0 || days.some((d) => !Number.isInteger(d) || d < 0 || d > 6)) {
    return { ok: false, reason: '요일 형식이 올바르지 않아요.' };
  }
  const list = userReminders.get(userId) || [];
  if (list.length >= MAX_PER_USER) {
    return { ok: false, reason: `알림은 1인당 최대 ${MAX_PER_USER}개까지 등록할 수 있어요.` };
  }
  const task = scheduleTask(client, userId, time, label, days);
  list.push({ time, label, days, task });
  userReminders.set(userId, list);
  persist();
  return { ok: true };
}

function listReminders(userId) {
  return (userReminders.get(userId) || []).map(({ time, label, days }) => ({ time, label, days }));
}

// index는 1부터 시작 (list에 보여주는 번호와 동일)
function deleteReminder(userId, index) {
  const list = userReminders.get(userId) || [];
  if (!Number.isInteger(index) || index < 1 || index > list.length) return false;
  const [removed] = list.splice(index - 1, 1);
  removed.task.stop();
  persist();
  return true;
}

function restorePersonalReminders(client) {
  const data = loadAll();
  let count = 0;
  for (const [userId, items] of Object.entries(data)) {
    const list = [];
    for (const { time, label, days } of items) {
      const safeDays = Array.isArray(days) && days.length > 0 ? days : WEEKDAYS;
      try {
        list.push({ time, label, days: safeDays, task: scheduleTask(client, userId, time, label, safeDays) });
        count++;
      } catch (err) {
        console.error(`개인 알림 복구 실패, 건너뜀 (${userId}, ${time}):`, err.message);
      }
    }
    if (list.length > 0) userReminders.set(userId, list);
  }
  if (count > 0) console.log(`🔄 개인 알림 복구: ${count}건`);
}

module.exports = { addReminder, listReminders, deleteReminder, restorePersonalReminders, WEEKDAYS };
