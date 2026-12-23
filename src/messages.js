// {min} 자리에 사용자가 설정한 알림 간격(분)이 들어간다
const messages = [
  { text: '🦴 허리 펴세요! 후리가 걱정돼요 🥺', emoji: ':bone:' },
  { text: '🪑 지금 자세 어때요? 척추를 쭉 세워봐요!', emoji: ':chair:' },
  { text: '💪 어깨 뒤로! 턱 당기고! 허리 탁 펴봐요!', emoji: ':muscle:' },
  { text: '🧘 잠깐, 심호흡 한 번 하면서 허리 쭉 펴봐요~', emoji: ':person_in_lotus_position:' },
  { text: '⚡ 자세 교정 타임! 지금 바로 허리 세우기 3초!', emoji: ':zap:' },
  { text: '🌟 후리: "나처럼 곧게 펴봐요!" 후리는 항상 바른 자세예요 😤', emoji: ':star:' },
  { text: '🔔 알림: 허리가 굽어 있을 가능성 99%... 지금 펴주세요!', emoji: ':bell:' },
  { text: '🤸 스트레칭 타임! 두 팔 위로 쭉 뻗고 허리 펴봐요!', emoji: ':person_cartwheeling:' },
  { text: '💙 후리가 말해요: "{min}분마다 자세 체크! 나는 항상 응원해요!"', emoji: ':blue_heart:' },
  { text: '🎯 목표: 지금 이 순간 바른 자세! 할 수 있어요!', emoji: ':dart:' },
];

function getRandomMessage(intervalMinutes = 30) {
  const msg = messages[Math.floor(Math.random() * messages.length)];
  return { ...msg, text: msg.text.replace('{min}', String(intervalMinutes)) };
}

// 개인 알림(remind) 문구 — label에 어떤 내용이 와도 자연스러워야 함
const reminderTemplates = [
  (label) => `💙 후리: "*${label}* 시간이에요! 나만 믿고 잊고 있었죠? 😤"`,
  (label) => `⏰ 딩동딩동~ *${label}* 할 시간! 후리가 콕 찔러드려요 🦴`,
  (label) => `🔔 알림: *${label}* 잊었을 가능성 99%... 지금 바로 고고!`,
  (label) => `🌟 후리: "*${label}*! 지금 하면 3초 컷, 미루면 야근 컷!"`,
  (label) => `🥺 후리가 조심스럽게... *${label}* 시간이라고 말해봐요...`,
];

function getRandomReminderMessage(label) {
  const template = reminderTemplates[Math.floor(Math.random() * reminderTemplates.length)];
  return template(label);
}

module.exports = { getRandomMessage, getRandomReminderMessage };
