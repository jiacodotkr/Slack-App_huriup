require('dotenv').config();
const { createApp } = require('./bot');
const { startHealthServer } = require('./server');
const { restoreReminders } = require('./scheduler');
const { restorePersonalReminders } = require('./reminders');

(async () => {
  startHealthServer();
  const app = createApp();
  await app.start();
  restoreReminders(app.client);
  restorePersonalReminders(app.client);
  console.log('🦴 허리 업 봇이 실행됐어요! /huriup start 로 알림을 시작하세요.');
})();
