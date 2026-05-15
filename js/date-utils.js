const DOW = ["일", "월", "화", "수", "목", "금", "토"];

export function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseISODate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** 검색기간 시작: 현재월 1일 */
export function defaultPeriodStart(reference = new Date()) {
  return toISODate(new Date(reference.getFullYear(), reference.getMonth(), 1));
}

/** 검색기간 종료: 현재월 + 3개월 말일 */
export function defaultPeriodEnd(reference = new Date()) {
  const end = new Date(reference.getFullYear(), reference.getMonth() + 4, 0);
  return toISODate(end);
}

export function daysBetween(startISO, endISO) {
  const start = parseISODate(startISO);
  const end = parseISODate(endISO);
  return Math.round((end - start) / 86400000) + 1;
}

export function eachDay(startISO, endISO) {
  const days = [];
  const current = parseISODate(startISO);
  const end = parseISODate(endISO);
  while (current <= end) {
    days.push({
      iso: toISODate(current),
      date: new Date(current),
      dow: current.getDay(),
      isWeekend: current.getDay() === 0 || current.getDay() === 6,
      isToday: toISODate(current) === toISODate(new Date()),
    });
    current.setDate(current.getDate() + 1);
  }
  return days;
}

export function monthSpans(days) {
  const spans = [];
  let current = null;
  for (const day of days) {
    const key = day.iso.slice(0, 7);
    if (!current || current.key !== key) {
      current = { key, label: formatMonthLabel(day.date), count: 1 };
      spans.push(current);
    } else {
      current.count += 1;
    }
  }
  return spans;
}

function formatMonthLabel(date) {
  return `${date.getFullYear()}년 ${date.getMonth() + 1}월`;
}

export function formatDisplayRange(startISO, endISO) {
  return `${startISO} ~ ${endISO}`;
}

export function formatShortRange(startISO, endISO) {
  return `${startISO.replace(/-/g, ".")} — ${endISO.replace(/-/g, ".")}`;
}

export function dayLabel(date) {
  return DOW[date.getDay()];
}

export function clampTaskToPeriod(taskStart, taskEnd, periodStart, periodEnd) {
  const start = taskStart < periodStart ? periodStart : taskStart;
  const end = taskEnd > periodEnd ? periodEnd : taskEnd;
  if (start > end) return null;
  return { start, end };
}

export function offsetDays(periodStartISO, targetISO) {
  const start = parseISODate(periodStartISO);
  const target = parseISODate(targetISO);
  return Math.round((target - start) / 86400000);
}
