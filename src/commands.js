const { startReminder, stopReminder, getStatus } = require('./scheduler');
const { addReminder, listReminders, deleteReminder, WEEKDAYS } = require('./reminders');

// 요일 한글 <-> cron 숫자 (0=일 ~ 6=토)
const DAY_NUM = { 일: 0, 월: 1, 화: 2, 수: 3, 목: 4, 금: 5, 토: 6 };
const DAY_ORDER = ['월', '화', '수', '목', '금', '토', '일'];

// '평일' | '매일' | '월수금' 같은 요일 토큰 -> cron 숫자 배열 (아니면 null)
// 주말(토·일)에는 알림을 보내지 않으므로 '매일'도 평일로, 토·일은 빼고 저장한다
function parseDays(token) {
  if (token === '평일' || token === '매일') return WEEKDAYS;
  if (/^[월화수목금토일]+$/.test(token)) {
    return [...new Set([...token].map((ch) => DAY_NUM[ch]))]
      .filter((d) => d !== 0 && d !== 6)
      .sort((a, b) => a - b);
  }
  return null;
}

function formatDays(days) {
  days = days.filter((d) => d !== 0 && d !== 6);
  if (days.length === 5 && WEEKDAYS.every((d) => days.includes(d))) return '평일';
  return DAY_ORDER.filter((ch) => days.includes(DAY_NUM[ch])).join('');
}

function registerCommands(app) {
  // /huriup start [분]                  - 알림 시작 (기본 30분)
  // /huriup stop                        - 알림 중지
  // /huriup status                      - 현재 상태 확인
  // /huriup remind [요일] HH:MM 내용    - 개인 알림 등록 (요일 생략 시 평일)
  // /huriup remind list                 - 개인 알림 목록
  // /huriup remind delete 번호          - 개인 알림 삭제
  app.command('/huriup', async ({ command, ack, respond, client }) => {
    await ack();

    const args = command.text.trim().split(/\s+/);
    let action = args[0]?.toLowerCase();
    const userId = command.user_id;

    // "/huriup 15" 형태 처리 — 숫자만 오면 start로 취급
    let directMinutes = null;
    if (action && !isNaN(parseInt(action))) {
      directMinutes = parseInt(action);
      action = 'start';
    }

    if (!action || action === 'start') {
      const minutes = directMinutes ?? (parseInt(args[1]) || 30);

      if (isNaN(minutes) || minutes < 1 || minutes > 480) {
        await respond('⚠️ 알림 간격은 1~480분 사이로 입력해주세요.\n사용법: `/huriup start 30`');
        return;
      }

      startReminder(client, userId, minutes);
      await respond(`✅ 허리 업 알림 시작! *${minutes}분*마다 DM으로 알려드릴게요 🦴\n\`/huriup stop\` 으로 중지할 수 있어요.`);
      return;
    }

    if (action === 'stop') {
      stopReminder(userId);
      await respond('🛑 허리 업 알림을 중지했어요. 그래도 허리는 펴주세요! 💙');
      return;
    }

    if (action === 'remind') {
      const sub = args[1]?.toLowerCase();

      if (sub === 'list') {
        const items = listReminders(userId);
        if (items.length === 0) {
          await respond('📭 등록된 개인 알림이 없어요.\n`/huriup remind 14:00 약 먹기` 처럼 등록해보세요!');
        } else {
          const lines = items.map((r, i) => `${i + 1}. ${formatDays(r.days)} *${r.time}* — ${r.label}`);
          await respond(`⏰ *등록된 개인 알림*\n${lines.join('\n')}\n\n\`/huriup remind delete 번호\` 로 삭제할 수 있어요.`);
        }
        return;
      }

      if (sub === 'delete') {
        const index = parseInt(args[2]);
        if (deleteReminder(userId, index)) {
          await respond(`🗑️ ${index}번 알림을 삭제했어요.`);
        } else {
          await respond('⚠️ 삭제할 알림 번호를 확인해주세요.\n`/huriup remind list` 로 번호를 볼 수 있어요.');
        }
        return;
      }

      // [요일] HH:MM 내용 — 요일 생략 시 평일
      let rest = args.slice(1);
      let days = WEEKDAYS;
      const parsedDays = parseDays(rest[0] || '');
      if (parsedDays) {
        if (parsedDays.length === 0) {
          await respond('⚠️ 주말(토·일)과 공휴일에는 알림이 가지 않아요. 월~금 중에서 골라주세요!\n예: `/huriup remind 월수금 14:00 약 먹기`');
          return;
        }
        days = parsedDays;
        rest = rest.slice(1);
      }

      const timeMatch = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(rest[0] || '');
      const label = rest.slice(1).join(' ');
      if (!timeMatch || !label) {
        await respond(
          '*개인 알림 사용법* ⏰\n' +
          '• `/huriup remind 14:00 약 먹기` — 평일 14:00에 DM 알림\n' +
          '• `/huriup remind 월수금 14:00 약 먹기` — 원하는 요일만\n' +
          '• 주말·공휴일에는 알림이 가지 않아요\n' +
          '• `/huriup remind list` — 내 알림 목록\n' +
          '• `/huriup remind delete 번호` — 알림 삭제'
        );
        return;
      }

      const time = `${timeMatch[1].padStart(2, '0')}:${timeMatch[2]}`;
      const result = addReminder(client, userId, time, label, days);
      if (!result.ok) {
        await respond(`⚠️ ${result.reason}`);
        return;
      }
      await respond(`✅ ${formatDays(days)} *${time}* 에 "*${label}*" 알림을 DM으로 보내드릴게요! ⏰\n\`/huriup remind list\` 로 확인할 수 있어요.`);
      return;
    }

    if (action === 'status') {
      const status = getStatus(userId);
      if (status) {
        await respond(`📊 현재 *${status.intervalMinutes}분*마다 알림이 오고 있어요!\n\`/huriup stop\` 으로 중지할 수 있어요.`);
      } else {
        await respond('😴 현재 알림이 꺼져 있어요.\n\`/huriup start 30\` 으로 시작해보세요!');
      }
      return;
    }

    await respond(
      '*허리 업 사용법* 🦴\n' +
      '• `/huriup start [분]` — 알림 시작 (기본: 30분)\n' +
      '• `/huriup stop` — 알림 중지\n' +
      '• `/huriup status` — 현재 상태 확인\n' +
      '• `/huriup remind [요일] 14:00 약 먹기` — 개인 알림 (기본: 평일, 예: 월수금 / 주말·공휴일 제외)\n' +
      '• `/huriup remind list` / `remind delete 번호` — 개인 알림 관리'
    );
  });
}

module.exports = { registerCommands };
