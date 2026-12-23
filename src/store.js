// 알림 설정 저장소
// - UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN 이 있으면 Upstash Redis(외부)에 저장한다.
//   → Render 무료 플랜처럼 재시작 때 서버 파일이 지워져도 설정이 남는다.
// - 없으면 data/*.json 파일에 저장한다 (로컬 실행용).
const fs = require('fs');
const path = require('path');

const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;
const useRedis = Boolean(REDIS_URL && REDIS_TOKEN);
const KEY_PREFIX = 'huriup:';
const DATA_DIR = path.join(__dirname, '../data');

async function redis(command) {
  const res = await fetch(REDIS_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${REDIS_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(command),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.error) throw new Error(body.error || `HTTP ${res.status}`);
  return body.result;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 시작할 때 한 번 읽는다. 외부 저장소를 못 읽으면 빈 값으로 시작하지 않고 멈춘다.
// (빈 값으로 시작하면 다음 저장 때 기존 설정을 덮어써 버리기 때문)
async function load(name) {
  if (!useRedis) {
    try {
      return JSON.parse(fs.readFileSync(path.join(DATA_DIR, `${name}.json`), 'utf8'));
    } catch {
      return {};
    }
  }

  let lastErr;
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      const raw = await redis(['GET', KEY_PREFIX + name]);
      return raw ? JSON.parse(raw) : {};
    } catch (err) {
      lastErr = err;
      console.error(`설정 불러오기 실패 (${name}, ${attempt}/5):`, err.message);
      await sleep(attempt * 2000);
    }
  }
  throw new Error(`설정을 불러오지 못해 시작을 멈춥니다 (${name}): ${lastErr.message}`);
}

// 저장은 순서대로 처리한다 (늦게 보낸 저장이 먼저 끝나 옛 값으로 덮어쓰는 일 방지)
const queues = new Map();
function save(name, data) {
  const json = JSON.stringify(data);
  const prev = queues.get(name) || Promise.resolve();
  const next = prev.then(async () => {
    try {
      if (useRedis) {
        await redis(['SET', KEY_PREFIX + name, json]);
      } else {
        fs.mkdirSync(DATA_DIR, { recursive: true });
        fs.writeFileSync(path.join(DATA_DIR, `${name}.json`), json);
      }
    } catch (err) {
      console.error(`설정 저장 실패 (${name}):`, err.message);
    }
  });
  queues.set(name, next);
  return next;
}

function describe() {
  return useRedis
    ? '💾 설정 저장소: Upstash Redis (재시작해도 유지)'
    : '⚠️ 설정 저장소: 서버 파일 (Render에서는 재시작 시 사라질 수 있어요. UPSTASH_REDIS_REST_URL/TOKEN 설정 권장)';
}

module.exports = { load, save, describe };
