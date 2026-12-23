import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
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
  const [left, right] = originalPrompts[0].match(/\d+/g).map(Number);
  await first.locator('input').fill('0');
  await first.getByRole('button', { name: '확인' }).click();
  assert.match(await first.getByRole('status').textContent(), /다시/u);
  await first.locator('input').fill(String(left + right));
  await first.getByRole('button', { name: '확인' }).click();
  assert.match(await page.locator('#daily-progress').textContent(), /1\s*\/\s*8/u);
  await first.getByText('풀이 보기', { exact: true }).click();
  assert.equal(await first.locator('details ol li').count() >= 2, true);
  assert.match(await first.locator('details').textContent(), new RegExp(String(left + right)));
  if (evidence) await first.screenshot({ path: join(evidence, 'daily-solution.jpg'), quality: 85 });
  await page.reload();
  assert.match(await page.locator('#daily-progress').textContent(), /1\s*\/\s*8/u);
  await page.getByRole('button', { name: '다음 날짜' }).click();
  assert.equal(await page.getByLabel('학습 날짜').inputValue(), '2027-02-28');
  assert.notDeepEqual(await page.locator('.daily-question').allTextContents(), originalPrompts);
  assert.match(await page.locator('#daily-progress').textContent(), /0\s*\/\s*8/u);
  await page.getByRole('button', { name: '오늘' }).click();
  assert.deepEqual(await page.locator('.daily-question').allTextContents(), originalPrompts);
  assert.match(await page.locator('#daily-progress').textContent(), /1\s*\/\s*8/u);
  await page.getByLabel('학습 날짜').fill('2027-03-01');
  assert.equal(await page.getByLabel('학습 날짜').inputValue(), '2027-03-01');
  assert.match(await page.locator('#daily-progress').textContent(), /0\s*\/\s*8/u);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);

  for (const title of ['수의 이해', '자리 이해', '빼기']) {
    await page.getByRole('link', { name: '수학 단원', exact: true }).click();
    await page.getByRole('link', { name: new RegExp(`^${title}`, 'u') }).click();
    assert.equal(await page.getByRole('heading', { name: title, exact: true }).count(), 1);
    assert.equal(await questions.count(), 8);
    await questions.last().getByText('풀이 보기', { exact: true }).click();
    const explanation = await questions.last().locator('details[open]').textContent();
    assert.match(explanation, /정답/u);
    if (title === '빼기') {
      assert.match(explanation, /묶음 하나를 풀어요/u);
      if (evidence) await questions.last().screenshot({ path: join(evidence, 'daily-subtraction.jpg'), quality: 85 });
    }
  }

  for (const title of ['국어', '영어', '한문']) {
    await page.getByRole('link', { name: '전체 과목', exact: true }).click();
    await cards.getByRole('link', { name: new RegExp(`^${title}`, 'u') }).click();
    assert.equal(await page.getByRole('heading', { name: title, exact: true }).count(), 1);
    assert.equal(await page.getByLabel('학습 날짜').inputValue(), '2027-02-27');
    assert.equal(await page.locator('.question-list > li').count(), 30);
    await page.locator('.question-list > li').first().getByText('풀이 보기', { exact: true }).click();
    assert.equal(await page.locator('.question-list > li details[open]').count(), 1);
  }

  assert.deepEqual(errors, []);
  console.log('과목 4종 · 수학 단원 4종 · 주말과 월경계 · 문제별 풀이 · 기기 내 학습 기록 확인');
} finally {
  await browser.close();
}
