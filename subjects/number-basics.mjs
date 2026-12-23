import { element } from '../dom.mjs';

const places = ['천', '백', '십', '일'];
const format = new Intl.NumberFormat('ko-KR');
const lessons = [
  {
    title: '일·십·백·천',
    heading: '오른쪽부터 자리 이름을 붙여요',
    explanation: '맨 오른쪽은 일의 자리예요. 왼쪽으로 한 칸씩 가면 십, 백, 천의 자리예요.',
    example: '1,203은 1,000 + 200 + 0 + 3이에요. 십의 자리에 묶음이 없어서 그 자리에 0을 써요.',
    rows: [{ label: '1,203', number: 1203, highlight: ['십'] }],
    questions: [
      {
        id: 'hundreds', prompt: '3,204에서 백의 자리 숫자는?', answer: 2,
        hint: '오른쪽부터 일, 십, 백 순서로 세 번째 칸을 보세요.',
        solution: '3,204는 3,000 + 200 + 0 + 4예요. 백의 자리는 2예요.',
      },
      {
        id: 'thousands', prompt: '2,045에서 천의 자리 숫자는?', answer: 2,
        hint: '천의 자리는 오른쪽에서 네 번째 칸이에요.',
        solution: '2,045에서 천씩 묶은 것은 2묶음이에요.',
      },
      {
        id: 'hundreds-zero', prompt: '4,061에서 백의 자리 숫자는?', answer: 0,
        hint: '백의 자리는 오른쪽에서 세 번째 칸이에요. 그 자리가 0이어도 자리는 그대로 있어요.',
        solution: '4,061은 4,000 + 0 + 60 + 1이에요. 백의 자리는 0이에요.',
      },
    ],
  },
  {
    title: '다음 수',
    heading: '10개가 모이면 왼쪽 칸으로 옮겨요',
    explanation: '다음 수는 지금 수에 1을 더한 수예요. 일의 자리에서 시작해 10개가 모인 자리만 왼쪽으로 올려요.',
    example: '119에 1을 더하면 일 10개가 십 1개가 돼요. 십은 1개에서 2개가 되고 백은 1개 그대로예요. 그래서 120이에요. 199에서는 십도 10개가 모여서 200이 돼요.',
    rows: [
      { label: '119', number: 119 },
      { label: '119의 다음', number: 120, highlight: ['십', '일'] },
      { label: '199', number: 199 },
      { label: '199의 다음', number: 200, highlight: ['백', '십', '일'] },
    ],
    questions: [
      {
        id: 'next-119', prompt: '119 바로 다음 수는?', answer: 120,
        hint: '일의 자리 9에 1을 더해 보세요. 일 10개는 십 1묶음이 돼요.',
        commonMistake: { value: 200, feedback: '백의 자리는 1 그대로예요. 일의 자리 9에 1을 더하면 십의 자리로 1묶음만 올라가요. 십은 1개에서 몇 개가 될까요?' },
        solution: '일의 자리는 0, 십의 자리는 2, 백의 자리는 1이라서 120이에요.',
      },
      {
        id: 'next-199', prompt: '199 바로 다음 수는?', answer: 200,
        hint: '일에서 1묶음이 올라오면 십에도 10묶음이 생겨요. 이번에는 백의 자리도 바뀌어요.',
        solution: '일 10개가 십 1묶음으로, 십 10묶음이 백 1묶음으로 바뀌어 200이 돼요.',
      },
      {
        id: 'next-999', prompt: '999 바로 다음 수는?', answer: 1000,
        hint: '일에서 시작해 십, 백까지 차례로 10개가 돼요. 백 10개는 어느 자리로 갈까요?',
        solution: '백 10묶음이 천 1묶음으로 바뀌고 백·십·일에는 0을 써서 1,000이 돼요.',
      },
    ],
  },
  {
    title: '자리 맞춰 더하기',
    heading: '일 아래 일, 십 아래 십',
    explanation: '두 수의 맨 오른쪽을 맞춰 써요. 일끼리, 십끼리, 백끼리 더하고, 10개가 모이면 한 자리 왼쪽으로 올려요.',
    example: '11은 십 1개와 일 1개예요. 111에 더하면 일은 1 + 1, 십도 1 + 1, 백은 1 그대로여서 122가 돼요.',
    rows: [
      { label: '111', number: 111 },
      { label: '+ 11', number: 11, highlight: ['십', '일'] },
      { label: '합', number: 122, highlight: ['십', '일'] },
    ],
    questions: [
      {
        id: 'add-111-11', prompt: '111 + 11은 얼마일까요?', answer: 122,
        hint: '11의 일의 자리 1은 111의 일의 자리에, 십의 자리 1은 십의 자리에 맞춰 써요.',
        commonMistake: { value: 1121, feedback: '1121은 네 자리 수예요. 11을 오른쪽에 맞춰 놓고 일의 자리와 십의 자리에 각각 1을 더해요. 백의 자리 1은 그대로예요.' },
        solution: '일은 2, 십은 2, 백은 1이라서 122예요.',
      },
      {
        id: 'add-105-12', prompt: '105 + 12는 얼마일까요?', answer: 117,
        hint: '12는 십 1개와 일 2개예요. 105의 십의 자리 0도 한 칸을 차지해요.',
        solution: '일은 5 + 2 = 7, 십은 0 + 1 = 1, 백은 1 그대로라 117이에요.',
      },
      {
        id: 'add-109-11', prompt: '109 + 11은 얼마일까요?', answer: 120,
        hint: '일의 자리를 먼저 더해요. 9 + 1에서 생긴 십 1개를 십의 자리에도 더해야 해요.',
        solution: '일은 0, 십은 0 + 1에 올라온 1개를 더해 2개, 백은 1개라서 120이에요.',
      },
    ],
  },
];

function placeTable(rows, caption = '자리표') {
  const table = element('table', 'place-table');
  table.append(element('caption', '', caption));
  const header = element('thead');
  const headerRow = element('tr');
  for (const title of ['수', ...places]) {
    const cell = element('th', '', title);
    cell.scope = 'col';
    headerRow.append(cell);
  }
  header.append(headerRow);

  const body = element('tbody');
  for (const row of rows) {
    const bodyRow = element('tr');
    const label = element('th', '', row.label);
    label.scope = 'row';
    bodyRow.append(label);
    const digits = String(row.number ?? '').padStart(places.length, ' ');
    for (const [index, place] of places.entries()) {
      const cell = element('td', row.highlight?.includes(place) ? 'place-highlight' : '', digits[index]);
      bodyRow.append(cell);
    }
    body.append(bodyRow);
  }
  table.append(header, body);
  return table;
}

function practiceForm(question) {
  const form = element('form', 'number-exercise');
  form.noValidate = true;
  form.dataset.exercise = question.id;
  const label = element('label', '', question.prompt);
  const input = element('input');
  input.id = `answer-${question.id}`;
  input.inputMode = 'numeric';
  input.autocomplete = 'off';
  input.maxLength = 9;
  label.htmlFor = input.id;
  const feedback = element('p', 'number-feedback');
  feedback.id = `feedback-${question.id}`;
  feedback.setAttribute('role', 'status');
  input.setAttribute('aria-describedby', feedback.id);
  const fields = element('div', 'number-fields');
  const submit = element('button', '', '확인');
  submit.type = 'submit';
  fields.append(input, submit);
  form.append(label, fields, feedback);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const value = input.value.normalize('NFKC').trim();
    const valid = /^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(value);
    const number = Number(value.replaceAll(',', ''));
    const correct = valid && number === question.answer;
    const mistake = question.commonMistake;
    const retry = mistake?.value === number ? mistake.feedback : question.hint;
    if (!valid) {
      feedback.textContent = '숫자를 써 주세요. 예를 들어 120이나 1,000처럼 써요.';
    } else {
      feedback.textContent = correct ? `정답! ${question.solution}` : retry;
    }
    feedback.dataset.result = correct ? 'correct' : 'retry';
    input.setAttribute('aria-invalid', String(!valid));
  });
  return form;
}

function lessonSection(lesson) {
  const section = element('section', 'number-lesson');
  section.append(
    element('h3', '', lesson.heading),
    element('p', '', lesson.explanation),
    placeTable(lesson.rows),
    element('p', 'number-example', lesson.example),
    element('h4', '', '직접 풀어 보기'),
    ...lesson.questions.map(practiceForm),
  );
  return section;
}

export function numberBasicsPage(print) {
  const page = element('article', 'sheet number-basics');
  page.id = 'number-basics';
  const intro = element('div', 'meta number-intro');
  intro.append(
    element('h2', '', '수의 기초'),
    element('p', '', '자리 이름을 익히고, 다음 수와 덧셈을 연습해요.'),
  );
  const nav = element('div', 'number-tabs');
  nav.setAttribute('role', 'group');
  nav.setAttribute('aria-label', '수의 기초 학습 방법');
  const sections = lessons.map(lessonSection);
  const buttons = lessons.map(({ title }, index) => {
    const button = element('button', '', title);
    button.type = 'button';
    button.addEventListener('click', () => select(index));
    return button;
  });
  function select(selectedIndex) {
    for (const [index, section] of sections.entries()) {
      section.hidden = index !== selectedIndex;
      buttons[index].setAttribute('aria-pressed', String(!section.hidden));
    }
  }
  nav.append(...buttons);
  select(0);

  const printActions = element('div', 'number-print-actions');
  for (const [answers, label] of [
    [false, '수의 기초 연습지 인쇄 / PDF'],
    [true, '수의 기초 정답지 인쇄 / PDF'],
  ]) {
    const button = element('button', '', label);
    button.type = 'button';
    button.addEventListener('click', () => print([numberBasicsSheet(answers)]));
    printActions.append(button);
  }
  page.append(intro, nav, ...sections, printActions);
  return page;
}

function numberBasicsSheet(answers) {
  const sheet = element('article', 'sheet number-worksheet');
  const meta = element('div', 'meta');
  meta.append(element('h2', '', answers ? '수의 기초 정답·해설' : '수의 기초 연습지'));
  if (!answers) meta.append(element('p', 'identity', '이름 ____________　맞힌 문제 ______ / 9'));
  const list = element('ol', 'number-worksheet-list');
  for (const lesson of lessons) {
    for (const [index, question] of lesson.questions.entries()) {
      const item = element('li');
      if (index === 0) item.append(element('p', 'number-worksheet-topic', lesson.title));
      item.append(element('p', 'prompt', question.prompt));
      if (answers) {
        item.append(
          element('strong', 'answer', `정답 ${format.format(question.answer)}`),
          element('p', 'explanation', question.solution),
        );
      } else {
        item.append(element('div', 'blank'));
      }
      list.append(item);
    }
  }
  sheet.append(meta);
  if (!answers) {
    sheet.append(placeTable([{ label: '첫 번째 수' }, { label: '더할 수' }, { label: '답' }], '필요할 때 자리표에 직접 써 보세요'));
  }
  sheet.append(list);
  return sheet;
}
