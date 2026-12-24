import assert from 'node:assert/strict';
import test from 'node:test';
import { dateKey, moveDate, studyDate } from '../calendar.mjs';
import { supplementalOrder } from '../daily-order.mjs';
import { dailyMath, mathTopics } from '../subjects/daily-math.mjs';
import { koreanProblems } from '../subjects/korean.mjs';
import { withEdition } from '../worksheet-edition.mjs';

function verifyAnswer(topic, { prompt, answer }) {
  const [a, b, c, d] = prompt.match(/\d[\d,]*/g).map((value) => Number(value.replaceAll(',', '')));
  if (topic === 'addition') return assert.equal(answer, a + b, prompt);
  if (topic === 'subtraction') return assert.equal(answer, a - b, prompt);
  if (topic === 'numbers') {
    if (prompt.includes('바로 다음')) return assert.equal(answer, a + 1, prompt);
    if (prompt.includes('바로 앞')) return assert.equal(answer, a - 1, prompt);
    if (/큰 수|더 많은/u.test(prompt)) return assert.equal(answer, Math.max(a, b), prompt);
    if (/작은 수|더 적은/u.test(prompt)) return assert.equal(answer, Math.min(a, b), prompt);
    return assert.equal(answer, c + b - a, prompt);
  }
  if (prompt.includes('묶음')) return assert.equal(answer, a * 1000 + b * 100 + c * 10 + d, prompt);
  const place = '일십백천'.indexOf(prompt.match(/([일십백천])의 자리/)[1]);
  const factor = 10 ** place;
  const number = Math.floor(a / factor) % 10;
  assert.equal(answer, prompt.includes('뜻하나요') ? number * factor : number, prompt);
}

test('주말과 월·연도 경계를 지나도 날짜를 정확하게 이동합니다', () => {
  const saturday = studyDate('2027-02-27');
  assert.equal(saturday.weekday, '토');
  assert.equal(dateKey(moveDate(saturday, 1)), '2027-02-28');
  assert.equal(dateKey(moveDate(saturday, 2)), '2027-03-01');
  assert.equal(dateKey(moveDate(studyDate('2026-12-31'), 1)), '2027-01-01');
  assert.equal(studyDate('2027-02-29'), null);
  assert.equal(studyDate('2028-02-29').day, 29);
});

test('학습 회차는 주말과 공휴일을 건너뛰고 매달 1부터 시작합니다', () => {
  for (const [date, session] of [
    ['2022-10-04', '10-1'], ['2026-12-23', '12-17'], ['2027-01-04', '1-1'],
    ['2027-02-24', '2-16'], ['2027-02-26', '2-18'], ['2027-03-02', '3-1'],
    ['2027-10-01', '10-1'], ['2027-10-05', '10-2'], ['2027-11-01', '11-1'],
  ]) {
    assert.equal(studyDate(date).session, session, date);
    assert.equal(studyDate(date).restDay, null, date);
  }
  for (const [date, restDay] of [
    ['2026-05-01', /노동절/u], ['2026-06-03', /선거/u], ['2026-07-17', /제헌절/u],
    ['2027-10-02', /토요일/u], ['2027-10-03', /개천절/u],
    ['2027-10-04', /대체공휴일/u], ['2027-10-11', /대체공휴일/u], ['2027-12-25', /성탄|기독탄신/u],
    ['2028-02-05', /토요일/u],
  ]) {
    assert.equal(studyDate(date).session, null, date);
    assert.match(studyDate(date).restDay, restDay, date);
  }
  assert.equal(studyDate('2028-02-01').session, null);
  assert.equal(studyDate('2028-02-01').restDay, null);
});

test('365일 × 수학 단원 4종 × 15문제의 정답과 풀이를 검산합니다', () => {
  let date = studyDate('2027-01-01');
  for (let day = 0; day < 365; day += 1) {
    for (const { id } of mathTopics) {
      const questions = dailyMath(id, date);
      assert.equal(questions.length, 15);
      assert.equal(questions.filter(({ story }) => story).length, 5, `${dateKey(date)} · ${id} 이야기 문제`);
      assert.equal(new Set(questions.map(({ prompt }) => prompt)).size, 15, `${dateKey(date)} · ${id}`);
      for (const question of questions) {
        verifyAnswer(id, question);
        assert.ok(question.steps.length >= 2, question.prompt);
        assert.ok(question.steps.every((step) => !/undefined|NaN/.test(step)), question.prompt);
      }
      const arithmetic = id === 'addition' || id === 'subtraction';
      assert.equal(questions.filter(({ extension }) => extension).length, arithmetic ? 2 : 0);
      if (arithmetic) {
        for (const { prompt, extension } of questions) {
          const operands = prompt.match(/\d[\d,]*/g).map((value) => Number(value.replaceAll(',', '')));
          assert.equal(operands.some((value) => value >= 100), Boolean(extension), prompt);
          assert.ok(operands.every((value) => value < 1000), prompt);
        }
        if (id === 'addition') assert.ok(questions.some(({ answer, extension }) => !extension && answer >= 100));
      }
    }
    date = moveDate(date, 1);
  }
});

test('날짜를 다시 열면 같은 문제를 제공하고 다음 날 새 문제를 제공합니다', () => {
  const date = studyDate('2027-02-27');
  for (const { id } of mathTopics) {
    const questions = dailyMath(id, date);
    assert.deepEqual(questions, dailyMath(id, studyDate('2027-02-27')));
    assert.notDeepEqual(questions, dailyMath(id, moveDate(date, 1)));
  }
});

test('계산과 이야기 문제는 날짜에 따라 섞이고 세 문항마다 이야기 문제가 하나 나옵니다', () => {
  for (const { id } of mathTopics) {
    const positions = new Set();
    for (let day = 1; day <= 21; day += 1) {
      const questions = dailyMath(id, studyDate(`2027-10-${String(day).padStart(2, '0')}`));
      const pattern = questions.map(({ story }) => story ? '1' : '0').join('');
      assert.match(pattern, /^(100|010|001){5}$/u, id);
      positions.add(pattern);
    }
    assert.ok(positions.size > 1, id);
  }
});

test('국어 지문은 연결된 다섯 문항과 함께 이동하고 새 글 번호를 붙입니다', () => {
  const date = withEdition(studyDate('2027-10-05'), 0);
  const original = koreanProblems(date).slice(0, 15);
  const ordered = supplementalOrder(original, date, 'korean');
  assert.deepEqual(ordered, supplementalOrder(original, date, 'korean'));
  const withoutLabels = (questions) => questions.map(([prompt, ...details]) =>
    [prompt.replace(/^글 \d+:/u, ''), ...details]).sort();
  for (let index = 0; index < 3; index += 1) {
    const group = ordered.slice(index * 5, (index + 1) * 5);
    assert.ok(group.every(([prompt]) => prompt.startsWith(`글 ${index + 1}:`)));
    assert.equal(group.filter((question) => question[3]).length, 1);
    const start = original.findIndex((question) => question[3] === group[0][3]);
    assert.ok(start >= 0);
    assert.deepEqual(withoutLabels(group), withoutLabels(original.slice(start, start + 5)));
  }
});

test('새 문제 세트의 수학 문항이 바뀌고 같은 세트의 문제와 풀이가 일치합니다', () => {
  let date = studyDate('2027-01-01');
  for (let day = 0; day < 365; day += 1) {
    for (const { id } of mathTopics) {
      const next = dailyMath(id, withEdition(date, 1));
      assert.notDeepEqual(next, dailyMath(id, date));
      assert.deepEqual(next, dailyMath(id, withEdition(date, 1)));
      for (const question of next) verifyAnswer(id, question);
    }
    date = moveDate(date, 1);
  }
});
