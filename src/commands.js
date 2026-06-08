const { startReminder, stopReminder, getStatus } = require('./scheduler');

function registerCommands(app) {
  // /huriup start [분] - 알림 시작 (기본 30분)
  // /huriup stop     - 알림 중지
  // /huriup status   - 현재 상태 확인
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
      '• `/huriup status` — 현재 상태 확인'
    );
  });
}

module.exports = { registerCommands };
