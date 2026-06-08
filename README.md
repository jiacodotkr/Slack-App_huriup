# 허리 업 🦴

자세 교정 알림 Slack 봇입니다. 설정한 간격마다 DM으로 허리 스트레칭을 알려줍니다.

---

## 사용법

슬랙에서 `/huriup` 명령어로 사용합니다.

### 알림 시작

```
/huriup start [분]
/huriup [분]
```

- 기본값: 30분
- 예시: `/huriup start 15` 또는 `/huriup 15`

### 알림 중지

```
/huriup stop
```

### 현재 상태 확인

```
/huriup status
```

---

## 알림 시간대

**평일(월~금) 09:00 ~ 18:00 (KST)** 에만 알림이 발송됩니다.

---

## 권장 간격

| 간격 | 명령어 |
|------|--------|
| 3분 | `/huriup 3` |
| 5분 | `/huriup 5` |
| 10분 | `/huriup 10` |
| 15분 | `/huriup 15` |
| 30분 | `/huriup 30` |

> 60의 약수가 아닌 값(예: 7분)은 매 정시마다 간격이 약간 달라질 수 있습니다.

---

## 환경변수 설정

`.env.example`을 복사해 `.env`를 만들고 아래 값을 채워주세요.

```
SLACK_BOT_TOKEN=xoxb-...
SLACK_SIGNING_SECRET=...
SLACK_APP_TOKEN=xapp-...
PORT=3000
```

---

## 로컬 실행

```bash
npm install
npm run dev
```
