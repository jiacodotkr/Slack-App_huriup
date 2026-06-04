const messages = [
  { text: '🦴 허리 펴세요! 후리가 걱정돼요 🥺', emoji: ':bone:' },
  { text: '🪑 지금 자세 어때요? 척추를 쭉 세워봐요!', emoji: ':chair:' },
  { text: '💪 어깨 뒤로! 턱 당기고! 허리 탁 펴봐요!', emoji: ':muscle:' },
  { text: '🧘 잠깐, 심호흡 한 번 하면서 허리 쭉 펴봐요~', emoji: ':person_in_lotus_position:' },
  { text: '⚡ 자세 교정 타임! 지금 바로 허리 세우기 3초!', emoji: ':zap:' },
  { text: '🌟 후리: "나처럼 곧게 펴봐요!" 후리는 항상 바른 자세예요 😤', emoji: ':star:' },
  { text: '🔔 알림: 허리가 굽어 있을 가능성 99%... 지금 펴주세요!', emoji: ':bell:' },
  { text: '🤸 스트레칭 타임! 두 팔 위로 쭉 뻗고 허리 펴봐요!', emoji: ':person_cartwheeling:' },
  { text: '💙 후리가 말해요: "30분마다 자세 체크! 나는 항상 응원해요!"', emoji: ':blue_heart:' },
  { text: '🎯 목표: 지금 이 순간 바른 자세! 할 수 있어요!', emoji: ':dart:' },
];

function getRandomMessage() {
  return messages[Math.floor(Math.random() * messages.length)];
}

module.exports = { getRandomMessage };
