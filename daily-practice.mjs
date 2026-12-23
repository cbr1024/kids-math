import { dateKey, moveDate, studyDate, today } from './calendar.mjs?v=daily-20261223';
import { element } from './dom.mjs';
import { dailyMath } from './subjects/daily-math.mjs';

const completedHere = new Set();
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

export function solutionDetails(steps, answer) {
  const details = element('details', 'inline-solution');
  details.append(element('summary', '', '풀이 보기'));
  const body = element('div', 'solution-body');
  if (steps.length > 1) {
    const list = element('ol');
    list.append(...steps.map((step) => element('li', '', step)));
    body.append(list);
  } else {
    body.append(element('p', '', steps[0]));
  }
  body.append(element('strong', 'answer', `정답 ${typeof answer === 'number' ? format.format(answer) : answer}`));
  details.append(body);
  return details;
}

function isComplete(key) {
  try {
    return completedHere.has(key) || localStorage.getItem(key) === '1';
  } catch {
    return completedHere.has(key);
  }
}

function saveComplete(key) {
  completedHere.add(key);
  try {
    localStorage.setItem(key, '1');
  } catch {
    // 기기 저장소가 막혀 있어도 현재 페이지에서 연습할 수 있습니다.
  }
}

function dailyQuestion(question, index, key, updateProgress) {
  const item = element('li', 'daily-item');
  const form = element('form', 'daily-answer-form');
  form.noValidate = true;
  const label = element('label', 'daily-question', question.prompt);
  const field = element('input');
  field.id = `daily-answer-${index + 1}`;
  field.inputMode = 'numeric';
  field.autocomplete = 'off';
  field.maxLength = 10;
  label.htmlFor = field.id;
  const inputs = element('div', 'number-fields');
  const button = element('button', '', '확인');
  button.type = 'submit';
  inputs.append(field, button);
  const feedback = element('p', 'daily-feedback');
  feedback.id = `${field.id}-feedback`;
  feedback.setAttribute('role', 'status');
  field.setAttribute('aria-describedby', feedback.id);
  const solution = solutionDetails(question.steps, question.answer);

  function markComplete() {
    field.value = format.format(question.answer);
    field.readOnly = true;
    button.disabled = true;
    button.textContent = '완료';
    feedback.textContent = '맞았어요!';
    feedback.dataset.result = 'correct';
    item.classList.add('daily-solved');
  }

  if (isComplete(key)) markComplete();
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (field.readOnly) return;
    const value = field.value.normalize('NFKC').trim();
    const valid = /^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(value);
    if (!valid || Number(value.replaceAll(',', '')) !== question.answer) {
      feedback.textContent = valid ? '다시 풀어 봐요. 바로 아래 풀이를 펼쳐 볼 수 있어요.' : '숫자를 써 주세요. 예를 들어 120처럼 써요.';
      feedback.dataset.result = 'retry';
      return;
    }
    saveComplete(key);
    markComplete();
    updateProgress();
  });
  form.append(label, inputs, feedback);
  item.append(form, solution);
  return item;
}

export function practicePage(topic, date, navigate) {
  const section = element('section', 'daily-practice');
  const heading = element('h1', '', topic.title);
  const questions = dailyMath(topic.id, date);
  const keys = questions.map(({ prompt, answer }) => `kids-math:daily:v1:${topic.id}:${dateKey(date)}:${prompt}:${answer}`);
  const progress = element('p', 'daily-progress');
  progress.id = 'daily-progress';
  progress.setAttribute('role', 'status');
  function updateProgress() {
    const solved = keys.filter(isComplete).length;
    progress.textContent = `${solved} / ${questions.length}문제 완료${solved === questions.length ? ' · 다 풀었어요!' : ''}`;
  }

  const list = element('ol', 'daily-questions');
  list.append(...questions.map((question, index) => dailyQuestion(question, index, keys[index], updateProgress)));
  updateProgress();
  section.append(heading, dateBar(date, navigate), progress, list);
  return section;
}
