import assert from 'node:assert/strict';
import test from 'node:test';
import { dateKey, moveDate, studyDate } from '../calendar.mjs';
import { dailyMath, mathTopics } from '../subjects/daily-math.mjs';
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

test('새 회차의 수학 문항이 바뀌고 같은 회차의 문제와 풀이가 일치합니다', () => {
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
