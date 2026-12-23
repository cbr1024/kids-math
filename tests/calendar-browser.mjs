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
const evidence = process.env.KIDS_MATH_CALENDAR_EVIDENCE;

try {
  if (evidence) await mkdir(evidence, { recursive: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
  });
  const target = new URL(url);
  target.searchParams.set('subject', 'math');
  target.searchParams.set('topic', 'addition');
  target.searchParams.set('date', '2027-10-01');
  assert.equal((await page.goto(target.href))?.status(), 200);
  const field = page.getByLabel('학습 날짜');
  const status = page.locator('#worksheet-edition');
  const prompts = page.locator('.daily-question');
  const storyPositions = () => page.locator('.daily-item').evaluateAll((items) =>
    items.map((item) => item.classList.contains('story-item')));
  assert.equal(await status.textContent(), '10-1 · 문제 세트 1');
  const initial = await prompts.allTextContents();
  const initialPositions = await storyPositions();
  assert.equal(initial.length, 15);

  async function verifyRestDay(reason) {
    const notice = page.locator('#out .rest-day');
    assert.equal(await notice.getByRole('heading').textContent(), '오늘은 노는 날~');
    assert.match(await notice.locator('.rest-reason').textContent(), reason);
    assert.equal(await notice.getByRole('img').evaluate(async (image) => {
      await image.decode();
      return image.naturalWidth;
    }), 960);
    assert.equal(await page.locator('#out .sheet, #out .worksheet-print-actions, #out .reset-worksheet').count(), 0);
    assert.ok(await field.isVisible());
  }

  await page.getByRole('button', { name: '다음 날짜' }).click();
  assert.equal(await field.inputValue(), '2027-10-02');
  await verifyRestDay(/토요일/u);
  if (evidence) await page.screenshot({ path: join(evidence, 'weekend-mobile.jpg'), quality: 90 });
  await field.fill('2027-10-04');
  await verifyRestDay(/대체공휴일.*개천절/u);

  const navigation = page.getByRole('navigation', { name: '과목 바로가기' });
  for (const title of ['국어', '영어', '한문', '수학']) {
    await navigation.getByRole('link', { name: title, exact: true }).click();
    assert.equal(await page.locator('#out h1').textContent(), title);
    assert.equal(await field.inputValue(), '2027-10-04');
    await verifyRestDay(/개천절/u);
  }
  await page.setViewportSize({ width: 320, height: 700 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
  await page.setViewportSize({ width: 390, height: 844 });

  await page.goto(target.href);
  await field.fill('2027-10-04');
  assert.equal(new URL(page.url()).searchParams.get('topic'), 'addition');
  await page.getByRole('button', { name: '다음 날짜' }).click();
  assert.equal(await field.inputValue(), '2027-10-05');
  assert.equal(await status.textContent(), '10-2 · 문제 세트 1');
  assert.equal(await page.getByRole('button', { name: '더하기', exact: true }).getAttribute('aria-pressed'), 'true');
  const shuffled = await prompts.allTextContents();
  assert.notDeepEqual(shuffled, initial);
  assert.notDeepEqual(await storyPositions(), initialPositions);
  await field.fill('2027-10-01');
  assert.deepEqual(await prompts.allTextContents(), initial);
  await field.fill('2027-10-05');
  await page.reload();
  assert.deepEqual(await prompts.allTextContents(), shuffled);
  if (evidence) await page.screenshot({ path: join(evidence, 'weekday-mobile.jpg'), quality: 90 });

  await field.fill('2022-10-04');
  assert.equal(await status.textContent(), '10-1 · 문제 세트 1');
  await field.fill('2028-02-01');
  assert.equal(await page.locator('.calendar-notice h2').textContent(), '공휴일 일정이 아직 없어요');
  assert.equal(await page.locator('#out .sheet, #out .rest-art').count(), 0);

  const desktop = await browser.newPage({ viewport: { width: 1200, height: 970 } });
  target.searchParams.set('date', '2027-10-04');
  assert.equal((await desktop.goto(target.href))?.status(), 200);
  await desktop.locator('.rest-art').evaluate((image) => image.decode());
  assert.equal(await desktop.locator('.rest-day h2').textContent(), '오늘은 노는 날~');
  if (evidence) await desktop.screenshot({ path: join(evidence, 'holiday-desktop.jpg'), quality: 90 });
  assert.deepEqual(errors, []);
  console.log('Brave 달력 확인 · 주말과 대체공휴일 · 4과목 쉬는 날 · 월-회차 · 날짜별 순서 복원');
} finally {
  await browser.close();
}
