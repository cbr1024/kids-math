export const year = 2027;
export const months = [
  { number: 1, description: '1학년 복습' },
  { number: 2, description: '2학년 준비' },
];

export const schoolDays = [];
for (const month of months) {
  const lastDay = new Date(Date.UTC(year, month.number, 0)).getUTCDate();
  for (let day = 1; day <= lastDay; day += 1) {
    const weekday = new Date(Date.UTC(year, month.number - 1, day)).getUTCDay();
    if (weekday === 0 || weekday === 6) continue;
    schoolDays.push({
      index: schoolDays.length,
      year,
      month: month.number,
      day,
      weekday: '일월화수목금토'[weekday],
      description: month.description,
    });
  }
}

const pad = (value) => String(value).padStart(2, '0');

export function dateKey(date) {
  return `${date.year}-${pad(date.month)}-${pad(date.day)}`;
}

export function studyDate(key) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key ?? '') || Number(key.slice(0, 4)) < 1900) return null;
  const utc = new Date(`${key}T00:00:00Z`);
  if (!Number.isFinite(utc.getTime()) || utc.toISOString().slice(0, 10) !== key) return null;
  const candidate = {
    year: utc.getUTCFullYear(),
    month: utc.getUTCMonth() + 1,
    day: utc.getUTCDate(),
    weekday: '일월화수목금토'[utc.getUTCDay()],
    index: Math.floor(utc.getTime() / 86400000),
  };
  const original = schoolDays.find((date) => dateKey(date) === key);
  return original ? { ...original, seed: candidate.index } : { ...candidate, seed: candidate.index };
}

export function today() {
  const now = new Date();
  return studyDate(dateKey({ year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() }));
}

export function moveDate(date, offset) {
  const utc = new Date(Date.UTC(date.year, date.month - 1, date.day + offset));
  return studyDate(utc.toISOString().slice(0, 10));
}
