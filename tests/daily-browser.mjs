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
const printEvidence = process.env.KIDS_MATH_PRINT_EVIDENCE ?? evidence;
const readingEvidence = process.env.KIDS_MATH_READABILITY_EVIDENCE;

try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, timezoneId: 'Asia/Seoul' });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => {
    window.printRequests = 0;
    window.print = () => { window.printRequests += 1; };
  });
  await page.clock.setFixedTime(new Date('2027-02-24T01:00:00Z'));
  if (evidence) await mkdir(evidence, { recursive: true });
  if (printEvidence && printEvidence !== evidence) await mkdir(printEvidence, { recursive: true });
  if (readingEvidence) await mkdir(readingEvidence, { recursive: true });
  assert.equal((await page.goto(url))?.status(), 200);
  const cards = page.getByRole('navigation', { name: '과목 선택' });
  assert.equal(await cards.count(), 1, '첫 화면에 과목 선택 메뉴가 있어야 합니다.');
  assert.equal(await cards.getByRole('link').count(), 4);
  await page.locator('.hero-art').evaluate((image) => image.decode());
  assert.ok(await page.locator('.hero-art').evaluate((image) => image.naturalWidth > 0));
  if (evidence) await page.screenshot({ path: join(evidence, 'daily-home.jpg'), quality: 85 });
  await cards.getByRole('link', { name: /^수학/u }).click();
  const unitTabs = page.getByRole('group', { name: '수학 단원' });
  assert.deepEqual(await unitTabs.getByRole('button').allTextContents(), ['전체', '수의 이해', '자리 이해', '더하기', '빼기']);
  assert.equal(await page.locator('.math-overview > .unit-preview').count(), 4);
  if (evidence) await page.screenshot({ path: join(evidence, 'daily-math-menu.jpg'), quality: 85 });
  await page.evaluate(() => { window.studyPageMarker = true; });
  await page.locator('.unit-preview summary').first().click();
  await page.locator('.unit-preview[open] .daily-question').first().waitFor();
  assert.equal(await page.locator('.unit-preview[open] .daily-question').count(), 15);

  await unitTabs.getByRole('button', { name: '더하기', exact: true }).click();
  assert.equal(await page.evaluate(() => window.studyPageMarker), true);
  assert.equal(await page.getByRole('heading', { name: '수학', exact: true }).count(), 1);
  const questions = page.locator('.daily-questions > li');
  const first = questions.first();
  assert.equal(await questions.count(), 15);
  assert.equal(await page.locator('.story-item').count(), 5);
  assert.equal(await page.locator('#out .extension-label').count(), 2);
  assert.match(await page.locator('#out .sheet-curriculum').textContent(), /초등 1~2학년/u);
  assert.equal(await page.getByLabel('학습 날짜').inputValue(), '2027-02-24');
  const originalPrompts = await page.locator('.daily-question').allTextContents();
  assert.equal(await questions.locator('input, textarea, form').count(), 0, '학습지는 손으로 풀이할 수 있게 표시합니다.');
  assert.equal(await page.locator('#worksheet-edition').textContent(), '2-16 · 문제 세트 1');
  await first.getByText('풀이 보기', { exact: true }).click();
  assert.equal(await first.locator('details ol li').count() >= 2, true);
  assert.match(await first.locator('details').textContent(), /정답/u);
  const story = page.locator('.story-item').filter({ hasText: '문구점' }).first();
  assert.match(await story.locator('.daily-question').textContent(), /문구점.*연필/u);
  assert.equal(await story.locator('.writing-space').isVisible(), false);
  const screenLines = story.locator('.sentence-line');
  assert.equal(await screenLines.count(), 3);
  assert.equal(await screenLines.first().evaluate((node) => getComputedStyle(node).display), 'block');
  assert.ok((await story.locator('summary').boundingBox()).height >= 44);
  if (!await story.locator('details[open]').count()) {
    await story.getByText('풀이 보기', { exact: true }).click();
  }
  assert.match(await story.locator('details[open]').textContent(), /처음에 있던 연필과 새로 온 연필을 합쳐요/u);
  if (evidence) await story.screenshot({ path: join(evidence, 'daily-solution.jpg'), quality: 85 });
  if (readingEvidence) await story.screenshot({ path: join(readingEvidence, 'math-solution.jpg'), quality: 90 });
  await page.getByRole('button', { name: '문제 초기화', exact: true }).click();
  assert.match(await page.locator('#worksheet-edition').textContent(), /문제 세트 2/u);
  const secondPrompts = await page.locator('.daily-question').allTextContents();
  assert.notDeepEqual(secondPrompts, originalPrompts);
  await page.reload();
  assert.deepEqual(await page.locator('.daily-question').allTextContents(), secondPrompts);
  assert.match(await page.locator('#worksheet-edition').textContent(), /문제 세트 2/u);
  await page.getByRole('button', { name: '다음 날짜' }).click();
  assert.equal(await page.getByLabel('학습 날짜').inputValue(), '2027-02-25');
  assert.notDeepEqual(await page.locator('.daily-question').allTextContents(), originalPrompts);
  assert.equal(await page.locator('#worksheet-edition').textContent(), '2-17 · 문제 세트 1');
  await page.getByRole('button', { name: '오늘' }).click();
  assert.deepEqual(await page.locator('.daily-question').allTextContents(), secondPrompts);
  assert.match(await page.locator('#worksheet-edition').textContent(), /문제 세트 2/u);
  await page.getByRole('button', { name: '이전 문제 세트', exact: true }).click();
  assert.deepEqual(await page.locator('.daily-question').allTextContents(), originalPrompts);
  await page.getByRole('button', { name: '문제 초기화', exact: true }).click();
  const printedSets = [];
  for (const [button, name] of [['문제지 인쇄', 'questions'], ['정답·풀이 인쇄', 'solutions']]) {
    await page.getByRole('button', { name: button, exact: true }).click();
    const sheet = page.locator('#print-output .sheet');
    assert.equal(await sheet.count(), name === 'questions' ? 1 : 2);
    for (const pageSheet of await sheet.all()) {
      assert.equal(await pageSheet.getAttribute('data-date'), '2027-02-24');
      assert.equal(await pageSheet.getAttribute('data-edition'), '2');
    }
    printedSets.push(await sheet.locator('.daily-question').allTextContents());
    if (name === 'questions') {
      await page.emulateMedia({ media: 'print' });
      const lines = sheet.locator('.writing-space');
      const [left, right] = await Promise.all([lines.nth(0).boundingBox(), lines.nth(1).boundingBox()]);
      assert.ok(left && right && right.x > left.x && Math.abs(left.y - right.y) < 1);
      assert.equal(await sheet.locator('.sentence-line').first().evaluate((node) => getComputedStyle(node).display), 'inline');
      await page.emulateMedia({ media: null });
    }
    const pdf = await page.pdf({ preferCSSPageSize: true });
    const info = execFileSync('pdfinfo', ['-'], { input: pdf, encoding: 'utf8' });
    const pdfText = execFileSync('pdftotext', ['-layout', '-', '-'], { input: pdf, encoding: 'utf8' });
    assert.match(info, /\(A4\)/u);
    assert.match(pdfText, /2월\s*24일.*2-16.*문제 세트 2/u);
    assert.equal([...pdfText.matchAll(/도전\s*·\s*초등 3~4학년/gu)].length, 2);
    if (name === 'questions') {
      assert.match(info, /^Pages:\s+1$/m);
      assert.doesNotMatch(pdfText, /정답/u);
      if (readingEvidence) {
        const image = execFileSync('pdftoppm', ['-png', '-singlefile', '-r', '110', '-'], { input: pdf });
        await writeFile(join(readingEvidence, 'math-print.png'), image);
      }
    } else {
      assert.match(info, /^Pages:\s+2$/m);
      assert.equal([...pdfText.matchAll(/정답\s+\d/gu)].length, 15);
      assert.equal([...pdfText.matchAll(/2월\s*24일.*2-16.*문제 세트 2/gu)].length, 2);
      assert.match(pdfText, /더 세어/u);
      assert.match(pdfText, /1~8번/u);
      assert.match(pdfText, /9~15번/u);
      assert.match(pdfText.split('\f')[1], /(?:^|\s)15\.\s/u);
    }
    if (printEvidence) {
      for (const number of name === 'questions' ? [1] : [1, 2]) {
        const pageNumber = String(number);
        const image = execFileSync('pdftoppm', ['-png', '-f', pageNumber, '-l', pageNumber, '-singlefile', '-r', '110', '-'], { input: pdf });
        await writeFile(join(printEvidence, `print-${name}${number > 1 ? `-${number}` : ''}.png`), image);
      }
    }
    await page.evaluate(() => dispatchEvent(new Event('afterprint')));
  }
  assert.deepEqual(printedSets[0], printedSets[1]);
  assert.deepEqual(printedSets[0], secondPrompts);
  if (evidence) await page.screenshot({ path: join(evidence, 'print-workspace.jpg'), quality: 85 });
  await page.getByLabel('학습 날짜').fill('2027-03-02');
  assert.equal(await page.getByLabel('학습 날짜').inputValue(), '2027-03-02');
  assert.equal(await page.locator('#worksheet-edition').textContent(), '3-1 · 문제 세트 1');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);

  for (const title of ['수의 이해', '자리 이해', '빼기']) {
    await unitTabs.getByRole('button', { name: title, exact: true }).click();
    assert.equal(await unitTabs.getByRole('button', { name: title, exact: true }).getAttribute('aria-pressed'), 'true');
    assert.equal(await page.getByRole('heading', { name: '수학', exact: true }).count(), 1);
    assert.equal(await questions.count(), 15);
    assert.equal(await page.locator('.story-item').count(), 5);
    assert.match(await page.locator('#worksheet-edition').textContent(), /문제 세트 1/u);
    const item = title === '빼기' ? questions.filter({ hasText: '묶음 하나를 풀어요' }).first() : questions.last();
    await item.getByText('풀이 보기', { exact: true }).click();
    const explanation = await item.locator('details[open]').textContent();
    assert.match(explanation, /정답/u);
    if (title === '빼기') {
      assert.match(explanation, /묶음 하나를 풀어요/u);
      if (evidence) await item.screenshot({ path: join(evidence, 'daily-subtraction.jpg'), quality: 85 });
    }
    await page.getByRole('button', { name: '정답·풀이 인쇄', exact: true }).click();
    const pdf = await page.pdf({ preferCSSPageSize: true });
    const info = execFileSync('pdfinfo', ['-'], { input: pdf, encoding: 'utf8' });
    const pdfText = execFileSync('pdftotext', ['-layout', '-', '-'], { input: pdf, encoding: 'utf8' });
    assert.match(info, /^Pages:\s+2$/m, title);
    assert.equal([...pdfText.matchAll(/정답\s+\d/gu)].length, 15, title);
    await page.evaluate(() => dispatchEvent(new Event('afterprint')));
  }

  await unitTabs.getByRole('button', { name: '전체', exact: true }).click();
  await page.getByLabel('학습 날짜').fill('2027-02-24');
  const units = ['수의 이해', '자리 이해', '더하기', '빼기'];
  const editions = ['1', '1', '2', '1'];
  const printRequests = await page.evaluate(() => window.printRequests);
  await page.getByRole('button', { name: '4단원 문제지 인쇄', exact: true }).click();
  assert.equal(await page.evaluate(() => window.printRequests), printRequests + 1);
  const bundle = page.locator('#print-output .sheet');
  assert.deepEqual(await bundle.locator('h2').allTextContents(), units.map((unit) => `${unit} 문제지`));
  assert.deepEqual(await bundle.evaluateAll((sheets) => sheets.map((sheet) => sheet.dataset.edition)), editions);
  for (const sheet of await bundle.all()) assert.equal(await sheet.locator('.daily-question').count(), 15);
  const bundlePrompts = await bundle.locator('.daily-question').allTextContents();
  assert.equal(bundlePrompts.length, 60);
  const bundlePdf = await page.pdf({ preferCSSPageSize: true });
  const bundleInfo = execFileSync('pdfinfo', ['-'], { input: bundlePdf, encoding: 'utf8' });
  const bundleText = execFileSync('pdftotext', ['-layout', '-', '-'], { input: bundlePdf, encoding: 'utf8' });
  assert.match(bundleInfo, /^Pages:\s+4$/m);
  for (const [index, part] of bundleText.split('\f').filter((text) => text.trim()).entries()) {
    assert.match(part, new RegExp(`2월\\s*24일.*2-16.*문제 세트 ${editions[index]}`, 'u'));
    assert.match(part, /(?:^|\s)15\.\s/u);
  }
  await page.evaluate(() => dispatchEvent(new Event('afterprint')));
  await page.getByRole('button', { name: '4단원 정답·풀이 인쇄', exact: true }).click();
  assert.equal(await page.evaluate(() => window.printRequests), printRequests + 2);
  assert.deepEqual(await bundle.evaluateAll((sheets) => sheets.map((sheet) => sheet.dataset.edition)), editions.flatMap((edition) => [edition, edition]));
  assert.deepEqual(await bundle.locator('.daily-question').allTextContents(), bundlePrompts);
  const keysPdf = await page.pdf({ preferCSSPageSize: true });
  const keysInfo = execFileSync('pdfinfo', ['-'], { input: keysPdf, encoding: 'utf8' });
  const keysText = execFileSync('pdftotext', ['-layout', '-', '-'], { input: keysPdf, encoding: 'utf8' });
  assert.match(keysInfo, /^Pages:\s+8$/m);
  assert.equal([...keysText.matchAll(/정답\s+\d/gu)].length, 60);
  await page.evaluate(() => dispatchEvent(new Event('afterprint')));
  if (printEvidence) await page.locator('.subject-page').screenshot({
    path: join(printEvidence, 'math-print-pack.jpg'), quality: 85,
  });
  await page.getByRole('button', { name: '문제 초기화', exact: true }).click();
  await page.getByRole('button', { name: '4단원 문제지 인쇄', exact: true }).click();
  assert.deepEqual(await bundle.evaluateAll((sheets) => sheets.map((sheet) => sheet.dataset.edition)), ['2', '2', '3', '2']);
  await page.evaluate(() => dispatchEvent(new Event('afterprint')));
  await page.getByRole('button', { name: '이전 문제 세트', exact: true }).click();
  await page.getByRole('button', { name: '4단원 문제지 인쇄', exact: true }).click();
  assert.deepEqual(await bundle.locator('.daily-question').allTextContents(), bundlePrompts);
  await page.evaluate(() => dispatchEvent(new Event('afterprint')));
  await page.setViewportSize({ width: 320, height: 700 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
  await page.setViewportSize({ width: 390, height: 844 });

  for (const title of ['국어', '영어', '한문']) {
    await page.getByRole('navigation', { name: '과목 바로가기' }).getByRole('link', { name: title, exact: true }).click();
    assert.equal(await page.getByRole('heading', { name: title, exact: true }).count(), 1);
    assert.equal(await page.getByLabel('학습 날짜').inputValue(), '2027-02-24');
    assert.equal(await page.locator('.question-list > li').count(), 15);
    const level = { 국어: '초등 1~2학년', 영어: '초등 3~4학년', 한문: '국어 어휘 보충' }[title];
    assert.ok((await page.locator('.sheet-curriculum').textContent()).includes(level));
    if (evidence) await page.screenshot({ path: join(evidence, `curriculum-${{ 국어: 'korean', 영어: 'english', 한문: 'hanja' }[title]}.jpg`), quality: 90 });
    const printable = page.locator('.question-list > li :is(.prompt, .passage)');
    const before = await printable.allTextContents();
    await page.getByRole('button', { name: '문제 초기화', exact: true }).click();
    assert.notDeepEqual(await printable.allTextContents(), before);
    assert.match(await page.locator('#worksheet-edition').textContent(), /문제 세트 2/u);
    await page.locator('.question-list > li').first().getByText('풀이 보기', { exact: true }).click();
    assert.equal(await page.locator('.question-list > li details[open]').count(), 1);
    await page.getByRole('button', { name: '문제지 인쇄', exact: true }).click();
    const prompts = await page.locator('#print-output .prompt').allTextContents();
    assert.equal(prompts.length, 15);
    await page.evaluate(() => dispatchEvent(new Event('afterprint')));
    await page.getByRole('button', { name: '정답·풀이 인쇄', exact: true }).click();
    assert.deepEqual(await page.locator('#print-output .prompt').allTextContents(), prompts);
    assert.equal(await page.locator('#print-output .answer').count(), 15);
    if (title === '국어') {
      const passages = await page.locator('#out .passage').allTextContents();
      assert.equal(passages.length, 3);
      assert.deepEqual(await page.locator('#print-output .passage').allTextContents(), passages);
      const lines = page.locator('#out .passage').first().locator('.sentence-line');
      assert.equal(await lines.count(), 3);
      const [firstLine, secondLine] = await Promise.all([lines.nth(0).boundingBox(), lines.nth(1).boundingBox()]);
      assert.ok(firstLine && secondLine && secondLine.y >= firstLine.y + firstLine.height);
    }
    const pdf = await page.pdf({ preferCSSPageSize: true });
    const text = execFileSync('pdftotext', ['-layout', '-', '-'], { input: pdf, encoding: 'utf8' });
    assert.ok(text.includes(level), title);
    assert.equal([...text.matchAll(/정답\s+/gu)].length, 15, title);
    await page.evaluate(() => dispatchEvent(new Event('afterprint')));
    if (title === '국어' && readingEvidence) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: join(readingEvidence, 'korean-mobile.jpg'), quality: 90 });
    }
  }

  await page.setViewportSize({ width: 320, height: 700 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
  const longSolutionsUrl = new URL(url);
  longSolutionsUrl.searchParams.set('subject', 'math');
  longSolutionsUrl.searchParams.set('date', '2027-10-05');
  await page.goto(longSolutionsUrl.href);
  await page.getByRole('button', { name: '4단원 정답·풀이 인쇄', exact: true }).click();
  const longSolutionsPdf = await page.pdf({ preferCSSPageSize: true });
  assert.match(execFileSync('pdfinfo', ['-'], { input: longSolutionsPdf, encoding: 'utf8' }), /^Pages:\s+8$/m);
  assert.equal([...execFileSync('pdftotext', ['-layout', '-', '-'], { input: longSolutionsPdf, encoding: 'utf8' })
    .matchAll(/정답\s+\d/gu)].length, 60);
  const desktop = await browser.newPage({ viewport: { width: 1220, height: 880 } });
  desktop.on('pageerror', (error) => errors.push(error.message));
  const desktopUrl = new URL(url);
  desktopUrl.searchParams.set('subject', 'math');
  desktopUrl.searchParams.set('topic', 'addition');
  desktopUrl.searchParams.set('date', '2027-02-24');
  await desktop.goto(desktopUrl.href);
  await desktop.locator('.worksheet-preview .sheet').waitFor();
  const desktopQuestions = desktop.locator('.worksheet-preview .daily-question');
  const [firstDesktopQuestion, secondDesktopQuestion] = await Promise.all([
    desktopQuestions.nth(0).boundingBox(), desktopQuestions.nth(1).boundingBox(),
  ]);
  assert.ok(firstDesktopQuestion && secondDesktopQuestion && firstDesktopQuestion.x === secondDesktopQuestion.x);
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
  assert.equal(await desktop.locator('#legacy-edition').textContent(), '문제 세트 1');
  await desktop.locator('#prev').click();
  assert.equal(await desktop.locator('#legacy-edition').textContent(), '문제 세트 2');
  assert.deepEqual(await archivePrompts.allTextContents(), resetArchive);

  assert.deepEqual(errors, []);
  console.log('과목별 한 화면 · 페이지 이동 없는 수학 단원 전환 · 단원당 이야기 문제 5개 · 60문제 묶음 인쇄와 회차 복원 확인');
} finally {
  await browser.close();
}
