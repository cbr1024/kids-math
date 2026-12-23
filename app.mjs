import { dateKey, months, schoolDays, studyDate, today } from './calendar.mjs?v=daily-20261223';
import { mathPrintPack, practicePage, solutionDetails, worksheetDesk } from './daily-practice.mjs?v=15-20261223';
import { element } from './dom.mjs';
import { dailyQuestionCount, mathTopics } from './subjects/daily-math.mjs?v=15-20261223';
import { mathProblems } from './subjects/math.mjs?v=print-20261223';
import { numberBasicsPage } from './subjects/number-basics.mjs?v=print-20261223';
import { koreanProblems } from './subjects/korean.mjs';
import { englishProblems } from './subjects/english.mjs';
import { hanjaProblems } from './subjects/hanja.mjs';
import { currentEdition, shiftEdition, withEdition, worksheetDateLabel } from './worksheet-edition.mjs';

const subjects = [
  { id: 'math', glyph: '＋', title: '수학', description: '수와 계산', generate: mathProblems },
  { id: 'korean', glyph: '가', title: '국어', description: '읽고 이해하기', generate: koreanProblems },
  { id: 'english', glyph: 'Aa', title: '영어', description: '알파벳과 단어', generate: englishProblems },
  { id: 'hanja', glyph: '字', title: '한문', description: '한자의 뜻과 소리', generate: hanjaProblems },
];

const byId = (id) => document.getElementById(id);
const output = byId('out');
const printOutput = byId('print-output');
const homeLink = byId('home-link');
const subjectBack = byId('subject-back');
const legacyControls = byId('legacy-controls');
const legacyMonth = byId('month');
const legacyDay = byId('day');
let legacyDate = schoolDays[0];
let showAnswers = false;

function pageUrl(options = {}) {
  const url = new URL(location.href);
  for (const key of ['subject', 'topic', 'date', 'view', 'unit']) url.searchParams.delete(key);
  for (const [key, value] of Object.entries(options)) url.searchParams.set(key, value);
  url.hash = '';
  return url;
}

function link(text, options, className) {
  const anchor = element('a', className, text);
  anchor.href = pageUrl(options);
  return anchor;
}

function navigation(title, items, options) {
  const nav = element('nav', 'study-cards');
  nav.setAttribute('aria-label', title);
  for (const item of items) {
    const card = link(undefined, options(item.id), `study-card study-card-${item.id}`);
    const glyph = element('span', 'subject-glyph', item.glyph);
    glyph.setAttribute('aria-hidden', 'true');
    const copy = element('span', 'study-card-copy');
    copy.append(element('strong', '', item.title), element('small', '', item.description));
    card.append(glyph, copy);
    nav.append(card);
  }
  return nav;
}

function homePage() {
  const section = element('section', 'study-menu study-home');
  const title = element('div', 'study-home-title');
  title.append(element('h1', '', '오늘은 어떤 학습지를 풀까요?'));
  section.append(
    title,
    navigation('과목 선택', subjects, (subject) => ({ subject })),
  );
  return section;
}

function mathMenu(date, navigate) {
  const section = element('section', 'study-menu');
  const materials = element('div', 'study-materials');
  materials.append(
    link('수의 기초 복습', { unit: 'number-basics' }),
    link('30문제 인쇄 학습지', { subject: 'math', view: 'worksheets' }),
  );
  section.append(
    element('h1', '', '수학'),
    navigation('수학 단원', mathTopics, (topic) => ({ subject: 'math', topic, date: dateKey(date) })),
    mathPrintPack(date, navigate, printArticles),
    materials,
  );
  return section;
}

function makeSheet(date, subject, answers, { previewing = true, limit } = {}) {
  const problems = subject.generate(date).slice(0, limit);
  const sheet = element('article', answers ? 'sheet answers' : 'sheet');
  sheet.dataset.subject = subject.title;
  sheet.dataset.date = dateKey(date);
  sheet.dataset.edition = String(date.edition + 1);

  const meta = element('div', 'meta');
  const label = worksheetDateLabel(date);
  const view = answers ? '정답·해설' : '문제지';
  meta.append(
    element('p', 'sheet-date', date.description ? `${label} · ${date.description}` : label),
    element('h2', '', `${subject.title} ${view}`),
  );
  if (!answers) {
    meta.append(element('p', 'identity', `이름 ____________　맞힌 문제 ______ / ${problems.length}`));
  }

  const list = element('ol', 'question-list');
  for (const [prompt, answer, explanation, passage] of problems) {
    const item = element('li');
    if (answers) {
      if (limit) item.append(element('p', 'prompt', prompt));
      item.append(element('strong', 'answer', `정답 ${answer}`), element('p', 'explanation', explanation));
    } else {
      if (passage) item.append(element('p', 'passage', passage));
      item.append(element('p', 'prompt', prompt), element('div', 'blank'));
      if (previewing) item.append(solutionDetails([explanation], answer));
    }
    list.append(item);
  }
  sheet.append(meta, list);
  return sheet;
}

function printArticles(articles) {
  printOutput.replaceChildren(...articles);
  document.body.classList.add('is-printing');
  window.print();
}

window.addEventListener('afterprint', () => {
  document.body.classList.remove('is-printing');
  printOutput.replaceChildren();
});

function supplementalPage(subject, date, navigate) {
  const section = element('section', 'daily-practice');
  section.append(
    element('h1', '', subject.title),
    worksheetDesk({
      date, navigate, scope: subject.id, print: printArticles,
      makeSheets: (day, answers, previewing) => [makeSheet(day, subject, answers, { previewing, limit: dailyQuestionCount })],
      archiveLink: link('2027년 1~2월 인쇄 학습지', { subject: subject.id, view: 'worksheets' }, 'worksheet-archive'),
    }),
  );
  return section;
}

function legacySheet(subject) {
  const edition = currentEdition(subject.id, legacyDate);
  const previous = byId('legacy-previous-edition');
  const reset = byId('legacy-reset');
  const prepareSheet = (date, previewing = false) =>
    makeSheet(withEdition(date, date === legacyDate ? edition : currentEdition(subject.id, date)), subject, showAnswers, { previewing });
  const sameMonth = schoolDays.filter((date) => date.month === legacyDate.month);
  legacyMonth.value = String(legacyDate.month);
  legacyDay.replaceChildren(...sameMonth.map((date) =>
    new Option(`${date.month}월 ${date.day}일 (${date.weekday})`, date.index)));
  legacyDay.value = String(legacyDate.index);
  byId('prev').disabled = legacyDate.index === 0;
  byId('next').disabled = legacyDate.index === schoolDays.length - 1;
  byId('problem-view').setAttribute('aria-pressed', String(!showAnswers));
  byId('key').setAttribute('aria-pressed', String(showAnswers));
  byId('legacy-edition').textContent = `${edition + 1}회차`;
  previous.hidden = edition === 0;
  reset.onclick = () => {
    shiftEdition(subject.id, legacyDate, 1);
    render();
  };
  previous.onclick = () => {
    shiftEdition(subject.id, legacyDate, -1);
    render();
    if (previous.hidden) reset.focus();
  };
  byId('all').onclick = () => printArticles(sameMonth.map((date) => prepareSheet(date)));
  byId('print').onclick = () => printArticles([prepareSheet(legacyDate)]);
  return prepareSheet(legacyDate, true);
}

function render() {
  const params = new URLSearchParams(location.search);
  const basics = params.get('unit') === 'number-basics';
  const subject = subjects.find(({ id }) => id === (basics ? 'math' : params.get('subject')));
  const topic = subject?.id === 'math' && mathTopics.find(({ id }) => id === params.get('topic'));
  const isLegacy = Boolean(subject && params.get('view') === 'worksheets' && !basics);
  const date = studyDate(params.get('date')) ?? today();
  const navigate = (target) => {
    const options = { subject: subject.id, date: dateKey(target) };
    if (topic) options.topic = topic.id;
    const url = pageUrl(options);
    if (url.href === location.href) return;
    const focused = document.activeElement?.id;
    history.pushState(null, '', url);
    render();
    if (focused) byId(focused)?.focus({ preventScroll: true });
  };

  homeLink.href = pageUrl();
  homeLink.textContent = subject ? '← 전체 과목' : '매일 공부';
  homeLink.classList.toggle('back-link', Boolean(subject));
  const stamp = byId('today-stamp');
  const current = today();
  stamp.hidden = Boolean(subject);
  stamp.dateTime = dateKey(current);
  stamp.textContent = `${current.month}월 ${current.day}일 ${current.weekday}요일`;
  subjectBack.hidden = !(subject?.id === 'math' && (basics || topic || isLegacy));
  subjectBack.href = pageUrl(topic ? { subject: 'math', date: dateKey(date) } : { subject: 'math' });
  subjectBack.textContent = '수학 단원';
  legacyControls.hidden = !isLegacy;

  let view;
  if (!subject) view = homePage();
  else if (basics) view = numberBasicsPage(printArticles);
  else if (isLegacy) view = legacySheet(subject);
  else if (topic) view = practicePage(topic, date, navigate, printArticles);
  else if (subject.id === 'math') view = mathMenu(date, navigate);
  else view = supplementalPage(subject, date, navigate);

  document.title = subject ? `${topic?.title ?? (basics ? '수의 기초' : subject.title)} · 매일 공부` : '매일 공부';
  output.replaceChildren(view);
}

legacyMonth.replaceChildren(...months.map((month) =>
  new Option(`${month.number}월 · ${month.description}`, month.number)));
legacyMonth.addEventListener('change', () => {
  legacyDate = schoolDays.find((date) => date.month === Number(legacyMonth.value));
  render();
});
legacyDay.addEventListener('change', () => {
  legacyDate = schoolDays[Number(legacyDay.value)];
  render();
});
for (const [id, direction] of [['prev', -1], ['next', 1]]) {
  byId(id).addEventListener('click', () => {
    const nextDate = schoolDays[legacyDate.index + direction];
    if (nextDate) {
      legacyDate = nextDate;
      render();
    }
  });
}
for (const [id, answers] of [['problem-view', false], ['key', true]]) {
  byId(id).addEventListener('click', () => {
    showAnswers = answers;
    render();
  });
}
window.addEventListener('popstate', render);
render();
