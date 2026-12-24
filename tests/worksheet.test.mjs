import assert from 'node:assert/strict';
import test from 'node:test';
import { schoolDays, year } from '../calendar.mjs';
import { mathProblems } from '../subjects/math.mjs';
import { koreanProblems } from '../subjects/korean.mjs';
import { englishProblems } from '../subjects/english.mjs';
import { hanjaProblems } from '../subjects/hanja.mjs';

function expectedMathAnswers({ month }, problems) {
  const numbers = problems.map(([prompt]) => (prompt.match(/\d+/g) ?? []).map(Number));
  const [place] = numbers[12];
  const [first, second, third] = numbers[13];
  const [initialHour, elapsedOrGroups] = numbers[15];
  const [apples, applesReceived] = numbers[16];
  const [pencils, pencilsGiven] = numbers[17];
  const [candy, candyEaten, candyReceived] = numbers[18];
  const [marbles, redOrBoxes] = numbers[19];
  const [parity] = numbers[20];
  const [missingAddend, sum] = numbers[21];
  const [hour] = numbers[26];
  const [smallOrHundreds] = numbers[27];

  const arithmetic = numbers.slice(0, 8).map(([left, right], index) =>
    index % 2 === 0 ? left + right : left - right);
  const missing = numbers.slice(8, 12).map(([left, right]) => Math.abs(left - right));
  const last = month === 1
    ? [smallOrHundreds - 1, '버스', numbers[29][0] > numbers[29][1] ? '사과' : '배']
    : [Math.floor(smallOrHundreds / 100), Math.max(...numbers[28]), `${numbers[29][0] - numbers[29][1]}cm`];

  return [
    ...arithmetic,
    ...missing,
    `${Math.floor(place / 10)}, ${place % 10}`,
    `${third + second - first}, ${third + (second - first) * 2}`,
    Math.max(...numbers[14]),
    month === 1 ? `${initialHour + elapsedOrGroups}시` : initialHour * elapsedOrGroups,
    apples + applesReceived,
    pencils - pencilsGiven,
    candy - candyEaten + candyReceived,
    month === 1 ? marbles - redOrBoxes : marbles * redOrBoxes,
    parity % 2 ? '홀수' : '짝수',
    sum - missingAddend,
    3,
    4,
    '공',
    '빨강',
    `${hour + 1}시`,
    ...last,
  ];
}

test('2027년 1~2월의 월~금 날짜 41일이 한 번씩 등록됩니다', () => {
  assert.equal(schoolDays.length, 41);
  assert.equal(schoolDays.filter(({ month }) => month === 1).length, 21);
  assert.equal(schoolDays.filter(({ month }) => month === 2).length, 20);
  assert.equal(new Set(schoolDays.map(({ month, day }) => `${month}-${day}`)).size, 41);
  for (const [index, date] of schoolDays.entries()) {
    assert.equal(date.index, index);
    assert.match(date.weekday, /^[월화수목금]$/);
    assert.equal(date.weekday, '일월화수목금토'[new Date(Date.UTC(year, date.month - 1, date.day)).getUTCDay()]);
  }
});

test('날짜별 수학 30문제의 정답을 독립 검산하고 해설 누락이 없는지 확인합니다', () => {
  for (const date of schoolDays) {
    const problems = mathProblems(date);
    const label = `${date.month}월 ${date.day}일`;
    assert.equal(problems.length, 30, label);
    assert.equal(new Set(problems.map(([prompt]) => prompt)).size, 30, label);
    assert.deepEqual(problems.map(([, answer]) => answer), expectedMathAnswers(date, problems), label);
    assert.deepEqual(mathProblems(date), problems, label);
    assert.ok(problems.every(([, , explanation]) => explanation.trim().length > 0), label);
  }
});

test('보충 과목도 날짜마다 30문제와 정답·해설을 제공합니다', () => {
  for (const date of schoolDays) {
    for (const generator of [koreanProblems, englishProblems, hanjaProblems]) {
      const problems = generator(date);
      assert.equal(problems.length, 30);
      assert.ok(problems.every(([prompt, answer, explanation]) => prompt && answer && explanation));
    }
    const passages = koreanProblems(date).map(([, , , passage]) => passage).filter(Boolean);
    assert.equal(passages.length, 6);
    assert.equal(new Set(passages).size, 6);
  }
});

test('국어 지문마다 세부 내용, 중심 내용, 마음과 그 근거, 제목을 연습합니다', () => {
  for (const date of schoolDays) {
    const questions = koreanProblems(date);
    for (let offset = 0; offset < questions.length; offset += 5) {
      const [[, detail, , text], [main], [feeling], [evidence, quoted], [title]] = questions.slice(offset, offset + 5);
      assert.ok(text.includes(detail));
      assert.match(main, /중요한 일/u);
      assert.match(feeling, /마음은 어땠/u);
      assert.match(evidence, /마음을 짐작/u);
      assert.ok(text.includes(quoted.replace(/^예: /u, '')));
      assert.match(title, /제목/u);
    }
  }
});

test('영어는 대소문자, 단어 뜻, 철자, 짧은 문장을 매일 함께 연습합니다', () => {
  for (const date of schoolDays) {
    const worksheet = englishProblems(date).slice(0, 15);
    for (let offset = 0; offset < worksheet.length; offset += 5) {
      const [[upper, lowerAnswer], [lower, upperAnswer], [word], [hint, letter, spelling], [sentence]] = worksheet.slice(offset, offset + 5);
      assert.equal(upper.match(/[A-Z]/u)[0].toLowerCase(), lowerAnswer);
      assert.equal(lower.match(/[a-z]/u)[0].toUpperCase(), upperAnswer);
      assert.match(word, /^[a-z]+의 뜻/u);
      const written = hint.match(/[a-z]_[a-z]/u)[0].replace('_', letter);
      assert.ok(spelling.startsWith([...written].join(' · ')));
      assert.match(sentence, /^[A-Z][a-z ]+\. — /u);
    }
  }
});

test('한자어는 생활 문장과 연결하고 빈칸 선택지에 답이 한 번 나옵니다', () => {
  for (const date of schoolDays) {
    const worksheet = hanjaProblems(date).slice(0, 15);
    assert.equal(new Set(worksheet.map(([prompt]) => prompt)).size, 15);
    for (let offset = 0; offset < worksheet.length; offset += 3) {
      const [[meaning], [gap, answer], [character]] = worksheet.slice(offset, offset + 3);
      assert.match(meaning, /무슨 뜻인가요/u);
      assert.match(gap, /□.*빈칸에 알맞은 말/u);
      const options = gap.match(/\(([^)]+)\)$/u)[1].split(' / ');
      assert.equal(new Set(options).size, 3);
      assert.equal(options.filter((word) => word === answer).length, 1);
      assert.match(character, /[\p{Script=Han}].*뜻과 소리/u);
    }
  }
});
