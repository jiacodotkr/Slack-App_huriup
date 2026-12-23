// 한국 공휴일 판단 (「관공서의 공휴일에 관한 규정」 기준, 대체공휴일 포함)
// - 양력 고정 공휴일 + 음력 공휴일(설날·추석·부처님오신날)을 직접 계산한다.
// - 선거일·임시공휴일처럼 미리 계산할 수 없는 날은 환경변수 EXTRA_HOLIDAYS 로 추가한다.
//   예) EXTRA_HOLIDAYS=2028-04-12,2027-10-01
const KoreanLunarCalendar = require('korean-lunar-calendar');

const pad = (n) => String(n).padStart(2, '0');
const key = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;

// key(YYYY-MM-DD) <-> UTC 기준 Date (요일 계산·날짜 더하기용)
const toDate = (k) => new Date(`${k}T00:00:00Z`);
const toKey = (dt) => key(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
const addDays = (k, n) => {
  const dt = toDate(k);
  dt.setUTCDate(dt.getUTCDate() + n);
  return toKey(dt);
};
const weekday = (k) => toDate(k).getUTCDay(); // 0=일, 6=토

function lunarToSolar(year, month, day) {
  const cal = new KoreanLunarCalendar();
  cal.setLunarDate(year, month, day, false);
  const s = cal.getSolarCalendar();
  return key(s.year, s.month, s.day);
}

// 대체공휴일 규칙
// - NONE: 대체공휴일 없음 (신정, 현충일)
// - SUNDAY_BLOCK: 설날·추석 연휴가 일요일이나 다른 공휴일과 겹치면 연휴 다음 첫 평일
// - WEEKEND: 토·일요일이나 다른 공휴일과 겹치면 다음 첫 평일
const RULE = { NONE: 'none', SUNDAY_BLOCK: 'sundayBlock', WEEKEND: 'weekend' };

function baseHolidays(year) {
  const list = [];
  const add = (k, name, rule, blockEnd) => list.push({ key: k, name, rule, blockEnd });

  add(key(year, 1, 1), '신정', RULE.NONE);
  add(key(year, 3, 1), '삼일절', RULE.WEEKEND);
  add(key(year, 5, 5), '어린이날', RULE.WEEKEND);
  add(key(year, 6, 6), '현충일', RULE.NONE);
  add(key(year, 8, 15), '광복절', RULE.WEEKEND);
  add(key(year, 10, 3), '개천절', RULE.WEEKEND);
  add(key(year, 10, 9), '한글날', RULE.WEEKEND);
  add(key(year, 12, 25), '기독탄신일', RULE.WEEKEND);

  // 2027년부터 노동절·제헌절이 공휴일로 지정됨 (2027년 월력요항)
  if (year >= 2027) {
    add(key(year, 5, 1), '노동절', RULE.WEEKEND);
    add(key(year, 7, 17), '제헌절', RULE.WEEKEND);
  }

  add(lunarToSolar(year, 4, 8), '부처님오신날', RULE.WEEKEND);

  // 설날·추석: 당일 기준 전날~다음날 3일 연휴
  for (const [name, m, d] of [['설날', 1, 1], ['추석', 8, 15]]) {
    const day = lunarToSolar(year, m, d);
    const blockEnd = addDays(day, 1);
    for (const k of [addDays(day, -1), day, blockEnd]) add(k, name, RULE.SUNDAY_BLOCK, blockEnd);
  }
  return list;
}

function computeYear(year) {
  const base = baseHolidays(year);
  const byDate = new Map();
  for (const h of base) {
    if (!byDate.has(h.key)) byDate.set(h.key, []);
    byDate.get(h.key).push(h);
  }

  // 날짜별로 "잃어버린 휴일 수"를 세고, 대체공휴일이 시작될 기준일(anchor)을 정한다
  const needs = []; // { anchor }
  for (const [k, hs] of byDate) {
    const wd = weekday(k);
    const eligible = hs.filter((h) => h.rule !== RULE.NONE);
    if (eligible.length === 0) continue;

    let lost = 0;
    const weekendHit = eligible.some((h) =>
      (h.rule === RULE.WEEKEND && (wd === 0 || wd === 6)) ||
      (h.rule === RULE.SUNDAY_BLOCK && wd === 0));
    if (weekendHit) lost += 1;
    if (hs.length > 1) lost += hs.length - 1; // 공휴일끼리 겹침

    const block = eligible.find((h) => h.rule === RULE.SUNDAY_BLOCK);
    const anchor = block ? block.blockEnd : k;
    for (let i = 0; i < lost; i++) needs.push({ anchor });
  }

  const result = new Map(base.map((h) => [h.key, h.name]));
  needs.sort((a, b) => a.anchor.localeCompare(b.anchor));
  for (const { anchor } of needs) {
    let d = addDays(anchor, 1);
    while (weekday(d) === 0 || weekday(d) === 6 || result.has(d)) d = addDays(d, 1);
    result.set(d, '대체공휴일');
  }
  return result;
}

const cache = new Map();
function holidaysOf(year) {
  if (!cache.has(year)) cache.set(year, computeYear(year));
  return cache.get(year);
}

function extraHolidays() {
  return new Set(
    (process.env.EXTRA_HOLIDAYS || '')
      .split(',')
      .map((s) => s.trim())
      .filter((s) => /^\d{4}-\d{2}-\d{2}$/.test(s))
  );
}

// 오늘(KST) 날짜 문자열 YYYY-MM-DD
function todayKST(now = new Date()) {
  return toKey(new Date(now.getTime() + 9 * 60 * 60 * 1000));
}

// 주어진 날짜(YYYY-MM-DD, 기본: 오늘 KST)가 공휴일인지
function isHoliday(k = todayKST()) {
  if (extraHolidays().has(k)) return true;
  return holidaysOf(Number(k.slice(0, 4))).has(k);
}

function holidayName(k = todayKST()) {
  if (extraHolidays().has(k)) return '추가 공휴일';
  return holidaysOf(Number(k.slice(0, 4))).get(k) || null;
}

module.exports = { isHoliday, holidayName, holidaysOf, todayKST };
