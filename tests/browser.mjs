import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const url = process.env.KIDS_MATH_URL ?? 'http://127.0.0.1:8278/';
const evidence = process.env.KIDS_MATH_EVIDENCE_DIR;
const basicsEvidence = process.env.KIDS_MATH_BASICS_EVIDENCE_DIR ?? evidence;
const subjectIds = { 국어: 'korean', 영어: 'english', 한문: 'hanja', 수학: 'math' };
const browser = await chromium.launch({
  executablePath: process.env.BRAVE_EXECUTABLE ?? '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
  headless: true,
});

const failures = [];

function worksheetUrl(subject = '수학') {
  const target = new URL(url);
  target.searchParams.set('subject', subjectIds[subject]);
  target.searchParams.set('view', 'worksheets');
  return target.href;
}

async function openPage(viewport, mobile = false) {
  const page = await browser.newPage({ viewport, hasTouch: mobile, isMobile: mobile });
  page.on('pageerror', (error) => failures.push(error.message));
  page.on('response', (response) => {
    if (response.status() >= 400) failures.push(`${response.status()} ${response.url()}`);
  });
  await page.addInitScript(() => {
    window.printCalls = 0;
    window.print = () => { window.printCalls += 1; };
  });
  const response = await page.goto(worksheetUrl());
  assert.equal(response?.status(), 200);
  await page.locator('#out .sheet').waitFor();
  await page.evaluate(() => document.fonts.ready);
  return page;
}

function questionNumbers(boxes) {
  return [...boxes.matchAll(/<word\b[^>]*>([1-9]|[12]\d|30)\.<\/word>/g)]
    .map((match) => Number(match[1]))
    .sort((left, right) => left - right);
}

async function verifyPrint(page, { button, count, subject, mode, image, singlePage = true }) {
  const previousDate = await page.locator('#out .sheet').getAttribute('data-date');
  const previousPrints = await page.evaluate(() => window.printCalls);
  await page.locator(button).click();
  assert.equal(await page.evaluate(() => window.printCalls), previousPrints + 1);

  const sheets = page.locator('#print-output .sheet');
  assert.equal(await sheets.count(), count);
  const dates = await sheets.evaluateAll((nodes) => nodes.map((node) => node.dataset.date));
  assert.equal(dates.length, new Set(dates).size);
  for (const sheet of await sheets.all()) {
    assert.equal(await sheet.locator('li').count(), 30);
    assert.equal(await sheet.locator('h2').textContent(), `${subject} ${mode}`);
  }

  const pdf = await page.pdf({ preferCSSPageSize: true });
  const info = execFileSync('pdfinfo', ['-'], { input: pdf, encoding: 'utf8' });
  assert.match(info, /^Page size:\s+59[45][\d.]* x 84[012][\d.]* pts \(A4\)$/m);
  const pageCount = Number(info.match(/^Pages:\s+(\d+)/m)?.[1]);
  if (singlePage) assert.equal(pageCount, count);
  const text = execFileSync('pdftotext', ['-layout', '-', '-'], { input: pdf, encoding: 'utf8' });
  const pages = text.split('\f').filter((part) => part.trim());
  const bbox = execFileSync('pdftotext', ['-bbox', '-', '-'], { input: pdf, encoding: 'utf8' });
  const boxes = [...bbox.matchAll(/<page\b[^>]*>([\s\S]*?)<\/page>/g)].map((match) => match[1]);
  assert.equal(boxes.length, pages.length);
  const worksheets = singlePage ? boxes : [bbox];
  assert.equal(worksheets.length, count);
  for (const [index, part] of worksheets.entries()) {
    assert.deepEqual(questionNumbers(part), Array.from({ length: 30 }, (_, question) => question + 1), dates[index]);
    const [, month, day] = dates[index].split('-').map(Number);
    assert.match(pages[index], new RegExp(`${month}월\\s*${day}일`));
  }

  if (evidence && image) {
    const screenshot = execFileSync('pdftoppm', ['-png', '-singlefile', '-r', '110', '-'], { input: pdf });
    await writeFile(join(evidence, image), screenshot);
  }

  await page.evaluate(() => dispatchEvent(new Event('afterprint')));
  assert.equal(await sheets.count(), 0);
  assert.equal(await page.locator('#out .sheet').getAttribute('data-date'), previousDate);
  console.log(`PDF · ${dates[0]}~${dates.at(-1)} · ${subject} ${mode} · A4 ${pageCount}장 · 날짜마다 1~30번 확인`);
}

async function verifyNumberBasics(mobile, desktop) {
  await mobile.getByRole('link', { name: '수학 단원', exact: true }).click();
  const basics = mobile.getByRole('link', { name: '수의 기초 복습', exact: true });
  assert.equal(await basics.count(), 1, '수학에서 수의 기초로 들어갈 수 있어야 합니다.');
  await basics.click();
  assert.equal(await mobile.locator('#number-basics h2').textContent(), '수의 기초');
  assert.deepEqual(await mobile.locator('.place-table:visible thead th').allTextContents(), ['수', '천', '백', '십', '일']);
  assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth), 390);
  if (basicsEvidence) await mobile.screenshot({ path: join(basicsEvidence, 'number-basics-mobile.jpg'), quality: 85 });

  async function answer(id, value) {
    const form = mobile.locator(`[data-exercise="${id}"]`);
    await form.locator('input').fill(value);
    await form.getByRole('button', { name: '확인' }).click();
    return form.getByRole('status').textContent();
  }

  assert.match(await answer('hundreds', '2'), /정답!/);
  assert.match(await answer('thousands', '2'), /정답!/);
  assert.match(await answer('hundreds-zero', '0'), /정답!/);
  await mobile.getByRole('button', { name: '다음 수', exact: true }).click();
  assert.match(await answer('next-119', '200'), /백의 자리.*십의 자리/u);
  if (basicsEvidence) await mobile.locator('[data-exercise="next-119"]').screenshot({
    path: join(basicsEvidence, 'number-basics-119.jpg'), quality: 85,
  });
  assert.match(await answer('next-119', '120'), /정답!/);
  assert.match(await answer('next-199', '200'), /정답!/);
  assert.match(await answer('next-999', '1,000'), /정답!/);

  await mobile.getByRole('button', { name: '자리 맞춰 더하기', exact: true }).click();
  assert.match(await answer('add-111-11', '1121'), /네 자리.*일의 자리/u);
  if (basicsEvidence) await mobile.locator('[data-exercise="add-111-11"]').screenshot({
    path: join(basicsEvidence, 'number-basics-1121.jpg'), quality: 85,
  });
  assert.match(await answer('add-111-11', '122'), /정답!/);
  assert.match(await answer('add-109-11', '120'), /정답!/);
  assert.match(await answer('add-105-12', ''), /숫자를 써/u);
  assert.match(await answer('add-105-12', '1,1,7'), /숫자를 써/u);
  assert.match(await answer('add-105-12', '117'), /정답!/);

  await mobile.getByRole('link', { name: '수학 단원', exact: true }).click();
  await mobile.getByRole('link', { name: '30문제 인쇄 학습지', exact: true }).click();
  assert.equal(await mobile.locator('#out h2').textContent(), '수학 문제지');
  assert.equal(await mobile.locator('#out li').count(), 30);

  const directUrl = new URL(url);
  directUrl.searchParams.set('unit', 'number-basics');
  await desktop.goto(directUrl.href);
  await desktop.locator('#number-basics').waitFor();
  for (const [label, title] of [
    ['수의 기초 연습지 인쇄 / PDF', '수의 기초 연습지'],
    ['수의 기초 정답지 인쇄 / PDF', '수의 기초 정답·해설'],
  ]) {
    await desktop.getByRole('button', { name: label, exact: true }).click();
    assert.equal(await desktop.locator('#print-output h2').textContent(), title);
    assert.equal(await desktop.locator('#print-output li').count(), 9);
    if (label.includes('연습지')) {
      assert.deepEqual(await desktop.locator('#print-output .place-table thead th').allTextContents(), ['수', '천', '백', '십', '일']);
    }
    const pdf = await desktop.pdf({ preferCSSPageSize: true });
    const info = execFileSync('pdfinfo', ['-'], { input: pdf, encoding: 'utf8' });
    const bbox = execFileSync('pdftotext', ['-bbox', '-', '-'], { input: pdf, encoding: 'utf8' });
    assert.match(info, /^Pages:\s+1$/m);
    assert.deepEqual(questionNumbers(bbox), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
    if (basicsEvidence && label.includes('연습지')) {
      const shot = execFileSync('pdftoppm', ['-png', '-singlefile', '-r', '110', '-'], { input: pdf });
      await writeFile(join(basicsEvidence, 'number-basics-print.png'), shot);
    }
    await desktop.evaluate(() => dispatchEvent(new Event('afterprint')));
  }
  console.log('수의 기초 · 직접 링크 · 0의 자리 · 119→200/120 · 199→200 · 999→1,000 · 111+11→1121/122 · 연습지·정답지 각 A4 한 장');
}

try {
  if (evidence) await mkdir(evidence, { recursive: true });
  if (basicsEvidence && basicsEvidence !== evidence) await mkdir(basicsEvidence, { recursive: true });

  const mobile = await openPage({ width: 390, height: 844 }, true);
  assert.equal(await mobile.locator('#out h2').textContent(), '수학 문제지');
  assert.equal(await mobile.locator('#out li').count(), 30);
  assert.equal(await mobile.locator('#prev').isDisabled(), true);
  assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth), 390);
  if (evidence) await mobile.screenshot({ path: join(evidence, 'math-mobile.jpg'), quality: 85 });

  await mobile.locator('#day').selectOption('20');
  assert.equal(await mobile.locator('#out .sheet').getAttribute('data-date'), '2027-01-29');
  await mobile.locator('#next').click();
  assert.equal(await mobile.locator('#out .sheet').getAttribute('data-date'), '2027-02-01');
  assert.equal(await mobile.locator('#month').inputValue(), '2');
  await mobile.locator('#prev').click();
  assert.equal(await mobile.locator('#out .sheet').getAttribute('data-date'), '2027-01-29');
  await mobile.locator('#month').selectOption('2');
  await mobile.locator('#day').selectOption('40');
  assert.equal(await mobile.locator('#out .sheet').getAttribute('data-date'), '2027-02-26');
  assert.equal(await mobile.locator('#next').isDisabled(), true);

  for (const subject of ['국어', '영어', '한문', '수학']) {
    await mobile.goto(worksheetUrl(subject));
    await mobile.locator('#month').selectOption('2');
    await mobile.locator('#day').selectOption('40');
    assert.equal(await mobile.locator('#day option:checked').textContent(), '2월 26일 (금)');
    assert.equal(await mobile.locator('#out h2').textContent(), `${subject} 문제지`);
    assert.equal(await mobile.locator('#out li').count(), 30);
    await mobile.locator('#key').click();
    assert.equal(await mobile.locator('#out h2').textContent(), `${subject} 정답·해설`);
    assert.equal(await mobile.locator('#out .answer').count(), 30);
  }
  console.log('모바일 · 과목 4종 문제지/정답지 · 날짜 왕복 · 월 경계 · 화면 넘침 없음');

  const desktop = await openPage({ width: 1180, height: 900 });
  if (evidence) await desktop.screenshot({ path: join(evidence, 'math-desktop.jpg'), quality: 85 });
  await verifyPrint(desktop, { button: '#print', count: 1, subject: '수학', mode: '문제지', image: 'math-print.png' });
  await verifyPrint(desktop, { button: '#all', count: 21, subject: '수학', mode: '문제지' });
  await desktop.locator('#key').click();
  await verifyPrint(desktop, { button: '#print', count: 1, subject: '수학', mode: '정답·해설', image: 'math-answers-print.png' });
  await verifyPrint(desktop, { button: '#all', count: 21, subject: '수학', mode: '정답·해설' });
  await desktop.locator('#month').selectOption('2');
  await verifyPrint(desktop, { button: '#all', count: 20, subject: '수학', mode: '정답·해설' });
  await desktop.locator('#problem-view').click();
  await verifyPrint(desktop, { button: '#all', count: 20, subject: '수학', mode: '문제지' });
  await mobile.locator('#problem-view').click();
  await verifyPrint(mobile, { button: '#print', count: 1, subject: '수학', mode: '문제지' });
  for (const subject of ['국어', '영어', '한문']) {
    await desktop.goto(worksheetUrl(subject));
    await desktop.locator('#month').selectOption('2');
    await verifyPrint(desktop, { button: '#print', count: 1, subject, mode: '문제지', singlePage: subject !== '국어' });
    await desktop.locator('#key').click();
    await verifyPrint(desktop, { button: '#print', count: 1, subject, mode: '정답·해설' });
  }

  await verifyNumberBasics(mobile, desktop);
  assert.deepEqual(failures, []);
  console.log('Brave 실제 탐색과 PDF 검증을 모두 마쳤습니다.');
} finally {
  await browser.close();
}
