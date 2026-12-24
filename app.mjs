import { dateKey, holidayCalendarRange, months, schoolDays, studyDate, today } from './calendar.mjs?v=calendar-days';
import { dateBar, mathWorkspace, solutionDetails, worksheetDesk } from './daily-practice.mjs?v=readability';
import { supplementalOrder } from './daily-order.mjs';
import { element, sentenceLines } from './dom.mjs?v=readability';
import { dailyQuestionCount, mathTopics } from './subjects/daily-math.mjs?v=curriculum';
import { mathProblems } from './subjects/math.mjs?v=print-20261223';
import { numberBasicsPage } from './subjects/number-basics.mjs?v=readability';
import { koreanProblems } from './subjects/korean.mjs?v=curriculum';
import { englishProblems } from './subjects/english.mjs?v=curriculum';
import { hanjaProblems } from './subjects/hanja.mjs?v=curriculum';
import { currentEdition, shiftEdition, withEdition, worksheetDateLabel } from './worksheet-edition.mjs?v=calendar-days';

const subjects = [
  { id: 'math', glyph: '＋', title: '수학', description: '초등 1~2학년 · 수와 계산', grade: '초등 1~2학년 복습', generate: mathProblems },
  { id: 'korean', glyph: '가', title: '국어', description: '초등 1~2학년 · 읽기', grade: '초등 1~2학년 · 중심 내용과 인물의 마음', generate: koreanProblems },
  { id: 'english', glyph: 'Aa', title: '영어', description: '초등 3~4학년 · 영어 기초', grade: '초등 3~4학년 · 알파벳과 짧은 문장', generate: englishProblems },
  { id: 'hanja', glyph: '字', title: '한문', description: '국어 보충 · 생활 한자어', grade: '국어 어휘 보충 · 생활 한자어', generate: hanjaProblems },
];

const byId = (id) => document.getElementById(id);
const output = byId('out');
const printOutput = byId('print-output');
const homeLink = byId('home-link');
const subjectNav = byId('subject-nav');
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
  const copy = element('div', 'hero-copy');
  copy.append(
    element('h1', '', '오늘 풀 학습지를 골라요'),
    element('p', '', '과목과 날짜를 고르면 문제지와 풀이를 바로 인쇄할 수 있어요.'),
  );
  const cover = element('img', 'hero-art');
  cover.src = './assets/study-desk.webp';
  cover.alt = '';
  cover.width = 1080;
  cover.height = 577;
  title.append(copy, cover);
  section.append(
    title,
    navigation('과목 선택', subjects, (subject) => ({ subject })),
  );
  return section;
}

function mathPage(topic, date, navigate, chooseTopic, showBasics) {
  const section = element('section', 'subject-page');
  const units = element('div', 'topic-tabs');
  units.setAttribute('role', 'group');
  units.setAttribute('aria-label', '수학 단원');
  for (const { id, title } of [{ id: 'all', title: '전체' }, ...mathTopics]) {
    const button = element('button', '', title);
    button.type = 'button';
    button.id = `topic-${id}`;
    button.setAttribute('aria-pressed', String((topic?.id ?? 'all') === id));
    button.addEventListener('click', () => chooseTopic(id));
    units.append(button);
  }
  section.append(element('h1', '', '수학'), units, mathWorkspace(topic, date, navigate, printArticles));
  if (topic?.id === 'places') {
    const basics = element('details', 'basics-guide');
    basics.open = showBasics;
    basics.append(element('summary', '', '자리표와 수의 기초 복습'), numberBasicsPage(printArticles));
    section.append(basics);
  }
  return section;
}

function calendarDayPage(subject, date, navigate) {
  const page = element('section', 'subject-page');
  const tools = element('div', 'worksheet-desk-tools');
  tools.append(dateBar(date, navigate));
  const notice = element('section', date.restDay ? 'calendar-notice rest-day' : 'calendar-notice');
  if (date.restDay) {
    const picture = element('img', 'rest-art');
    picture.src = './assets/rest-day.webp';
    picture.alt = '강아지는 공을 튕기고 토끼는 바람개비를 들고 놀아요.';
    picture.width = 960;
    picture.height = 640;
    notice.append(element('p', 'rest-reason', date.restDay), element('h2', '', '오늘은 노는 날~'), picture);
  } else {
    notice.append(
      element('h2', '', '공휴일 일정이 아직 없어요'),
      element('p', '', `${holidayCalendarRange} 날짜를 골라 주세요.`),
    );
  }
  page.append(element('h1', '', subject.title), tools, notice);
  return page;
}

function makeSheet(date, subject, answers, { previewing = true, limit } = {}) {
  const generated = subject.generate(date);
  const problems = limit ? supplementalOrder(generated.slice(0, limit), date, subject.id) : generated;
  const sheet = element('article', answers ? 'sheet answers' : 'sheet');
  if (limit) sheet.classList.add('daily-supplement');
  if (limit && subject.id === 'korean') sheet.classList.add('reading-sheet');
  sheet.dataset.subject = subject.title;
  sheet.dataset.date = dateKey(date);
  sheet.dataset.edition = String(date.edition + 1);

  const meta = element('div', 'meta');
  const label = worksheetDateLabel(date);
  const view = answers ? '정답·해설' : '문제지';
  meta.append(
    element('p', 'sheet-date', label),
    element('h2', '', `${subject.title} ${view}`),
    element('p', 'sheet-curriculum', subject.grade),
  );
  if (!answers) {
    meta.append(element('p', 'identity', `이름 ____________　맞힌 문제 ______ / ${problems.length}`));
  }

  const list = element('ol', 'question-list');
  for (const [prompt, answer, explanation, passage] of problems) {
    const item = element('li');
    if (passage && (!answers || limit)) {
      const reading = element('p', 'passage');
      reading.append(...sentenceLines(passage));
      item.append(reading);
    }
    if (answers) {
      if (limit) item.append(element('p', 'prompt', prompt));
      item.append(element('strong', 'answer', `정답 ${answer}`), element('p', 'explanation', explanation));
    } else {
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
  const section = element('section', 'subject-page');
  section.append(
    element('h1', '', subject.title),
    worksheetDesk({
      date, navigate, scopes: [subject.id], print: printArticles,
      makeSheets: ([day], answers, previewing) => [makeSheet(day, subject, answers, { previewing, limit: dailyQuestionCount })],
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
  byId('legacy-edition').textContent = `문제 세트 ${edition + 1}`;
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
  const topic = subject?.id === 'math' && mathTopics.find(({ id }) => id === (basics ? 'places' : params.get('topic')));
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
  const chooseTopic = (id) => {
    if (id === (topic?.id ?? 'all')) return;
    const options = { subject: 'math', date: dateKey(date) };
    if (id !== 'all') options.topic = id;
    history.replaceState(null, '', pageUrl(options));
    render();
    byId(`topic-${id}`)?.focus({ preventScroll: true });
  };

  homeLink.href = pageUrl();
  subjectNav.hidden = !subject;
  if (subject) {
    subjectNav.replaceChildren(...subjects.map((entry) => {
      const entryLink = link(entry.title, { subject: entry.id, date: dateKey(date) });
      if (entry.id === subject.id) entryLink.setAttribute('aria-current', 'page');
      return entryLink;
    }));
  }
  const stamp = byId('today-stamp');
  const current = today();
  stamp.hidden = Boolean(subject);
  stamp.dateTime = dateKey(current);
  stamp.textContent = `${current.month}월 ${current.day}일 ${current.weekday}요일`;
  legacyControls.hidden = !isLegacy;

  let view;
  if (!subject) view = homePage();
  else if (isLegacy) view = legacySheet(subject);
  else if (!date.session) view = calendarDayPage(subject, date, navigate);
  else if (subject.id === 'math') view = mathPage(topic, date, navigate, chooseTopic, basics);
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
