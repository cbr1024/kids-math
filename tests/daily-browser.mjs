import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const browser = await chromium.launch({
  executablePath: process.env.BRAVE_EXECUTABLE ?? '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
  headless: true,
});
const url = process.env.KIDS_MATH_URL ?? 'http://127.0.0.1:8278/';
const evidence = process.env.KIDS_MATH_DAILY_EVIDENCE;

try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, timezoneId: 'Asia/Seoul' });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => { window.print = () => {}; });
  await page.clock.setFixedTime(new Date('2027-02-27T01:00:00Z'));
  if (evidence) await mkdir(evidence, { recursive: true });
  assert.equal((await page.goto(url))?.status(), 200);
  const cards = page.getByRole('navigation', { name: '과목 선택' });
  assert.equal(await cards.count(), 1, '첫 화면에 과목 선택 메뉴가 있어야 합니다.');
  assert.equal(await cards.getByRole('link').count(), 4);
  if (evidence) await page.screenshot({ path: join(evidence, 'daily-home.jpg'), quality: 85 });
  await cards.getByRole('link', { name: /^수학/u }).click();
  assert.deepEqual(await page.getByRole('navigation', { name: '수학 단원' }).locator('strong').allTextContents(),
    ['수의 이해', '자리 이해', '더하기', '빼기']);
  if (evidence) await page.screenshot({ path: join(evidence, 'daily-math-menu.jpg'), quality: 85 });

  await page.getByRole('link', { name: /^더하기/u }).click();
  const questions = page.locator('.daily-questions > li');
  const first = questions.first();
  assert.equal(await questions.count(), 8);
  assert.equal(await page.getByLabel('학습 날짜').inputValue(), '2027-02-27');
  const originalPrompts = await page.locator('.daily-question').allTextContents();
  assert.equal(await questions.locator('input, textarea, form').count(), 0, '학습지는 손으로 풀이할 수 있게 표시합니다.');
  await first.getByText('풀이 보기', { exact: true }).click();
  assert.equal(await first.locator('details ol li').count() >= 2, true);
  assert.match(await first.locator('details').textContent(), /정답/u);
  if (evidence) await first.screenshot({ path: join(evidence, 'daily-solution.jpg'), quality: 85 });
  await page.getByRole('button', { name: '문제 초기화', exact: true }).click();
  assert.match(await page.locator('#worksheet-edition').textContent(), /2회차/u);
  const secondPrompts = await page.locator('.daily-question').allTextContents();
  assert.notDeepEqual(secondPrompts, originalPrompts);
  await page.reload();
  assert.deepEqual(await page.locator('.daily-question').allTextContents(), secondPrompts);
  assert.match(await page.locator('#worksheet-edition').textContent(), /2회차/u);
  await page.getByRole('button', { name: '다음 날짜' }).click();
  assert.equal(await page.getByLabel('학습 날짜').inputValue(), '2027-02-28');
  assert.notDeepEqual(await page.locator('.daily-question').allTextContents(), originalPrompts);
  assert.match(await page.locator('#worksheet-edition').textContent(), /1회차/u);
  await page.getByRole('button', { name: '오늘' }).click();
  assert.deepEqual(await page.locator('.daily-question').allTextContents(), secondPrompts);
  assert.match(await page.locator('#worksheet-edition').textContent(), /2회차/u);
  await page.getByRole('button', { name: '이전 회차', exact: true }).click();
  assert.deepEqual(await page.locator('.daily-question').allTextContents(), originalPrompts);
  await page.getByRole('button', { name: '문제 초기화', exact: true }).click();
  const printedSets = [];
  for (const [button, name] of [['문제지 인쇄', 'questions'], ['정답·풀이 인쇄', 'solutions']]) {
    await page.getByRole('button', { name: button, exact: true }).click();
    const sheet = page.locator('#print-output .sheet');
    assert.equal(await sheet.getAttribute('data-date'), '2027-02-27');
    assert.equal(await sheet.getAttribute('data-edition'), '2');
    printedSets.push(await sheet.locator('.daily-question').allTextContents());
    const pdf = await page.pdf({ preferCSSPageSize: true });
    const info = execFileSync('pdfinfo', ['-'], { input: pdf, encoding: 'utf8' });
    const pdfText = execFileSync('pdftotext', ['-layout', '-', '-'], { input: pdf, encoding: 'utf8' });
    assert.match(info, /\(A4\)/u);
    assert.match(pdfText, /2월\s*27일.*2회차/u);
    assert.match(info, /^Pages:\s+1$/m);
    if (name === 'questions') {
      assert.doesNotMatch(pdfText, /정답/u);
    } else {
      assert.match(pdfText, /정답/u);
      assert.match(pdfText, /더 세어/u);
    }
    if (evidence) {
      const image = execFileSync('pdftoppm', ['-png', '-f', '1', '-l', '1', '-singlefile', '-r', '110', '-'], { input: pdf });
      await writeFile(join(evidence, `print-${name}.png`), image);
    }
    await page.evaluate(() => dispatchEvent(new Event('afterprint')));
  }
  assert.deepEqual(printedSets[0], printedSets[1]);
  assert.deepEqual(printedSets[0], secondPrompts);
  if (evidence) await page.screenshot({ path: join(evidence, 'print-workspace.jpg'), quality: 85 });
  await page.getByLabel('학습 날짜').fill('2027-03-01');
  assert.equal(await page.getByLabel('학습 날짜').inputValue(), '2027-03-01');
  assert.match(await page.locator('#worksheet-edition').textContent(), /1회차/u);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);

  for (const title of ['수의 이해', '자리 이해', '빼기']) {
    await page.getByRole('link', { name: '수학 단원', exact: true }).click();
    await page.getByRole('link', { name: new RegExp(`^${title}`, 'u') }).click();
    assert.equal(await page.getByRole('heading', { name: title, exact: true }).count(), 1);
    assert.equal(await questions.count(), 8);
    assert.match(await page.locator('#worksheet-edition').textContent(), /1회차/u);
    await questions.last().getByText('풀이 보기', { exact: true }).click();
    const explanation = await questions.last().locator('details[open]').textContent();
    assert.match(explanation, /정답/u);
    if (title === '빼기') {
      assert.match(explanation, /묶음 하나를 풀어요/u);
      if (evidence) await questions.last().screenshot({ path: join(evidence, 'daily-subtraction.jpg'), quality: 85 });
    }
    await page.getByRole('button', { name: '정답·풀이 인쇄', exact: true }).click();
    const pdf = await page.pdf({ preferCSSPageSize: true });
    const info = execFileSync('pdfinfo', ['-'], { input: pdf, encoding: 'utf8' });
    const pdfText = execFileSync('pdftotext', ['-layout', '-', '-'], { input: pdf, encoding: 'utf8' });
    assert.match(info, /^Pages:\s+1$/m, title);
    assert.equal([...pdfText.matchAll(/정답\s+\d/gu)].length, 8, title);
    await page.evaluate(() => dispatchEvent(new Event('afterprint')));
  }

  for (const title of ['국어', '영어', '한문']) {
    await page.getByRole('link', { name: '전체 과목', exact: true }).click();
    await cards.getByRole('link', { name: new RegExp(`^${title}`, 'u') }).click();
    assert.equal(await page.getByRole('heading', { name: title, exact: true }).count(), 1);
    assert.equal(await page.getByLabel('학습 날짜').inputValue(), '2027-02-27');
    assert.equal(await page.locator('.question-list > li').count(), 30);
    const printable = page.locator('.question-list > li :is(.prompt, .passage)');
    const before = await printable.allTextContents();
    await page.getByRole('button', { name: '문제 초기화', exact: true }).click();
    assert.notDeepEqual(await printable.allTextContents(), before);
    assert.match(await page.locator('#worksheet-edition').textContent(), /2회차/u);
    await page.locator('.question-list > li').first().getByText('풀이 보기', { exact: true }).click();
    assert.equal(await page.locator('.question-list > li details[open]').count(), 1);
  }

  await page.setViewportSize({ width: 320, height: 700 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
  const desktop = await browser.newPage({ viewport: { width: 1220, height: 880 } });
  desktop.on('pageerror', (error) => errors.push(error.message));
  const desktopUrl = new URL(url);
  desktopUrl.searchParams.set('subject', 'math');
  desktopUrl.searchParams.set('topic', 'addition');
  desktopUrl.searchParams.set('date', '2027-02-27');
  await desktop.goto(desktopUrl.href);
  await desktop.locator('.worksheet-preview .sheet').waitFor();
  if (evidence) await desktop.screenshot({ path: join(evidence, 'print-desktop.jpg'), quality: 85 });

  desktopUrl.searchParams.delete('date');
  desktopUrl.searchParams.delete('topic');
  desktopUrl.searchParams.set('view', 'worksheets');
  await desktop.goto(desktopUrl.href);
  const archivePrompts = desktop.locator('#out .question-list .prompt');
  const originalArchive = await archivePrompts.allTextContents();
  await desktop.locator('#legacy-reset').click();
  const resetArchive = await archivePrompts.allTextContents();
  assert.notDeepEqual(resetArchive, originalArchive);
  await desktop.locator('#next').click();
  assert.equal(await desktop.locator('#legacy-edition').textContent(), '1회차');
  await desktop.locator('#prev').click();
  assert.equal(await desktop.locator('#legacy-edition').textContent(), '2회차');
  assert.deepEqual(await archivePrompts.allTextContents(), resetArchive);

  assert.deepEqual(errors, []);
  console.log('과목 4종 · 수학 단원 4종 · 날짜별 초기화·저장·되돌리기 · 답안 입력 없음 · 같은 회차 문제지·풀이 PDF 확인');
} finally {
  await browser.close();
}
