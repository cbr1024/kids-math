import { dateKey, moveDate, studyDate, today } from './calendar.mjs?v=daily-20261223';
import { element } from './dom.mjs';
import { dailyMath, dailyQuestionCount, mathTopics } from './subjects/daily-math.mjs?v=15-20261223';
import { currentEdition, shiftEdition, withEdition, worksheetDateLabel } from './worksheet-edition.mjs';

const format = new Intl.NumberFormat('ko-KR');

export function dateBar(date, navigate) {
  const bar = element('div', 'daily-date-bar');
  const label = element('label', '', '학습 날짜');
  const field = element('input');
  field.id = 'daily-date-field';
  field.type = 'date';
  field.min = '1900-01-01';
  field.max = '9999-12-31';
  field.value = dateKey(date);
  field.addEventListener('change', () => {
    const selected = studyDate(field.value);
    if (selected) navigate(selected);
    else field.value = dateKey(date);
  });
  label.append(field);

  const actions = element('div', 'daily-date-actions');
  for (const [id, text, target] of [
    ['daily-previous', '이전 날짜', moveDate(date, -1)],
    ['daily-today', '오늘', today()],
    ['daily-next', '다음 날짜', moveDate(date, 1)],
  ]) {
    const button = element('button', '', text);
    button.id = id;
    button.type = 'button';
    button.disabled = !target;
    if (target) button.addEventListener('click', () => navigate(target));
    actions.append(button);
  }
  bar.append(label, actions);
  return bar;
}

export function solutionBody(steps, answer) {
  const body = element('div', 'solution-body');
  if (steps.length > 1) {
    const list = element('ol');
    list.append(...steps.map((step) => element('li', '', step)));
    body.append(list);
  } else {
    body.append(element('p', '', steps[0]));
  }
  body.append(element('strong', 'answer', `정답 ${typeof answer === 'number' ? format.format(answer) : answer}`));
  return body;
}

export function solutionDetails(steps, answer) {
  const details = element('details', 'inline-solution');
  details.append(element('summary', '', '풀이 보기'), solutionBody(steps, answer));
  return details;
}

function action(text, className, run) {
  const button = element('button', className, text);
  button.type = 'button';
  button.addEventListener('click', run);
  return button;
}

export function worksheetDesk({ date, navigate, scope, makeSheets, print, archiveLink }) {
  const desk = element('div', 'worksheet-desk');
  const tools = element('div', 'worksheet-desk-tools');
  const setup = element('div', 'worksheet-setup');
  const preview = element('div', 'worksheet-preview');
  let edition = currentEdition(scope, date);
  const status = element('p', 'worksheet-edition');
  status.id = 'worksheet-edition';
  status.setAttribute('role', 'status');

  function currentSheets(answers, previewing) {
    return makeSheets(withEdition(date, edition), answers, previewing);
  }

  function renderSheet() {
    status.textContent = `${edition + 1}회차`;
    previous.hidden = edition === 0;
    preview.replaceChildren(...currentSheets(false, true));
  }

  const reset = action('문제 초기화', 'reset-worksheet', () => {
    edition = shiftEdition(scope, date, 1);
    renderSheet();
  });
  reset.title = '이 날짜의 문제를 새로 만들어요';
  const previous = action('이전 회차', 'previous-edition', () => {
    edition = shiftEdition(scope, date, -1);
    renderSheet();
    if (previous.hidden) reset.focus();
  });
  const revisions = element('div', 'worksheet-revisions');
  revisions.append(status, reset, previous);
  setup.append(dateBar(date, navigate), revisions);
  const printActions = element('div', 'worksheet-print-actions');
  printActions.append(
    action('문제지 인쇄', 'print-primary', () => print(currentSheets(false, false))),
    action('정답·풀이 인쇄', '', () => print(currentSheets(true, false))),
  );
  tools.append(setup, printActions);
  if (archiveLink) tools.append(archiveLink);
  desk.append(tools, preview);
  renderSheet();
  return desk;
}

function mathSheet(topic, date, questions, { answers, previewing, start = 1 }) {
  const sheet = element('article', answers ? 'sheet daily-sheet daily-key' : 'sheet daily-sheet');
  sheet.dataset.date = dateKey(date);
  sheet.dataset.edition = String(date.edition + 1);
  const meta = element('div', 'meta');
  const range = answers ? ` · ${start}~${start + questions.length - 1}번` : '';
  meta.append(
    element('p', 'sheet-date', worksheetDateLabel(date) + range),
    element('h2', '', `${topic.title} ${answers ? '정답·풀이' : '문제지'}`),
  );
  if (!answers) meta.append(element('p', 'identity', `이름 ____________　맞힌 문제 ______ / ${questions.length}`));
  const list = element('ol', 'daily-questions');
  list.start = start;
  for (const { prompt, answer, steps } of questions) {
    const item = element('li', 'daily-item');
    item.append(element('p', 'daily-question', prompt));
    if (answers) item.append(solutionBody(steps, answer));
    else {
      item.append(element('div', 'writing-space'));
      if (previewing) item.append(solutionDetails(steps, answer));
    }
    list.append(item);
  }
  sheet.append(meta, list);
  return sheet;
}

function mathSheets(topic, date, answers, previewing) {
  const questions = dailyMath(topic.id, date);
  if (!answers) return [mathSheet(topic, date, questions, { answers, previewing })];
  const firstPageCount = 8;
  return [
    mathSheet(topic, date, questions.slice(0, firstPageCount), { answers }),
    mathSheet(topic, date, questions.slice(firstPageCount), { answers, start: firstPageCount + 1 }),
  ];
}

export function mathPrintPack(date, navigate, print) {
  const panel = element('section', 'math-print-pack');
  const heading = element('div', 'math-print-heading');
  heading.append(
    element('h2', '', '하루 수학 인쇄'),
    element('p', '', `${mathTopics.length}단원 · 단원별 ${dailyQuestionCount}문제 · 총 ${mathTopics.length * dailyQuestionCount}문제`),
  );

  function printPack(answers) {
    const sheets = mathTopics.flatMap((topic) => {
      const edition = currentEdition(`math-${topic.id}`, date);
      return mathSheets(topic, withEdition(date, edition), answers, false);
    });
    print(sheets);
  }

  const buttons = element('div', 'worksheet-print-actions math-print-actions');
  buttons.append(
    action('4단원 문제지 인쇄', 'print-primary', () => printPack(false)),
    action('4단원 정답·풀이 인쇄', '', () => printPack(true)),
  );
  panel.append(heading, dateBar(date, navigate), buttons);
  return panel;
}

export function practicePage(topic, date, navigate, print) {
  const section = element('section', 'daily-practice');
  section.append(element('h1', '', topic.title), worksheetDesk({
    date, navigate, print, scope: `math-${topic.id}`,
    makeSheets: (day, answers, previewing) => mathSheets(topic, day, answers, previewing),
  }));
  return section;
}
