const cron = require('node-cron');
const { getRandomMessage } = require('./messages');

// userId -> { task, intervalMinutes }
const userJobs = new Map();

function startReminder(client, userId, intervalMinutes) {
  stopReminder(userId);

  const cronExpr = `*/${intervalMinutes} * * * *`;

  const task = cron.schedule(cronExpr, async () => {
    const msg = getRandomMessage();
    await client.chat.postMessage({
      channel: userId,
      text: msg.text,
    });
  });

  userJobs.set(userId, { task, intervalMinutes });
}

function stopReminder(userId) {
  const existing = userJobs.get(userId);
  if (existing) {
    existing.task.destroy();
    userJobs.delete(userId);
  }
}

function getStatus(userId) {
  return userJobs.get(userId) || null;
}

module.exports = { startReminder, stopReminder, getStatus };
