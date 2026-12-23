import { months, schoolDays, year } from './calendar.mjs';
import { element } from './dom.mjs';
import { mathProblems } from './subjects/math.mjs';
import { numberBasicsPage } from './subjects/number-basics.mjs';
import { koreanProblems } from './subjects/korean.mjs';
import { englishProblems } from './subjects/english.mjs';
import { hanjaProblems } from './subjects/hanja.mjs';

const subjects = {
  수학: mathProblems,
  국어: koreanProblems,
  영어: englishProblems,
  한문: hanjaProblems,
};

const byId = (id) => document.getElementById(id);
const controls = {
  month: byId('month'),
  day: byId('day'),
  previous: byId('prev'),
  next: byId('next'),
  problems: byId('problem-view'),
  answers: byId('key'),
  printDay: byId('print'),
  printMonth: byId('all'),
  mathTopics: byId('math-topics'),
  worksheets: byId('worksheet-tools'),
  dailyTopic: byId('math-daily'),
  basicsTopic: byId('math-basics'),
};
const output = byId('out');
const printOutput = byId('print-output');
const subjectButtons = [...document.querySelectorAll('[data-sub]')];
let subject = '수학';
let selected = schoolDays[0];
let showAnswers = false;
let showBasics = new URLSearchParams(location.search).get('unit') === 'number-basics';
let basicsPage;

function makeSheet(date, subjectName, answers) {
  const problems = subjects[subjectName](date);
  const sheet = element('article', answers ? 'sheet answers' : 'sheet');
  sheet.dataset.subject = subjectName;
  sheet.dataset.date = `${year}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}`;

  const meta = element('div', 'meta');
  const label = `${date.month}월 ${date.day}일 (${date.weekday})`;
  const view = answers ? '정답·해설' : '문제지';
  meta.append(
    element('p', 'sheet-date', `${year}년 ${label} · ${date.description}`),
    element('h2', '', `${subjectName} ${view}`),
  );
  if (!answers) {
    meta.append(element('p', 'identity', `이름 ____________　맞힌 문제 ______ / ${problems.length}`));
  }

  const list = element('ol', 'question-list');
  for (const [prompt, answer, explanation, passage] of problems) {
    const item = element('li');
    if (answers) {
      item.append(element('strong', 'answer', `정답 ${answer}`), element('p', 'explanation', explanation));
    } else {
      if (passage) item.append(element('p', 'passage', passage));
      item.append(element('p', 'prompt', prompt), element('div', 'blank'));
    }
    list.append(item);
  }
  sheet.append(meta, list);
  return sheet;
}

function render() {
  for (const button of subjectButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.sub === subject));
  }
  const isMath = subject === '수학';
  const isBasics = isMath && showBasics;
  controls.mathTopics.hidden = !isMath;
  controls.worksheets.hidden = isBasics;
  controls.dailyTopic.setAttribute('aria-pressed', String(!isBasics));
  controls.basicsTopic.setAttribute('aria-pressed', String(isBasics));
  if (isBasics) {
    basicsPage ??= numberBasicsPage(printArticles);
    output.replaceChildren(basicsPage);
    return;
  }

  controls.month.value = String(selected.month);
  controls.day.replaceChildren(
    ...schoolDays
      .filter((date) => date.month === selected.month)
      .map((date) => new Option(`${date.month}월 ${date.day}일 (${date.weekday})`, date.index)),
  );
  controls.day.value = String(selected.index);
  controls.previous.disabled = selected.index === 0;
  controls.next.disabled = selected.index === schoolDays.length - 1;
  controls.problems.setAttribute('aria-pressed', String(!showAnswers));
  controls.answers.setAttribute('aria-pressed', String(showAnswers));
  output.replaceChildren(makeSheet(selected, subject, showAnswers));
}

function move(offset) {
  const target = schoolDays[selected.index + offset];
  if (!target) return;
  selected = target;
  render();
}

function chooseView(answers) {
  showAnswers = answers;
  render();
}

function printArticles(articles) {
  printOutput.replaceChildren(...articles);
  document.body.classList.add('is-printing');
  window.print();
}

function printSheets(dates) {
  printArticles(dates.map((date) => makeSheet(date, subject, showAnswers)));
}

function updateMathLink() {
  const url = new URL(location.href);
  if (subject === '수학' && showBasics) {
    url.searchParams.set('unit', 'number-basics');
  } else if (url.searchParams.get('unit') === 'number-basics') {
    url.searchParams.delete('unit');
  }
  if (url.href !== location.href) history.replaceState(null, '', url.href);
}

window.addEventListener('afterprint', () => {
  document.body.classList.remove('is-printing');
  printOutput.replaceChildren();
});

controls.month.replaceChildren(
  ...months.map((month) => new Option(`${month.number}월 · ${month.description}`, month.number)),
);
for (const button of subjectButtons) {
  button.addEventListener('click', () => {
    if (subject === button.dataset.sub) return;
    subject = button.dataset.sub;
    updateMathLink();
    chooseView(false);
  });
}

controls.dailyTopic.addEventListener('click', () => {
  showBasics = false;
  updateMathLink();
  render();
});
controls.basicsTopic.addEventListener('click', () => {
  showBasics = true;
  updateMathLink();
  render();
});
controls.month.addEventListener('change', () => {
  selected = schoolDays.find((date) => date.month === Number(controls.month.value));
  render();
});
controls.day.addEventListener('change', () => {
  selected = schoolDays[Number(controls.day.value)];
  render();
});
controls.previous.addEventListener('click', () => move(-1));
controls.next.addEventListener('click', () => move(1));
controls.problems.addEventListener('click', () => chooseView(false));
controls.answers.addEventListener('click', () => chooseView(true));
controls.printDay.addEventListener('click', () => printSheets([selected]));
controls.printMonth.addEventListener('click', () => {
  printSheets(schoolDays.filter((date) => date.month === selected.month));
});

render();
