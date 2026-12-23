require('dotenv').config();
const { createApp } = require('./bot');
const { startHealthServer } = require('./server');
const { restoreReminders } = require('./scheduler');
const { restorePersonalReminders } = require('./reminders');
const store = require('./store');

(async () => {
  startHealthServer();
  const app = createApp();
  // 저장된 설정을 먼저 복구한 뒤 명령을 받기 시작한다
  // (복구 전에 들어온 명령이 저장소를 덮어쓰지 않도록)
  console.log(store.describe());
  await restoreReminders(app.client);
  await restorePersonalReminders(app.client);
  await app.start();
  console.log('🦴 허리 업 봇이 실행됐어요! /huriup start 로 알림을 시작하세요.');
})().catch((err) => {
  console.error('❌ 봇 시작 실패:', err.message);
  process.exit(1);
});
