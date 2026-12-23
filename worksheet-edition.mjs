import { dateKey } from './calendar.mjs?v=calendar-days';

const temporaryEditions = new Map();
const editionKey = (scope, date) => `kids-math:worksheet:v1:${scope}:${dateKey(date)}`;

export function currentEdition(scope, date) {
  const key = editionKey(scope, date);
  if (temporaryEditions.has(key)) return temporaryEditions.get(key);
  try {
    const edition = Number(localStorage.getItem(key));
    return Number.isSafeInteger(edition) && edition >= 0 ? edition : 0;
  } catch {
    return 0;
  }
}

export function shiftEdition(scope, date, offset) {
  const edition = Math.max(0, currentEdition(scope, date) + offset);
  const next = Number.isSafeInteger(edition) ? edition : 0;
  const key = editionKey(scope, date);
  try {
    localStorage.setItem(key, String(next));
    temporaryEditions.delete(key);
  } catch {
    temporaryEditions.set(key, next);
  }
  return next;
}

export function withEdition(date, edition) {
  return { ...date, index: Math.abs(date.index) + 11 * edition, edition };
}

export function worksheetDateLabel(date) {
  const calendarDate = `${date.year}년 ${date.month}월 ${date.day}일 (${date.weekday})`;
  return [calendarDate, date.session, `문제 세트 ${(date.edition ?? 0) + 1}`].filter(Boolean).join(' · ');
}
