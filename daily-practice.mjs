import { dateKey, moveDate, studyDate, today } from './calendar.mjs?v=calendar-days';
import { element, sentenceLines } from './dom.mjs?v=readability';
import { dailyMath, dailyQuestionCount, mathTopics } from './subjects/daily-math.mjs?v=curriculum';
import { currentEdition, shiftEdition, withEdition, worksheetDateLabel } from './worksheet-edition.mjs?v=calendar-days';

const format = new Intl.NumberFormat('ko-KR');

export function dateBar(date, navigate) {
  const bar = element('div', 'daily-date-bar');
  const label = element('label', 'date-field');
  label.append(element('span', 'screen-reader', '학습 날짜'));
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

  function changeDate(id, text, target, direction) {
    const button = element('button', direction ? 'date-arrow' : 'today-button', direction ? undefined : text);
    button.id = id;
    button.type = 'button';
    if (direction) {
      button.setAttribute('aria-label', text);
      const arrow = element('span', `chevron ${direction}`);
      arrow.setAttribute('aria-hidden', 'true');
      button.append(arrow);
    }
    button.disabled = !target;
    if (target) button.addEventListener('click', () => navigate(target));
    return button;
  }
  bar.append(
    changeDate('daily-previous', '이전 날짜', moveDate(date, -1), 'left'),
    label,
    changeDate('daily-next', '다음 날짜', moveDate(date, 1), 'right'),
    changeDate('daily-today', '오늘', today()),
  );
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

export function worksheetDesk({ date, navigate, scopes, makeSheets, print }) {
  const combined = scopes.length > 1;
  const desk = element('div', 'worksheet-desk');
  const tools = element('div', 'worksheet-desk-tools');
  const preview = element('div', 'worksheet-preview');
  let editions = scopes.map((scope) => currentEdition(scope, date));
  const status = element('p', 'worksheet-edition');
  status.id = 'worksheet-edition';
  status.setAttribute('role', 'status');

  function currentSheets(answers, previewing) {
    return makeSheets(editions.map((edition) => withEdition(date, edition)), answers, previewing);
  }

  function renderSheet() {
    const set = editions.every((edition) => edition === editions[0]) ? `문제 세트 ${editions[0] + 1}` : '단원별 문제 세트';
    status.textContent = `${date.session} · ${set}`;
    previous.hidden = editions.some((edition) => edition === 0);
    preview.replaceChildren(...currentSheets(false, true));
  }

  const reset = action('문제 초기화', 'reset-worksheet', () => {
    editions = scopes.map((scope) => shiftEdition(scope, date, 1));
    renderSheet();
  });
  reset.title = '이 날짜의 문제를 새로 만들어요';
  const previous = action('이전 문제 세트', 'previous-edition', () => {
    editions = scopes.map((scope) => shiftEdition(scope, date, -1));
    renderSheet();
    if (previous.hidden) reset.focus();
  });
  const revisions = element('div', 'worksheet-revisions');
  revisions.append(status, reset, previous);
  const printActions = element('div', 'worksheet-print-actions');
  printActions.append(
    action(combined ? '4단원 문제지 인쇄' : '문제지 인쇄', 'print-primary', () => print(currentSheets(false, false))),
    action(combined ? '4단원 정답·풀이 인쇄' : '정답·풀이 인쇄', '', () => print(currentSheets(true, false))),
  );
  tools.append(dateBar(date, navigate), printActions);
  const previewTools = element('div', 'preview-tools');
  previewTools.append(element('h2', '', '미리보기'), revisions);
  desk.append(tools, previewTools, preview);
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
    element('p', 'sheet-curriculum', '초등 1~2학년 · 수와 연산'),
  );
  if (!answers) meta.append(element('p', 'identity', `이름 ____________　맞힌 문제 ______ / ${questions.length}`));
  const list = element('ol', 'daily-questions');
  list.start = start;
  for (const { prompt, answer, steps, story, extension } of questions) {
    const item = element('li', 'daily-item');
    if (story) {
      item.classList.add('story-item');
      if (previewing && !extension) item.append(element('span', 'story-label', '이야기 문제'));
    }
    if (extension) item.append(element('span', 'extension-label', '도전 · 초등 3~4학년'));
    const question = element('p', 'daily-question');
    if (story) question.append(...sentenceLines(prompt));
    else question.textContent = prompt;
    item.append(question);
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

function mathOverview(topics, dates) {
  const panel = element('section', 'math-overview sheet');
  const heading = element('div', 'overview-heading');
  heading.append(
    element('h3', '', '초등 1~2학년 수학'),
    element('span', 'overview-count', `총 ${topics.length * dailyQuestionCount}문제`),
  );
  panel.append(heading);
  for (const [index, topic] of topics.entries()) {
    const date = dates[index];
    const detail = element('details', 'unit-preview');
    const summary = element('summary');
    const symbol = element('span', `unit-symbol unit-${topic.id}`, topic.glyph);
    symbol.setAttribute('aria-hidden', 'true');
    summary.append(symbol, element('strong', '', topic.title), element('span', 'unit-count', `${dailyQuestionCount}문제`));
    detail.append(summary);
    detail.addEventListener('toggle', () => {
      if (detail.open && detail.childElementCount === 1) {
        detail.append(...mathSheets(topic, date, false, true));
      }
    });
    panel.append(detail);
  }
  return panel;
}

export function mathWorkspace(topic, date, navigate, print) {
  const topics = topic ? [topic] : mathTopics;
  return worksheetDesk({
    date, navigate, print,
    scopes: topics.map((unit) => `math-${unit.id}`),
    makeSheets: (dates, answers, previewing) => {
      if (!topic && previewing) return [mathOverview(topics, dates)];
      return topics.flatMap((unit, index) => mathSheets(unit, dates[index], answers, previewing));
    },
  });
}
